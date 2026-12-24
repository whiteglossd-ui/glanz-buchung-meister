import { PackageLink } from "@/components/offer-facts";
import "@/styles/quick-booking.css";
import { WorkshopFacts } from "@/components/workshop-facts";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import {
  cities,
  aktivePakete,
  freePickupWord,
  pickupIncluded,
  pickupKeramikNote,
  pickupTierSummary,
  services,
  site,
  vehicleClasses,
  type PackageId,
  type VehicleClass,
} from "@/data/site";
import { holidayNotice, workshopCopy } from "@/data/workshop-hours";
import { homeCopy } from "@/data/home-copy";
import { homeHero, scrollFilm } from "@/data/scroll-film";
import { LazyConfigurator } from "@/components/lazy-configurator";
import { ChristmasVoucher } from "@/components/christmas-voucher";
import { LazyRundumInquiry } from "@/components/lazy-rundum-inquiry";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";
import { keepScrollOnNextNavigation, scrollToAnchor } from "@/lib/anchor-scroll";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";
import { pickupCardDistance, pickupCardLabel, pickupCardPrice } from "@/lib/city-copy";
import { isConsolidatedService } from "@/lib/seo-policy";
import { BeforeAfterSlider, sectionComparisonSizes } from "@/components/before-after-slider";
import { klassenPreis, surfaceNotice } from "@/data/prices";
import { chooseOnCard, quickQuote, transferredOptions, useBookingChoice } from "@/components/booking-choice";
import { GoogleRating } from "@/components/google-rating";
import { eur, money } from "@/lib/utils";
import { heroText } from "@/components/hero-text";
import { SloganMarquee } from "./slogan-marquee";
import "./dark-hero.css";
import "./home-partner.css";
import "@/styles/sandbox-home.css";
import { initDarkHome } from "@/lib/dark-motion";

function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {/* The space keeps words apart where mobile CSS hides the break. */}
          {i > 0 && <>{" "}<br /></>}
          {heroText(line)}
        </Fragment>
      ))}
    </>
  );
}

const partnerLinks = [
  ["/folierung", "Autofolierung"],
  ["/lackierarbeiten", "Lackierarbeiten"],
  ["/dellen-druecken", "Dellen drücken"],
  ["/smart-repair", "Smart Repair"],
] as const;

function Packages({ homePath }: { homePath: "/" | "/freudenstadt-lossburg" }) {
  const regional = homePath === "/freudenstadt-lossburg";
  const { classId } = useBookingChoice();
  const cls = vehicleClasses.find((item) => item.id === classId)!;
  const setCls = (vehicle: VehicleClass) => chooseOnCard({ classId: vehicle.id });
  const tabsRef = useRef<HTMLDivElement>(null);
  const onKey = (e: React.KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const i = vehicleClasses.indexOf(cls);
    const n = e.key === "Home" ? 0 : e.key === "End" ? vehicleClasses.length - 1
      : (i + (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : vehicleClasses.length - 1)) % vehicleClasses.length;
    setCls(vehicleClasses[n]);
    tabsRef.current?.querySelectorAll("button")[n]?.focus();
  };
  return (
    <section className="sh-pk" id="preise" aria-labelledby="preise-h">
      <span id="pakete" className="anchor" aria-hidden="true" />
      <div className="sh-pk__head">
        <div>
          <p className="sh-eyebrow">Pakete &amp; Preise</p>
          <h2 className="sh-h2" id="preise-h">
            <Lines
              text={
                regional
                  ? "Pakete & Preise\nfür Loßburg & Freudenstadt"
                  : "Welche Pflege passt\nzu deinem Auto?"
              }
            />
          </h2>
          <p className="sh-pk__hint" aria-live="polite">
            <strong>{cls.label}:</strong> {cls.hint} · {site.vatNote}
          </p>
        </div>
        <div className="tabs sh-tabs" role="radiogroup" aria-label="Fahrzeugklasse" ref={tabsRef} onKeyDown={onKey}>
          {vehicleClasses.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={c.id === cls.id}
              tabIndex={c.id === cls.id ? 0 : -1}
              onClick={() => setCls(c)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="prows sh-pk__grid">
        {aktivePakete.map((p) => (
          <article key={p.id} className={`prow sh-pkg${p.featured ? " prow--rec sh-pkg--rec" : ""}`}>
            <div>
              <div className="sh-tagrow">{p.featured && <span className="sh-tag">Unsere Empfehlung</span>}</div>
              <h3 className="prow__t">{p.name}</h3>
              <p className="prow__d">{heroText(p.kicker)}</p>
              {p.id === "keramik" ? <p className="prow__meta">Politur vor der Versiegelung inklusive</p> : null}
              <ul className="prow__meta list-disc pl-5">
                {(p.id === "basis" ? [0, 1, 2] : p.id === "premium" ? [2, 3, 4] : p.id === "keramik" ? [1, 2, 3] : [1, 2, 3, 4]).filter((i) => p.items[i]).map((i) => (
                  <li key={i}>{p.items[i]}</li>
                ))}
              </ul>
            </div>
            <div className="prow__price">
              <small>ab</small>
              <span>
                <span className="num">{money(klassenPreis(p.id, cls.id))}</span> €
              </span>
            </div>
            <div className="prow__act">
              <PackageLink pack={p} regional={regional} vehicle={cls.id} className={`btn ${p.featured ? "btn--solid" : "btn--line"}`}>
                Paketdetails<span className="sr-only"> für {p.name}</span>
              </PackageLink>
            </div>
          </article>
        ))}
      </div>
      <p className="sh-pk__note">
        Den Hol- und Bringservice gibt es ab Signature, <Link className="sh-ul" to="/abholservice">in {freePickupWord} Orten kostenlos</Link>.
      </p>
      <p className="sh-pk__note">
        <Link className="btn btn--solid" to="/konfigurator">Preis im Konfigurator berechnen</Link>
      </p>
      <p className="sh-pk__note">
        <Link className="sh-ul" to="/preise">
          {heroText("Alle Preise und Zusatzleistungen")} <span aria-hidden="true">→</span>
        </Link>
      </p>
      <ChristmasVoucher />
      <nav className="sh-partner" aria-label="Mit Partnerbetrieben">
        {partnerLinks.map(([to, label]) => (
          <Link key={to} to={to}>{label} <span>Partnerbetrieb</span></Link>
        ))}
      </nav>
    </section>
  );
}

const timeLabel = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function Showcase() {
  const player = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(35);
  const [failed, setFailed] = useState(false);

  function toggle() {
    const video = player.current;
    if (!video) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    if (video.error) video.load();
    if (video.ended) video.currentTime = 0;
    setFailed(false);
    // Im selben Klick aufrufen, damit auch Safari die Nutzergeste erkennt.
    void video.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setFailed(true);
    });
  }

  return (
    <figure className="showcase" data-reveal>
      <button
        type="button"
        className="showcase__toggle"
        aria-label={playing ? "Kundenfilm pausieren" : "Kundenfilm abspielen"}
        aria-describedby="film-beschreibung"
        onClick={toggle}
      >
        <video
          ref={player}
          src="/videos/white-gloss-showcase.mp4"
          poster="/videos/white-gloss-showcase.webp"
          {...{ loading: "lazy" }}
          width={720}
          height={1280}
          playsInline
          webkit-playsinline=""
          preload="metadata"
          muted
          disablePictureInPicture
          disableRemotePlayback
          onLoadedMetadata={(event) => {
            if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
          }}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onError={() => { setPlaying(false); setFailed(true); }}
        />
        <span className={playing ? "showcase__pause" : "showcase__play"} aria-hidden="true" />
      </button>
      <span className="showcase__time" aria-hidden="true">{timeLabel(time)} / {timeLabel(duration)}</span>
      <input
        type="range"
        aria-label="Wiedergabeposition"
        aria-valuetext={`${timeLabel(time)} von ${timeLabel(duration)} Minuten`}
        min={0}
        max={duration}
        step={0.1}
        value={time}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          if (player.current) player.current.currentTime = next;
          setTime(next);
        }}
      />
      <figcaption id="film-beschreibung" className="sr-only">
        Wasser perlt vom versiegelten Lack ab. Danach siehst du den gereinigten Innenraum,
        die Felgen und den Glanz der Seitenlinie. Der Film ist ohne Ton.
      </figcaption>
      {failed && <p className="showcase__error" role="status">Der Film konnte nicht geladen werden. Tippe auf das Video, um es erneut zu versuchen.</p>}
    </figure>
  );
}

// Nur die freigegebene, kennzeichenfreie Auswahl der Dark-Edition-Vorschau.
const gallery = [
  ["t", 999, 1067, "Schwarzes Kundenfahrzeug schräg von vorn in der Werkstatt"],
  ["w", 960, 500, "Scheinwerfer, Kotflügel und Vorderrad eines schwarzen Fahrzeugs"],
  ["t", 1148, 1067, "Heller Fahrersitz, Lenkrad und Fußraum bei geöffneter Tür"],
  ["w", 1148, 500, "Lichtreflexe auf dem schwarzen Lack entlang der Beifahrerseite"],
  ["t", 1148, 1066, "Hinterrad und dunkel glänzender Radlauf"],
  ["w", 960, 500, "Schwarze Mittelkonsole und Ledersitze mit roten Nähten"],
  ["t", 1148, 1067, "Heller gesteppter Ledersitz und Türverkleidung"],
  ["w", 1082, 500, "Seitliche Heckansicht eines dunklen Fahrzeugs vor einer Baumkulisse"],
  ["t", 1148, 1066, "Front eines schwarzen BMW mit Spiegelungen auf der Motorhaube"],
  ["t", 1148, 1066, "Helle Mittelkonsole unter vier runden Lüftungsdüsen"],
].map(([shape, fullWidth, height, alt], i) => {
  const base = `/media/dark/customer-selection/own-${String(i + 1).padStart(2, "0")}`;
  const sizes = shape === "w"
    ? "(max-width: 820px) 86vw, (max-height: 969px) 108vh, 1024px"
    : "(max-width: 820px) 68vw, (max-height: 969px) 51vh, 480px";
  return {
    src: `${base}-800.webp`,
    srcSet: `${base}-480.webp 480w, ${base}-800.webp 800w, ${base}-full.webp ${fullWidth}w`,
    sizes,
    shape,
    width: 800,
    height: Number(height),
    alt: String(alt),
  };
});

// Auswahl und Reihenfolge wie in der Sandbox-Startseite.
const homeGallery = ([[0, "Exterieur"], [4, "Exterieur"], [6, "Interieur"], [5, "Interieur"], [8, "Exterieur"], [9, "Interieur"]] as const)
  .map(([index, caption]) => ({ ...gallery[index], caption }));
const stepShots = [3, 4, 1, 2].map((index) => gallery[index]);
// Breite der Galerie-Spur in Kartenhöhen (Hochformat 3:4, Querformat 8:5, Film 9:16).
// Das CSS berechnet daraus die Scrollstrecke schon vor dem Skript: kein Sprung bei #buchung.
const homeTrack = {
  "--sh-span": homeGallery.reduce((sum, { shape }) => sum + (shape === "w" ? 1.6 : 0.75), 9 / 16).toFixed(4),
  "--sh-gaps": homeGallery.length,
} as CSSProperties;

const steps = [
  ["Persönliche Beratung & Preis", "Schick uns deine Wünsche und gern ein Foto. Wir besprechen mit dir, welche Arbeiten sinnvoll sind und was sie kosten. Deinen Termin bestätigen wir persönlich."],
  ["Abholung vereinbaren", "Du sagst uns, wo dein Auto steht. Wir vereinbaren die Uhrzeit und nennen dir den Abholpreis, bevor du zusagst."],
  ["Arbeiten abstimmen", "Lars dokumentiert den Zustand bei der Übergabe und koordiniert auch die vereinbarten Arbeiten der Partnerbetriebe."],
  ["Rückgabe und Pflegetipps", "Wir bringen dein Auto zurück, zeigen dir das Ergebnis und geben dir Tipps für die nächste Wäsche oder die Pflege der Sitze."],
];

const regionalSteps = [
  ["Wunsch und Termin klären", "Brauchst du das Auto vor einem bestimmten Tag zurück? Nenn uns den Termin gleich bei der Anfrage. Wir schauen mit dir, welche Arbeiten in dieser Zeit sinnvoll sind."],
  ["Treffpunkt vereinbaren", "Schreib uns die Adresse in Loßburg oder Freudenstadt, an der dein Fahrzeug steht. Wir vereinbaren die Übergabe. Ab dem Paket Signature ist die Abholung in beiden Orten kostenlos."],
  ["Ein Ansprechpartner für dein Auto", "Ob Flecken im Sitz oder eine Schramme am Lack: Du besprichst alles direkt mit uns. Falls ein Partnerbetrieb gebraucht wird, übernehmen wir die Abstimmung."],
  ["Gemeinsam ums Auto gehen", "Bei der Rückgabe zeigen wir dir, was wir gemacht haben. Wenn du wissen willst, wie du den Sitz oder die frisch polierte Fläche pflegst, schauen wir es uns direkt am Auto an."],
];

const bookingHash = () => window.location.hash;

/** Terminanfrage im Vorlagen-Look – mit dem echten Buchungsformular. */
function DarkBooking({
  regional,
  initialPackage,
  initialCity,
  serviceArea,
}: {
  initialPackage?: PackageId;
  initialCity?: string;
  serviceArea: string;
  regional: boolean;
}) {
  const router = useRouter();
  const choice = useBookingChoice();
  const [opened, setOpened] = useState(Boolean(initialPackage));
  const classic = useRef<HTMLDivElement>(null);
  const search = useRouterState({ select: (state) => state.location.searchStr });
  const entryOptions = useMemo(() => transferredOptions(initialPackage, search), [initialPackage, search]);
  const [enteredPackage, setEnteredPackage] = useState(initialPackage);
  // A package deep link takes precedence on entry, then the visitor owns the selection.
  useEffect(() => {
    if (initialPackage) {
      chooseOnCard({ packageId: initialPackage, ...entryOptions, ...(initialCity ? { citySlug: initialCity } : {}) });
      // Package links arrive as a full document, outside the router's path-change event.
      if (window.location.hash === "#buchung" && document.activeElement === document.body &&
          !document.querySelector(".consent-banner")) {
        document.getElementById("buchung-heading")?.focus({ preventScroll: true });
      }
    }
    setEnteredPackage(undefined);
  }, [initialPackage, initialCity, entryOptions]);
  const packageId = enteredPackage ?? choice.packageId;
  const displayChoice = enteredPackage
    ? { ...choice, ...entryOptions, packageId, citySlug: initialCity ?? choice.citySlug }
    : choice;
  const quote = quickQuote(displayChoice, regional);
  const subscribe = useCallback(
    (notify: () => void) => {
      const unsubscribe = router.history.subscribe(() => queueMicrotask(notify));
      addEventListener("hashchange", notify);
      return () => {
        unsubscribe();
        removeEventListener("hashchange", notify);
      };
    },
    [router],
  );
  const fragment = useSyncExternalStore(subscribe, bookingHash, () => "");
  const rundum = ["#rundum-anfrage", "#rundum-service", "#service", "#rundum-formular"].includes(fragment);
  // A native click before React starts must still open the form after hydration.
  const classicOpen = opened || fragment === "#paket-formular";
  useEffect(() => {
    if (fragment === "#paket-formular" || initialPackage) setOpened(true);
  }, [fragment, initialPackage]);

  // Keep the public #buchung address for normal in-page navigation.
  function switchMode(hash: "buchung" | "rundum-anfrage", trigger: HTMLElement) {
    if (window.location.hash.slice(1) === hash) return;
    keepScrollOnNextNavigation(trigger);
    void router.navigate({ to: ".", search: true, hash, resetScroll: false, hashScrollIntoView: false });
  }

  function selectMode(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const isPackageRequest = event.currentTarget.hash === "#paket-formular";
    if (isPackageRequest) {
      setOpened(true);
      requestAnimationFrame(() => {
        if (!classic.current) return;
        classic.current.focus({ preventScroll: true });
        scrollToAnchor(classic.current);
      });
    }
    switchMode(isPackageRequest || rundum ? "buchung" : "rundum-anfrage", event.currentTarget);
  }
  return (
    <section className="sh-end" id="buchung" aria-labelledby="buchung-heading">
      <span id="termin" className="anchor" aria-hidden="true" />
      <div className="sh-end__in book quick-book">
        <div className="sh-end__head" data-booking-promise>
          <p className="sh-eyebrow">Pflege und Reparatur aus einer Hand</p>
          <h2 className="sh-end__title">{regional ? "Termin für Loßburg anfragen." : "Gib uns den Schlüssel."}</h2>
          {regional && (
            <p className="sh-end__p">Wähle dein Paket für Loßburg. Ab Signature holen wir dein Auto kostenlos ab und bringen es zurück.</p>
          )}
          <p className="sh-end__p">Du kennst Leistungen und Preis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
          <p className="sh-end__alt">
            Lieber direkt? Telefon <a className="sh-ul" href={site.phoneHref}>{site.phoneDisplay}</a> ·{" "}
            <a className="sh-ul" href={site.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          </p>
          <p className="sh-end__note">{workshopCopy.booking}</p>
          <p className="sh-end__note">Dein Servicegebiet: {serviceArea}. Den Abholpreis klären wir vor deiner Zusage.</p>
        </div>

        <div className="cfg wgt-booking quick-card" data-booking-form aria-labelledby="buchung-heading">
          <h2 className="h3 h3--lg chrome" id="buchung-heading" tabIndex={-1}>Jetzt Termin anfragen</h2>
          <p className="quick-pickup">
            <strong>Abholung gewünscht?</strong>{" "}
            Ab dem Paket Signature holen wir dein Auto zu Hause oder am Arbeitsplatz ab. Ort, Zeit und Kosten stimmen wir vorab mit dir ab.
          </p>
          <fieldset className="quick-options">
            <legend>Paket</legend>
            <div className="quick-pills quick-pills--pakete" style={{ "--pakete": aktivePakete.length } as CSSProperties}>
              {aktivePakete.map((p) => (
                <button key={p.id} type="button" aria-label={p.name.replace(/^White-Gloss /, "")} aria-pressed={!rundum && packageId === p.id}
                  onClick={(event) => {
                    chooseOnCard({ packageId: p.id });
                    if (rundum) switchMode("buchung", event.currentTarget);
                  }}>
                  {p.name.replace(/^White-Gloss (?:Ceramic (?=High End))?/, "")}
                </button>
              ))}
              <div id="anfrage-heading" className="relative" tabIndex={-1}>
                {["service", "rundum-service", "rundum-anfrage"].map((id) => (
                  <span key={id} id={id} className="anchor" aria-hidden="true" />
                ))}
                <a className="quick-rundum" href="#rundum-anfrage" data-keep-scroll onClick={selectMode}
                  aria-current={rundum ? "location" : undefined} aria-expanded={rundum} aria-controls="rundum-formular">
                  Rundum-Service ohne Paketwahl
                </a>
              </div>
            </div>
          </fieldset>
          <div id="rundum-formular" hidden={!rundum}>
            <p className="muted small cfg__intro">
              Wähle aus, wobei wir helfen dürfen. Du bekommst ein persönliches Angebot, bevor du zusagst.
            </p>
            <LazyRundumInquiry />
          </div>
          <div hidden={rundum}>
            <fieldset className="quick-options">
              <legend>Fahrzeugklasse</legend>
              <div className="quick-pills quick-pills--vehicle">
                {vehicleClasses.map((vehicle) => (
                  <button key={vehicle.id} type="button" aria-pressed={displayChoice.classId === vehicle.id}
                    onClick={() => chooseOnCard({ classId: vehicle.id })}>
                    {vehicle.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="quick-total" aria-live="polite" aria-atomic="true">
              <span>{quote.label} · {quote.vehicle.label}{quote.pickupOnRequest && packageId && pickupIncluded(packageId) && " zzgl. Abholung nach Absprache"}</span>
              <strong>{quote.price === undefined ? "Nach Beratung" : `ab ${eur(quote.price)}`}
                {quote.price !== undefined && <small>{site.vatNote}</small>}
              </strong>
            </div>
            {quote.maximum && <p className="small" role="status">{surfaceNotice}</p>}
            <nav className="quick-links" aria-label="Art der Anfrage">
              <a className="quick-request" href="#paket-formular" data-keep-scroll onClick={selectMode}
                aria-current={!rundum ? "location" : undefined} aria-expanded={classicOpen && !rundum} aria-controls="paket-formular">
                Jetzt Termin anfragen <span aria-hidden="true">→</span>
              </a>
              <a className="quick-whatsapp" href={quote.adviceWhatsapp} target="_blank" rel="noopener noreferrer"
                aria-description="Öffnet WhatsApp in einem neuen Tab. Dabei werden Daten an Meta übertragen.">
                Brauche Beratung <span>· WhatsApp</span>
              </a>
            </nav>
          </div>
          <noscript>
            <p>Für die Paketauswahl brauchst du JavaScript. Du kannst deinen Termin auch telefonisch
              oder per <a href={site.whatsapp} className="underline">WhatsApp</a> anfragen.</p>
          </noscript>
          <p className="quick-phone">Oder direkt anrufen: <a href={site.phoneHref}>{site.phoneDisplay}</a></p>
          <div id="paket-formular" ref={classic} tabIndex={-1} hidden={rundum || !classicOpen}>
            {classicOpen && <LazyConfigurator eager initialPackage={initialPackage} initialCity={initialCity} />}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Ratgeber articles and FAQ anchors for the partner services block. */
const partnerArticles = [
  ["auto-folieren-lassen", "Auto folieren lassen"],
  ["autofolie-pflegen", "Autofolie pflegen"],
  ["folieren-oder-lackieren", "Folieren oder Lackieren"],
  ["hagelschaden-was-tun", "Hagelschaden: Was tun?"],
] as const;
const partnerFaqs = [
  ["/folierung", "Fragen zur Folierung"],
  ["/lackierarbeiten", "Fragen zum Lackieren"],
  ["/dellen-druecken", "Fragen zu Dellen"],
  ["/smart-repair", "Fragen zu Smart Repair"],
] as const;

/** Startseite im Look der Dark-Edition-Vorlage (Sandbox 25.11.2026). */
// Leeres 1×1-GIF: gültiges <img> im Server-HTML ohne zusätzliche Anfrage.
const blankPixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/** Das Film-Standbild liegt unter dem Hero-Bild. Es wird erst nach dem Laden der Seite
 * angefordert, damit Hero-Bild, Schrift und CSS die erste Darstellung allein bekommen. */
function useDeferredPoster(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const image = root.current?.querySelector<HTMLImageElement>(".reel__poster[data-src]");
    if (!image) return;
    const show = () => {
      const source = image.parentElement?.querySelector<HTMLSourceElement>("source[data-srcset]");
      if (source?.dataset.srcset) source.srcset = source.dataset.srcset;
      if (image.dataset.src) image.src = image.dataset.src;
    };
    if (document.readyState === "complete") {
      show();
      return;
    }
    window.addEventListener("load", show, { once: true });
    return () => window.removeEventListener("load", show);
  }, [root]);
}

export function DarkHome({
  location = "horb",
  title = homeCopy.title,
  lead = homeCopy.lead,
  initialPackage,
  initialCity,
  jsonLd,
  studio,
  aboutPublished = false,
}: {
  aboutPublished?: boolean;
  location?: "horb" | "lossburg";
  title?: string;
  lead?: string;
  initialPackage?: PackageId;
  initialCity?: string;
  jsonLd?: ReactNode;
  studio?: ReactNode;
}) {
  const holiday = holidayNotice();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? initDarkHome(ref.current) : undefined), []);
  useDeferredPoster(ref);
  const regional = location === "lossburg";
  const homePath = regional ? "/freudenstadt-lossburg" : "/";
  const serviceArea = regional ? "Loßburg, Freudenstadt und Nordschwarzwald" : "Horb am Neckar und Umgebung";
  const heroTitle = title.includes("\n") ? title : title.replace(" – ", " –\n");

  const booking = (
    <DarkBooking
      regional={regional}
      initialPackage={initialPackage}
      initialCity={initialCity}
      serviceArea={serviceArea}
    />
  );

  const statement = "Ein Ansprechpartner, ein abgestimmter Ablauf und eine Rechnung.";
  const processSteps = regional ? regionalSteps : steps;

  return (
    <div className="wgt wgt-root" ref={ref}>
      <main id="main-content" tabIndex={-1} data-home="dark">
        {jsonLd}
        {/* Sandbox-Aufbau (15.12.2026): Standbild-Hero, darunter die Studiofahrt als Scrollfilm. */}
        <section className="reel" id="top" aria-label={site.name}>
          <div className="reel__media" aria-hidden="true">
            <picture aria-hidden="true">
              {/* Standbild der Studiofahrt: liegt unter dem Hero-Bild und lädt erst nach der Seite
                  (useDeferredPoster). Ohne JavaScript zeigt sandbox-home.css es als Hintergrund. */}
              <source media={scrollFilm.mobileQuery} type="image/webp" data-srcset={scrollFilm.mobilePoster} />
              <img
                className="reel__poster"
                src={blankPixel}
                data-src={scrollFilm.desktopPoster}
                alt="" aria-hidden="true"
                width={1280}
                height={720}
                decoding="async"
              />
            </picture>
            <div className="reel__shade" aria-hidden="true" />
          </div>

          <div className="reel__ch reel__ch--0">
            <picture className="sh-hero__media" aria-hidden="true">
              <source media={homeHero.mobileQuery} type="image/webp" srcSet={homeHero.mobile} />
              <img
                src={homeHero.desktop}
                alt="" aria-hidden="true"
                width={1082}
                height={676}
                fetchPriority="high"
                decoding="sync"
              />
            </picture>
            {regional && (
              <p className="hero__badge" data-hero data-opening-badge>
                <span aria-hidden="true" />Neueröffnung {lossburgLocation.opening}
              </p>
            )}
            <GoogleRating />
            <p className="kicker" data-hero>Hol- und Bringservice · {regional ? "Loßburg (Kreis Freudenstadt)" : site.city}</p>
            {regional ? (
              <h1 className="hero__title chrome" data-hero><Lines text={heroTitle} /></h1>
            ) : (
              <>
                <h1 className="hero__title hero__title--seo chrome" data-hero>{homeCopy.heading}</h1>
                <p className="hero__slogan chrome" data-hero><Lines text={heroTitle} /></p>
              </>
            )}
            <p className="hero__lead" data-hero>{lead}</p>

            <div className="hero__actions" data-hero data-hero-actions>
              <Link className="btn btn--solid" data-hero-cta="booking" to={homePath} hash="buchung" hashScrollIntoView={BOOKING_JUMP} onClick={focusBookingHeading}>
                {regional ? "Termin vorab anfragen" : "Jetzt Termin anfragen"} <span className="arr" aria-hidden="true">→</span>
              </Link>
              {regional ? (
                <Link className="btn btn--line" data-hero-cta="pickup" to="/abholservice/$city" params={{ city: "lossburg" }}>
                  Abholung vor Eröffnung anfragen
                </Link>
              ) : (
                <a className="btn btn--line" data-hero-cta="pickup" href="#ablauf">Hol- &amp; Bringservice entdecken</a>
              )}
            </div>
            {/* Preis, Pakete und Abholung ohne Scrollen erreichbar (Lars, 24.12.2026). */}
            <nav className="hero__offer" data-hero aria-label="Preise und Abholung">
              <a href="#preise">Pakete ab {eur(Math.min(...aktivePakete.map((p) => p.price)))}</a>
              <Link to="/konfigurator">Preis berechnen</Link>
              <Link to="/abholservice">Ab Signature in {freePickupWord} Orten kostenlos abgeholt</Link>
            </nav>
            <div className="sh-cue" aria-hidden="true"><span>Scrollen</span><i /></div>
          </div>

          <div className="reel__chapter">
            <div className="wrap">
              <p className="kicker">Exterieur</p>
              <h2 className="chrome">Der Lack im Streiflicht.</h2>
              <p>Wir prüfen die Oberfläche und messen die Lackstärke, bevor wir polieren.</p>
            </div>
          </div>
          <div className="reel__chapter reel__chapter--inside">
            <div className="wrap">
              <p className="kicker">Interieur</p>
              <h2 className="chrome">Lederpflege im Detail.</h2>
              <p>Vom Lenkrad bis zur Sitzwange stimmen wir die Pflege auf das Material ab.</p>
            </div>
          </div>

          {/* Statement: Wort für Wort heller (nur Darstellung, Text bleibt vollständig lesbar).
              Steht im Film, damit danach keine lange schwarze Fläche kommt (Lars, 23.12.2026). */}
          <section className="sh-stmt" aria-labelledby="stmt-h">
            <div className="sh-stmt__in">
              <h2 id="stmt-h">
                {statement.split(" ").map((word, i) => (
                  <Fragment key={i}>{i > 0 && " "}<span className="sh-word">{word}</span></Fragment>
                ))}
              </h2>
              <p className="sh-stmt__p">Du kennst Leistungen und Preis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
            </div>
          </section>
        </section>

        <section className="sh-pin" id="ablauf" aria-labelledby="ablauf-h" data-steps={processSteps.length}>
          <div className="sh-pin__in">
            <div className="sh-pin__head">
              <p className="sh-eyebrow">{regional ? "Deine Anfrage für Loßburg" : "Dein Hol- und Bringservice"}</p>
              <h2 className="sh-h2" id="ablauf-h">
                <Lines text={regional ? "So läuft deine\nAnfrage für Loßburg." : "Von der Abholung\nbis zur Rückgabe"} />
              </h2>
              <p className="sh-pin__lead">
                {regional
                  ? "In Loßburg und Freudenstadt holen wir dein Auto ab dem Paket Signature kostenlos ab. Treffpunkt und Uhrzeit stimmen wir mit dir ab."
                  : "Du übergibst uns den Schlüssel. Wir übernehmen die vereinbarten Arbeiten und bringen dir dein Auto zurück."}
              </p>
            </div>
            <div className="sh-pin__body">
              <ol className="steps sh-steps">
                {processSteps.map(([t, d], i) => (
                  <li key={t} className={`step sh-step${i === 0 ? " on" : ""}`}>
                    <span className="sh-step__n" aria-hidden="true">0{i + 1}</span>
                    <h3 className="sh-step__t">{t}</h3>
                    <p>{d}</p>
                  </li>
                ))}
              </ol>
              <div className="sh-prog" aria-hidden="true">
                {processSteps.map(([t], i) => <i key={t} className={i === 0 ? "on" : undefined} />)}
              </div>
              <div className="sh-shots" aria-hidden="true">
                {stepShots.map((shot, i) => (
                  <img key={shot.src} className={i === 0 ? "on" : undefined} src={shot.src} srcSet={shot.srcSet}
                    sizes="(min-width: 900px) 46vw, 92vw" width={shot.width} height={shot.height} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="sh-hs" id="ergebnisse" aria-labelledby="ergebnisse-h" style={homeTrack}>
          <div className="sh-hs__in">
            <div className="sh-hs__head">
              <div>
                <p className="sh-eyebrow">Kundenfahrzeuge</p>
                <h2 className="sh-h2" id="ergebnisse-h">
                  {regional ? "Ergebnisse aus unserer Werkstatt." : "So sieht unsere Arbeit aus."}
                </h2>
              </div>
              <Link className="sh-hs__all" to="/galerie">Alle Ergebnisse <span aria-hidden="true">→</span></Link>
            </div>
            <div className="sh-track" tabIndex={0} role="group" aria-label="Fahrzeugfotos durchblättern">
              <div className="sh-card sh-card--film">
                <Showcase />
              </div>
              {homeGallery.map(({ src, srcSet, shape, width, height, alt, caption }) => (
                <figure key={src} className={`sh-card${shape === "w" ? " sh-card--wide" : ""}`}>
                  <img src={src} srcSet={srcSet} sizes={shape === "w" ? "(max-width: 899px) 86vw, 60vw" : "(max-width: 899px) 62vw, 34vw"}
                    width={width} height={height} alt={alt} loading="lazy" decoding="async" />
                  <figcaption>{caption}</figcaption>
                </figure>
              ))}
            </div>
            <div className="sh-hs__bar" aria-hidden="true"><i /></div>
          </div>
        </section>

        <section className="sh-ba" aria-labelledby="ba-h">
          <p className="sh-eyebrow" id="ba-h">Lackaufbereitung im Vergleich</p>
          <div className="sh-ba__stage section-comparison">
            <BeforeAfterSlider
              afterLabel="Nachher"
              afterAlt="Polierter Lack im Tageslicht"
              sizes={sectionComparisonSizes}
              instruction=""
              caption=""
            />
          </div>
          <p className="sh-ba__p">Verschiebe den Regler und vergleiche den Lack vor der Politur unter Prüflicht und danach bei Tageslicht. Abperleffekt, Innenraum und Lackfinish stammen aus freigegebenen Kundenaufträgen.</p>
        </section>

        <Packages homePath={homePath} />

        <section className="sh-loc" id="standorte" aria-labelledby="standorte-h">
          <div className="sh-loc__col">
            <p className="sh-eyebrow" id="standorte-h">Standorte</p>
            <h3>{`Büro und Fahrzeugannahme in ${site.city}`}</h3>
            <p className="loc__status">Nur nach Terminvereinbarung</p>
            <p>
              {site.street}, {site.postalCode} {site.city}
              <br />
              Öffnungszeiten {workshopCopy.compact}
              <br />
              {holiday && (
                <>
                  {holiday}
                  <br />
                </>
              )}
              Bitte komm erst nach unserer Terminbestätigung.
            </p>
            <p className="sh-loc__links">
              <Link className="sh-ul" to="/kontakt">Kontakt &amp; Anfahrt <span aria-hidden="true">→</span></Link>
              {aboutPublished && (
                <Link className="sh-ul" to="/ueber-uns">Über White-Gloss <span aria-hidden="true">→</span></Link>
              )}
            </p>
          </div>
          <div className="sh-loc__col">
            <p className="sh-eyebrow sh-eyebrow--blank" aria-hidden="true">&nbsp;</p>
            <h3>Loßburg (Kreis Freudenstadt)</h3>
            <p className="loc__status">Werkstatt ab {lossburgLocation.opening} · am Feiertag geschlossen</p>
            <p>
              {lossburgAddressLabel}
              <br />
              {lossburgHandoverNote}
            </p>
            <p>Werkstattzeiten ab Eröffnung {workshopCopy.compact}</p>
            <p>
              {regional
                ? "In Loßburg gelten dieselben Pakete und Preise wie in Horb. Den Übergabetermin vereinbaren wir persönlich."
                : "Du kannst deinen Termin vorab anfragen. In Loßburg und Freudenstadt ist der Hol- und Bringservice ab dem Paket Signature kostenlos."}
            </p>
            <p className="sh-loc__links">
              {regional ? (
                <Link className="sh-ul" to="/freudenstadt-lossburg" hash="buchung" hashScrollIntoView={BOOKING_JUMP} onClick={focusBookingHeading}>Termin in Loßburg vorab anfragen <span aria-hidden="true">→</span></Link>
              ) : (
                <Link className="sh-ul" to="/freudenstadt-lossburg">Standort Loßburg (Kreis Freudenstadt) <span aria-hidden="true">→</span></Link>
              )}
              <Link className="sh-ul" to="/abholservice/$city" params={{ city: "lossburg" }}>Fahrzeugaufbereitung mit Abholung in Loßburg <span aria-hidden="true">→</span></Link>
              <Link className="sh-ul" to="/abholservice/$city" params={{ city: "freudenstadt" }}>Freudenstadt <span aria-hidden="true">→</span></Link>
            </p>
          </div>
          <nav className="sh-loc__switch" aria-label="Standort wählen">
            <span className="sh-loc__switch-l">Dein Standort</span>
            <Link to="/" aria-current={!regional ? "page" : undefined}>
              {site.city} <small>Werkstatt</small>
            </Link>
            <Link to="/freudenstadt-lossburg" aria-current={regional ? "page" : undefined}>
              Loßburg (Kreis Freudenstadt) <small>Neueröffnung {lossburgLocation.opening}</small>
            </Link>
          </nav>
        </section>

        {studio}

        <section className="sbs sbs--bg" id="leistungen" aria-labelledby="leistungen-h">
          <SandboxBackdrop name="chrome-curves" side="r" />
          <div className="sbs__h">
            <p className="sh-eyebrow">Detailing</p>
            <h2 className="sh-h2" id="leistungen-h">
              {regional ? "Fahrzeugaufbereitung für Loßburg und Freudenstadt" : `Fahrzeugaufbereitung in ${site.city}`}
            </h2>
          </div>
          <div className="sbs__c">
            <p>
              {regional ? "Auch in Loßburg kannst du alle Leistungen anfragen, von der" : "Unsere Autoaufbereitung in Horb reicht von der"}{" "}
              <Link className="sh-ul" to="/leistungen/$slug" params={{ slug: "innenraumreinigung" }}>{heroText("Innenraumreinigung")}</Link> über{" "}
              <Link className="sh-ul" to="/leistungen/$slug" params={{ slug: "lackkorrektur" }}>Lackaufbereitung</Link> bis zur{" "}
              <Link className="sh-ul" to="/leistungen/$slug" params={{ slug: "keramikversiegelung" }}>{heroText("Keramikversiegelung")}</Link>.{" "}
              {regional
                ? "Sind Dellen oder beschädigter Lack dabei, arbeiten wir mit unseren Meisterpartnern zusammen. Vor der Politur gehört die Lackdickenmessung bei uns dazu."
                : "Dellenziehen und Lackierarbeiten koordinieren wir mit Meisterpartnern. Vor jeder Politur prüfen wir den Lack mit einer Lackdickenmessung."}
            </p>
            <div className="sh-cta">
              <Link className="btn btn--line" to="/leistungen">Alle Leistungen im Überblick</Link>
            </div>
            <div className="sh-accs">
              <details className="sh-acc">
                <summary><span>Pflege, Schutz und weitere Angebote</span><i aria-hidden="true" /></summary>
                <ul className="sh-lnk sh-lnk--s svc svc--wide">
                  {services.filter((s) => !isConsolidatedService(s.slug)).map((s) => (
                    <li key={s.slug}><Link to="/leistungen/$slug" params={{ slug: s.slug }}>{s.nav}</Link></li>
                  ))}
                  <li><Link to="/luxusfahrzeuge">Luxusfahrzeuge</Link></li>
                  <li><Link to="/b2b">Firmen, Flotten und Autohäuser</Link></li>
                  <li><Link to="/ratgeber">Ratgeber</Link></li>
                </ul>
              </details>
              <details className="sh-acc">
                <summary><span>Leistungen der Partnerbetriebe</span><i aria-hidden="true" /></summary>
                <ul className="sh-lnk sh-lnk--s hpart__grid">
                  <li><Link to="/folierung"><span>Autofolierung</span><small>Farbwechsel und Teilfolierung, vom Alltagsauto bis zur Luxuskarosserie.</small></Link></li>
                  <li><Link to="/lackierarbeiten"><span>Lackierarbeiten</span><small>Unser Lackierpartner bessert Kratzer und Steinschläge aus und lackiert ganze Bauteile.</small></Link></li>
                  <li><Link to="/dellen-druecken"><span>Dellen drücken</span><small>Parkdellen und Hagelschäden ohne Lackieren, wenn Lack und Blech es zulassen.</small></Link></li>
                  <li><Link to="/smart-repair"><span>Smart Repair</span><small>Kleine Schäden an Lack, Felgen und Innenraum gezielt reparieren.</small></Link></li>
                </ul>
              </details>
              <details className="sh-acc">
                <summary><span>Ratgeber und häufige Fragen</span><i aria-hidden="true" /></summary>
                <ul className="sh-lnk sh-lnk--s">
                  {partnerArticles.map(([slug, label]) => (
                    <li key={slug}><Link to="/ratgeber/$slug" params={{ slug }}>{label}</Link></li>
                  ))}
                  {partnerFaqs.map(([to, label]) => (
                    <li key={to}><Link to={to} hash="fragen">{label}</Link></li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
        </section>

        <section className="sbs sbs--bg" id="abholung" aria-labelledby="abholung-h">
          <SandboxBackdrop name="cockpit-wide" side="l" />
          <div className="sbs__h">
            <p className="sh-eyebrow">Abholung</p>
            <h2 className="sh-h2" id="abholung-h">
              {regional ? "Hol- & Bringservice im Kreis Freudenstadt" : "Hol- & Bringservice für dein Fahrzeug"}
            </h2>
          </div>
          <div className="sbs__c">
            <p>
              {regional
                ? "Steht dein Auto tagsüber am Arbeitsplatz in Freudenstadt oder zu Hause in Loßburg? An beiden Orten holen wir es ab dem Paket Signature kostenlos ab und bringen es zurück."
                : "Die Abholkosten richten sich nach dem Stellplatz deines Autos. Dein Ort fehlt in der Liste? Wir prüfen die Abholung für deine Adresse."}
            </p>
            <p>{workshopCopy.pickup}</p>
            <p>{pickupTierSummary()}. {pickupKeramikNote()}. Alle Beträge {site.vatNote}</p>
            <div className="sh-cta">
              <Link className="btn btn--line" to="/abholservice">Abholorte &amp; Konditionen</Link>
            </div>
            <div className="sh-accs">
              <details className="sh-acc">
                <summary><span>Abholorte und Preise ({cities.length} Orte)</span><i aria-hidden="true" /></summary>
                <p className="sh-acc__note">
                  <strong>Loßburg · kostenlos.</strong> Nenn uns den Stellplatz und deine Wunschzeit.{" "}
                  <strong>Sindelfingen · Preis nach Entfernung.</strong> Wir klären den Preis für deine Adresse vor der Zusage.
                </p>
                <ul className="sh-lnk sh-lnk--s sh-cities cities" aria-label="Abholorte und Preise">
                  {cities.map((c) => (
                    <li key={c.slug}>
                      <Link to="/abholservice/$city" params={{ city: c.slug }} aria-label={pickupCardLabel(c)}>
                        <span>{c.name}</span>
                        <small>
                          {pickupCardDistance(c) && <>{pickupCardDistance(c)} · </>}
                          <span className="city__p">{pickupCardPrice(c)}</span>
                        </small>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
        </section>

        {!regional && <WorkshopFacts />}

        <SloganMarquee />

        {booking}
      </main>
    </div>
  );
}

/** Dezenter Grauschleier-Hintergrund wie in der Sandbox (rein dekorativ). */
function SandboxBackdrop({ name, side }: { name: string; side: "l" | "r" }) {
  return (
    <div className={`sbs__bg sbs__bg--${side}`} aria-hidden="true">
      <img src={`/media/sandbox/bg-${name}.webp`} alt="" aria-hidden="true" width="1400" height="788" loading="lazy" decoding="async" />
    </div>
  );
}
