import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceRouteOptions } from "@/components/service-page";

export const Route = createFileRoute("/innenraumreinigung")({
  ...serviceRouteOptions("innenraumreinigung", "/innenraumreinigung"),
  component: Page,
});

function Page() {
  const data = Route.useLoaderData();
  const { ort } = Route.useSearch();
  return <ServicePage {...data} path="/innenraumreinigung" ort={ort} />;
}
