import assert from "node:assert/strict";

const details = [
  { name: "White-Gloss Classic", slug: "classic", service: "Innenraumreinigung" },
  { name: "White-Gloss Signature", slug: "signature", service: "Lackkorrektur" },
  { name: "White-Gloss Ceramic", slug: "ceramic", service: "Keramikversiegelung" },
  { name: "White-Gloss Ceramic High End", slug: "high-end", service: "Keramikversiegelung" },
];

// The same assertions cover the untouched HTTP response and the interactive DOM.
export async function verifyPackageLinks(page, path, html = null) {
  const detail = details.find(({ slug }) => path === `/pakete/${slug}`);
  const source = path === "/leistungen" || detail;
  const result = await page.evaluate(({ html, source, directory }) => {
    const doc = html === null ? document : new DOMParser().parseFromString(html, "text/html");
    const readLink = (a) => ({ href: a.getAttribute("href"), label: a.textContent.trim() });
    if (source) {
      const selector = directory ? "main #pflege article h3 a[href]" : 'main nav[aria-label="Leistungen und Pakete"] a[href]';
      return [...doc.querySelectorAll(selector)].map(readLink);
    }
    const cards = doc.querySelectorAll('main .sh-pkg, main #paketkatalog > li, main li.gd-pack, main section[aria-labelledby="region-packages"] > ul > li');
    return [...cards].map((card) => ({
      heading: card.querySelector("h2, h3")?.textContent.trim(),
      links: [...card.querySelectorAll("a[href]")].map(readLink),
    }));
  }, { html, source: !!source, directory: path === "/leistungen" });
  if (source) {
    return (detail ? [detail] : details).map(({ service }) => {
      const target = `/leistungen/${service.toLowerCase()}`;
      const link = result.find(({ href, label }) => href === target && label.includes(service));
      assert.ok(link, `${path}: missing descriptive service link to ${target}`);
      return link;
    });
  }
  assert.equal(result.length, details.length, `${path}: expected four package cards`);
  for (const { name, slug } of details) {
    const card = result.find(({ heading }) => heading === name);
    assert.ok(card, `${path}: missing ${name}`);
    assert.equal(card.links.length, 1, `${path} ${name}: ${JSON.stringify(card.links)}`);
    const [link] = card.links;
    // Der Linktext nennt das Paket, statt viermal gleich „Paketdetails“ zu heißen (Lars, 25.12.2026).
    assert.ok(link.label.includes(name.replace(/^White-Gloss /, "")), `${path}: ${link.label}`);
    let target = `/pakete/${slug}`;
    if (path === "/freudenstadt-lossburg") target += "?standort=lossburg";
    if (path.startsWith("/abholservice/")) target += `?ort=${path.split("/").at(-1)}`;
    assert.equal(link.href, target, `${path} ${name}`);
  }
  return result;
}
