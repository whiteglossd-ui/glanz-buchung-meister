(() => {
  localStorage.setItem("wg-consent", "rejected");
  const prevent = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // Only the exported copy sees this handler. No request or form data is stored.
  const simulate = (event) => {
    prevent(event);
    const form = event.target.closest("form");
    if (!form) return;
    let receipt = form.querySelector("[data-simulation]");
    if (!receipt) {
      receipt = document.createElement("p");
      receipt.dataset.simulation = "true";
      receipt.setAttribute("role", "status");
      receipt.tabIndex = -1;
      form.append(receipt);
    }
    receipt.textContent =
      "Simulation abgeschlossen. Es wurde keine Anfrage versendet und kein Termin gebucht.";
    receipt.focus();
  };
  window.addEventListener("submit", simulate, true);
  window.addEventListener(
    "click",
    (e) => {
      if (e.target.closest('button[type="submit"],input[type="submit"]')) return simulate(e);
      if (e.target.closest('input[type="file"],.consent-banner button')) return prevent(e);
      const a = e.target.closest("a[href]");
      if (!a) return;
      const dest = new URL(a.href, location.href);
      if (dest.origin !== location.origin) return prevent(e);
      if (dest.pathname !== location.pathname || dest.search !== location.search) {
        prevent(e);
        location.assign(dest.href);
      }
    },
    true,
  );
  document.addEventListener("DOMContentLoaded", () => {
    const notice = document.createElement("aside");
    notice.style.cssText =
      "position:fixed;z-index:2147483647;right:4px;top:1px;background:#233940;color:white;padding:2px 6px;font:11px/1.2 system-ui;pointer-events:none";
    notice.textContent = "Vorschau · Versand nur simuliert";
    document.body.append(notice);
    const disable = () =>
      document.querySelectorAll('input[type="file"]:enabled').forEach((el) => {
        el.disabled = true;
        el.title = "In der Vorschau deaktiviert";
      });
    disable();
    new MutationObserver(disable).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["disabled"],
    });
  });
})();
