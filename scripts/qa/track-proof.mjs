import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
const env = parseEnv(await readFile(".env", "utf8"));
const ads = env.VITE_GOOGLE_ADS_CONVERSION_ID,
  ga = env.VITE_GA4_MEASUREMENT_ID;
const events = (page) =>
  page.evaluate(() => (window.dataLayer ?? []).map((args) => Array.from(args)));
export async function checkContacts(page, accepted, network) {
  const commands = await events(page);
  assert.deepEqual(
    commands
      .filter((e) => e[0] === "config")
      .map((e) => e[1])
      .sort(),
    accepted ? [ads, ga].sort() : [],
  );
  if (accepted)
    assert.ok(
      commands.some(
        (e) =>
          e[0] === "consent" &&
          e[2].analytics_storage === "granted" &&
          e[2].ad_storage === "granted",
      ),
    );
  for (const [selector, channel] of [
    ['a[href^="tel:"]', "phone"],
    ['a[href^="https://api.whatsapp.com/"]', "whatsapp"],
    ['a[href^="mailto:"]', "email"],
  ]) {
    const before = (await events(page)).length;
    await page
      .locator('[data-shell="public"] ' + selector)
      .first()
      .evaluate((anchor) => {
        anchor.addEventListener("click", (event) => event.preventDefault(), { once: true });
        anchor.click();
      });
    const delta = (await events(page)).slice(before).filter((e) => e[0] === "event");
    const expected = channel === "email" ? ["email_click"] : ["cta_click", channel + "_click"];
    assert.deepEqual(
      delta.map((e) => e[1]),
      accepted ? expected : [],
    );
    for (const [, key, values] of delta) {
      assert.equal(values.channel, channel);
      assert.equal(values.send_to, ga);
    }
    console.log(
      "TRACK",
      accepted ? "accepted" : "rejected",
      channel,
      JSON.stringify(delta.map((e) => e[1])),
    );
  }
  await checkReceipt(page, false);
  assert.equal(network.length, accepted ? 1 : 0);
}
export async function checkReceipt(page, accepted) {
  const commands = await events(page);
  const hits = (key) => commands.filter((e) => e[0] === "event" && e[1] === key);
  assert.equal(hits("generate_lead").length, Number(accepted));
  assert.equal(hits("conversion").length, Number(accepted));
  if (accepted) {
    assert.equal(hits("generate_lead")[0][2].send_to, ga);
    // Die Vorgangsnummer steht nur noch auf der Seite, nicht in der Adresse.
    const reference = (await page.locator("main").innerText()).match(/WG-\d+/)?.[0];
    assert.ok(reference);
    assert.ok(!JSON.stringify(commands).includes(reference), "Google must not receive the booking reference");
    assert.deepEqual(hits("conversion")[0][2], {
      send_to: ads + "/" + env.VITE_GOOGLE_ADS_CONVERSION_LABEL,
      value: 1,
      currency: "EUR",
    });
  }
}
