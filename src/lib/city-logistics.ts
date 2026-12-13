import { cityPickupPriceText, site, type City } from "../data/site.ts";
import { cityJourneyText } from "./city-copy.ts";

/** Existing handover instructions take precedence; other hubs get planning help,
 * not another copy of their introduction. All figures use the booking data. */
export function cityPlanningText(city: City) {
  if (city.pickupNote) return city.pickupNote;
  const price = cityPickupPriceText(city);
  const journey = cityJourneyText(city).replace(/Min\.$/, "Minuten");
  const plans: Record<string, string> = {
    "horb-am-neckar": `In Horb ist der Hol- und Bringservice ${price}. Sag uns, wo du den Schlüssel übergeben möchtest und wann du dein Auto wieder brauchst.`,
    nagold: `Für die Fahrt ab Nagold rechnen wir mit ${journey}. Die Abholung kostet mit Classic oder Signature ${price}. Beschreib uns kurz, welche Stellen innen oder außen besondere Pflege brauchen.`,
    "rottenburg-am-neckar": `Ab Rottenburg am Neckar planen wir ${journey} ein. Mit Classic oder Signature kostet die Abholung ${price}. Nenne uns die Übergabeadresse und den gewünschten Rückgabetermin.`,
    freudenstadt: `Die Fahrt von der Ortsmitte nach Horb dauert bei rund ${city.km} km etwa ${city.minutes} Minuten. Mit Classic oder Signature kostet der Hol- und Bringservice ${price}. Den Preis für deine Adresse bestätigen wir vorab.`,
    lossburg: `Den Preis für die Abholung in Loßburg erhältst du ${price}. Nenne uns Straße und Ortsteil. Möchtest du den Schlüssel am Arbeitsplatz übergeben, vereinbaren wir dort einen Treffpunkt.`,
    "oberndorf-am-neckar": `Ab Oberndorf rechnen wir mit ${journey}. Mit Classic oder Signature kostet die Abholung ${price}. Wenn du das Auto zu einer bestimmten Uhrzeit wieder brauchst, gib das bei der Anfrage an.`,
    herrenberg: `Für die Fahrt ab Herrenberg planen wir ${journey} ein. Mit Classic oder Signature kostet die Abholung ${price}. Sag uns, wann du das Auto wieder brauchst.`,
    tuebingen: `Ab Tübingen rechnen wir mit ${journey}. Die Abholung kostet mit Classic oder Signature ${price}. Fotos vom Innenraum oder vom Lack helfen uns, die Arbeitszeit einzuschätzen.`,
    calw: `Ab Calw sind es ${journey}. Mit Classic oder Signature kostet die Abholung ${price}. Wenn du das Auto selbst bringst, vereinbaren wir eine Uhrzeit für die Annahme in Horb.`,
    balingen: `Für die Fahrt ab Balingen rechnen wir mit ${journey}. Die Abholung kostet mit Classic oder Signature ${price}. Nenne uns den geplanten Rückgabetermin und zeig uns die betroffenen Stellen.`,
    rottweil: `Ab Rottweil sind es ${journey}. Die Abholung kostet mit Classic oder Signature ${price}. Schreib uns, ob du eine Reinigung wünschst oder auch Kratzer prüfen lassen möchtest.`,
    boeblingen: `Mit Classic oder Signature kostet die Abholung ab Böblingen ${price}. Die Strecke von rund ${city.km} km liegt an der Grenze der Preisstaffel. Entscheidend ist deine Übergabeadresse.`,
    reutlingen: `Ab Reutlingen planen wir ${journey} ein. Mit Classic oder Signature kostet die Abholung ${price}. Für eine erste Einschätzung helfen uns Fotos vom Lack oder den verschmutzten Polstern.`,
    sindelfingen: `Ab Sindelfingen liegt die Strecke von rund ${city.km} km außerhalb der Preisstaffel für Classic und Signature. Die Abholung gibt es hier ${price}, bei Ceramic ist sie ${cityPickupPriceText(city, "keramik")}.`,
  };
  return plans[city.slug] ?? `Für ${city.name} beträgt der Richtwert ${journey}. Hol- und Bringservice: ${price}. Bitte nenne die vollständige Übergabeadresse und beschreib den Fahrzeugzustand. Leistungsumfang, Preis und Rückgabe stimmen wir vor dem Termin ab.`;
}

/** Clarify existing boundary conditions, without inventing local customer questions. */
export function cityLogisticsFaq(city: City): { question: string; answer: string } | undefined {
  const price = cityPickupPriceText(city);
  const keramik = cityPickupPriceText(city, "keramik");
  switch (city.slug) {
    case "horb-am-neckar":
      return {
        question: "Kann ich mein Fahrzeug in Horb selbst abgeben?",
        answer: `Ja, nach Terminvereinbarung an unserer Werkstatt: ${site.street}, ${site.postalCode} ${site.city}. Alternativ ist der Hol- und Bringservice für Horb ${price}. Gib deine gewünschte Übergabeart bereits bei der Anfrage an.`,
      };
    case "empfingen":
      return {
        question: "Ist die Abholung aus Empfingen kostenlos?",
        answer: `Für Empfingen ist der Hol- und Bringservice bei ca. ${city.km} km ${price}. Der Richtwert bezieht sich auf die Ortsmitte. Für eine Adresse in Wiesenstetten oder Dommelsberg nenne bitte den Ortsteil dazu. Den Abholpreis bestätigen wir anhand der vollständigen Adresse vor dem Termin.`,
      };
    case "boeblingen":
      return {
        question: "Welche Abholkonditionen gelten für Böblingen am Rand des Abholradius?",
        answer: `Böblingen liegt ca. ${city.km} km von unserer Werkstatt in Horb entfernt. Für White-Gloss Classic und White-Gloss Signature kostet der Hol- und Bringservice ${price}. Beim Paket White-Gloss Ceramic ist er ${keramik}. Maßgeblich für die Abstimmung ist deine tatsächliche Übergabeadresse.`,
      };
    case "reutlingen":
      return {
        question: "Ist die Abholung aus Reutlingen bei jedem Paket enthalten?",
        answer: `Die Strecke von Reutlingen nach Horb beträgt als Richtwert ca. ${city.km} km. Bei White-Gloss Classic und White-Gloss Signature kostet der Hol- und Bringservice ${price}. Beim Paket White-Gloss Ceramic ist er ${keramik}. Wähle das gewünschte Paket und gib die genaue Adresse an, damit wir die Konditionen bestätigen können.`,
      };
    case "sindelfingen":
      return {
        question: "Warum steht für Sindelfingen „auf Anfrage“, obwohl White-Gloss Ceramic Abholung enthält?",
        answer: `Der Richtwert für Sindelfingen beträgt ca. ${city.km} km. Für White-Gloss Classic und White-Gloss Signature erfolgt die Abholung ${price}. Beim Paket White-Gloss Ceramic ist der Hol- und Bringservice dagegen ${keramik}. Paket und tatsächliche Übergabeadresse klären wir deshalb vor der Zusage gemeinsam.`,
      };
    default:
      return undefined;
  }
}

