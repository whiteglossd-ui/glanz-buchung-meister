// Vorübergehende Diagnose (wird vor dem Merge entfernt): Die Handy-Ansicht des Konfigurators bleibt in der CI manchmal stehen.
// Jede Variante schaltet eine Sache aus und zählt, wie oft die Seite hängt. Läuft nur im isolierten Prüfserver.
import { execSync, spawn } from "node:child_process";
import { chromium } from "playwright";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
// Beide Hänger der ersten Runde kamen bei genau demselben Klick (5. Runde), der Renderer rechnete nicht. Verdacht: Chromium selbst.
const VARIANTEN = {
  basis: [],
  "basis-2": [],
  "ohne-nebenlaeufiges-uebersetzen": ["--js-flags=--no-concurrent-recompilation"],
  "gc-ein-thread": ["--js-flags=--single-threaded-gc"],
};
const name = process.argv[2];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const grenze = (arbeit, ms = 3_000) => Promise.race([arbeit.catch((e) => "Fehler " + e.message.split("\n")[0]), warte(ms).then(() => "keine Antwort")]);

if (!name) {
  await Promise.all(Object.keys(VARIANTEN).map((v) => new Promise((fertig) => {
    spawn(process.execPath, ["scripts/qa/diagnose-haenger.mjs", v], { stdio: "inherit" }).on("close", fertig);
  })));
  process.exit(0);
}

const ende = Date.now() + 330_000;
let ablaeufe = 0, haenger = 0, browserzahl = 0;
while (Date.now() < ende) {
  const browser = await chromium.launch({ args: VARIANTEN[name] });
  browserzahl += 1;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce", extraHTTPHeaders: qaClientHeaders("responsive", `diagnose-${name}`) });
  await context.route("**/*", (route) => new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(6_000);
  page.on("crash", () => console.log(`DIAG ${name}: Renderer abgestürzt`));
  page.on("pageerror", (e) => console.log(`DIAG ${name}: pageerror ${e.message.slice(0, 200)}`));
  let akt = "Start";
  const klick = async (selector) => { akt = selector; await page.locator(selector).first().click(); };
  try {
    await page.goto(`${qaBase}/konfigurator`, { waitUntil: "networkidle" });
    await page.screenshot({ fullPage: true });
    for (let runde = 0; runde < 6 && Date.now() < ende; runde += 1) {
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
    if (skript === "keine Antwort" && haenger <= 2) {
      // Alle Threads der eigenen Renderer: Zustand, Rechenzeit, Wartegrund. Danach: Erholt sich die Seite?
      try {
        console.log(execSync(`for p in /proc/[0-9]*; do
          tr '\\0' ' ' < $p/cmdline 2>/dev/null | grep -q -- '--type=renderer' || continue
          [ "$(awk '{print $3}' $p/stat)" = Z ] && continue
          echo "Renderer $p, Elternprozess $(awk '/PPid/{print $2}' $p/status), $(grep VmRSS $p/status)"
          for t in $p/task/*; do s=$(sed 's/.*) //' $t/stat); set -- $s; echo "  $(cat $t/comm) $1 cpu=$((\${12}+\${13})) $(cat $t/wchan 2>/dev/null) sys=$(cat $t/syscall 2>/dev/null)"; done
        done`, { shell: "/bin/bash" }).toString().replace(/^/gm, `DIAG ${name}: `));
      } catch (e) { console.log("DIAG ps", e.message.slice(0, 300)); }
      await warte(15_000);
      console.log(`DIAG ${name}: 15 s später: ${await grenze(page.evaluate(() => document.visibilityState))}`);
    }
  }
  await grenze(browser.close(), 4_000);
}
console.log(`DIAG ERGEBNIS ${name}: ${haenger} Hänger in ${browserzahl} Browsern, ${ablaeufe} Abläufen`);
process.exit(0);
