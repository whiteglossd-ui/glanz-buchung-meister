import type { Ref } from "react";
import { site } from "@/data/site";

/** One text node in the document. The scrolling copies are drawn by CSS. */
export function SloganBand({ trackRef }: { trackRef?: Ref<HTMLDivElement> }) {
  return (
    <div className="mq" lang="en">
      <div className="mq__t" ref={trackRef} data-mq="">
        {site.slogan}<span aria-hidden="true" data-slogan-copy={site.slogan} />
      </div>
    </div>
  );
}
