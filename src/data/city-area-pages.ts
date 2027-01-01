/**
 * Eigene, nachprüfbare Ortsangaben für die Ortsseiten, die Lars am 16.12.2026
 * beauftragt hat: Rottenburg am Neckar, Freudenstadt, Sulz am Neckar,
 * Oberndorf am Neckar, Alpirsbach, Dornhan und Baiersbronn.
 *
 * Regeln:
 * - Nur Angaben, die belegt sind (Landkreis und Stadtteile laut Städten bzw.
 *   Landkreisen, Stand 16.12.2026). Keine Kundenaussagen, keine Fahrzeiten,
 *   keine Entfernungen, die nicht in `cities` (site.ts) stehen.
 * - Preise und Entfernungen kommen nie aus diesem Text, sondern aus `cities`.
 * - Jeder Ort bekommt eigene Sätze. Kein Text darf mit getauschtem Ortsnamen
 *   auf einer anderen Seite stehen (Doorway-Seiten vermeiden).
 */
export type CityAreaPage = {
  /** Landkreis, in dem der Ort liegt. */
  county: string;
  /** Wer im Ort wohnt oder arbeitet, und wie die Abholung dort praktisch läuft. */
  intro: string;
  /** Stadt- oder Ortsteile, aus denen wir abholen, und was wir dafür brauchen. */
  places: string;
  /** Eigener Hinweis zur Übergabe im Ort. */
  handover: string;
  /** Warum Ceramic für Kunden aus diesem Ort passt. */
  ceramic: string;
  /** Eigener Hinweis zur Leasingrückgabe für Kunden aus diesem Ort. */
  leasing: string;
  /** Antwort auf „Wo gebe ich mein Auto ab?“ mit Ortsbezug. */
  where: string;
};

export const cityAreaPages: Readonly<Record<string, CityAreaPage>> = {
  "rottenburg-am-neckar": {
    county: "Landkreis Tübingen",
    intro:
      "Rottenburg am Neckar liegt im Landkreis Tübingen, ein Stück neckarabwärts von Horb. Wir holen dein Auto bei dir ab und bringen es nach der Aufbereitung zum vereinbarten Zeitpunkt zurück.",
    places:
      "Zu Rottenburg gehören 17 Stadtteile, darunter Ergenzingen, Hailfingen, Wurmlingen und Kiebingen. Nenne uns den Stadtteil mit der Adresse, dann bestätigen wir dir den Preis für genau diese Übergabe.",
    handover:
      "Wir treffen dich dort, wo es dir passt, zum Beispiel zu Hause oder am Arbeitsplatz. Sag uns, bis wann du das Auto wieder brauchst, und wir planen die Rückgabe danach.",
    ceramic:
      "Siehst du im Sonnenlicht feine Waschspuren? Vor der Abholung in Rottenburg kannst du uns ein Foto schicken. Für Ceramic messen wir zuerst die Lackdicke und legen danach fest, wie weit wir beim Polieren gehen können.",
    leasing:
      "Läuft dein Leasingvertrag in Rottenburg aus, schauen wir das Auto vorher an und sagen dir ehrlich, welche Arbeiten sich lohnen. So kommst du ohne unnötige Arbeiten zur Rückgabe.",
    where:
      "Wenn du selbst von Rottenburg kommst, vereinbaren wir mit dir eine Uhrzeit für die Fahrzeugannahme.",
  },
  freudenstadt: {
    county: "Landkreis Freudenstadt",
    intro:
      "Du brauchst dein Auto an einem bestimmten Tag wieder in Freudenstadt? Sag uns das gleich bei der Anfrage. Wir holen und bringen innerhalb unserer Öffnungszeiten und prüfen, welche Arbeiten bis dahin möglich sind.",
    places:
      "Neben der Kernstadt holen wir auch in den Stadtteilen ab, zum Beispiel in Wittlensweiler, Musbach, Grüntal oder auf dem Kniebis. Gib bei der Anfrage Stadtteil, Straße und Hausnummer an.",
    handover:
      "Aus Freudenstadt ist die Übergabe in Loßburg ab 1. Januar 2027 eine zusätzliche Möglichkeit. Wenn du lieber keine Fahrt hast, holen wir das Auto bei dir ab, am Arbeitsplatz genauso wie zu Hause.",
    ceramic:
      "Wie lange dein Auto bei White-Gloss Ceramic bei uns bleibt, hängt vom Zustand des Lacks ab. Wenn wir es in Freudenstadt abholen, planen wir die Rückfahrt erst nach der Versiegelung und der letzten Kontrolle ein.",
    leasing:
      "Wer in Freudenstadt ein Leasingauto zurückgeben muss, kann uns das Fahrzeug einige Wochen vorher zeigen. Wir prüfen es und sagen, was sinnvoll ist, damit möglichst wenig nachzuzahlen ist.",
    where:
      "Aus Freudenstadt kannst du zur Annahme in Loßburg kommen oder dein Fahrzeug zu Hause übergeben.",
  },
  lossburg: {
    county: "Landkreis Freudenstadt",
    intro:
      "Die Werkstatt von White-Gloss liegt ab dem 1. Januar 2027 in Loßburg, Hauptstraße 45. Du bringst dein Auto nach bestätigtem Termin selbst vorbei, oder wir holen es bei dir ab.",
    places:
      "Wir holen im Kernort und in den Ortsteilen ab, also auch in Betzweiler-Wälde, Lombach, Rodt, Schömberg, Sterneck, 24 Höfe und Wittendorf. Nenne uns Ortsteil, Straße und Hausnummer.",
    handover:
      "Bringst du das Auto selbst, treffen wir uns zur vereinbarten Zeit in der Tiefgarage unter dem Kasino. Bitte komm nicht ohne Termin.",
    ceramic:
      "Bevor wir ein Auto aus Loßburg versiegeln, sehen wir uns den Lack an und sagen dir, wie viel Politur er braucht und wie lange wir das Fahrzeug dafür benötigen.",
    leasing:
      "Steht für dich in Loßburg eine Leasingrückgabe an, schick uns den Rückgabetermin. Dann prüfen wir das Auto rechtzeitig vorher und besprechen, was sich lohnt.",
    where:
      "Wohnst du in Loßburg, ist der eigene Weg kurz: Nach Termin gibst du dein Auto direkt im Ort ab.",
  },
  "sulz-am-neckar": {
    county: "Landkreis Rottweil",
    intro:
      "Du wohnst in Sulz am Neckar und möchtest dir die zweite Fahrt zur Abholung sparen? Wir bringen das fertige Auto zu dir zurück.",
    places:
      "Wir holen in der Kernstadt und in den Teilorten ab, etwa in Fischingen, Glatt oder Holzhausen. Gib bei der Anfrage den Teilort mit Straße und Hausnummer an.",
    handover:
      "Wenn wir das Auto in Sulz an deinem Arbeitsplatz übernehmen, gib uns kurz Bescheid, wo genau wir dich auf dem Gelände treffen.",
    ceramic:
      "Du möchtest dein Auto in Sulz vor allem leichter sauber halten? Wir prüfen, welche Spuren sich vor der Keramikversiegelung schonend herauspolieren lassen.",
    leasing:
      "Bei einer anstehenden Rückgabe in Sulz am Neckar helfen uns Fotos vom Innenraum, den Felgen und den auffälligen Lackstellen bei der ersten Einschätzung.",
    where:
      "Von Sulz aus kannst du zur Annahme im Arnistal fahren. Wenn dir die Zeit dafür fehlt, kommen wir zu dir.",
  },
  "oberndorf-am-neckar": {
    county: "Landkreis Rottweil",
    intro:
      "Oberndorf am Neckar liegt im Landkreis Rottweil, am oberen Neckar. Wir holen dein Auto dort ab, bereiten es in unserer Werkstatt auf und bringen es nach der Endkontrolle zurück.",
    places:
      "Neben der Stadt Oberndorf holen wir auch aus den Stadtteilen Aistaig, Altoberndorf, Beffendorf, Bochingen, Boll und Hochmössingen ab. Nenne uns den Stadtteil und die genaue Adresse.",
    handover:
      "Wenn du das Auto zu einer bestimmten Uhrzeit wieder brauchst, schreib uns das gleich zur Anfrage dazu. Wir planen Abholung und Rückgabe so, dass es zu deinem Arbeitstag passt.",
    ceramic:
      "Planst du für dein Auto aus Oberndorf eine Keramikversiegelung, sag uns, ob der Lack schon einmal poliert oder nachlackiert wurde. Das hilft uns, die Messwerte für die Lackkorrektur einzuordnen.",
    leasing:
      "Steht die Rückgabe in Oberndorf schon fest? Nenne uns den Termin und schick uns Bilder der Spuren, bei denen du unsicher bist.",
    where:
      "Aus Oberndorf bringst du dein Auto am einfachsten nach Horb am Neckar, oder du lässt es abholen. Wer lieber in Loßburg abgibt, kann das ab 1. Januar 2027 tun.",
  },
  alpirsbach: {
    county: "Landkreis Freudenstadt",
    intro:
      "Für die Fahrzeugaufbereitung in Alpirsbach brauchst du keinen zweiten Fahrer. Wir holen das Auto bei dir ab und bringen es nach der Endkontrolle wieder zurück.",
    places:
      "Steht dein Auto in Peterzell, Reinerzau oder Römlinsdorf? Nenne uns für die Übergabe bitte den Stadtteil und die genaue Adresse.",
    handover:
      "Du bist morgens schon bei der Arbeit? Dann vereinbaren wir einen Treffpunkt an deinem Arbeitsplatz in Alpirsbach.",
    ceramic:
      "Wenn du dich für Ceramic entscheidest, hängt die Dauer vom Zustand des Lacks ab. Wir stimmen bei der Abholung in Alpirsbach gleich mit dir ab, wann du es wieder brauchst.",
    leasing:
      "Vor der Leasingrückgabe in Alpirsbach lohnt es sich, die betroffenen Stellen gemeinsam durchzugehen. Du entscheidest, welche Arbeiten wir übernehmen.",
    where:
      "Von Alpirsbach aus kannst du dein Auto nach der Eröffnung direkt in Loßburg abgeben. Möchtest du die Fahrt sparen, übernehmen wir den Wagen bei dir.",
  },
  dornhan: {
    county: "Landkreis Rottweil",
    intro:
      "Dornhan liegt im Landkreis Rottweil und grenzt an Alpirsbach und Oberndorf. Dein Auto holen wir dort ab, pflegen es in unserer Werkstatt und bringen es dir zurück.",
    places:
      "Für Leinstetten, Bettenhausen und Marschalkenzimmern gib bitte den Stadtteil mit an. Preis und Uhrzeit stimmen wir mit dir anhand der Adresse ab.",
    handover:
      "Den Schlüssel übergibst du uns zum bestätigten Termin. Brauchst du das Auto zu einer festen Zeit zurück, planen wir die Rückgabe von Anfang an darauf ein.",
    ceramic:
      "Schick uns vor der Abholung in Dornhan gern ein Bild vom Lack bei Tageslicht. In der Werkstatt prüfen wir die Lackdicke und besprechen mit dir, welche Spuren wir vor dem Versiegeln bearbeiten können.",
    leasing:
      "Aus Dornhan holen wir dein Leasingauto vor der Rückgabe ab. Wir schauen uns den Zustand an und richten, was sich lohnt. Ob Kosten anfallen, entscheidet am Ende dein Leasinggeber.",
    where:
      "Kommst du aus Dornhan, kannst du für die Übergabe in Horb oder nach der Eröffnung in Loßburg einen Termin vereinbaren.",
  },
  baiersbronn: {
    county: "Landkreis Freudenstadt",
    intro:
      "Wo im Murgtal steht dein Auto? Für die Fahrt nach Baiersbronn macht es einen Unterschied, ob wir den Schlüssel in Mitteltal oder in Schönmünzach übernehmen.",
    places:
      "Wir holen in Baiersbronn-Dorf, Mitteltal, Obertal, Tonbach, Klosterreichenbach, Huzenbach, Schönmünzach und in den anderen Ortsteilen ab. Nenne uns den Ortsteil mit Straße und Hausnummer.",
    handover:
      "Wir vereinbaren vorab mit dir, wo du uns den Schlüssel übergibst und wann wir das Auto zurückbringen.",
    ceramic:
      "Für dein Auto aus Baiersbronn stimmen wir die mehrstufige Politur auf die gemessene Lackdicke ab. Erst wenn wir das Ergebnis unter Werkstattlicht geprüft haben, versiegeln wir den Lack.",
    leasing:
      "Hast du in Baiersbronn ein Leasingauto, prüfen wir es einige Wochen vor der Rückgabe. Wir sagen dir ehrlich, welche Arbeiten sich lohnen und welche nicht.",
    where:
      "Aus Baiersbronn ist der Hol- und Bringservice meist einfacher als eine eigene Fahrt. Selbst bringen kannst du das Auto nach Horb am Neckar, ab 1. Januar 2027 auch nach Loßburg.",
  },
};

/** Slugs der Orte mit eigener Orts-Detailseite (Beauftragung Lars, 16.12.2026; Loßburg 01.01.2027). */
export const cityAreaSlugs = Object.keys(cityAreaPages);
