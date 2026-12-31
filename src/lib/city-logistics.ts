import { cityPickupFee, cityPickupFromText, pickupAddressNote, site, type City } from "../data/site.ts";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "../data/home-location.ts";
import { cityJourneyText } from "./city-copy.ts";

/** Ortsregel von Lars vom 16.12.2026, seit 24.12.2026 ab dem Paket Signature. */
export function cityAreaPickupSentence(city: City): string {
  return cityPickupFee(city) === 0
    ? `In ${city.name} ist der Hol- und Bringservice ab dem Paket Signature kostenlos.`
    : `Für den Hol- und Bringservice in ${city.name} gilt der Preis nach Entfernung. ${pickupAddressNote}.`;
}

/** Die Angabe ab Ortsmitte dient nur zur Planung. */
export function cityPlanningText(city: City) {
  if (city.pickupNote) return city.pickupNote;
  const price = cityPickupFromText(city);
  const journey = cityJourneyText(city).replace(/Min\.$/, "Minuten");
  switch (city.slug) {
    case "horb-am-neckar":
      return `In Horb ist der Hol- und Bringservice ${price}. Sag uns, wo du den Schlüssel übergeben möchtest und wann du dein Auto wieder brauchst.`;
    case "freudenstadt":
      return `Für die Fahrt von Horb bis zur Ortsmitte von Freudenstadt planen wir etwa ${city.minutes} Minuten ein. Abholung und Rückgabe sind ${price}, auch bei einem Termin zur Leasingaufbereitung.`;
    case "lossburg":
      return `In Loßburg holen wir dein Auto ${price} ab. Nenne uns Straße und Ortsteil. Möchtest du den Schlüssel am Arbeitsplatz übergeben, vereinbaren wir dort einen Treffpunkt.`;
  }
  const guidance: Record<string, string> = {
    nagold: "Beschreib uns kurz, welche Stellen innen oder außen besondere Pflege brauchen.",
    "rottenburg-am-neckar": "Nenne uns deine Übergabeadresse samt Stadtteil und den gewünschten Rückgabetermin.",
    "oberndorf-am-neckar": "Schreib uns, ob du das Auto vor deiner nächsten Schicht wieder brauchst.",
    herrenberg: "Lass uns wissen, wo wir dich morgens gut erreichen und wann du wieder losfahren möchtest.",
    tuebingen: "Fotos vom Innenraum oder vom Lack helfen uns, die Arbeitszeit einzuschätzen.",
    calw: "Wenn du das Auto selbst bringst, vereinbaren wir eine Uhrzeit für die Annahme in Horb oder Loßburg.",
    balingen: "Nenne uns den geplanten Rückgabetermin und zeig uns die betroffenen Stellen.",
    rottweil: "Schreib uns, ob du eine Reinigung wünschst oder auch Kratzer prüfen lassen möchtest.",
    boeblingen: "Liegt dein Stellplatz auf einem Firmengelände, vereinbaren wir einen für beide Seiten erreichbaren Treffpunkt.",
    reutlingen: "Für eine erste Einschätzung helfen uns Fotos vom Lack oder den verschmutzten Polstern.",
    sindelfingen: "Teile uns mit, ob das Auto zu Hause oder am Arbeitsplatz steht und wann wir den Schlüssel übernehmen können.",
  };
  return `Von Horb nach ${city.name} rechnen wir mit ${journey}. Hol- und Bringservice: ${price}. ${guidance[city.slug] ?? "Bitte nenne die vollständige Übergabeadresse und beschreib den Fahrzeugzustand."}`;
}

/** Planungshilfen für die Orte ohne ausführlichen Ortsabschnitt, keine Kundenberichte. */
export function cityLogisticsFaq(city: City): { question: string; answer: string } | undefined {
  const local: Record<string, [string, string]> = {
    "horb-am-neckar": [
      "Kann ich mein Fahrzeug in Horb selbst abgeben?",
      `Ja, nach bestätigtem Termin an unserem Büro im ${site.street}, ${site.postalCode} ${site.city}. Gib bei der Anfrage an, ob du das Auto bringst oder wir es abholen sollen.`,
    ],
    empfingen: [
      "Gilt die kostenlose Abholung in Empfingen auch für die Ortsteile?",
      "Ja, wir kommen auch nach Wiesenstetten und Dommelsberg. Nenne uns bitte den Ortsteil von Empfingen und die genaue Adresse.",
    ],
    voehringen: [
      "Wie vereinbare ich die Übergabe in Vöhringen oder Wittershausen?",
      "Schick uns den Ortsteil, die Straße und die Hausnummer. Wir bestätigen dir, wann wir in Vöhringen sind und wann du den Schlüssel zurückbekommst.",
    ],
    dornstetten: [
      "Was muss ich für die Abholung in Dornstetten angeben?",
      "Steht dein Auto in Aach oder Hallwangen, gib den Stadtteil von Dornstetten gleich mit an. So finden wir den richtigen Treffpunkt.",
    ],
    schopfloch: [
      "Kann ich die Abholung in Oberiflingen oder Unteriflingen vereinbaren?",
      "Ja. Gib bei der Anfrage Schopfloch und deinen Ortsteil an. Wir stimmen die Zeiten für beide Fahrten mit dir ab.",
    ],
    nagold: [
      "Kann ich mein Auto morgens in Nagold am Arbeitsplatz übergeben?",
      "Ja, nach Absprache. Sag uns, wann deine Arbeit beginnt und wo du in Nagold parkst. Wir bestätigen den Treffpunkt und besprechen die Rückgabe mit dir.",
    ],
    lossburg: [
      "Wo ist die Fahrzeugannahme in Loßburg?",
      `Ab ${lossburgLocation.opening} ist die Werkstatt in der ${lossburgAddressLabel}. ${lossburgHandoverNote} Das Büro in Horb bleibt ebenfalls Annahmestelle.`,
    ],
    herrenberg: [
      "Wann bekomme ich mein Auto in Herrenberg zurück?",
      "Das hängt vom Zustand und vom gewählten Paket ab. Nenne uns die Zeit, zu der du in Herrenberg losfahren musst. Wir prüfen, ob der Termin mit beiden Fahrten passt.",
    ],
    tuebingen: [
      "Welche Fotos braucht ihr vor der Abholung in Tübingen?",
      "Für eine erste Einschätzung helfen eine Übersicht und ein Detailfoto der betroffenen Stelle bei Tageslicht. So können wir die Arbeiten schon vor der Fahrt nach Tübingen eingrenzen.",
    ],
    calw: [
      "Kann ich das Auto aus Calw auch selbst bringen?",
      "Ja, vereinbare dafür einen Termin in Horb oder ab Januar 2027 in Loßburg. Bei eigener Anlieferung und Abholung entfallen die Fahrtkosten für Calw.",
    ],
    balingen: [
      "Wie plane ich eine Abholung in Balingen vor der Leasingrückgabe?",
      "Schick uns den Rückgabetermin und Bilder der Gebrauchsspuren. Wir prüfen mit dir, was sich lohnt und planen die Rückfahrt nach Balingen mit ein.",
    ],
    rottweil: [
      "Brauche ich bei Kratzern vor der Abholung in Rottweil schon ein bestimmtes Paket?",
      "Nein. Zeig uns zunächst die Spuren im Lack. Wir besprechen das passende Paket mit dir und klären vor der Fahrt nach Rottweil, welche Arbeiten du möchtest.",
    ],
    boeblingen: [
      "Wie erfahre ich die Kosten für die Abholung in Böblingen?",
      "Nenne uns den genauen Stellplatz in Böblingen. Die angegebene Strecke bis zur Ortsmitte ist nur eine Orientierung für die Fahrzeit.",
    ],
    reutlingen: [
      "Was gilt für die Fahrt nach Reutlingen bei Classic, Signature und Ceramic?",
      "Bei allen Paketen mit Hol- und Bringservice zählt dieselbe Übergabeadresse in Reutlingen. Sag uns bei einer Innenraumreinigung auch, welche Sitze oder Teppiche wir uns ansehen sollen.",
    ],
    sindelfingen: [
      "Ist die Abholung in Sindelfingen bei Ceramic im Preis enthalten?",
      "Die Anfahrt nach Sindelfingen berechnen wir auch bei Ceramic separat. Die Politur vor der Versiegelung ist bereits im Paket enthalten.",
    ],
  };
  const entry = local[city.slug] ?? [
    `Wie plane ich die Abholung in ${city.name}?`,
    `Nenne uns die vollständige Übergabeadresse in ${city.name}, dein Wunschpaket und wann du das Fahrzeug zurückbrauchst. Wir bestätigen Abholung und Rückgabe vor dem Termin.`,
  ];
  // Den Abholpreis nennt die Frage "Was kostet der Hol- und Bringservice" auf derselben Seite.
  return { question: entry[0], answer: entry[1] };
}
