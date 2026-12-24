import { mitPanelFragen, neuePanelFragen, panelInhalte } from "./panel-inhalte.ts";
import { klassenPreis, priced, prices } from "./prices.ts";
import { lossburgAddressLabel, lossburgLocation } from "./home-location.ts";
import { leasingFromPrice, site, type ServicePage } from "./site.ts";

export type ServiceQuestion = {
  q: string;
  a: string;
  link?: { to: "/b2b"; label: string };
};

type ServiceCopy = Pick<Partial<ServicePage>, "intro" | "steps"> & {
  photoHint?: string;
  questions?: ServiceQuestion[];
};

const mitFragen = (seiten: Record<string, ServiceCopy>) =>
  Object.fromEntries(
    Object.entries(seiten).map(([slug, seite]) => [
      slug,
      {
        ...seite,
        ...(seite.questions && { questions: [...mitPanelFragen(seite.questions), ...neuePanelFragen(`/leistungen/${slug}`)] }),
        // Im Panel geänderte Einleitung geht vor.
        ...(seite.intro && panelInhalte().leistungen[slug] && { intro: panelInhalte().leistungen[slug].intro }),
      },
    ]),
  );

/** Editorial text for the public service pages. Prices and package contents come from the catalog. */
export const servicePageCopy: Partial<Record<string, ServiceCopy>> = priced(() => mitFragen({
  fahrzeugaufbereitung: {
    photoHint: "Zeig uns den Wagen von außen und die Stellen, die dir im Innenraum auffallen. Sag dazu, ob du ihn im Alltag weiterfährst, verkaufst oder zurückgibst.",
    questions: [
      { q: "Mein Auto ist täglich im Einsatz. Welches Paket passt?", a: "Schau zuerst auf die Stellen, die dich jeden Tag stören. Für Innen- und Außenreinigung kommt Classic infrage. Sollen auch feine Waschspuren im Lack behandelt werden, sehen wir uns den Lack gemeinsam an." },
      { q: "Muss ich alle Zusatzleistungen selbst auswählen?", a: "Nein. Beschreib uns den Zustand, etwa Hundehaare im Kofferraum oder Flecken auf dem Beifahrersitz. Wir besprechen den sinnvollen Umfang mit dir, bevor du den Auftrag bestätigst." },
    ],
  },
  innenraumreinigung: {
    photoHint: "Schick uns ein Bild des ganzen Sitzes oder Fußraums und eines vom Fleck. Weißt du noch, was dort ausgelaufen ist? Schreib es kurz dazu.",
    questions: [
      { q: "Was muss ich vor der Innenreinigung ausräumen?", a: "Nimm persönliche Sachen aus Türfächern, Mittelkonsole und Kofferraum. Zeig uns bei der Übergabe, wenn etwas im Auto bleiben soll oder du eine Stelle bereits selbst behandelt hast." },
      { q: "Muss ich wissen, wodurch der Fleck entstanden ist?", a: "Nein. Wenn du es weißt, sag uns Bescheid. Ein ausgelaufener Kaffee am Sitz und Feuchtigkeit unter der Fußmatte brauchen unterschiedliche Aufmerksamkeit." },
    ],
  },
  lackkorrektur: {
    photoHint: "Fotografiere den Kratzer im Licht und das gesamte Bauteil. Wir sehen dann, wo die Spur sitzt, und prüfen die mögliche Korrektur später am Lack.",
    questions: [
      { q: "Kann ich euch vorab ein Foto vom Kratzer schicken?", a: "Fotografiere erst das ganze Bauteil und dann die Spur aus der Nähe. Eine Spiegelung im Lack kann auf dem Foto wie ein Kratzer aussehen. Ob und wie weit wir polieren können, prüfen wir am Auto." },
      { q: "Was ist wichtig, wenn ein Teil nachlackiert wurde?", a: "Sag uns bei der Übergabe, welches Teil betroffen ist. Vor der Politur vergleichen wir Messwerte und Lackbild und stimmen das Vorgehen auf die jeweilige Fläche ab." },
    ],
  },
  keramikversiegelung: {
    photoHint: "Wie sieht der Lack vor der Versiegelung aus? Aufnahmen der Motorhaube und der Türen im Tageslicht helfen beim ersten Gespräch über die Vorbereitung.",
    questions: [
      {
        q: "Ist die Politur vor der Keramikversiegelung inklusive?",
        a: `Ja, mehrstufige Politur und Lackkorrektur nach Lackdickenmessung sind im Ceramic-Paket ab ${prices.keramik} € enthalten, bei Ceramic High End ebenso.`,
      },
      {
        q: "Was kostet Keramikversiegelung bei White-Gloss?",
        a: `White-Gloss Ceramic kostet ab ${prices.keramik} € inkl. 19 % MwSt. für die Klasse Kompakt. In der Klasse SUV-Limousine kostet es ab ${klassenPreis("keramik", "suv").toLocaleString("de-DE")} €, in der Klasse Van-Transporter ab ${klassenPreis("keramik", "transporter").toLocaleString("de-DE")} €. Ceramic High End mit 3 bis 4 Jahren Standzeit beginnt bei ${prices.highend.toLocaleString("de-DE")} €. Bei Van-Transportern in starkem Zustand sehen wir uns das Auto zuerst persönlich an. Den verbindlichen Preis nennen wir nach Prüfung deines Fahrzeugs vor Arbeitsbeginn.`,
      },
      {
        q: "Holt ihr mein Auto für die Keramikversiegelung auch in Freudenstadt ab?",
        a: `Ja, der Hol- und Bringservice ist in Freudenstadt kostenlos, bei Ceramic und Ceramic High End ist er dabei. Die Rückfahrt planen wir erst nach der Versiegelung und der letzten Kontrolle ein. Ab ${lossburgLocation.opening} kannst du dein Auto nach Termin auch an der Werkstatt in Loßburg abgeben.`,
      },
      {
        q: "Warum messt ihr vor der Keramikversiegelung die Lackdicke?",
        a: "Beim Polieren tragen wir eine sehr dünne Schicht Klarlack ab. Die Messung zeigt uns, wie viel Politur dein Lack verträgt. Danach stimmen wir die Schritte darauf ab.",
      },
      {
        q: "Verschwinden Kratzer durch die Keramik?",
        a: "Bei der Politur können wir feine Waschspuren reduzieren. Die Versiegelung füllt tiefe Kratzer nicht auf.",
      },
      {
        q: "Wann kann ich mein Auto wieder waschen?",
        a: "Die erste Wäsche hängt von der Aushärtezeit der Beschichtung ab. Bei der Übergabe sagen wir dir, wann du dein Auto wieder waschen kannst.",
      },
    ],
  },
  lederpflege: {
    photoHint: "Zeig uns die Sitzfläche und die äußere Wange. Eine Nahaufnahme bei Tageslicht hilft uns, Glanz, Verfärbungen und mögliche Abriebstellen zu unterscheiden.",
    intro: "Glänzt die Sitzwange vom Einsteigen? Wir prüfen, ob Schmutz oder Abrieb dahintersteckt, und stimmen die Pflege auf dein Leder ab.",
    steps: [
      { title: "Leder ansehen", text: "Wir prüfen Nähte, Sitzwangen und die Oberfläche. So lässt sich Verschmutzung von einem echten Abrieb unterscheiden." },
      { title: "Sitze reinigen", text: "Die Reinigung richtet sich nach dem Material. Häufig genutzte Kontaktflächen nehmen wir besonders genau in den Blick." },
      { title: "Pflege abstimmen", text: "Zum Schluss pflegen wir die gereinigte Oberfläche und zeigen dir, welche Stellen du im Alltag im Blick behalten kannst." },
    ],
    questions: [
      { q: "Was ist mit der glänzenden Stelle am Fahrersitz?", a: "An der äußeren Wange reibt die Kleidung bei jedem Einsteigen. Wir prüfen, ob der Glanz durch Schmutz entsteht oder die Lederoberfläche schon abgenutzt ist. Danach lässt sich sagen, was eine Reinigung bringt." },
      { q: "Hilft Lederpflege auch bei fehlender Farbe?", a: "Pflege ersetzt die abgeriebene Farbschicht nicht. Zeig uns die Stelle am Sitz. Falls eine Reparatur sinnvoll erscheint, besprechen wir diesen Arbeitsschritt getrennt mit dir." },
    ],
  },
  leasingrueckgabe: {
    photoHint: "Fotos von Felgen, Türgriffen und Ladekante sind für die Rückgabe oft hilfreich. Schick uns die Stellen, bei denen du dir unsicher bist, und deinen Rückgabetermin.",
    steps: [
      {
        title: "Fotos schicken oder Termin vereinbaren",
        text: "Schick uns Fotos per WhatsApp oder vereinbare einen Termin vor Ort. Sag uns, wann du dein Leasingauto zurückgeben musst und ob du den Hol- und Bringservice nutzen möchtest.",
      },
      {
        title: "Gemeinsam entscheiden",
        text: "Wir schauen uns die Spuren am Auto an und sagen dir ehrlich, wo eine Reinigung, Politur oder Reparatur sinnvoll ist. Du entscheidest, welche Arbeiten wir ausführen.",
      },
      {
        title: "Aufbereitung und Reparaturen aus einer Hand",
        text: "Wir bereiten dein Fahrzeug wie vereinbart auf. Wenn sich eine Delle herausdrücken lässt oder ein Teil lackiert werden soll, koordinieren wir die Arbeit mit unseren Meisterpartnern.",
      },
      {
        title: "Übergabe vor dem Rückgabetermin",
        text: "Bei der Übergabe zeigen wir dir am Auto, was wir verbessern konnten und welche Spuren geblieben sind.",
      },
    ],
    questions: [
      {
        q: "Was kostet die Leasingaufbereitung?",
        a: `Für die Leasingrückgabe empfehlen wir White-Gloss Signature ab ${leasingFromPrice} € für die Klasse Kompakt ${site.vatNote} Dazu gehören Tiefenreinigung, Politur und Wachs. Der Endpreis hängt vom Fahrzeug und seinem Zustand ab. Wir besprechen ihn mit dir, bevor wir anfangen.`,
      },
      {
        q: "Wann sollte ich vor der Leasingrückgabe kommen?",
        a: "Am besten 2–4 Wochen vor der Rückgabe. So bleibt Zeit für die Prüfung und mögliche Reparaturen. Wenn du weniger Zeit hast, kannst du auch kurzfristig anfragen.",
      },
      {
        q: "Was ist eine normale Gebrauchsspur und was ein Schaden?",
        a: "Das regeln dein Leasingvertrag und der Rückgabekatalog deines Leasinggebers. Dort steht, welche Spuren zur Nutzung gehören und was als Schaden berechnet wird. Bring den Katalog mit, dann vergleichen wir ihn gemeinsam mit deinem Auto.",
      },
      {
        q: "Wofür kann bei der Leasingrückgabe eine Nachzahlung anfallen?",
        a: "Zum Beispiel für Schäden an Lack, Felgen oder Innenraum, für fehlende Schlüssel und Unterlagen oder für mehr gefahrene Kilometer als vereinbart. Wir können nur am Zustand des Autos etwas ändern. Alles andere klärst du mit deinem Leasinggeber.",
      },
      {
        q: "Kann ich Nachzahlungen komplett vermeiden?",
        a: "Dafür gibt es keine Garantie. Normale Gebrauchsspuren sind etwas anderes als Schäden. Dein Leasinggeber oder sein Gutachter bewertet das Auto nach den Vertragsbedingungen. Unser Ziel ist, unnötige Kosten für dich zu vermeiden.",
      },
      {
        q: "Wo kann ich mein Leasingauto abgeben?",
        a: `Du kannst dein Auto bei uns in Horb abgeben (${site.street}, ${site.postalCode} ${site.city}). Ab dem ${lossburgLocation.opening} geht das auch an der Werkstatt in Loßburg (${lossburgAddressLabel}). Dort treffen wir uns nach bestätigtem Termin in der ${lossburgLocation.handover}. In Horb, Loßburg und Freudenstadt holen wir dein Auto mit dem Paket Signature auf Wunsch kostenlos ab und bringen es zurück.`,
      },
      {
        q: "Was ist der Unterschied zu Leasingrückläufern für Händler?",
        a: "Beim Privatleasing geht es darum, welche Arbeiten sich für dich vor der Rückgabe lohnen. Für Händler und Fuhrparks planen wir die Aufbereitung nach Anzahl, Zustand und Übergabeterminen der Fahrzeuge.",
        link: { to: "/b2b", label: "Leasingrückläufer für Händler und Fuhrparks" },
      },
    ],
  },
  lederreparatur: {
    photoHint: "Zeig uns den Übergang von der beschädigten zur intakten Fläche. Bei einer offenen Stelle hilft ein zweites Foto, auf dem die nächste Naht zu sehen ist.",
    questions: [
      { q: "Welche Fotos helfen bei einem Schaden im Leder?", a: "Schick ein Bild vom ganzen Sitz und eine Nahaufnahme ohne Filter. So sehen wir, ob sich die Stelle an der Sitzwange, auf der Fläche oder direkt an einer Naht befindet." },
      { q: "Kann man den Farbton auf einem Foto festlegen?", a: "Ein Handyfoto hängt stark vom Licht ab. Für die endgültige Einschätzung schauen wir uns die Farbe und den Zustand des umliegenden Leders direkt im Auto an." },
    ],
  },
  geruchsneutralisation: {
    photoHint: "Geruch lässt sich nicht fotografieren. Beschreib uns, wann er auffällt. Ist etwas ausgelaufen, kannst du zusätzlich ein Bild vom betroffenen Sitz oder Teppich schicken.",
    steps: [
      { title: "Ursache eingrenzen", text: "Wir schauen zuerst an die Stelle, an der der Geruch am deutlichsten auffällt. Deine Beobachtungen aus dem Alltag helfen dabei." },
      { title: "Material reinigen", text: "Je nach Befund reinigen wir die betroffenen Sitze, Teppiche oder Verkleidungen." },
      { title: "Ergebnis beurteilen", text: "Erst nach der Reinigung entscheiden wir gemeinsam, ob eine ergänzende Geruchsbehandlung nötig ist." },
    ],
    questions: [
      { q: "Was sollte ich zum Geruch dazusagen?", a: "Sag uns, wann er auffällt. Riecht es direkt beim Öffnen, nur bei eingeschalteter Lüftung oder nach Regen? Ist etwas ausgelaufen, zeig uns den Sitz, die Fußmatte oder die Stelle im Kofferraum." },
      { q: "Kann ich einfach eine Ozonbehandlung machen lassen?", a: "Zuerst suchen wir die Ursache und reinigen die betroffenen Materialien. Bleibt ein Geruch zurück, klären wir mit dir, ob eine ergänzende Behandlung sinnvoll ist." },
    ],
  },
  scheinwerferaufbereitung: {
    photoHint: "Schick uns ein Bild der Fahrzeugfront und eine Nahaufnahme. Schreib dazu, auf welcher Seite dir die Veränderung aufgefallen ist.",
    intro: "Ist die Abdeckscheibe matt oder beschädigt? Für Fahrzeuge im Straßenverkehr koordinieren wir die Prüfung und bei Bedarf den Austausch über unseren Meisterpartner.",
  },
}));
