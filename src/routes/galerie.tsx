import { heroText } from "@/components/hero-text";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CustomerPhotoGallery } from "@/components/customer-photo-gallery";
import { CustomerProjectStory } from "@/components/customer-project-story";
import { PageHero } from "@/components/page-hero";
import { SbSection } from "@/components/sb-section";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BeforeAfterSlider, sectionComparisonSizes } from "@/components/before-after-slider";
import { Shot } from "@/components/media";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { customerPhotos } from "@/data/customer-photos";
import { site } from "@/data/site";
import { serializeJsonLd } from "@/lib/json-ld";
import { pageHead } from "@/lib/seo";
import { CustomerVideoGallery } from "@/components/customer-video-gallery";
import { customerVideos } from "@/data/customer-videos";
import { WebsiteStudioContent } from "@/components/website-studio-content";
import { loadPublicStudioDocument } from "@/lib/studio-public.functions";
import { studioGalleryPhotos, studioHero, studioMetadata } from "@/lib/studio-public";

const coverSizes = "(min-width: 1000px) 760px, 92vw";

function coverSources(id: string) {
  return customerPhotos.find((photo) => id === `static:${photo.id}`)?.srcSet;
}

export const Route = createFileRoute("/galerie")({
  component: GaleriePage,
  loader: () => loadPublicStudioDocument("gallery"),
  head: ({ loaderData }) => {
    const hero = studioHero(loaderData);
    return pageHead({
      ...studioMetadata(loaderData, {
        title: `Fahrzeugpflege in Horb: Bilder | ${site.name}`,
        description:
          "Schau dir Kundenfahrzeuge von White-Gloss Detailing an. Fotos und Videos zeigen den Innenraum, den Lack und das Ergebnis nach der Aufbereitung.",
      }),
      path: "/galerie",
      image: hero?.src ?? "/media/atelier-1200.webp",
      ...sandboxHeroPreload("/galerie"),
    });
  },
});

function GaleriePage() {
  const document = Route.useLoaderData();
  const hero = studioHero(document);
  const photos = studioGalleryPhotos(document);
  return (
    <main id="main-content" tabIndex={-1} data-gallery="curated">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
              { "@type": "ListItem", position: 2, name: "Ergebnisse", item: `${site.origin}/galerie` },
            ],
          }),
        }}
      />
      <PageHero
        kicker="White-Gloss Detailing · Kundenfahrzeuge"
        title={document?.content.title.trim() || "Ergebnisse aus unserer Werkstatt"}
        lead={document?.content.lead.trim() || "Vergleiche den Lack vor und nach der Politur oder schau dir an, wie Sitze, Felgen und Karosserie nach der Aufbereitung aussehen."}
        alt=""
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Ergebnisse" }]}
        actions={
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Termin anfragen
          </Link>
        }
      />
      <SbSection>
        <figure className="gallery-cover">
          {hero ? (
            <img
              src={hero.src}
              srcSet={coverSources(hero.id)}
              sizes={coverSizes}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
              loading="eager"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <Shot name="atelier" alt="Aufbereiteter schwarzer BMW im Seitenprofil vor der Werkstatt" eager framed={false} sizes={coverSizes} />
          )}
          <figcaption><span>{hero ? hero.caption : "BMW · Außenaufbereitung"}</span><span>White-Gloss Detailing · Horb am Neckar</span></figcaption>
        </figure>
      </SbSection>
      <SbSection wide title="Vor und nach der Politur.">
        <p>Links siehst du die Waschkratzer im Prüflicht. Rechts spiegelt sich nach der Politur die Holzfassade im Lack. Die Aufnahmen zeigen denselben Lack bei unterschiedlichem Licht.</p>
        <div className="sb-cta">
          <Link to="/leistungen/$slug" params={{ slug: "lackkorrektur" }} className={ctaGhost}>
            So läuft die Lackkorrektur ab
          </Link>
        </div>
        <div className="gallery-comparison section-comparison">
          <BeforeAfterSlider
            afterAlt="Polierter dunkler Lack mit Spiegelung der Holzfassade im Tageslicht"
            instruction="Griff ziehen oder mit den Pfeiltasten bewegen"
            caption=""
            sizes={sectionComparisonSizes}
          />
        </div>
      </SbSection>
      <CustomerProjectStory />
      <SbSection id="kundenbilder" wide kicker="Kundenaufträge" title="Fotos nach Fahrzeug und Arbeit">
        <p>
          Wähle ein Fahrzeug oder sieh dir die Aufnahmen zu{" "}
          <Link to="/leistungen/$slug" params={{ slug: "lackkorrektur" }} className="underline underline-offset-4">
            Lackkorrektur
          </Link>
          {" "}und{" "}
          <Link to="/leistungen/$slug" params={{ slug: "innenraumreinigung" }} className="underline underline-offset-4">
            {heroText("Innenraumreinigung")}
          </Link>{" "}
          an.
        </p>
        {document && <WebsiteStudioContent content={document.content} assets={document.assets} headingLevel={1} showIntro={false} showHero={false} showImages={false} />}
        <CustomerPhotoGallery key={document ? `${document.revisionId}:${photos?.map((photo) => photo.id).join(",")}` : "catalog"} photos={photos} />
        <p className="sb-note">Originalaufnahmen, mit Zustimmung veröffentlicht. Sichtbare Kennzeichen wurden unkenntlich gemacht.</p>
      </SbSection>
      <SbSection id="kundenbeispiele" kicker="Kundenvideos" title="Glas, Lack und Innenraum im Film">
        <p>
          Im Film erkennst du, wie Wasser nach der Versiegelung abperlt. Mehr erfährst du bei der{" "}
          <Link to="/leistungen/$slug" params={{ slug: "keramikversiegelung" }} className="underline underline-offset-4">
            {heroText("Keramikversiegelung")}
          </Link>{" "}
          und der{" "}
          <Link to="/leistungen/$slug" params={{ slug: "innenraumreinigung" }} className="underline underline-offset-4">
            {heroText("Innenraumreinigung")}
          </Link>.
        </p>
        <CustomerVideoGallery videos={customerVideos} />
        <p className="sb-note">Freigegebene Originalvideos. Ohne Ton und ohne sichtbare Kennzeichen.</p>
      </SbSection>
    </main>
  );
}

