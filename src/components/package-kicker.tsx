import { Link } from "@tanstack/react-router";
import { heroText } from "@/components/hero-text";

export function PackageKicker({ text }: { text: string }) {
  const label = "ideal zur Leasingrückgabe";
  if (!text.endsWith(label)) return heroText(text);

  return (
    <>
      {heroText(text.slice(0, -label.length))}
      <Link
        to="/leistungen/$slug"
        params={{ slug: "leasingrueckgabe" }}
        className="underline underline-offset-4 hover:text-fg"
      >
        {heroText(label)}
      </Link>
    </>
  );
}
