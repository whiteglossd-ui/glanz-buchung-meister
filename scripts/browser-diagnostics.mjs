// Read-only browser diagnostics; importing this module opens no browser or socket.
function evidenceUrl(value) {
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch {
    return "(unknown URL)";
  }
}

// Match complete, observed Firefox/WebKit messages only. A Report-Only header
// does not enforce CSP. Keep these visible in reports; enforced violations,
// unfamiliar wording, page exceptions and failed requests still fail the gate.
function reportOnlyWarning(text) {
  if (/^\[JavaScript Error: "Content-Security-Policy: \(Report-Only policy\) The page’s settings would block a script \(script-src-elem\) at https?:\/\/[^\s"<>]+ from being executed because it violates the following directive: “script-src [^”\r\n]+”" \{file: "https?:\/\/[^"\r\n]+" line: \d+\}\]$/.test(text) ||
      /^\[Report Only\] Refused to load https?:\/\/[^\s"<>]+ because it does not appear in the script-src directive of the Content Security Policy\.$/.test(text))
    return "csp-report-only-violation";
  if (/^The Content Security Policy '[^\r\n]+' was delivered in report-only mode, but does not specify a 'report-to'; the policy will have no effect\. Please either add a 'report-to' directive, or deliver the policy via the 'Content-Security-Policy' header\.$/.test(text))
    return "csp-report-only-missing-endpoint";
  return null;
}

/** Anonyme Tagessumme des Konfigurators (zaehleBesuch). Prüfungen zählen nie mit, das Blockieren ist aber kein Fehler der Seite. */
function isAnonymousCounter(request, origin) {
  const url = new URL(request.url());
  const body = request.method() === "POST" && url.origin === origin && url.pathname.startsWith("/_serverFn/") ? request.postData?.() ?? "" : "";
  return body.length < 600 && /"konfigurator_(?:start|uebersicht)"/.test(body);
}

export function createBrowserDiagnostics({ origin, label = "", now = () => performance.now() }) {
  const allowedOrigin = new URL(origin).origin;
  const errors = [];
  const warnings = [];
  const blocked = [];
  const ignored = [];
  const abortedRequests = new WeakSet();
  // Chromium stops a range request after preload=metadata. Firefox can
  // report parsed data from cache. Keep both as failures until verified
  // in this document, and keep the original evidence in the report.
  const filmUrl = allowedOrigin + "/videos/white-gloss-showcase.mp4";
  const mediaDocuments = new WeakMap();
  const mediaEvents = [];
  const isShowcase = (request) => request.method() === "GET" &&
    request.resourceType() === "media" && request.url() === filmUrl;
  // WebKit reports the film's range requests as "other" and cancels them with
  // "Load request cancelled" when the page navigates away. Only that case is
  // ignored: the request must belong to a document that was already replaced,
  // or that is replaced within a second. WebKit can report the cancelled film
  // before it reports the request for the next page (main run of #145).
  const isWebKitShowcase = (request) => request.method() === "GET" &&
    request.resourceType() === "other" && request.url() === filmUrl;
  const showcaseRequestDocuments = new WeakMap();
  const cancelledFilms = [];
  let tearingDown = false;
  const externalReadUrls = new Set();
  const requestEvidence = (request) => ({
    method: request.method(),
    url: evidenceUrl(request.url()),
    resourceType: request.resourceType(),
  });
  return {
    attach(page) {
      mediaDocuments.set(page, {});
      page.on("request", (request) => {
        if (request.resourceType() === "document" && request.frame() === page.mainFrame()) {
          const left = mediaDocuments.get(page);
          for (const film of cancelledFilms) if (film.media === left) film.leftAfterMs ??= now() - film.at;
          mediaDocuments.set(page, {});
        }
        else if (isWebKitShowcase(request)) showcaseRequestDocuments.set(request, mediaDocuments.get(page));
      });
      const record = (type, details) => ({ type, label, page: evidenceUrl(page.url()), ...details });
      page.on("pageerror", (error) => errors.push(record("pageerror", { message: error.message })));
      page.on("crash", () => errors.push(record("crash", { message: "Browser page crashed" })));
      page.on("console", (message) => {
        if (!["error", "warning"].includes(message.type())) return;
        const location = message.location();
        const evidence = record("console", {
          message: message.text(),
          url: evidenceUrl(location.url),
          line: location.lineNumber,
        });
        const policyWarning = reportOnlyWarning(message.text());
        if (policyWarning) {
          warnings.push({ ...evidence, reason: policyWarning });
          return;
        }
        if (message.type() !== "error") return;
        // Never hide a generic resource error without its exact blocked URL.
        if (/^Failed to load resource\b/.test(message.text()) && externalReadUrls.has(location.url))
          ignored.push({ ...evidence, reason: "external-read" });
        else errors.push(evidence);
      });
      page.on("response", (response) => {
        if (response.status() === 206 && isShowcase(response.request())) {
          const headers = response.headers();
          if (headers["content-type"] === "video/mp4" && /^bytes 0-\d+\/\d+$/.test(headers["content-range"]))
            mediaDocuments.get(page).firstRange = true;
        }
        if (response.status() >= 400 && !abortedRequests.has(response.request()))
          errors.push(record("http", { ...requestEvidence(response.request()), status: response.status() }));
      });
      page.on("requestfailed", (request) => {
        const evidence = record("requestfailed", { ...requestEvidence(request), message: request.failure()?.errorText });
        if (abortedRequests.has(request)) ignored.push({ ...evidence, reason: "deliberate-block" });
        else if (tearingDown && /(?:ERR_ABORTED|NS_BINDING_ABORTED)$/.test(evidence.message ?? ""))
          ignored.push({ ...evidence, reason: "context-close" });
        else if (isWebKitShowcase(request) && evidence.message === "Load request cancelled" &&
          showcaseRequestDocuments.has(request)) {
          if (showcaseRequestDocuments.get(request) !== mediaDocuments.get(page))
            ignored.push({ ...evidence, reason: "navigation-cancelled-media" });
          else cancelledFilms.push({ evidence, media: mediaDocuments.get(page), at: now() });
        }
        else if (isShowcase(request) && ["NS_ERROR_PARSED_DATA_CACHED", "net::ERR_ABORTED"].includes(evidence.message))
          mediaEvents.push({ evidence, media: mediaDocuments.get(page) });
        else errors.push(evidence);
      });
    },
    async observeShowcaseMetadata(page) {
      await page.exposeBinding("__recordFilmMetadata", ({ frame }, film) => {
        if (frame !== page.mainFrame() || film.src !== filmUrl) return;
        const media = mediaDocuments.get(page);
        if (film.error) {
          media.failed = true;
          errors.push({ type: "media", label, url: filmUrl, message: "MediaError " + film.error });
        } else if (film.preload === "metadata" && film.duration === 35 && film.width === 720 && film.height === 1280) {
          media.metadata = true;
        }
      });
      await page.addInitScript(() => {
        const record = ({ target: v }) => {
          if (!(v instanceof HTMLVideoElement)) return;
          void window.__recordFilmMetadata({
            src: v.currentSrc || v.src, width: v.videoWidth, height: v.videoHeight,
            duration: v.duration, preload: v.preload, error: v.error?.code,
          });
        };
        document.addEventListener("loadedmetadata", record, true);
        document.addEventListener("error", record, true);
      });
    },
    async confirmShowcasePlayback(page) {
      const documentMedia = mediaDocuments.get(page);
      const film = await page.locator("#ergebnisse video").evaluate((v) => ({
        src: v.currentSrc, width: v.videoWidth, height: v.videoHeight, duration: v.duration,
        time: v.currentTime, ready: v.readyState, paused: v.paused, error: v.error?.code,
      }));
      if (film.src !== filmUrl ||
          film.width !== 720 || film.height !== 1280 || film.duration !== 35 ||
          !(film.time > 0) || film.ready < 2 || film.paused || film.error ||
          documentMedia !== mediaDocuments.get(page))
        throw new Error("Kundenfilm spielt nicht korrekt: " + JSON.stringify(film));
      documentMedia.played = true;
      return film;
    },
    beginTeardown() { tearingDown = true; },
    allowRequest(request) {
      const read = ["GET", "HEAD"].includes(request.method());
      if (read && new URL(request.url()).origin === allowedOrigin) return true;
      const counter = !read && isAnonymousCounter(request, allowedOrigin);
      const evidence = { label, ...requestEvidence(request), reason: read ? "external-read" : counter ? "anonymous-counter" : "write" };
      blocked.push(evidence);
      abortedRequests.add(request);
      if (read || counter) externalReadUrls.add(request.url());
      else errors.push({ type: "write", ...evidence, message: "Write request prevented" });
      return false;
    },
    snapshot() {
      const result = { errors: [...errors], warnings: [...warnings], blocked: [...blocked], ignored: [...ignored] };
      for (const { evidence, leftAfterMs } of cancelledFilms) {
        if (leftAfterMs <= 1_000) result.ignored.push({ ...evidence, reason: "navigation-cancelled-media", leftAfterMs });
        else result.errors.push({ ...evidence, leftAfterMs: leftAfterMs ?? null });
      }
      for (const { evidence, media } of mediaEvents) {
        if (!media.failed && media.played && evidence.message === "NS_ERROR_PARSED_DATA_CACHED")
          result.warnings.push({ ...evidence, reason: "cached-media-playback-verified" });
        else if (!media.failed && media.metadata && media.firstRange && evidence.message === "net::ERR_ABORTED")
          result.warnings.push({ ...evidence, reason: "partial-media-metadata-verified" });
        else result.errors.push({ ...evidence, media: { ...media } });
      }
      return result;
    },
  };
}

export function assertBrowserDiagnostics(diagnostics) {
  const errors = diagnostics.flatMap((item) => item.snapshot().errors);
  if (errors.length) throw new Error(`Browser diagnostics failed (${errors.length}):\n${JSON.stringify(errors, null, 2)}`);
}
