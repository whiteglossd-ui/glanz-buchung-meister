import { klassenPreis, priced, prices, priceText, vehicleFactors } from "./prices.ts";
import { extras, freePickupWord, pickupKeramikNote, pickupTierSummary } from "./site.ts";
import { workshopCopy } from "./workshop-hours.ts";
import { eur } from "../lib/utils.ts";
import editorial from "./editorial-guides.json" with { type: "json" };

function extraEuro(id: string) {
  const extra = extras.find((item) => item.id === id);
  if (!extra) throw new Error(`Zusatzleistung ${id} fehlt im Katalog.`);
  return eur(extra.price);
}

export type EditorialArticle = (typeof editorial.blog.articles)[number];

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  cardText?: string;
  /** Original search description, independent of visible editorial copy. */
  seoExcerpt?: string;
  date: string;
  image: string;
  minutes: number;
  sections: { heading: string; paragraphs: string[] }[];
} & Partial<Pick<EditorialArticle, "seoTitle" | "imageAlt" | "category" | "link" | "related" | "sources">>;

export const articles: Article[] = priced(() => [
  ...(JSON.parse(priceText(JSON.stringify(editorial.blog.articles))) as EditorialArticle[]),
  {
    slug: "keramikversiegelung-langzeitschutz",
    cardText: "Wie lange bleibt der Abperleffekt, wenn dein Auto draußen steht und jeden Tag gefahren wird?",
    seoExcerpt:
      "Erfahre, wie Fahrleistung, Wäsche und Beschichtung die Haltbarkeit einer Keramikversiegelung beeinflussen und was White-Gloss Ceramic umfasst.",
    category: "Keramikversiegelung",
    title: "Wie lange hält eine Keramikversiegelung?",
    excerpt:
      "Wie lange Wasser abperlt, hängt von Beschichtung, Nutzung und Wäsche ab. Bei der Übergabe erklären wir dir die passende Pflege.",
    date: "2026-08-20",
    image: "/media/keramik.webp",
    minutes: 6,
    sections: [
      {
        heading: "Wovon die Haltbarkeit abhängt",
        paragraphs: [
          `Die Haltbarkeit einer Keramikversiegelung hängt vom Produkt und der anschließenden Pflege ab. Das Paket White-Gloss Ceramic ab ${prices.keramik}\u00a0€ enthält die Lackvorbereitung und die Beschichtung mit einer Standzeit bis zu 1 Jahr. Bei Ceramic High End ab ${prices.highend.toLocaleString("de-DE")}\u00a0€ sind es 3 bis 4 Jahre.`,
          "Steht dein Auto im Freien oder fährst du viel, ist der Lack stärker beansprucht. Wir prüfen ihn und besprechen mit dir, welche Beschichtung zu deiner Nutzung passt.",
        ],
      },
      {
        heading: "Was die Schicht leistet",
        paragraphs: [
          "Auf einem passend vorbereiteten Lack lässt die Beschichtung Wasser abperlen und erleichtert die Wäsche.",
          "Im Paket White-Gloss Ceramic gehört die mehrstufige Lackkorrektur zur Vorbereitung. Welche Korrektur am Fahrzeug sinnvoll und möglich ist, prüfen wir am Lack. Wie lange das dauert, hängt vom Zustand des Lacks ab. Die Politur vor der Versiegelung ist inklusive.",
        ],
      },
      {
        heading: "Welche Nachteile und Grenzen hat eine Keramikversiegelung?",
        paragraphs: [
          "Der Lack braucht weiterhin regelmäßige Wäsche. Vor Steinschlägen und mechanischen Kratzern schützt die Keramik nicht zuverlässig.",
          "Schon vor der ersten Fahrt braucht die Beschichtung Zeit zum Aushärten. Dafür gelten die Vorgaben des Herstellers. Wie lange die Schicht hält, hängt von der Stufe und der Pflege ab. Die Aushärtezeit allein sagt darüber nichts aus.",
        ],
      },
      {
        heading: "Pflege danach",
        paragraphs: [
          "Die erste Wäsche und der Kontakt mit Wasser richten sich nach den Produktvorgaben. Beachte die Pflegehinweise, die du bei der Übergabe erhältst. Danach empfiehlt sich eine schonende Handwäsche mit geeignetem Shampoo. Bürstenanlagen erzeugen neue feine Waschkratzer in der Keramik genauso wie im Klarlack.",
          `${pickupTierSummary()}. ${pickupKeramikNote()}.`,
        ],
      },
    ],
  },
  {
    slug: "keramikversiegelung-kosten",
    cardText: "Beim Preis zählt vor allem, wie viel Arbeit der Lack vor der Beschichtung braucht.",
    seoExcerpt:
      `White-Gloss Ceramic ab ${prices.keramik} € für die Kompaktklasse in Horb. Wie Lackzustand, Fahrzeuggröße und Vorbereitung den Preis der Keramikversiegelung beeinflussen.`,
    category: "Keramikversiegelung",
    title: "Was kostet eine Keramikversiegelung in Horb?",
    excerpt:
      `White-Gloss Ceramic beginnt bei ${prices.keramik}\u00a0€ für die Kompaktklasse. Entscheidend für den Aufwand ist, wie viel Vorbereitung dein Lack braucht.`,
    date: "2026-08-12",
    image: "/media/keramik.webp",
    minutes: 6,
    sections: [
      {
        heading: "Was den Preis beeinflusst",
        paragraphs: [
          `Der Einstiegspreis von ${prices.keramik}\u00a0€ für White-Gloss Ceramic gilt für die Kompaktklasse inklusive MwSt. Wir prüfen vorab, welche Lackkorrektur möglich und sinnvoll ist.`,
          `Für SUV und Limousinen beginnt das Paket bei ${klassenPreis(prices.keramik, vehicleFactors.suv).toLocaleString("de-DE")}\u00a0€, für Transporter bei ${klassenPreis(prices.keramik, vehicleFactors.transporter).toLocaleString("de-DE")}\u00a0€. Viele Waschkratzer und alte Wachsschichten können die Vorbereitung verlängern. Bei Steinschlägen prüfen wir, ob sich der Lack überhaupt polieren lässt.`,
        ],
      },
      {
        heading: "Wofür du bei der Versiegelung bezahlst",
        paragraphs: [
          "Der größte Teil der Zeit entfällt nicht auf das Auftragen der Keramik, sondern auf Reinigung, Entfernung von Ablagerungen und Lackkorrektur. Ohne diese Schritte haftet die Beschichtung ungleichmäßig.",
          "Die Politur vor der Versiegelung ist inklusive. Felgen- und Scheibenversiegelung sowie Lederpflege gehören zum größeren Paket White-Gloss Ceramic High End. Wie lange wir brauchen, hängt vom Zustand des Lacks ab.",
        ],
      },
      {
        heading: "Wann sich die Investition lohnt",
        paragraphs: [
          "Sinnvoll ist Keramik, wenn das Fahrzeug regelmäßig gewaschen wird und der Lack noch genug Klarlack für eine Korrektur hat. Bei einem Gebrauchtwagen ist der visuelle Unterschied oft größer als beim Neuwagen.",
          "Nicht sinnvoll ist sie als Kratzschutz. Die Beschichtung erleichtert die Pflege, macht den Lack aber nicht unempfindlich gegen Steinschläge oder Waschstraßenbürsten.",
        ],
      },
    ],
  },
  {
    slug: "lackkorrektur-swirls",
    cardText: "In der Sonne siehst du plötzlich feine Kreise im Lack. Woher kommen sie?",
    seoExcerpt:
      "Waschkratzer, Hologramme und Grenzen der Politur. Wann eine Stufe reicht und wann mehrstufig gearbeitet werden muss.",
    category: "Lackpflege",
    title: "Woher kommen feine Kreise im Lack?",
    excerpt:
      "Die feinen Kreise im Sonnenlicht heißen Swirls. Ob eine Politur reicht, sehen wir nach der Lackdickenmessung im Prüflicht.",
    date: "2026-07-28",
    image: "/media/lack.webp",
    link: { path: "/leistungen/lackdickenmessung", label: "So messe ich die Lackdicke vor der Politur" },
    minutes: 5,
    sections: [
      {
        heading: "Wie feine Waschkratzer entstehen",
        paragraphs: [
          "Feine, kreisförmige Kratzer im Klarlack entstehen typischerweise durch Bürstenanlagen, schmutzige Schwämme oder trockenes Reiben. Sie streuen Licht und lassen den Lack milchig oder holografisch wirken.",
          "Auf dem Werkstattfoto oben siehst du die polierte Front eines schwarzen BMW. Auf der Haube spiegelt sich die Holzfassade. Wenn du solche Reflexionen auf deinem eigenen Wagen anschaust, wechsle einmal den Blickwinkel. Feine Waschkratzer fallen oft erst dann auf, wenn das Licht direkt auf die Stelle trifft.",
          "Siehst du die feinen Kreise nur in der Sonne? Fotografiere dieselbe Stelle aus zwei Blickwinkeln. Im Schatten können die Spuren fast verschwinden, obwohl sie noch da sind. Beim Termin sehen wir sie uns deshalb unter einer Lichtquelle aus verschiedenen Richtungen an.",
        ],
      },
      {
        heading: "Einstufig oder mehrstufig",
        paragraphs: [
          "Vor der Politur messe ich an mehreren geeigneten Stellen die Lackdicke und vergleiche die Werte am Bauteil. Das Messgerät zeigt die gesamte Schichtdicke. Wie tief ein einzelner Kratzer geht, lässt sich daran allein nicht ablesen. Deshalb sehe ich mir die Spur zusätzlich im Werkstattlicht an.",
          "Eine einstufige Politur gehört zum Paket White-Gloss Signature und reicht oft, wenn der Lack gepflegt und nur leicht verkratzt ist.",
          "Bei deutlicheren, korrigierbaren Spuren kann ein zweiter Arbeitsschritt sinnvoll sein. Zuerst bearbeite ich die betroffene Fläche, anschließend poliere ich sie fein aus. Diese mehrstufige Lackkorrektur gehört zu White-Gloss Ceramic. Fehlt im Kratzer bereits Farbe, lässt sie sich durch weiteres Polieren nicht zurückholen.",
        ],
      },
    ],
  },
  {
    slug: "innenraumreinigung-gerueche",
    cardText: "Riecht es schon beim Öffnen der Tür oder erst mit der Lüftung? Beides hilft bei der Suche.",
    seoExcerpt:
      "Warum Lufterfrischer scheitern, wann Ozon sinnvoll ist und wie materialgerechte Reinigung Sitze und Kunststoffe schont.",
    category: "Innenraum",
    title: "Wie lassen sich Gerüche aus dem Auto entfernen?",
    excerpt:
      "Achte darauf, wann es riecht. Feuchtigkeit nach Regen und Geruch beim Einschalten der Lüftung haben oft unterschiedliche Ursachen.",
    date: "2026-07-09",
    image: "/media/leder.webp",
    minutes: 5,
    sections: [
      {
        heading: "Geruch hat immer eine Quelle",
        paragraphs: [
          "Um Gerüche im Auto zu entfernen, suchen wir zuerst die Quelle. Ist im Kofferraum eine Einkaufstasche ausgelaufen, schau auch unter den Ladeboden. Fühlt sich nach Regen der Fußraum feucht an, sag uns, auf welcher Seite. Solche Beobachtungen helfen mehr als der Name eines Duftsprays.",
          `Wir reinigen zuerst Sitze, Teppiche, Fußräume und Verkleidungen materialgerecht. Bei Bedarf besprechen wir mit dir, ob eine ergänzende Ozonbehandlung ab ${extraEuro("ozon")} sinnvoll ist.`,
          "Räum für die Suche auch die Ablagen aus. Eine ausgelaufene Flasche kann unter der Kofferraummatte Spuren hinterlassen, obwohl oben alles trocken wirkt. Wenn du uns sagst, wann der Geruch zum ersten Mal auffiel, lässt sich die Suche oft eingrenzen.",
        ],
      },
      {
        heading: "Was Ozon kann – und was nicht",
        paragraphs: [
          "Bei feuchten Teppichen muss zuerst geklärt sein, wo das Wasser eindringt. Sonst kann der Geruch auch nach einer Behandlung zurückkehren.",
          "Ozon bricht Geruchsmoleküle auf. Es ersetzt keine Nassreinigung und macht ein verschimmeltes Interieur nicht neu. Nach der Behandlung muss das Fahrzeug gelüftet werden.",
          "Auf Wunsch pflegen wir das Leder nach der Reinigung. Diese Pflege ist im Paket Ceramic enthalten und sonst als Zusatzleistung buchbar. Ungeeignete Reinigungsmittel können es angreifen.",
        ],
      },
    ],
  },
  {
    slug: "hol-und-bringservice",
    cardText: "Wo übergibst du den Schlüssel, wann kommt das Auto zurück und wie berechnet sich die Abholung?",
    seoExcerpt: `So vereinbarst du die Abholung, Schlüsselübergabe und Rückgabe rund um Horb am Neckar. Welche Orte sind kostenlos und wann zählt die Entfernung?`,
    category: "Preise & Ablauf",
    title: `Hol- und Bringservice in ${freePickupWord} Orten kostenlos`,
    excerpt:
      "Du übergibst uns den Schlüssel am vereinbarten Ort. Wir holen dein Auto ab und bringen es nach der Aufbereitung zurück.",
    date: "2026-06-22",
    image: "/media/hero.webp",
    minutes: 4,
    sections: [
      {
        heading: "Wie vereinbaren wir Abholung und Schlüsselübergabe?",
        paragraphs: [
          "Nenn mir bei der Anfrage deinen Ort, das Fahrzeug und was ich daran machen soll. Steht dein Auto tagsüber bei der Arbeit, gib die Firmenadresse an. Wir sprechen ab, wo wir uns treffen, wer mir den Schlüssel gibt und wann du den Wagen wieder brauchst.",
          workshopCopy.pickup,
          "Kannst du bei der Abholung nicht dabei sein? Sag mir vorher Bescheid. Dann klären wir die Abholerlaubnis und die Schlüsselübergabe direkt miteinander.",
          "Die Aufbereitung selbst findet in der Werkstatt statt. Dort kann ich den Lack unter gleichmäßigem Licht beurteilen und der Innenraum hat nach der Reinigung Zeit zum Trocknen. Soll ich den Wagen danach an eine andere Adresse bringen, vereinbaren wir beide Orte vorab.",
        ],
      },
      {
        heading: "Preise für die Abholung",
        paragraphs: [
          "Den Hol- und Bringservice gibt es ab dem Paket Signature. Für die Fahrt zählt der Abholort. Den Betrag und den Rückgabetermin stimmen wir vorab ab. Für die vereinbarten Arbeiten hast du einen Ansprechpartner und erhältst eine Rechnung.",
          `${pickupTierSummary()}.`,
          `${pickupKeramikNote()}. Zu unseren Abholorten zählen Tübingen, Nagold, Freudenstadt, Böblingen und Sindelfingen.`,
        ],
      },
    ],
  },
  {
    slug: "leasingrueckgabe-checkliste",
    cardText: "Vom Ersatzschlüssel bis zur Ladekante. Was du vor dem Rückgabetermin selbst durchgehen kannst.",
    seoExcerpt:
      "Leasingrückgabe vorbereiten und rechtzeitig Unterlagen, Zubehör, Felgen und Lack prüfen. Diese Checkliste hilft dir bei der Übergabe.",
    category: "Verkauf & Rückgabe",
    title: "Checkliste für die Leasingrückgabe",
    excerpt:
      "Halte Rückgabekatalog, Schlüssel und Zubehör bereit. Prüfe Lack, Felgen und Innenraum bei Tageslicht und fotografiere auffällige Stellen.",
    date: "2026-06-04",
    image: "/media/felgen.webp",
    minutes: 5,
    sections: [
      {
        heading: "Unterlagen und Zustand prüfen",
        paragraphs: [
          "Prüfe zuerst die Rückgabebedingungen deines Leasinggebers. Halt den Rückgabetermin und die geforderten Unterlagen bereit. Die Bewertung von Gebrauchsspuren richtet sich nach deinem Vertrag und dem jeweiligen Rückgabekatalog.",
          "Sieh dir Innenraum, Lack und Felgen bei gutem Licht an und dokumentiere auffällige Stellen. Prüfe außerdem, welche Schlüssel und welches mitgelieferte Zubehör bei der Rückgabe vollständig vorliegen müssen. Eine Aufbereitung ersetzt keine technische Fahrzeugprüfung.",
          "Mach dir für den Rückgabetag eine kurze Liste mit Dingen, die noch zu Hause liegen. Zweitschlüssel, Unterlagen oder mitgegebenes Zubehör gehen gerade dann leicht unter, wenn das Auto schon leergeräumt vor der Tür steht.",
        ],
      },
      {
        heading: "Zeitpunkt",
        paragraphs: [
          "Zum Vorbereiten kannst du einmal um das saubere Auto gehen und die Stellen fotografieren, bei denen du unsicher bist. Denk an die Ladekante, die Türgriffe und die äußere Wange am Fahrersitz. Mit diesen Bildern und dem Rückgabetermin können wir schon vor der Besichtigung besprechen, wo sich ein genauer Blick lohnt.",
          "Zwei Wochen vor der Rückgabe ist ein sinnvolles Fenster: genug Zeit für Nacharbeit, mit ausreichend Abstand zur erneuten Nutzung im Alltag.",
          "Nimm zur Besichtigung den Rückgabekatalog mit, falls du ihn schon hast. Dann können wir gemeinsam am Auto durchgehen, ob du vor allem die Flecken auf den Sitzen, die Ladekante oder den Zustand der Felgen ansprechen willst.",
        ],
      },
    ],
  },
  {
    slug: "keramikversiegelung-pflege",
    cardText: "Wann darf das Auto wieder nass werden, und was nimmst du für die erste Handwäsche?",
    seoExcerpt:
      "Wann darf dein Auto wieder nass werden? So wäschst und trocknest du keramikversiegelten Lack nach der Übergabe und im Alltag.",
    category: "Keramikversiegelung",
    title: "So pflegst du deinen keramikversiegelten Lack",
    excerpt:
      "Warte mit der ersten Wäsche, bis die Beschichtung dafür freigegeben ist. Danach eignen sich saubere Tücher und pH-neutrales Shampoo.",
    date: "2026-05-18",
    image: "/media/keramik.webp",
    minutes: 4,
    sections: [
      {
        heading: "Die Aushärtung",
        paragraphs: [
          "Die Aushärtezeit unterscheidet sich je nach Beschichtung. Halt die produktbezogenen Vorgaben zu Wasser, erster Wäsche und Reinigungsmitteln ein. Die passenden Hinweise erhältst du bei der Übergabe.",
          "Kein Politurmittel, kein entfettender Felgenreiniger auf lackierten Flächen, kein Trocknen mit verschmutzten Tüchern.",
          "Leg ein sauberes Trockentuch für den Lack beiseite. Ein Tuch, mit dem du gerade die Felgen gereinigt hast, gehört nicht auf die Motorhaube. Fällt dir das Tuch beim Abtrocknen auf den Boden, nimm für den Lack ein frisches.",
        ],
      },
      {
        heading: "Alltag danach",
        paragraphs: [
          "Wenn nach dem Waschen ein Fleck bleibt, reib ihn nicht trocken mit einem Tuch weg. Zeig uns lieber die Stelle und sag dazu, wann sie dir aufgefallen ist. Das hilft uns, anhand der verwendeten Beschichtung ein geeignetes Vorgehen zu empfehlen. Die Hinweise, die du bei der Übergabe bekommst, gelten auch für die nächste Wäsche zu Hause.",
          "Handwäsche mit pH-neutralem Shampoo erhält den Abperleffekt. Bürstenanlagen erzeugen neue feine Waschkratzer in der Keramik genauso wie im Klarlack.",
          "Perlt Wasser auf der Motorhaube anders ab als auf dem Dach? Merk dir, auf welchen Flächen es auffällt und wann du das Auto zuletzt gewaschen hast. Bei der Kontrolle in der Werkstatt schauen wir, ob sich dort Rückstände abgesetzt haben und ob die Beschichtung Pflege braucht.",
        ],
      },
    ],
  },
  {
    slug: "lackkorrektur-swirls-kratzer-politur",
    cardText: "Welche Spuren kann eine Politur mildern, und wann würde sie zu viel Klarlack abtragen?",
    seoExcerpt:
      "Wann eine Stufe reicht, wann mehrstufig gearbeitet wird und welche Kratzer Politur nicht schließt. Mit den Paketpreisen von White-Gloss.",
    category: "Lackpflege",
    title: "Welche Kratzer lassen sich polieren?",
    excerpt:
      "Feine Spuren im Klarlack lassen sich oft mildern. Fehlt bereits Farbe, hilft es nicht, noch mehr Klarlack abzutragen.",
    date: "2026-04-30",
    image: "/media/lack.webp",
    minutes: 7,
    sections: [
      {
        heading: "Was Politur kann – und wo sie endet",
        paragraphs: [
          "Feine Waschkratzer, auch Swirls genannt, liegen im Klarlack. Eine kontrollierte Politur trägt so wenig Material ab, dass das Licht wieder gleichmäßig reflektiert. Tiefe Kratzer bis zur Grundierung oder ins Blech schließt sie nicht.",
          `Bei White-Gloss Detailing gehört die einstufige Lackpolitur zum Paket White-Gloss Signature ab ${prices.premium}\u00a0€. Mehrstufige Korrektur ist Teil des Pakets White-Gloss Ceramic ab ${prices.keramik}\u00a0€. Für SUV und Limousinen kostet Signature ab ${klassenPreis(prices.premium, vehicleFactors.suv)}\u00a0€, für Transporter ab ${klassenPreis(prices.premium, vehicleFactors.transporter)}\u00a0€.`,
          "Eine Spur am Türgriff kann anders aussehen als eine Schramme an der Ladekante. Zeig uns beide, auch wenn nur eine davon auf dem Foto deutlich zu sehen ist. Wir entscheiden am jeweiligen Bauteil, was sich mit einer Politur erreichen lässt.",
        ],
      },
      {
        heading: "Vor der Arbeit",
        paragraphs: [
          "Ob sich Kratzer polieren lassen, entscheidet sich am Auto. Zeig uns auch nachlackierte Teile, wenn du davon weißt.",
          "Wir prüfen das Lackbild unter Werkstattlicht. Ist die Lackschicht für eine Korrektur zu dünn, erklären wir dir dies vor der Behandlung.",
          "Eine Parkdelle verändert die Form des Blechs. Hier kann eine lackschadenfreie Dellenentfernung nach Begutachtung infrage kommen. Steinschläge mit fehlendem Lack lassen sich durch Politur nicht schließen. Eine Lackreparatur ist im beschriebenen Aufbereitungspaket nicht enthalten.",
        ],
      },
    ],
  },
  {
    slug: "innenraumreinigung-komplettguide-auto",
    cardText: "Krümel im Teppich oder ein Fleck im Sitz? So unterscheiden sich die Arbeiten am Innenraum.",
    seoExcerpt:
      "Sitze, Teppiche, Kunststoffe, Leder und Gerüche – materialgerecht statt Duftbaum. Ozon nur, wenn die Quelle beseitigt ist.",
    category: "Innenraum",
    title: "Innenraum reinigen lassen – was gehört dazu?",
    excerpt:
      "Bei Staub und Krümeln reicht oft die Grundreinigung. Eingezogene Flecken im Stoff brauchen meist eine Tiefenreinigung.",
    date: "2026-04-18",
    image: "/media/leder.webp",
    minutes: 6,
    sections: [
      {
        heading: "Der Ablauf der Innenraumreinigung",
        paragraphs: [
          "Sind es hauptsächlich Krümel und Staub oder ist etwas in den Sitz eingezogen? Das macht bei der Reinigung einen Unterschied. Bei einem Fleck im Stoff reicht Saugen allein oft nicht aus. Zeig uns die betroffene Stelle, bevor du dich für ein Paket entscheidest.",
          `Das Paket White-Gloss Classic enthält Aussaugen und Entstauben. Das Paket White-Gloss Signature ergänzt die Tiefenreinigung von Textilien. Lederpflege ist ab ${extraEuro("leder")} zusätzlich erhältlich, Geruchsbehandlung mit Ozon ab ${extraEuro("ozon")}. Die Einstiegspreise gelten für die Kompaktklasse und enthalten die Mehrwertsteuer.`,
        ],
      },
      {
        heading: "Geruchsbehandlung in unserer Werkstatt",
        paragraphs: [
          "Für den Termin hilft es, wenn du persönliche Sachen aus den Türfächern und dem Kofferraum nimmst. Zeig uns vor der Reinigung alte Flecken und sag uns, ob du dort schon einen Reiniger ausprobiert hast. Gerade an einem Sitz lässt sich damit besser einschätzen, wie wir an das Material herangehen.",
          "Nikotin und Feuchtigkeit sitzen im Schaumstoff. Ozon bricht Moleküle, ersetzt aber keine Nassreinigung. Nach der Behandlung muss das Fahrzeug gelüftet werden.",
          `Ab 1. Januar 2027 ist die Werkstatt in Loßburg. In Horb bleiben Büro und Fahrzeugannahme. ${pickupTierSummary()}. ${pickupKeramikNote()}.`,
        ],
      },
    ],
  },
  {
    slug: "smart-repair-oder-lackkorrektur",
    cardText: "Eine verzogene Spiegelung in der Tür kann auf eine Delle hinweisen. Feine Waschkratzer brauchen eine andere Behandlung.",
    seoExcerpt:
      "Parkdellen, Steinschläge, Swirls: welche Methode zum Schaden passt – und warum Politur keine Delle schließt.",
    category: "Karosserie & Folierung",
    title: "Delle oder Kratzer – was hilft?",
    excerpt:
      "Bei einer Delle ist das Blech verformt. Eine Politur hilft nur bei oberflächlichen Spuren im Lack.",
    date: "2026-04-05",
    image: "/media/dellen.webp",
    minutes: 6,
    sections: [
      {
        heading: "Zwei unterschiedliche Verfahren",
        paragraphs: [
          "Bei geeigneten Park- und Hageldellen kann unser Partnerbetrieb das Blech ohne Neulackierung zurückformen. Für oberflächliche Spuren im Klarlack prüfen wir, ob eine Politur reicht.",
          "Eine Politur kann tiefe Kratzer bis ins Blech nicht reparieren. Punktuelle Reparaturen ersetzen wiederum keine flächige Politur bei vielen feinen Waschkratzern.",
          "Schau dir eine gerade Spiegelung in der Tür an. Knickt die Linie an einer Stelle ab, fotografiere sie aus diesem Winkel. Zeigt sich nur ein heller Strich auf der Oberfläche, hilft zusätzlich eine Nahaufnahme vom Lack.",
        ],
      },
      {
        heading: "Wie wir in Horb entscheiden",
        paragraphs: [
          "Ein zweites Foto mit etwas Abstand zeigt uns, wo die Stelle an der Tür oder am Kotflügel liegt. Ergänze die Aufnahmen nach der Anfrage in deinem geschützten Kundenbereich.",
          "Dellen und Hagelschäden begutachten wir zuerst – oft per Foto, verbindlich erst am Fahrzeug. Es gibt keinen Katalogpreis, weil Zugänglichkeit und Lackzustand den Aufwand bestimmen.",
          `Feine Waschkratzer behandeln wir im Paket White-Gloss Signature ab ${prices.premium}\u00a0€ oder mit der mehrstufigen Lackkorrektur im Paket White-Gloss Ceramic ab ${prices.keramik}\u00a0€. Sind auch Dellen vorhanden, stimmen wir die Dellenentfernung und die Politur miteinander ab.`,
        ],
      },
    ],
  },
  {
    slug: "leasingrueckgabe-aufbereitung-vermeiden-mehrkosten",
    cardText: "Welche Stellen verdienen vor der Leasingrückgabe Aufmerksamkeit? Ein Blick auf Sitz, Felge und Lack.",
    seoExcerpt:
      "Was Gutachter typischerweise sehen, was Politur noch rettet und warum zwei Wochen vor dem Termin sinnvoll sind.",
    category: "Verkauf & Rückgabe",
    title: "Wann lohnt sich eine Aufbereitung vor der Leasingrückgabe?",
    excerpt:
      "Vergleiche die Spuren am Auto mit dem Rückgabekatalog. Plane bei offenen Fragen etwa zwei Wochen für die Prüfung und mögliche Nacharbeiten ein.",
    date: "2026-03-22",
    image: "/media/hero.webp",
    minutes: 6,
    sections: [
      {
        heading: "Gebrauchsspuren gezielt prüfen",
        paragraphs: [
          "Achte besonders auf Felgen, Innenraum, Türkanten und tiefe Kratzer. Welche Spuren als Schaden gelten, hängt von deinem Vertrag ab.",
          "Wir konzentrieren uns auf Gebrauchsspuren, die bei der Rückgabe zu Nachforderungen führen können. Welche Spuren bleiben, besprechen wir vorab.",
          "Frag dich bei jeder auffälligen Stelle: Ist das Schmutz, eine Gebrauchsspur oder fehlt bereits Material? Ein verschmutzter Sitz lässt sich reinigen. Bei einem eingerissenen Bezug ist die Ausgangslage eine andere. Zeig uns beides, bevor du dich für ein Paket entscheidest.",
        ],
      },
      {
        heading: "Paketwahl vor der Rückgabe",
        paragraphs: [
          "Nimm den Rückgabekatalog deines Leasinggebers zum Gespräch mit. Eine saubere Tür kann weiterhin eine Delle haben, und an einer frisch gereinigten Felge sieht man einen Bordsteinschaden weiterhin. Wir gehen die auffälligen Stellen mit dir durch. Dann kannst du entscheiden, wofür du vor der Abgabe noch Geld ausgeben möchtest.",
          `Das Paket White-Gloss Signature ab ${prices.premium}\u00a0€ umfasst die Innenraumreinigung und eine einstufige Lackpolitur. Das Paket White-Gloss Ceramic lohnt sich nur, wenn das Fahrzeug danach noch länger bleibt.`,
          "Für Autohäuser und Flotten kalkulieren wir nach Fahrzeuganzahl und Zustand. In Horb und Freudenstadt holen wir dein Auto ab dem Paket Signature kostenlos ab, für Nagold und Rottenburg richtet sich der Preis nach der Entfernung.",
        ],
      },
    ],
  },
  {
    slug: "fahrzeugaufbereitung-horb-am-neckar",
    cardText: "Was passiert mit deinem Auto nach der Abgabe in Horb? So läuft der Werkstatttermin ab.",
    seoExcerpt:
      `So läuft die Fahrzeugaufbereitung mit Annahme in Horb und ab 1. Januar 2027 auch in Loßburg ab. Pakete ab ${prices.basis} Euro und Abholung nach Absprache.`,
    category: "Preise & Ablauf",
    title: "So läuft die Aufbereitung in Horb am Neckar ab",
    excerpt:
      "Du kannst dein Auto nach Termin im Arnistal 27 in Horb abgeben oder die Abholung vereinbaren. Was wir machen, klären wir vorab mit dir.",
    date: "2026-03-08",
    image: "/media/hero.webp",
    minutes: 5,
    sections: [
      {
        heading: "Eine Werkstatt, mehrere Abholgebiete",
        paragraphs: [
          "Büro und Fahrzeugannahme bleiben in Horb am Neckar. Ab 1. Januar 2027 ist die Werkstatt in der Hauptstraße 45, 72290 Loßburg. Dort nehmen wir dein Auto nach bestätigtem Termin in der Tiefgarage unter dem Kasino an.",
          `${pickupTierSummary()}. ${pickupKeramikNote()}. Die Politur erfolgt in unserer Werkstatt mit geeigneter Beleuchtung und geschützten Arbeitsbedingungen.`,
          "Wenn du in Horb vorbeikommst, zeig uns zuerst die Stelle, die dir bei jeder Fahrt auffällt. Das kann die Sitzwange sein oder ein Kratzer neben dem Türgriff. Wir schauen zusammen hin und sagen dir, mit welchem Schritt wir anfangen würden.",
        ],
      },
      {
        heading: "Vier Pakete, ein Inhaber",
        paragraphs: [
          `White-Gloss Classic ab ${prices.basis}\u00a0€, White-Gloss Signature ab ${prices.premium}\u00a0€, White-Gloss Ceramic ab ${prices.keramik}\u00a0€, White-Gloss Ceramic High End ab ${prices.highend.toLocaleString("de-DE")}\u00a0€. Inhaber Lars Hägele, Arnistal 27, 72160 Horb am Neckar.`,
          "Frag unverbindlich über die Website, telefonisch unter 0152 33540284 oder per WhatsApp an. Wir vereinbaren den Endpreis mit dir nach der Begutachtung.",
        ],
      },
    ],
  },
  {
    slug: "keramikversiegelung-lackvorbereitung-pflege",
    cardText: "Vom sauberen Lack bis zur ersten Schicht Keramik. Ein Blick auf die Arbeit dazwischen.",
    seoExcerpt:
      `Haftung entscheidet sich in der Vorbereitung. Aushärtezeit und Pflege nach Produktvorgaben. Start ab ${prices.keramik} Euro in Horb.`,
    category: "Keramikversiegelung",
    title: "Wie wir den Lack auf Keramik vorbereiten",
    excerpt:
      "Die transparente Beschichtung verdeckt keine Kratzer. Darum prüfen, reinigen und polieren wir den Lack, bevor wir die Keramik auftragen.",
    date: "2026-02-20",
    image: "/media/keramik.webp",
    minutes: 6,
    sections: [
      {
        heading: "Warum die Lackvorbereitung wichtig ist",
        paragraphs: [
          `Keramik verbindet sich mit sauberem, gleichmäßigem Klarlack. Deshalb gehört mehrstufige Korrektur ins Paket White-Gloss Ceramic ab ${prices.keramik}\u00a0€, nicht nur das Auftragen der Schicht.`,
          `Wie lange wir brauchen, hängt vom Zustand des Lacks ab. Bei White-Gloss Ceramic High End versiegeln wir auch Felgen und Scheiben und pflegen das Leder. ${pickupKeramikNote()}.`,
          "Erzähl uns vor dem Termin, ob du den Lack schon hast polieren oder beschichten lassen. Auch eine einzelne nachlackierte Tür ist eine hilfreiche Information. So können wir bei der Begutachtung gleich die betroffene Fläche mit dem benachbarten Bauteil vergleichen.",
        ],
      },
      {
        heading: "Vom gereinigten Lack zur Beschichtung",
        paragraphs: [
          "Beim Blick über die Haube kann ein Auto sauber aussehen und im Prüflicht trotzdem feine Waschkratzer zeigen. Genau deshalb kontrollieren wir die Fläche vor der Beschichtung noch einmal. Wenn ein tiefer Kratzer sichtbar bleibt, besprechen wir das mit dir. Die transparente Keramik deckt ihn später nicht ab.",
          "Vor der Politur entfernen wir haftende Ablagerungen und prüfen den Lack unter Werkstattlicht. Wir vergleichen die gemessene Schichtdicke mit dem Lackbild. Würde die Politur zu viel Klarlack abtragen, lassen wir einen tiefen Kratzer stehen und besprechen die Möglichkeiten mit dir.",
          "Nach der Korrektur wird die Oberfläche rückstandsfrei entfettet. Erst auf dem vorbereiteten Lack wird die Keramik nach Produktvorgaben aufgetragen und geschützt ausgehärtet. Bei der Übergabe erfährst du, wann du das Auto wieder waschen darfst.",
        ],
      },
    ],
  },
]);

export function getArticle(slug: string) {
  return articles.find((a) => a.slug === slug);
}
