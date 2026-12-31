import { readFileSync } from "node:fs";

const styles = readFileSync(new URL("./contact-card.css", import.meta.url), "utf8");
const utf8 = new TextEncoder();

function text(value) {
  return String(value ?? "");
}

function escapeHtml(value) {
  return text(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function webUrl(value, field) {
  const original = text(value);
  let parsed;
  try {
    parsed = new URL(original);
  } catch {
    throw new TypeError(`Invalid contact URL: ${field}`);
  }
  if (
    !/^https?:$/.test(parsed.protocol) ||
    /[\u0000-\u0020\u007f]/u.test(original)
  ) {
    throw new TypeError(`Invalid contact URL: ${field}`);
  }
  return parsed.href;
}

function readContact(contact) {
  if (!contact || typeof contact !== "object") {
    throw new TypeError("Contact data is required");
  }
  const result = Object.fromEntries(
    [
      "name",
      "owner",
      "tagline",
      "hours",
      "appointment",
      "phone",
      "phoneDisplay",
      "email",
      "street",
      "postalCode",
      "city",
      "country",
      "instagramHandle",
    ].map((key) => [key, text(contact[key])]),
  );
  if (!result.name.trim()) throw new TypeError("Contact name is required");
  if (!/^\+?[0-9]{6,20}$/.test(result.phone)) {
    throw new TypeError("Contact phone must contain an optional + and digits");
  }
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(result.email)) {
    throw new TypeError("Invalid contact email");
  }
  result.phoneDisplay ||= result.phone;
  for (const key of ["website", "whatsapp", "instagram", "cardUrl"]) {
    result[key] = webUrl(contact[key], key);
  }
  result.facebook = contact.facebook
    ? webUrl(contact.facebook, "facebook")
    : null;
  return result;
}

const iconPaths = {
  contact:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M5 16c0-2 6-2 6 0m3-7h4m-4 4h4"/>',
  chat: '<path d="M20 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.7-.8L3 21l1.8-4.8a9 9 0 0 1-.8-3.7A8.5 8.5 0 0 1 12.5 4 7.5 7.5 0 0 1 20 11.5Z"/><path d="M8 9c.4 3.4 2.6 5.6 6 6l1-2-2-1-1 1-2-2 1-1-1-2Z"/>',
  phone:
    '<path d="m8 3 2 5-3 2a16 16 0 0 0 7 7l2-3 5 2v4a1 1 0 0 1-1 1C10.6 20.5 3.5 13.4 3 4a1 1 0 0 1 1-1Z"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
};

function icon(name, className = "icon") {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconPaths[name]}</svg>`;
}

function action(href, label, iconName, download = false) {
  const attributes = download ? ' download="White-Gloss-Detailing.vcf" type="text/vcard"' : "";
  return `<a class="action${download ? " primary" : ""}" href="${escapeHtml(href)}"${attributes}>${icon(iconName)}${escapeHtml(label)}</a>`;
}

/** Regular anchors and the download remain available without JavaScript. */
export function renderContactCard(contact, brandImage = null) {
  const c = readContact(contact);
  const h = escapeHtml;
  const url = (path) => h(new URL(path, c.website).href);
  const loc = contact.location;
  const logo = brandImage
    ? `<img class="logo" src="${h(brandImage.src)}" width="${Number(brandImage.width)}" height="${Number(brandImage.height)}" alt="Auto-Logo von ${h(c.name)}" fetchpriority="high">`
    : "";
  const packageLinks = contact.packages.map((pack) => `<a class="package" href="${h(webUrl(pack.url, "package"))}">
          <span class="pack-name"><span class="sr">Paketdetails für </span>${h(pack.name)}</span><span class="pack-price">ab ${h(Number(pack.price).toLocaleString("de-DE"))} €</span>${icon("arrow")}
        </a>`).join("\n        ");
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#07080a">
  <meta name="robots" content="noindex,follow">
  <meta name="description" content="Kontakt und Termine bei White-Gloss Detailing. Pakete, Preise, Fahrzeugannahme und Hol- und Bringservice in Horb am Neckar und Loßburg.">
  <title>White-Gloss Detailing · Digitale Visitenkarte</title>
  <link rel="canonical" href="${h(c.cardUrl)}">
  <link rel="icon" href="/favicon.ico">
  <link rel="preload" href="/fonts/de-v1/bc-300.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/de-v1/wg-headline-v3.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/de-v1/barlow-400.woff2" as="font" type="font/woff2" crossorigin>
  <style>${styles}</style>
  <script type="module" src="/visitenkarte.js"></script>
</head>
<body>
  <a class="skip" href="#kontakt">Zu den Kontaktmöglichkeiten</a>
  <main class="card" id="main-content" tabindex="-1">
    <div class="hero">
      <header class="identity">
        ${logo}
        <h1>${h(c.name)}</h1>
        <p class="tagline">${h(c.tagline)}</p>
        <p class="rating">${h(contact.rating)}</p>
        <p class="slogan">${h(contact.slogan)}</p>
      </header>
      <nav class="actions" id="kontakt" aria-label="Kontaktmöglichkeiten">
        ${action("/visitenkarte.vcf", "Kontakt speichern", "contact", true)}
        ${action(`tel:${c.phone}`, "Anrufen", "phone")}
        ${action(c.whatsapp, "WhatsApp", "chat")}
        ${action(url("/konfigurator"), "Preis berechnen", "arrow")}
        ${action(url("/preise"), "Pakete und Preise", "arrow")}
      </nav>
    </div>
    <section class="section" aria-labelledby="pakete">
      <h2 id="pakete">Pakete</h2>
      <p class="hint">Für die Klasse Kompakt, ${h(contact.vatNote)}</p>
      <div class="packages">
        ${packageLinks}
      </div>
    </section>
    <section class="section" aria-labelledby="abholung">
      <h2 id="abholung">Hol- und Bringservice</h2>
      <p class="pickup copy">Kostenlos in ${h(contact.freePickupLocations)}. Für alle anderen Orte gilt der Preis nach Entfernung ab Horb am Neckar. Wir starten morgens in Horb.</p>
    </section>
    <section class="section" aria-labelledby="standorte">
      <h2 id="standorte">Standorte und Annahme</h2>
      <div class="location-grid">
        <div>
          <h3>${h(c.city)}</h3>
          <p class="copy">Büro und Fahrzeugannahme</p>
          <address>${h(c.street)}<br>${h(c.postalCode)} ${h(c.city)}</address>
        </div>
        <div>
          <h3>${h(loc.name)}</h3>
          <p class="copy">Werkstatt ab 01.01.2027</p>
          <address>${h(loc.street)}<br>${h(loc.postalCode)} ${h(loc.name)}</address>
          <p class="copy">Annahme nach bestätigtem Termin in der Tiefgarage unter dem Kasino.</p>
        </div>
      </div>
      <section class="hours" aria-labelledby="werkstattzeiten">
        <h3 id="werkstattzeiten">Werkstattzeiten</h3>
        <p class="copy">${h(c.hours)}</p>
        <p class="copy">${h(c.appointment)}</p>
      </section>
    </section>
    <section class="section" aria-labelledby="inhaber">
      <h2 id="inhaber">${h(c.owner)}</h2>
      <p class="copy">Inhaber · ${h(c.phoneDisplay)}</p>
      <div class="links">
        <a href="mailto:${h(c.email)}">${h(c.email)}</a>
        <a href="${h(webUrl(contact.reviewUrl, "review"))}">Google-Bewertung schreiben</a>
        <a href="${h(c.instagram)}">Instagram</a>
      </div>
    </section>
    <footer>
      <div class="links"><a href="${url("/impressum")}">Impressum</a><a href="${url("/datenschutz")}">Datenschutz</a></div>
      <button type="button" id="cookie-settings" hidden>Cookie-Einstellungen</button>
    </footer>
  </main>
  <section class="consent" id="consent" role="dialog" aria-modal="false" aria-labelledby="consent-title" aria-describedby="consent-text" hidden>
    <strong id="consent-title">Cookie-Einstellungen</strong>
    <p id="consent-text">Erst mit „Akzeptieren“ laden wir Google Ads, Google Analytics und das Meta-Pixel, um Werbung und Besuche auszuwerten. Mehr in der <a href="${url("/datenschutz")}">Datenschutzerklärung</a>.</p>
    <div class="consent-actions"><button class="action" id="reject" type="button">Ablehnen</button><button class="action primary" id="accept" type="button">Akzeptieren</button></div>
  </section>
</body>
</html>
`;
}


function escapeVCardText(value) {
  return text(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

// Count UTF-8 octets, including the leading space on each continuation line.
// Iteration over code points keeps multibyte characters and surrogate pairs intact.
function foldVCardLine(line) {
  const parts = [];
  let part = "";
  let bytes = 0;
  for (const character of line) {
    const size = utf8.encode(character).length;
    if (bytes + size > 75) {
      parts.push(part);
      part = " ";
      bytes = 1;
    }
    part += character;
    bytes += size;
  }
  parts.push(part);
  return parts.join("\r\n");
}

/** Render a deterministic vCard 3.0 with CRLF endings and UTF-8-safe line folding. */
export function renderVCard(contact) {
  const c = readContact(contact);
  const e = escapeVCardText;
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${e(c.name)}`,
    `N:${e(c.name)};;;;`,
    `ORG:${e(c.name)}`,
    "X-ABShowAs:COMPANY",
    `TEL;TYPE=WORK,CELL,VOICE:${c.phone}`,
    `EMAIL;TYPE=INTERNET,WORK:${e(c.email)}`,
    `ADR;TYPE=WORK:;;${e(c.street)};${e(c.city)};;${e(c.postalCode)};${e(c.country)}`,
    `SOURCE:${c.cardUrl}`,
  ];
  const links = [
    c.website,
    c.whatsapp,
    c.instagram,
    ...(c.facebook ? [c.facebook] : []),
    c.cardUrl,
  ];
  lines.push(...links.map((url) => `URL:${url}`));
  const notes = [
    c.owner ? `Ansprechpartner: ${c.owner}` : "",
    c.tagline,
    c.hours ? `Werkstattzeiten ${c.hours}` : "",
    c.appointment,
  ].filter(Boolean);
  if (notes.length) lines.push(`NOTE:${e(notes.join("\n"))}`);
  lines.push("END:VCARD");
  return `${lines.map(foldVCardLine).join("\r\n")}\r\n`;
}
