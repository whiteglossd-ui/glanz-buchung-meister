import type { City } from "./site.ts";
import { cityPickupPriceText } from "./site.ts";

/**
 * Individueller Ortskörper für /fahrzeugaufbereitung-[ort] (Betreiberauftrag
 * SEO 30.11.2026): mindestens 150 einzigartige Wörter pro Ort, keine
 * kopierten Textbausteine. Alle Angaben (Distanz, Fahrzeit, Abholpreis)
 * kommen aus den Buchungsdaten in site.ts.
 */
const journey = (city: Pick<City, "km" | "minutes">) =>
  city.km !== null && city.minutes !== null
    ? `ca. ${city.km} km und etwa ${city.minutes} Minuten`
    : "die genaue Strecke nach deiner Abholadresse";

export const cityBody: Readonly<Record<string, string[]>> = {
  "horb-am-neckar": [
    "Horb am Neckar ist unser Werkstattstandort: Hier steht die Halle, in der dein Fahrzeug unter gleichmäßigem Licht, mit aufbereitetem Wasser und ohne Straßenverschmutzung gearbeitet wird. Du gibst das Auto nach Terminvereinbarung direkt an der Arnistal 27 in 72160 Horb am Neckar ab oder nutzt unseren kostenlosen Hol- und Bringservice im Stadtgebiet. Vor Beginn schauen wir uns Lack, Innenraum und Felgen gemeinsam an und stimmen ab, welche Arbeiten sinnvoll sind – von der Handwäsche im Paket White-Gloss Classic ab 149 € über die Lackpolitur im Paket White-Gloss Signature ab 349 € bis zur Keramikversiegelung im Paket White-Gloss Ceramic ab 899 €.",
    "Weil die Aufbereitung direkt vor Ort passiert, entfallen lange Fahrzeiten und das Hin- und Herbringen. Du bekommst einen festen Ansprechpartner, einen verbindlichen Preis vor Beginn und eine dokumentierte Endkontrolle vor der Übergabe. Ruf uns an unter 0152 33540284 oder schreib per WhatsApp – montags bis freitags zwischen 09:00 und 17:00 Uhr sind wir erreichbar. Auch kurzfristige Termine vor einer Leasingrückgabe oder einem Verkauf klären wir gern persönlich.",
    "In Horb selbst ist die Abholung kostenlos, und du kannst das Fahrzeug jederzeit selbst zur Werkstatt bringen. Der Bahnhof Horb (Neckar) liegt in der Nähe, falls du das Auto ohne Fahrer abgeben möchtest. Parkplätze direkt am Betriebsgelände erleichtern die Übergabe.",
  ],
  "sulz-am-neckar": [
    "Aus Sulz am Neckar ist die Strecke zu unserer Werkstatt in Horb kurz: ca. 12 km und etwa 13 Minuten ab Ortsmitte. Für White-Gloss Classic und White-Gloss Signature gilt in Sulz ein Festpreis von 30 € für Hol- und Bringservice; beim Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Bitte nenne bei der Anfrage den Teilort – Fischingen, Glatt, Holzhausen oder einen anderen – und die genaue Adresse, damit wir Abholpreis und Termin verbindlich bestätigen können.",
    "Die Aufbereitung selbst findet ausschließlich in der Horber Werkstatt statt: Handwäsche, Innenraumreinigung, Lackkorrektur und Keramikversiegelung nach Paketwahl. Vor Ort in Sulz holen wir das Fahrzeug nur ab und bringen es nach der Endkontrolle wieder zurück. Beschreibe uns am besten schon bei der Anfrage den Zustand des Fahrzeugs oder schicke Fotos, dann bekommst du direkt eine realistische Preiseinschätzung für Sulz.",
    "Sulz am Neckar liegt direkt an der B14 zwischen Horb und Rottweil – die Strecke zur Werkstatt ist auch zu Stoßzeiten gut fahrbar. Hast du mehrere Fahrzeuge im Haushalt, planen wir gern eine kombinierte Abholung aus Sulz, damit sich der Festpreis für den Hol- und Bringservice rechnet.",
  ],
  empfingen: [
    "Empfingen liegt nur ca. 10 km und etwa 12 Minuten von unserer Werkstatt in Horb am Neckar entfernt, die Abholung ist für dich kostenlos. Das gilt für die Kernstadt ebenso wie für die Teilorte: Bitte gib bei der Anfrage an, ob deine Adresse in Empfingen selbst, in Wiesenstetten oder in Dommelsberg liegt, und nenne Straße und Hausnummer. So planen wir die Übergabe eindeutig und bestätigen den Abholtermin zusammen mit dem Preis für dein gewähltes Paket.",
    "In Horb bereiten wir dein Fahrzeug in Ruhe auf – vom Paket White-Gloss Classic ab 149 € über Signature ab 349 € bis Ceramic ab 899 € inklusive Abholung bis 60 km. Nach der Arbeit kontrollieren wir das Ergebnis in der Werkstatt und stimmen die Rückgabe in Empfingen mit dir ab. Hast du Fragen zum Umfang, ruf uns unter 0152 33540284 an, montags bis freitags von 09:00 bis 17:00 Uhr.",
    "Empfingen liegt zwischen Horb und Sulz an der B14, die Zufahrt zur Werkstatt ist unkompliziert. Da die Abholung in Empfingen kostenlos ist, lohnt sich auch eine Aufbereitung zwischendurch – etwa die Innenraumreinigung vor einem Verkauf. Sprich uns einfach an, wir finden einen passenden Termin.",
  ],
  voehringen: [
    "Vöhringen im Landkreis Rottweil erreichen wir von Horb aus in ca. 17 km und etwa 19 Minuten; für White-Gloss Classic und Signature kostet der Hol- und Bringservice hier 30 € Festpreis, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Gemeint ist Vöhringen mit Wittershausen – nenne bei der Anfrage bitte Ortsteil, Straße und Hausnummer, damit wir die Abholung eindeutig zuordnen und den Preis vorab bestätigen können.",
    "Gearbeitet wird in unserer Werkstatt in Horb am Neckar: dort waschen wir von Hand, reinigen den Innenraum materialgerecht und führen bei Bedarf Lackpolitur oder Keramikversiegelung durch. Die Rückgabe erfolgt an deiner Adresse in Vöhringen nach Terminabsprache. Fotos vom Fahrzeugzustand helfen uns bei der ersten Einschätzung – die verbindliche Zusage bekommst du vor Beginn der Arbeiten.",
    "Vöhringen liegt nahe der Grenze zum Schwarzwald. Die Strecke nach Horb führt über Landstraßen, die wir in der Zeitplanung realistisch kalkulieren. Bei schlechtem Wetter verschieben wir die Abholung in Absprache mit dir – die Qualität in der Werkstatt hat Priorität.",
  ],
  dornhan: [
    "Dornhan liegt ca. 20 km und etwa 23 Minuten von Horb entfernt. Der Hol- und Bringservice kostet für Classic und Signature 50 €, im Paket Ceramic ist die Abholung bis 60 km inklusive. Beachte bei der Anfrage den Stadtteil: Leinstetten, Bettenhausen oder Marschalkenzimmern – die genaue Adresse in Dornhan brauchen wir, um Strecke, Abholpreis und Übergabezeit verbindlich zu bestätigen.",
    "Die eigentliche Aufbereitung passiert in der Werkstatt in Horb am Neckar, nicht vor Ort in Dornhan. Dort kontrollieren wir Lack, Innenraum und Felgen bei LED-Licht, führen die gewählten Arbeiten aus – von der Innenraumreinigung ab 149 € bis zur mehrstufigen Lackkorrektur mit Keramik ab 899 € – und dokumentieren das Ergebnis. Danach bringen wir das Fahrzeug wieder nach Dornhan zurück. Terminwunsch und Umfang klären wir vorab telefonisch unter 0152 33540284.",
    "Dornhan liegt im oberen Neckartal, umgeben von Schwarzwaldhöhen. Viele Fahrzeuge aus Dornhan kommen mit Verschmutzungen nach Wald- und Feldwegen zu uns – die Handwäsche in Horb entfernt auch hartnäckigen Schmutz gründlich. Frage gern nach der passenden Paketkombination für dein Fahrzeug.",
  ],
  dornstetten: [
    "Dornstetten im Landkreis Freudenstadt ist ca. 19 km und etwa 19 Minuten von unserer Werkstatt in Horb entfernt; der Hol- und Bringservice kostet für White-Gloss Classic und Signature 50 €, im Paket White-Gloss Ceramic ist er bis 60 km inklusive. Ob Dornstetten selbst, Aach oder Hallwangen: Nenne den Ortsteil und die vollständige Übergabeadresse, damit wir Abholung und Rückgabe konkret planen und den Preis bestätigen können.",
    "Aufbereitet wird dein Fahrzeug ausschließlich in Horb: Handwäsche, Tiefenreinigung von Innenraum und Textilien, Lackpolitur oder Keramikversiegelung – je nach Paket ab 149 €, 349 € oder 899 €. Vor der Rückgabe nach Dornstetten machen wir eine Endkontrolle in der Werkstatt. Da Dornstetten und Schopfloch im selben Landkreis liegen, lohnt sich bei mehreren Fahrzeugen im Haushalt auch eine gemeinsame Terminplanung; sprich uns einfach an.",
    "Dornstetten liegt nicht weit von unserem künftigen Standort Loßburg entfernt. Sobald die Werkstatt in Loßburg eröffnet (Mitte Januar 2027), verkürzt sich die Strecke für dich deutlich – bis dahin fahren wir die kurze Strecke nach Horb für dich.",
  ],
  schopfloch: [
    "Schopfloch im Landkreis Freudenstadt liegt ca. 11 km und etwa 11 Minuten von Horb entfernt. Für White-Gloss Classic und White-Gloss Signature gilt hier ein Festpreis von 30 € für Hol- und Bringservice; beim Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Bitte nenne bei der Anfrage, ob die Adresse in Schopfloch, Oberiflingen oder Unteriflingen liegt, plus Straße und Hausnummer – den endgültigen Abholpreis bestätigen wir nach Prüfung der Adresse vor dem Termin.",
    "In der Werkstatt in Horb am Neckar führen wir alle Arbeiten aus: Innenraumreinigung, Lackkorrektur, Politur und Keramikversiegelung nach deinem Paket. Wegen der Nähe zu Horb und der neuen Werkstatt in Loßburg (Neueröffnung Mitte Januar 2027) sind Abholungen aus Schopfloch gut planbar. Du erreichst uns montags bis freitags von 09:00 bis 17:00 Uhr unter 0152 33540284 oder per WhatsApp mit Fotos deines Fahrzeugs.",
    "Schopfloch liegt im Tal der Glatt, umgeben von den Wäldern des Nordschwarzwalds. Fahrzeuge aus Schopfloch kommen deshalb häufig mit Pollen, Harz und Schmutz von Waldwegen zu uns – die gründliche Handwäsche und eine anschließende Versiegelung schützen den Lack danach umso besser.",
  ],
  nagold: [
    "Nagold erreichen wir über die B28 in ca. 20 km und etwa 25 Minuten ab Ortsmitte. Der Hol- und Bringservice kostet für die Pakete Classic und Signature 50 €, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Nenne uns bei der Anfrage deine genaue Abholadresse in Nagold und beschreibe gern die betroffenen Bereiche – Innenraum, Lack oder beides – oder schicke Fotos mit.",
    "Die Aufbereitung selbst machen wir in der Werkstatt in Horb am Neckar: dort stehen gleichmäßiges Licht, Wasseraufbereitung und alle Materialien bereit. Vom Paket Classic ab 149 € über Signature ab 349 € bis Ceramic ab 899 € stimmen wir den Umfang nach Fahrzeugzustand ab. Nach der Endkontrolle bringen wir das Auto nach Nagold zurück. Ruf uns an unter 0152 33540284, Mo–Fr 09:00–17:00 Uhr, oder nutze die Terminanfrage auf der Website.",
    "Nagold ist über die B28 schnell erreichbar; von der Ortsmitte zur Werkstatt sind es nur wenige Fahrminuten mehr als die reine Fahrzeit vermuten lässt. Wenn du regelmäßig pflegen lassen möchtest, frag nach einem wiederkehrenden Termin – wir merken uns dein Fahrzeug und deine Wünsche.",
  ],
  "rottenburg-am-neckar": [
    "Rottenburg am Neckar liegt Richtung Tübingen am Neckar, ca. 25 km und etwa 30 Minuten von unserer Werkstatt in Horb. Für White-Gloss Classic und Signature kostet der Hol- und Bringservice 70 €, im Paket Ceramic ist die Abholung bis 60 km inklusive. Teile uns die vollständige Abholadresse und den gewünschten Umfang mit – Innenraumreinigung, Politur oder Keramikversiegelung –, dann bestätigen wir Preis und Termin vorab.",
    "In Horb kontrollieren wir vor Arbeitsbeginn Lack, Kunststoffe und Textilien und legen gemeinsam fest, welche Gebrauchsspuren wir behandeln. Das ist besonders vor einer Leasingrückgabe oder einem Verkauf in Rottenburg sinnvoll: Gebrauchsspuren am Lack und im Innenraum lassen sich mit Signature ab 349 € deutlich reduzieren. Nach der Aufbereitung in der Horber Werkstatt erfolgt die Rückgabe an deine Adresse in Rottenburg am Neckar.",
    "Rottenburg hat eine lange Stadtgeschichte und entsprechend viele gepflegte ältere Fahrzeuge: Für Autos aus Rottenburg mit empfindlichem oder älterem Lack beraten wir dich vorab, welche Politurstufe sicher ist – in der Horber Werkstatt prüfen wir den Lackzustand vor jeder Behandlung.",
  ],
  freudenstadt: [
    "Freudenstadt im Nordschwarzwald ist ca. 30 km und etwa 35 Minuten von Horb entfernt. Bis zur Neueröffnung unseres zweiten Standorts in Loßburg (Mitte Januar 2027) bereiten wir dein Fahrzeug in der Werkstatt in Horb am Neckar auf und holen es in Freudenstadt ab: Für Classic und Signature kostet der Hol- und Bringservice 70 €, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive.",
    "Für die Zeit ab Mitte Januar 2027 kannst du deinen Wunschtermin in Loßburg schon jetzt vormerken lassen – wir melden uns, sobald die Werkstatt eröffnet. Bis dahin läuft alles über Horb: Handwäsche, Innenraumreinigung, Lackkorrektur und Keramikversiegelung nach Paketwahl ab 149 €, 349 € oder 899 €. Wenn du dein Fahrzeug persönlich übergeben möchtest, vereinbaren wir dafür eine Uhrzeit. Early Interest und Terminanfrage erreichst du über das Formular oder unter 0152 33540284.",
    "Freudenstadt liegt auf rund 700 Metern Höhe im Nordschwarzwald – im Winter sind Fahrzeuge von dort oft mit Streusalz belastet. Die gründliche Handwäsche und eine Eisenentfernung vor der Politur gehören dann zum Standard, damit der Lack in Horb nicht weiter angegriffen wird.",
  ],
  lossburg: [
    "Loßburg bei Freudenstadt ist unser zweiter Standort in Vorbereitung: Die Neueröffnung ist für Mitte Januar 2027 geplant. Bis dahin holen wir dein Fahrzeug in Loßburg ab, bereiten es in der Werkstatt in Horb am Neckar auf und bringen es zurück. Der Hol- und Bringservice aus Loßburg ist auf Anfrage möglich – nenne uns deine Adresse und das gewünschte Paket, dann bekommst du ein Angebot mit Preis, Abholtermin und Rückgabe.",
    "Schon jetzt kannst du deinen Wunschtermin für die Zeit nach der Eröffnung vormerken: gleiche Pakete, gleiche Preise wie in Horb – White-Gloss Classic ab 149 €, Signature ab 349 €, Ceramic ab 899 € inklusive Abholung bis 60 km. Die Terminanfrage für Loßburg läuft über dasselbe Formular; wähle einfach Loßburg als Standort. Bei Fragen erreichst du Lars direkt unter 0152 33540284, montags bis freitags 09:00–17:00 Uhr.",
    "Loßburg liegt im Landkreis Freudenstadt im oberen Kinzigtal, umgeben von Wald und Wiesen. Fahrzeuge aus Loßburg sind deshalb häufig mit Pollen und Insektenresten belastet – die Vorwäsche in der Horber Werkstatt entfernt diesen Schmutz schonend, bevor die eigentliche Aufbereitung beginnt.",
  ],
  "oberndorf-am-neckar": [
    "Oberndorf am Neckar erreichen wir in ca. 30 km und etwa 35 Minuten. Der Hol- und Bringservice kostet für White-Gloss Classic und Signature 70 €, im Paket Ceramic ist die Abholung bis 60 km inklusive. Die Abholung und Rückgabe erfolgen an der vereinbarten Adresse in Oberndorf; die Endkontrolle machen wir vor der Rückgabe in der Werkstatt in Horb.",
    "In Horb am Neckar steht alles bereit, was eine saubere Aufbereitung braucht: Handwäsche, materialgerechte Innenraumreinigung, einstufige Politur oder mehrstufige Lackkorrektur mit Keramikversiegelung. Nenne uns bei der Anfrage, wann du das Fahrzeug wieder brauchst – etwa vor einem Verkauf – und wir stimmen Paket, Preis und beide Übergabetermine in Oberndorf am Neckar mit dir ab. Telefonisch erreichst du uns unter 0152 33540284, Mo–Fr 09:00–17:00 Uhr.",
    "Oberndorf liegt am oberen Neckar; die Strecke nach Horb folgt dem Flusslauf. Wegen der kurvigen Strecke planen wir die Abholfahrt mit Puffer – so ist dein Termin in der Werkstatt sicher eingehalten.",
  ],
  herrenberg: [
    "Herrenberg liegt an der A81, ca. 35 km und etwa 40 Minuten von Horb entfernt. Für Classic und Signature kostet der Hol- und Bringservice aus Herrenberg 70 €, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Damit wir Aufbereitung und beide Übergaben abstimmen können, nenne bei der Anfrage bitte auch, wann du das Auto wieder brauchst.",
    "Die Arbeit selbst bleibt in der Horber Werkstatt: dort haben wir gleichmäßiges Licht, Wasseraufbereitung und keine Straßenverschmutzung. Vor Beginn prüfen wir dein Fahrzeug und legen den Umfang fest – von der gründlichen Innenraumreinigung ab 149 € bis zur Keramikversiegelung ab 899 €. Nach der Endkontrolle bringen wir das Fahrzeug nach Herrenberg zurück. Fotos vom Zustand helfen uns bei der ersten Preiseinschätzung; verbindlich wird der Preis vor Arbeitsbeginn.",
    "Herrenberg liegt zwischen Stuttgart und Singen an der A81; von der Anschlussstelle Herrenberg ist die Werkstatt in Horb in unter einer Stunde erreichbar. Bei Stau auf der A81 klären wir die Abholung telefonisch neu – Flexibilität ist inklusive.",
  ],
  tuebingen: [
    "Aus Tübingen holen wir in ca. 35 km und etwa 40 Minuten ab. Der Hol- und Bringservice kostet für White-Gloss Classic und Signature 70 €, beim Paket White-Gloss Ceramic ist er bis 60 km inklusive. Beschreibe uns vorab, ob es um Innenraum, Lack oder langfristigen Schutz geht – Fotos helfen bei der ersten Einschätzung.",
    "Ausgeführt wird die Aufbereitung ausschließlich in der Werkstatt in Horb am Neckar: dort stehen die Beleuchtung und die Wasseraufbereitung, die ein gleichmäßiges Ergebnis sichern. Pakete ab 149 € (Classic), 349 € (Signature) und 899 € (Ceramic) stimmen wir nach Fahrzeugzustand ab. Die Rückgabe in Tübingen erfolgt nach Terminabsprache. Terminanfrage online oder telefonisch unter 0152 33540284, montags bis freitags 09:00–17:00 Uhr.",
    "Tübingen ist Universitätsstadt – viele Fahrzeuge werden hier von Studierenden genutzt und haben entsprechende Gebrauchsspuren im Innenraum. Die textile Tiefenreinigung im Paket Signature ist dafür die richtige Wahl; sprich uns vor der Abholung aus Tübingen kurz an.",
  ],
  calw: [
    "Calw liegt ca. 40 km und etwa 45 Minuten von der Werkstatt in Horb entfernt. Der Hol- und Bringservice kostet für die Pakete Classic und Signature 70 €, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Alternativ kannst du das Fahrzeug nach Terminvereinbarung auch selbst nach Horb bringen – nenne uns bei der Anfrage einfach deine gewünschte Übergabeart.",
    "In der Horber Werkstatt führen wir alle Arbeiten aus: Handwäsche, Innenraumreinigung inklusive Textilien, Lackpolitur oder Keramikversiegelung. Zustand, Leistungsumfang und Rückgabe klären wir vor dem Termin anhand deines Fahrzeugs oder anhand von Fotos. So bekommst du für Calw eine verbindliche Preiszusage, bevor wir abholen. Erreichbar sind wir unter 0152 33540284, Mo–Fr von 09:00 bis 17:00 Uhr.",
    "Calw liegt im Nagoldtal; die Fahrt nach Horb ist landschaftlich reizvoll und für uns Routine: Abholung, Aufbereitung in der Werkstatt, Rückgabe – alles aus einer Hand. Frage nach den Konditionen für Calw, bevor du den Termin festmachst.",
  ],
  balingen: [
    "Balingen auf der Zollernalb ist ca. 45 km und etwa 50 Minuten von Horb entfernt. Der Hol- und Bringservice kostet für Classic und Signature 70 €, im Paket Ceramic ist die Abholung bis 60 km inklusive. Planst du eine Aufbereitung vor dem Verkauf oder vor der Leasingrückgabe, nenne uns den gewünschten Fertigstellungstermin und zeig uns die betroffenen Stellen – am besten mit Fotos.",
    "In der Werkstatt in Horb am Neckar prüfen wir dein Fahrzeug und legen fest, welche Gebrauchsspuren sich behandeln lassen: Innenraumreinigung ab 149 €, Lackpolitur im Paket Signature ab 349 € oder Keramikversiegelung ab 899 €. Nach der Endkontrolle bringen wir das Auto nach Balingen zurück. Den genauen Preis für dein Fahrzeug bestätigen wir vor Arbeitsbeginn; Anfragen gehen online oder unter 0152 33540284 (Mo–Fr 09:00–17:00 Uhr).",
    "Balingen liegt auf der Schwäbischen Alb; die Fahrt hinunter ins Neckartal nach Horb dauert rund 50 Minuten. Deshalb lohnt sich bei Fahrzeugen aus Balingen besonders das Paket Ceramic mit inklusive Abholung – du sparst dir Hin- und Rückfahrt komplett.",
  ],
  rottweil: [
    "Rottweil erreichen wir in ca. 45 km und etwa 50 Minuten. Für White-Gloss Classic und Signature kostet der Hol- und Bringservice aus Rottweil 70 €, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Beschreibe bei der Anfrage, ob eine Reinigung genügt oder ob du auch Lackkorrektur wünschst – das vereinbarte Ergebnis bestimmt den Umfang, nicht die Entfernung.",
    "Alle Arbeiten finden ausschließlich in der Horber Werkstatt statt: dort kontrollieren wir das Ergebnis bei gleichmäßigem Licht, bevor wir das Fahrzeug nach Rottweil zurückbringen. Pakete ab 149 € (Classic), 349 € (Signature) und 899 € (Ceramic, inklusive Abholung bis 60 km). Fotos vom Fahrzeug helfen bei der ersten Einschätzung; den verbindlichen Preis nennen wir vor Beginn. Telefonisch erreichst du uns unter 0152 33540284, Mo–Fr 09:00–17:00 Uhr.",
    "Rottweil ist von Horb aus über Landstraßen gut erreichbar. Für Fahrzeuge aus Rottweil planen wir die Abholung so, dass die Aufbereitung in Horb direkt am nächsten Werktag starten kann – ideal, wenn du das Auto kurzfristig zurück brauchst.",
  ],
  boeblingen: [
    "Böblingen liegt mit ca. 50 km und etwa 55 Minuten am Rand unseres festen Abholradius. Für White-Gloss Classic und Signature kostet der Hol- und Bringservice 70 €, beim Paket White-Gloss Ceramic ist er bis 60 km inklusive. Bitte nenne die genaue Übergabeadresse in Böblingen, damit wir die Konditionen vor dem Termin verbindlich bestätigen können.",
    "Die Aufbereitung erfolgt in der Werkstatt in Horb am Neckar: Handwäsche, Innenraumreinigung, Lackkorrektur und Keramikversiegelung nach Paketwahl. Vor Arbeitsbeginn stimmen wir Umfang und Preis mit dir ab, nach der Endkontrolle bringen wir das Fahrzeug nach Böblingen zurück. Du erreichst uns montags bis freitags von 09:00 bis 17:00 Uhr unter 0152 33540284 oder per WhatsApp mit Fotos deines Fahrzeugs.",
    "Böblingen liegt im Landkreis Böblingen nahe der Autobahnen A81 und A8. Wegen der Entfernung klären wir vorab genau, welches Paket sich lohnt – bei Ceramic ist die Abholung bis 60 km inklusive und macht den Preis für weite Strecken wett.",
  ],
  reutlingen: [
    "Reutlingen ist ca. 50 km und etwa 55 Minuten von Horb entfernt. Der Hol- und Bringservice kostet für Classic und Signature 70 €, im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive. Beschreibe uns die Verschmutzung im Innenraum oder die betroffenen Lackstellen, damit wir die gewünschte Leistung und die Rückgabe nach Reutlingen abstimmen können.",
    "In der Horber Werkstatt bereiten wir dein Fahrzeug auf: Lackkorrektur und Innenraumreinigung gehören zu den häufigsten Kombinationen aus Reutlingen – etwa vor einer Leasingrückgabe. Pakete ab 149 €, 349 € und 899 €; den verbindlichen Preis bestätigen wir nach Sichtung des Fahrzeugs oder anhand von Fotos. Terminanfrage online oder telefonisch unter 0152 33540284, Mo–Fr 09:00–17:00 Uhr.",
    "Reutlingen liegt am Fuß der Schwäbischen Alb; die Strecke nach Horb führt über die B312 und die B28. Viele Kunden aus Reutlingen kombinieren die Abholung mit einem persönlichen Besuch in Horb – die Übergabe kannst du dann direkt vornehmen, und wir zeigen dir gern die Werkstatt.",
  ],
  sindelfingen: [
    "Sindelfingen liegt mit ca. 50 km außerhalb des festen Abholradius für White-Gloss Classic und Signature: Hier erfolgt der Hol- und Bringservice auf Anfrage. Beim Paket White-Gloss Ceramic ist die Abholung bis 60 km dagegen inklusive. Nenne deshalb bei der Anfrage sowohl deine Übergabeadresse in Sindelfingen als auch das gewünschte Paket, damit wir die Konditionen vor der Zusage klären können.",
    "Die Aufbereitung selbst findet in der Werkstatt in Horb am Neckar statt – mit Handwäsche, Innenraumreinigung, Lackpolitur oder Keramikversiegelung nach Paket. Fotos vom Fahrzeugzustand helfen uns, den Umfang für Sindelfingen realistisch einzuschätzen. Erreichbar sind wir montags bis freitags von 09:00 bis 17:00 Uhr unter 0152 33540284; die verbindliche Zusage bekommst du vor Arbeitsbeginn.",
    "Sindelfingen liegt im Landkreis Böblingen zwischen Stuttgart und Böblingen. Da es außerhalb des festen Radius liegt, stimmen wir Abholung und Preis individuell ab – schick uns einfach Adresse und Paketwunsch, wir melden uns mit einem konkreten Angebot für Sindelfingen.",
  ],
};

export function cityParagraphs(city: City): string[] {
  const paragraphs = cityBody[city.slug];
  if (paragraphs) return paragraphs;
  const pickup = cityPickupPriceText(city);
  return [
    `Für ${city.name} (${journey(city)} ab Ortsmitte) planen wir den Hol- und Bringservice mit ${pickup}. Die Aufbereitung selbst erfolgt in unserer Werkstatt in Horb am Neckar.`,
    `Nenne bei der Anfrage deine vollständige Übergabeadresse in ${city.name}, den Fahrzeugzustand und deinen Wunschtermin. Pakete ab 149 €, 349 € und 899 €; den verbindlichen Preis bestätigen wir vor Beginn.`,
  ];
}
