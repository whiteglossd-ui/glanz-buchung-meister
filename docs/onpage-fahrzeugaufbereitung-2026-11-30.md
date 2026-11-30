# OnPage-Audit: /leistungen/fahrzeugaufbereitung (30.11.2026)

Auftrag des Betreibers (Lars, 30.11.2026): Skill `onpage-optimierung` installieren,
diese Seite auditieren, Ergebnisse umsetzen und veröffentlichen. Entscheidung im
Projekt-Thread: SEO-Version für H1 und Einleitung statt der Vorgabe aus der
Gesamtprüfung vom selben Tag.

Keine Rankingzusage. Wirkung frühestens nach erneuter Indexierung messbar.

## 1 – Kontext

| Punkt | Stand |
| --- | --- |
| URL | `https://white-gloss.de/leistungen/fahrzeugaufbereitung` |
| Hauptbegriff | `autoaufbereitung` (verwandt: `detailing`), laut `src/data/search-watchlist.ts` |
| Search Console, Seite (01.09.–30.11.2026) | **171 Impressionen, Ø Position 3,0, 0 Klicks, CTR 0 %** |
| Suchanfragen der Seite | nicht in den 100 meistgeklickten Zeilen; für eine Aussage je Suchanfrage fehlt ein Seitenfilter |
| Verwandte Anfragen auf der Startseite | „autoaufbereitung horb“ 26 Impr., Pos. 6,1, 0 Klicks · „fahrzeugaufbereitung“ 32 Impr., Pos. 2,4, 0 Klicks · „detailing“ 44 Impr., Pos. 6,8, 0 Klicks |
| Live-Stand vor dem Audit | Release vor dem 30.11.: Main-CI seit 04:23 Uhr rot, Änderungen vom 30.11. waren nicht live |

### Wettbewerber und Suchintention (Hypothese)

Die Websuche lief ohne Standort Horb. Die echte Google-Seite aus Horb, mit Kartenblock,
bitte einmal von Hand prüfen.

- Bundesweit ranken für „autoaufbereitung“ vor allem Ratgeber: allianzdirect.de
  („Autoaufbereitung: Kosten & Tipps“), pkw.de („Auto aufbereiten“), autobild.de
  („Autoaufbereitung Tipps und Tricks“), bussgeldkatalog.org, motor.com.de
  („Auto-Aufbereitung Kosten 2026“), dazu das Portal fairgarage.com.
- Gemeinsame Unterthemen: Kosten, was gehört dazu (innen, außen, Lack, Motor), Dauer,
  Unterschied zur Waschanlage, Wertsteigerung vor Verkauf und Leasingrückgabe.
- Dominante Intention: kommerziell-informativ (Kosten, lohnt sich). Mit Ort („horb“):
  lokal-transaktional. Suchphase: Abwägung bis Entscheidung.
- Passendes Format für diese URL: Leistungsseite mit Preisen, Paketvergleich und
  Antworten auf die Kostenfragen. Den bundesweiten Ratgeberbegriff gewinnt eine
  Leistungsseite in Horb realistisch nicht; Ziel sind „autoaufbereitung horb“ und
  Varianten mit „in der nähe“.

## 2 – Signale a bis i

### a) Title-Tag

Vorher: `Autoaufbereitung: Leistungen in Horb | White-Gloss Detailing`
Kein Klickgrund. Bei Position 3 und 171 Impressionen kam kein einziger Klick.

| Variante | Zeichen | Erwartete CTR-Richtung |
| --- | --: | --- |
| **`Autoaufbereitung Horb ab 149 € \| White-Gloss Detailing`** (umgesetzt) | 54 | ↑↑ Keyword und Ort wie in der echten Anfrage „autoaufbereitung horb“; der Preis ist der Klickgrund, den Ratgeber und Portale nicht bieten |
| `Autoaufbereitung in Horb: innen & außen ab 149 € \| White-Gloss` | 62 | ↑ mehr Umfang, kann am Handy abgeschnitten werden |
| `Autoaufbereitung Horb – Werkstatt statt Waschanlage \| White-Gloss` | 65 | ↑ Abgrenzung, aber ohne Preis und mit Kürzungsrisiko |

Der Preis kommt aus dem Paketkatalog (`packages`), ändert sich also automatisch mit.

### b) Meta Description

Vorher (133 Zeichen): `Autoaufbereitung in Horb am Neckar: Handwäsche, Innenraum und Lackpflege. Individuell nach Fahrzeugzustand, kein Standardprogramm.`

Neu (150 Zeichen):
`Autoaufbereitung in Horb am Neckar ab 149 €: Handwäsche, Innenraum und Lackpflege. Verbindlicher Preis nach Prüfung, keine Anzahlung. Termin anfragen.`

Warum: Keyword vorn, Preis, zwei Vertrauenssignale aus den echten Bedingungen
(`paymentNote`), Handlungsaufforderung am Ende.

### c) H1

| Live vorher | Vorgabe 30.11. (nie live) | Neu |
| --- | --- | --- |
| Fahrzeugaufbereitung in Horb am Neckar | Professionelle Fahrzeugaufbereitung | **Autoaufbereitung in Horb: innen, außen und Lack** |

Warum: Hauptbegriff plus Ort plus Winkel (Leistungsumfang). Die Startseite behält
„Fahrzeugaufbereitung in Horb am Neckar“, damit gibt es keine doppelte H1.

### d) Überschriften

| Vorher | Neu |
| --- | --- |
| H2 Leistungsumfang | H2 Leistungsumfang |
| – | **H2 Pakete und Preise im Überblick** (Classic, Signature, Ceramic, Fahrzeugklasse) |
| – | **H2 Einzelleistungen im Detail** (4 Leistungsseiten) |
| H2 Geeignet für | H2 Geeignet für |
| H2 Was realistisch erreichbar ist | unverändert |
| H2 Ablauf (H3 × 4) | unverändert |
| H2 Gut zu wissen vor dem Termin | unverändert |
| H2 Häufige Fragen: nur Abholung und Versicherung | H2 Häufige Fragen: **Kosten, Unterschied zur Waschanlage, Verkauf/Leasing** |
| H2 So fragst du an | unverändert |
| H2 Passende Ratgeber (2) | H2 Passende Ratgeber (**4**, Kosten und Verkauf zuerst) |
| H2 Hol- und Bringservice nach Stadt | unverändert |

### e) Einleitung (erste 100 Wörter)

Vorher live: „Handwäsche, Innenraumreinigung und Lackpflege passend zu deinem Fahrzeug.“
Vorgabe 30.11.: „Bei einer guten Fahrzeugaufbereitung geht es nicht nur darum, ein Auto sauber zu machen …“ (beantwortet weder Preis noch Umfang).

Neu (48 Wörter):
„Autoaufbereitung bei White-Gloss heißt: Handwäsche, Innenraumreinigung und Lackpflege in
unserer Werkstatt in Horb, abgestimmt auf den Zustand deines Fahrzeugs. Die Pakete
beginnen bei 149 € (ca. 3 Std.) und reichen bis zur Keramikversiegelung ab 899 €. Den
verbindlichen Preis nennen wir nach der Prüfung, vor Beginn der Arbeiten.“

### f) Semantische Lücken

| Unterthema | Einfügeposition | Status |
| --- | --- | --- |
| Kosten je Paket, Fahrzeugklassen-Faktor | nach „Leistungsumfang“ | umgesetzt |
| Dauer je Paket | im Paketvergleich | umgesetzt |
| Unterschied zur Waschanlage | „Häufige Fragen“ | umgesetzt |
| Lohnt sich vor Verkauf oder Leasingrückgabe | „Häufige Fragen“ + Ratgeber-Link | umgesetzt |
| Vorher-Nachher-Ergebnisse | nach „So fragst du an“ | offen: `ResultsTeaser` ist für diese Seite nicht zugeordnet |
| Bewertungen aus dem Google-Profil | nach „Häufige Fragen“ | offen |

Begriffsdichte: „Autoaufbereitung“ steht höchstens viermal im Seitentext
(`src/lib/search-watchlist.test.ts`).

### g) Interne Links

Neu im Inhalt: Innenraumreinigung, Lackkorrektur, Keramikversiegelung,
Leasingrückgabe (jeweils mit Kurzbeschreibung) und die Ratgeber
„Fahrzeugaufbereitung: Was kostet welches Paket?“ und
„Auto vor dem Verkauf aufbereiten: Was sich lohnt“.

### h) Medien

- Das Titelbild nutzt den gemeinsamen Alt-Text „Schwarzer Klassiker zwischen zwei
  senkrechten Lichtleisten“ (`src/components/page-hero.tsx`). Das Feld `imageAlt`
  („Weißes Fahrzeug …“) wird nicht verwendet und beschreibt ein anderes Bild.
- Empfehlung: ein echtes Werkstattfoto aus Horb mit Alt-Text, der die tatsächliche
  Arbeit beschreibt. Nicht umgesetzt: Es liegt kein geprüftes Foto dieser Arbeit vor.
- Dateiname `hero-720.webp`: Umbenennen bringt wenig, deshalb unverändert. Videos: keine.

### i) Schema

Umgesetzt für alle buchbaren Leistungsseiten mit Einstiegspreis (gemeinsame Vorlage):
`Service` mit `serviceType` und `offers` → `Offer` + `PriceSpecification`
(`minPrice`, EUR, inkl. MwSt.).

Warum: eindeutige Angaben zu Leistung, Anbieter und Preis für Google und KI-Suche.
Ehrlich: `Service` erzeugt kein eigenes Suchergebnis-Feature. FAQ-Ergebnisse zeigt
Google seit 2023 nur noch für Behörden- und Gesundheitsseiten; `FAQPage` bleibt
deshalb nur auf `/faq`, dort erscheinen die drei neuen Fragen automatisch mit.

## 3 – Weitere Befunde

- **Kannibalisierung:** Der Ratgeber `/ratgeber/fahrzeugaufbereitung-horb-am-neckar`
  hat den Title „Autoaufbereitung: Pakete und Ablauf | White-Gloss Detailing“
  (`src/lib/article-navigation.ts`) und zielt damit auf denselben Begriff.
  Empfehlung: informativen Winkel wählen, z. B. „Werkstatt statt Waschanlage:
  Fahrzeugaufbereitung in Horb erklärt“. Nicht geändert, eigene Freigabe nötig.
- **Main-CI:** `scripts/check-design-content.mjs` hatte nach dem Merge von #45/#46 drei
  Syntaxfehler (fehlende Klammer, doppelte Zeile, falsche Korrektur). Behoben; damit
  gehen auch die Änderungen der Gesamtprüfung und der Luxusfahrzeug-Fotos live.

## 4 – Umsetzungsreihenfolge (nach Hebel)

| # | Fix | Aufwand | Status |
| --: | --- | --- | --- |
| 1 | Main-CI reparieren (sonst geht nichts live) | 15 Min. | erledigt |
| 2 | Title + Meta Description (171 Impr. auf Pos. 3, 0 Klicks) | 15 Min. | erledigt |
| 3 | H1 + Einleitung | 10 Min. | erledigt |
| 4 | Pakete und Preise + 3 FAQs | 45 Min. | erledigt |
| 5 | Interne Links zu Leistungen und Ratgebern | 20 Min. | erledigt |
| 6 | Schema `offers` | 15 Min. | erledigt |
| 7 | Ratgeber-Title entschärfen | 10 Min. | erledigt (Nachtrag) |
| 8 | Echtes Werkstattfoto + Alt-Text | 30 Min. | erledigt (Nachtrag) |
| 9 | Ergebnisse (Vorher/Nachher) auf dieser Seite | 30 Min. | offen |

Messung: In 28 Tagen Search Console für diese URL und für „autoaufbereitung horb“
mit dem Zeitraum 01.09.–30.11.2026 vergleichen (CTR, Klicks, Position).

## 5 – Wissensbasis

Aus den zehn Ranking-Tipps von Collective Brain übernommen: SERP-Snippets mit
ansprechendem Meta-Titel und Beschreibung zur CTR-Steigerung, Keyword in Inhalt,
Meta-Tags und Alt-Texten ohne Keyword-Stuffing. Aus der SERP-Intent-Analyse:
Annahmen ohne echte Google-Seite als Hypothese markiert.

Erstellt mit den Collective Brain SEO-Agenten, https://collectivebrain.de

## 6 – Nachtrag 30.11.2026

Lars hat ein Kundenfoto geliefert und den Ratgeber-Title freigegeben („Titel wie es am besten ist“).

- **Titelbild** der Seite, der Leistungsübersicht und der 20 Ortsseiten: schwarze
  Mercedes S-Klasse, auf das Hero-Format 4:3,5 zugeschnitten, ohne fremde Kennzeichen
  (`public/media/dark/customer-selection/own-11-{480,800,full}.webp`).
- **Alt-Text:** „Schwarze Mercedes S-Klasse nach der Autoaufbereitung: spiegelnder Lack
  und gereinigte Felgen“. Beschreibt das Bild und nennt den Hauptbegriff einmal.
- **Ratgeber** `/ratgeber/fahrzeugaufbereitung-horb-am-neckar`: Title
  „Werkstatt statt Waschstraße: Ablauf in Horb | White-Gloss“ statt
  „Autoaufbereitung: Pakete und Ablauf …“. Informativer Winkel, keine Konkurrenz mehr
  zur Leistungsseite um „Autoaufbereitung“.
