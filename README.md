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
npm ci --ignore-scripts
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
npm run typecheck:functions
npm run check:design-content
node --test src/lib/seo-policy.test.ts src/lib/seo-intents.test.ts
npx vitest run src/lib/city-seo.test.ts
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

## Öffentliche Seiten und Medien

Die Lesegrößen, Kontraste und Abstände der öffentlichen Seiten stehen in
`src/styles/reading.css`. `src/lib/page-motion.ts` beobachtet nur Text und
dekorative Bildflächen. Texte sind schon im HTML sichtbar. Ohne JavaScript
oder bei reduzierter Bewegung bleiben Bild und Text ruhig. Die mobile
Schnellnavigation öffnet das bestehende Menü und das Kontaktfenster.
`Rundum-Service (Weiß ich noch nicht)` hat keine eigene Preisstufe.

Die Startseite zeigt zuerst das passende Studio-Standbild. Erst beim Scrollen
wird die freigegebene achtsekündige Fahrt vom Lack ins Cockpit geladen
([Herkunft und Schnitt](public/media/scroll-film/studio-journey/HERKUNFT.md)).
Nur die Bildebene bleibt während der beiden Kapitel im Blick. Die Wiedergabe
folgt der Scrollposition, auch rückwärts. Bei geringer Bildschirmhöhe, langsamer
Verbindung, Datensparmodus oder reduzierter Bewegung bleibt das Standbild.
Der Schriftzug vor dem Scheinwerfer läuft nur im Sichtbereich und lässt sich
per Tastatur oder Schaltfläche pausieren. Ohne JavaScript oder bei reduzierter
Bewegung bleibt der vollständige Schriftzug statisch. Das Bild auf
`/luxusfahrzeuge` ist die im Projekt dokumentierte schwarze Mercedes S-Klasse
(`own-11`, siehe [Bildnachweis](docs/onpage-fahrzeugaufbereitung-2026-11-30.md)).
Die Fotoübersicht nutzt nur die bereits veröffentlichten Zuordnungen in
`src/data/customer-photos.ts` und freigegebene Studioeinträge. Die Zuordnung
zu BMW und Mercedes erfolgt anhand der bekannten Aufnahmeserien.
Unbekannte Serien behalten die redaktionellen Bildangaben. Neue Medien
benötigen einen eigenen Nutzungsnachweis. Die Ergebnisfotos und der Vergleich
zeigen die Aufnahmen ohne nachträgliche Farbfilter oder Verzerrung.

Die optionalen Zugangsdaten des früheren Vorschau-Brokers werden ausschließlich
serverseitig über `GROK_PREVIEW_CLIENT_SECRET` gelesen. Dieser Fallback bleibt
in Produktion deaktiviert. Ein früher in Git gespeicherter Wert gilt als
offengelegt und muss vor einer weiteren Verwendung beim Anbieter ersetzt werden.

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
