import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { packageSlug } from "../data/site.ts";
import {
  DEFAULT_META_PIXEL_ID,
  META_PACKAGE_SLUGS,
  META_PIXEL_SCRIPT,
  __resetMetaPixelStateForTests,
  isMetaPixelLoaded,
  loadMetaPixel,
  metaPixelPathAllowed,
  pauseMetaPixel,
  queueMetaLead,
  resolveMetaPixelId,
  stopMetaPixel,
  syncMetaPixelRoute,
  trackMetaContact,
  trackMetaPackageView,
} from "./metaPixel.ts";

/**
 * Lars-Entscheidung Meta (22.12.2026): Pixel erst nach Einwilligung, keine
 * Cookies davor, PageView/ViewContent/Lead/Contact, kein Advanced Matching.
 * Der Fake-Browser zeichnet jedes angehängte Skript, jeden fbq-Aufruf und
 * jede Cookie-Schreibung auf. fbevents.js wird nie wirklich geladen.
 */
function installFakeBrowser(options: { consent?: string | null; hostname?: string; pathname?: string } = {}) {
  const appendedScripts: { src: string; async: boolean }[] = [];
  const cookieWrites: string[] = [];
  const removedKeys: string[] = [];
  const storage = new Map<string, string>();
  const consent = options.consent === undefined ? "accepted" : options.consent;
  if (consent) storage.set("wg-consent", consent);
  storage.set("lastExternalReferrer", "x");

  const fakeDocument = {
    get cookie() {
      return "_fbp=fb.1.1.1; _fbc=fb.1.1.abc; _ga=GA1; other=1";
    },
    set cookie(value: string) {
      cookieWrites.push(value);
    },
    createElement: (tag: string) => {
      assert.equal(tag, "script");
      return { src: "", async: false } as unknown as HTMLScriptElement;
    },
    head: {
      appendChild: (el: { src: string; async: boolean }) => {
        appendedScripts.push({ src: el.src, async: el.async });
      },
    },
  };
  const fakeWindow: Record<string, unknown> & { location: { hostname: string; pathname: string } } = {
    location: { hostname: options.hostname ?? "white-gloss.de", pathname: options.pathname ?? "/" },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      removeItem: (key: string) => {
        removedKeys.push(key);
        storage.delete(key);
      },
    },
  };
  (globalThis as { window?: unknown }).window = fakeWindow;
  (globalThis as { document?: unknown }).document = fakeDocument;

  const calls = () => {
    const fbq = fakeWindow.fbq as { queue?: ArrayLike<unknown>[] } | undefined;
    return (fbq?.queue ?? []).map((entry) => Array.from(entry));
  };
  return { appendedScripts, cookieWrites, removedKeys, storage, fakeWindow, calls };
}

function uninstallFakeBrowser() {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { document?: unknown }).document;
  __resetMetaPixelStateForTests();
}

describe("Meta Pixel: Laden nur nach Einwilligung", () => {
  afterEach(uninstallFakeBrowser);

  it("lädt ohne oder mit abgelehnter Einwilligung nichts und setzt kein Cookie", () => {
    for (const consent of [null, "rejected"]) {
      const browser = installFakeBrowser({ consent });
      assert.equal(loadMetaPixel(), false);
      assert.equal(browser.appendedScripts.length, 0);
      assert.equal(browser.fakeWindow.fbq, undefined);
      assert.equal(browser.cookieWrites.length, 0);
      assert.equal(isMetaPixelLoaded(), false);
      uninstallFakeBrowser();
    }
  });

  it("lädt nur auf white-gloss.de und www.white-gloss.de: keine Test-Events aus Vorschau, CI oder lokal", () => {
    for (const hostname of ["localhost", "127.0.0.1", "panel.white-gloss.de", "white-gloss.de.example.com", "preview.white-gloss.de"]) {
      const browser = installFakeBrowser({ hostname });
      assert.equal(loadMetaPixel(), false, hostname);
      assert.equal(browser.appendedScripts.length, 0, hostname);
      assert.equal(browser.fakeWindow.fbq, undefined, hostname);
      uninstallFakeBrowser();
    }
    for (const hostname of ["white-gloss.de", "www.white-gloss.de"]) {
      const browser = installFakeBrowser({ hostname });
      assert.equal(loadMetaPixel(), true, hostname);
      assert.equal(browser.appendedScripts.length, 1, hostname);
      uninstallFakeBrowser();
    }
  });

  it("lädt das Skript einmal mit Datensatz-ID, ohne Advanced Matching und ohne automatische Klick-Daten", () => {
    const browser = installFakeBrowser();
    assert.equal(loadMetaPixel(), true);
    assert.equal(loadMetaPixel(), true);
    assert.deepEqual(browser.appendedScripts, [{ src: META_PIXEL_SCRIPT, async: true }]);
    assert.equal(META_PIXEL_SCRIPT, "https://connect.facebook.net/en_US/fbevents.js");
    assert.equal(DEFAULT_META_PIXEL_ID, "1057840383604376");
    assert.deepEqual(browser.calls(), [
      ["set", "autoConfig", false, "1057840383604376"],
      ["init", "1057840383604376"],
      ["track", "PageView"],
    ]);
    const init = browser.calls().find((call) => call[0] === "init");
    assert.equal(init?.length, 2, "init ohne drittes Argument: kein Advanced Matching");
    // Metas eigene SPA-Seitenaufrufe bleiben an (disablePushState würde sie auf einen pro Sitzung begrenzen).
    assert.equal((browser.fakeWindow.fbq as { disablePushState?: boolean }).disablePushState, undefined);
    assert.equal(browser.cookieWrites.length, 0, "Die Website selbst schreibt kein Meta-Cookie");
  });

  it("lädt nicht auf Seiten mit Vorgangsnummer, Zugangsschlüssel oder Anmeldung", () => {
    for (const pathname of ["/auftragsstatus", "/danke", "/login", "/admin", "/admin/kunden"]) {
      assert.equal(metaPixelPathAllowed(pathname), false, pathname);
      const browser = installFakeBrowser({ pathname });
      assert.equal(loadMetaPixel(), false, pathname);
      assert.equal(browser.appendedScripts.length, 0, pathname);
      uninstallFakeBrowser();
    }
    for (const pathname of ["/", "/pakete/classic", "/kontakt", "/dankeschoen-gibt-es-nicht"]) {
      assert.equal(metaPixelPathAllowed(pathname), true, pathname);
    }
  });

  it("Schalter VITE_META_PIXEL_ID: aus schaltet ab, leer oder ungültig nimmt den Datensatz", () => {
    for (const off of ["off", "false", "0", "none"]) assert.equal(resolveMetaPixelId(off), null);
    assert.equal(resolveMetaPixelId(undefined), DEFAULT_META_PIXEL_ID);
    assert.equal(resolveMetaPixelId(""), DEFAULT_META_PIXEL_ID);
    assert.equal(resolveMetaPixelId("<script>fbq('init','1')</script>"), DEFAULT_META_PIXEL_ID);
    assert.equal(resolveMetaPixelId(" 123456789012345 "), "123456789012345");
    const browser = installFakeBrowser();
    assert.equal(loadMetaPixel({ pixelId: null }), false);
    assert.equal(browser.appendedScripts.length, 0);
  });
});

describe("Meta Pixel: Ereignisse", () => {
  afterEach(uninstallFakeBrowser);

  it("ViewContent auf Paketseiten, einmal je Aufruf, nie vor dem Laden", () => {
    assert.deepEqual([...META_PACKAGE_SLUGS].sort(), Object.values(packageSlug).sort());
    const browser = installFakeBrowser({ pathname: "/pakete/classic" });
    assert.equal(trackMetaPackageView("/pakete/classic"), false, "vor dem Laden nichts");
    assert.equal(loadMetaPixel(), true);
    assert.equal(trackMetaPackageView("/pakete/classic"), false, "kein Doppel nach dem Laden");
    browser.fakeWindow.location.pathname = "/";
    assert.equal(trackMetaPackageView("/"), false);
    browser.fakeWindow.location.pathname = "/pakete/classic/";
    assert.equal(trackMetaPackageView("/pakete/classic/"), true);
    browser.fakeWindow.location.pathname = "/pakete/signature";
    assert.equal(trackMetaPackageView("/pakete/signature"), true);
    assert.equal(trackMetaPackageView("/pakete/unbekannt"), false);
    assert.deepEqual(browser.calls().filter((call) => call[1] === "ViewContent"), [
      ["track", "ViewContent", { content_type: "product", content_ids: ["classic"], content_name: "classic" }],
      ["track", "ViewContent", { content_type: "product", content_ids: ["classic"], content_name: "classic" }],
      ["track", "ViewContent", { content_type: "product", content_ids: ["signature"], content_name: "signature" }],
    ]);
  });

  it("syncMetaPixelRoute lädt nach Wechsel von einer gesperrten auf eine freie Seite nach", () => {
    const browser = installFakeBrowser({ pathname: "/danke" });
    syncMetaPixelRoute("/danke");
    assert.equal(browser.appendedScripts.length, 0);
    browser.fakeWindow.location.pathname = "/pakete/ceramic";
    syncMetaPixelRoute("/pakete/ceramic");
    assert.equal(browser.appendedScripts.length, 1);
    assert.deepEqual(browser.calls().slice(-1), [
      ["track", "ViewContent", { content_type: "product", content_ids: ["ceramic"], content_name: "ceramic" }],
    ]);
  });

  it("Lead nur nach gespeicherter Anfrage (WG-Nummer), einmal, ohne Vorgangsnummer und ohne Kundendaten", () => {
    const browser = installFakeBrowser({ consent: null, pathname: "/kontakt" });
    queueMetaLead("WG-4711", "terminanfrage");
    for (const invalid of ["TEST-1a2b3c4d", "WG-12 x", "max@example.com", ""]) queueMetaLead(invalid, "terminanfrage");
    assert.equal(browser.appendedScripts.length, 0, "vor Einwilligung nichts");
    browser.storage.set("wg-consent", "accepted");
    assert.equal(loadMetaPixel(), true);
    queueMetaLead("WG-4711", "terminanfrage");
    queueMetaLead("WG-4712", "konfigurator");
    const leads = browser.calls().filter((call) => call[1] === "Lead");
    assert.deepEqual(leads, [
      ["track", "Lead", { content_category: "terminanfrage" }],
      ["track", "Lead", { content_category: "konfigurator" }],
    ]);
    assert.doesNotMatch(JSON.stringify(browser.calls()), /WG-|@|eventID|"em"|"ph"|"fn"|"ln"/);
  });

  it("Lead wird bei Ablehnung verworfen und auf gesperrten Seiten nicht gesendet", () => {
    const rejected = installFakeBrowser({ consent: "rejected" });
    queueMetaLead("WG-1", "fotoanfrage");
    rejected.storage.set("wg-consent", "accepted");
    assert.equal(loadMetaPixel(), true);
    assert.equal(rejected.calls().filter((call) => call[1] === "Lead").length, 0);
    uninstallFakeBrowser();

    const browser = installFakeBrowser({ pathname: "/kontakt" });
    assert.equal(loadMetaPixel(), true);
    browser.fakeWindow.location.pathname = "/danke";
    queueMetaLead("WG-2", "rundum-service");
    assert.equal(browser.calls().filter((call) => call[1] === "Lead").length, 0);
    browser.fakeWindow.location.pathname = "/";
    syncMetaPixelRoute("/");
    assert.deepEqual(browser.calls().filter((call) => call[1] === "Lead"), [
      ["track", "Lead", { content_category: "rundum-service" }],
    ]);
  });

  it("Contact nur für Telefon und WhatsApp, ohne Nummer oder Link, nur nach dem Laden", () => {
    const browser = installFakeBrowser({ pathname: "/kontakt" });
    assert.equal(trackMetaContact("phone"), false);
    assert.equal(loadMetaPixel(), true);
    assert.equal(trackMetaContact("phone"), true);
    assert.equal(trackMetaContact("whatsapp"), true);
    assert.deepEqual(browser.calls().filter((call) => call[1] === "Contact"), [
      ["track", "Contact", { content_category: "phone" }],
      ["track", "Contact", { content_category: "whatsapp" }],
    ]);
    browser.storage.set("wg-consent", "rejected");
    assert.equal(trackMetaContact("phone"), false);
  });

  it("ein werfendes fbq unterbricht weder Anfrage noch Link", () => {
    const browser = installFakeBrowser();
    assert.equal(loadMetaPixel(), true);
    browser.fakeWindow.fbq = () => {
      throw new Error("blocked");
    };
    assert.equal(trackMetaContact("whatsapp"), false);
    assert.doesNotThrow(() => queueMetaLead("WG-9", "terminanfrage"));
  });
});

describe("Meta Pixel: Pause vor Danke-Seite (Vorgangsnummer in der Adresse)", () => {
  afterEach(uninstallFakeBrowser);

  it("Lead geht vor der Pause raus, danach sperrt revoke Metas automatische PageViews für die Sitzung", () => {
    const browser = installFakeBrowser({ pathname: "/kontakt" });
    assert.equal(loadMetaPixel(), true);
    // fbevents.js ist geladen: Meta setzt callMethod, Aufrufe gehen direkt durch.
    const fbq = browser.fakeWindow.fbq as unknown as { callMethod?: (...args: unknown[]) => void; queue: unknown[][] };
    fbq.callMethod = (...args: unknown[]) => void fbq.queue.push(args);
    queueMetaLead("WG-77", "terminanfrage");
    pauseMetaPixel();
    const calls = browser.calls();
    const leadAt = calls.findIndex((call) => call[1] === "Lead");
    const revokeAt = calls.findIndex((call) => call[0] === "consent" && call[1] === "revoke");
    assert.ok(leadAt >= 0 && revokeAt > leadAt, "erst Lead, dann revoke");
    const before = calls.length;
    for (const pathname of ["/danke", "/", "/pakete/classic"]) {
      browser.fakeWindow.location.pathname = pathname;
      syncMetaPixelRoute(pathname);
    }
    assert.equal(trackMetaContact("phone"), false);
    assert.equal(trackMetaPackageView("/pakete/signature"), false);
    queueMetaLead("WG-78", "terminanfrage");
    assert.equal(loadMetaPixel(), false, "keine erneute Freigabe in derselben Sitzung");
    assert.equal(browser.calls().length, before, "nach der Pause kein einziger fbq-Aufruf mehr");
    assert.ok(!browser.calls().some((call) => call[0] === "consent" && call[1] === "grant"));
    pauseMetaPixel();
    assert.equal(browser.calls().length, before, "zweite Pause sendet kein zweites revoke");
  });

  it("fbevents.js noch nicht ausgeführt: Warteschlange wird verworfen, nichts erreicht Meta mit der Danke-Adresse", () => {
    const browser = installFakeBrowser({ pathname: "/kontakt" });
    assert.equal(loadMetaPixel(), true);
    queueMetaLead("WG-79", "terminanfrage");
    assert.ok(browser.calls().some((call) => call[1] === "Lead"));
    pauseMetaPixel();
    assert.deepEqual(browser.calls(), [], "init, PageView und Lead verworfen, bevor das Skript sie abarbeitet");
    browser.fakeWindow.location.pathname = "/danke";
    syncMetaPixelRoute("/danke");
    assert.deepEqual(browser.calls(), []);
  });

  it("ohne geladenes Pixel tut die Pause nichts", () => {
    const browser = installFakeBrowser({ consent: null });
    pauseMetaPixel();
    assert.equal(browser.fakeWindow.fbq, undefined);
    browser.storage.set("wg-consent", "accepted");
    assert.equal(loadMetaPixel(), true, "Pause vor dem Laden blockiert späteres Laden nicht");
  });

  it("Konfigurator pausiert vor der Navigation auf /danke, Seitenrahmen bei Links auf gesperrte Seiten", () => {
    const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
    assert.match(read("src/components/configurator.tsx"), /pauseMetaPixel\(\);\s*await navigate\(\{\s*to: "\/danke",/);
    assert.match(read("src/components/configurator.tsx"), /mask: \{ to: "\/danke", unmaskOnReload: true \}/);
    assert.match(read("src/components/site-chrome.tsx"), /url\.origin === window\.location\.origin && !metaPixelPathAllowed\(url\.pathname\)\) pauseMetaPixel\(\);/);
  });
});

describe("Meta Pixel: Widerruf", () => {
  afterEach(uninstallFakeBrowser);

  it("widerruft, schaltet fbq stumm, löscht _fbp/_fbc und Metas Speicherschlüssel, meldet Neuladen", () => {
    const browser = installFakeBrowser();
    assert.equal(loadMetaPixel(), true);
    const oldQueue = (browser.fakeWindow.fbq as { queue: ArrayLike<unknown>[] }).queue as ArrayLike<unknown>[] & unknown[];
    const before = oldQueue.length;
    assert.equal(stopMetaPixel(), true);
    assert.equal(oldQueue.length, before + 1);
    assert.deepEqual(Array.from(oldQueue[before]), ["consent", "revoke"]);
    assert.equal(typeof browser.fakeWindow.fbq, "function");
    assert.equal(isMetaPixelLoaded(), false);
    for (const name of ["_fbp", "_fbc"]) {
      assert.ok(browser.cookieWrites.some((write) => write.startsWith(`${name}=; Max-Age=0`)), name);
      assert.ok(browser.cookieWrites.some((write) => write.startsWith(`${name}=;`) && write.includes("Domain=white-gloss.de")), name);
    }
    assert.ok(!browser.cookieWrites.some((write) => write.startsWith("_ga=") || write.startsWith("other=")));
    assert.ok(browser.removedKeys.includes("lastExternalReferrer"));
    assert.equal(trackMetaContact("phone"), false);
    queueMetaLead("WG-5", "terminanfrage");
    (browser.fakeWindow.fbq as (...args: unknown[]) => void)("track", "Lead");
    assert.equal(oldQueue.length, before + 1, "nach dem Widerruf landet nichts mehr beim Pixel");
  });

  it("ohne geladenes Pixel kein Neuladen, alte Meta-Cookies werden trotzdem gelöscht", () => {
    const browser = installFakeBrowser({ consent: "rejected" });
    assert.equal(stopMetaPixel(), false);
    assert.ok(browser.cookieWrites.some((write) => write.startsWith("_fbp=; Max-Age=0")));
  });

});

describe("Meta Pixel: Anbindung im Code", () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

  it("Banner lädt nach Einwilligung und widerruft beide Dienste ohne Kurzschluss", () => {
    const banner = read("src/components/consent-banner.tsx");
    assert.match(banner, /loadMetaPixel\(\)/);
    assert.match(banner, /const google = stopGoogleTag\(\);\s*const meta = stopMetaPixel\(\);\s*if \(google \|\| meta\) window\.location\.reload\(\);/);
    assert.match(banner, /syncMetaPixelRoute\(pathname\)/);
    assert.match(banner, /Meta-Pixel/);
  });

  it("Contact nur bei Telefon/WhatsApp, Lead an allen erfolgreichen Anfragen", () => {
    const chrome = read("src/components/site-chrome.tsx");
    assert.match(chrome, /if \(channel === "phone" \|\| channel === "whatsapp"\) \{\s*trackContactClick\(channel, placement\);\s*trackMetaContact\(channel\);/);
    assert.match(chrome, /isMetaPixelLoaded\(\)\) window\.location\.reload\(\)/);
    assert.match(read("src/components/configurator.tsx"), /queueBookingConversion\(created\.reference\);\s*queueMetaLead\(created\.reference, "terminanfrage"\);/);
    assert.match(read("src/components/photo-inquiry.tsx"), /queueBookingConversion\(result\.reference\);\s*queueMetaLead\(result\.reference, "fotoanfrage"\);/);
    assert.match(read("src/components/rundum-service-form.tsx"), /queueBookingConversion\(saved\.reference\);\s*queueMetaLead\(saved\.reference, "rundum-service"\);/);
    assert.match(read("src/components/konfigurator-flow.tsx"), /queueBookingConversion\(r\.referenz\);\s*queueMetaLead\(r\.referenz, "konfigurator"\);/);
    const card = read("scripts/contact-card-consent.ts");
    assert.match(card, /loadMetaPixel\(\)/);
    assert.match(card, /trackMetaContact\(channel\)/);
    assert.match(card, /const google = stopGoogleTag\(\);\s*const meta = stopMetaPixel\(\);\s*if \(google \|\| meta\) window\.location\.reload\(\);/);
  });

  it("Datenschutz und Banner nennen das Meta-Pixel, die alte Aussage „kein Meta-Pixel“ ist weg", () => {
    const privacy = read("src/routes/datenschutz.tsx").replace(/\s+/g, " ");
    assert.doesNotMatch(privacy, /kein Meta-Pixel/);
    assert.match(privacy, /Meta-Pixel/);
    assert.match(privacy, /Meta Platforms Ireland Limited, Merrion Road, Dublin 4, D04 X2K5, Irland/);
    assert.match(privacy, /Art\. 26 DSGVO/);
    assert.match(privacy, /_fbp/);
    assert.match(privacy, /kein erweiterter Abgleich|keinen erweiterten Abgleich/);
    assert.match(read("scripts/contact-card-template.mjs"), /Meta-Pixel/);
  });
});
