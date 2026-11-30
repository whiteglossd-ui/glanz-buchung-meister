import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceRouteOptions } from "@/components/service-page";

export const Route = createFileRoute("/lackpolitur-lackkorrektur")({
  ...serviceRouteOptions("lackkorrektur", "/lackpolitur-lackkorrektur"),
  component: Page,
});

function Page() {
  const data = Route.useLoaderData();
  const { ort } = Route.useSearch();
  return <ServicePage {...data} path="/lackpolitur-lackkorrektur" ort={ort} />;
}
