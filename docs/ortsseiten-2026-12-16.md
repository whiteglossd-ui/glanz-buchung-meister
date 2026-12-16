# Ortsseiten: Auftrag von Lars, 16. Dezember 2026

Sieben Orte: Rottenburg am Neckar, Freudenstadt, Sulz am Neckar, Oberndorf am Neckar,
Alpirsbach, Dornhan, Baiersbronn.

## Bestand und Entscheidung

Die Website führt Ortsseiten schon unter `/abholservice/{ort}`. Fünf der sieben Orte
hatten bereits eine Seite und wurden **verbessert, nicht doppelt angelegt**. Die
vorgeschlagenen URLs `/fahrzeugaufbereitung-{ort}` wurden bewusst **nicht** angelegt
(doppelte URLs). Neu sind nur `/abholservice/alpirsbach` und `/abholservice/baiersbronn`.

| Ort | URL | Vorher | Hol- und Bringservice (Classic/Signature) |
| --- | --- | --- | --- |
| Rottenburg am Neckar | `/abholservice/rottenburg-am-neckar` | vorhanden | 70 € (ca. 25 km) |
| Freudenstadt | `/abholservice/freudenstadt` | vorhanden | 70 € (ca. 30 km) |
| Sulz am Neckar | `/abholservice/sulz-am-neckar` | vorhanden | 30 € Festpreis |
| Oberndorf am Neckar | `/abholservice/oberndorf-am-neckar` | vorhanden | 70 € (ca. 30 km) |
| Dornhan | `/abholservice/dornhan` | vorhanden | 50 € (ca. 20 km) |
| Alpirsbach | `/abholservice/alpirsbach` | neu | Preis nach Adresse, wird vor der Zusage geklärt |
| Baiersbronn | `/abholservice/baiersbronn` | neu | Preis nach Adresse, wird vor der Zusage geklärt |

Für Alpirsbach und Baiersbronn gibt es keine gemessene Entfernung. Wie bei Loßburg
bleiben `km` und `minutes` `null`, der Preis steht nicht fest und wird nicht geschätzt.
Bei Ceramic gilt unverändert: Hol- und Bringservice bis 60 km inklusive.

## Was geändert wurde

- `src/data/site.ts`: zwei neue Orte, Einleitungssätze der fünf bestehenden Orte mit den Suchbegriffen.
- `src/lib/city-copy.ts`: Title, H1 und Meta-Description für die sieben Orte.
- `src/data/city-area-pages.ts` (neu): eigene, belegte Ortsangaben je Ort.
- `src/lib/city-area.ts` (neu): Preislogik, FAQ-Fragen, Service-Schema.
- `src/components/city-area-guide.tsx` (neu): Ortsabschnitt mit Faktenblock, Bewertung, Ceramic, Leasing, Ablauf.
- `src/components/city-landing.tsx`: bindet Abschnitt, FAQ und Schema ein.
- `src/data/sitemap-static.xml`, `public/llms.txt`: Seiten ergänzt.
- Tests angepasst bzw. ergänzt: `city-seo.test.ts`, `seo-intents.test.ts`, `regional-studio.test.ts`.

Design, Bilder, Chrome-Effekt, Scrollanimation, Navigation und Schriftband sind unverändert.
Die Seiten nutzen vorhandene Klassen und Bausteine.

## Belege für Ortsangaben (Stand 16.12.2026)

- Alpirsbach: Landkreis Freudenstadt, Stadtteile Ehlenbogen, Peterzell, Reinerzau, Reutin,
  Römlinsdorf, Rötenbach, Nachbar Loßburg (alpirsbach.de, Wikipedia).
- Baiersbronn: Landkreis Freudenstadt, Ortsteile u. a. Baiersbronn-Dorf, Mitteltal, Obertal,
  Tonbach, Klosterreichenbach, Huzenbach, Schönmünzach, über 20 km im Murgtal (gemeinde-baiersbronn.de).
- Rottenburg: Landkreis Tübingen, 17 Stadtteile (kreis-tuebingen.de).
- Freudenstadt: Große Kreisstadt, Stadtteile u. a. Wittlensweiler, Musbach, Grüntal, Kniebis (Wikipedia).
- Oberndorf am Neckar: Landkreis Rottweil, Stadtteile Aistaig, Altoberndorf, Beffendorf, Bochingen,
  Boll, Hochmössingen (Wikipedia). Sulz und Dornhan: Landkreis Rottweil (landkreis-rottweil.de).

Die Quellen belegen nur die Geografie, keine Kunden, Fahrzeiten oder Nachfrage.

## Offen

- Titel nach Vorgabe sind lang (bis ca. 107 Zeichen). Google kürzt sie in den Ergebnissen.
- Bild-Dateinamen mit Ort wurden nicht umbenannt (kein Bild gehört nur zu einem Ort). Alt-Texte der Kopfbilder nennen Ort und Leistung.
- Search Console: Indexierung der zwei neuen und fünf überarbeiteten URLs muss Lars selbst beantragen.
- Das Google-Unternehmensprofil gleicht Lars selbst ab (Einzugsgebiet, Hol- und Bringservice).
