import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  queueBookingConversion,
  clearPendingBookingConversions,
  DEFAULT_GOOGLE_ADS_ID,
  __resetGoogleTagStateForTests,
  loadGoogleTag,
  resolveGa4MeasurementId,
  resolveGoogleAdsId,
  trackGoogleAdsConversion,
  trackContactClick,
  trackCtaInteraction,
  stopGoogleTag,
} from "./googleTag.ts";

/**
 * `loadGoogleTag` greift auf `window`/`document` zu. Im Node-Testkontext
 * gibt es keinen echten Browser — ein minimaler Fake genügt, um zu prüfen,
 * dass das Skript erst nach Aufruf (also nach Einwilligung) angehängt wird
 * und danach `window.gtag` existiert.
 */
function installFakeBrowser() {
  const appendedScripts: { src: string; async: boolean }[] = [];

  const fakeDocument = {
    cookie: "",
    createElement: (tag: string) => {
      assert.equal(tag, "script");
      const el = {
        src: "",
        async: false,
      };
      return el as unknown as HTMLScriptElement;
    },
    head: {
      appendChild: (el: { src: string; async: boolean }) => {
        appendedScripts.push({ src: el.src, async: el.async });
      },
    },
  };

  const storage = new Map<string, string>([["wg-consent", "accepted"]]);
  const fakeWindow = {
    location: { hostname: "white-gloss.de", pathname: "/" } as { hostname: string; pathname: string; search?: string },
    localStorage: { getItem: (key: string) => storage.get(key) ?? null },
    dataLayer: undefined as unknown[] | undefined,
    gtag: undefined as ((...args: unknown[]) => void) | undefined,
  };

  (globalThis as { window?: unknown }).window = fakeWindow;
  (globalThis as { document?: unknown }).document = fakeDocument;

  return { appendedScripts, fakeWindow, storage };
}

function uninstallFakeBrowser() {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { document?: unknown }).document;
  __resetGoogleTagStateForTests();
}

describe("CTA intent tracking", () => {
  afterEach(uninstallFakeBrowser);

  it("does not track without consent or a configured GA4 destination", () => {
    const { fakeWindow, storage } = installFakeBrowser();
    fakeWindow.gtag = () => assert.fail("No event expected");
    storage.delete("wg-consent");
    assert.equal(trackCtaInteraction("phone", "header", "G-TEST123"), false);
    storage.set("wg-consent", "rejected");
    assert.equal(trackCtaInteraction("booking", "content", "G-TEST123"), false);
    storage.set("wg-consent", "accepted");
    assert.equal(trackCtaInteraction("instagram", "footer", ""), false);
  });

  it("records intent without a conversion or personal data", () => {
    const { fakeWindow } = installFakeBrowser();
    const events: unknown[][] = [];
    fakeWindow.gtag = (...args) => { events.push(args); };
    assert.equal(trackCtaInteraction("whatsapp", "content", "G-TEST123"), true);
    assert.deepEqual(events, [["event", "cta_click", {
      send_to: "G-TEST123", channel: "whatsapp", placement: "content",
    }]]);
  });

  it("never interrupts navigation when the tracker throws", () => {
    const { fakeWindow } = installFakeBrowser();
    fakeWindow.gtag = () => { throw new Error("tracking unavailable"); };
    assert.equal(trackCtaInteraction("booking", "content", "G-TEST123"), false);
  });
});

describe("contact click key events", () => {
  afterEach(uninstallFakeBrowser);

  it("sends phone_click, whatsapp_click and email_click without contact data", () => {
    const { fakeWindow } = installFakeBrowser();
    fakeWindow.location = { hostname: "white-gloss.de", pathname: "/kontakt" };
    const events: unknown[][] = [];
    fakeWindow.gtag = (...args) => { events.push(args); };
    assert.equal(trackContactClick("phone", "header", "G-TEST123"), true);
    assert.equal(trackContactClick("whatsapp", "content", "G-TEST123"), true);
    assert.equal(trackContactClick("email", "footer", "G-TEST123"), true);
    assert.deepEqual(events, [
      ["event", "phone_click", { send_to: "G-TEST123", channel: "phone", placement: "header", page_path: "/kontakt" }],
      ["event", "whatsapp_click", { send_to: "G-TEST123", channel: "whatsapp", placement: "content", page_path: "/kontakt" }],
      ["event", "email_click", { send_to: "G-TEST123", channel: "email", placement: "footer", page_path: "/kontakt" }],
    ]);
  });

  it("does not track contact clicks without consent or a GA4 destination", () => {
    const { fakeWindow, storage } = installFakeBrowser();
    fakeWindow.location = { hostname: "white-gloss.de", pathname: "/" };
    fakeWindow.gtag = () => assert.fail("No event expected");
    storage.delete("wg-consent");
    assert.equal(trackContactClick("phone", "header", "G-TEST123"), false);
    storage.set("wg-consent", "rejected");
    assert.equal(trackContactClick("email", "footer", "G-TEST123"), false);
    storage.set("wg-consent", "accepted");
    assert.equal(trackContactClick("whatsapp", "content", ""), false);
  });

  it("never interrupts the contact link when the tracker throws", () => {
    const { fakeWindow } = installFakeBrowser();
    fakeWindow.location = { hostname: "white-gloss.de", pathname: "/preise" };
    fakeWindow.gtag = () => { throw new Error("tracking unavailable"); };
    assert.equal(trackContactClick("phone", "content", "G-TEST123"), false);
  });
});

describe("resolveGoogleAdsId", () => {
  it("liefert ohne Wert oder bei leerem String die Standard-ID", () => {
    assert.equal(resolveGoogleAdsId(""), DEFAULT_GOOGLE_ADS_ID);
    assert.equal(resolveGoogleAdsId(undefined), DEFAULT_GOOGLE_ADS_ID);
    assert.equal(resolveGoogleAdsId(null), DEFAULT_GOOGLE_ADS_ID);
    assert.equal(resolveGoogleAdsId("   "), DEFAULT_GOOGLE_ADS_ID);
  });

  it("akzeptiert eine gültige Google Ads ID unverändert", () => {
    assert.equal(resolveGoogleAdsId("AW-18384520682"), "AW-18384520682");
    assert.equal(resolveGoogleAdsId("  AW-999999999  "), "AW-999999999");
  });

  it("erlaubt explizite Deaktivierung mit off, false, none oder 0", () => {
    assert.equal(resolveGoogleAdsId("off"), null);
    assert.equal(resolveGoogleAdsId("false"), null);
    assert.equal(resolveGoogleAdsId("none"), null);
    assert.equal(resolveGoogleAdsId("0"), null);
  });

  it("filtert die ID aus einem versehentlich komplett kopierten Skript-Tag heraus", () => {
    const htmlSnippet = `
      <!-- Google tag (gtag.js) -->
      <script async src="https://www.googletagmanager.com/gtag/js?id=AW-18384520682">
      </script>
      <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'AW-18384520682');
      </script>
    `;
    assert.equal(resolveGoogleAdsId(htmlSnippet), "AW-18384520682");
  });
});

describe("trackGoogleAdsConversion", () => {
  it("bricht sicher ab, wenn window oder gtag nicht existieren", () => {
    // Im Node-Testkontext gibt es kein window.gtag
    const result = trackGoogleAdsConversion();
    assert.equal(result, false);
  });
});

describe("resolveGa4MeasurementId", () => {
  it("liefert null ohne Wert — anders als bei Ads gibt es keine Standard-ID", () => {
    assert.equal(resolveGa4MeasurementId(""), null);
    assert.equal(resolveGa4MeasurementId(undefined), null);
    assert.equal(resolveGa4MeasurementId(null), null);
  });

  it("akzeptiert eine gültige GA4-Mess-ID", () => {
    assert.equal(resolveGa4MeasurementId("G-RFX3GFRVBG"), "G-RFX3GFRVBG");
    assert.equal(resolveGa4MeasurementId("  G-RFX3GFRVBG  "), "G-RFX3GFRVBG");
  });

  it("lehnt ungültige Werte ab und erlaubt explizite Deaktivierung", () => {
    assert.equal(resolveGa4MeasurementId("off"), null);
    assert.equal(resolveGa4MeasurementId("false"), null);
    assert.equal(resolveGa4MeasurementId("AW-18384520682"), null);
  });
});

describe("loadGoogleTag", () => {
  afterEach(() => {
    uninstallFakeBrowser();
  });

  it("refuses to load before consent and after rejection, including repeated calls", () => {
    const { storage, appendedScripts } = installFakeBrowser();
    storage.clear();
    assert.equal(loadGoogleTag(), false);
    storage.set("wg-consent", "rejected");
    assert.equal(loadGoogleTag(), false);
    assert.equal(appendedScripts.length, 0);
    storage.set("wg-consent", "accepted");
    assert.equal(loadGoogleTag(), true);
    storage.set("wg-consent", "rejected");
    assert.equal(loadGoogleTag(), false);
  });

  it("withdrawal stops events even when the loaded tag throws", () => {
    const { fakeWindow, storage, appendedScripts } = installFakeBrowser();
    loadGoogleTag();
    fakeWindow.gtag = () => { throw new Error("tag failed"); };
    storage.set("wg-consent", "rejected");
    assert.equal(stopGoogleTag(), true);
    assert.equal(trackGoogleAdsConversion(), false);
    assert.equal(loadGoogleTag(), false);
    assert.equal(appendedScripts.length, 1);
    assert.deepEqual(fakeWindow.dataLayer, []);
  });

  it("lädt nicht auf Seiten mit Zugangsschlüssel oder Anmeldung (Statuslink-Token nie an Google)", () => {
    const { fakeWindow, appendedScripts } = installFakeBrowser();
    for (const pathname of ["/auftragsstatus", "/auftragsstatus/", "/login", "/admin", "/admin/studio"]) {
      fakeWindow.location = { hostname: "white-gloss.de", pathname };
      assert.equal(loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID }), false, pathname);
    }
    assert.equal(appendedScripts.length, 0, "kein gtag.js auf gesperrten Seiten");
    assert.equal(fakeWindow.dataLayer, undefined, "kein dataLayer, also auch kein config-Aufruf mit der Adresse");
  });

  it("lädt weiter auf ähnlich benannten und normalen Seiten, auch nach einer gesperrten", () => {
    const { fakeWindow, appendedScripts } = installFakeBrowser();
    fakeWindow.location = { hostname: "white-gloss.de", pathname: "/auftragsstatus" };
    assert.equal(loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID }), false);
    fakeWindow.location = { hostname: "white-gloss.de", pathname: "/auftragsstatus-info" };
    assert.equal(loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID }), true);
    assert.equal(appendedScripts.length, 1);
  });

  it("Danke-Seite bleibt erlaubt (Conversion), nur ohne Zugangsschlüssel in der Adresse", () => {
    const { fakeWindow, appendedScripts } = installFakeBrowser();
    fakeWindow.location = { hostname: "white-gloss.de", pathname: "/danke" };
    assert.equal(loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID }), true);
    assert.equal(appendedScripts.length, 1);
  });

  it("alter Danke-Link mit Vorgangsnummer lädt kein Google-Skript", () => {
    const { fakeWindow, appendedScripts } = installFakeBrowser();
    for (const pathname of ["/danke", "/danke/"]) {
      fakeWindow.location = { hostname: "white-gloss.de", pathname, search: "?vorgang=WG-12&mail=queued" };
      assert.equal(loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID }), false, pathname);
    }
    assert.equal(appendedScripts.length, 0);
    assert.equal(fakeWindow.dataLayer, undefined, "keine Adresse mit Vorgangsnummer an Google");
  });

  it("lädt ohne window kein Skript", () => {
    const result = loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID });
    assert.equal(result, false);
  });

  it("hängt ohne konfigurierte IDs kein Skript an", () => {
    const { appendedScripts } = installFakeBrowser();
    const result = loadGoogleTag({ adsId: null, ga4Id: null });
    assert.equal(result, false);
    assert.equal(appendedScripts.length, 0);
  });

  it("hängt gtag.js für Google Ads an und setzt window.gtag", () => {
    const { appendedScripts, fakeWindow } = installFakeBrowser();
    const result = loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID, ga4Id: null });

    assert.equal(result, true);
    assert.equal(appendedScripts.length, 1);
    assert.match(appendedScripts[0].src, /googletagmanager\.com\/gtag\/js\?id=AW-18384520682/);
    assert.equal(typeof fakeWindow.gtag, "function");
  });

  it("hängt das Skript nur einmal an, auch bei wiederholtem Aufruf", () => {
    const { appendedScripts } = installFakeBrowser();
    loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID, ga4Id: null });
    loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID, ga4Id: null });

    assert.equal(appendedScripts.length, 1);
  });

  it("funktioniert mit GA4 allein, wenn Ads deaktiviert ist", () => {
    const { appendedScripts } = installFakeBrowser();
    const result = loadGoogleTag({ adsId: null, ga4Id: "G-RFX3GFRVBG" });

    assert.equal(result, true);
    assert.match(appendedScripts[0].src, /id=G-RFX3GFRVBG/);
  });

  it("macht trackGoogleAdsConversion nach dem Laden nutzbar", () => {
    installFakeBrowser();
    loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID, ga4Id: null });

    const result = trackGoogleAdsConversion({
      adsId: DEFAULT_GOOGLE_ADS_ID,
      label: "c4P4CLfJue0cEOqLtr5E",
    });
    assert.equal(result, true);
  });

  it("queues Google commands in the documented Arguments format", () => {
    const { fakeWindow } = installFakeBrowser();
    loadGoogleTag({ adsId: DEFAULT_GOOGLE_ADS_ID, ga4Id: "G-RFX3GFRVBG" });
    queueBookingConversion("WG-123");
    assert.ok((fakeWindow.dataLayer?.length ?? 0) > 0);
    for (const command of fakeWindow.dataLayer ?? []) {
      assert.equal(Object.prototype.toString.call(command), "[object Arguments]");
    }
  });
});

describe("booking conversion lifecycle", () => {
  afterEach(uninstallFakeBrowser);
  const conversions = () =>
    ((window.dataLayer as ArrayLike<unknown>[]) ?? []).map((row) => Array.from(row)).filter((row) => row[0] === "event");

  it("sends a GA4 lead once after server success and late consent", () => {
    const { storage } = installFakeBrowser();
    storage.clear();
    queueBookingConversion("WG-123");
    assert.equal(conversions().length, 0);
    storage.set("wg-consent", "accepted");
    loadGoogleTag({ adsId: null, ga4Id: "G-RFX3GFRVBG" });
    queueBookingConversion("WG-123");
    loadGoogleTag({ adsId: null, ga4Id: "G-RFX3GFRVBG" });
    const leads = conversions().filter((row) => row[1] === "generate_lead");
    assert.deepEqual(leads, [["event", "generate_lead", { send_to: "G-RFX3GFRVBG" }]]);
  });

  it("sends one EUR lead after server success, without the booking reference", () => {
    installFakeBrowser();
    loadGoogleTag();
    assert.equal(conversions().length, 0);
    queueBookingConversion("WG-123");
    queueBookingConversion("WG-123");
    loadGoogleTag();
    assert.deepEqual(conversions(), [
      [
        "event",
        "conversion",
        {
          send_to: "AW-18384520682/c4P4CLfJue0cEOqLtr5E",
          value: 1,
          currency: "EUR",
        },
      ],
    ]);
    queueBookingConversion("WG-124");
    assert.equal(conversions().length, 2);
    assert.doesNotMatch(JSON.stringify(conversions()), /WG-\d/);
  });

  it("waits for late consent and does not send on a fresh page load", () => {
    const { storage, appendedScripts } = installFakeBrowser();
    storage.clear();
    queueBookingConversion("WG-123");
    assert.equal(appendedScripts.length, 0);
    assert.equal(conversions().length, 0);
    storage.set("wg-consent", "accepted");
    loadGoogleTag();
    assert.equal(conversions().length, 1);
    uninstallFakeBrowser();
    installFakeBrowser();
    loadGoogleTag();
    assert.equal(conversions().length, 0);
  });

  it("drops rejected and invalid requests", () => {
    const { storage } = installFakeBrowser();
    storage.clear();
    queueBookingConversion("WG-123");
    clearPendingBookingConversions();
    storage.set("wg-consent", "rejected");
    queueBookingConversion("WG-124");
    storage.set("wg-consent", "accepted");
    loadGoogleTag();
    queueBookingConversion("arbitrary-url");
    assert.equal(conversions().length, 0);
  });

  it("does not send with missing consent, missing label or disabled Ads", () => {
    const { storage } = installFakeBrowser();
    loadGoogleTag();
    assert.equal(trackGoogleAdsConversion({ label: "" }), false);
    assert.equal(trackGoogleAdsConversion({ adsId: null }), false);
    storage.set("wg-consent", "rejected");
    assert.equal(trackGoogleAdsConversion(), false);
    assert.equal(conversions().length, 0);
  });

  it("isolates tag errors from the successful booking", () => {
    const { fakeWindow } = installFakeBrowser();
    loadGoogleTag();
    fakeWindow.gtag = () => {
      throw new Error("blocked");
    };
    assert.doesNotThrow(() => queueBookingConversion("WG-123"));
  });
});
