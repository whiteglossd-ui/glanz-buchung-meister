import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { assertBrowserDiagnostics, createBrowserDiagnostics } from "./browser-diagnostics.mjs";

const origin = "https://white-gloss.de";
function page() {
  return Object.assign(new EventEmitter(), { url: () => `${origin}/galerie` });
}
function request(url, method = "GET", errorText = "net::ERR_FAILED") {
  return { url: () => url, method: () => method, resourceType: () => "image", failure: () => ({ errorText }) };
}
function consoleError(text, url = "") {
  return { type: () => "error", text: () => text, location: () => ({ url, lineNumber: 0, columnNumber: 0 }) };
}

const reportOnlyMessages = [
  `[JavaScript Error: "Content-Security-Policy: (Report-Only policy) The page’s settings would block a script (script-src-elem) at https://grok.com/grok-app-builder/extensions.js from being executed because it violates the following directive: “script-src 'self' 'nonce-aBcD1234=' https://www.googletagmanager.com”" {file: "http://127.0.0.1:8082/" line: 0}]`,
  "[Report Only] Refused to load https://grok.com/grok-app-builder/extensions.js because it does not appear in the script-src directive of the Content Security Policy.",
  "The Content Security Policy 'default-src 'self'; script-src 'self'' was delivered in report-only mode, but does not specify a 'report-to'; the policy will have no effect. Please either add a 'report-to' directive, or deliver the policy via the 'Content-Security-Policy' header.",
];

test("exact browser report-only CSP signatures remain visible warnings, not enforced policy failures", () => {
  const diagnostic = createBrowserDiagnostics({ origin });
  const browserPage = page();
  diagnostic.attach(browserPage);
  for (const message of reportOnlyMessages) browserPage.emit("console", consoleError(message));
  assert.doesNotThrow(() => assertBrowserDiagnostics([diagnostic]));
  assert.deepEqual(diagnostic.snapshot().warnings.map(({ message }) => message), reportOnlyMessages);
  assert.deepEqual(diagnostic.snapshot().warnings.map(({ reason }) => reason), ["csp-report-only-violation", "csp-report-only-violation", "csp-report-only-missing-endpoint"]);
});

test("enforced CSP, unknown wording and page exceptions cannot be downgraded to report-only warnings", () => {
  const diagnostic = createBrowserDiagnostics({ origin });
  const browserPage = page();
  diagnostic.attach(browserPage);
  const enforcedOrUnknown = [
    reportOnlyMessages[0].replace("(Report-Only policy) ", ""),
    reportOnlyMessages[1].replace("[Report Only] ", ""),
    reportOnlyMessages[2].replace("report-only mode", "enforced mode"),
    "Application failed: " + reportOnlyMessages[1],
    reportOnlyMessages[1] + " Unexpected failure",
    "CSP report-only console error: application crashed",
  ];
  for (const message of enforcedOrUnknown) browserPage.emit("console", consoleError(message));
  browserPage.emit("pageerror", new Error(reportOnlyMessages[1]));
  const failing = request(`${origin}/api/availability`);
  browserPage.emit("response", { request: () => failing, status: () => 503 });
  browserPage.emit("requestfailed", failing);
  assert.equal(diagnostic.snapshot().errors.length, enforcedOrUnknown.length + 3);
  assert.throws(() => assertBrowserDiagnostics([diagnostic]), /503/);
});

// A collected JavaScript exception must fail the audit, not merely appear in JSON.
test("a page exception fails the browser gate with its page and message", () => {
  const diagnostics = createBrowserDiagnostics({ origin, label: "mobile" });
  const browserPage = page();
  diagnostics.attach(browserPage);
  browserPage.emit("pageerror", new Error("Hydration failed"));
  assert.throws(() => assertBrowserDiagnostics([diagnostics]), /Hydration failed/);
  assert.equal(diagnostics.snapshot().errors[0].page, `${origin}/galerie`);
});

// HTTP errors do not emit requestfailed in Playwright; response status is essential.
test("missing assets and network failures fail even when their console text is generic", () => {
  const diagnostics = createBrowserDiagnostics({ origin });
  const browserPage = page();
  diagnostics.attach(browserPage);
  const missing = request(`${origin}/assets/gallery.webp`);
  browserPage.emit("response", { request: () => missing, status: () => 404, url: missing.url });
  browserPage.emit("requestfailed", request(`${origin}/assets/main.js`));
  browserPage.emit("console", consoleError("Failed to load resource: missing", `${origin}/assets/other.css`));
  assert.deepEqual(diagnostics.snapshot().errors.map((error) => error.type), ["http", "requestfailed", "console"]);
  assert.throws(() => assertBrowserDiagnostics([diagnostics]), /gallery\.webp/);
});

// Only failures caused by this exact deliberate read-only block are expected.
test("only explicitly blocked third-party reads and their resource messages are excluded", () => {
  const diagnostics = createBrowserDiagnostics({ origin });
  const browserPage = page();
  diagnostics.attach(browserPage);
  const blocked = request("https://third-party.example/image.webp");
  assert.equal(diagnostics.allowRequest(blocked), false);
  browserPage.emit("requestfailed", blocked);
  browserPage.emit("console", consoleError("Failed to load resource: net::ERR_FAILED", blocked.url()));
  assert.doesNotThrow(() => assertBrowserDiagnostics([diagnostics]));
  assert.equal(diagnostics.snapshot().blocked[0].reason, "external-read");
  assert.equal(diagnostics.snapshot().ignored.length, 2);
  browserPage.emit("console", consoleError("Unexpected application error", blocked.url()));
  browserPage.emit("console", consoleError("Failed to load resource: unattributed"));
  assert.equal(diagnostics.snapshot().errors.length, 2);
});

// A blocked write is still a safety regression, even though nothing was sent.
test("all write attempts are blocked and fail, for both local and external URLs", () => {
  for (const url of [`${origin}/api/booking`, "https://third-party.example/events"]) {
    const diagnostics = createBrowserDiagnostics({ origin });
    assert.equal(diagnostics.allowRequest(request(url, "POST")), false);
    assert.throws(() => assertBrowserDiagnostics([diagnostics]), /POST/);
    assert.equal(diagnostics.snapshot().blocked[0].reason, "write");
  }
});

test("the anonymous configurator counter is blocked without counting as a page error, a real request still fails", () => {
  const attempt = (url, body) => {
    const diagnostic = createBrowserDiagnostics({ origin: "https://white-gloss.de" });
    const allowed = diagnostic.allowRequest({ url: () => url, method: () => "POST", resourceType: () => "fetch", postData: () => body });
    return { allowed, errors: diagnostic.snapshot().errors.length, reason: diagnostic.snapshot().blocked[0].reason };
  };
  const counter = '{"t":{"p":{"v":"konfigurator_start"}}}';
  assert.deepEqual(attempt("https://white-gloss.de/_serverFn/abc", counter), { allowed: false, errors: 0, reason: "anonymous-counter" });
  assert.deepEqual(attempt("https://white-gloss.de/_serverFn/abc", '{"name":"Kunde"}'), { allowed: false, errors: 1, reason: "write" });
  assert.deepEqual(attempt("https://example.com/_serverFn/abc", counter), { allowed: false, errors: 1, reason: "write" });
  assert.deepEqual(attempt("https://white-gloss.de/_serverFn/abc", counter + "x".repeat(600)), { allowed: false, errors: 1, reason: "write" });
});

test("healthy same-origin reads pass and a crashed page fails", () => {
  const diagnostics = createBrowserDiagnostics({ origin });
  const browserPage = page();
  diagnostics.attach(browserPage);
  const healthy = request(`${origin}/assets/main.js`);
  assert.equal(diagnostics.allowRequest(healthy), true);
  assert.equal(diagnostics.allowRequest(request(`${origin}/`, "HEAD")), true);
  browserPage.emit("response", { request: () => healthy, status: () => 200, url: healthy.url });
  assert.doesNotThrow(() => assertBrowserDiagnostics([diagnostics]));
  browserPage.emit("crash");
  assert.throws(() => assertBrowserDiagnostics([diagnostics]), /crash/);
});

test("context teardown ignores only browser-cancelled reads", () => {
  const diagnostics = createBrowserDiagnostics({ origin });
  const browserPage = page();
  diagnostics.attach(browserPage);
  diagnostics.beginTeardown();
  browserPage.emit("requestfailed", request(`${origin}/api/availability`, "GET", "net::ERR_ABORTED"));
  assert.doesNotThrow(() => assertBrowserDiagnostics([diagnostics]));
  assert.equal(diagnostics.snapshot().ignored[0].reason, "context-close");
  browserPage.emit("requestfailed", request(`${origin}/assets/main.js`, "GET", "net::ERR_FAILED"));
  assert.throws(() => assertBrowserDiagnostics([diagnostics]), /ERR_FAILED/);
});

// Routine failures must not leak query tokens into uploaded diagnostics.
test("request evidence removes URL credentials, query and fragment", () => {
  const diagnostics = createBrowserDiagnostics({ origin });
  diagnostics.allowRequest(request(`${origin}/api/booking?token=private#secret`, "POST"));
  const report = JSON.stringify(diagnostics.snapshot());
  assert.doesNotMatch(report, /private|secret|token=/);
  assert.match(report, /\/api\/booking/);
});

test("a Firefox media cache hit needs proof of playback in the same document", async () => {
  const diagnostic = createBrowserDiagnostics({ origin });
  const browserPage = page();
  const source = origin + "/videos/white-gloss-showcase.mp4";
  const media = (url, failure = "NS_ERROR_PARSED_DATA_CACHED") =>
    ({ ...request(url, "GET", failure), resourceType: () => "media" });
  const film = { currentSrc: source, videoWidth: 720, videoHeight: 1280, duration: 35, currentTime: 0.25, readyState: 3, paused: true };
  browserPage.locator = () => ({ evaluate: async (read) => read(film) });
  browserPage.mainFrame = () => browserPage;
  diagnostic.attach(browserPage);
  browserPage.emit("requestfailed", media(source));
  assert.throws(() => assertBrowserDiagnostics([diagnostic]), /NS_ERROR_PARSED_DATA_CACHED/);
  await assert.rejects(diagnostic.confirmShowcasePlayback(browserPage), /Kundenfilm/);
  film.paused = false;
  await diagnostic.confirmShowcasePlayback(browserPage);
  assert.doesNotThrow(() => assertBrowserDiagnostics([diagnostic]));
  assert.equal(diagnostic.snapshot().warnings[0].reason, "cached-media-playback-verified");
  browserPage.emit("requestfailed", media(origin + "/other.mp4"));
  browserPage.emit("requestfailed", media(source, "NS_BINDING_ABORTED"));
  browserPage.emit("requestfailed", media(source, "net::ERR_ABORTED"));
  browserPage.emit("request", { resourceType: () => "document", frame: () => browserPage });
  browserPage.emit("requestfailed", media(source));
  assert.equal(diagnostic.snapshot().errors.length, 4);
  assert.throws(() => assertBrowserDiagnostics([diagnostic]), /NS_BINDING_ABORTED/);
});

test("a metadata cancellation requires a matching 206 and decoded film dimensions, with no decoder error", async () => {
  const diagnostic = createBrowserDiagnostics({ origin });
  const browserPage = page();
  const src = origin + "/videos/white-gloss-showcase.mp4";
  const media = { ...request(src, "GET", "net::ERR_ABORTED"), resourceType: () => "media" };
  let report;
  browserPage.mainFrame = () => browserPage;
  browserPage.exposeBinding = async (_, callback) => { report = (film) => callback({ frame: browserPage }, film); };
  browserPage.addInitScript = async () => {};
  diagnostic.attach(browserPage);
  await diagnostic.observeShowcaseMetadata(browserPage);
  browserPage.emit("requestfailed", media);
  assert.throws(() => assertBrowserDiagnostics([diagnostic]), /ERR_ABORTED/);
  const film = { src, preload: "metadata", duration: 35, width: 720, height: 1280 };
  report({ ...film, width: 0 });
  browserPage.emit("response", { request: () => media, status: () => 206,
    headers: () => ({ "content-type": "video/mp4", "content-range": "bytes 0-524287/9332270" }) });
  assert.throws(() => assertBrowserDiagnostics([diagnostic]), /ERR_ABORTED/);
  report(film);
  assert.doesNotThrow(() => assertBrowserDiagnostics([diagnostic]));
  assert.equal(diagnostic.snapshot().warnings[0].reason, "partial-media-metadata-verified");
  report({ ...film, error: 3 });
  assert.throws(() => assertBrowserDiagnostics([diagnostic]), /MediaError 3/);
  assert.equal(diagnostic.snapshot().errors.length, 2);
});

test("a WebKit film request cancelled by leaving the page is ignored, but not while the page stays", () => {
  const film = origin + "/videos/white-gloss-showcase.mp4";
  const webkitFilm = (errorText = "Load request cancelled", url = film) =>
    ({ ...request(url, "GET", errorText), resourceType: () => "other" });
  const framedPage = () => { const browserPage = page(); browserPage.mainFrame = () => browserPage; return browserPage; };
  const navigation = (browserPage) => ({ resourceType: () => "document", frame: () => browserPage });

  const left = createBrowserDiagnostics({ origin });
  const leftPage = framedPage();
  left.attach(leftPage);
  const cancelled = webkitFilm();
  leftPage.emit("request", cancelled);
  leftPage.emit("request", navigation(leftPage));
  leftPage.emit("requestfailed", cancelled);
  assert.doesNotThrow(() => assertBrowserDiagnostics([left]));
  assert.deepEqual(left.snapshot().ignored.map(({ reason }) => reason), ["navigation-cancelled-media"]);

  const stayed = createBrowserDiagnostics({ origin });
  const stayedPage = framedPage();
  stayed.attach(stayedPage);
  const sameDocument = webkitFilm();
  stayedPage.emit("request", sameDocument);
  stayedPage.emit("requestfailed", sameDocument);
  assert.throws(() => assertBrowserDiagnostics([stayed]), /Load request cancelled/);

  // The cancellation can arrive just before the request for the next page. Later than a second it is a real failure.
  for (const [wait, reasons, failures] of [[40, ["navigation-cancelled-media"], 0], [1_500, [], 1]]) {
    let clock = 0;
    const early = createBrowserDiagnostics({ origin, now: () => clock });
    const earlyPage = framedPage();
    early.attach(earlyPage);
    const film = webkitFilm();
    earlyPage.emit("request", film);
    earlyPage.emit("requestfailed", film);
    clock += wait;
    earlyPage.emit("request", navigation(earlyPage));
    clock += 5_000;
    earlyPage.emit("request", navigation(earlyPage));
    assert.deepEqual(early.snapshot().ignored.map(({ reason }) => reason), reasons);
    assert.equal(early.snapshot().errors.length, failures);
  }

  const other = createBrowserDiagnostics({ origin });
  const otherPage = framedPage();
  other.attach(otherPage);
  const otherFailures = [webkitFilm("Load request cancelled", origin + "/other.mp4"), webkitFilm("net::ERR_FAILED")];
  for (const failed of otherFailures) otherPage.emit("request", failed);
  otherPage.emit("request", navigation(otherPage));
  for (const failed of otherFailures) otherPage.emit("requestfailed", failed);
  assert.equal(other.snapshot().errors.length, 2);
});
