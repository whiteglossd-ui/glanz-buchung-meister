# White Gloss Detailing

Website und Buchungssystem für White Gloss Detailing, gebaut mit TanStack Start,
React, TypeScript, Tailwind CSS und Nitro. Die Produktionsarchitektur ist eine
Node-/SSR-Anwendung auf dem Hostinger-VPS.

## Verbindlich: kein lokales Hosting

Der Betreiber untersagt den Start der Website auf lokalen Rechnern, auch für
Vorschauen oder Tests. Entwicklungs-, Preview- und QA-Startbefehle brechen ab.
Vite blockiert auch direkte Dev-/Preview-Aufrufe. Der erzeugte Node-Build prüft
vor dem Laden der Anwendung seinen Ausführungskontext: nur das aktive Hostinger-
Release oder der vorhandene isolierte Linux-GitHub-CI-Job darf starten.
Es gibt keinen lokalen Freigabeschalter. Auch `CI=true` oder
`NODE_ENV=production` allein heben die Sperre nicht auf.

Dateibearbeitung, Installation, Builds, Lint und Typprüfung bleiben lokal
erlaubt. Keine Docker-, Tunnel- oder statischen Ersatzserver verwenden.
Die Projektsperre schützt die vorgesehenen Startwege; sie ist keine
Betriebssystem-Sicherheitsgrenze gegen absichtlich veränderten Code oder
beliebige andere Serverprogramme. Eine Aufhebung braucht eine neue
ausdrückliche Betreiberanweisung.

## Lokal bearbeiten, ohne Webserver

Benötigt werden Git, npm und Node.js `24` (wie in CI).

```sh
git clone https://github.com/whiteglossd-ui/glanz-buchung-meister.git
cd glanz-buchung-meister
npm ci
npm run typecheck
npm run build
```

Diese Schritte erstellen nur Dateien. Browserprüfungen verwenden
`https://white-gloss.de` und dürfen keine echten Kundenanfragen auslösen.

## Umgebungsvariablen

Login, Buchungen, Galerie, Ratgeber und dynamische Preise benötigen folgende
Umgebungsvariablen:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `DATABASE_URL` (die Anwendung liest keine alternativen Datenbankvariablen)
- `BETTER_AUTH_SECRET` (dauerhafter serverseitiger Wert, mindestens 32 Zeichen)
- `SUPABASE_SERVICE_ROLE_KEY` für den privaten Datei-Upload
- `RESEND_API_KEY` und `MAIL_FROM` für Buchungsmails

Der Release-Check prüft diese Betriebsfunktionen vor der Freigabe. Ohne
vollständige Konfiguration oder mit unpassendem Datenbankschema antwortet ein
Produktionsbuild mit 503. Die isolierten Flowtests laufen ausschließlich im
vorhandenen Linux-GitHub-CI-Job, nicht auf Entwicklerrechnern.

Für die Anzeigenmessung (jeweils optional — ohne die Variablen bleibt die
betreffende Anbindung vollständig inaktiv):

- `VITE_GOOGLE_ADS_CONVERSION_ID` und `VITE_GOOGLE_ADS_CONVERSION_LABEL`
- `VITE_META_PIXEL_ID` — Meta Pixel im Browser
- `META_PIXEL_ID` und `META_CAPI_ACCESS_TOKEN` — serverseitige Conversions API
- `META_TEST_EVENT_CODE` — optional, für den Testereignis-Reiter im Events Manager

Google-Tag und Meta-Pixel laden ausschließlich nach erteilter
Cookie-Einwilligung. Ohne Zustimmung wird weder ein Skript geladen noch ein
Ereignis gesendet — auch serverseitig nicht.

Zugangsdaten gehören in die geschützten Umgebungsvariablen des
Produktionshostings. Für lokale Builds sind keine Produktionsgeheimnisse nötig.
Geheimnisse dürfen nicht
in Git veröffentlicht werden. `META_CAPI_ACCESS_TOKEN` darf nicht mit
`VITE_`-Präfix gesetzt werden, sonst landet das Token im öffentlichen
Browser-Bundle.

## Prüfen und bauen

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Der Build greift auf keine Datenbank zu. Vor einem freigegebenen Produktionsstart
muss das tatsächliche Datenbankziel bestätigt, mit `npm run db:migrate` aktualisiert
und mit `npm run check:release` lesend geprüft sein. Beide Befehle laufen im
geschützten Serverkontext; Secretwerte niemals in Befehlszeilen oder Chat kopieren.

Den Produktionsstart übernimmt ausschließlich die vorhandene systemd-Unit auf
Hostinger aus dem aktiven Release. Der direkte lokale Aufruf des Node-Builds ist
gesperrt. `npm run test:release` bleibt dem Linux-GitHub-CI-Job vorbehalten.

Zusätzliche Produktions- und SEO-Prüfungen:

```sh
npm run smoke:production
npm run audit:domain-migration
npm run lighthouse:mobile
npm run lighthouse:desktop
```

## Deployment

Nach erfolgreicher Pflicht-CI für `main` veröffentlicht GitHub Actions
automatisch auf Hostinger und prüft die Live-Website. Build, Start,
Zugangsdaten und Rückfall sind in [`docs/deployment.md`](docs/deployment.md) dokumentiert.

Die technischen Quality Gates sind in
[`docs/quality-gates.md`](docs/quality-gates.md) dokumentiert.

Der neue Ablauf mit persönlicher Inhaberbestätigung, Abgabeplätzen, Audit,
dauerhaftem Nachrichtenversand und dem Timer auf Hostinger steht in
[`docs/booking-workflow-operations.md`](docs/booking-workflow-operations.md).
Die vorhandene Meta Cloud API wird anhand von
[`docs/whatsapp-setup.md`](docs/whatsapp-setup.md) verbunden; `.env.example`
enthält ausschließlich leere Konfigurationsfelder.

## SEO

Dokumentation des SEO-Standards (Stand 30.11.2026, Branch `vibe/seo-sandbox-e75b81`).

### Stammdaten (NAP) — überall identisch

Zentrale Quelle ist `src/data/site.ts` (`site`): White-Gloss Detailing, Inhaber Lars
Hägele, Arnistal 27, 72160 Horb am Neckar, Tel. 0152 33540284 (`tel:+4915233540284`),
Mo–Fr 09:00–17:00, Geo 48.4155662 / 8.6249998. Neuer Standort Loßburg ab Mitte Januar
2027 (`src/data/home-location.ts`, Adresse folgt). Pakete: Classic ab 149 € (ca. 3 Std.),
Signature ab 349 € (ca. 6 Std.), Ceramic ab 899 € (ca. 2 Tage, Abholung bis 60 km inkl.).

### URL-Schema und Weiterleitungen

- Leistungsseiten liegen auf Top-Level-URLs, alte `/leistungen/[slug]` antworten mit 301:
  `/fahrzeugaufbereitung-horb-am-neckar`, `/keramikversiegelung`, `/lackpolitur-lackkorrektur`,
  `/innenraumreinigung`, `/leasingrueckgabe-aufbereitung`, `/lederpflege`, `/ozon-behandlung`,
  `/scheinwerferaufbereitung` (Mapping: `src/lib/service-seo.ts` → `servicePath()`).
  `/polsterreinigung` ist Themenseite; `/autofolierung` → 301 `/folierung`;
  `/smart-repair`, `/dellen-druecken`, `/folierung`, `/lackierarbeiten` bleiben eigene Seiten.
- Ortsseiten: `/fahrzeugaufbereitung-[ort]` für alle 20 Abholorte
  (`/abholservice/[ort]` → 301, Mapping: `src/lib/local-paths.ts` → `cityPath()`).
  Freudenstadt/Loßburg mit „Neueröffnung Mitte Januar 2027" + Early-Interest-CTA.
- Standortseite: `/standort-horb-am-neckar` (NAP-Block, Öffnungszeiten, Anfahrt, Karte).
- Sitemap: `src/data/sitemap-static.xml` (Inventar), Auslieferung gefiltert über
  `filterIndexableSitemap` in `src/lib/seo-policy.ts`; `public/robots.txt` verweist auf die
  Sitemap und sperrt `/admin`, `/login`, `/danke`, `/api/`.

### Title- und Meta-Konventionen

- Leistungen: `[Leistung] in Horb am Neckar & Freudenstadt | White-Gloss`
  (`serviceCanonicalTitle`/`serviceCanonicalDescriptions` in `src/lib/service-seo.ts`),
  Description ≤ 155 Zeichen mit CTA.
- Orte: `Fahrzeugaufbereitung [Ort] mit Abholung | White Gloss` (`cityPageSeoCopy` in
  `src/lib/city-page-seo.ts`), regionale Seiten mit „Neueröffnung 2027“.
- Ratgeber: `[Thema] – Ratgeber | White-Gloss Detailing` (in `src/routes/ratgeber.$slug.tsx`),
  Description aus dem Excerpt, auf ≤ 155 Zeichen gekürzt.
- Jede Seite: genau ein Title, eine H1, selbstreferenzierendes Canonical, OG- und
  Twitter-Tags über `pageHead()` (`src/lib/seo.ts`).

### Strukturierte Daten (JSON-LD im `<head>`)

Über `withJsonLd(pageHead(...), jsonLd)` (`src/lib/seo-head.ts`) landet JSON-LD per
TanStack-Head als `<script type="application/ld+json">` im `<head>` des SSR-HTML.
- `localBusinessJsonLd()` (`src/lib/seo.ts`): AutomotiveBusiness (Horb) + Loßburg-Zweig,
  priceRange `€€`, Geo, Öffnungszeiten, areaServed, OfferCatalog.
- Pro Leistungsseite Service + BreadcrumbList (`servicePageJsonLd`), pro Ortsseite
  Service + BreadcrumbList (`cityPageJsonLd`), FAQPage auf `/faq` (`faqPageJsonLd`),
  BlogPosting + BreadcrumbList auf Ratgeber-Seiten, OfferCatalog auf `/preise`.
- Keine AggregateRating/Review-Schemas: es werden nur echte Google-Bewertungen
  angezeigt, keine erfundenen Sterne.

### Messungen

Baseline vor der SEO-Menge: `reports/lighthouse-baseline-2026-11-30.md` (LHCI mobil+desktop
gegen die Produktion, alle Kategorien 100) und `reports/seo-baseline-2026-11-30.md`
(Crawl aller Sitemap-URLs). Nach dem Merge: gleicher LHCI-Lauf + Crawl als
`reports/*-after-*.md` mit Delta; zusätzlich wöchentliches CI-Lighthouse
(`.github/workflows/lighthouse-audit.yml`).
