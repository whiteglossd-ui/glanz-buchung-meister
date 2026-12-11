import { extras, pickupKeramikNote, pickupTierSummary } from "./site";
import { workshopCopy } from "./workshop-hours";
import { eur } from "@/lib/utils";
import editorial from "./editorial-guides.json";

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

export const articles: Article[] = [
  ...editorial.blog.articles,
  {
    slug: "keramikversiegelung-langzeitschutz",
    cardText: "Wie lange bleibt der Abperleffekt, wenn dein Auto draußen steht und jeden Tag gefahren wird?",
    seoExcerpt:
      "Standzeit laut Produkt und Pflege – nicht als Werbejahre. Was im Paket White-Gloss Ceramic steckt, und was die Schicht nicht kann.",
    title: "Keramikversiegelung: wie lange der Schutz wirklich hält",
    excerpt:
      "Wie Produkt und Pflege die Haltbarkeit beeinflussen, was das Paket White-Gloss Ceramic enthält und welche Grenzen die Beschichtung hat.",
    date: "2026-08-20",
    image: "/media/keramik.webp",
    minutes: 6,
    sections: [
      {
        heading: "Wovon die Haltbarkeit abhängt",
        paragraphs: [
          "Die Haltbarkeit einer Keramikversiegelung hängt vom Produkt und der anschließenden Pflege ab. Das Paket White-Gloss Ceramic ab 899 € enthält die Lackvorbereitung und die Beschichtung.",
          "Eine feste Haltbarkeit von 5 Jahren sagen wir nicht pauschal zu. Die passende Beschichtung stimmen wir nach Prüfung des Lacks mit dir ab.",
        ],
      },
      {
        heading: "Was die Schicht leistet",
        paragraphs: [
          "Eine gut vorbereitete Keramik lässt Wasser abperlen, hält den Glanz länger und erleichtert die Wäsche. Sie ist kein Kratzschutz. Steinschläge, Waschstraßenbürsten und grobe Verschmutzung gehen trotzdem ins Material.",
          "Im Paket White-Gloss Ceramic gehört die mehrstufige Lackkorrektur zur Vorbereitung. Welche Korrektur am Fahrzeug sinnvoll und möglich ist, prüfen wir am Lack. Rechne mit rund zwei Tagen in der Werkstatt in Horb am Neckar.",
        ],
      },
      {
        heading: "Welche Nachteile und Grenzen hat eine Keramikversiegelung?",
        paragraphs: [
          "Die Beschichtung ersetzt weder die laufende Wäsche noch eine Reparatur. Sie schützt nicht zuverlässig vor Steinschlägen oder mechanischen Kratzern. Wer einen pflegefreien Lack erwartet, wählt damit nicht die passende Lösung.",
          "Hinzu kommen der Aufwand für die Lackvorbereitung, die Aushärtung nach Produktvorgabe und die weitere Pflege. Eine feste Zahl von Jahren ist deshalb ohne Angaben zum verwendeten Produkt, zum Lackzustand und zur Nutzung nicht belastbar.",
        ],
      },
      {
        heading: "Pflege danach",
        paragraphs: [
          "Die erste Wäsche und der Kontakt mit Wasser richten sich nach den Produktvorgaben. Beachte die Pflegehinweise, die du bei der Übergabe erhältst. Danach empfiehlt sich eine schonende Handwäsche mit geeignetem Shampoo. Bürstenanlagen erzeugen neue feine Waschkratzer in der Keramik genauso wie im Klarlack.",
          "Der Hol- und Bringservice bis 60 km ist im Paket White-Gloss Ceramic enthalten. Wir holen dein Fahrzeug in Horb, Nagold, Tübingen und den weiteren Abholorten ab. Die Aufbereitung erfolgt in unserer Werkstatt.",
        ],
      },
    ],
  },
  {
    slug: "keramikversiegelung-kosten",
    cardText: "Beim Preis zählt vor allem, wie viel Arbeit der Lack vor der Beschichtung braucht.",
    seoExcerpt:
      "Startpreis, was den Aufwand treibt und warum die Vorbereitung den Preis entscheidet – ohne Showroom-Versprechen.",
    title: "Was kostet eine Keramikversiegelung in Horb am Neckar?",
    excerpt:
      "Welche Leistungen im Preis enthalten sind und wie Fahrzeuggröße, Lackzustand und Vorbereitung den Aufwand beeinflussen.",
    date: "2026-08-12",
    image: "/media/keramik.webp",
    minutes: 6,
    sections: [
      {
        heading: "Der Startpreis ist kein Endpreis",
        paragraphs: [
          "Bei White-Gloss Detailing beginnt die Keramikversiegelung im Paket White-Gloss Ceramic ab 899 €. Dieser Betrag gilt für die Kompaktklasse bei einem Lackzustand, der die notwendige Vorbereitung zulässt.",
          "SUV, Limousine und Transporter werden mit einem festen Faktor kalkuliert. Entscheidend bleibt der Zustand: ausgeprägte feine Waschkratzer, alte Wachsschichten oder Steinschläge verlängern die Korrektur – und damit die Arbeitszeit.",
        ],
      },
      {
        heading: "Wofür du bei der Versiegelung bezahlst",
        paragraphs: [
          "Der größte Teil der Zeit entfällt nicht auf das Auftragen der Keramik, sondern auf Reinigung, Entfernung von Ablagerungen und Lackkorrektur. Ohne diese Schritte haftet die Beschichtung ungleichmäßig.",
          "Im Paket enthalten sind außerdem Glas- und Felgenversiegelung, Lederpflege und der Hol- und Bringservice bis 60 km. Rechne mit rund zwei Tagen.",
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
    title: "Lackkorrektur: Was Swirls wirklich sind – und was Politur leistet",
    excerpt:
      "Lackkorrektur heißt, feine Spuren im Lack zu mindern. Die Politur ist der Arbeitsschritt dafür. Ob ein Durchgang reicht, entscheide ich am Auto. Vor jeder Politur gehört die Lackdickenmessung bei mir dazu.",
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
    title: "Innenraumreinigung: Gerüche lösen, nicht überdecken",
    excerpt:
      "Wie wir Geruchsursachen behandeln und Sitze und Kunststoffe reinigen. Eine Ozonbehandlung kann die Reinigung ergänzen.",
    date: "2026-07-09",
    image: "/media/leder.webp",
    minutes: 5,
    sections: [
      {
        heading: "Geruch hat immer eine Quelle",
        paragraphs: [
          "Um Gerüche im Auto zu entfernen, suchen wir zuerst die Quelle. Ist im Kofferraum eine Einkaufstasche ausgelaufen, schau auch unter den Ladeboden. Fühlt sich nach Regen der Fußraum feucht an, sag uns, auf welcher Seite. Solche Beobachtungen helfen mehr als der Name eines Duftsprays.",
          `Wir reinigen zuerst Sitze, Teppiche, Fußräume und Verkleidungen materialgerecht. Bleibt ein Geruch, folgt eine Ozonbehandlung ab ${extraEuro("ozon")} zusätzlich.`,
          "Räum für die Suche auch die Ablagen aus. Eine ausgelaufene Flasche kann unter der Kofferraummatte Spuren hinterlassen, obwohl oben alles trocken wirkt. Wenn du uns sagst, wann der Geruch zum ersten Mal auffiel, lässt sich die Suche oft eingrenzen.",
        ],
      },
      {
        heading: "Was Ozon kann – und was nicht",
        paragraphs: [
          "Für die Fehlersuche hilft uns eine Beobachtung aus deinem Alltag. Riecht es schon beim Öffnen der Tür, erst beim Einschalten der Lüftung oder besonders nach Regen? Ist kürzlich etwas ausgelaufen, sag uns auch, wo das war. So können wir gezielt unter der Matte, am Sitz oder im Kofferraum nachsehen.",
          "Ozon bricht Geruchsmoleküle auf. Es ersetzt keine Nassreinigung und macht ein verschimmeltes Interieur nicht neu. Nach der Behandlung muss das Fahrzeug gelüftet werden.",
          "Nach der Reinigung pflegen wir Lederflächen mit geeigneten Produkten, um das Material vor dem Austrocknen zu schützen. Ungeeignete Reinigungsmittel können es angreifen.",
        ],
      },
    ],
  },
  {
    slug: "hol-und-bringservice",
    cardText: "Wo übergibst du den Schlüssel, wann kommt das Auto zurück und wie berechnet sich die Abholung?",
    seoExcerpt: `Kostenlos bis zur ersten Staffel, klare Preise laut aktueller Abholtabelle, Paket White-Gloss Ceramic inklusive. Ausführung immer in der Werkstatt in Horb am Neckar.`,
    title: "Hol- und Bringservice: So funktioniert die Abholung um Horb",
    excerpt: "Du sagst mir, wo dein Auto steht. Wir vereinbaren die Schlüsselübergabe und die Rückgabe. Ich hole den Wagen ab, bereite ihn in meiner Werkstatt in Horb am Neckar auf und bringe ihn zum vereinbarten Ort zurück.",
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
          "Für die Fahrt zählen der Abholort und dein Paket. So kannst du schon bei der Anfrage sehen, was bei dir gilt. Den Betrag und den Rückgabetermin stimmen wir ab, bevor ich losfahre.",
          `${pickupTierSummary()}.`,
          `${pickupKeramikNote()}. Zu unseren Abholorten zählen Tübingen, Nagold, Freudenstadt, Böblingen und Sindelfingen. Für Entfernungen außerhalb des regulären Abholradius gelten die genannten Bedingungen.`,
        ],
      },
    ],
  },
  {
    slug: "leasingrueckgabe-checkliste",
    cardText: "Vom Ersatzschlüssel bis zur Ladekante. Was du vor dem Rückgabetermin selbst durchgehen kannst.",
    seoExcerpt:
      "Innenraum, Felgen, Lackbilder – und was sich vor dem Termin noch lohnt. Kein Showroom-Ideal, sondern priorisierte Arbeit.",
    title: "Leasingrückgabe: Checkliste zur Vorbereitung",
    excerpt:
      "Welche Gebrauchsspuren an Innenraum, Felgen und Lack vor der Rückgabe geprüft werden sollten und welche Arbeiten sinnvoll sein können.",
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
      "Nicht waschen, nicht abreiben, pH-neutral bleiben. Was die Beschichtung hält – und was sie zerstört.",
    title: "Keramikversiegelung pflegen: nach der Übergabe und im Alltag",
    excerpt:
      "Hinweise zur Aushärtung, zur Handwäsche mit pH-neutralem Shampoo und zum schonenden Umgang mit der Beschichtung.",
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
      "Wann eine Stufe reicht, wann mehrstufig gearbeitet wird und welche Kratzer Politur nicht schließt. Mit den Startpreisen aus der Horber Werkstatt.",
    title: "Lackkorrektur bei Swirls und Kratzern – was Politur in Horb leistet",
    excerpt:
      "Wann eine Stufe reicht, wann mehrstufig gearbeitet wird und welche Kratzer Politur nicht schließt. Mit den Startpreisen aus der Horber Werkstatt.",
    date: "2026-04-30",
    image: "/media/lack.webp",
    minutes: 7,
    sections: [
      {
        heading: "Was Politur kann – und wo sie endet",
        paragraphs: [
          "Feine Waschkratzer, auch Swirls genannt, liegen im Klarlack. Eine kontrollierte Politur trägt so wenig Material ab, dass das Licht wieder gleichmäßig reflektiert. Tiefe Kratzer bis zur Grundierung oder ins Blech schließt sie nicht.",
          "Bei White-Gloss Detailing gehört die einstufige Lackpolitur zum Paket White-Gloss Signature ab 349 €. Mehrstufige Korrektur ist Teil des Pakets White-Gloss Ceramic ab 899 €. Der Faktor SUV/Limousine beträgt 1,25, Transporter 1,55.",
          "Eine Spur am Türgriff kann anders aussehen als eine Schramme an der Ladekante. Zeig uns beide, auch wenn nur eine davon auf dem Foto deutlich zu sehen ist. Wir entscheiden am jeweiligen Bauteil, was sich mit einer Politur erreichen lässt.",
        ],
      },
      {
        heading: "Vor der Arbeit",
        paragraphs: [
          "Ob sich Kratzer polieren lassen, entscheidet sich am Auto. Zeig uns auch nachlackierte Teile, wenn du davon weißt.",
          "Wir prüfen das Lackbild unter Werkstattlicht. Ist die Lackschicht für eine Korrektur zu dünn, erklären wir dir dies vor der Behandlung.",
          "Eine Parkdelle verändert die Form des Blechs; hier kann eine lackschadenfreie Dellenentfernung nach Begutachtung infrage kommen. Steinschläge mit fehlendem Lack lassen sich durch Politur nicht schließen. Eine Lackreparatur ist im beschriebenen Aufbereitungspaket nicht enthalten.",
        ],
      },
    ],
  },
  {
    slug: "innenraumreinigung-komplettguide-auto",
    cardText: "Krümel im Teppich oder ein Fleck im Sitz? So unterscheiden sich die Arbeiten am Innenraum.",
    seoExcerpt:
      "Sitze, Teppiche, Kunststoffe, Leder und Gerüche – materialgerecht statt Duftbaum. Ozon nur, wenn die Quelle beseitigt ist.",
    title: "Innenraumreinigung: der Ablauf in der Werkstatt Horb",
    excerpt:
      "So reinigen und pflegen wir Sitze, Teppiche, Kunststoffe und Leder. Vor einer Ozonbehandlung muss die Geruchsursache beseitigt werden.",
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
          `${pickupTierSummary()}. Die Aufbereitung erfolgt an der Adresse Arnistal 27 in Horb am Neckar.`,
        ],
      },
    ],
  },
  {
    slug: "smart-repair-oder-lackkorrektur",
    cardText: "Eine verzogene Spiegelung in der Tür kann auf eine Delle hinweisen. Feine Waschkratzer brauchen eine andere Behandlung.",
    seoExcerpt:
      "Parkdellen, Steinschläge, Swirls: welche Methode zum Schaden passt – und warum Politur keine Delle schließt.",
    title: "Dellenentfernung oder Lackkorrektur: Was passt zum Schaden?",
    excerpt:
      "Welche Behandlung für einzelne Schäden oder feine Waschkratzer infrage kommt und wo die Grenzen einer Politur liegen.",
    date: "2026-04-05",
    image: "/media/dellen.webp",
    minutes: 6,
    sections: [
      {
        heading: "Zwei unterschiedliche Verfahren",
        paragraphs: [
          "Bei White-Gloss Detailing bezeichnet die hier beschriebene Smart-Repair-Leistung die lackschadenfreie Entfernung geeigneter Park-, Karosserie- und Hageldellen. Lackkorrektur behandelt dagegen oberflächliche Spuren im Klarlack. Eine Reparaturlackierung ist damit nicht zugesagt.",
          "Eine Politur kann tiefe Kratzer bis ins Blech nicht reparieren. Punktuelle Reparaturen ersetzen wiederum keine flächige Politur bei vielen feinen Waschkratzern.",
          "Schau dir eine gerade Spiegelung in der Tür an. Knickt die Linie an einer Stelle ab, fotografiere sie aus diesem Winkel. Zeigt sich nur ein heller Strich auf der Oberfläche, hilft zusätzlich eine Nahaufnahme vom Lack.",
        ],
      },
      {
        heading: "Wie wir in Horb entscheiden",
        paragraphs: [
          "Stell dich für ein Foto einmal etwas seitlich ans Auto. Eine gerade Linie, die sich im Blech spiegelt, macht eine kleine Delle oft besser sichtbar als eine Aufnahme von vorn. Ein zweites Foto mit etwas Abstand zeigt uns, wo die Stelle an der Tür oder am Kotflügel liegt. So können wir dir schon vor dem Termin sagen, was wir uns genauer anschauen müssen.",
          "Dellen und Hagelschäden begutachten wir zuerst – oft per Foto, verbindlich erst am Fahrzeug. Es gibt keinen Katalogpreis, weil Zugänglichkeit und Lackzustand den Aufwand bestimmen.",
          "Feine Waschkratzer behandeln wir im Paket White-Gloss Signature ab 349 € oder mit der mehrstufigen Lackkorrektur im Paket White-Gloss Ceramic ab 899 €. Beides lässt sich kombinieren, wenn Einzelschäden und Flächenbild zusammenkommen.",
        ],
      },
    ],
  },
  {
    slug: "leasingrueckgabe-aufbereitung-vermeiden-mehrkosten",
    cardText: "Welche Stellen verdienen vor der Leasingrückgabe Aufmerksamkeit? Ein Blick auf Sitz, Felge und Lack.",
    seoExcerpt:
      "Was Gutachter typischerweise sehen, was Politur noch rettet und warum zwei Wochen vor dem Termin sinnvoll sind.",
    title: "Leasingrückgabe: Gebrauchsspuren prüfen und gezielt aufbereiten",
    excerpt:
      "Welche Gebrauchsspuren geprüft werden, was eine Politur verbessern kann und warum etwa 2 Wochen Vorlauf sinnvoll sind.",
    date: "2026-03-22",
    image: "/media/hero.webp",
    minutes: 6,
    sections: [
      {
        heading: "Gebrauchsspuren gezielt prüfen",
        paragraphs: [
          "Leasinggutachter bewerten Felgen, Innenraum, Türkanten und tiefe Kratzer. Leichte Waschkratzer fallen oft weniger ins Gewicht als ein verklebter Fußraum.",
          "Wir konzentrieren uns auf Gebrauchsspuren, die bei der Rückgabe zu Nachforderungen führen können. Welche Spuren bleiben, besprechen wir vorab.",
          "Frag dich bei jeder auffälligen Stelle: Ist das Schmutz, eine Gebrauchsspur oder fehlt bereits Material? Ein verschmutzter Sitz lässt sich reinigen. Bei einem eingerissenen Bezug ist die Ausgangslage eine andere. Zeig uns beides, bevor du dich für ein Paket entscheidest.",
        ],
      },
      {
        heading: "Paketwahl vor der Rückgabe",
        paragraphs: [
          "Nimm den Rückgabekatalog deines Leasinggebers zum Gespräch mit. Eine saubere Tür kann weiterhin eine Delle haben, und an einer frisch gereinigten Felge sieht man einen Bordsteinschaden weiterhin. Wir gehen die auffälligen Stellen mit dir durch. Dann kannst du entscheiden, wofür du vor der Abgabe noch Geld ausgeben möchtest.",
          "Das Paket White-Gloss Signature ab 349 € umfasst die Innenraumreinigung und eine einstufige Lackpolitur. Das Paket White-Gloss Ceramic lohnt sich nur, wenn das Fahrzeug danach noch länger bleibt.",
          "Für Autohäuser und Flotten kalkulieren wir nach Fahrzeuganzahl und Zustand. Für Privatkunden aus Horb, Nagold, Rottenburg und Freudenstadt bieten wir den Hol- und Bringservice nach unserer Entfernungstabelle an.",
        ],
      },
    ],
  },
  {
    slug: "fahrzeugaufbereitung-horb-am-neckar",
    cardText: "Was passiert mit deinem Auto nach der Abgabe in Horb? So läuft der Werkstatttermin ab.",
    seoExcerpt:
      "Standort Arnistal 27, Hol- und Bringservice in Horb und Umgebung, klare Pakete ab 149 Euro. Warum die Ausführung in Horb bleibt.",
    title: "Fahrzeugaufbereitung in Horb am Neckar – Werkstatt statt Waschstraße",
    excerpt:
      "Standort Arnistal 27, Hol- und Bringservice in Horb und Umgebung, klare Pakete ab 149 €. Warum die Ausführung in Horb bleibt.",
    date: "2026-03-08",
    image: "/media/hero.webp",
    minutes: 5,
    sections: [
      {
        heading: "Eine Werkstatt, mehrere Abholgebiete",
        paragraphs: [
          "White-Gloss Detailing arbeitet in Horb am Neckar. Der Hol- und Bringservice umfasst auch Sulz am Neckar, Empfingen, Vöhringen, Dornhan, Dornstetten und Schopfloch. Alle Abholorte findest du in der Abholübersicht; die genaue Übergabeadresse und den Preis stimmen wir persönlich ab.",
          `${pickupTierSummary()}. ${pickupKeramikNote()}. Die Politur erfolgt in unserer Werkstatt mit geeigneter Beleuchtung und geschützten Arbeitsbedingungen.`,
          "Wenn du in Horb vorbeikommst, zeig uns zuerst die Stelle, die dir bei jeder Fahrt auffällt. Das kann die Sitzwange sein oder ein Kratzer neben dem Türgriff. Wir schauen zusammen hin und sagen dir, mit welchem Schritt wir anfangen würden.",
        ],
      },
      {
        heading: "Drei Pakete, ein Inhaber",
        paragraphs: [
          "White-Gloss Classic ab 149 €, White-Gloss Signature ab 349 €, White-Gloss Ceramic ab 899 €. Inhaber Lars Hägele, Arnistal 27, 72160 Horb am Neckar.",
          "Anfragen über den Konfigurator, telefonisch unter 0152 33540284 oder per WhatsApp. Unverbindlich, Endpreis nach Begutachtung, wenn der Zustand mehr verlangt.",
        ],
      },
    ],
  },
  {
    slug: "keramikversiegelung-lackvorbereitung-pflege",
    cardText: "Vom sauberen Lack bis zur ersten Schicht Keramik. Ein Blick auf die Arbeit dazwischen.",
    seoExcerpt:
      "Haftung entscheidet sich in der Vorbereitung. Aushärtezeit und Pflege nach Produktvorgaben. Start ab 899 Euro in Horb.",
    title: "Lackvorbereitung vor der Keramikversiegelung",
    excerpt:
      "Haftung entscheidet sich in der Vorbereitung. Aushärtezeit und Pflege nach Produktvorgaben. Start ab 899 € in Horb.",
    date: "2026-02-20",
    image: "/media/keramik.webp",
    minutes: 6,
    sections: [
      {
        heading: "Warum die Lackvorbereitung wichtig ist",
        paragraphs: [
          "Keramik verbindet sich mit sauberem, gleichmäßigem Klarlack. Deshalb gehört mehrstufige Korrektur ins Paket White-Gloss Ceramic ab 899 €, nicht nur das Auftragen der Schicht.",
          `Rechne mit rund zwei Tagen. Glas- und Felgenversiegelung sowie Lederpflege sind enthalten. ${pickupKeramikNote()}.`,
          "Erzähl uns vor dem Termin, ob du den Lack schon hast polieren oder beschichten lassen. Auch eine einzelne nachlackierte Tür ist eine hilfreiche Information. So können wir bei der Begutachtung gleich die betroffene Fläche mit dem benachbarten Bauteil vergleichen.",
        ],
      },
      {
        heading: "Vom gereinigten Lack zur Beschichtung",
        paragraphs: [
          "Beim Blick über die Haube kann ein Auto sauber aussehen und im Prüflicht trotzdem feine Waschkratzer zeigen. Genau deshalb kontrollieren wir die Fläche vor der Beschichtung noch einmal. Wenn ein tiefer Kratzer sichtbar bleibt, besprechen wir das mit dir. Die transparente Keramik deckt ihn später nicht ab.",
          "Vor der Politur werden haftende Ablagerungen entfernt. Anschließend werden Lackzustand und Schichtstärke geprüft. Die Korrektur richtet sich danach, wie viel Material sicher bearbeitet werden kann; tiefe Schäden werden nicht durch zusätzlichen Abtrag erzwungen.",
          "Nach der Korrektur wird die Oberfläche rückstandsfrei entfettet. Erst auf dem vorbereiteten Lack wird die Keramik nach Produktvorgaben aufgetragen und geschützt ausgehärtet. Die Pflege nach der Übergabe behandelt der separate Pflegeratgeber.",
        ],
      },
    ],
  },
];

export function getArticle(slug: string) {
  return articles.find((a) => a.slug === slug);
}
