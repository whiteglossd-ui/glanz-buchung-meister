import { businessProfile } from "@/lib/page-schema";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { EditorialLayout } from "@/components/editorial-layout";
import { serializeJsonLd } from "@/lib/json-ld";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ServiceDetail } from "@/components/service-detail";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { luxuryPhoto } from "@/data/service-directory";
import { absUrl, pageHead } from "@/lib/seo";

/**
 * Dieselben professionellen Kundenfotos wie in der Startseiten-Galerie
 * (public/media/dark/customer-selection, kennzeichenfrei, freigegeben).
 */
const luxuryPhotos = [
  {
    id: "own-01",
    width: 999,
    title: "Lack nach der Außenaufbereitung",
    alt: "Schwarze Mercedes S-Klasse schräg von vorn mit spiegelndem Lack in der Werkstatt",
    position: "50% 45%",
  },
  {
    id: "own-03",
    width: 1148,
    title: "Fahrersitz und Fußraum",
    alt: "Heller Fahrersitz, Lenkrad und Fußraum einer Mercedes S-Klasse bei geöffneter Tür",
    position: "50% 50%",
  },
  {
    id: "own-07",
    width: 1148,
    title: "Lederpflege beim S-Klasse Coupé",
    alt: "Heller gesteppter Ledersitz und Türverkleidung im Mercedes S-Klasse Coupé",
    position: "50% 50%",
  },
].map((photo) => {
  const base = `/media/dark/customer-selection/${photo.id}`;
  return {
    ...photo,
    height: Math.round((photo.width * 4) / 3),
    src: `${base}-800.webp`,
    srcSet: `${base}-480.webp 480w, ${base}-800.webp 800w, ${base}-full.webp ${photo.width}w`,
  };
});

const DESCRIPTION =
  "Aufbereitung für Luxusfahrzeuge und Luxus-Sportwagen ab ca. 100.000 € sowie Oldtimer in Horb am Neckar. Angebot nach persönlicher Begutachtung.";

export const Route = createFileRoute("/luxusfahrzeuge")({
  component: LuxuryPage,
  head: () =>
    pageHead({
      title: `Aufbereitung für Luxusfahrzeuge | ${site.name}`,
      description: DESCRIPTION,
      path: "/luxusfahrzeuge",
      image: luxuryPhoto.src,
      ...sandboxHeroPreload("/luxusfahrzeuge"),
    }),
});

function LuxuryPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Individuelle Aufbereitung für Luxusfahrzeuge und Oldtimer",
    description: DESCRIPTION,
    url: absUrl("/luxusfahrzeuge"),
    image: absUrl(luxuryPhoto.src),
    provider: businessProfile(),
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <PageHero
        src={luxuryPhoto.src}
        alt="Schwarze Mercedes S-Klasse mit spiegelnder Lackfläche und gereinigten Felgen"
        kicker="Luxusfahrzeuge"
        title="Aufbereitung für Luxusfahrzeuge, Oldtimer und Sammlerfahrzeuge"
        lead="Wir besprechen deine Wünsche am Telefon und erstellen nach der Begutachtung ein individuelles Angebot. Das gilt für Fahrzeuge ab etwa 100.000 € und für jeden Oldtimer."
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Luxusfahrzeuge" },
        ]}
        actions={
          <div className="flex flex-wrap gap-3">
            <a href={site.phoneHref} className={ctaPrimary}>
              Persönlich anrufen
            </a>
            <a href={site.whatsapp} className={ctaGhost} target="_blank" rel="noopener noreferrer">
              Per WhatsApp schreiben
            </a>
          </div>
        }
      />
      <EditorialLayout links={[
        { id: "beratung", label: "Beratung und Ablauf" },
        { id: "oldtimer", label: "Oldtimer" },
        { id: "diskretion", label: "Persönliche Abstimmung" },
        { id: "motive", label: "Aus der Werkstatt" },
      ]}>
        <h2 id="beratung" className="mb-5 font-display text-2xl">Beratung und Ablauf</h2>
        <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {[
            [
              "Anrufen oder schreiben",
              "Erzähl uns, wie du dein Fahrzeug nutzt und welche Stellen dir besonders wichtig sind.",
            ],
            [
              "Fahrzeug begutachten",
              "Wir prüfen Lack, Karosserie und Leder mit dir in Horb oder nach Absprache bei dir vor Ort.",
            ],
            [
              "Umfang festlegen",
              "Wir erklären, was sich schonend bearbeiten lässt. Anschließend bekommst du ein Angebot mit Festpreis und Zeitrahmen.",
            ],
            [
              "Fahrzeug pflegen",
              "Wir reinigen und schützen die Oberflächen passend zum Material und besprechen anschließend die weitere Pflege mit dir.",
            ],
          ].map(([t, d], i) => (
            <li key={t} className="border-t border-line pt-8">
              <p aria-hidden="true" className="font-display text-2xl text-subtle">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 font-display text-2xl tracking-tight">{t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
        <h2 id="oldtimer" className="mt-14 font-display text-2xl">Oldtimer</h2>
        <p className="mt-5 text-muted">
          Autos ab 30 Jahren sehen wir uns immer persönlich an, egal was sie wert sind. Alter Lack kann dünn oder nachlackiert sein.
          Deshalb messen wir zuerst die Lackdicke und prüfen Leder, Stoffe und Zierteile. Dann besprechen wir mit dir, was wir
          aufarbeiten und welche Spuren bleiben. Den Preis bekommst du nach der Begutachtung.
        </p>
        <h2 id="diskretion" className="mt-14 font-display text-2xl">Persönliche Abstimmung</h2>
        <p className="mt-5 text-muted">
          Diese Aufbereitung vereinbaren wir ausschließlich persönlich. Im Online-Konfigurator findest du dafür kein Standardpaket. Auf Wunsch stimmen wir auch den{" "}
          <Link className="underline underline-offset-4" to="/abholservice">Hol- und Bringservice</Link>{" "}
          und die Fahrtkosten mit dir ab.
        </p>
        <ServiceDetail title="Welche Pflegeprodukte kommen infrage?">
          <p>Je nach Lack und Nutzung kommt zum Beispiel ein Wachs von Swissvax infrage. Welche Pflege der gewählte Schutz braucht, zeigen wir dir bei der Übergabe.</p>
        </ServiceDetail>
        <a href={site.phoneHref} className={`${ctaPrimary} mt-10`}>
          Persönlich anrufen · {site.phoneDisplay}
        </a>
      </EditorialLayout>

      <section id="motive" className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <p className="kicker">Aus der Werkstatt</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl tracking-tight sm:text-5xl">
            Lack und Leder der Mercedes S-Klasse
          </h2>
          <p className="mt-5 max-w-xl text-muted">
            Fotos zeigen wir nur mit ausdrücklicher Freigabe und ohne sichtbares Kennzeichen.
          </p>
          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {luxuryPhotos.map((photo, index) => (
              <figure key={photo.id} className={index === 0 ? "col-span-2 sm:col-span-1" : undefined}>
                <img
                  src={photo.src}
                  srcSet={photo.srcSet}
                  sizes={index === 0 ? "(min-width: 640px) 33vw, 100vw" : "(min-width: 640px) 33vw, 50vw"}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  decoding="async"
                  className={`${index === 0 ? "aspect-[4/3] sm:aspect-[3/4]" : "aspect-[3/4]"} w-full object-cover outline outline-1 -outline-offset-1 outline-white/10`}
                  style={{ objectPosition: photo.position }}
                />
                <figcaption className="mt-2 text-xs text-muted">{photo.title}</figcaption>
              </figure>
            ))}
          </div>
          <Link to="/galerie" className={`${ctaGhost} mt-8`}>Weitere Ergebnisse ansehen</Link>
        </div>
      </section>
    </main>
  );
}
