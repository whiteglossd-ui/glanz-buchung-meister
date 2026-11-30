import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { EditorialLayout } from "@/components/editorial-layout";
import { ctaPrimary } from "@/components/ui";
import { packages, site } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { withJsonLd } from "@/lib/seo-head";
import { servicePath } from "@/lib/service-seo";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { money } from "@/lib/utils";

const PATH = "/polsterreinigung";

export const Route = createFileRoute("/polsterreinigung")({
  head: () =>
    withJsonLd(
      pageHead({
        title: `Polsterreinigung Auto in Horb am Neckar & Freudenstadt | ${site.name}`,
        description:
          "Polsterreinigung Auto Horb am Neckar: textile Tiefenreinigung von Sitzen & Teppichen im Paket Signature ab 349 €. Hol- & Bringservice. Jetzt anfragen!",
        path: PATH,
      }),
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Service",
            "@id": `${site.origin}${PATH}#service`,
            name: "Polsterreinigung (textile Tiefenreinigung)",
            url: `${site.origin}${PATH}`,
            description:
              "Textile Tiefenreinigung von Autositzen, Teppichen und Kofferraumboden als Teil der Innenraumreinigung in Horb am Neckar.",
            provider: { "@type": "AutoRepair", "@id": `${site.origin}/#betrieb`, name: site.legalName },
            areaServed: [
              { "@type": "City", name: "Horb am Neckar" },
              { "@type": "City", name: "Loßburg" },
              { "@type": "City", name: "Freudenstadt" },
              { "@type": "AdministrativeArea", name: "Landkreis Freudenstadt" },
            ],
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
              { "@type": "ListItem", position: 2, name: "Leistungen", item: `${site.origin}/leistungen` },
              { "@type": "ListItem", position: 3, name: "Polsterreinigung", item: `${site.origin}${PATH}` },
            ],
          },
        ],
      },
    ),
  component: PolsterPage,
});

function PolsterPage() {
  const signature = packages.find((p) => p.id === "premium")!;
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="leder"
        alt="Gepflegte Autositze nach der Polster- und Innenraumreinigung in Horb am Neckar"
        kicker="Leistung"
        title="Polsterreinigung für dein Auto in Horb am Neckar"
        lead="Textile Tiefenreinigung von Sitzen, Teppichen und Kofferraum – materialschonend, ohne Chemie-Rückstände, in unserer Werkstatt in Horb."
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Leistungen", to: "/leistungen" },
          { label: "Polsterreinigung" },
        ]}
        actions={
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} search={{ leistung: "innenraumreinigung" }} className={ctaPrimary}>
            Termin anfragen
          </Link>
        }
      />
      <EditorialLayout links={[
        { id: "umfang", label: "Was gereinigt wird" },
        { id: "ablauf", label: "Ablauf & Dauer" },
        { id: "preise", label: "Preise" },
        { id: "pflege", label: "Pflege danach" },
        { id: "cta", label: "Termin anfragen" },
      ]}>
        <h2 id="umfang" className="mb-5 font-display text-2xl">Was gereinigt wird</h2>
        <div className="space-y-4 text-muted leading-relaxed">
          <p>
            Zur Polsterreinigung gehören bei uns alle textilen Flächen im Fahrzeug: Sitze und
            Rückenlehnen, Kopfstützen, Teppiche im Fußraum, der Kofferraumboden und – auf Wunsch –
            der Dachhimmel. Wir arbeiten mit einem Sprühextraktionsverfahren: Das Reinigungsmittel
            wird aufgetragen, einwirken gelassen und samt Schmutz, Flecken und Allergenen wieder
            abgesaugt. So verschwinden auch ältere Verschmutzungen wie verschüttete Getränke,
            Make-up oder Schuhabrieb, soweit das Material es zulässt.
          </p>
          <p>
            Gegen Tierhaare bieten wir die Tierhaarentfernung als Zusatzleistung ab 99 € an, gegen
            hartnäckige Gerüche die Ozonbehandlung ab 99 €. Leder und Alcantara reinigen wir nicht im
            Textil-Verfahren, sondern materialgerecht mit Spezialpflege – siehe{" "}
            <Link to={servicePath("lederpflege") as never} className="underline underline-offset-4">
              Lederpflege in Horb am Neckar
            </Link>
            .
          </p>
        </div>
        <h2 id="ablauf" className="mt-12 font-display text-2xl">Ablauf & Dauer</h2>
        <div className="mt-4 space-y-4 text-muted leading-relaxed">
          <p>
            Die Polsterreinigung ist Teil unseres Pakets White-Gloss Signature (ab{" "}
            {money(signature.price)}&nbsp;€ inkl. MwSt., Dauer ca. {signature.duration.replace(/\.$/, "")}):
            Dort reinigen wir Sitze und Teppiche in der Tiefe, während das Paket Classic (ab 149 €,
            ca. 3 Std.) das Saugen und Abwischen der Oberflächen umfasst. Vor Beginn schauen wir uns
            die betroffenen Stellen gemeinsam an – gern auch anhand deiner Fotos – und sagen dir
            ehrlich, welche Flecken sich vollständig entfernen lassen.
          </p>
          <p>
            Nach der Reinigung muss das Fahrzeug trocknen; bei normaler Witterung ist der Innenraum
            nach wenigen Stunden wieder nutzbar. Im Paket Ceramic (ab 899 €, ca. 2 Tage) ist die
            Innenraumpflege inklusive Tiefenimprägnierung enthalten.
          </p>
        </div>
        <h2 id="preise" className="mt-12 font-display text-2xl">Preise</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {[
            ["Polsterreinigung als Teil von White-Gloss Signature", `ab ${money(signature.price)} € inkl. MwSt.`],
            ["Zusatz: Tierhaarentfernung", "ab 99 €"],
            ["Zusatz: Ozonbehandlung gegen Gerüche", "ab 99 €"],
            ["Zusatz: Dachhimmelreinigung (nach Materialprüfung)", "ab 139 €"],
          ].map(([name, price]) => (
            <li key={name} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
              <span className="text-fg">{name}</span>
              <span className="whitespace-nowrap font-display tabular-nums">{price}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Fahrzeugklasse (Kompakt, SUV/Limousine, Transporter) und Zustand bestimmen den Endpreis –
          den verbindlichen Preis nennen wir vor Beginn. Alle Preise inkl. 19 % MwSt.
        </p>
        <h2 id="pflege" className="mt-12 font-display text-2xl">Pflege danach</h2>
        <p className="mt-4 leading-relaxed text-muted">
          Nach der Polsterreinigung saugst du den Innenraum alle paar Monate, wischst Kunststoff mit
          einem feuchten Tuch ab und behandelst neue Flecken sofort mit kaltem Wasser und einem
          Mikrofasertuch – nie reiben, immer tupfen. Alle 6–12 Monate lohnt sich eine erneute
          Tiefenreinigung, besonders bei Kindern oder Hund im Auto.
        </p>
        <section id="cta" className="mt-12 border border-line bg-surface p-5 sm:p-6" aria-labelledby="polster-cta-heading">
          <h2 id="polster-cta-heading" className="font-display text-2xl tracking-tight">
            Polsterreinigung in Horb am Neckar anfragen
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Schick uns 2–3 Fotos deiner Sitze und Teppiche – wir schätzen den Aufwand ein und bestätigen
            dir den Preis für dein Paket. Hol- und Bringservice aus Horb, Freudenstadt und über 20
            weiteren Orten inklusive.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} search={{ leistung: "innenraumreinigung" }} className={ctaPrimary}>
              Termin anfragen
            </Link>
            <Link to={servicePath("innenraumreinigung") as never} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
              Alle Leistungen der Innenraumreinigung
            </Link>
            <Link to="/preise" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
              Pakete & Preise
            </Link>
            <a href={site.phoneHref} className="inline-flex min-h-11 items-center text-sm text-fg underline-offset-4 hover:underline">
              Anrufen: {site.phoneDisplay}
            </a>
          </div>
        </section>
      </EditorialLayout>
    </main>
  );
}
