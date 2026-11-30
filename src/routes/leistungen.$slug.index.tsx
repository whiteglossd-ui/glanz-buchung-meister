import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { services, site } from "@/data/site";
import { parseBookingSelection } from "@/lib/booking-selection";
import { pageHead } from "@/lib/seo";
import { withJsonLd } from "@/lib/seo-head";
import { consolidatedServices } from "@/lib/seo-policy";
import { serviceCanonicalPaths, servicePageJsonLd, servicePath } from "@/lib/service-seo";
import { ServicePage } from "@/components/service-page";
import { articleNavigation } from "@/lib/article-navigation";
import { loadPublicStudioDocument } from "@/lib/studio-public.functions";
import { studioHero, studioMetadata } from "@/lib/studio-public";

export const Route = createFileRoute("/leistungen/$slug/")({
  component: ServiceRoutePage,
  validateSearch: (search: Record<string, unknown>): { ort?: string } => {
    const { ort } = parseBookingSelection(search);
    return ort ? { ort } : {};
  },
  loader: async ({ params }) => {
    const service = services.find((s) => s.slug === params.slug);
    if (!service) throw notFound();
    if (Object.hasOwn(consolidatedServices, service.slug)) {
      throw redirect({ href: consolidatedServices[service.slug], statusCode: 301 });
    }
    if (Object.hasOwn(serviceCanonicalPaths, service.slug)) {
      // Kanonische Adresse ist die Top-Level-Seite, z. B. /keramikversiegelung.
      throw redirect({ href: servicePath(service.slug), statusCode: 301 });
    }
    const [document, guides] = await Promise.all([
      loadPublicStudioDocument(`service:${service.slug}`),
      service.pendingApproval ? [] : import("@/data/ratgeber").then(({ articles }) =>
        articles
          .filter((article) => articleNavigation[article.slug]?.service === service.slug)
          .slice(0, 3)
          .map(({ slug, title }) => ({ slug, title })),
      ),
    ]);
    return { service, document, guides };
  },
  head: ({ loaderData }) => {
    const service = loaderData?.service;
    const path = `/leistungen/${service?.slug ?? ""}`;
    const meta = studioMetadata(loaderData?.document, {
      title: service?.metaTitle ?? site.name,
      description: service?.description ?? "",
    });
    return withJsonLd(
      pageHead({
        ...meta,
        path,
        ...(studioHero(loaderData?.document)
          ? { preloadImage: studioHero(loaderData?.document)?.src }
          : {}),
      }),
      service
        ? servicePageJsonLd(service, path, meta.description)
        : undefined,
    );
  },
});

function ServiceRoutePage() {
  const { service, document, guides } = Route.useLoaderData();
  const { ort } = Route.useSearch();
  return (
    <ServicePage
      service={service}
      document={document}
      guides={guides}
      path={`/leistungen/${service.slug}`}
      ort={ort}
    />
  );
}
