import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isMarkdownPagePath,
  pageMarkdownResponse,
  SITE_ORIGIN,
  wantsPageMarkdown,
} from "./agent-discovery.ts";
import { decodeEntities, htmlToMarkdown, mainHtml } from "./html-to-markdown.ts";
import { site } from "../src/data/site.ts";

const page = (main: string) =>
  `<!doctype html><html><head><title>x</title><style>.a{}</style></head><body><header>Menü</header><main id="inhalt">${main}</main><footer>Fuß</footer></body></html>`;

test("the Markdown origin is the site's canonical origin", () => {
  assert.equal(SITE_ORIGIN, site.origin);
});

test("only public page paths get a Markdown representation", () => {
  for (const path of ["/", "/preise", "/leistungen/keramikversiegelung", "/abholservice/nagold"]) assert.ok(isMarkdownPagePath(path), path);
  for (const path of ["/admin", "/admin/studio", "/api/availability", "/login", "/auftragsstatus", "/danke", "/_serverFn/x", "/robots.txt", "/media/a.webp"])
    assert.equal(isMarkdownPagePath(path), false, path);
  assert.equal(wantsPageMarkdown("/preise", "GET", "text/markdown"), true);
  assert.equal(wantsPageMarkdown("/preise", "GET", "text/html,*/*"), false);
  assert.equal(wantsPageMarkdown("/preise", "POST", "text/markdown"), false);
  assert.equal(wantsPageMarkdown("/", "GET", "text/markdown"), false);
  assert.equal(wantsPageMarkdown("/admin", "GET", "text/markdown"), false);
});

test("main content becomes Markdown without decorative, hidden or interactive parts", () => {
  const html = page(
    '<section><p class="kicker">Preis<span class="wg-break" aria-hidden="true"></span>übersicht</p>' +
    '<h1>Was kostet eine Fahrzeug<span aria-hidden="true"></span>aufbereitung?</h1>' +
    '<p>Ab 149&nbsp;€ inkl. 19 % MwSt. <strong>Classic</strong> &amp; <em>mehr</em>.</p>' +
    '<a href="#buchung">Termin</a><a href="/kontakt">Kontakt</a>' +
    '<figure aria-hidden="true"><img src="/a.webp" alt=""><figcaption>Deko</figcaption></figure>' +
    '<script>alert(1)</script><style>.x{}</style><svg><path d=""/></svg>' +
    '<form><label>Name<input name="n"></label><button>Senden</button></form></section>' +
    '<h2>Pakete</h2><ol><li><h3>Classic</h3><span>ab 149 €</span><ul><li>Handwäsche</li><li>Felgen</li></ul></li><li>Signature</li></ol>' +
    '<dl><dt>Classic</dt><dd>ab 186,25 €</dd></dl>' +
    '<details><summary>Wie lange dauert es?</summary><p>Ca. 3 Std.</p></details>' +
    '<table><caption>Abholung</caption><thead><tr><th>Entfernung</th><th>Preis</th></tr></thead>' +
    '<tbody><tr><td>Bis 10 km</td><td>Kostenlos</td></tr></tbody></table>' +
    '<p>Zeile<br>zwei</p><a href="javascript:void(0)">x</a>',
  );
  const markdown = htmlToMarkdown(mainHtml(html) ?? "", "https://white-gloss.de/preise");
  assert.equal(markdown, [
    "Preisübersicht",
    "",
    "# Was kostet eine Fahrzeugaufbereitung?",
    "",
    "Ab 149 € inkl. 19 % MwSt. **Classic** & _mehr_.",
    "",
    "[Termin](https://white-gloss.de/preise#buchung) [Kontakt](https://white-gloss.de/kontakt)",
    "",
    "## Pakete",
    "",
    "1. Classic ab 149 €",
    "   - Handwäsche",
    "   - Felgen",
    "2. Signature",
    "",
    "Classic: ab 186,25 €",
    "",
    "**Wie lange dauert es?**",
    "",
    "Ca. 3 Std.",
    "",
    "Abholung",
    "",
    "| Entfernung | Preis |",
    "| --- | --- |",
    "| Bis 10 km | Kostenlos |",
    "",
    "Zeile",
    "zwei",
    "",
    "x",
    "",
  ].join("\n"));
  for (const hidden of ["alert", "Deko", "Senden", "Name", "Menü", "Fuß", ".x{}"]) assert.ok(!markdown.includes(hidden), hidden);
});

test("links that wrap headings or paragraphs keep their target", () => {
  const html = page(
    '<div><a href="/luxusfahrzeuge"><h3>Luxus- und Sammlerfahrzeuge</h3><p>Persönliche Besichtigung.</p></a>' +
    '<a href="/b2b"><p>Firmenwagen</p></a></div><p>Vorher <a href="/faq"><span>FAQ</span></a> danach</p>',
  );
  assert.equal(htmlToMarkdown(mainHtml(html) ?? "", "https://white-gloss.de/leistungen"), [
    "### [Luxus- und Sammlerfahrzeuge](https://white-gloss.de/luxusfahrzeuge)",
    "",
    "Persönliche Besichtigung.",
    "",
    "[Firmenwagen](https://white-gloss.de/b2b)",
    "",
    "Vorher [FAQ](https://white-gloss.de/faq) danach",
    "",
  ].join("\n"));
});

test("nested lists indent by the width of the parent marker", () => {
  const html = page("<ul><li>A<ol><li>B<ul><li>C</li></ul></li></ol></li></ul><ol start=\"9\"><li>X<ul><li>Y</li></ul></li><li>Z<ul><li>W</li></ul></li></ol>");
  assert.equal(htmlToMarkdown(mainHtml(html) ?? "", "https://white-gloss.de/"), [
    "- A",
    "  1. B",
    "     - C",
    "",
    "9. X",
    "   - Y",
    "10. Z",
    "    - W",
    "",
  ].join("\n"));
});

test("entities decode, unknown entities stay as written", () => {
  assert.equal(decodeEntities("A &amp; B &lt;c&gt; &#x27;d&#39; &quot;e&quot; &nbsp;&unknown;"), "A & B <c> 'd' \"e\"  &unknown;");
});

test("a rendered HTML page becomes a Markdown response; other answers pass through", async () => {
  const html = new Response(page("<h1>Kontakt</h1><p>Arnistal 27</p>"), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "set-cookie": "a=b" },
  });
  const response = await pageMarkdownResponse(html, "/kontakt", "GET");
  assert.ok(response);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/markdown; charset=utf-8");
  assert.equal(response.headers.get("vary"), "Accept");
  assert.equal(response.headers.get("x-robots-tag"), "noindex");
  assert.equal(response.headers.get("set-cookie"), null);
  assert.match(response.headers.get("link") ?? "", /<\/kontakt>; rel="alternate"; type="text\/markdown"/);
  const body = await response.text();
  assert.match(body, /^# Kontakt\n\nArnistal 27\n/);
  assert.match(body, /Quelle: https:\/\/white-gloss\.de\/kontakt/);
  const head = await pageMarkdownResponse(new Response(page("<h1>K</h1>"), { headers: { "content-type": "text/html" } }), "/kontakt", "HEAD");
  assert.equal(await head?.text(), "");
  assert.equal(await pageMarkdownResponse(new Response("nf", { status: 404, headers: { "content-type": "text/html" } }), "/x", "GET"), undefined);
  assert.equal(await pageMarkdownResponse(new Response("{}", { headers: { "content-type": "application/json" } }), "/x", "GET"), undefined);
  assert.equal(await pageMarkdownResponse(new Response("<p>ohne main</p>", { headers: { "content-type": "text/html" } }), "/x", "GET"), undefined);
  assert.equal(await pageMarkdownResponse("text", "/x", "GET"), undefined);
});
