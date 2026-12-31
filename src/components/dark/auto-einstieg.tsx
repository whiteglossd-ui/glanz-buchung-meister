import { useId, useRef } from "react";
import { KonfiguratorCta } from "@/components/konfigurator-cta";
import { merkeAuto } from "@/lib/auto-merker";
import type { KonfiguratorWunsch } from "@/lib/konfigurator-wunsch";

/** Direkt nach dem Film: Auto eintippen und im Konfigurator weitermachen. Ohne Eingabe führt der Knopf genauso dorthin. */
export function AutoEinstieg({ wunsch }: { wunsch?: KonfiguratorWunsch }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLInputElement>(null);
  return (
    <section className="sh-auto" aria-labelledby={`${id}-h`}>
      <div className="sh-auto__in">
        <h2 className="sh-h2" id={`${id}-h`}>Dein Auto. Dein Preis.</h2>
        <div className="sh-auto__feld" ref={box}>
          <label htmlFor={`${id}-auto`}>Welches Auto fährst du?</label>
          <input
            ref={feld}
            id={`${id}-auto`}
            type="text"
            maxLength={120}
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="z. B. BMW 320d Touring 2019"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) box.current?.querySelector("a")?.click();
            }}
          />
          <KonfiguratorCta wunsch={wunsch} data-auto-start="" onClick={() => merkeAuto(feld.current?.value ?? "")}>
            Preis berechnen <span className="arr" aria-hidden="true">→</span>
          </KonfiguratorCta>
        </div>
      </div>
    </section>
  );
}
