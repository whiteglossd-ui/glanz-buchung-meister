import { WorkshopFacts } from "@/components/workshop-facts";
import { Link, useRouter } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import {
  cities,
  packageServiceSlug,
  packages,
  pickupKeramikNote,
  pickupTierSummary,
  services,
  site,
  vehicleClasses,
  type PackageId,
  type VehicleClass,
} from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { atmosphereSubjects } from "@/data/partner-photos";
import { homeCopy } from "@/data/home-copy";
import { scrollFilm } from "@/data/scroll-film";
import { LazyConfigurator } from "@/components/lazy-configurator";
import { ChristmasVoucher } from "@/components/christmas-voucher";
import { LazyRundumInquiry } from "@/components/lazy-rundum-inquiry";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";
import { keepScrollOnNextNavigation, scrollToAnchor } from "@/lib/anchor-scroll";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";
import { pickupCardDistance, pickupCardLabel, pickupCardPrice } from "@/lib/city-copy";
import { isConsolidatedService } from "@/lib/seo-policy";
import { BeforeAfterSlider } from "@/components/before-after-slider";
import { chooseOnCard, quickQuote, useBookingChoice } from "@/components/booking-choice";
import { googleProfile } from "@/data/google-profile";
import { eur } from "@/lib/utils";
import "./dark-hero.css";
import "./home-partner.css";
import { initDarkHome, tweenNumber } from "@/lib/dark-motion";

const IMG = "/media/dark/gen";

/** Überschrift Wort für Wort maskiert (Einblendung wie in der Vorlage). */
function Words({ text }: { text: string }) {
  let i = 0;
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, l) => (
        <Fragment key={l}>
          {l > 0 && <br />}
          {line.split(/\s+/).filter(Boolean).map((word, w) => (
            <Fragment key={w}>
              {(w > 0 || l > 0) && " "}
              <span className="w">
                <span style={{ ["--i" as string]: i++ }}>{word}</span>
              </span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </>
  );
}

function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {/* The space keeps words apart where mobile CSS hides the break. */}
          {i > 0 && <>{" "}<br /></>}
          {line}
        </Fragment>
      ))}
    </>
  );
}

const packImage: Record<PackageId, [string, string]> = {
  basis: ["foam-sq", "Schaum auf schwarzem Lack bei der Außenreinigung"],
  premium: ["polish-sq", "Poliermaschine auf glänzendem schwarzem Lack"],
  keramik: ["beads-sq", "Abperleffekt auf keramikversiegeltem Lack"],
};

const packageDetailLabel: Record<PackageId, string> = {
  basis: "Zur Innenraumreinigung",
  premium: "Zur Lackkorrektur",
  keramik: "Zur Keramikversiegelung",
};

function atmo(name: keyof typeof atmosphereSubjects) {
  return (
    <div className="atmo" aria-hidden="true">
      <img
        src={`${IMG}/${name}-1600.webp`}
        srcSet={`${IMG}/${name}-800.webp 800w, ${IMG}/${name}-1600.webp 1600w`}
        sizes="100vw"
        alt={atmosphereSubjects[name]}
        width="1600"
        height="900"
        loading="lazy"
        decoding="async"
        data-par="0.18"
      />
    </div>
  );
}

function Packages({ homePath }: { homePath: "/" | "/freudenstadt-lossburg" }) {
  const regional = homePath === "/freudenstadt-lossburg";
  const { classId } = useBookingChoice();
  const cls = vehicleClasses.find((item) => item.id === classId)!;
  const setCls = (vehicle: VehicleClass) => chooseOnCard({ classId: vehicle.id });
  const listRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.querySelectorAll<HTMLElement>(".num").forEach((n) => {
      tweenNumber(n, Number(n.dataset.base) * cls.factor);
    });
  }, [cls]);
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
    <section className="sec sec--packs" id="preise" aria-labelledby="preise-h">
      <span id="pakete" className="anchor" aria-hidden="true" />
      {atmo("drops-wide")}
      <div className="wrap">
        <div className="packs-head">
          <div>
            <p className="label label--rule" data-reveal>02 / Pakete &amp; Preise</p>
            <h2 className="h2 chrome" id="preise-h" data-reveal>
              <Words
                text={
                  regional
                    ? "Pakete & Festpreise\nfür Loßburg & Freudenstadt"
                    : "Welche Pflege passt\nzu deinem Auto?"
                }
              />
            </h2>
          </div>
          <div className="packs-head__r" data-reveal>
            <div className="tabs" role="radiogroup" aria-label="Fahrzeugklasse" ref={tabsRef} onKeyDown={onKey}>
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
            <p className="muted small tabs__hint" aria-live="polite">
              <strong>{cls.label}:</strong> {cls.hint}
            </p>
          </div>
        </div>

        <div className="prows" ref={listRef}>
          {packages.map((p, i) => (
            <article key={p.id} className={`prow${p.featured ? " prow--rec" : ""}`} data-reveal>
              <figure className="prow__img clip">
                <img
                  src={`${IMG}/${packImage[p.id][0]}-320.webp`}
                  srcSet={`${IMG}/${packImage[p.id][0]}-320.webp 320w, ${IMG}/${packImage[p.id][0]}-800.webp 800w`}
                  sizes="(max-width: 700px) 76px, (max-width: 1100px) 110px, 132px"
                  alt={packImage[p.id][1]}
                  width="320"
                  height="320"
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <div className="prow__main">
                <div className="prow__eyebrow">
                  <span className="prow__n">0{i + 1}</span>
                  {p.featured && <span className="prow__badge">Beliebteste Wahl</span>}
                </div>
                <h3 className="prow__t">{p.name}</h3>
                <p className="prow__d">{p.kicker}</p>
                <p className="prow__meta">
                  {site.vatNote} · {p.duration}
                  {p.includesPickup ? " · Hol- & Bringservice bis 60 km inklusive" : ""}
                </p>
              </div>
              <div className="prow__price">
                <small>ab</small>
                <span>
                  <span className="num" data-base={p.price}>{p.price}</span> €
                </span>
              </div>
              <div className="prow__act">
                <Link
                  to={homePath}
                  search={{ paket: p.id }}
                  rel="nofollow"
                  hash="buchung" hashScrollIntoView={BOOKING_JUMP}
                  className={`btn ${p.featured ? "btn--solid" : "btn--line"} btn--sm`}
                  onClick={(event) => {
                    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                      chooseOnCard({ packageId: p.id });
                    }
                    focusBookingHeading(event);
                  }}
                >
                  {p.name.replace(/^White-Gloss /, "")} wählen
                </Link>
                <Link className="tlink" to="/leistungen/$slug" params={{ slug: packageServiceSlug[p.id] }}>
                  {packageDetailLabel[p.id]} <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
        <div className="packs-foot" data-reveal>
          <Link className="tlink" to="/preise">
            Alle Preise und Zusatzleistungen <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ChristmasVoucher />
      </div>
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
        <span className="showcase__time" aria-hidden="true">{timeLabel(time)} / {timeLabel(duration)}</span>
      </button>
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

const steps = [
  ["Persönliche Beratung & Festpreis", "Du schickst uns deine Anfrage. Wir besprechen den Zustand deines Autos und klären Pflegeumfang, Preis und Termin verbindlich. Erst wenn du zusagst, ist der Termin fest."],
  ["Hol- & Bringservice. Zeit für dich.", "Kein Hin- und Herfahren: Wir holen dein Fahrzeug nach Absprache bei dir zu Hause oder am Arbeitsplatz ab und bringen es aufbereitet wieder zurück. Ort, Uhrzeit und Abholkosten stehen vorher fest."],
  ["Ein fester Ansprechpartner für alles", "Vom ersten Foto bei der Übergabe bis zum letzten Finish: Lars betreut dein Auto persönlich, stimmt alle Arbeiten mit dir ab und kümmert sich um jedes Detail."],
  ["Rückgabe und Pflegetipps", "Bei der Rückgabe schauen wir uns die bearbeiteten Stellen zusammen an. Wir zeigen dir, worauf du bei der nächsten Wäsche oder bei der Pflege der Sitze achten kannst."],
];

const regionalSteps = [
  ["Wunsch und Termin klären", "Brauchst du das Auto vor einem bestimmten Tag zurück? Nenn uns den Termin gleich bei der Anfrage. Wir schauen mit dir, welche Arbeiten in dieser Zeit sinnvoll sind."],
  ["Treffpunkt vereinbaren", "Schreib uns die Adresse in Loßburg oder Freudenstadt, an der dein Fahrzeug steht. Wir vereinbaren die Übergabe und du erfährst vorab, was die Abholung kostet."],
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
  const [enteredPackage, setEnteredPackage] = useState(initialPackage);
  // A package deep link takes precedence on entry, then the visitor owns the selection.
  useEffect(() => {
    if (initialPackage) chooseOnCard({ packageId: initialPackage });
    setEnteredPackage(undefined);
  }, [initialPackage]);
  const packageId = enteredPackage ?? choice.packageId;
  const quote = quickQuote({ packageId, classId: choice.classId }, regional);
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
  function selectMode(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const hash = event.currentTarget.hash === "#paket-formular" ? "buchung" : "rundum-anfrage";
    if (hash === "buchung") {
      setOpened(true);
      requestAnimationFrame(() => {
        if (!classic.current) return;
        classic.current.focus({ preventScroll: true });
        scrollToAnchor(classic.current);
      });
    }
    if (window.location.hash.slice(1) !== hash) {
      keepScrollOnNextNavigation(event.currentTarget);
      void router.navigate({ to: ".", search: true, hash, resetScroll: false, hashScrollIntoView: false });
    }
  }
  return (
    <section className="sec" id="buchung" aria-labelledby="buchung-heading">
      <span id="termin" className="anchor" aria-hidden="true" />
      <div className="wrap book quick-book">
        <div className="book__intro" data-booking-promise>
          <p className="label label--rule">01 / Termin &amp; Rundum-Service</p>
          <h2 className="h2 chrome book__title">
            {regional ? "Termin für Loßburg anfragen" : "Was braucht dein Auto?"}
          </h2>
          <p className="book__lead">
            {regional
              ? "Wähle dein Paket für Loßburg. Bis zur Eröffnung übernehmen wir die Aufbereitung in Horb."
              : "Wähle Paket und Fahrzeugklasse für deinen Startpreis. Deine Anfrage bleibt unverbindlich."}
          </p>
          <p className="small book__note">{workshopCopy.booking}</p>
          <details className="book__details">
            <summary>So laufen Angebot und Abholung ab</summary>
            <div className="book__facts">
              <strong>Pflege und Reparatur aus einer Hand</strong>
              <p className="muted small">Du kennst Leistungen und Festpreis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
              <p className="muted small">Dein Servicegebiet: {serviceArea}. Den Abholpreis klären wir vor deiner Zusage.</p>
            </div>
          </details>
        </div>

        <div className="cfg wgt-booking quick-card" data-booking-form aria-labelledby="buchung-heading">
          <h2 className="h3 h3--lg" id="buchung-heading" tabIndex={-1}>Jetzt Termin anfragen</h2>
          <p className="quick-pickup">
            <strong>Abholung gewünscht?</strong>{" "}
            Wir holen dein Auto nach Absprache zu Hause oder am Arbeitsplatz ab und bringen es aufbereitet zurück.
          </p>
          <fieldset className="quick-options">
            <legend>Paket</legend>
            <div className="quick-pills">
              {packages.map((p) => (
                <button key={p.id} type="button" aria-pressed={packageId === p.id}
                  onClick={() => chooseOnCard({ packageId: p.id })}>
                  {p.name.replace(/^White-Gloss /, "")}
                </button>
              ))}
              <button type="button" aria-pressed={!packageId}
                onClick={() => chooseOnCard({ packageId: undefined })}>Weiß ich noch nicht</button>
            </div>
          </fieldset>
          <fieldset className="quick-options">
            <legend>Fahrzeugklasse</legend>
            <div className="quick-pills quick-pills--vehicle">
              {vehicleClasses.map((vehicle) => (
                <button key={vehicle.id} type="button" aria-pressed={choice.classId === vehicle.id}
                  onClick={() => chooseOnCard({ classId: vehicle.id })}>
                  {vehicle.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <div className="quick-total" aria-live="polite" aria-atomic="true">
              <span>{quote.label} · {quote.vehicle.label}</span>
              <strong>{quote.price === undefined ? "Nach Beratung" : `ab ${eur(quote.price)}`}
                {quote.price !== undefined && <small>{site.vatNote}</small>}
              </strong>
            </div>
            <a className="quick-whatsapp" href={quote.whatsapp} target="_blank" rel="noopener noreferrer">
              PER WHATSAPP ANFRAGEN <span aria-hidden="true">→</span>
            </a>
          </div>
          <nav className="quick-links relative" id="anfrage-heading" tabIndex={-1} aria-label="Art der Anfrage">
            {["service", "rundum-service", "rundum-anfrage"].map((id) => (
              <span key={id} id={id} className="anchor" aria-hidden="true" />
            ))}
            <a href="#paket-formular" data-keep-scroll onClick={selectMode} aria-current={!rundum ? "location" : undefined}
              aria-expanded={classicOpen && !rundum} aria-controls="paket-formular">
              Klassisches Anfrageformular öffnen
            </a>
            <a href="#rundum-anfrage" data-keep-scroll onClick={selectMode}
              aria-current={rundum ? "location" : undefined} aria-controls="rundum-formular">
              Rundum-Service ohne Paketwahl
            </a>
          </nav>
          <p className="quick-phone">Oder direkt anrufen: <a href={site.phoneHref}>{site.phoneDisplay}</a></p>
          <div id="paket-formular" ref={classic} tabIndex={-1} hidden={rundum || !classicOpen}>
            {classicOpen && <LazyConfigurator eager initialCity={initialCity} />}
          </div>
          <div id="rundum-formular" hidden={!rundum}>
            <p className="muted small cfg__intro">
              Wähle aus, wobei wir helfen dürfen. Du bekommst ein persönliches Angebot, bevor du zusagst.
            </p>
            <LazyRundumInquiry />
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
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? initDarkHome(ref.current) : undefined), []);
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

  return (
    <div className="wgt wgt-root" ref={ref}>
      <main id="main-content" tabIndex={-1} data-home="dark">
        {jsonLd}
        {/* Die erste Ansicht fließt mit der Seite. Das Bild reserviert keinen Scrollweg. */}
        <section className="reel" id="top" aria-label={site.name}>
          <picture aria-hidden="true">
            <source media={scrollFilm.mobileQuery} type="image/webp" srcSet={scrollFilm.mobilePoster} />
            <img
              className="reel__poster"
              src={scrollFilm.desktopPoster}
              alt="Schwarzes Fahrzeug unter gedämpftem Studiolicht"
              width={1280}
              height={720}
              fetchPriority="high"
              decoding="sync"
            />
          </picture>
          <div className="reel__shade" aria-hidden="true" />

          <div className="reel__ch reel__ch--0">
            {regional && (
              <p className="hero__badge" data-hero data-opening-badge>
                <span aria-hidden="true" />Neueröffnung {lossburgLocation.opening}
              </p>
            )}
            <a id="bewertungen" className="hero__rating" href={googleProfile.url} target="_blank" rel="noopener noreferrer"
              aria-label="4,9 von 5 Sternen aus 21 Google-Bewertungen – Google-Unternehmensprofil öffnen">
              <span aria-hidden="true">★★★★★</span> 4,9 von 5 · 21 Google-Bewertungen
            </a>
            <p className="kicker" data-hero>Hol- und Bringservice · {regional ? "Loßburg (Kreis Freudenstadt)" : site.city}</p>
            <h1 className="hero__title chrome" data-hero><Lines text={heroTitle} /></h1>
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
            <div className="hero__trust" data-hero data-hero-trust>
              <p><strong>Dein Fahrzeug in guten Händen</strong></p>
              <span>Persönliche Fahrzeugannahme · Ein fester Ansprechpartner · Transparente Festpreise</span>
            </div>
            <nav className="hero__loc" data-hero aria-label="Standort wählen">
              <span className="hero__loc-l">Dein Standort</span>
              <Link to="/" aria-current={!regional ? "page" : undefined}>
                {site.city} <small>Werkstatt</small>
              </Link>
              <Link to="/freudenstadt-lossburg" aria-current={regional ? "page" : undefined}>
                Loßburg (Kreis Freudenstadt) <small>Neueröffnung {lossburgLocation.opening}</small>
              </Link>
            </nav>
          </div>
        </section>

        {booking}

        {studio}

        <Packages homePath={homePath} />

        {/* Die Laufschrift bewegt sich unabhängig vom Scrollen. */}
        <section className="pin" aria-hidden="true">
          <div className="pin__stick">
            <figure className="pin__img">
              <img
                src={`${IMG}/headlight-wide-1600.webp`}
                srcSet={`${IMG}/headlight-wide-800.webp 800w, ${IMG}/headlight-wide-1600.webp 1600w`}
                sizes="100vw"
                alt={atmosphereSubjects["headlight-wide"]}
                width="1600"
                height="900"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div className="ribbon" lang="en">
              <div className="ribbon__track">
                {[0, 1].map((copy) => (
                  <span className="ribbon__copy" key={copy}>
                    <strong>NO COMPROMISE.</strong>
                    <strong>ONLY RESULTS.</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="sec" id="ergebnisse" aria-labelledby="ergebnisse-h">
          <div className="wrap">
            <div className="sec__head">
              <div>
                <p className="label label--rule" data-reveal>03 / Kundenfahrzeuge</p>
                <h2 className="h2 chrome" id="ergebnisse-h" data-reveal>
                  <Words text={regional ? "Ergebnisse aus\nunserer Werkstatt." : "So sieht unsere\nArbeit aus."} />
                </h2>
              </div>
              <Link className="tlink" to="/galerie" data-reveal>Alle Ergebnisse <span aria-hidden="true">→</span></Link>
            </div>
            <div className="works">
              <article className="work" data-reveal>
                <BeforeAfterSlider
                  afterLabel="Nachher"
                  afterAlt="Polierter Lack im Tageslicht"
                  sizes="(min-width: 1000px) 57vw, 95vw"
                  instruction=""
                  caption=""
                />
                <div className="work__body">
                  <h3 className="h3">Lackaufbereitung im Vergleich</h3>
                  <p className="muted">Zieh den Griff nach links oder rechts: Vergleiche den Lack vor der Politur unter Prüflicht und danach im Tageslicht.</p>
                </div>
              </article>
              <Showcase />
            </div>
            <p className="muted small works__note">Abperleffekt, Innenraum und Lackfinish aus freigegebenen Kundenaufträgen.</p>
          </div>
        </section>

        {/* Horizontale Atelier-Galerie */}
        <section className="hg" aria-label="Ausgewählte Kundenfahrzeuge">
          <div className="hg__stick">
            <div className="hg__track" tabIndex={0} role="group" aria-label="Fahrzeugfotos durchblättern">
              {gallery.map(({ src, srcSet, sizes, shape, width, height, alt }, i) => (
                <figure key={src} className={`hg__f hg__f--${shape}`}>
                  <img src={src} srcSet={srcSet} sizes={sizes} width={width} height={height} alt={alt} loading="lazy" decoding="async" />
                  <span className="hg__n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                </figure>
              ))}
            </div>
          </div>
        </section>


        <section className="sec" id="ablauf" aria-labelledby="ablauf-h">
          <div className="wrap process">
            <div className="process__intro">
              <div className="process__stick">
                <p className="label label--rule" data-reveal>04 / Dein Hol- und Bringservice</p>
                <h2 className="h2 chrome" id="ablauf-h" data-reveal>
                  <Words text={regional ? "So läuft deine\nAnfrage für Loßburg." : "Ein Ansprechpartner.\nAlles für dein Auto."} />
                </h2>
                <p className="muted" data-reveal>
                  {regional
                    ? "Du bist in Loßburg oder Freudenstadt? Sag uns, wo wir dein Auto übernehmen können. Bis zur Eröffnung der Werkstatt in Loßburg übernehmen wir die Aufbereitung in Horb und bringen dir das Auto danach zurück."
                    : "Du gibst uns den Schlüssel zu Hause oder am Arbeitsplatz. Wir kümmern uns um die Abholung und den Rest. Von der ersten Frage bis zur Rückgabe hast du bei uns einen festen Ansprechpartner."}
                </p>
                <p className="small" data-reveal>Dein Servicegebiet: {serviceArea}.</p>
                <figure className="process__img clip" data-reveal>
                  <img src="/media/atmosphere/interior-1440.webp" alt="Innenraum eines Fahrzeugs in der Werkstatt" width="1440" height="810" loading="lazy" decoding="async" />
                </figure>
                <Link className="tlink" to="/qualitaet" data-reveal>Ein Blick in die Werkstatt <span aria-hidden="true">→</span></Link>
              </div>
            </div>
            <ol className="steps">
              {(regional ? regionalSteps : steps).map(([t, d], i) => (
                <li key={t} className="step" data-reveal>
                  <span className="step__n">0{i + 1}</span>
                  <div>
                    <div className="h3">{t}</div>
                    <p className="muted">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>


        <section className="sec" id="leistungen" aria-labelledby="leistungen-h">
          {atmo("chrome-curves")}
          <div className="wrap">
            <div className="services">
              <div>
                <p className="label label--rule" data-reveal>05 / Detailing</p>
                <h2 className="h2 chrome" id="leistungen-h" data-reveal>
                  <Words text={regional ? "Fahrzeugaufbereitung für\nLoßburg und Freudenstadt" : `Fahrzeugaufbereitung\nin ${site.city}`} />
                </h2>
              </div>
              <p className="muted lead-r" data-reveal>
                {regional ? "Für deinen Termin in Loßburg kannst du dieselben Leistungen wie in Horb anfragen, von der" : "Autopflege passend zu deinem Fahrzeug: von der"}{" "}
                <Link to="/leistungen/$slug" params={{ slug: "innenraumreinigung" }}>Innenraumreinigung</Link> über{" "}
                <Link to="/leistungen/$slug" params={{ slug: "lackkorrektur" }}>Lackaufbereitung</Link> und{" "}
                <Link to="/leistungen/$slug" params={{ slug: "keramikversiegelung" }}>Keramikversiegelung</Link>.{" "}
                {regional
                  ? "Sind Dellen oder beschädigter Lack dabei, arbeiten wir mit unseren Meisterpartnern zusammen. Vor der Politur gehört die Lackdickenmessung bei uns dazu."
                  : "Dellenziehen und Lackierarbeiten koordinieren wir mit Meisterpartnern. Vor jeder Politur prüfen wir den Lack mit einer Lackdickenmessung."}
              </p>
            </div>
            <details className="home-disclosure">
              <summary>Dienstleistungen im Überblick</summary>
              <ul className="svc svc--wide">
                {services.filter((s) => !isConsolidatedService(s.slug)).map((s) => (
                  <li key={s.slug}><Link to="/leistungen/$slug" params={{ slug: s.slug }}>{s.nav}</Link></li>
                ))}
                <li><Link to="/folierung">Autofolierung und Farbwechsel</Link></li>
                <li><Link to="/lackierarbeiten">Lackierarbeiten</Link></li>
                <li><Link to="/dellen-druecken">Dellen drücken und Hagelschäden</Link></li>
                <li><Link to="/smart-repair">Smart Repair</Link></li>
                <li><Link to="/folierung-smart-repair">Folierung, Lack und Smart Repair</Link></li>
                <li><Link to="/luxusfahrzeuge">Luxusfahrzeuge</Link></li>
                <li><Link to="/b2b">Firmen, Flotten und Autohäuser</Link></li>
                <li><Link to="/ratgeber">Ratgeber</Link></li>
              </ul>
            </details>
            <div className="hpart" data-reveal>
              <p className="label label--rule">Mit Partnerbetrieben</p>
              <h3 className="h3 hpart__title">Folieren, Lackieren, Dellen drücken, Smart Repair.</h3>
              <details className="home-disclosure">
                <summary>Leistungen der Partnerbetriebe</summary>
                <ul className="hpart__grid">
                  <li>
                    <Link to="/folierung" className="hpart__card">
                      <span className="hpart__num" aria-hidden="true">01</span>
                      <span className="hpart__name">Autofolierung</span>
                      <span className="muted">Farbwechsel und Teilfolierung, vom Alltagsauto bis zur Luxuskarosserie.</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/lackierarbeiten" className="hpart__card">
                      <span className="hpart__num" aria-hidden="true">02</span>
                      <span className="hpart__name">Lackierarbeiten</span>
                      <span className="muted">Kratzer, Steinschläge und Bauteile, ausgeführt vom Lackierbetrieb.</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/dellen-druecken" className="hpart__card">
                      <span className="hpart__num" aria-hidden="true">03</span>
                      <span className="hpart__name">Dellen drücken</span>
                      <span className="muted">Parkdellen und Hagelschäden ohne Lackieren, wenn Lack und Blech es zulassen.</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/smart-repair" className="hpart__card">
                      <span className="hpart__num" aria-hidden="true">04</span>
                      <span className="hpart__name">Smart Repair</span>
                      <span className="muted">Kleine Schäden an Lack, Felgen und Innenraum gezielt reparieren.</span>
                    </Link>
                  </li>
                </ul>
              </details>
              <details className="home-disclosure">
                <summary>Ratgeber und häufige Fragen</summary>
                <div className="hpart__more">
                  <p className="hpart__more-t">Ratgeber</p>
                  <ul className="hpart__links">
                    {partnerArticles.map(([slug, label]) => (
                      <li key={slug}>
                        <Link to="/ratgeber/$slug" params={{ slug }}>{label}</Link>
                      </li>
                    ))}
                  </ul>
                  <p className="hpart__more-t">Häufige Fragen</p>
                  <ul className="hpart__links">
                    {partnerFaqs.map(([to, label]) => (
                      <li key={to}>
                        <Link to={to} hash="fragen">{label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </div>
          </div>
        </section>

        <section className="sec" id="standorte" aria-labelledby="standorte-h">
          <div className="wrap">
            <p className="label label--rule" id="standorte-h" data-reveal>06 / Standorte</p>
            <div className="locs">
              <article className="loc" data-reveal>
                <figure className="loc__img clip">
                  <img src="/media/atmosphere/exterior-1440.webp" alt="Fahrzeug vor der Werkstatt" width="1440" height="900" loading="lazy" decoding="async" />
                </figure>
                <h2 className="h2 h2--md chrome"><Lines text={`Werkstatt in\n${site.city}`} /></h2>
                <p className="loc__status">Nur nach Terminvereinbarung</p>
                <p className="muted">
                  {site.street}, {site.postalCode} {site.city}
                  <br />
                  Werkstattzeiten {workshopCopy.compact}
                </p>
                <div className="loc__links">
                  <Link className="tlink" to="/kontakt">Kontakt &amp; Anfahrt <span aria-hidden="true">→</span></Link>
                  {aboutPublished && (
                    <Link className="tlink" to="/ueber-uns">Über White-Gloss <span aria-hidden="true">→</span></Link>
                  )}
                </div>
              </article>
              <article className="loc" data-reveal>
                <figure className="loc__img clip">
                  <img src="/media/atmosphere/paint-1440.webp" alt="Lackoberfläche unter Prüflicht" width="1440" height="900" loading="lazy" decoding="async" />
                  <span className="pack__tag">Neueröffnung {lossburgLocation.opening}</span>
                </figure>
                <h2 className="h2 h2--md chrome"><Lines text={"Werkstatt in\nLoßburg (Kreis Freudenstadt)"} /></h2>
                <p className="loc__status">Neueröffnung {lossburgLocation.opening}</p>
                <p className="muted">
                  {lossburgAddressLabel}
                  <br />
                  {lossburgHandoverNote}
                  <br />
                  Werkstattzeiten ab Eröffnung {workshopCopy.compact}
                </p>
                <p className="muted">
                  {regional
                    ? "Du kannst deinen Wunschtermin für Loßburg schon jetzt nennen. Für die Auswahl gelten dieselben Pakete und Preise wie in Horb. Wo und wann wir uns zur Übergabe treffen, klären wir mit dir persönlich."
                    : "Gleiche Pakete, Preise und Zusatzleistungen wie in Horb. Termine für Loßburg kannst du schon jetzt vorab anfragen. Bis zur Eröffnung holen wir dein Auto in Loßburg, Freudenstadt und im Landkreis Freudenstadt ab und bereiten es in Horb am Neckar auf."}
                </p>
                <div className="loc__links">
                  {regional ? (
                    <Link className="tlink" to="/freudenstadt-lossburg" hash="buchung" hashScrollIntoView={BOOKING_JUMP} onClick={focusBookingHeading}>Termin in Loßburg vorab anfragen <span aria-hidden="true">→</span></Link>
                  ) : (
                    <Link className="tlink" to="/freudenstadt-lossburg">Standort Loßburg (Kreis Freudenstadt) <span aria-hidden="true">→</span></Link>
                  )}
                  <Link className="tlink" to="/abholservice/$city" params={{ city: "lossburg" }}>Loßburg <span aria-hidden="true">→</span></Link>
                  <Link className="tlink" to="/abholservice/$city" params={{ city: "freudenstadt" }}>Freudenstadt <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="sec" id="abholung" aria-labelledby="abholung-h">
          {atmo("wheel-wide")}
          <div className="wrap pickup">
            <div className="pickup__intro">
              <p className="label label--rule" data-reveal>07 / Abholung</p>
              <h2 className="h2 chrome" id="abholung-h" data-reveal>
                <Words text={regional ? "Hol- & Bringservice\nim Kreis Freudenstadt" : "Hol- & Bringservice\nfür dein Fahrzeug"} />
              </h2>
              <p className="muted" data-reveal>
                {regional
                  ? "Steht dein Auto tagsüber am Arbeitsplatz in Freudenstadt oder zu Hause in Loßburg? Für die Abholung zählt der tatsächliche Stellplatz. Nenn uns die Adresse, dann sprechen wir Kosten und Rückgabe mit dir ab."
                  : "Keine Zeit, dein Fahrzeug selbst vorbeizubringen? Auf Wunsch holen wir es bei dir ab und bringen es nach der Aufbereitung wieder zurück. Die Kosten richten sich nach deinem Standort. Für Orte außerhalb der Übersicht prüfen wir die Abholung individuell."}
              </p>
              <p className="muted" data-reveal>{workshopCopy.pickup}</p>
              <p className="muted small" data-reveal>
                {pickupTierSummary()}. {pickupKeramikNote()}. Alle Beträge {site.vatNote}
              </p>
              <Link className="tlink" to="/abholservice" data-reveal>Abholorte &amp; Konditionen <span aria-hidden="true">→</span></Link>
            </div>
            <details className="home-disclosure">
              <summary>Abholorte und Preise ({cities.length} Orte)</summary>
              <ul className="cities" aria-label="Abholorte und Preise">
                {cities.map((c) => (
                  <li key={c.slug}>
                    <Link
                      className={`city${c.km === 0 ? " city--home" : ""}`}
                      to="/abholservice/$city"
                      params={{ city: c.slug }}
                      aria-label={pickupCardLabel(c)}
                    >
                      <span className="city__name">{c.name}</span>
                      <span className="city__row">
                        {pickupCardDistance(c) && <span>{pickupCardDistance(c)}</span>}
                        <span className="city__p">{pickupCardPrice(c)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="pickup__notes">
                <p className="muted small">
                  <strong>Loßburg · Preis nach Adresse.</strong> Nenn uns den Stellplatz. Wir bestätigen die Kosten vorab.
                </p>
                <p className="muted small">
                  <strong>Sindelfingen · auf Anfrage.</strong> Wir berechnen die Abholung für deine Adresse.
                </p>
              </div>
            </details>
          </div>
        </section>

        {!regional && <div className="wrap"><WorkshopFacts /></div>}
      </main>
    </div>
  );
}
