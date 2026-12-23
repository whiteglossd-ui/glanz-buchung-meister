# Unternehmensprofil ausfüllen — Feld für Feld

Name, Anschrift, Telefon, Website und Werkstattzeiten wurden am 11. Dezember 2026
mit dem öffentlichen [Google-Eintrag](https://www.google.com/maps?cid=6247539959424569458)
abgeglichen. Die übrigen Empfehlungen stammen vom 17. Oktober 2026.

Das Profil ist sichtbar: Die Rankingdaten vom 16.–17.10.2026 zeigen für
„fahrzeugaufbereitung horb am neckar“ Platz 2 in Google Maps. Deshalb gilt:
nur Angaben korrigieren, die nicht zur Website passen, und keine Änderung „auf
Vorrat“. Den Arbeitsstand und die Rankingauswertung führt
[`seo-sichtbarkeit.md`](seo-sichtbarkeit.md).

---

## 1 – Unternehmensname

```
White-Gloss Detailing
```

So steht der Name im Profil (geprüft am 15.09.2026), und so führt ihn seit dem
17.10.2026 auch die Website. **Nicht umbenennen** – eine Namensänderung kann
eine erneute Prüfung durch Google auslösen. Keine Zusätze wie
„Fahrzeugaufbereitung Horb“: Beiwerk im Namen verstößt gegen Googles
Richtlinien.

## 2 – Kategorien

| Feld           | Wert                                                  |
| -------------- | ----------------------------------------------------- |
| Hauptkategorie | `Autoaufbereitung`                                    |
| Weitere        | `Autowäsche`, `Autopflege`, `Kfz-Aufbereitungsdienst` |

Nur Kategorien wählen, die Google im Auswahlfeld tatsächlich anbietet und die
zum Angebot passen. Die Hauptkategorie entscheidet mit, für welche Suchanfragen
die Karte erscheint.

## 3 – Betriebsart und Adresse

| Feld                         | Wert                                               |
| ---------------------------- | -------------------------------------------------- |
| Adresse (hinterlegt)         | `Arnistal 27`, `72160 Horb am Neckar`, Deutschland |
| Öffentlich angezeigte Adresse | Arnistal 27, 72160 Horb am Neckar                 |

Für einen Besuch in der Werkstatt ist eine vorherige Terminvereinbarung erforderlich.

## 4 – Einzugsgebiet

Die [Abholübersicht der Website](https://white-gloss.de/abholservice) führt 22 Abholorte, davon 9 mit kostenlosem Hol- und Bringservice. Für die anderen gilt der Preis nach Entfernung ab Horb am Neckar, ohne Festpreis.

```
Horb am Neckar
Sulz am Neckar
Empfingen
Vöhringen
Dornhan
Dornstetten
Schopfloch
Nagold
Rottenburg am Neckar
Freudenstadt
Loßburg
Alpirsbach
Baiersbronn
Oberndorf am Neckar
Herrenberg
Tübingen
Calw
Balingen
Rottweil
Böblingen
Reutlingen
Sindelfingen
```

Nur Orte eintragen, für die der Hol- und Bringservice tatsächlich angeboten
wird. Kommt ein Ort hinzu oder fällt einer weg, zuerst die Website (`cities` in
`src/data/site.ts`) und danach das Profil anpassen.

## 5 – Öffnungszeiten

| Tag            | Zeit          |
| -------------- | ------------- |
| Montag–Freitag | `09:00–17:00` |
| Samstag        | Geschlossen   |
| Sonntag        | Geschlossen   |

Diese Zeiten gelten ausschließlich für die Werkstatt. Für Samstag und Sonntag
bleibt der Eintrag „Geschlossen“. Individuelle Termine und Abholungen gehören
in die Beschreibung. Für sie werden keine zusätzlichen Öffnungsintervalle eingetragen.

## 6 – Kontakt und Verlinkung

| Feld        | Wert                              |
| ----------- | --------------------------------- |
| Telefon und WhatsApp | `0152 33540284` (`+49 152 33540284`) |
| Website     | `https://white-gloss.de`          |
| Termin-Link | `https://white-gloss.de/#buchung` |
| E-Mail      | `info@white-gloss.de`             |

## 7 – Beschreibung

Unter 750 Zeichen, direkt zum Kopieren:

```
White-Gloss Detailing in Horb am Neckar bietet Innen- und Außenreinigung, Lackkorrektur, Keramikversiegelung, Lederpflege und Aufbereitung vor der Leasingrückgabe für Privatkunden und Flotten.

Wir bearbeiten jedes Fahrzeug einzeln und nur nach Terminvereinbarung. Unsere Werkstatt ist Montag bis Freitag von 09:00 bis 17:00 Uhr geöffnet, Samstag und Sonntag regulär geschlossen.

Beratung, Fahrzeugannahme und Übergabe sind nur nach vorheriger Absprache innerhalb der Öffnungszeiten Montag bis Freitag von 09:00 bis 17:00 Uhr möglich. Das gilt auch für unseren Hol- und Bringservice. Wir holen dein Auto ab und bringen es zurück, unter anderem in Nagold, Rottenburg, Freudenstadt, Tübingen, Reutlingen, Böblingen und Rottweil.
```

Keine Telefonnummer und keine Werbeversprechen in die Beschreibung.

## 8 – Eröffnungsdatum

Das Datum der **Gewerbeanmeldung** eintragen. Es liegt hier nicht vor und
darf nicht geschätzt werden.

## 9 – Leistungen

Namen und Inhalte wie auf den Leistungsseiten der Website. Nur Leistungen
eintragen, die tatsächlich angeboten werden.

| Leistung                         | Beschreibung (max. 300 Zeichen)                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fahrzeugaufbereitung             | Handwäsche, Innenraumreinigung, Politur und Lackschutz passend zum Zustand des Fahrzeugs. Prüfung vor Beginn, Kontrolle vor der Übergabe.        |
| Innenraumreinigung               | Fußräume, Teppiche, Sitze, Armaturen, Verkleidungen und Scheiben innen; textile Tiefenreinigung im Paket Signature.                    |
| Lackkorrektur & Politur          | Lackdickenmessung und Politur zur Reduzierung feiner Waschkratzer und Hologramme, soweit der Lack es zulässt.                                    |
| Keramikversiegelung              | Mehrstufige Lackkorrektur und Keramikbeschichtung mit Abperleffekt. Standzeit abhängig von Beschichtung, Nutzung und Pflege.                    |
| Aufbereitung vor Leasingrückgabe | Innenreinigung, Lackpflege und punktuelle Nacharbeit vor der Rückgabe; offene Einschätzung, welche Spuren sich behandeln lassen.                 |
| Lederpflege                      | Tiefenreinigung und Imprägnierung von Autoleder.                                                                                                 |
| Lederreparatur                   | Reparatur von Brandlöchern, Rissen und kleinen Löchern nach Materialprüfung; Preis nach Prüfung am Fahrzeug.                                     |
| Geruchsbehandlung mit Ozon       | Erst die Ursache beseitigen, dann bei Bedarf Ozon gegen Nikotin-, Tier- und Feuchtigkeitsgerüche.                                                |
| Dellenentfernung                 | Lackschadenfreies Ausbeulen von Park- und Hageldellen, sofern technisch möglich; Angebot nach Begutachtung.                                      |
| Hol- und Bringservice            | In neun Orten kostenlos, sonst Preis nach Entfernung ab Horb am Neckar.                                                   |

**Nicht eintragen bzw. entfernen:** Scheinwerferaufbereitung. Die Website
führt sie derzeit als nicht buchbar, weil Verfahren und Zulässigkeit noch
geklärt werden müssen. Ebenfalls nicht verwenden: Formulierungen wie
„Desinfektion“, „jahrelanger Abperleffekt“ oder „extremer Glanz“ – solche
Zusagen macht die Website nicht.

Als Zusatzleistungen anlegbar: Felgenreinigung und Versiegelung,
Motorraumreinigung, Scheibenversiegelung, Tierhaarentfernung.

## 10 – Produkte (drei Pakete und Leasing)

> **Vor dem Eintragen mit `/preise` abgleichen.** Die Preise kommen aus dem
> Panel und lassen sich dort ändern. Stand hier: V10 vom 23. Dezember 2026.
> Ein Preis im Profil, der von der Website abweicht, ist schlimmer als gar
> keiner.

Die Beträge gelten für die Kompaktklasse – deshalb durchgängig „ab“. Keine
Arbeitsdauer und keine Haltbarkeit eintragen, beides hängt vom Fahrzeug ab.

**White-Gloss Classic — ab 169 €** · Link: `https://white-gloss.de/pakete/classic`

```
Handwäsche mit pH-neutralem Shampoo, Felgen- und Reifenreinigung, Innenraum
saugen, entstauben und materialgerecht reinigen, Scheiben innen und außen,
Sprühversiegelung. Ohne Lackpolitur. Preis für die Kompaktklasse inkl. MwSt.
```

**White-Gloss Signature — ab 379 €** · Link: `https://white-gloss.de/pakete/signature`

```
Alle Leistungen der Classic, dazu Lackreinigung mit Reinigungsknete und
Eisenentferner, einstufige Lackpolitur, Tiefenreinigung von Innenraum und
Textilien sowie Wachs. Preis für die Kompaktklasse inkl. MwSt.
```

**White-Gloss Ceramic — ab 899 €** · Link: `https://white-gloss.de/pakete/ceramic`

```
Reinigung und Innenraumpflege wie im Paket Signature, Lackdickenmessung,
mehrstufige Politur und Lackkorrektur, Keramikversiegelung, Glas- und
Felgenversiegelung, Lederpflege. Die Politur vor der Versiegelung ist
inklusive. Kostenlose Abholung unter anderem in Freudenstadt und Loßburg.
```

**Leasingaufbereitung — ab 349 €** · Link: `https://white-gloss.de/leistungen/leasingrueckgabe`

```
Wir prüfen dein privates Leasingauto vor der Rückgabe und sagen dir, welche
Arbeiten sich lohnen. Danach bereiten wir es wie vereinbart auf. Eine Garantie
auf null Nachzahlung gibt es nicht.
```

## 11 – Attribute

| Attribut                  | Wert                                       |
| ------------------------- | ------------------------------------------ |
| Inhabergeführt            | Ja — Lars Hägele                           |
| Termin erforderlich       | Ja                                         |
| Online-Terminanfrage      | Ja (unverbindliche Anfrage über `/#buchung`) |
| Abhol- und Bringservice   | Ja                                         |
| Zahlungsarten             | **prüfen** — nur eintragen, was zutrifft   |

Attribute nur setzen, wenn sie stimmen. Sie erscheinen als Zusage im Profil.

## 12 – Fotos

1. **Logo** — `public/wgd-logo-760.webp` liegt im Repository.
2. **Titelbild** — ein fertig aufbereitetes Fahrzeug, quer.
3. **Vorher-Nachher** — beide Bilder aus gleicher Perspektive und bei gleichem
   Licht.
4. **Arbeitsstätte** — Werkstatt, Arbeitsplatz, Poliermaschine.
5. **Inhaber** — ein Bild bei der Arbeit.

Nur eigene Bilder verwenden, an denen die Rechte bestehen. Kennzeichen
unkenntlich machen, Kundendaten und Personen nur mit Zustimmung zeigen. Die
Kundenfotos der Website sind auf abgedeckte Kennzeichen geprüft (17.10.2026);
bei `customer-02` steht eine Person am Bildrand – vor einer Verwendung im Profil
das Einverständnis klären oder zuschneiden. Keine Stockfotos.

## 13 – Fragen und Antworten

Falls das Profil diese Funktion noch anbietet, eigene Fragen einstellen und
beantworten:

**Wie lange dauert eine Aufbereitung?**

```
Das hängt vom Zustand deines Autos und vom gewählten Paket ab. Im
Preis-Konfigurator auf https://white-gloss.de/konfigurator siehst du Preis und
voraussichtliche Zeit für dein Auto.
```

**Holt ihr mein Auto auch am Wochenende ab?**

```
Nein. Abholung und Rückgabe stimmen wir individuell mit dir ab, nur nach
vorheriger Absprache innerhalb der Öffnungszeiten Montag bis Freitag von
09:00 bis 17:00 Uhr. In neun Orten ist der Hol- und Bringservice kostenlos.
Für andere Adressen gilt der Preis nach Entfernung ab Horb am Neckar, ohne
Festpreis. Die vollständige Liste steht auf https://white-gloss.de/abholservice.
```

**Was kostet eine Keramikversiegelung?**

```
Die Keramikversiegelung ist Teil des Pakets Ceramic ab 899 Euro für die
Kompaktklasse; größere Fahrzeuge kosten entsprechend mehr. Den verbindlichen
Preis nennen wir nach der Prüfung von Fahrzeug und Lackzustand.
```

**Gibt es ein Ladengeschäft?**

```
Büro und Annahme in Horb bleiben im Arnistal 27. Werkstatt ab 1. Januar 2027 in der Hauptstraße 45, 72290 Loßburg.
Bring dein Fahrzeug nach Terminvereinbarung vorbei oder nutze den Hol- und Bringservice.
Eine mobile Aufbereitung vor Ort bieten wir nicht an.
```

---

## Die eine Regel, die über allem steht

Name, Anschrift und Telefonnummer müssen in Profil, Impressum, strukturierten
Daten und jedem Verzeichnis **identisch** lauten.

```
White-Gloss Detailing
Arnistal 27
72160 Horb am Neckar
0152 33540284
info@white-gloss.de
https://white-gloss.de
```

Lieber fünf Einträge mit exakt gleichen Daten als zwanzig mit Abweichungen.

## Was nicht zu tun ist

- **Den Namen nicht ändern**, solange er mit der Website übereinstimmt.
- **Keinen Ortsnamen in den Firmennamen.**
- **Keinen zweiten Eintrag anlegen.**
- **Keine Bewertungen kaufen oder tauschen.**
- **Während eines laufenden Prüfverfahrens nichts ändern.**
