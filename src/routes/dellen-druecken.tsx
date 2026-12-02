import { createFileRoute } from "@tanstack/react-router";
import { CloudHail, DoorOpen, ScanSearch, Search } from "lucide-react";
import { PartnerLanding, type PartnerLandingConfig } from "@/components/partner-landing";
import { atmosphere, dentPhoto } from "@/data/partner-photos";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { lossburgLocation } from "@/data/home-location";

/** Option images are illustrative atmosphere (caption "Symbolbilder"); swap in released partner photos via `photo`. */
const config: PartnerLandingConfig = {
  id: "dellen-druecken",
  path: "/dellen-druecken",
  serviceName: "Dellen drücken und Hagelschaden-Reparatur",
  alternateNames: [
    "Ausbeulen ohne Lackieren",
    "Dellenentfernung",
    "Hagelschaden reparieren",
    "Ausbeultechnik",
    "Dellen entfernen",
  ],
  description:
    "Parkdelle oder Hagelschaden in Horb beurteilen lassen. White-Gloss koordiniert das Ausbeulen mit dem Meisterpartner. Preis und Dauer nach Begutachtung.",
  crumb: "Dellen drücken",
  heroImage: "inspection",
  kicker: "Dellen drücken · Hagelschaden · Ausbeulen ohne Lackieren",
  title: "Dellenentfernung bei Parkdellen und Hagel.",
  lead:
    "Eine Parkdelle in der Tür oder mehrere Hageldellen im Dach? Beschreibe uns die betroffenen Stellen. White-Gloss in Horb klärt mit dem Meisterpartner, ob sich die Dellen ohne Lackieren entfernen lassen. Preis und Termin stimmen wir nach der Prüfung mit dir ab.",
  primaryCta: "Dellenentfernung anfragen",
  introLabel: "Ausbeulen ohne Lackieren",
  introTitle: "Blech zurück in Form. Lack bleibt original.",
  intro:
    "Beim Dellen drücken wird das Blech mit Spezialwerkzeug von innen langsam zurück in seine Form gebracht. Der Originallack bleibt erhalten. Das klappt, wenn die Stelle erreichbar ist und der Lack nicht gerissen ist. Ob das bei deinem Auto möglich ist, sagen wir dir vorher ehrlich.",
  options: [
    {
      id: "parkdellen",
      label: "Parkdellen",
      title: "Parkdellen und Türkantendellen",
      text:
        "Die typische Delle vom Parkplatz: eine Tür, ein Einkaufswagen, ein Stoß. Solche Dellen lassen sich oft ohne Lackieren herausdrücken.",
      points: [
        "Dellen von Türen und Einkaufswagen",
        "Türkantendellen",
        "Einzelne Dellen an Türen und Kotflügeln",
        "Erste Einschätzung oft per Foto",
      ],
      icon: DoorOpen,
      photo: dentPhoto,
    },
    {
      id: "hagel",
      label: "Hagelschaden",
      title: "Hagelschäden",
      text:
        "Nach einem Hagelschauer sind oft Dach, Motorhaube und Kofferraumdeckel voller kleiner Dellen. Der Partner arbeitet sie einzeln heraus, wenn der Lack unbeschädigt ist.",
      points: [
        "Einzelne oder zahlreiche Hageldellen",
        "Dach, Motorhaube und Heckklappe",
        "Begutachtung vor der Reparatur",
        "Lackprüfung vor der Arbeit",
      ],
      icon: CloudHail,
      photo: atmosphere("drops-wide"),
    },
    {
      id: "karosserie",
      label: "Karosseriedellen",
      title: "Kleinere Karosseriedellen",
      text:
        "Auch andere kleinere Dellen an zugänglichen Bauteilen lassen sich oft drücken. Entscheidend sind Größe, Lage und ob der Lack noch intakt ist.",
      points: [
        "Dellen an zugänglichen Bauteilen",
        "Lack muss unbeschädigt sein",
        "Kanten und Sicken prüfen wir genau",
        "Sonst Hinweis auf die passende Reparatur",
      ],
      icon: ScanSearch,
      photo: atmosphere("hood-wide", 1600, 800),
    },
    {
      id: "pruefung",
      label: "Prüfung",
      title: "Ehrliche Prüfung vorab",
      text:
        "Nicht jede Delle lässt sich drücken. Ist der Lack gerissen oder die Stelle nicht erreichbar, sagen wir dir das vorher und zeigen dir, welche Reparatur stattdessen sinnvoll ist.",
      points: [
        "Prüfung unter Streiflicht",
        "Klare Aussage, was möglich ist",
        "Alternativ Lackierarbeiten über Partner",
        "Preis vor der Zusage",
      ],
      icon: Search,
      photo: atmosphere("studio-wide"),
    },
  ],
  guides: [
    {
      id: "technik",
      label: "Wissen",
      title: "So funktioniert Ausbeulen ohne Lackieren.",
      intro:
        "Beim Dellen drücken wird das Blech zurück in Form gebracht, ohne Spachtel und ohne neuen Lack. Was dabei passiert und wann es nicht geht, einfach erklärt.",
      items: [
        {
          title: "Von innen drücken",
          text: "Mit Hebeln und Drückwerkzeugen wird das Blech von der Rückseite in vielen kleinen Schritten zurückgeformt. Der Originallack bleibt dabei erhalten.",
        },
        {
          title: "Von außen ziehen",
          text: "Ist die Rückseite nicht erreichbar, gibt es Techniken, bei denen die Delle von außen herausgezogen wird. Welche Technik passt, entscheidet der Partner am Fahrzeug.",
        },
        {
          title: "Kontrolle mit Licht",
          text: "Unter einer speziellen Lampe oder im Streiflicht sieht man jede Unebenheit. So wird die Delle Schritt für Schritt geprüft, bis die Fläche wieder glatt ist.",
        },
        {
          title: "Wann es nicht geht",
          text: "Bei gerissenem Lack, scharfen Knicken oder sehr großen Dellen ist meist eine andere Reparatur nötig. Das sagen wir dir vorher ehrlich.",
        },
        {
          title: "Hagel und Versicherung",
          text: "Hagelschäden sind in der Regel über die Teilkasko versichert. Was deine Police genau abdeckt, klärst du mit deiner Versicherung. Melde den Schaden dort zeitnah.",
        },
        {
          title: "Gute Fotos machen",
          text: "Fotografiere schräg mit Licht von der Seite, einmal aus etwa einem Meter und einmal aus der Nähe. Spiegelt sich eine gerade Linie im Lack, sieht man Dellen besonders gut.",
        },
      ],
    },
  ],
  steps: [
    ["Anfragen", "Schick uns ein Foto der Delle, am besten schräg mit Licht von der Seite. So können wir eine erste Einschätzung geben."],
    ["Begutachten", "Wir schauen uns die Delle an und stimmen die Reparatur mit dem Partner ab. Den Preis erfährst du, bevor du zusagst."],
    ["Drücken", "Der Partner arbeitet die Delle heraus. Auf Wunsch holen wir dein Auto ab und bringen es zurück."],
    ["Übergeben", "Wir schauen uns das Ergebnis gemeinsam an. Auf Wunsch bekommt dein Auto danach noch Aufbereitung bei uns."],
  ],
  faqs: [
    {
      q: "Was kostet Dellen drücken?",
      a: "Das hängt von Anzahl, Größe und Lage der Dellen ab. Deshalb gibt es keinen Pauschalpreis. Den Preis erfährst du nach der Begutachtung, bevor du zusagst.",
    },
    {
      q: "Wie lange dauert die Dellenentfernung?",
      a: "Eine einzelne Parkdelle und mehrere Hageldellen erfordern unterschiedlich viel Arbeit. Anzahl, Lage und Zugang zum Blech bestimmen den Aufwand. Nach der Begutachtung stimmen wir die Dauer mit dem Partner ab.",
    },
    {
      q: "Geht das bei jeder Delle?",
      a: "Nein. Die Stelle muss von innen erreichbar sein und der Lack darf nicht gerissen sein. Bei scharfen Knicken, an Kanten oder bei beschädigtem Lack ist oft eine andere Reparatur nötig. Das sagen wir dir vorher.",
    },
    {
      q: "Was mache ich nach einem Hagelschaden?",
      a: "Fotografiere die betroffenen Flächen, am besten mit Licht von der Seite, und schick uns die Bilder. Wir geben dir eine erste Einschätzung und schauen uns das Auto dann vor Ort an. Den Preis erfährst du, bevor du zusagst.",
    },
    {
      q: "Reicht ein Foto für die Einschätzung?",
      a: "Für eine erste Einschätzung oft ja. Fotografiere die Delle schräg mit Licht von der Seite. Verbindlich wird es erst, wenn wir das Fahrzeug gesehen haben.",
    },
    {
      q: "Zahlt die Versicherung einen Hagelschaden?",
      a: "Hagelschäden sind in der Regel über die Teilkasko versichert. Was deine Police genau abdeckt und wie die Abwicklung läuft, klärst du mit deiner Versicherung. Melde den Schaden dort zeitnah und mach vorher Fotos.",
    },
    {
      q: "Wie funktioniert Dellen drücken genau?",
      a: "Der Partner formt das Blech mit Spezialwerkzeug in vielen kleinen Schritten zurück, meist von innen. Ist die Rückseite nicht erreichbar, gibt es Techniken, die Delle von außen zu ziehen. Unter Speziallicht wird kontrolliert, bis die Fläche wieder glatt ist.",
    },
    {
      q: "Muss danach lackiert werden?",
      a: "Wenn die Delle gedrückt werden kann, nein. Der Originallack bleibt erhalten. Ist der Lack beschädigt, koordinieren wir die Lackierarbeiten mit unserem Partner-Lackierbetrieb.",
    },
    {
      q: "Wer drückt die Dellen?",
      a: "Die Arbeit übernimmt ein erfahrener Partnerbetrieb, der auf Ausbeulen ohne Lackieren spezialisiert ist. Dein Ansprechpartner bleibt White-Gloss.",
    },
    {
      q: "Gibt es Dellen drücken auch in Dornhan, Loßburg und Freudenstadt?",
      a: `Ja. Unsere Werkstatt ist in ${site.city}. Aus Dornhan sind es rund 20 Kilometer, in Loßburg eröffnet ${lossburgLocation.opening} unser zweiter Standort. Auf Wunsch holen wir dein Auto in Dornhan, Loßburg, Freudenstadt, Sulz, Nagold und weiteren Orten ab und bringen es zurück. Den Abholpreis bestätigen wir vorher anhand deiner Adresse.`,
    },
  ],
  inquiryTitle: "Delle oder Hagelschaden prüfen lassen",
  inquiryHint:
    "Schreib kurz, wo die Delle sitzt und wie groß sie ungefähr ist. Fotos ergänzt du nach der Anfrage in deinem Kundenbereich.",
  articles: [
    { slug: "hagelschaden-was-tun", label: "Hagelschaden: Was tun?" },
    { slug: "smart-repair-oder-lackkorrektur", label: "Dellenentfernung oder Lackkorrektur" },
  ],
};

export const Route = createFileRoute("/dellen-druecken")({
  component: () => <PartnerLanding config={config} />,
  head: () =>
    pageHead({
      title: `Dellenentfernung in Horb – Parkdellen und Hagelschäden | ${site.name}`,
      description: config.description,
      path: config.path,
    }),
});
