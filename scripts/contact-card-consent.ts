// The printed QR destination is static. Reuse the website's choices and loader.
import { getStoredConsent, onConsentChange, setStoredConsent } from "../src/lib/consent.ts";
import { loadGoogleTag, stopGoogleTag, trackContactClick, trackCtaInteraction } from "../src/lib/googleTag.ts";
import { loadMetaPixel, stopMetaPixel, trackMetaContact } from "../src/lib/metaPixel.ts";

const panel = document.querySelector<HTMLElement>("#consent")!;
const settings = document.querySelector<HTMLButtonElement>("#cookie-settings")!;
const reject = document.querySelector<HTMLButtonElement>("#reject")!;
const accept = document.querySelector<HTMLButtonElement>("#accept")!;

function show(moveFocus: boolean) {
  reject.textContent = getStoredConsent() === "accepted" ? "Einwilligung widerrufen" : "Ablehnen";
  panel.hidden = false;
  if (moveFocus) reject.focus({ preventScroll: true });
}

function dismiss() {
  const hadFocus = panel.contains(document.activeElement);
  panel.hidden = true;
  if (hadFocus) settings.focus({ preventScroll: true });
}

settings.hidden = false;
const choice = getStoredConsent();
if (choice === null) show(false);
if (choice === "accepted") {
  loadGoogleTag();
  loadMetaPixel();
}
onConsentChange((next) => {
  dismiss();
  if (next === "accepted") {
    loadGoogleTag();
    loadMetaPixel();
    return;
  }
  const google = stopGoogleTag();
  const meta = stopMetaPixel();
  if (google || meta) window.location.reload();
});
accept.addEventListener("click", () => setStoredConsent("accepted"));
reject.addEventListener("click", () => setStoredConsent("rejected"));
settings.addEventListener("click", () => show(true));
panel.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (getStoredConsent() === null) setStoredConsent("rejected");
  else dismiss();
});

document.addEventListener("click", (event) => {
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return;
  const url = new URL(anchor.href);
  if (url.protocol === "tel:" || url.hostname === "api.whatsapp.com") {
    const channel = url.protocol === "tel:" ? "phone" : "whatsapp";
    trackCtaInteraction(channel, "content");
    trackContactClick(channel, "content");
    trackMetaContact(channel);
  } else if (url.protocol === "mailto:") {
    trackContactClick("email", "content");
  } else if (url.hostname === "www.instagram.com") {
    trackCtaInteraction("instagram", "content");
  } else if (url.origin === location.origin && url.pathname === "/kontakt") {
    trackCtaInteraction("booking", "content");
  }
});
