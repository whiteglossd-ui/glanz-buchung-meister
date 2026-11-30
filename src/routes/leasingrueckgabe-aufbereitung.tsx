import { createFileRoute } from "@tanstack/react-router";
import { ServicePage, serviceRouteOptions } from "@/components/service-page";

export const Route = createFileRoute("/leasingrueckgabe-aufbereitung")({
  ...serviceRouteOptions("leasingrueckgabe", "/leasingrueckgabe-aufbereitung"),
  component: Page,
});

function Page() {
  const data = Route.useLoaderData();
  const { ort } = Route.useSearch();
  return <ServicePage {...data} path="/leasingrueckgabe-aufbereitung" ort={ort} />;
}
