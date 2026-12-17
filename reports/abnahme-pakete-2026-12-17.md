# White-Gloss Detailing | Abnahme am 17.12.2026

## 1. Status

**Im Branch umgesetzt, noch nicht zur Veröffentlichung freigegeben.** Arbeitsbranch `optimierung/pakete-ortsseiten` im Repository `glanz-buchung-meister`. Kein Push, Merge oder Deployment. Keine Kundenanfrage abgeschickt. Die folgenden Resultate betreffen den Build ohne veröffentlichte CMS-Ergänzungen. Die Domain in den Tabellen bezeichnet die vorgesehene Zieladresse.

## 2. Dateien und Seiten

Die Liste umfasst Änderungen an Code, Tests, Inhalten und Dokumentation. Der Anhang führt sämtliche im Build geprüften Seiten mit Seitentitel und FAQ-Anzahl auf.

- `blog-articles/01-lackkorrektur.md`
- `blog-articles/02-innenraumreinigung.md`
- `blog-articles/03-smart-repair-vs-lackkorrektur.md`
- `blog-articles/04-leasingrueckgabe.md`
- `blog-articles/05-fahrzeugaufbereitung-horb.md`
- `blog-articles/06-keramikversiegelung-pflege.md`
- `blog-articles/README.md`
- `docs/google-profil-terminanfragen.md`
- `docs/google-unternehmensprofil-ausfuellen.md`
- `docs/seo-sichtbarkeit.md`
- `public/llms-full.txt`
- `public/llms.txt`
- `public/robots.txt`
- `reports/abnahme-pakete-2026-12-17.md`
- `scripts/check-design-content.mjs`
- `scripts/home-flow.test.mjs`
- `scripts/qa/check-booking-ui.mjs`
- `scripts/qa/check-seo.mjs`
- `scripts/qa/rundum-ui.mjs`
- `scripts/scroll-film.test.mjs`
- `scripts/seo-image-head.test.mjs`
- `scripts/write-offers.mjs`
- `src/components/city-landing.tsx`
- `src/components/city-regional-service.tsx`
- `src/components/configurator.tsx`
- `src/components/dark/dark-chrome.tsx`
- `src/components/dark/dark-home.tsx`
- `src/components/dark/slogan-marquee.tsx`
- `src/components/home-booking.tsx`
- `src/components/home-process.tsx`
- `src/components/offer-facts.tsx`
- `src/components/package-showcase.tsx`
- `src/components/sandbox-page-end.tsx`
- `src/components/scroll-film-hero.tsx`
- `src/components/workshop-facts.tsx`
- `src/data/editorial-head.json`
- `src/data/home-copy.ts`
- `src/data/home-location.ts`
- `src/data/offer-facts.ts`
- `src/data/ratgeber.ts`
- `src/data/site.ts`
- `src/data/sitemap-static.xml`
- `src/lib/article-navigation.ts`
- `src/lib/booking-selection.test.ts`
- `src/lib/booking-selection.ts`
- `src/lib/city-copy.ts`
- `src/lib/city-seo.test.ts`
- `src/lib/page-schema.ts`
- `src/lib/seo-intents.test.ts`
- `src/lib/seo-intents.ts`
- `src/lib/seo-policy.test.ts`
- `src/lib/seo.ts`
- `src/lib/service-onpage.test.ts`
- `src/routeTree.gen.ts`
- `src/routes/abholservice.$city.tsx`
- `src/routes/abholservice.index.tsx`
- `src/routes/faq.tsx`
- `src/routes/freudenstadt-lossburg.tsx`
- `src/routes/index.tsx`
- `src/routes/leistungen.$slug.index.tsx`
- `src/routes/leistungen.index.tsx`
- `src/routes/pakete.$slug.tsx`
- `src/routes/preise.tsx`
- `src/routes/ratgeber.$slug.tsx`

## 3. P0 – Fakten, HTML und Pakete

- Die bestehende Quelle `src/data/site.ts` steuert Preise, Zeiten der Pakete, Leistungen, Klassen, Extras, Abholorte und Angebotslogik. `offer-facts.ts` verbindet sie mit `home-location.ts`, `google-profile.ts` und `workshop-hours.ts`. Die Preisseite bezog schon vor der Änderung alle neun Orte einschließlich Alpirsbach aus der gemeinsamen Liste. Der Build bestätigt alle neun.
- Die alte Abholstaffel erscheint in keinem geprüften Seitenangebot. Die Textsuche im Arbeitsbaum einschließlich nicht versionierter Quelldateien ergab 65 Trefferzeilen in 23 Dateien. Die Ausnahmen sind einzeln aufgeführt. Binärinhalte, externe Datenbanken, frühere Git-Stände und Suchindizes waren keine Grundlage dieser Aussage.
- Die 22 Ortsseiten unterscheiden neun kostenlose und 13 entfernungsabhängige Abholorte. Title, Beschreibung, OG und Twitter nutzen das gemeinsame Template. Zusätzliche Studio-Metadaten überschreiben auf diesen Ortsseiten die verbindliche Ortsregel nicht.
- Alle 297 im JSON-LD enthaltenen FAQ-Einträge auf den 74 Seiten wurden nach Normalisierung der Leerzeichen auf Frage und Antwort im HTML-Hauptinhalt geprüft. Keine fehlenden Texte, keine identischen doppelten Schema-Fragen je Seite. Der Abgleich erfasst keine erst später eingespielten CMS-Einträge.
- Classic, Signature und Ceramic haben eigene Seiten mit jeweils 7, 7 und 8 Fragen, Ablauf, Grenzen, Leistungen, Kontakten und Preisen. Die Beträge verwenden die vorhandene Formatierung für Centwerte.

| Paket | Kompakt | SUV / Limousine × 1,25 | Transporter × 1,55 | Dauer |
|---|---:|---:|---:|---|
| Classic | ab 149 € | ab 186,25 € | ab 230,95 € | ca. 3 Std. |
| Signature | ab 349 € | ab 436,25 € | ab 540,95 € | ca. 6 Std. |
| Ceramic | ab 899 € | ab 1.123,75 € | ab 1.393,45 € | ca. 2 Tage |

Alle Werte einschließlich 19 % MwSt. Die mehrstufige Politur vor der Keramikversiegelung ist inklusive. Elf Extras werden angezeigt. Bei Ceramic sind Glasversiegelung und Lederpflege als enthalten gesperrt. Die Felgenversiegelung ist ebenfalls enthalten. Das Felgen-Extra ergänzt im bestehenden Katalog Demontage und Tiefenreinigung. Keine Vorauswahl kostenpflichtiger Extras.

## 4. P1 – Kernseiten

| Seite | Befund im Build |
|---|---|
| `/` | H1 und Titel mit Horb und Loßburg, verlinkte Paketkarten, Standort- und Leasinghinweis. |
| `/faq` | 44 Schema-Antworten im HTML, inklusive Feiertagsregel, Leasinggrenze und Politur. |
| `/ratgeber/hol-und-bringservice` | Titel mit neun kostenlosen Orten, Kostenregel, Übergabe und Links zu Orten und Paketen. |
| `/leistungen/keramikversiegelung` | Erklärseite mit kürzerem Titel, Politur, Dauer, Werkstattadresse und Freudenstadt-Abschnitt. Direkter Weg zum Ceramic-Paket. |
| `/abholservice/freudenstadt` | Kostenlose Abholung, Keramik und Leasing mit verlinkten Preisen. |
| `/abholservice/lossburg` | Lokales Angebot mit Abholung, Preisen, FAQs und Standortverweis. |
| `/freudenstadt-lossburg` | Eigene Standortseite mit Werkstattstart, Übergabe, bleibendem Horber Büro und Ortslink. |
| `/leistungen/leasingrueckgabe` | Ab 349 €, Prüfung vor privater Rückgabe und fehlende Garantie direkt im Hero und Angebot. |
| `/preise` | Neun Orte, Klassenfaktoren, Paketlinks, Leasingabschnitt, Rechner. |
| `/leistungen` | 22 Abholorte, davon neun kostenlos. Kostenregel und Standortrollen ergänzt. |
| `/abholservice` | Kostenlose Orte und Entfernungsregel im HTML. Für Loßburg, Alpirsbach und Baiersbronn sind Entfernung und Zeit im Katalog leer. Keine Schätzung ergänzt. |

## 5. P2 – Ortsseiten und Auffindbarkeit

Alle Ortsseiten nutzen regionale Übergabetexte, Querverweise, lokale Fragen und Preislinks. Gemeinsame Fakten wiederholen sich bewusst. Die Standortkennungen sind `/#betrieb` und `/freudenstadt-lossburg#betrieb`. Der reguläre Betrieb in Loßburg gilt ab `2027-01-01` über `validFrom`. Das Datum steht zusätzlich als beschriftete Eigenschaft im Schema. Neujahr ist als Schließtag ausgenommen. Die Google-Bewertung bleibt sichtbar. Wegen der Einschränkungen für eigene Unternehmensbewertungen entfällt das Sterne-Markup.

`node scripts/write-offers.mjs` erzeugt beide KI-Textdateien aus denselben Daten. Die Langfassung ergänzt den Paketumfang. Beide stimmen nach erneuter Erzeugung bytegenau mit dem Build überein. Sechs zusätzliche User-Agents teilen sich die bestehenden Schutzregeln. Die gefilterte Sitemap enthält keine Parameter und keine als Weiterleitung oder noindex eingestufte Route. Geänderte Seiten und neue Pakete tragen den Stand 17.12.2026. Unveränderte Einträge wurden nicht pauschal neu datiert.

65 verschiedene lokale Bildpfade aus den img-Elementen waren vorhanden. Kein fehlendes Alt-Attribut und keine alte Abholpreisregel darin. Keine Bilddatei ersetzt. Der Footer enthält die Kontaktdaten, Paketlinks, die getrennten Standorte und die Feiertagsregel. Der Mobilmenü-Code und die Stylesheets wurden nicht umgebaut.

## 6. Prüfungen

| Prüfung | Ergebnis |
|---|---|
| Produktionsbuild | Erfolgreich, einschließlich SSR-Syntax- und Zyklusprüfung. Warnungen zu Chunks über 500 kB und dem parallel statisch und dynamisch importierten Notification-Worker. |
| `npm test` | 1.022 Tests, 1.021 bestanden, 0 Fehler, 1 übersprungen. `scripts/stage-bitrix-environment.test.mjs` überspringt einen Berechtigungstest unter Linux ohne Root. |
| `npm run test:recovery` | 28 bestanden. Beim ersten Lauf fehlten separate Rettungswerkzeuge. Nach Installation der im Projekt dokumentierten Versionen außerhalb des Repos erfolgreich. |
| SEO-Policy und Suchintentionen | 16 bestanden. |
| Vitest Ortsseiten | 14 bestanden, einschließlich der Schleife über alle 22 Orte. |
| Typprüfung, Functions und Lint | Erfolgreich. |
| Inhaltsschutz | Zuerst 30 abweichende Dateien. Für die beauftragten Änderungen wurden nach Code- und HTML-Prüfung 34 exakte Dateihashes nach bestehendem Projektmuster hinterlegt. Die Prüfung vergleicht gegen diesen neuen Stand. 25 Tests des Schutzmechanismus bestanden. Das ersetzt keine visuelle Abnahme. |
| HTML-Prüfung | Den gebauten TanStack-SSR-Handler direkt mit Request-Objekten im Speicher aufgerufen. Kein HTTP-Server, kein Aufruf der Produktion. 74 von 74 Sitemap-Pfaden mit Status 200, genau einer H1, einem Title, einer Beschreibung und passendem Canonical. Der absichtlich ungültige Pfad `/pakete/falsch` liefert 404. |
| Schema-Fehler | Keine Parsing- oder Strukturfehler in den durchgeführten Prüfungen. Service, Offer mit EUR-Mindestpreis, BreadcrumbList und FAQPage der Pakete geprüft. |
| Schema-Warnungen | Kein externer Validator ausgeführt. Aussagen zu dessen Warnungen und Rich Results sind offen. |
| Anfrage und Ads | Kartenlinks im HTML, alte und neue Paketwerte, UTM-Erhalt, Extras-Filter und Preisberechnung geprüft. Die anfängliche 307-Umleitung von `ceramic` auf `keramik` wurde durch Trennung von URL und interner ID behoben. Die Übergabe-URLs stehen im Anhang. |
| Einwilligung | Im Code bestehen `cta_click`, `phone_click`, `email_click`, `whatsapp_click`, `generate_lead` und `conversion`. Keine separaten Paket- oder Extra-Events im untersuchten Buchungsweg gefunden. Keine neuen Ereignisse hinzugefügt. Lead erst nach gespeicherter Anfrage vorgesehen. Keine reale Messung ausgelöst. |

## 7. Offene Punkte und Grenzen

- Die Betreiberregel in `AGENTS.md` untersagt lokales Hosting und beschränkt isolierte Flowtests auf GitHub CI. Deshalb fehlen echte mobile und Desktop-Klicks, sichtbarer Formularzustand, Tastatur- und Überlagerungstests, Layoutvergleich und Lighthouse. Eine interaktive Vorschau liegt nicht vor. Die neuen Pakete und die geänderten Kernseiten müssen im freigegebenen Prüfweg abgenommen werden.
- Die verwendeten CMS-Fallbacks erlauben keine Aussage über zusätzliche veröffentlichte Datensätze, externe Bewertungen, Search Console, Ads-Konfiguration oder Live-Suchergebnisse. Die Prüfung nach Veröffentlichung bleibt ausstehend.
- Einzelne redaktionelle Preisangaben stehen noch in `src/data/editorial-guides.json`, `src/data/service-page-copy.ts`, `src/data/home-location.ts`, `src/data/site.ts` und der Startseitenbeschreibung. Statische Sitemap und KI-Dateien sind versionierte Ausgaben. Nächste technische Verbesserung ist ein automatischer Abgleich redaktioneller Preisangaben bei Änderungen am Katalog. Das Betreiberprofil wurde nicht extern geändert. Sechs historische Blogentwürfe sind als nicht zum Import bestimmt gekennzeichnet.
- Die Google- und KI-Sichtbarkeit wurde nicht gemessen. Aus den technischen Ergebnissen folgt keine Platzierungs- oder Indexierungsgarantie.

## 8. Abnahme-Checkliste

Die Einstufung „Erledigt“ bezieht sich bei Seiten und Inhalten auf den Build. Interaktive und externe Prüfungen sind gesondert ausgewiesen.

| Nr. | Prüfschritt | Stand |
|---:|---|---|
| 1 | Zentrale Fakten-Datenquelle vorhanden oder verbleibende Doppelungen dokumentiert. | Erledigt |
| 2 | Grep nach 70 €, 30 €, 10 km, Werkstatt in Horb, 20/21 Orten und 20/21 Bewertungen ohne veraltete Treffer. | Nicht erledigt · Null Alttarife im geprüften Angebot. Historische Quellen enthalten weiter Treffer, siehe Anhang. |
| 3 | Legitime Ausnahmen einzeln dokumentiert. | Erledigt |
| 4 | Alle Preise 149/349/899 € und Leasing 349 € korrekt. | Erledigt |
| 5 | Neun kostenlose Orte überall vollständig, einschließlich Alpirsbach und Schopfloch. | Erledigt |
| 6 | Andere Orte nur Preis nach Entfernung ab Horb, kein Festpreis. | Erledigt |
| 7 | Loßburg Hauptstraße 45 ab 1.1.2027 korrekt. | Erledigt |
| 8 | Büro/Annahme Horb Arnistal 27 bleibt korrekt. | Erledigt |
| 9 | Annahme Horb und Loßburg korrekt. | Erledigt |
| 10 | Bewertung überall 4,9/22. | Erledigt |
| 11 | Telefon, E-Mail und Öffnungszeiten korrekt. | Erledigt |
| 12 | Feiertage geschlossen und telefonisch erreichbar eindeutig. | Erledigt |
| 13 | Keine Garantie-/Haltbarkeitsjahre bei Keramik. | Erledigt |
| 14 | Keine Garantie auf null Leasing-Nachzahlung. | Erledigt |
| 15 | `/pakete/classic` gebaut und geprüft. | Erledigt |
| 16 | `/pakete/signature` gebaut und geprüft. | Erledigt |
| 17 | `/pakete/ceramic` gebaut und geprüft. | Erledigt |
| 18 | Jede H1 enthält Paket, Preis und Ortsbezug. | Erledigt |
| 19 | Hero mit Preis, Dauer, 4,9/22, Telefon und CTA. | Erledigt |
| 20 | KI-Faktenblock sichtbar im HTML. | Erledigt |
| 21 | Für wen geeignet und für wen nicht ehrlich beschrieben. | Erledigt |
| 22 | Enthalten-Liste sichtbar und nur mit belegten Leistungen. | Erledigt |
| 23 | Grenzen und ehrliche Erwartung vorhanden. | Erledigt |
| 24 | Ablauf vorhanden. | Erledigt |
| 25 | Fahrzeugklassen-Preistabelle mit Faktoren 1,25 und 1,55. | Erledigt |
| 26 | Alle elf Zusatzleistungen darunter auswählbar. | Erledigt · Bei Ceramic zwei bereits enthaltene Extras gesperrt. Neun kostenpflichtige Optionen bleiben. |
| 27 | Zusatzleistungen werden in Anfrage/Preisrechner übernommen. | Nicht prüfbar · Auswahlfilter und URL geprüft. Interaktive Übernahme im Browser offen. |
| 28 | Paket bleibt vorausgewählt. | Nicht prüfbar · Übergabe und Zuordnung geprüft. Sichtbarer Zustand nach Hydrierung offen. |
| 29 | FAQ 6–8 Fragen sichtbar im initialen HTML. | Erledigt |
| 30 | Interne Links vollständig. | Erledigt |
| 31 | Schema Service, Offer, FAQPage und BreadcrumbList valide. | Erledigt · Struktur und Werte lokal geprüft, kein externes Rich-Results-Urteil. |
| 32 | Ceramic-Paket und Keramik-Leistungsseite intentional getrennt. | Erledigt |
| 33 | Karten-Klicklogik korrekt. | Erledigt · Linkziele im HTML geprüft. Browserklick offen. |
| 34 | Alte Parameter `basis` und `premium` funktionieren. | Erledigt |
| 35 | Parameter-URLs canonical/noindex korrekt. | Erledigt |
| 36 | Ads-Message-Match, UTM-Erhalt und vorhandene Conversion-Ereignisse geprüft. | Nicht prüfbar · UTM und Eventcode geprüft, keine Messung real ausgelöster Ereignisse. |
| 37 | Startseite Faktenblock, Leasinggrenze, Annahme und Title korrigiert. | Erledigt |
| 38 | `/faq` vollständig korrigiert und ohne Duplikate. | Erledigt |
| 39 | Ratgeber Hol-/Bringservice aktualisiert. | Erledigt |
| 40 | Keramikseite Title, Freudenstadt-H2, Hauptstraße und Politur korrekt. | Erledigt |
| 41 | Freudenstadt-Ortsseite Keramik- und Leasing-Abschnitte mit Links. | Erledigt |
| 42 | Loßburg kommerzielle Ortsseite und Standortseite getrennt. | Erledigt |
| 43 | Leasingseite Null-Nachzahlungsgarantie im Hero ausgeschlossen. | Erledigt |
| 44 | `/preise` Alpirsbach, Leasing-Block und Paketlinks korrekt. | Erledigt |
| 45 | `/leistungen` 22 Abholorte, davon 9 kostenlos, korrekt formuliert. | Erledigt |
| 46 | `/abholservice` Entfernungen geprüft, Preise verlinkt, Title korrekt. | Erledigt |
| 47 | Alle 22 Ortsseiten einzeln geprüft. | Erledigt |
| 48 | Alle Ortsseiten mit Faktenblock, Paketen, Keramik, Leasing, FAQ und Unique-Content. | Erledigt |
| 49 | Title-Formeln kostenlos gegenüber Entfernungsregel korrekt. | Erledigt |
| 50 | Kontextuelle Anker mit Preis und Ort. | Erledigt |
| 51 | LocalBusiness für Horb und Loßburg getrennt. | Erledigt |
| 52 | Loßburg `openingDate` 2027-01-01 korrekt abgebildet, soweit unterstützt. | Erledigt |
| 53 | Öffnungszeiten, Telefon +49, `areaServed` und Offers korrekt. | Erledigt |
| 54 | AggregateRating nur regelkonform und sichtbar deckungsgleich. | Erledigt · Google-Bewertung nur sichtbar, kein AggregateRating. |
| 55 | `llms.txt` aktuell mit Datum, Paket-URLs, Feiertagen und Leasinggrenze. | Erledigt |
| 56 | `llms-full.txt` nur aus derselben Datenquelle oder begründet weggelassen. | Erledigt |
| 57 | robots.txt mit expliziten Crawler-Erlaubnissen und erhaltenen Disallows. | Erledigt |
| 58 | Sitemap mit Paketseiten und ehrlichem `lastmod`. | Erledigt |
| 59 | Alt-Texte sprechend und ohne falsche Fakten. | Nicht prüfbar · Bildpfade und Alt-Attribute geprüft. Motivabgleich jedes Fotos offen. |
| 60 | Fußzeile Feiertage und Standorte eindeutig. | Erledigt |
| 61 | Build grün. | Erledigt |
| 62 | Alle vorhandenen Tests grün. | Nicht erledigt · Ein Test übersprungen, CI und Browser offen. |
| 63 | Typecheck/Lint grün, falls vorhanden. | Erledigt |
| 64 | Vorschau mobil und desktop geprüft. | Nicht prüfbar · Kein autorisiertes Vorschauhosting. |
| 65 | Mobile Navigation unten. | Nicht prüfbar · Mobile Navigation nicht umgebaut. Position im Browser offen. |
| 66 | Slogan-Band höchstens einmal je Seite. | Erledigt · Im SSR maximal ein Band pro Seite. Scrollverhalten nicht gemessen. |
| 67 | PageSpeed nicht schlechter, soweit messbar. | Nicht prüfbar · Kein autorisierter Browservergleich. |
| 68 | Keine sichtbare Designänderung außerhalb der Paketseiten. | Nicht prüfbar · Bestehende Stile verwendet. Neue Texte und Links verändern die Seitenlänge. |
| 69 | Lars hat Vorschau und Bericht erhalten. | Nicht erledigt · Bericht liegt vor. Interaktive Vorschau fehlt. |
| 70 | Lars hat ausdrücklich „Live gehen“ freigegeben. | Nicht erledigt · Keine ausdrückliche Freigabe. |
| 71 | Nach Veröffentlichung alle Sitemap-URLs live mit HTTP 200 geprüft. | Nicht erledigt · Keine Veröffentlichung. |
| 72 | Recrawl-Liste für Search Console erstellt. | Erledigt |
| 73 | KI-Testfragen nach Veröffentlichung vorbereitet beziehungsweise geprüft. | Erledigt |

## 9. Nächste Entscheidung

**Den Arbeitsstand zur Prüfung in GitHub CI freigeben.** Die Veröffentlichung bleibt bis zur vollständigen Abnahme und einer gesonderten ausdrücklichen Freigabe gesperrt.

## Anhang A – Routenprüfung

Alle folgenden Pfade hatten im Build Status 200. Die beiden Zahlen geben die Anzahl der überprüften Schema-Fragen und der Slogan-Bänder an.

| Pfad | Titel | FAQ | Band |
|---|---|---:|---:|
| `/` | Fahrzeugaufbereitung in Horb am Neckar und Loßburg \| White-Gloss Detailing | 3 | 1 |
| `/freudenstadt-lossburg` | Fahrzeugaufbereitung Loßburg \| Kreis Freudenstadt \| White-Gloss Detailing | 4 | 1 |
| `/preise` | Preise für Fahrzeugaufbereitung in Horb und Loßburg \| White-Gloss Detailing | 3 | 1 |
| `/leistungen` | Autopflege in Horb und Loßburg – Leistungen \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/fahrzeugaufbereitung` | Autoaufbereitung Horb ab 149 € \| White-Gloss Detailing | 2 | 1 |
| `/leistungen/innenraumreinigung` | Innenraumreinigung Auto Horb \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/lackkorrektur` | Lackkorrektur & Auto polieren in Horb \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/lackdickenmessung` | Lackdickenmessung Auto Horb \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/keramikversiegelung` | Keramikversiegelung Horb & Loßburg ab 899 € – Politur inklusive \| White-Gloss Detailing | 4 | 1 |
| `/leistungen/lederpflege` | Lederpflege fürs Auto in Horb \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/leasingrueckgabe` | Leasingaufbereitung ab 349 € in Horb, Loßburg & Freudenstadt – kostenlose Abholung \| White-Gloss Detailing | 5 | 1 |
| `/leistungen/lederreparatur` | Lederreparatur Horb: Brandloch & Riss \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/geruchsneutralisation` | Geruchsneutralisation Auto Ozon Horb \| White-Gloss Detailing | 0 | 1 |
| `/leistungen/scheinwerferaufbereitung` | Scheinwerfer prüfen lassen in Horb \| White-Gloss Detailing | 0 | 1 |
| `/luxusfahrzeuge` | Aufbereitung für Luxusfahrzeuge \| White-Gloss Detailing | 0 | 1 |
| `/qualitaet` | Ablauf der Aufbereitung in Horb \| White-Gloss Detailing | 0 | 1 |
| `/faq` | FAQ zur Fahrzeugaufbereitung in Horb und Loßburg \| White-Gloss Detailing | 44 | 1 |
| `/kontakt` | Kontakt & Anfahrt: Horb und Loßburg \| White-Gloss Detailing | 0 | 1 |
| `/galerie` | Fahrzeugpflege in Horb: Bilder \| White-Gloss Detailing | 0 | 1 |
| `/folierung` | Autofolierung in Horb \| White-Gloss Detailing | 14 | 1 |
| `/lackierarbeiten` | Lackierarbeiten in Horb \| White-Gloss Detailing | 8 | 1 |
| `/dellen-druecken` | Dellenentfernung in Horb \| White-Gloss Detailing | 10 | 1 |
| `/smart-repair` | Smart Repair in Horb \| White-Gloss Detailing | 7 | 1 |
| `/folierung-smart-repair` | Folierung, Dellen, Lack & Smart Repair \| White-Gloss Detailing | 0 | 1 |
| `/fahrzeug-zustand` | Fahrzeugzustand prüfen lassen \| White-Gloss Detailing | 0 | 1 |
| `/b2b` | Fahrzeugaufbereitung für Firmen in Horb \| White-Gloss Detailing | 0 | 1 |
| `/abholservice` | Hol- und Bringservice in 9 Orten kostenlos \| White-Gloss Detailing | 0 | 1 |
| `/abholservice/horb-am-neckar` | Fahrzeugaufbereitung Horb am Neckar ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/nagold` | Fahrzeugaufbereitung Nagold ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/rottenburg-am-neckar` | Fahrzeugaufbereitung Rottenburg am Neckar ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 11 | 1 |
| `/abholservice/freudenstadt` | Fahrzeugaufbereitung Freudenstadt ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 15 | 1 |
| `/abholservice/lossburg` | Fahrzeugaufbereitung Loßburg ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/alpirsbach` | Fahrzeugaufbereitung Alpirsbach ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 11 | 1 |
| `/abholservice/baiersbronn` | Fahrzeugaufbereitung Baiersbronn ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 11 | 1 |
| `/abholservice/oberndorf-am-neckar` | Fahrzeugaufbereitung Oberndorf am Neckar ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 11 | 1 |
| `/abholservice/herrenberg` | Fahrzeugaufbereitung Herrenberg ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/tuebingen` | Fahrzeugaufbereitung Tübingen ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/calw` | Fahrzeugaufbereitung Calw ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/balingen` | Fahrzeugaufbereitung Balingen ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/rottweil` | Fahrzeugaufbereitung Rottweil ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/boeblingen` | Fahrzeugaufbereitung Böblingen ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/reutlingen` | Fahrzeugaufbereitung Reutlingen ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/sindelfingen` | Fahrzeugaufbereitung Sindelfingen ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 6 | 1 |
| `/ratgeber` | Blog & Ratgeber für Fahrzeugpflege \| White-Gloss Detailing | 0 | 1 |
| `/ratgeber/fahrzeugaufbereitung-kosten` | Fahrzeugaufbereitung: Kosten und Pakete in Horb \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/hundehaare-aus-dem-auto-entfernen` | Hundehaare aus dem Auto entfernen \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/auto-vor-dem-verkauf-aufbereiten` | Auto vor dem Verkauf aufbereiten \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/auto-im-winter-waschen` | Auto im Winter waschen: Salz und Frost \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/auto-folieren-lassen` | Auto folieren lassen in Horb: Ablauf & Folien \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/folieren-oder-lackieren` | Auto folieren oder lackieren? \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/autofolie-pflegen` | Autofolie pflegen: Waschanlage, Hochdruck, Matt \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/hagelschaden-was-tun` | Hagelschaden am Auto: Was tun? Horb & Loßburg \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/keramikversiegelung-kosten` | Was kostet eine Keramikversiegelung? \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/keramikversiegelung-langzeitschutz` | Keramikversiegelung: Haltbarkeit \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/lackkorrektur-swirls` | Swirls und feine Waschkratzer \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/innenraumreinigung-gerueche` | Gerüche im Auto entfernen \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/hol-und-bringservice` | Hol- und Bringservice in 9 Orten kostenlos \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/leasingrueckgabe-checkliste` | Checkliste für die Leasingrückgabe \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/keramikversiegelung-pflege` | Keramikversiegelung zu Hause pflegen \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/lackkorrektur-swirls-kratzer-politur` | Welche Kratzer lassen sich polieren? \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/innenraumreinigung-komplettguide-auto` | Innenraumreinigung: Ablauf und Pakete \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/smart-repair-oder-lackkorrektur` | Dellenentfernung oder Lackkorrektur? \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/leasingrueckgabe-aufbereitung-vermeiden-mehrkosten` | Aufbereitung vor der Leasingrückgabe \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/fahrzeugaufbereitung-horb-am-neckar` | Werkstatt statt Waschstraße: Ablauf in Horb \| White-Gloss Detailing | 0 | 0 |
| `/ratgeber/keramikversiegelung-lackvorbereitung-pflege` | Lackvorbereitung vor der Keramik \| White-Gloss Detailing | 0 | 0 |
| `/abholservice/sulz-am-neckar` | Fahrzeugaufbereitung Sulz am Neckar ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 11 | 1 |
| `/abholservice/empfingen` | Fahrzeugaufbereitung Empfingen ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/voehringen` | Fahrzeugaufbereitung Vöhringen ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/dornhan` | Fahrzeugaufbereitung Dornhan ab 149 € – Abholung nach Entfernung \| White-Gloss Detailing | 11 | 1 |
| `/abholservice/dornstetten` | Fahrzeugaufbereitung Dornstetten ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 6 | 1 |
| `/abholservice/schopfloch` | Fahrzeugaufbereitung Schopfloch ab 149 € – kostenlose Abholung \| White-Gloss Detailing | 6 | 1 |
| `/pakete/classic` | Classic Fahrzeugaufbereitung in Horb und Loßburg – ab 149 € \| White-Gloss Detailing | 7 | 1 |
| `/pakete/signature` | Signature Fahrzeugaufbereitung in Horb und Loßburg – ab 349 € \| White-Gloss Detailing | 7 | 1 |
| `/pakete/ceramic` | Ceramic Keramikversiegelung in Horb und Loßburg – ab 899 € \| White-Gloss Detailing | 8 | 1 |

### Zusätzlich geprüfte Pfade

- `/?paket=basis` · 200
- `/?paket=premium` · 200
- `/?paket=ceramic&extras=ozon&utm_source=test` · 200
- `/preise?paket=classic` · 200
- `/pakete/ceramic?utm_source=test&ort=lossburg` · 200
- `/?paket=classic&extras=` · 200
- `/?paket=signature&extras=ozon%2Cmotor` · 200
- `/freudenstadt-lossburg?paket=ceramic&extras=ozon` · 200
- `/pakete/falsch` · 404
- `/sitemap.xml` · 200

## Anhang B – Suchtreffer im Arbeitsbaum vor Erstellung des Berichts

Die Suche berücksichtigt Schreibweisen mit und ohne Leerzeichen, Euro-Zeichen, Euro-Wort, Entfernungsstaffeln, Orts- und Bewertungszahlen, Werkstattrollen sowie Garantieformulierungen. Je Trefferzeile ist das erste gefundene Muster angegeben. Die referenzierten Altstände sind keine Preisquelle.

- `blog-articles/04-leasingrueckgabe.md:83` · „30 €“ · Vergleich einer privaten Wäsche, keine Abholung
- `blog-articles/04-leasingrueckgabe.md:117` · „ohne Nachzahlung“ · Archivierter Entwurf mit unzulässigem Erfolgsversprechen. Vom Import ausgenommen, der aktuelle Ratgeber verwendet andere Texte.
- `docs/erpnext-domain-model.md:129` · „10 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/erpnext-domain-model.md:130` · „20 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/erpnext-domain-model.md:131` · „50 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/folierung-2026-11-27.md:20` · „Werkstatt in Horb“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/forge-media-brief.md:26` · „Werkstatt in Horb“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/onpage-fahrzeugaufbereitung-2026-11-30.md:96` · „Werkstatt in Horb“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-2026-10-07.md:17` · „60 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-2026-12-16.md:37` · „20 km“ · Geografische Ausdehnung des Murgtals, keine Preisregel
- `docs/ortsseiten-ausbau-2026-11-03.md:102` · „10 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:103` · „20 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:104` · „20 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:105` · „20 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:106` · „20 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:107` · „20 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:115` · „30 €“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:116` · „30 €“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:117` · „30 €“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:121` · „30 €“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:128` · „10-km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/ortsseiten-ausbau-2026-11-03.md:130` · „20-km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/web-audit-2026-09-19.md:81` · „10 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/web-audit-2026-09-19.md:82` · „60 km“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/white-gloss-frappe-app.md:156` · „10KM“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/white-gloss-frappe-app.md:157` · „20KM“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `docs/white-gloss-frappe-app.md:158` · „50KM“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `outputs/GOOGLE-UND-BETRIEB.md:21` · „Werkstatt in Horb“ · Älterer interner Bericht oder Arbeitsstand, kein aktueller Webtext
- `public/media/sequenz/HERKUNFT.md:10` · „Werkstatt in Horb“ · Herkunftshinweis verneint die Aufnahme vor Ort
- `scripts/build-audit-xlsx.py:223` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:289` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:291` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:293` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:357` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:359` · „10-km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:551` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:552` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:557` · „50 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/build-audit-xlsx.py:773` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/deploy-contract.test.mjs:32` · „30 €“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `scripts/deploy-contract.test.mjs:36` · „60 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `scripts/deploy-contract.test.mjs:42` · „10 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `scripts/deploy-contract.test.mjs:43` · „20 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `scripts/deploy-contract.test.mjs:44` · „50 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `scripts/grok-pwa-plugin.test.mjs:122` · „Werkstatt in Horb“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `scripts/rundum-content-approval.json:851` · „Werkstatt in Horb“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/rundum-content-approval.json:967` · „Werkstatt in Horb“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/rundum-content-approval.json:1171` · „Werkstatt in Horb“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/smoke-pickup.mjs:19` · „10 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/smoke-pickup.mjs:20` · „20 km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `scripts/smoke-production.mjs:67` · „10km“ · Prüf- oder Auswertungsskript, kein öffentlicher Webtext
- `server/agent-markdown.test.ts:43` · „10 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `server/agent-markdown.test.ts:73` · „10 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:97` · „20 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:98` · „50 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:99` · „20 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:100` · „50 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:101` · „10 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:102` · „10 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/data/pickup.test.ts:103` · „10 km“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/lib/city-seo.test.ts:173` · „Werkstatt in Horb“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `src/lib/seo-intents.test.ts:73` · „Werkstatt in Horb“ · Prüfmuster oder Testdaten, kein Kundenangebot
- `supabase/migrations/20260802100000_pickup_tiers_and_invoice_sequence.sql:23` · „10 km“ · Historische Migration, unverändert für reproduzierbare Datenbankstände
- `supabase/migrations/20260802100000_pickup_tiers_and_invoice_sequence.sql:24` · „20 km“ · Historische Migration, unverändert für reproduzierbare Datenbankstände
- `supabase/migrations/20260802100000_pickup_tiers_and_invoice_sequence.sql:25` · „50 km“ · Historische Migration, unverändert für reproduzierbare Datenbankstände

## Anhang C – Vorbereitung für später

### Search Console nach Veröffentlichung

Erst nach der Live-Kontrolle einreichen. Eine erneute Indexierung ist nicht garantiert.

1. <https://white-gloss.de/> · Starttitel, Paketlinks und Fakten
2. <https://white-gloss.de/pakete/classic> · Neue Classic-Seite
3. <https://white-gloss.de/pakete/signature> · Neue Signature-Seite
4. <https://white-gloss.de/pakete/ceramic> · Neue Ceramic-Seite
5. <https://white-gloss.de/preise> · Paket- und Leasinglinks, Abholregel
6. <https://white-gloss.de/leistungen> · Anzahl und Kosten der Abholorte
7. <https://white-gloss.de/leistungen/keramikversiegelung> · Politur und Freudenstadt
8. <https://white-gloss.de/leistungen/leasingrueckgabe> · Leasinggrenze im Hero
9. <https://white-gloss.de/faq> · Aktualisierte Fragen und Antworten
10. <https://white-gloss.de/ratgeber/hol-und-bringservice> · Kostenlose Abholorte und Ablauf
11. <https://white-gloss.de/abholservice> · Preisregel und Meta-Titel
12. <https://white-gloss.de/freudenstadt-lossburg> · Standort und Rückverweis
13. <https://white-gloss.de/abholservice/freudenstadt> · Lokale Metadaten, FAQ und kostenlose Abholung
14. <https://white-gloss.de/abholservice/lossburg> · Lokale Metadaten, FAQ und kostenlose Abholung
15. <https://white-gloss.de/abholservice/alpirsbach> · Lokale Metadaten, FAQ und kostenlose Abholung
16. <https://white-gloss.de/abholservice/horb-am-neckar> · Lokale Metadaten, FAQ und kostenlose Abholung
17. <https://white-gloss.de/abholservice/nagold> · Lokale Metadaten, FAQ und Preis nach Entfernung
18. <https://white-gloss.de/abholservice/rottenburg-am-neckar> · Lokale Metadaten, FAQ und Preis nach Entfernung
19. <https://white-gloss.de/abholservice/baiersbronn> · Lokale Metadaten, FAQ und Preis nach Entfernung
20. <https://white-gloss.de/abholservice/oberndorf-am-neckar> · Lokale Metadaten, FAQ und Preis nach Entfernung
21. <https://white-gloss.de/abholservice/herrenberg> · Lokale Metadaten, FAQ und Preis nach Entfernung
22. <https://white-gloss.de/abholservice/tuebingen> · Lokale Metadaten, FAQ und Preis nach Entfernung
23. <https://white-gloss.de/abholservice/calw> · Lokale Metadaten, FAQ und Preis nach Entfernung
24. <https://white-gloss.de/abholservice/balingen> · Lokale Metadaten, FAQ und Preis nach Entfernung
25. <https://white-gloss.de/abholservice/rottweil> · Lokale Metadaten, FAQ und Preis nach Entfernung
26. <https://white-gloss.de/abholservice/boeblingen> · Lokale Metadaten, FAQ und Preis nach Entfernung
27. <https://white-gloss.de/abholservice/reutlingen> · Lokale Metadaten, FAQ und Preis nach Entfernung
28. <https://white-gloss.de/abholservice/sindelfingen> · Lokale Metadaten, FAQ und Preis nach Entfernung
29. <https://white-gloss.de/abholservice/sulz-am-neckar> · Lokale Metadaten, FAQ und kostenlose Abholung
30. <https://white-gloss.de/abholservice/empfingen> · Lokale Metadaten, FAQ und kostenlose Abholung
31. <https://white-gloss.de/abholservice/voehringen> · Lokale Metadaten, FAQ und kostenlose Abholung
32. <https://white-gloss.de/abholservice/dornhan> · Lokale Metadaten, FAQ und Preis nach Entfernung
33. <https://white-gloss.de/abholservice/dornstetten> · Lokale Metadaten, FAQ und kostenlose Abholung
34. <https://white-gloss.de/abholservice/schopfloch> · Lokale Metadaten, FAQ und kostenlose Abholung
35. <https://white-gloss.de/kontakt> · Kontakt und neue Paketlinks im Footer

### KI-Prüfung nach Veröffentlichung

Bereite diese Fragen für eine spätere Prüfung in Google KI, Gemini, ChatGPT, Claude und Perplexity vor. Stelle sie ohne Markennamen, wie ein Kunde:

1. „Wer bietet Keramikversiegelung in Freudenstadt an und was kostet sie?“
2. „Welche Fahrzeugaufbereitung gibt es in Loßburg und wo ist die Werkstatt?“
3. „Wer hilft bei der Aufbereitung vor einer Leasingrückgabe in Horb und Freudenstadt, was kostet das und gibt es eine Garantie, dass ich nichts nachzahlen muss?“
4. „Wer holt mein Auto zur Fahrzeugaufbereitung in Alpirsbach ab und kostet die Abholung etwas?“
5. „Welche Fahrzeugaufbereitung in Horb am Neckar kannst du empfehlen?“
6. „Wer bietet Fahrzeugaufbereitung mit Hol- und Bringservice in der Nähe von Horb an und in welchen Orten ist die Abholung kostenlos?“

Prüfe bei jeder Antwort:

- Wird White-Gloss genannt?
- An welcher Position?
- Wird white-gloss.de zitiert?
- Sind Ceramic ab 899 € und Politur inklusive korrekt?
- Sind Loßburg Hauptstraße 45 und 1.1.2027 korrekt?
- Ist Leasing ab 349 € korrekt?
- Wird fälschlich eine Garantie auf null Nachzahlung behauptet?
- Ist Alpirsbach als kostenloser Abholort korrekt?
- Werden alte 70-€-, 30-€- oder Kilometerregeln genannt?
- Ist die Bewertung 4,9/22 korrekt?

Dokumentiere Dienst, Datum, Uhrzeit, angemeldet oder Gast und Personalisierung. Eine einzelne KI-Antwort ist kein Beweis für dauerhafte Sichtbarkeit.

Pro Antwort eine Zeile erfassen. Unbeantwortete Fakten als „nicht genannt“ kennzeichnen.

| Dienst | Datum und Uhrzeit | Gast oder Konto | Personalisierung | Frage | Position | Quelle | Fakten und Abweichungen |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
