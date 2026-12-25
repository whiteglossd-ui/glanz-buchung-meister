import assert from "node:assert/strict";

export async function observeReadDuringAction(page, predicate, action, { timeoutMs = 15000 } = {}) {
  let timer;
  let onResponse;
  const observed = new Promise((resolve) => {
    onResponse = (response) => { if (predicate(response)) resolve(response); };
    page.on("response", onResponse);
  });
  try {
    // Navigation, images and the lazy section each have their own UI deadline.
    // An unrelated earlier response timeout must not mask that action's error.
    await action();
    return await Promise.race([
      observed,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Expected browser read was not observed after the UI became ready")), timeoutMs); }),
    ]);
  } finally { clearTimeout(timer); page.off("response", onResponse); }
}

export async function completeSuccessfulRead(response, { timeoutMs = 15000, expectedStatuses = [200] } = {}) {
  assert.ok(expectedStatuses.includes(response.status()),
    `The observed browser read must succeed with an expected status (${expectedStatuses.join(", ")}); received ${response.status()}`);
  let timer;
  try {
    const failure = await Promise.race([
      response.finished(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Observed browser read did not finish before navigation")), timeoutMs); }),
    ]);
    if (failure) throw failure;
    return { status: response.status(), finished: true };
  } finally { clearTimeout(timer); }
}

export function observePageReads(page, origin) {
  const allowedOrigin = new URL(origin).origin;
  const pending = new Set(), openMedia = new Set();
  const refused = [], broken = [];
  let lastStart = Date.now();
  const pathOf = (request) => new URL(request.url()).pathname;
  page.on("request", (request) => {
    if (request.resourceType() === "media") openMedia.add(request);
    if (request.method() === "GET" && new URL(request.url()).origin === allowedOrigin &&
        ["script", "stylesheet", "fetch", "xhr", "image"].includes(request.resourceType())) {
      pending.add(request);
      lastStart = Date.now();
    }
  });
  page.on("requestfinished", (request) => { pending.delete(request); openMedia.delete(request); });
  // The independent browser diagnostics still records every failed request.
  page.on("requestfailed", (request) => {
    if (pending.delete(request)) broken.push(`${pathOf(request)} ${request.failure()?.errorText}`);
    openMedia.delete(request);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && pending.has(response.request())) refused.push(`${pathOf(response.request())} ${response.status()}`);
  });
  return {
    /**
     * Every started read finished successfully and no new one began for `quietMs`.
     * Replaces Playwright's "networkidle": Firefox keeps the film on the start page open once
     * its metadata is there, so "networkidle" sometimes never fires (15 s timeouts on 24. and
     * 25.12.2026). The quiet time also lets a lazy image that starts late finish before the
     * page is left. Open films are named in the result, they are not a failure.
     */
    async quiet(label, { timeoutMs = 15000, quietMs = 500 } = {}) {
      const from = Date.now(), brokenBefore = broken.length;
      for (;;) {
        // A read cancelled by leaving the previous page is judged by the browser diagnostics.
        assert.deepEqual(refused, [], `${label}: every page read must succeed`);
        assert.deepEqual(broken.slice(brokenBefore), [], `${label}: no page read may break off`);
        const rest = quietMs - (Date.now() - Math.max(from, lastStart));
        if (!pending.size && rest <= 0) break;
        if (Date.now() - from >= timeoutMs)
          throw new Error(`${label}: page reads did not come to rest within ${timeoutMs}ms: ${[...pending].map(pathOf).join(", ")}`);
        await new Promise((done) => setTimeout(done, pending.size ? 25 : Math.min(Math.max(rest, 1), 100)));
      }
      return { label, pending: 0, openMedia: [...openMedia].map(pathOf) };
    },
    async complete(label, { timeoutMs = 15000 } = {}) {
      let timer;
      const completed = [];
      try {
        await Promise.race([
          (async () => {
            while (pending.size) {
              await Promise.all([...pending].map(async (request) => {
                const response = await request.response();
                assert.ok(response, `${label}: a started page read must receive a response`);
                const completion = await completeSuccessfulRead(response, { timeoutMs });
                completed.push({ path: new URL(request.url()).pathname, ...completion });
                pending.delete(request);
              }));
            }
          })(),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(`${label}: page reads did not finish before navigation: ${[...pending].map((request) => new URL(request.url()).pathname).join(", ")}`)), timeoutMs);
          }),
        ]);
        return { label, completed, pending: pending.size };
      } finally { clearTimeout(timer); }
    },
  };
}
