import type { ServicePage } from "./site";

type ServiceCopy = Pick<Partial<ServicePage>, "metaTitle" | "intro" | "steps"> & {
  photoHint?: string;
  questions?: { q: string; a: string }[];
};

/** Editorial text for the public service pages. Prices and package contents come from the catalog. */
export const servicePageCopy: Partial<Record<string, ServiceCopy>> = {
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
        a: "Ja, mehrstufige Politur und Lackkorrektur nach Lackdickenmessung sind im Ceramic-Paket ab 899 € enthalten.",
      },
      {
        q: "Was kostet Keramikversiegelung bei White-Gloss?",
        a: "White-Gloss Ceramic kostet ab 899 € inkl. 19 % MwSt. für die Kompaktklasse. Für SUV/Limousine gilt der Faktor 1,25, für Transporter der Faktor 1,55. Den verbindlichen Preis nennen wir nach Prüfung deines Fahrzeugs vor Arbeitsbeginn.",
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
    metaTitle: "Leasingaufbereitung in Horb | White-Gloss Detailing",
    intro: "Bei der Leasingaufbereitung in Horb gehen wir vor der Rückgabe mit dir um das Auto. Wir besprechen, welche Spuren sich entfernen lassen und wo sich der Aufwand für dich lohnt.",
    steps: [
      { title: "Termin und Vorgaben klären", text: "Wir besprechen den Rückgabetermin und schauen uns die Stellen an, die dir Sorgen machen." },
      { title: "Arbeiten auswählen", text: "Wir trennen Verschmutzungen von Gebrauchsspuren und besprechen, wo Reinigung oder Politur etwas bewirken können." },
      { title: "Ergebnis durchgehen", text: "Bei der Abholung zeigen wir dir am Auto, welche Stellen bearbeitet wurden und welche Spuren weiterhin sichtbar sind." },
    ],
    questions: [
      { q: "Was soll ich zur Besichtigung mitbringen?", a: "Am hilfreichsten sind der Rückgabetermin und der Rückgabekatalog deines Leasinggebers. Zeig uns die Stellen, bei denen du unsicher bist. Dann können wir die Arbeiten nach dem tatsächlichen Bedarf einordnen." },
      { q: "Bewertet White-Gloss die Schäden für den Leasinggeber?", a: "Wir schätzen die Möglichkeiten der Aufbereitung ein. Die Bewertung bei der Rückgabe erfolgt anhand des Vertrags und durch den Leasinggeber oder dessen Gutachter." },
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
};
