import { Component, type ReactNode } from "react";
import { site } from "@/data/site";

/** Keep contact available if a form chunk fails (e.g. after a deployment). */
export class InquiryLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="space-y-3 py-5" role="alert">
        <p>
          Das Formular konnte nicht angezeigt werden. Du kannst deinen Termin auch direkt mit uns
          abstimmen.
        </p>
        <a className="underline" href={site.phoneHref}>
          {site.phoneDisplay}
        </a>
        {" · "}
        <a className="underline" href={site.whatsapp} target="_blank" rel="noopener noreferrer">
          WhatsApp öffnen
        </a>
      </div>
    );
  }
}
