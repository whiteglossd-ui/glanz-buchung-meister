import assert from "node:assert/strict";
import { qaBase } from "./ports.mjs";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
export async function packageFocus(page, engine, width) {
  for (const [slug, extra] of [["classic", "ozon"], ["signature", "ozon"], ["ceramic", "ozon"], ["high-end", "leder-repair"]]) {
    await page.goto(qaBase + "/pakete/" + slug, { waitUntil: "load" });
    await page.locator("main fieldset[data-ready]").waitFor();
    const decline = page.getByRole("button", { name: "Ablehnen", exact: true });
    if (await decline.isVisible()) await decline.click();
    const first = page.locator("main fieldset input:enabled").first();
    await first.focus();
    await page.keyboard.press("Tab");
    const focus = page.locator("main fieldset input:focus");
    await focus.waitFor({ timeout: 3000 });
    assert.ok(
      await focus.evaluate((el) => {
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const style = getComputedStyle(el),
          b = el.getBoundingClientRect();
        return (
          el.matches(":focus-visible") &&
          parseFloat(style.outlineWidth) > 0 &&
          style.outlineStyle !== "none" &&
          document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === el
        );
      }),
      engine + " " + slug + " focus",
    );
    await page.keyboard.press("Space");
    assert.ok(await focus.isChecked());
    assert.match(
      await page.locator("main a[href*='paket=']").last().getAttribute("href"),
      new RegExp("extras=" + extra),
    );
    console.log("FOCUS", engine, width, slug, "Tab, outline, Space,", extra);
  }
}
