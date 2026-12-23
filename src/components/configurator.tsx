import { selectCity, selectClass, selectExtras, selectPackage, transferredOptions, useBookingChoice } from "./booking-choice";
import { Link, useMatch, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { bookingMeasurement } from "@/lib/openai-measurement";
import {
  cities,
  paymentNote,
  extras,
  extraIncluded,
  packages,
  cityPickupPriceText,
  pickupAddressNote,
  quoteTotal,
  site,
  timeSlots,
  vehicleClasses,
  type PackageId,
} from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { createPublicBooking } from "@/lib/bookings.functions";
import { eur } from "@/lib/utils";
import { bookingFormErrors } from "@/lib/public-form-validation";
import { berlinCalendarDate, isCalendarDate } from "@/lib/calendar-date";
import { ConsultationLabel } from "./consultation-label";
import { queueBookingConversion } from "@/lib/googleTag";
import { pauseMetaPixel, queueMetaLead } from "@/lib/metaPixel";
import { bookingRequestId } from "@/lib/booking-request-id";
import { applyBookingSelection } from "@/lib/booking-selection";
import { usePublicFormErrors } from "./public-form-feedback";
import { scrollToAnchor } from "@/lib/anchor-scroll";
import type { InquiryReceipt } from "./inquiry-confirmation";
import { Button, Field, inputLine } from "./ui";
import { useBookingDraft, useWorkshopDraft, clearBookingDraft, appliedBookingEntries } from "./booking-draft";
import { berlinWallToUtc, defaultWorkEnd, rangesOverlap } from "@/lib/booking-time";
import "@/styles/booking-editorial.css";
import "@/styles/dark-booking.css";
import { ceramicWheels, klassenPreis, surfaceNotice } from "@/data/prices";
import { lossburgLocation } from "@/data/home-location";

const stepLabels = ["Fahrzeug & Paket", "Extras & Abholung", "Kontakt & Anfrage"] as const;

export function Configurator({
  initialPackage,
  initialCity,
}: {
  initialPackage?: PackageId;
  initialCity?: string;
}) {
  const navigate = useNavigate();
  const formPath = useMatch({ strict: false, shouldThrow: false, select: (match) => match.pathname });
  const entryKey = useRouterState({
    select: ({ location }) =>
      location.pathname === formPath ? (location.state.__TSR_key ?? location.href) : null,
  });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const isCalculator = formPath === "/preise";
  const choice = useBookingChoice();
  const [calculatorPackage, setCalculatorPackage] = useBookingDraft<PackageId | undefined>(
    "calculator.packageId", isCalculator ? (initialPackage ?? "premium") : "premium",
  );
  // Use the URL selection for SSR and the first hydration render. After mounting
  // the shared choice owns subsequent changes, including manual corrections.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [packageId, setPackageId] = isCalculator
    ? [calculatorPackage, setCalculatorPackage] as const
    : [hydrated ? choice.packageId : (initialPackage ?? choice.packageId), selectPackage] as const;
  const entryOptions = useMemo(() => transferredOptions(initialPackage, searchStr), [initialPackage, searchStr]);
  const classId = hydrated ? choice.classId : (entryOptions?.classId ?? choice.classId);
  const stepsRef = useRef<HTMLElement>(null);
  const [{ step, extrasVisited, contactVisited }, setProgress] = useState({
    step: 1,
    extrasVisited: false,
    contactVisited: false,
  });
  const flowId = useId();
  const stepHeading = useRef<HTMLHeadingElement>(null);
  function changeStep(next: number) {
    if (next > 1 && !packageId) return;
    setProgress((current) => ({
      step: next,
      extrasVisited: current.extrasVisited || next === 2,
      contactVisited: current.contactVisited || next === 3,
    }));
    window.requestAnimationFrame(() => {
      stepHeading.current?.focus({ preventScroll: true });
      // Keep the entire step navigation, including the progress line, below the header.
      if (stepsRef.current) scrollToAnchor(stepsRef.current, { settle: false });
    });
  }
  useEffect(() => {
    if (!isCalculator) setProgress((current) => ({ ...current, step: 1 }));
  }, [choice.revision, isCalculator]);
  const extraIds = hydrated ? choice.extraIds : (entryOptions?.extraIds ?? choice.extraIds);
  // Opens for restored selections, then follows the customer's own toggling.
  const [extrasOpen, setExtrasOpen] = useState(() => extraIds.length > 0);
  const citySlug = hydrated ? choice.citySlug : (initialCity ?? choice.citySlug);
  // Second location (owner request 28.11.2026): the page decides the default.
  const pageWorkshop = formPath === "/freudenstadt-lossburg" ? "lossburg" : "horb";
  const [workshop, setWorkshop] = useWorkshopDraft("workshop", pageWorkshop);
  const [name, setName] = useBookingDraft("name", "");
  const [phone, setPhone] = useBookingDraft("phone", "");
  const [email, setEmail] = useBookingDraft("email", "");
  const [street, setStreet] = useBookingDraft("street", "");
  const [postalCode, setPostalCode] = useBookingDraft("postalCode", "");
  const [town, setTown] = useBookingDraft("town", "");
  const [date, setDate] = useBookingDraft("date", "");
  const [slot, setSlot] = useBookingDraft("slot", "");
  const [note, setNote] = useBookingDraft("note", "");
  const [vehicleMake, setVehicleMake] = useBookingDraft("vehicleMake", "");
  const [vehicleModel, setVehicleModel] = useBookingDraft("vehicleModel", "");
  const [vehiclePlate, setVehiclePlate] = useBookingDraft("vehiclePlate", "");
  const [busyWindows, setBusyWindows] = useState<{ start: string; end: string }[]>([]);
  const [requestOnly, setRequestOnly] = useState(false);
  const [availabilityState, setAvailabilityState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [privacy, setPrivacy] = useBookingDraft("privacy", false);
  const [reviewEmailConsent, setReviewEmailConsent] = useBookingDraft("reviewEmailConsent", false);
  const [openAiConsent, setOpenAiConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const [savedReference, setSavedReference] = useState<string | null>(null);
  const saved = useRef<InquiryReceipt | null>(null);
  const { fieldProps, fieldError, showErrors } = usePublicFormErrors();

  useEffect(() => {
    // The departing price calculator can still be mounted when the URL changes.
    // Only a matching form with an explicit selection may consume the new entry.
    if (!entryKey || (!initialPackage && !initialCity) || pending || savedReference) return;
    const selectionKey = JSON.stringify([entryKey, initialPackage, initialCity]);
    if (appliedBookingEntries.has(selectionKey)) return;
    appliedBookingEntries.add(selectionKey);
    const selection = applyBookingSelection(
      { packageId, citySlug },
      { paket: initialPackage, ort: initialCity },
    );
    setPackageId(selection.packageId);
    selectCity(selection.citySlug);
  }, [
    entryKey,
    initialPackage,
    initialCity,
    packageId,
    citySlug,
    pending,
    savedReference,
    setPackageId,
  ]);

  useEffect(() => {
    if (!entryKey || pending || savedReference) return;
    const key = JSON.stringify(["extras", entryKey]);
    if (!entryOptions || appliedBookingEntries.has(key)) return;
    appliedBookingEntries.add(key);
    selectClass(entryOptions.classId);
    selectExtras(entryOptions.extraIds);
    setExtrasOpen(entryOptions.extraIds.length > 0);
  }, [entryKey, pending, savedReference, entryOptions]);

  useEffect(() => {
    selectExtras((current) => {
      const remaining = current.filter(
        (id) =>
          extras.some((extra) => extra.id === id && extra.requestable !== false) &&
          !extraIncluded(packageId, id),
      );
      return remaining.length === current.length ? current : remaining;
    });
  }, [packageId]);

  useEffect(() => {
    if (!contactVisited) return;
    const controller = new AbortController();
    const from = isCalendarDate(date) ? date : berlinCalendarDate();
    const until = new Date(`${from}T12:00:00Z`);
    until.setUTCDate(until.getUTCDate() + 60);
    const to = until.toISOString().slice(0, 10);
    setAvailabilityState("loading");
    let refreshing = false;
    const refresh = () => {
      if (refreshing || controller.signal.aborted) return;
      refreshing = true;
      void fetch(`/api/availability?from=${from}&to=${to}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("unavailable");
          return response.json();
        })
        .then(
          (payload: {
            ok: boolean;
            windows?: { start: string; end: string }[];
            requestOnly?: boolean;
          }) => {
            if (controller.signal.aborted) return;
            if (!payload.ok || !Array.isArray(payload.windows)) throw new Error("unavailable");
            setBusyWindows(payload.windows);
            setRequestOnly(payload.requestOnly === true);
            setAvailabilityState("ready");
          },
        )
        .catch(() => {
          if (!controller.signal.aborted) setAvailabilityState("error");
        })
        .finally(() => {
          refreshing = false;
        });
    };
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [contactVisited, date]);
  const blockedSlots = useMemo(() => {
    if (!packageId || !isCalendarDate(date)) return [];
    return timeSlots.filter((time) => {
      const start = berlinWallToUtc(date, time),
        end = defaultWorkEnd(packageId, start);
      return busyWindows.some((window) =>
        rangesOverlap(start, end, new Date(window.start), new Date(window.end)),
      );
    });
  }, [date, packageId, busyWindows]);

  const vehicleClass = vehicleClasses.find((klass) => klass.id === classId)!;
  const quote = useMemo(
    () => packageId ? quoteTotal({ packageId, classId, extraIds, citySlug }) : undefined,
    [packageId, classId, extraIds, citySlug],
  );

  function toggleExtra(id: string) {
    if (extraIncluded(packageId, id)) return;
    selectExtras((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function finishSavedRequest(receipt: InquiryReceipt) {
    // Die Danke-Seite kennt die Vorgangsnummer, die Adresszeile nicht: So erreicht sie weder Google noch Meta.
    // Meta-Pixel trotzdem vorher pausieren (Lead ist schon gesendet).
    pauseMetaPixel();
    await navigate({
      to: "/danke",
      search: {
        vorgang: receipt.reference,
        uebergabe: receipt.panelSaved ? "panel" : "ausstehend",
        mail: receipt.emailStatus,
      },
      mask: { to: "/danke", unmaskOnReload: true },
    });
    clearBookingDraft();
    bookingRequestId.clear();
  }

  async function continueToConfirmation() {
    if (submitting.current || !saved.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await finishSavedRequest(saved.current);
    } catch {
      setError(
        `Deine Anfrage ${saved.current.reference} ist gespeichert. Bitte öffne die Bestätigungsseite erneut.`,
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current || !packageId) return;
    if (step < 3) {
      changeStep(step + 1);
      return;
    }
    setError("");
    const today = berlinCalendarDate();
    const errors = saved.current
      ? {}
      : bookingFormErrors(
          { name, phone, email, street, postalCode, town, date, note, privacy },
          today,
        );
    if (
      !saved.current &&
      e.currentTarget.querySelector<HTMLInputElement>("#date")?.validity.badInput
    ) {
      errors.date = "Bitte gib ein vollständiges Datum an oder lass das Feld leer.";
    }
    if (!saved.current && slot && (blockedSlots.includes(slot) || availabilityState !== "ready"))
      errors.slot =
        "Bitte wähle eine verfügbare Abgabezeit oder frage ohne feste Uhrzeit an.";
    showErrors(errors, e.currentTarget);
    if (Object.keys(errors).length) {
      setError("Bitte prüfe die markierten Felder.");
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      const created =
        saved.current ??
        (await createPublicBooking({
          data: {
            idempotencyKey: bookingRequestId.get(),
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            street: street.trim(),
            postalCode: postalCode.trim(),
            town: town.trim(),
            date,
            slot,
            note,
            packageId,
            classId,
            extraIds: extraIds.filter((id) => !extraIncluded(packageId, id)),
            citySlug,
            ...(workshop === "lossburg" ? { workshop } : {}),
            vehicleMake: vehicleMake.trim() || undefined,
            vehicleModel: vehicleModel.trim() || undefined,
            vehiclePlate: vehiclePlate.trim() || undefined,
            kind: "booking",
            privacy: true as const,
            reviewEmailConsent,
            openAiMeasurement: bookingMeasurement(openAiConsent, () => window.location.search),
            website,
          },
        }));
      saved.current = created;
      setSavedReference(created.reference);
      queueBookingConversion(created.reference);
      queueMetaLead(created.reference, "terminanfrage");
      await finishSavedRequest(created);
    } catch {
      setError(
        saved.current
          ? `Deine Anfrage ${saved.current.reference} ist gespeichert. Bitte öffne die Bestätigungsseite erneut.`
          : "Wir konnten den Eingang deiner Anfrage nicht bestätigen. Sende die Anfrage erneut, ruf uns an oder schreib uns per WhatsApp.",
      );
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      data-hydrated={hydrated ? "true" : undefined}
      data-hide-whatsapp
      aria-labelledby="buchung-heading"
      className="booking-flow booking-editorial"
    >
      <nav ref={stepsRef} aria-label="Schritte der Terminanfrage" className="booking-steps">
        <p className="booking-progress" id={`${flowId}-progress`}>
          Schritt {step} von {stepLabels.length}
        </p>
        {stepLabels.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-current={step === index + 1 ? "step" : undefined}
            aria-controls={`${flowId}-step-${index + 1}`}
            disabled={pending || savedReference !== null || (!packageId && index > 0)}
            onClick={() => changeStep(index + 1)}
          >
            <span aria-hidden="true">{index + 1}.</span> {label}
          </button>
        ))}
      </nav>
      <div className="booking-price" aria-live="polite" aria-atomic="true">
        <span>
          {quote ? "Voraussichtlicher Gesamtpreis" : "Beratung"}
          {quote?.pickupOnRequest ? " zzgl. Abholung nach Absprache" : ""}
          {quote && <small> {site.vatNote}</small>}
        </span>
        <strong>{quote ? `ab ${eur(quote.total)}` : "Nach Beratung"}</strong>
      </div>
      <h3
        ref={stepHeading}
        aria-describedby={`${flowId}-progress`}
        tabIndex={-1}
        className="booking-step-title font-display text-2xl"
        style={{ scrollMarginTop: "6rem" }}
      >
        {stepLabels[step - 1]}
      </h3>
      <div id={`${flowId}-step-1`} hidden={step !== 1} className="booking-step-panel space-y-5">
        <fieldset>
          <legend className="text-xs uppercase tracking-[0.16em] text-subtle">Paket</legend>
          <div className="booking-package-options mt-3 flex flex-col gap-3">
            {packages.map((p) => (
              <label
                key={p.id}
                className={`booking-choice flex cursor-pointer items-start gap-3 rounded-card border p-4 ${
                  packageId === p.id ? "border-accent bg-elevated" : "border-line bg-surface"
                }`}
              >
                <input
                  disabled={pending || savedReference !== null}
                  type="radio"
                  name="paket"
                  value={p.id}
                  className="mt-1"
                  checked={packageId === p.id}
                  onChange={() => setPackageId(p.id)}
                />
                <span>
                  <span className="block text-sm font-medium text-fg">{p.name}</span>
                  <span className="text-xs uppercase tracking-[0.14em] text-subtle">
                    {p.searchLabel}
                  </span>
                  <span className="block text-sm text-muted">
                    ab {eur(klassenPreis(p.price, vehicleClass.factor))}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-subtle">{p.kicker}</span>
                </span>
              </label>
            ))}
            {!isCalculator && (
              <label className={`booking-choice flex cursor-pointer items-start gap-3 rounded-card border p-4 ${!packageId ? "border-accent bg-elevated" : "border-line bg-surface"}`}>
                <input type="radio" name="paket" value="offen" className="mt-1"
                  disabled={pending || savedReference !== null}
                  checked={!packageId} onChange={() => selectPackage(undefined)} />
                <ConsultationLabel />
              </label>
            )}
          </div>
          {!packageId && !isCalculator && (
            <p className="mt-3 text-sm">
              Du brauchst noch kein Paket. Beschreibe uns dein Anliegen im{" "}
              <a className="underline" href="#rundum-anfrage">Rundum-Service ohne Paketwahl</a>.
              Für eine Preisberechnung wähle eines der drei Pakete.
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="text-xs uppercase tracking-[0.16em] text-subtle">
            Fahrzeugklasse
          </legend>
          <div className="booking-vehicle-options gd-tiles gd-tiles-3 mt-3">
            {vehicleClasses.map((c) => (
              <label
                key={c.id}
                className={`booking-choice flex cursor-pointer items-start gap-3 rounded-card border p-4 ${
                  classId === c.id ? "border-accent bg-elevated" : "border-line bg-surface"
                }`}
              >
                <input
                  disabled={pending || savedReference !== null}
                  type="radio"
                  name="klasse"
                  value={c.id}
                  className="mt-1"
                  checked={classId === c.id}
                  onChange={() => selectClass(c.id)}
                />
                <span>
                  <span className="block text-sm font-medium text-fg">{c.label}</span>
                  <span className="mt-1 block text-xs text-muted">{c.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div id={`${flowId}-step-2`} hidden={step !== 2} className="booking-step-panel space-y-6">
        {extrasVisited && quote && (
          <>
            <details
              className="booking-extras"
              open={extrasOpen}
              onToggle={(e) => setExtrasOpen(e.currentTarget.open)}
            >
              <summary>
                Zusatzleistungen (optional){extraIds.length ? ` · ${extraIds.length} ausgewählt` : ""}
              </summary>
              <fieldset className="mt-4">
                <legend className="sr-only">Zusatzleistungen</legend>
                {(["pflege", "reparatur"] as const).map((group) => (
                  <div key={group} className="mt-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-subtle">
                      {group === "pflege" ? "Pflege" : "Reparatur"}
                    </p>
                    <div className="mt-2 grid gap-2">
                      {extras
                        .filter((ex) => ex.group === group && ex.requestable !== false)
                        .map((ex) => (
                          <label
                            key={ex.id}
                            className="booking-extra-choice flex flex-col items-start justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 sm:flex-row"
                          >
                            <span className="flex min-w-0 items-start">
                              <input
                                disabled={
                                  pending || savedReference !== null || extraIncluded(packageId, ex.id)
                                }
                                id={`extra-${ex.id}`}
                                type="checkbox"
                                className="mt-1 mr-3"
                                checked={extraIds.includes(ex.id) || extraIncluded(packageId, ex.id)}
                                onChange={() => toggleExtra(ex.id)}
                              />
                              <span>
                                <span className="block text-sm text-fg">{packageId === "keramik" && ex.id === "felgen" ? "Felgen-Demontage und Tiefenreinigung" : ex.name}</span>
                                <span className="mt-0.5 block text-xs text-subtle">
                                  {packageId === "keramik" && ex.id === "felgen" ? ceramicWheels : ex.hint}
                                  {packageId === "keramik" && ex.id === "leder"
                                    ? " · Lederpflege ist im Paket enthalten. Einen darüber hinausgehenden Aufwand stimmen wir nach der Begutachtung mit dir ab."
                                    : ""}
                                  {ex.inspect ? " · nach Prüfung" : ""}
                                </span>
                              </span>
                            </span>
                            <span className="shrink-0 pt-0.5 text-sm tabular-nums text-muted">
                              {extraIncluded(packageId, ex.id)
                                ? "Im Paket enthalten"
                                : `ab ${eur(ex.price)}`}
                            </span>
                          </label>
                        ))}
                    </div>
                  </div>
                ))}
              </fieldset>
            </details>

            {quote.maximum && <p role="status">{surfaceNotice}</p>}
            <Field tone="public" id="workshop" label="Standort">
              <select
                disabled={pending || savedReference !== null}
                id="workshop"
                className={inputLine}
                value={workshop}
                onChange={(e) => setWorkshop(e.target.value === "lossburg" ? "lossburg" : "horb")}
              >
                <option value="horb">Horb am Neckar</option>
                <option value="lossburg">Loßburg · Voranfrage</option>
              </select>
            </Field>
            {workshop === "lossburg" && (
              <p className="text-sm text-muted" aria-live="polite">
                Werkstatt in Loßburg ab {lossburgLocation.opening}. Fahrzeugannahme nach bestätigtem Termin
                in der {lossburgLocation.handover}. Die Abholung in Loßburg ist kostenlos.
              </p>
            )}

            <Field tone="public" id="city" label="Abholort">
              <select
                disabled={pending || savedReference !== null}
                id="city"
                className={inputLine}
                value={citySlug}
                onChange={(e) => selectCity(e.target.value)}
              >
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} · {cityPickupPriceText(c)}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-sm text-muted" aria-live="polite">
              {quote.pickupOnRequest && <>{pickupAddressNote}. </>}
              Du bringst dein Auto selbst oder dein Ort fehlt?{" "}
              <Link to="/kontakt" hash="nachricht" className="underline">Übergabe direkt mit uns klären</Link>
            </p>
          </>
        )}
      </div>

      <div id={`${flowId}-step-3`} hidden={step !== 3} className="booking-step-panel booking-contact space-y-4">
        {contactVisited && quote && (
          <>
            <p className="text-xs uppercase tracking-[0.16em] text-subtle">Unverbindliche Anfrage</p>
            <p className="font-display text-3xl text-fg" aria-live="polite">
              ab {eur(quote.total)}
            </p>
            <p className="text-sm text-muted">
              {workshop === "lossburg" ? "Loßburg" : site.city} · {quote.klass.label} · {quote.pack.name}
              {quote.pickupOnRequest ? " · zzgl. Abholung nach Entfernung" : " · Abholung kostenlos"}
            </p>
            <p className="text-xs text-subtle">
              Voraussichtlicher Preis {site.vatNote} Der Gesamtpreis ist auf volle Euro gerundet. Falls dein Auto mehr Arbeit braucht,
              klären wir den Aufpreis vorab mit dir.{" "}
              {paymentNote}
            </p>
            <div className="booking-contact-fields">
              <Field tone="public" id="name" label="Name (Pflichtfeld)">
                <input
                  disabled={pending || savedReference !== null}
                  id="name"
                  className={inputLine}
                  autoComplete="name"
                  name="name"
                  minLength={2}
                  maxLength={120}
                  {...fieldProps("name")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                {fieldError("name")}
              </Field>
              <Field tone="public" id="phone" label="Telefon (Pflichtfeld)">
                <input
                  disabled={pending || savedReference !== null}
                  id="phone"
                  className={inputLine}
                  autoComplete="tel"
                  inputMode="tel"
                  type="tel"
                  name="tel"
                  minLength={6}
                  maxLength={40}
                  {...fieldProps("phone")}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {fieldError("phone")}
              </Field>
              <Field tone="public" id="email" label="E-Mail (Pflichtfeld)">
                <input
                  disabled={pending || savedReference !== null}
                  id="email"
                  type="email"
                  className={inputLine}
                  autoComplete="email"
                  name="email"
                  maxLength={160}
                  required
                  {...fieldProps("email")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {fieldError("email")}
              </Field>
              <Field tone="public" id="street" label="Straße und Hausnummer (Pflichtfeld)">
                <input
                  disabled={pending || savedReference !== null}
                  id="street"
                  className={inputLine}
                  autoComplete="street-address"
                  name="street"
                  minLength={3}
                  maxLength={120}
                  {...fieldProps("street")}
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                />
                {fieldError("street")}
              </Field>
              <div className="booking-address-fields grid gap-3 sm:grid-cols-[minmax(0,8rem)_minmax(0,1fr)]">
                <Field tone="public" id="postalCode" label="PLZ (Pflichtfeld)">
                  <input
                    disabled={pending || savedReference !== null}
                    id="postalCode"
                    className={inputLine}
                    autoComplete="postal-code"
                    inputMode="numeric"
                    name="postal-code"
                    pattern="[0-9]{5}"
                    maxLength={5}
                    {...fieldProps("postalCode")}
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                  {fieldError("postalCode")}
                </Field>
                <Field tone="public" id="town" label="Ort (Pflichtfeld)">
                  <input
                    disabled={pending || savedReference !== null}
                    id="town"
                    className={inputLine}
                    autoComplete="address-level2"
                    name="town"
                    minLength={2}
                    maxLength={80}
                    {...fieldProps("town")}
                    required
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                  />
                  {fieldError("town")}
                </Field>
              </div>
            </div>
            <details>
              <summary className="min-h-11 cursor-pointer py-3">
                Weitere Fahrzeugangaben (optional)
              </summary>
              <div className="space-y-5">
                <Field tone="public" id="vehicleMake" label="Fahrzeugmarke (optional)">
                  <input
                    disabled={pending || savedReference !== null}
                    id="vehicleMake"
                    className={inputLine}
                    maxLength={80}
                    value={vehicleMake}
                    onChange={(e) => setVehicleMake(e.target.value)}
                  />
                </Field>
                <Field tone="public" id="vehicleModel" label="Fahrzeugmodell (optional)">
                  <input
                    disabled={pending || savedReference !== null}
                    id="vehicleModel"
                    className={inputLine}
                    maxLength={80}
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                  />
                </Field>
                <Field tone="public" id="vehiclePlate" label="Kennzeichen (optional)">
                  <input
                    disabled={pending || savedReference !== null}
                    id="vehiclePlate"
                    className={inputLine}
                    maxLength={20}
                    autoComplete="off"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value)}
                  />
                </Field>
              </div>
            </details>
            <Field tone="public" id="date" label="Wunschtermin Mo–Fr (optional)">
              <input
                disabled={pending || savedReference !== null}
                id="date"
                type="date"
                {...fieldProps("date")}
                aria-describedby={[fieldProps("date")["aria-describedby"], "date-hint"]
                  .filter(Boolean)
                  .join(" ")}
                className={inputLine}
                min={berlinCalendarDate()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              {fieldError("date")}
              <p className="text-sm text-muted" id="date-hint">
                Wunschtermine nur {workshopCopy.tage}. Termine und Abholung nur nach Absprache
                innerhalb der Öffnungszeiten {workshopCopy.uhr}.
              </p>
              {date && blockedSlots.length > 0 ? (
                <p className="text-xs text-muted">
                  Einige Zeiträume sind bereits belegt. Bitte wähle eine verfügbare Abgabezeit oder
                  frage ohne feste Uhrzeit an.
                </p>
              ) : null}
            </Field>
            {availabilityState !== "ready" ? (
              <p role="status" className="text-xs text-muted">
                {availabilityState === "loading"
                  ? "Verfügbarkeit wird geprüft …"
                  : "Die Kalenderprüfung ist vorübergehend nicht verfügbar. Eine Anfrage ohne feste Uhrzeit ist möglich."}
              </p>
            ) : null}
            <Field tone="public" id="slot" label="Gewünschte Abgabezeit (optional)">
              <select
                disabled={pending || savedReference !== null || (!slot && availabilityState !== "ready")}
                id="slot"
                {...fieldProps("slot")}
                className={inputLine}
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
              >
                <option value="">Keine Angabe</option>
                {timeSlots.map((s) => {
                  const isBlocked = Boolean(
                    date && availabilityState === "ready" && blockedSlots.includes(s),
                  );
                  return (
                    <option key={s} value={s} disabled={isBlocked || availabilityState !== "ready"}>
                      {s} Uhr{isBlocked ? " - belegt" : ""}
                    </option>
                  );
                })}
              </select>
              {fieldError("slot")}
              <p className="text-xs text-muted">
                {requestOnly && availabilityState === "ready"
                  ? "Datum und Uhrzeit sind Wünsche. Deinen Termin wählst du später im persönlichen Angebot und bestätigst ihn mit deiner Unterschrift."
                  : availabilityState === "loading"
                    ? "Freie Zeiträume werden geprüft …"
                    : "Wir prüfen die benötigte Zeit und bestätigen deinen Termin persönlich."}
              </p>
            </Field>
            <Field tone="public" id="note" label="Wie ist der Zustand deines Fahrzeugs? (optional)">
              <p id="note-hint" className="text-xs text-muted">
                Beschreibe Flecken, Kratzer oder Gerüche. Passt keine Abgabezeit? Lass das Feld
                oben frei und nenne uns hier deine Wunschzeit innerhalb der Öffnungszeiten {workshopCopy.lang}.
              </p>
              <textarea
                disabled={pending || savedReference !== null}
                id="note"
                maxLength={2000}
                {...fieldProps("note")}
                aria-describedby={[fieldProps("note")["aria-describedby"], "note-hint"].filter(Boolean).join(" ")}
                className={`${inputLine} min-h-24 py-2`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              {fieldError("note")}
            </Field>
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input
                disabled={pending || savedReference !== null}
                id="website"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <p className="text-sm text-muted">
              Fotos kannst du nach deiner Anfrage in deinem Kundenbereich ergänzen.
            </p>
            {savedReference ? (
              <p role="status" className="text-sm">
                Anfrage {savedReference} gespeichert. Noch keine Terminzusage.
              </p>
            ) : null}
            <section aria-label="Zusammenfassung deiner Anfrage" className="border-y border-line py-5">
              <h4 className="text-lg font-medium">Deine Anfrage im Überblick</h4>
              {quote.maximum && <p>{surfaceNotice}</p>}
              <dl className="booking-summary mt-3 text-sm">
                <dt>Paket · {quote.klass.label}</dt>
                <dd>
                  {quote.pack.name} · ab {eur(klassenPreis(quote.pack.price, quote.klass.factor))}
                </dd>
                {extras
                  .filter((ex) => extraIds.includes(ex.id) && !extraIncluded(packageId, ex.id))
                  .map((ex) => (
                    <div key={ex.id}>
                      <dt>{packageId === "keramik" && ex.id === "felgen" ? "Felgen-Demontage und Tiefenreinigung" : ex.name}</dt>
                      <dd>ab {eur(ex.price)}</dd>
                    </div>
                  ))}
                <dt>Abholung · {quote.city?.name}</dt>
                <dd>{quote.pickupOnRequest ? "Preis nach Entfernung" : "kostenlos"}</dd>
                <dt>Gesamtpreis (voraussichtlich)</dt>
                <dd>
                  ab {eur(quote.total)}
                  {quote.pickupOnRequest ? " zzgl. Abholung" : ""}
                </dd>
                <dt>Kontakt</dt>
                <dd>
                  {name || "Bitte Namen ergänzen"} · {phone || "Bitte Telefon ergänzen"}
                  {email ? ` · ${email}` : ""}
                </dd>
                <dt>Anschrift</dt>
                <dd>
                  {street && postalCode && town
                    ? `${street}, ${postalCode} ${town}`
                    : "Bitte Anschrift ergänzen"}
                </dd>
                <dt>Wunschtermin</dt>
                <dd>
                  {date || "Nach Absprache"}
                  {slot ? ` · ${slot} Uhr` : ""}
                </dd>
              </dl>
            </section>
            <p className="text-sm text-muted">
              Deine Anfrage ist unverbindlich. Wir prüfen den Aufwand und stimmen Preis und Termin
              persönlich mit dir ab. Die Rechnung bekommst du nach Abschluss der Arbeiten.
            </p>
            <label htmlFor="privacy" className="flex items-start gap-2 text-sm text-muted">
              <input
                disabled={pending || savedReference !== null}
                id="privacy"
                {...fieldProps("privacy")}
                type="checkbox"
                className="mt-1"
                checked={privacy}
                onChange={(e) => setPrivacy(e.target.checked)}
                required
              />
              <span>
                Ich habe die{" "}
                <Link to="/datenschutz" className="underline hover:text-fg">
                  Datenschutzerklärung
                </Link>{" "}
                zur Kenntnis genommen (Pflichtfeld). Meine Anfrage ist unverbindlich. Weitere
                Informationen:{" "}
                <Link to="/agb" className="underline hover:text-fg">
                  AGB
                </Link>{" "}
                und{" "}
                <Link to="/widerruf" className="underline hover:text-fg">
                  Widerrufsbelehrung
                </Link>
                .
              </span>
            </label>
            {fieldError("privacy")}
            <label className="flex items-start gap-2 text-sm text-muted">
              <input
                type="checkbox"
                className="mt-1"
                disabled={pending || savedReference !== null}
                checked={openAiConsent}
                onChange={(e) => setOpenAiConsent(e.target.checked)}
              />
              <span>
                Ich willige freiwillig ein, dass White-Gloss Detailing diese erfolgreiche Anfrage zur
                Anzeigenmessung an OpenAI meldet: Zeitpunkt, zufällige Ereigniskennung und eine
                vorhandene Anzeigen-Klickkennung. Keine Kontakt- oder Fahrzeugdaten. Dies gilt nur für
                diese Anfrage; vor dem Absenden kann ich das Häkchen entfernen.{" "}
                <Link to="/datenschutz" className="underline hover:text-fg">
                  Datenschutzhinweise
                </Link>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm text-muted">
              <input
                type="checkbox"
                className="mt-1"
                checked={reviewEmailConsent}
                disabled={pending || savedReference !== null}
                onChange={(e) => setReviewEmailConsent(e.target.checked)}
              />
              <span>
                Ich möchte sieben Tage nach dem abgeschlossenen Auftrag einmalig per E-Mail um ehrliches
                Feedback und eine Google-Bewertung gebeten werden. Freiwillig und jederzeit widerrufbar.
              </span>
            </label>
            {error ? (
              <div className="space-y-2">
                <p className="text-sm text-danger" role="alert">
                  {error}
                </p>
                {savedReference ? (
                  <Button
                    tone="public"
                    variant="line"
                    type="button"
                    disabled={pending}
                    onClick={() => void continueToConfirmation()}
                  >
                    Zur Bestätigungsseite
                  </Button>
                ) : null}
              </div>
            ) : null}
            <Button
              tone="public"
              type="submit"
              className="w-full"
              disabled={pending}
              aria-busy={pending}
            >
              {pending
                ? "Wird gesendet …"
                : savedReference
                  ? "Zur Eingangsbestätigung"
                  : "Unverbindliche Anfrage senden"}
            </Button>
            <a
              href={site.whatsapp}
              className="block text-center text-sm text-muted hover:text-fg"
              rel="noopener noreferrer"
              target="_blank"
            >
              Oder per WhatsApp schreiben
            </a>
          </>
        )}
      </div>
      <div className="booking-actions flex flex-wrap justify-between gap-3">
        {step > 1 && !savedReference ? (
          <Button
            tone="public"
            variant="line"
            type="button"
            disabled={pending}
            onClick={() => changeStep(step - 1)}
          >
            Zurück
          </Button>
        ) : (
          <span />
        )}
        {step < 3 ? (
          <Button tone="public" type="button" disabled={!packageId} onClick={() => changeStep(step + 1)}>
            Weiter zu {step === 1 ? "Extras & Abholung" : "Kontakt & Anfrage"}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
