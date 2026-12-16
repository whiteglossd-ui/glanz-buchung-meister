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
      "Rottenburg am Neckar liegt im Landkreis Tübingen, ein Stück neckarabwärts von Horb. Du musst dein Auto nicht selbst zu uns fahren: Wir holen es ab, bereiten es auf und bringen es zum vereinbarten Zeitpunkt zurück.",
    places:
      "Zu Rottenburg gehören 17 Stadtteile, darunter Ergenzingen, Hailfingen, Wurmlingen und Kiebingen. Nenne uns den Stadtteil mit der Adresse, dann bestätigen wir dir den Preis für genau diese Übergabe.",
    handover:
      "Wir treffen dich dort, wo es dir passt, zum Beispiel zu Hause oder am Arbeitsplatz. Sag uns, bis wann du das Auto wieder brauchst, und wir planen die Rückgabe danach.",
    ceramic:
      "Wer in Rottenburg sein Auto dauerhaft schützen will, bekommt mit White-Gloss Ceramic den vollen Ablauf: erst Lackdicke messen, dann mehrstufig polieren, erst danach versiegeln. Der Hol- und Bringservice ist bei diesem Paket enthalten.",
    leasing:
      "Läuft dein Leasingvertrag in Rottenburg aus, schauen wir das Auto vorher an und sagen dir ehrlich, welche Arbeiten sich lohnen. So kommst du ohne unnötige Arbeiten zur Rückgabe.",
    where:
      "Für Kunden aus Rottenburg ist der Hol- und Bringservice die bequemste Lösung. Willst du selbst fahren, gibst du das Auto nach Terminabsprache in Horb am Neckar ab. Die Annahme in Loßburg gibt es ab 1. Januar 2027 zusätzlich.",
  },
  freudenstadt: {
    county: "Landkreis Freudenstadt",
    intro:
      "Freudenstadt ist Große Kreisstadt und Sitz des Landratsamts im Landkreis Freudenstadt, zu dem auch Horb am Neckar und Loßburg gehören. Beide Annahmestellen liegen also im selben Landkreis wie du.",
    places:
      "Neben der Kernstadt holen wir auch in den Stadtteilen ab, zum Beispiel in Wittlensweiler, Musbach, Grüntal oder auf dem Kniebis. Gib bei der Anfrage Stadtteil, Straße und Hausnummer an.",
    handover:
      "Aus Freudenstadt ist die Übergabe in Loßburg ab 1. Januar 2027 eine zusätzliche Möglichkeit. Wenn du lieber keine Fahrt hast, holen wir das Auto bei dir ab, am Arbeitsplatz genauso wie zu Hause.",
    ceramic:
      "Für Fahrzeuge aus Freudenstadt ist White-Gloss Ceramic ein Paket ohne Anfahrtskosten: Der Hol- und Bringservice ist bei Ceramic inklusive. Dazu gehören Lackdickenmessung, mehrstufige Politur und danach die Keramikversiegelung.",
    leasing:
      "Wer in Freudenstadt ein Leasingauto zurückgeben muss, kann uns das Fahrzeug einige Wochen vorher zeigen. Wir prüfen es und sagen, was sinnvoll ist, damit möglichst wenig nachzuzahlen ist.",
    where:
      "Aus Freudenstadt kannst du dein Auto in Loßburg abgeben, sobald die Werkstatt am 1. Januar 2027 eröffnet. Bis dahin und danach geht auch die Annahme in Horb am Neckar, alternativ holen wir es bei dir ab.",
  },
  "sulz-am-neckar": {
    county: "Landkreis Rottweil",
    intro:
      "Sulz am Neckar liegt im Landkreis Rottweil, unweit von Horb. Für die Abholung gilt hier ein fester Preis, den du nicht nach Entfernung rechnen musst.",
    places:
      "Wir holen in der Kernstadt und in den Teilorten ab, etwa in Fischingen, Glatt oder Holzhausen. Gib bei der Anfrage den Teilort mit Straße und Hausnummer an.",
    handover:
      "Aus Sulz übergibst du uns den Schlüssel dort, wo es dir am besten passt. Die Rückgabe stimmen wir mit dir ab, auch abends oder am Wochenende nach Absprache.",
    ceramic:
      "Mit White-Gloss Ceramic ist die Abholung in Sulz nicht extra zu bezahlen, sie ist im Paket enthalten. Wir messen die Lackdicke, polieren mehrstufig und versiegeln danach den Lack.",
    leasing:
      "Aus Sulz am Neckar holen wir dein Leasingauto zur Vorbereitung ab. Wir prüfen es vorab und richten alles Sinnvolle, damit möglichst wenig nachzuzahlen ist. Eine Garantie auf null Nachzahlung geben wir nicht.",
    where:
      "Von Sulz ist die Annahme in Horb am Neckar die kurze Strecke. Wer es bequem will, nutzt den Hol- und Bringservice zum Festpreis. Loßburg ist ab 1. Januar 2027 eine zweite Annahmestelle.",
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
      "Für Oberndorf ist White-Gloss Ceramic ein Paket ohne Anfahrtskosten, weil der Hol- und Bringservice darin enthalten ist. Zuerst messen wir die Lackdicke, danach folgen Politur und Keramikversiegelung.",
    leasing:
      "Hast du in Oberndorf ein Leasingauto zurückzugeben, prüfen wir es vorab und besprechen, was sich lohnt. Die Basis ist White-Gloss Signature ab 349 €, einen Nachzahlungsbetrag von null können wir nicht zusagen.",
    where:
      "Aus Oberndorf bringst du dein Auto am einfachsten nach Horb am Neckar, oder du lässt es abholen. Wer lieber in Loßburg abgibt, kann das ab 1. Januar 2027 tun.",
  },
  alpirsbach: {
    county: "Landkreis Freudenstadt",
    intro:
      "Alpirsbach liegt im Landkreis Freudenstadt und grenzt an Loßburg, wo ab 1. Januar 2027 unsere Werkstatt öffnet. Wir holen dein Auto in Alpirsbach ab und bringen es nach der Aufbereitung zurück.",
    places:
      "Zu Alpirsbach gehören die Stadtteile Ehlenbogen, Peterzell, Reinerzau, Reutin, Römlinsdorf und Rötenbach. Die Wege dorthin unterscheiden sich, deshalb brauchen wir für den Preis deine genaue Adresse.",
    handover:
      "Die Abholung planen wir nach deiner Adresse und deiner Zeit. Den Preis nennen wir dir vor der Zusage, eine Zahl ohne deine Adresse geben wir bewusst nicht an.",
    ceramic:
      "Wer in Alpirsbach auf dauerhaften Schutz setzt, wählt White-Gloss Ceramic. Der Hol- und Bringservice ist bis 60 km inklusive, ob deine Adresse darunter liegt, klären wir vor der Zusage mit dir.",
    leasing:
      "Aus Alpirsbach kannst du uns dein Leasingfahrzeug einige Wochen vor der Rückgabe zeigen. Wir prüfen es und sagen dir, welche Arbeiten sinnvoll sind, ohne dir Nachzahlungen auszuschließen.",
    where:
      "Von Alpirsbach liegt Loßburg nebenan, die Werkstatt dort öffnet am 1. Januar 2027. Bis dahin gilt die Annahme in Horb am Neckar. Lieber ohne Fahrt: Wir holen das Auto bei dir ab.",
  },
  dornhan: {
    county: "Landkreis Rottweil",
    intro:
      "Dornhan liegt im Landkreis Rottweil und grenzt an Alpirsbach und Oberndorf. Dein Auto holen wir dort ab, pflegen es in unserer Werkstatt und bringen es dir zurück.",
    places:
      "Für Leinstetten, Bettenhausen und Marschalkenzimmern gib bitte den Stadtteil mit an. Preis und Uhrzeit stimmen wir mit dir anhand der Adresse ab.",
    handover:
      "Den Schlüssel übergibst du uns zum Wunschtermin. Brauchst du das Auto zu einer festen Zeit zurück, planen wir die Rückgabe von Anfang an darauf ein.",
    ceramic:
      "Für Dornhan lohnt sich White-Gloss Ceramic, weil die Abholung dort im Paket enthalten ist. Du bekommst Lackdickenmessung, mehrstufige Politur und eine Keramikversiegelung, die erst nach der Politur aufgetragen wird.",
    leasing:
      "Aus Dornhan holen wir dein Leasingauto vor der Rückgabe ab. Wir schauen uns den Zustand an und richten, was sich lohnt. Ob Kosten anfallen, entscheidet am Ende dein Leasinggeber.",
    where:
      "Aus Dornhan ist die Annahme in Horb am Neckar die erste Wahl. Loßburg kommt ab 1. Januar 2027 als zweite Annahmestelle dazu, auch dort wäre eine Übergabe nach Termin möglich.",
  },
  baiersbronn: {
    county: "Landkreis Freudenstadt",
    intro:
      "Baiersbronn liegt im Landkreis Freudenstadt und zieht sich über mehr als 20 Kilometer durch das Murgtal. Weil die Ortsteile so weit auseinanderliegen, entscheidet bei der Abholung deine Adresse.",
    places:
      "Wir holen in Baiersbronn-Dorf, Mitteltal, Obertal, Tonbach, Klosterreichenbach, Huzenbach, Schönmünzach und in den anderen Ortsteilen ab. Nenne uns den Ortsteil mit Straße und Hausnummer.",
    handover:
      "Sag uns, wo und wann wir dich antreffen, zum Beispiel am Arbeitsplatz oder zu Hause. Den Preis bestätigen wir dir vor der Zusage, eine pauschale Zahl für das ganze Murgtal wäre nicht ehrlich.",
    ceramic:
      "Wer in Baiersbronn sein Auto schützen will, kann White-Gloss Ceramic anfragen. Der Hol- und Bringservice ist bis 60 km inklusive, die Prüfung deiner Adresse machen wir vor der Zusage.",
    leasing:
      "Hast du in Baiersbronn ein Leasingauto, prüfen wir es einige Wochen vor der Rückgabe. Wir sagen dir ehrlich, welche Arbeiten sich lohnen und welche nicht.",
    where:
      "Aus Baiersbronn ist der Hol- und Bringservice meist einfacher als eine eigene Fahrt. Selbst bringen kannst du das Auto nach Horb am Neckar, ab 1. Januar 2027 auch nach Loßburg.",
  },
};

/** Slugs der Orte mit eigener Orts-Detailseite (Beauftragung Lars, 16.12.2026). */
export const cityAreaSlugs = Object.keys(cityAreaPages);
