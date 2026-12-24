/**
 * Hilfe auf der Webseite: findet zu einer Kundenfrage die passende veröffentlichte Frage und zeigt deren Antwort Wort für Wort.
 * Es entsteht nie neuer Text. Was nicht in der Liste steht, beantwortet die Hilfe mit „Das weiß ich nicht“ und dem Kontakt.
 */
export type HilfeEintrag = { q: string; a: string };
export type HilfeErgebnis = {
  /** `antwort`: eine passende Frage. `auswahl`: mehrere ähnliche, der Kunde tippt eine an. `unbekannt`: keine. */
  art: "antwort" | "auswahl" | "unbekannt";
  eintraege: HilfeEintrag[];
};
export const HILFE_FRAGE_MAX = 300;

const FUELLWORT = new Set(
  "aber alle alles als also am an auch auf aus bei beim bekomme bekommt bekommen bin bis bitte da damit dann das dass dein deine deinen dem den denn der des die dies diese diesen doch du durch ein eine einem einen einer eines er es etwas euch euer eure eurem euren fuer ganz geht gehen gibt gerne gern gerade hab habe haben hallo hat hier hin ich ihr ihre ihm ihn im in ist ja jetzt kann kannst koennen koennt koennte lassen man mal mein meine meinem meinen meiner mich mir mit moechte muss muessen nach nicht noch nur ob oder ohne schon sehr sein seine sich sie sind so soll sollte ueber um und uns unser unsere vom von vor war was wenn wer werden wie wieder will wir wird wo wuerde zu zum zur white gloss detailing auto autos wagen fahrzeug fahrzeuge pkw macht machen mach bietet haart raus rein viel viele wieviel leisten tuer sagen sag frage".split(" "),
);
/** Andere Wörter für dieselbe Sache. Jedes Wort links zählt wie das Wort rechts. */
const GLEICH: [RegExp, string][] = [
  [/^(preis|preise|preisen|kosten|teuer|bezahlbar|guenstig)$/, "kostet"],
  [/^(oeffnungszeit|oeffnungszeiten|offen|auf|aufhaben|geoeffnet|samstag|samstags|sonntag|wochenende)$/, "geoeffnet"],
  [/^(abholen|abholung|holt|holen|hole|abgeholt|hol|bringservice|abholservice|bringdienst)$/, "abholung"],
  [/^(hund|hunde|katze|katzen|tierhaare|tierhaar|katzenhaare|hundehaar|haare)$/, "hundehaare"],
  [/^(riecht|stinkt|geruch|gestank|rauch|muffig|raucherauto|geruechen)$/, "gerueche"],
  [/^(keramik|ceramic|coating|keramikbeschichtung|keramikschutz)$/, "keramikversiegelung"],
  [/^(bezahlen|zahlen|zahlung|bar|karte|ec|paypal|rechnung|ueberweisung|anzahlung)$/, "bezahle"],
  [/^(delle|dellen|beule|beulen|hagel|hagelschaden|parkdelle)$/, "dellenziehen"],
  [/^(folie|folieren|folierung|autofolierung)$/, "autofolierung"],
  [/^(lackieren|lackierung|nachlackieren)$/, "lackierarbeiten"],
  [/^(scheinwerfer|scheinwerferaufbereitung|lampen)$/, "scheinwerfern"],
  [/^(leasing|leasingwagen|leasingrueckgabe|leasingauto|leasingrueckgabe)$/, "leasingauto"],
  [/^(verkaufen|verkauf|autoverkauf)$/, "autoverkauf"],
  [/^(fleck|flecken|kaffee|kaffeeflecken|polsterflecken|sitzflecken)$/, "getraenkeflecken"],
  [/^(kratzer|kratzern|hologramme|swirls|polieren|politur)$/, "kratzer"],
  [/^(dauer|dauern|stunden|tage)$/, "dauert"],
  [/^(haltbarkeit|haltbar|halten|standzeit)$/, "haelt"],
  [/^(aufbereitung|autoaufbereitung|fahrzeugaufbereitung|aufbereiten|autopflege)$/, "aufbereitung"],
  [/^(termin|termine|buchen|buchung|reservieren)$/, "termin"],
  [/^(versicherung|versichert|haftung)$/, "versichert"],
  [/^(firma|firmen|flotte|fuhrpark|firmenwagen|gewerblich|firmenfahrzeuge)$/, "firmenfahrzeuge"],
  [/^(protokoll|abgabeprotokoll|uebergabeprotokoll|annahmeprotokoll)$/, "abgabeprotokoll"],
  [/^(bewertung|bewertungen|sterne|google)$/, "bewertet"],
  [/^(waschanlage|waschstrasse|waschstrassen)$/, "waschanlage"],
  [/^(felge|felgen)$/, "felgen"],
];
const stamm = (wort: string) => (wort.length > 5 ? wort.replace(/(en|er|em|es|e|n|s|t)$/, "") : wort);
/** Bedeutungstragende Wörter eines Textes, jedes einmal. */
export function stichworte(text: string): string[] {
  const roh = text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").split(/[^a-z0-9]+/);
  return [...new Set(roh.filter((w) => w.length > 1 && !FUELLWORT.has(w)).map((w) => stamm(GLEICH.find(([muster]) => muster.test(w))?.[1] ?? w)))];
}
/** Übereinstimmung zweier Stichworte: gleich, oder eins steckt vorn oder hinten im anderen („politur“ in „lackpolitur“). */
const passt = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 5 && (a.startsWith(b) || b.startsWith(a) || a.endsWith(b) || b.endsWith(a)));

export function sucheAntwort(frage: string, liste: readonly HilfeEintrag[]): HilfeErgebnis {
  const keine: HilfeErgebnis = { art: "unbekannt", eintraege: [] };
  const gleich = (text: string) => text.toLowerCase().replace(/[^a-zäöüß0-9]+/g, " ").trim();
  const wortgleich = liste.find((x) => gleich(x.q) === gleich(frage));
  if (wortgleich) return { art: "antwort", eintraege: [wortgleich] };
  const gefragt = stichworte(frage.slice(0, HILFE_FRAGE_MAX));
  if (gefragt.length === 0 || liste.length === 0) return keine;
  const kartei = liste.map((x) => ({ x, titel: stichworte(x.q), text: stichworte(x.a) }));
  // Seltene Wörter zählen mehr. Ein Wort, das in keiner Frage und keiner Antwort vorkommt, zählt voll dagegen.
  const gewicht = new Map(gefragt.map((w) => {
    const n = kartei.filter((k) => k.titel.some((t) => passt(t, w))).length;
    return [w, Math.log(1 + liste.length / (n || 1))];
  }));
  const summe = gefragt.reduce((s, w) => s + gewicht.get(w)!, 0);
  const rang = kartei.map((k) => {
    const imTitel = gefragt.filter((w) => k.titel.some((t) => passt(t, w)));
    const punkte = gefragt.reduce((s, w) => s + gewicht.get(w)! * (imTitel.includes(w) ? 1 : k.text.some((t) => passt(t, w)) ? 0.4 : 0), 0);
    // Bei gleichem Treffer gewinnt die kürzere Frage: Sie handelt genau davon.
    return { x: k.x, imTitel: imTitel.length, wert: punkte / summe, eng: imTitel.length / Math.max(1, k.titel.length) };
  }).filter((r) => r.imTitel > 0 && r.wert >= 0.45).sort((a, b) => b.wert + b.eng * 0.2 - (a.wert + a.eng * 0.2));
  if (rang.length === 0) return keine;
  const abstand = rang.length > 1 ? rang[0].wert + rang[0].eng * 0.2 - (rang[1].wert + rang[1].eng * 0.2) : 1;
  if (rang[0].wert >= 0.75 && abstand >= 0.12) return { art: "antwort", eintraege: [rang[0].x] };
  return { art: "auswahl", eintraege: rang.slice(0, 3).map((r) => r.x) };
}
