import { SbSection, SbSteps } from "@/components/sb-section";

const chapters = [
  { id: "customer-01", title: "Die Reinigung.", copy: "Schaumpflege und Fahrzeugwäsche als erster Einblick in die Aufbereitung." },
  { id: "customer-14", title: "Die Details.", copy: "Mittelkonsole, Bedienelemente und Materialien nach der Innenraumaufbereitung." },
  { id: "customer-09", title: "Das Finish.", copy: "Lackreflexionen, Karosserielinien und Felgen am aufbereiteten Fahrzeug." },
];

/** Kundenauftrag als Sandbox-Abschnitt: Kennzeile links, Schritte 01–03 rechts. */
export function CustomerProjectStory() {
  return (
    <SbSection kicker="Ein Kundenfahrzeug · BMW" title={<>Vom ersten Schaum<br />bis zum letzten Detail.</>}>
      <p>Einblicke in einen Kundenauftrag. Die Originalaufnahmen zeigen die Reinigung, den Innenraum und das fertige Fahrzeug.</p>
      <SbSteps steps={chapters.map((chapter, index) => ({ n: `0${index + 1}`, title: chapter.title, text: chapter.copy }))} />
    </SbSection>
  );
}
