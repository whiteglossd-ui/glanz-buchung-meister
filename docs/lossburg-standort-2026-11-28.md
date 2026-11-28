# Loßburg als zweiter Standort, Anker-Sprünge, Button-Kontrast (28.11.2026)

Inhaberauftrag von Lars vom 28.11.2026. Bestätigte Fakten (Lars: „ja alles identisch, adresse kommt noch"):

- Öffnungszeiten, Telefon, E-Mail, Pakete, Preise und Abholpreise wie in Horb.
- Neueröffnung **Mitte Januar 2027**, kein festes Datum.
- Straße der Werkstatt Loßburg folgt. Bis dahin: `lossburgLocation.street = null` in
  `src/data/home-location.ts`. Keine Adresse, PLZ oder Koordinaten erfunden.

## 1. Anker-Sprünge

- Vorher addierten sich `scroll-padding-top` (84 px) am Dokument und `scroll-margin-top`
  (7.5rem bzw. `var(--hdr)`) an den Abschnitten. Überschriften landeten ~200 px tief.
  Jetzt nur noch `scroll-padding-top` (100 px Desktop, 80 px Handy) in `src/styles/site-polish.css`.
- `src/lib/anchor-scroll.ts`: alle Router-Links mit Hash und alle `href="#…"`-Anker scrollen
  weich (Lenis am Desktop, nativ am Handy), bei reduzierter Bewegung direkt. Nach dem Scrollen
  wird das Ziel neu gemessen und korrigiert, falls nachladende Abschnitte das Layout verschoben haben.
  Von einer anderen Seite kommend wird direkt gesprungen.
- Router: `defaultHashScrollIntoView: false`, `BOOKING_JUMP = false`.
- Behobene falsche Ziele: „Paket wählen“ und „Angebot anfragen“ (Full-Service) auf der
  Loßburg-Seite führten zur Horb-Startseite.
- „Weiter“/„Zurück“ im Buchungs- und Rundum-Formular scrollen ebenfalls weich zur Schrittüberschrift.

## 2. Kontrast

Zentral in `src/styles/site-polish.css`: alle hellen Buttons und hellen Flächen (Steel-/Cream-
Buttons, Hover-Zustände heller Linien-Buttons, aktive Tabs, Modus-Wahl, Chips, Standort-Wahl,
Toast, FAB) tragen `#0A0A0A`, Icons und Zusatztexte erben die Farbe.
Behobener Fehler: Auf Unterseiten blieb `.btn-primary` beim Hovern hell, bekam aber helle Schrift.

## 3./4. Loßburg

- `/freudenstadt-lossburg` hat jetzt dieselbe Sektionsfolge wie die Horb-Startseite
  (Hero, Full-Service, Pakete, Kundenfahrzeuge, Galerie, Bewertungen, Ablauf, Leistungen,
  Standorte, Abholung, Buchung) plus den Abschnitt `#eroeffnung` (Vorab-Termin, Abholung
  Freudenstadt/Loßburg). Hero mit Hinweis „Neueröffnung Mitte Januar 2027“ und CTA „Termin vorab sichern“.
- Buchung: Feld „Standort“ (Horb / Loßburg) im Paket- und Rundum-Formular; Vorauswahl nach Seite.
  Server: optionales Feld `workshop`; bei Loßburg steht „Standort: Loßburg (Neueröffnung Mitte Januar 2027)“
  in der Notiz der Anfrage (Panel/Posteingang). Keine Datenbankmigration.
- Leistungsseiten und Preise: Buttons „Termin in Horb anfragen“ / „Termin in Loßburg anfragen“.
- Menü, Footer, Standortkarten, `llms.txt`, Meta-Tags und JSON-LD (zweites `AutomotiveBusiness`
  mit `parentOrganization`, nur Ort ohne Straße).
- Sitemap: `/freudenstadt-lossburg` und `/abholservice/lossburg` waren schon enthalten.
  Ort-Leistungs-Seiten bleiben nach `docs/seo-quality-gate.md` noindex.

Offen: Adresse Loßburg eintragen, sobald Lars sie schickt (home-location.ts, dann JSON-LD und Karten).
