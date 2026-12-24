import { createServerFn } from "@tanstack/react-start";
import type { Messwert } from "./website-ki.server";

const FOTO_MAX_ZEICHEN = 2_000_000;

/** Frage an die Hilfe. Antwortet nur mit Fragen und Antworten, die auch auf /faq stehen. Die Frage wird nicht gespeichert. */
export const frageHilfe = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const frage = (input as { frage?: unknown } | null)?.frage;
    if (typeof frage !== "string" || !frage.trim() || frage.length > 300) throw new Error("Bitte stelle eine kurze Frage mit höchstens 300 Zeichen.");
    return { frage };
  })
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertSameSiteRequest();
    assertPublicPostLimit("hilfe", 20);
    const { websiteKi } = await import("./website-ki.server");
    const { faqGruppen } = await import("@/data/faq-gruppen");
    const liste = faqGruppen().flatMap((gruppe) => gruppe.items.map(({ q, a }) => ({ q, a })));
    return websiteKi().frage(data.frage, liste);
  });

/** Schalter für die Seite: Hilfe an, KI-Auswahl an, Fotoerkennung an. */
export const holeKiStand = createServerFn({ method: "GET" }).handler(async () => (await import("./website-ki.server")).websiteKi().aktuell());

/** Auto auf einem Foto erkennen. Nur wenn Lars die Fotoerkennung im Panel eingeschaltet hat. Das Foto wird nicht gespeichert. */
export const erkenneFoto = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const { bild, zustimmung } = (input ?? {}) as { bild?: unknown; zustimmung?: unknown };
    if (zustimmung !== true) throw new Error("Bitte stimme der Erkennung zu.");
    if (typeof bild !== "string" || bild.length > FOTO_MAX_ZEICHEN || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(bild)) throw new Error("Bitte wähle ein Foto im Format JPEG.");
    return { bild };
  })
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertSameSiteRequest();
    assertPublicPostLimit("foto-erkennung", 5);
    return (await import("./website-ki.server")).websiteKi().foto(data.bild, "image/jpeg");
  });

const VOM_BROWSER: readonly Messwert[] = ["besuch", "konfigurator_start", "konfigurator_uebersicht"];
/** Zählt nur eine Summe je Tag. Keine Cookies, keine Kennung, keine Adresse. */
export const zaehleBesuch = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const was = (input as { was?: Messwert } | null)?.was;
    if (!was || !VOM_BROWSER.includes(was)) throw new Error("Unbekannter Zähler.");
    return { was };
  })
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertSameSiteRequest();
    assertPublicPostLimit("messung", 30);
    (await import("./website-ki.server")).websiteKi().zaehle(data.was);
  });
