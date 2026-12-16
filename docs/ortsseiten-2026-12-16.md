# Ortsseiten für White-Gloss vom 16. Dezember 2026

## Stand von PR 116

Die sieben ausführlichen Ortsabschnitte nutzen die vorhandene Route unter `/abholservice/{ort}`.
Fünf Seiten bestanden bereits, Alpirsbach und Baiersbronn kamen dazu. Die URLs bleiben eindeutig.

| Ort | URL | Stand | Hol- und Bringservice für alle Pakete |
| --- | --- | --- | --- |
| Rottenburg am Neckar | `/abholservice/rottenburg-am-neckar` | erweitert | Preis nach Entfernung |
| Freudenstadt | `/abholservice/freudenstadt` | erweitert | kostenlos |
| Sulz am Neckar | `/abholservice/sulz-am-neckar` | erweitert | kostenlos |
| Oberndorf am Neckar | `/abholservice/oberndorf-am-neckar` | erweitert | Preis nach Entfernung |
| Dornhan | `/abholservice/dornhan` | erweitert | Preis nach Entfernung |
| Alpirsbach | `/abholservice/alpirsbach` | neu | kostenlos |
| Baiersbronn | `/abholservice/baiersbronn` | neu | Preis nach Entfernung |

## Von Lars beauftragte Korrekturen

- Die Abholung ist in Horb am Neckar, Vöhringen, Sulz am Neckar, Schopfloch, Dornstetten, Empfingen, Freudenstadt, Loßburg und Alpirsbach kostenlos.
- Außerhalb dieser neun Orte zählt die Entfernung ab dem morgendlichen Start in Horb am Neckar. Der Kunde erfährt den Preis für seine Adresse vor der Zusage. Dieselbe Regel gilt für Ceramic.
- Für Loßburg, Alpirsbach und Baiersbronn fehlen gemessene Entfernungen und Fahrzeiten. Beide Werte bleiben leer. Die Kosten folgen ausschließlich der Ortsregel in `src/data/site.ts`.
- Alle 22 Ortsseiten haben eigene Beschreibungen und Fragen zur Übergabe. Das FAQ-Schema übernimmt die sichtbaren Antworten. Der Preis für die Aufbereitung ist ein Einstiegspreis.
- Die Bewertungszeile im Seitenkopf nutzt das gemeinsame Google-Profil. Das vorhandene Schriftband am Seitenende bleibt unverändert.
- Ab dem 1. Januar 2027 liegt die Werkstatt in Loßburg. Das Büro und die Annahme in Horb bleiben bestehen. Die Fahrzeugannahme in Loßburg ist nach bestätigtem Termin in der Tiefgarage unter dem Kasino möglich. Am 1. Januar ist geschlossen.

## Prüfungen ohne Webserver

- `node --test src/lib/regional-studio.test.ts src/lib/seo-intents.test.ts` prüft Abholgebiete, Metadaten, Anfragewege und Preisangaben.
- `npx vitest run src/lib/city-seo.test.ts` prüft die gerenderten Seiten mit genau einer Bewertungszeile, den Preisangaben, Kontaktdaten und sichtbaren FAQ sowie den strukturierten Daten.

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
