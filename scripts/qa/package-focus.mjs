import assert from "node:assert/strict";
import { qaBase } from "./ports.mjs";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
/** Tastatur auf den Paketseiten: Der Hauptknopf ist sichtbar im Fokus und nimmt das Paket mit in den Konfigurator. */
export async function packageFocus(page, engine, width, settle = () => page.waitForLoadState("networkidle")) {
  for (const [slug, name] of [["classic", "Classic"], ["signature", "Signature"], ["ceramic", "Ceramic"], ["high-end", "Ceramic High End"]]) {
    await page.goto(qaBase + "/pakete/" + slug, { waitUntil: "networkidle" });
    const decline = page.getByRole("button", { name: "Ablehnen", exact: true });
    if (await decline.isVisible()) await decline.click();
    const cta = page.locator("main .phero a[href^='/konfigurator']");
    assert.equal(await cta.count(), 1, engine + " " + slug + ": one main action in the hero");
    // Safari springt mit Tab nur zu Feldern, deshalb Fokus setzen und die sichtbare Markierung über die Tastatur auslösen.
    await page.keyboard.press("Tab");
    await cta.focus();
    assert.ok(
      await cta.evaluate((el) => {
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const style = getComputedStyle(el),
          b = el.getBoundingClientRect();
        return (
          el.matches(":focus-visible") &&
          parseFloat(style.outlineWidth) > 0 &&
          style.outlineStyle !== "none" &&
          el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
        );
      }),
      engine + " " + slug + " focus",
    );
    await page.keyboard.press("Enter");
    await page.waitForURL((url) => url.pathname === "/konfigurator" && url.searchParams.get("paket") === slug);
    const note = page.locator("[data-vorgemerkt]");
    await note.waitFor({ state: "visible" });
    assert.ok((await note.innerText()).includes("Paket " + name + "."), await note.innerText());
    await settle();
    console.log("FOCUS", engine, width, slug, "outline, Enter, vorgemerkt");
  }
}
