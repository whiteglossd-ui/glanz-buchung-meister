// Vorübergehende Diagnose (wird vor dem Merge entfernt): Die Handy-Ansicht des Konfigurators bleibt in der CI manchmal stehen.
// Jede Variante schaltet eine Sache aus und zählt, wie oft die Seite hängt. Läuft nur im isolierten Prüfserver.
import { execSync, spawn } from "node:child_process";
import { chromium } from "playwright";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
const VARIANTEN = {
  basis: "",
  "basis-2": "",
  "ohne-weichzeichner": "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}",
  "ohne-klebenden-preis": ".kf-sum.kf-sum.kf-sum{position:static!important}",
  "ohne-klapp-bereiche": "details.kf-bereich{display:none!important}",
  "bereiche-gerendert": "details.kf-bereich::details-content{content-visibility:visible!important}",
  "ohne-fotos": ".kf img{display:none!important}",
  "ohne-anker": "html,body,*{overflow-anchor:none!important}",
};
const name = process.argv[2];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const grenze = (arbeit, ms = 3_000) => Promise.race([arbeit.catch((e) => "Fehler " + e.message.split("\n")[0]), warte(ms).then(() => "keine Antwort")]);

if (!name) {
  const namen = Object.keys(VARIANTEN);
  for (let i = 0; i < namen.length; i += 2)
    await Promise.all(namen.slice(i, i + 2).map((v) => new Promise((fertig) => {
      spawn(process.execPath, ["scripts/qa/diagnose-haenger.mjs", v], { stdio: "inherit" }).on("close", fertig);
    })));
  process.exit(0);
}

const ende = Date.now() + 80_000;
let ablaeufe = 0, haenger = 0;
while (Date.now() < ende) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce", extraHTTPHeaders: qaClientHeaders("responsive", `diagnose-${name}`) });
  await context.route("**/*", (route) => new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(6_000);
  page.on("crash", () => console.log(`DIAG ${name}: Renderer abgestürzt`));
  page.on("pageerror", (e) => console.log(`DIAG ${name}: pageerror ${e.message.slice(0, 200)}`));
  const cdp = await context.newCDPSession(page);
  await cdp.send("Debugger.enable");
  cdp.on("Debugger.paused", (e) => console.log(`DIAG ${name}: JS-Stapel ${e.callFrames.slice(0, 14).map((f) => `${f.functionName || "?"}@${f.url.split("/").pop()}:${f.location.lineNumber}:${f.location.columnNumber}`).join(" < ")}`));
  let akt = "Start";
  const klick = async (selector) => { akt = selector; await page.locator(selector).first().click(); };
  try {
    await page.goto(`${qaBase}/konfigurator`, { waitUntil: "networkidle" });
    if (VARIANTEN[name]) await page.addStyleTag({ content: VARIANTEN[name] });
    await page.screenshot({ fullPage: true });
    for (let runde = 0; runde < 25 && Date.now() < ende; runde += 1) {
      await klick(".kf-steps__btn");
      await klick(`[data-aufbau="${["kompakt", "suv", "van", "oldtimer"][runde % 4]}"]`);
      for (const z of ["innen/leicht", "sitze/leicht", "aussen/leicht", "felgen/leicht", "lack/leicht", "material/stoff", "tierhaare/keine", "geruch/keine", "dachhimmel/keine", "leasing/nein"]) await klick(`[data-zustand="${z}"]`);
      await klick("[data-weiter]");
      await klick(`[data-ziel="${["alltag", "wie_neu", "leasing"][runde % 3]}"]`);
      ablaeufe += 1;
    }
  } catch (error) {
    const skript = await grenze(page.evaluate(() => document.visibilityState));
    if (skript === "keine Antwort") haenger += 1;
    console.log(`DIAG ${name}: Stopp bei ${akt} nach ${ablaeufe} Abläufen, Skript ${skript}, ${error.message.split("\n")[0]}`);
    if (haenger <= 2) {
      await grenze(cdp.send("Debugger.pause"));
      await warte(1_500);
      // Rechnet der Renderer (R, viel CPU) oder wartet er (S)?
      try { console.log(execSync("for t in /proc/[0-9]*/task/[0-9]*; do read -r s < $t/stat 2>/dev/null && set -- ${s##*) } && echo \"$1 $((${12}+${13})) $(cat $t/comm) $(cat $t/wchan 2>/dev/null) $t\"; done | sort -k2 -nr | head -14", { shell: "/bin/bash" }).toString().replace(/^/gm, `DIAG ${name}: `)); } catch (e) { console.log("DIAG ps", e.message.slice(0, 200)); }
    }
  }
  await grenze(browser.close(), 4_000);
}
console.log(`DIAG ERGEBNIS ${name}: ${haenger} Hänger in ${ablaeufe} Abläufen`);
process.exit(0);
