import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceRouteOptions } from "@/components/service-page";

export const Route = createFileRoute("/lederpflege")({
  ...serviceRouteOptions("lederpflege", "/lederpflege"),
  component: Page,
});

function Page() {
  const data = Route.useLoaderData();
  const { ort } = Route.useSearch();
  return <ServicePage {...data} path="/lederpflege" ort={ort} />;
}
