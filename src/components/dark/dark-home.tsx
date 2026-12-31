import { AfterPaintPicture } from "@/components/after-paint-picture";
import { PackageLink } from "@/components/offer-facts";
import { WorkshopFacts } from "@/components/workshop-facts";
import { Link } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  cities,
  aktivePakete,
  freePickupWord,
  pickupKeramikNote,
  pickupTierSummary,
  services,
  site,
  vehicleClasses,
} from "@/data/site";
import { holidayNotice, workshopCopy } from "@/data/workshop-hours";
import { homeCopy } from "@/data/home-copy";
import { homeHero } from "@/data/scroll-film";
import { ChristmasVoucher } from "@/components/christmas-voucher";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";
import { pickupCardDistance, pickupCardLabel, pickupCardPrice } from "@/lib/city-copy";
import { isConsolidatedService } from "@/lib/seo-policy";
import { BeforeAfterSlider, sectionComparisonSizes } from "@/components/before-after-slider";
import { klassenPreis } from "@/data/prices";
import { KonfiguratorCta } from "@/components/konfigurator-cta";
import type { KonfiguratorWunsch } from "@/lib/konfigurator-wunsch";
import { GoogleRating } from "@/components/google-rating";
import { eur, money } from "@/lib/utils";
import { heroText } from "@/components/hero-text";
import { SloganMarquee } from "./slogan-marquee";
import { AutoEinstieg } from "./auto-einstieg";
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
  const [classId, setClassId] = useState(vehicleClasses[0].id);
  const cls = vehicleClasses.find((item) => item.id === classId) ?? vehicleClasses[0];
  const setCls = (vehicle: { id: typeof classId }) => setClassId(vehicle.id);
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
          <article key={p.id} data-lack={p.id} className={`prow sh-pkg${p.featured ? " prow--rec sh-pkg--rec" : ""}`}>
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
              <PackageLink pack={p} regional={regional} className="btn btn--line">
                Paketdetails<span className="sr-only">{` für ${p.name.replace("White-Gloss ", "")}`}</span>
              </PackageLink>
            </div>
          </article>
        ))}
      </div>
      <p className="sh-pk__note">
        Den Hol- und Bringservice gibt es ab Signature, <Link className="sh-ul" to="/abholservice">in {freePickupWord} Orten kostenlos</Link>.
      </p>
      <p className="sh-pk__note">
        <KonfiguratorCta wunsch={regional ? { standort: "lossburg" } : undefined}>Preis für dein Auto berechnen</KonfiguratorCta>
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

/** Bilderstapel "So gehen Autos bei uns raus" (Auftrag 30.12.2026): Foto, Bereich, Titel, Satz, Bildausschnitt und passende Leistung. */
const workShots = ([
  [0, "Exterieur", "Linien aus Licht", "Im schwarzen Lack siehst du, wie sauber er spiegelt.", "50% 42%", "lackkorrektur", "Lackaufbereitung und Politur"],
  [8, "Exterieur", "Die Front mit Tiefe", "Motorhaube, Scheinwerfer und Grill an einem Kundenfahrzeug.", "50% 40%", "keramikversiegelung", "Keramikversiegelung für den Lack"],
  [4, "Exterieur", "Bis in den Radlauf", "Felge, Reifen und Radlauf gehören für uns zusammen.", "50% 72%", "fahrzeugaufbereitung", "Fahrzeugaufbereitung innen und außen"],
  [6, "Interieur", "Leder, Naht für Naht", "Gesteppter Sitz und Türverkleidung in hellem Leder.", "50% 60%", "lederpflege", "Lederpflege fürs Auto"],
  [9, "Interieur", "Ruhe im Cockpit", "Mittelkonsole, Schalter und Lüftungsdüsen im Detail.", "50% 34%", "innenraumreinigung", "Innenraumreinigung beim Auto"],
] as const).map(([index, area, title, text, focus, slug, link]) => ({ ...gallery[index], area, title, text, focus, slug, link }));
/** Stimmungsbilder zu den vier Schritten (reine Dekoration). Echte Kundenautos stehen direkt danach unter „Ergebnisse“. */
const stepShots = [["chrome-curves", 788], ["taillight", 700], ["drops-wide", 788], ["leather-wide", 788]] as const;
const steps = [
  ["Persönliche Beratung & Preis", "Schick uns deine Wünsche, gern mit Foto. Du erfährst, was sinnvoll ist und was es kostet."],
  ["Abholung vereinbaren", "Du sagst uns, wo dein Auto steht. Uhrzeit und Abholpreis kennst du, bevor du zusagst."],
  ["Arbeiten abstimmen", "Lars hält den Zustand fest und stimmt alles ab, auch mit den Partnerbetrieben."],
  ["Rückgabe und Pflegetipps", "Wir bringen dein Auto zurück und sagen dir, wie es lange so bleibt."],
];

const regionalSteps = [
  ["Wunsch und Termin klären", "Brauchst du das Auto vor einem bestimmten Tag zurück? Nenn uns den Termin gleich bei der Anfrage. Wir schauen mit dir, welche Arbeiten in dieser Zeit sinnvoll sind."],
  ["Treffpunkt vereinbaren", "Schreib uns die Adresse in Loßburg oder Freudenstadt, an der dein Fahrzeug steht. Wir vereinbaren die Übergabe. Ab dem Paket Signature ist die Abholung in beiden Orten kostenlos."],
  ["Ein Ansprechpartner für dein Auto", "Ob Flecken im Sitz oder eine Schramme am Lack: Du besprichst alles direkt mit uns. Falls ein Partnerbetrieb gebraucht wird, übernehmen wir die Abstimmung."],
  ["Gemeinsam ums Auto gehen", "Bei der Rückgabe zeigen wir dir, was wir gemacht haben. Wenn du wissen willst, wie du den Sitz oder die frisch polierte Fläche pflegst, schauen wir es uns direkt am Auto an."],
];

/** Der Weg zur Anfrage: drei Schritte im Konfigurator (Lars, 25.12.2026, ersetzt Paketkarte und Buchungsformular). */
const anfrageSchritte = [
  ["Auto auswählen", "Marke, Modell und Baujahr. Die Größe erkennen wir selbst."],
  ["Zustand angeben", "Ein paar kurze Fragen zu Innenraum, Lack und Besonderheiten."],
  ["Preis sehen und Termin wünschen", "Du bekommst eine Empfehlung mit Gesamtpreis und schickst uns deinen Wunschtag."],
];

/** Terminanfrage auf der Startseite. Die Anker (#buchung, #rundum-anfrage …) bleiben, weil Anzeigen und Texte sie verlinken. */
function DarkBooking({
  regional,
  wunsch,
  serviceArea,
}: {
  /** Was der Link schon mitbringt: Paket, Ort, Leistung oder Partnerleistung. */
  wunsch?: KonfiguratorWunsch;
  serviceArea: string;
  regional: boolean;
}) {
  return (
    <section className="sh-end" id="buchung" aria-labelledby="buchung-heading">
      {["termin", "service", "rundum-service", "rundum-anfrage"].map((id) => <span key={id} id={id} className="anchor" aria-hidden="true" />)}
      <div className="sh-end__in">
        <div className="sh-end__head" data-booking-promise>
          <p className="sh-eyebrow">Pflege und Reparatur aus einer Hand</p>
          <h2 className="sh-end__title" id="buchung-heading" tabIndex={-1}>{regional ? "Termin für Loßburg anfragen." : "Gib uns den Schlüssel."}</h2>
          <p className="sh-end__p">Du kennst Leistungen und Preis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
          <p className="sh-end__p">
            {regional ? "Ab Signature holen wir dein Auto kostenlos ab und bringen es zurück." : "Ab Signature holen wir dein Auto zu Hause oder am Arbeitsplatz ab. Ort, Zeit und Kosten klären wir vorab."}
          </p>
          <p className="sh-end__note">{workshopCopy.booking}</p>
          <p className="sh-end__note">Dein Servicegebiet: {serviceArea}. Den Abholpreis klären wir vor deiner Zusage.</p>
        </div>

        <div className="sh-weg" data-booking-form>
          <ol className="sh-weg__liste">
            {anfrageSchritte.map(([titel, text]) => (
              <li key={titel}><h3>{titel}</h3><p>{text}</p></li>
            ))}
          </ol>
          <KonfiguratorCta
            className="btn btn--solid sh-weg__knopf"
            data-anfrage-start=""
            wunsch={{ ...wunsch, ...(regional ? { standort: "lossburg" } : {}) }}
          >
            Preis berechnen <span aria-hidden="true">→</span>
          </KonfiguratorCta>
          <p className="sh-weg__direkt">
            Lieber persönlich? Telefon <a className="sh-ul" href={site.phoneHref}>{site.phoneDisplay}</a> oder{" "}
            <a className="sh-ul" href={site.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          </p>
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
      // Bei reduzierter Bewegung bleibt das fertig beleuchtete Standbild, sonst das erste Filmbild.
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        source?.remove();
        image.src = homeHero.still;
        return;
      }
      if (source?.dataset.srcset) source.srcset = source.dataset.srcset;
      image.src = image.dataset.src || homeHero.desktop;
    };
    if (document.readyState === "complete") {
      show();
      return;
    }
    window.addEventListener("load", show, { once: true });
    return () => window.removeEventListener("load", show);
  }, [root]);
}

/** Intro im Hero: läuft einmal und bleibt auf dem letzten Bild stehen, an das der Scrollfilm anschließt.
 * Blockiert der Browser die Wiedergabe, bleibt das fertig beleuchtete Standbild darunter sichtbar. */
function HeroIntro() {
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = film.current;
    if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Ohne Wiedergabe steht das fertig beleuchtete Bild da, nicht das dunkle erste Filmbild.
    const showStill = () => {
      video.dataset.blocked = "";
      const poster = video.parentElement?.querySelector<HTMLImageElement>(".reel__poster");
      if (!poster) return;
      poster.parentElement?.querySelector("source")?.remove();
      poster.src = homeHero.still;
    };
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let idle = 0;
    const start = () => {
      if (connection?.saveData) {
        showStill();
        return;
      }
      for (const source of video.querySelectorAll("source")) {
        if (source.dataset.src) source.src = source.dataset.src;
      }
      video.preload = "auto";
      video.muted = true;
      video.load();
      void video.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        showStill();
      });
    };
    // Startet von selbst (Lars, 31.12.2026), aber erst nach dem Laden: Standbild, Schrift und CSS
    // bekommen die erste Darstellung allein.
    const schedule = () => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 500 });
      else start();
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idle) window.cancelIdleCallback?.(idle);
    };
  }, []);
  return (
      <video ref={film} className="sh-hero__film" muted playsInline preload="none"
        width={1920} height={1080} disablePictureInPicture aria-hidden="true" tabIndex={-1}>
        <source media={homeHero.mobileQuery} data-src={homeHero.introMobile} type="video/mp4" />
        <source data-src={homeHero.introWebm} type="video/webm" />
        <source data-src={homeHero.intro} type="video/mp4" />
      </video>
  );
}

export function DarkHome({
  location = "horb",
  title = homeCopy.title,
  lead = homeCopy.lead,
  wunsch,
  jsonLd,
  studio,
  aboutPublished = false,
}: {
  aboutPublished?: boolean;
  location?: "horb" | "lossburg";
  title?: string;
  lead?: string;
  /** Was der Link schon mitbringt: Paket, Ort, Leistung oder Partnerleistung. */
  wunsch?: KonfiguratorWunsch;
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
      wunsch={wunsch}
      serviceArea={serviceArea}
    />
  );

  const statement = "Ein Dienstleister.\nEine Rechnung.\nHol- und Bringservice.";
  const processSteps = regional ? regionalSteps : steps;

  return (
    <div className="wgt wgt-root" ref={ref}>
      <main id="main-content" tabIndex={-1} data-home="dark">
        {jsonLd}
        {/* Sandbox-Aufbau (15.12.2026): Intro-Film im Hero, darunter die Fahrt auf den Impala als Scrollfilm. */}
        <section className="reel" id="top" aria-label={site.name}>
          <div className="reel__media" aria-hidden="true">
            {/* Intro und Scrollfilm teilen sich diesen Rahmen. home-scroll-film fährt ihn beim
                Scrollen bildfüllend auf und setzt den Scrollfilm hinter das <picture>. */}
            <div className="reel__stage" suppressHydrationWarning>
              <picture aria-hidden="true">
                <source media={homeHero.mobileQuery} data-srcset={homeHero.mobile} suppressHydrationWarning />
                <img
                  className="reel__poster"
                  src={blankPixel}
                  data-src={homeHero.desktop}
                  suppressHydrationWarning
                  alt="" aria-hidden="true"
                  width={1600}
                  height={900}
                  decoding="async"
                />
              </picture>
              <HeroIntro />
            </div>
            <div className="reel__shade" aria-hidden="true" />
          </div>

          <div className="reel__ch reel__ch--0">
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
              <KonfiguratorCta data-hero-cta="booking" wunsch={regional ? { standort: "lossburg" } : undefined}>
                Preis berechnen <span className="arr" aria-hidden="true">→</span>
              </KonfiguratorCta>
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
              <Link to="/abholservice">Ab Signature in {freePickupWord} Orten kostenlos abgeholt</Link>
            </nav>
            <div className="sh-cue" aria-hidden="true"><span>Scrollen</span><i /></div>
          </div>

          <div className="reel__chapter reel__chapter--light">
            <div className="wrap">
              <figure className="reel__inside reel__inside--light">
                <AfterPaintPicture>
                  <img src={gallery[3].src} srcSet={gallery[3].srcSet} sizes="(max-width: 767px) 92vw, 52vw"
                    width={1148} height={500} alt={gallery[3].alt} loading="lazy" decoding="async" />
                </AfterPaintPicture>
              </figure>
              <p className="kicker">Exterieur</p>
              <h2 className="chrome">Im Licht zeigt sich alles.</h2>
              <p>Unter Prüflicht sehen wir jeden Kratzer im Lack. Bevor wir polieren, messen wir die Lackstärke.</p>
            </div>
          </div>
          <div className="reel__chapter reel__chapter--inside">
            <div className="wrap">
              <figure className="reel__inside">
                <AfterPaintPicture>
                  <img src={gallery[5].src} srcSet={gallery[5].srcSet} sizes="(max-width: 767px) 92vw, 52vw"
                    width={960} height={500} alt={gallery[5].alt} loading="lazy" decoding="async" />
                </AfterPaintPicture>
              </figure>
              <p className="kicker">Exterieur &amp; Interieur</p>
              <h2 className="chrome">Außen Glanz. Innen Ruhe.</h2>
              <p>Innen geht es genauso genau weiter: Lederpflege vom Lenkrad bis zur Sitzwange, abgestimmt auf das Material.</p>
            </div>
          </div>

          {/* Statement: eine Zeile je Aussage, das Rubinlicht läuft der Reihe nach hindurch.
              Steht im Film, damit danach keine lange schwarze Fläche kommt (Lars, 23.12.2026). */}
          <section className="sh-stmt" aria-labelledby="stmt-h">
            <div className="sh-stmt__in">
              <h2 id="stmt-h">
                <Lines text={statement} />
              </h2>
              <p className="sh-stmt__p">Ab Signature holen wir dein Auto ab und bringen es zurück. Was wir machen und was es kostet, weißt du vorher.</p>
            </div>
          </section>
        </section>

        {/* Pakete direkt nach dem Hero-Film (Auftrag 30.12.2026). */}
        <AutoEinstieg wunsch={regional ? { standort: "lossburg" } : undefined} />
        <Packages homePath={homePath} />

        <section className="sh-pin" id="ablauf" aria-labelledby="ablauf-h">
          <div className="sh-pin__in">
            <div className="sh-pin__head">
              <p className="sh-eyebrow">{regional ? "Deine Anfrage für Loßburg" : "Dein Hol- und Bringservice"}</p>
              <h2 className="sh-h2" id="ablauf-h">
                <Lines text={regional ? "So läuft deine\nAnfrage für Loßburg." : "In vier Schritten\nzurück zum Glanz"} />
              </h2>
              <p className="sh-pin__lead">
                {regional
                  ? "In Loßburg und Freudenstadt holen wir dein Auto ab dem Paket Signature kostenlos ab. Treffpunkt und Uhrzeit stimmen wir mit dir ab."
                  : "Von der Abholung bis zur Rückgabe: Du gibst uns den Schlüssel, wir kümmern uns um den Rest."}
              </p>
            </div>
            <ol className="steps sh-steps">
              {processSteps.map(([t, d], i) => {
                const [shot, height] = stepShots[i];
                return (
                  <li key={t} className="step sh-step" data-wg-static="">
                    <div className="sh-step__b">
                      <img src={`/media/sandbox/bg-${shot}.webp`} width={1400} height={height}
                        alt="" aria-hidden="true" loading="lazy" decoding="async" />
                    </div>
                    <div className="sh-step__c">
                      <span className="sh-step__n" aria-hidden="true">0{i + 1}</span>
                      <h3 className="sh-step__t">{t}</h3>
                      <p>{d}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="sh-hs" id="ergebnisse" aria-labelledby="ergebnisse-h">
          <div className="sh-hs__in">
            <div className="sh-hs__head">
              <div>
                <p className="sh-eyebrow">Kundenfahrzeuge</p>
                <h2 className="sh-h2" id="ergebnisse-h">
                  {regional ? "Ergebnisse aus unserer Werkstatt." : "So gehen Autos bei uns raus."}
                </h2>
              </div>
              <Link className="sh-hs__all" to="/galerie">Alle Ergebnisse <span aria-hidden="true">→</span></Link>
            </div>
            {/* Jedes Foto bleibt stehen, das nächste schiebt sich darüber (sandbox-home-motion.ts). */}
            <ol className="sh-stack">
              {workShots.map(({ src, srcSet, width, height, alt, area, title: name, text, focus, slug, link }, i) => (
                <li key={src} className="sh-shot" data-wg-static="">
                  <div className="sh-shot__in">
                    <img src={src} srcSet={srcSet} sizes="max(100vw, 75vh)" width={width} height={height} alt={alt}
                      style={{ objectPosition: focus }} loading="lazy" decoding="async" />
                    <div className="sh-shot__c">
                      <p className="sh-eyebrow">0{i + 1} · {area}</p>
                      <h3>{name}</h3>
                      <p>{text}</p>
                      <Link className="sh-ul" to="/leistungen/$slug" params={{ slug }}>{link} <span aria-hidden="true">→</span></Link>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="sh-film">
              <div>
                <p className="sh-eyebrow">Kundenfilm</p>
                <h3 className="sh-film__t">35 Sekunden Glanz</h3>
                <p>Wasser perlt vom versiegelten Lack. Danach siehst du Innenraum, Felgen und den Glanz der Seitenlinie.</p>
              </div>
              <Showcase />
            </div>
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
          <p className="sh-ba__p">Zieh den Regler: links der Lack vor der Politur unter Prüflicht, rechts danach bei Tageslicht.</p>
        </section>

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
                <KonfiguratorCta className="sh-ul" wunsch={{ standort: "lossburg" }}>Termin in Loßburg vorab anfragen <span aria-hidden="true">→</span></KonfiguratorCta>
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
              {site.city} <small>Büro/Annahme</small>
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
