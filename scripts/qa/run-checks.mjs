#!/usr/bin/env node
import { qaBase, controlBase, qaPort, controlPort, tlsPort } from "./ports.mjs";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { lighthouseDigest } from "./lighthouse-digest.mjs";
import { prepareBrowserFixture } from "./browser-fixture.mjs";
import { qaCheckMode } from "./check-mode.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, closeSync, openSync } from "node:fs";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { dirname, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const outputRoot = resolve(projectRoot, ".qa-output");
const base = qaBase;
const identityUrl = controlBase + "/identity";
const runId = randomUUID();
const mode = qaCheckMode(process.argv.slice(2));
const abort = new AbortController();
const children = [];
const reservations = [];
const summary = {
  runId,
  mode,
  startedAt: new Date().toISOString(),
  status: "running",
  checks: [],
};
let signalExitCode;

function interrupt(signal) {
  signalExitCode = signal === "SIGINT" ? 130 : 143;
  process.exitCode = signalExitCode;
  summary.status = "failed";
  summary.error = `QA interrupted by ${signal}`;
  abort.abort(new Error(`QA interrupted by ${signal}`));
}
const onInterrupt = () => interrupt("SIGINT");
const onTerminate = () => interrupt("SIGTERM");
process.once("SIGINT", onInterrupt);
process.once("SIGTERM", onTerminate);

function log(message) {
  console.log(message);
  appendFileSync(resolve(outputRoot, "runner.log"), `${message}\n`);
}

async function reservePort(port) {
  const server = createServer();
  await new Promise((accept, reject) => {
    server.once("error", (error) =>
      reject(
        new Error(
          `Port ${port} is unavailable; refusing to reuse an existing server (${error.code}).`,
        ),
      ),
    );
    server.listen({ port, host: "127.0.0.1", exclusive: true }, accept);
  });
  reservations.push(server);
}

async function releasePorts() {
  while (reservations.length) {
    const server = reservations.pop();
    await new Promise((accept, reject) =>
      server.close((error) => (error ? reject(error) : accept())),
    );
  }
}

function startNode(name, args, command = process.execPath) {
  abort.signal.throwIfAborted();
  const descriptor = openSync(resolve(outputRoot, `${name}.log`), "w");
  let child;
  try {
    child = spawn(command, args, {
      cwd: projectRoot,
      env: { ...process.env, QA_RUN_ID: runId, FRONTEND_BASE_URL: base },
      windowsHide: true,
      // Linux CI only: npm exec and its Node child share an owned process group.
      detached: true,
      stdio: ["ignore", descriptor, descriptor],
    });
  } finally {
    closeSync(descriptor);
  }
  const record = { name, child, closed: false, stopped: false, error: null };
  record.done = new Promise((accept) => {
    child.once("error", (error) => {
      record.error = error;
    });
    child.once("close", (code, signal) => {
      record.closed = true;
      accept({ code, signal, error: record.error });
    });
  });
  children.push(record);
  return record;
}

function requireRunning(record) {
  if (
    record.closed ||
    record.error ||
    record.child.exitCode !== null ||
    record.child.signalCode !== null
  ) {
    throw new Error(`${record.name} exited unexpectedly; see .qa-output/${record.name}.log.`);
  }
}

async function waitForReady(server) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    abort.signal.throwIfAborted();
    requireRunning(server);
    let identity;
    try {
      identity = await fetch(identityUrl, {
        redirect: "error",
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(2_000)]),
      });
    } catch {
      await delay(200, undefined, { signal: abort.signal });
      continue;
    }
    // A matching JSON body alone could belong to an older isolated process.
    assert.equal(
      identity.headers.get("x-qa-run-id"),
      runId,
      "The identity endpoint does not belong to this QA run.",
    );
    assert.equal(identity.status, 200, "The isolated identity endpoint is not healthy.");
    assert.deepEqual(await identity.json(), {
      isolated: true,
      database: "in-memory-pglite",
      externalFetch: "blocked",
    });
    try {
      const response = await fetch(base, {
        redirect: "error",
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(2_000)]),
      });
      const html = await response.text();
      if (
        response.ok &&
        response.headers.get("content-type")?.includes("text/html") &&
        html.includes("<main")
      ) {
        requireRunning(server);
        return;
      }
    } catch {
      // The identity listener starts before the production application is ready.
    }
    await delay(200, undefined, { signal: abort.signal });
  }
  throw new Error(
    "The isolated server was not ready within 60 seconds; see .qa-output/isolated-server.log.",
  );
}

async function runCheck(server, name, args, timeoutMs = 120_000, command = process.execPath) {
  requireRunning(server);
  log(`QA: ${name}`);
  const check = startNode(name, args, command);
  const stageAbort = new AbortController();
  try {
    try {
      const result = await Promise.race([
        check.done,
        server.done.then(() => {
          throw new Error("The isolated server stopped during a check.");
        }),
        delay(timeoutMs, undefined, {
          signal: AbortSignal.any([abort.signal, stageAbort.signal]),
        }).then(() => {
          throw new Error(`${name} exceeded its ${timeoutMs / 1000}-second deadline.`);
        }),
      ]);
      if (result.error || result.code !== 0) {
        throw new Error(
          `${name} failed (${result.error?.message ?? result.signal ?? result.code}); see .qa-output/${name}.log.`,
        );
      }
    } finally {
      stageAbort.abort();
      // A timed-out npm wrapper must not leave its audit alongside the next check.
      await stopChild(check);
    }
    summary.checks.push({ name, passed: true });
    log(`QA: ${name} passed`);
  } catch (error) {
    summary.checks.push({ name, passed: false, error: error.message });
    await printLogTail(name);
    throw error;
  }
}

/** Shows the end of a failed stage's log in the job output; artifacts are not always reachable. */
async function printLogTail(name, lines = 80) {
  try {
    const text = await readFile(resolve(outputRoot, `${name}.log`), "utf8");
    log(`QA: last ${lines} lines of .qa-output/${name}.log`);
    for (const line of text.trimEnd().split("\n").slice(-lines)) log(`  ${line}`);
  } catch {
    log(`QA: .qa-output/${name}.log is not readable.`);
  }
}

function signalOwnedGroup(record, signal) {
  try {
    process.kill(-record.child.pid, signal);
    return true;
  } catch (error) {
    if (error.code === "ESRCH") return false;
    throw error;
  }
}

async function waitForOwnedGroupExit(record) {
  const deadline = Date.now() + 3_000;
  while (Date.now() < deadline && signalOwnedGroup(record, 0)) {
    await delay(50);
  }
  return !signalOwnedGroup(record, 0);
}

async function stopChild(record) {
  if (!record.child.pid || record.stopped) return;
  if (signalOwnedGroup(record, "SIGTERM") && !await waitForOwnedGroupExit(record)) {
    signalOwnedGroup(record, "SIGKILL");
    if (!await waitForOwnedGroupExit(record)) {
      throw new Error(`Could not stop owned group ${record.name} (PID ${record.child.pid}).`);
    }
  }
  await Promise.race([record.done, delay(3_000, undefined, { ref: false })]);
  if (!record.closed)
    throw new Error(`Could not stop owned child ${record.name} (PID ${record.child.pid}).`);
  record.stopped = true;
}

await mkdir(outputRoot, { recursive: true });
await writeFile(resolve(outputRoot, "runner.log"), "");
try {
  await access(resolve(projectRoot, ".output/server/index.mjs"));
  for (const port of [qaPort, controlPort, tlsPort]) await reservePort(port);
  await releasePorts();
  log("QA: starting a fresh isolated production server");
  const server = startNode("isolated-server", ["scripts/qa/isolated-server.mjs"]);
  await waitForReady(server);
  if (mode === "cross-browser") {
    await runCheck(server, "cross-browser", ["scripts/qa/check-cross-browser.mjs"], 240_000);
    const crossLog = await readFile(resolve(outputRoot, "cross-browser.log"), "utf8");
    for (const line of crossLog.split("\n").filter((line) => line.startsWith("FOCUS "))) log(line);
    await runCheck(server, "page-gallery", ["scripts/qa/check-page-gallery.mjs"], 420_000);
  } else if (mode === "studio") {
    await prepareBrowserFixture({ runId, scenario: "studio-suite" });
    await runCheck(server, "website-studio", ["scripts/qa/check-website-studio.mjs"], 180_000);
  } else {
  // Vorübergehende Diagnose auf diesem Zweig, wird vor dem Merge entfernt. Der Lauf bleibt absichtlich rot.
  await runCheck(server, "diagnose-haenger", ["scripts/qa/diagnose-haenger.mjs"], 480_000);
  throw new Error("Nur Diagnose, keine Freigabe.");
  await runCheck(server, "frontend-ssr", ["--test", "scripts/frontend-ssr.test.mjs"]);
  await runCheck(server, "flows", ["scripts/qa/check-flows.mjs"]);
  await prepareBrowserFixture({ runId, scenario: "browser-suite" });
  await runCheck(server, "sitemap", ["scripts/qa/check-sitemap.mjs"]);
  const diagnosticFailures = [];
  for (const [name,args,command] of [
    ["packages",["scripts/qa/check-packages.mjs"],process.execPath],
    ["package-lighthouse",["exec","--yes","--package=@lhci/cli@0.15.1","--","node","scripts/qa/package-lighthouse.mjs"],"npm"],
    ["seo",["scripts/qa/check-seo.mjs"],process.execPath],
    ["qr-review",["scripts/qa/check-qr-review.mjs"],process.execPath],
    // Konfigurator 390/1366: Kontrollbeispiele, Anfrage in die Testdatenbank, nichts geht nach außen.
    ["konfigurator",["scripts/qa/check-konfigurator.mjs"],process.execPath],
  ]) {
    try {
      await runCheck(server,name,args,name==="package-lighthouse"?480_000:180_000,command);
      await printLogTail(name,name === "package-lighthouse" ? 85 : 50);
    } catch(error) {
      diagnosticFailures.push(error.message);
    }
  }
  // Run 43675310763 hit 180.054s after 36/40 successful new CTA reactivations,
  // plus 111 crawl cases. Their added geometry/wheel settling alone needs >=13.5s.
  // Give only this expanded suite 240s; every 10s wheel/arrival deadline stays.
  // 28.11.2026: Loßburg is now a full landing page (all homepage sections), so
  // its two review passes take as long as the homepage's; run 46188841222 ended
  // at 233s inside the last review. 300s; the per-step deadlines stay unchanged.
  // 16.12.2026: 22 cities, pickup and footer geometry at three widths.
  // Run 49767833904 reached its last regional review at 273s, then hit the
  // 300s aggregate timeout. Keep all per-interaction and metric limits.
  // Its read-only browser closes on failure. Collect the failure without hiding
  // independent booking/performance evidence; the release gate still fails below.
  try {
    await runCheck(server, "responsive", ["scripts/qa/check-responsive.mjs"], 420_000);
  } catch (error) {
    diagnosticFailures.push(error.message);
    log(`QA: ${error.message}`);
  }
  try {
    await runCheck(server, "booking-ui", ["scripts/qa/check-booking-ui.mjs"]);
  } catch (error) {
    diagnosticFailures.push(error.message);
  }
  await runCheck(server, "booking-recovery", ["scripts/qa/check-booking-recovery.mjs"]);
  await printLogTail("booking-recovery",55);
  await runCheck(server, "consent-startup", ["scripts/qa/check-consent-startup.mjs"]);
  await printLogTail("consent-startup",1);
  for (const check of [
    {
      name: "lighthouse",
      command: "npm",
      args: ["exec", "--yes", "--package=@lhci/cli@0.15.1", "--", "node", "scripts/qa/check-lighthouse.mjs"],
      timeoutMs: 270_000,
    },
    {
      name: "hero-stability",
      command: process.execPath,
      args: ["scripts/qa/check-hero-stability.mjs"],
      timeoutMs: 120_000,
    },
  ]) {
    try {
      await runCheck(server, check.name, check.args, check.timeoutMs, check.command);
    } catch (error) {
      diagnosticFailures.push(error.message);
      log(`QA: ${error.message}`);
    }
    if (check.name === "lighthouse") {
      await printLogTail("lighthouse",5);
      try {
        for (const line of await lighthouseDigest(outputRoot)) log(line);
      } catch (error) {
        log(`QA: Lighthouse digest unavailable (${error.message})`);
      }
    }
  }
  // Zuletzt, weil danach Testpreise gelten: Preise und Fotos aus dem Panel auf Webseite, Rechner und KI-Dateien.
  try {
    await runCheck(server, "panel-preise", ["--experimental-strip-types", "scripts/qa/check-panel-preise.mjs"], 600_000);
  } catch (error) {
    diagnosticFailures.push(error.message);
  }
  await printLogTail("panel-preise", 60);
  if (diagnosticFailures.length) throw new Error(diagnosticFailures.join("; "));
  }
  summary.status = "passed";
} catch (error) {
  summary.status = "failed";
  summary.error = error.message;
  process.exitCode = signalExitCode ?? 1;
  log(`QA: ${error.message}`);
} finally {
  for (const record of children.toReversed()) {
    try {
      await stopChild(record);
    } catch (error) {
      summary.status = "failed";
      summary.cleanupError = error.message;
      process.exitCode = signalExitCode ?? 1;
      log(`QA: ${error.message}`);
    }
  }
  await releasePorts();
  summary.finishedAt = new Date().toISOString();
  await writeFile(resolve(outputRoot, "run-summary.json"), JSON.stringify(summary, null, 2));
  process.off("SIGINT", onInterrupt);
  process.off("SIGTERM", onTerminate);
}
log(`QA: ${summary.status}; logs and results are in .qa-output/.`);

