import assert from "node:assert/strict";
import { test } from "node:test";
import { failedStylesheet } from "./preload-recovery.ts";
import * as bootstrap from "./deferred-bootstrap.ts";
import type { RouterManagedTag } from "@tanstack/router-core";
import {
  DEFERRED_BOOTSTRAP_FALLBACK_MS,
  deferredBootstrapSource,
  isModuleEntry,
  isModulePreload,
  isHomepageRoute,
  selectHomepageCssPreload,
} from "./deferred-bootstrap.ts";

test("only Vite stylesheet errors from this build origin can bypass the lazy import gate", () => {
  const base = new URL("https://white-gloss.de/freudenstadt-lossburg");
  const asset = "/assets/home-page-4Yf0ss5Y.css";
  const failure = (url: string) => new Error(`Unable to preload CSS for ${url}`);
  const absolute = new URL(asset, base).href;
  assert.equal(failedStylesheet(failure(absolute), base)?.href, absolute);
  assert.equal(failedStylesheet(failure(asset), base)?.href, absolute);
  for (const payload of [undefined, "error", new Error("Failed to fetch dynamically imported module"),
    failure("https://example.org" + asset), failure("/site.css"), failure("/assets/app.js"), failure("https://[")]) {
    assert.equal(failedStylesheet(payload, base), undefined);
  }
});

test("both shared homepage routes receive early hints without extending them to unrelated pages", () => {
  assert.equal(isHomepageRoute("/"), true);
  assert.equal(isHomepageRoute("/freudenstadt-lossburg"), true);
  for (const path of ["/preise", "/abholservice/lossburg", "/freudenstadt-lossburg-extra"]) {
    assert.equal(isHomepageRoute(path), false);
  }
});

test("the hero style hint follows CSS content instead of the first shared chunk", () => {
  const hero = { href: "/assets/home-abc.css", crossOrigin: "anonymous" as const };
  const styles = {
    "/assets/media-def.css": ".wg-media-rail{display:flex}",
    [hero.href]: ".home-booking{display:grid}.wgt .reel{position:relative}",
  };
  assert.equal(selectHomepageCssPreload(["/assets/media-def.css", hero], styles), hero);
  assert.equal(selectHomepageCssPreload([hero, "/assets/media-def.css"], styles), hero);
  assert.deepEqual(selectHomepageCssPreload([hero.href], styles), { href: hero.href, crossOrigin: undefined });
});

test("missing or ambiguous hero CSS does not preload an unrelated stylesheet", () => {
  assert.equal(selectHomepageCssPreload(undefined, undefined), undefined);
  assert.equal(selectHomepageCssPreload(["/rail.css"], { "/rail.css": ".wg-media-rail{display:flex}" }), undefined);
  assert.equal(selectHomepageCssPreload(["/hero.css"], {}), undefined);
  assert.equal(selectHomepageCssPreload(["/one.css", "/two.css"], {
    "/one.css": ".wgt .reel{color:red}", "/two.css": ".wgt .reel{color:blue}",
  }), undefined);
});

type Listener = () => void;

function fakePage({ readyState = "loading", images = [] as FakeImage[], paintSupport = "none", painted = false } = {}) {
  const inserted: Record<string, string>[] = [];
  const documentListeners: Record<string, Listener[]> = {};
  const frames: Listener[] = [];
  const timers: { callback: Listener; delay: number }[] = [];
  const paints = painted ? [{ name: "first-contentful-paint" }] : [];
  const observers: FakePaintObserver[] = [];
  class FakePaintObserver {
    static supportedEntryTypes = paintSupport === "unsupported" ? ["resource"] : ["paint"];
    disconnected = false;
    options?: { type: string; buffered: boolean };
    callback: (list: { getEntries(): { name: string }[] }) => void;
    constructor(callback: (list: { getEntries(): { name: string }[] }) => void) {
      this.callback = callback;
      observers.push(this);
    }
    observe(options: { type: string; buffered: boolean }) {
      this.options = options;
      if (paintSupport === "throws") throw new Error("Paint observation unavailable");
    }
    disconnect() { this.disconnected = true; }
  }
  let selector = "";
  const document = {
    readyState,
    head: { appendChild: (node: Record<string, string>) => inserted.push(node) },
    addEventListener: (type: string, listener: Listener) =>
      (documentListeners[type] ??= []).push(listener),
    removeEventListener: (type: string, listener: Listener) => {
      documentListeners[type] = (documentListeners[type] ??= []).filter((entry) => entry !== listener);
    },
    querySelectorAll: (query: string) => {
      selector = query;
      return images;
    },
    createElement: (tag: string) => {
      const node: Record<string, string> & { setAttribute?: (k: string, v: string) => void } = {
        tag,
      };
      node.setAttribute = (key, value) => {
        node[`@${key}`] = value;
      };
      return node;
    },
  };
  const window = {
    requestAnimationFrame: (callback: Listener) => frames.push(callback),
    setTimeout: (callback: Listener, delay: number) => timers.push({ callback, delay }),
    PerformanceObserver: paintSupport === "none" ? undefined : FakePaintObserver,
    performance: { getEntriesByType: () => paints },
  };
  return {
    run: (source: string) => new Function("document", "window", source)(document, window),
    inserted,
    frames,
    timers,
    observers,
    paint: (name = "first-contentful-paint") => {
      const entry = { name };
      paints.push(entry);
      observers.filter((observer) => !observer.disconnected).forEach((observer) =>
        observer.callback({ getEntries: () => [entry] }));
    },
    selector: () => selector,
    listenerCount: (type: string) => documentListeners[type]?.length ?? 0,
    fire: (type: string) => documentListeners[type]?.forEach((listener) => listener()),
    nextFrame: () => frames.splice(0).forEach((callback) => callback()),
  };
}

class FakeImage {
  complete: boolean;
  decoded = false;
  private listeners: Record<string, Listener[]> = {};
  constructor(complete: boolean) {
    this.complete = complete;
  }
  addEventListener(type: string, listener: Listener) {
    (this.listeners[type] ??= []).push(listener);
  }
  emit(type: string) {
    this.complete = true;
    this.listeners[type]?.forEach((listener) => listener());
  }
  decode() {
    this.decoded = true;
    return Promise.resolve();
  }
}

const settle = () => new Promise((accept) => setTimeout(accept, 0));
const source = deferredBootstrapSource(["/assets/index-a.js"], ["/assets/routes-b.js"]);

test("image preloads precede competing font hints while metadata and stylesheet order stay intact", () => {
  assert.equal(typeof bootstrap.prioritizeImagePreloads, "function");
  const charset: RouterManagedTag = { tag: "meta", attrs: { charSet: "utf-8" } };
  const css: RouterManagedTag = { tag: "link", attrs: { rel: "stylesheet", href: "/first.css" } };
  const font: RouterManagedTag = { tag: "link", attrs: { rel: "preload", as: "font", href: "/font.woff2" } };
  const mobile: RouterManagedTag = { tag: "link", attrs: { rel: "preload", as: "image", href: "/mobile.webp", media: "(max-width: 767px)" } };
  const cssAfter: RouterManagedTag = { tag: "link", attrs: { rel: "stylesheet", href: "/second.css" } };
  const desktop: RouterManagedTag = { tag: "link", attrs: { rel: "preload", as: "image", href: "/desktop.webp", media: "(min-width: 768px)" } };
  const tags = [charset, css, font, mobile, cssAfter, desktop];
  const original = [...tags];
  assert.deepEqual(bootstrap.prioritizeImagePreloads(tags), [charset, css, mobile, desktop, font, cssAfter]);
  assert.deepEqual(tags, original);
});

test("the client entry starts only after eager hero images loaded, decoded and painted", async () => {
  const hero = new FakeImage(false);
  const page = fakePage({ images: [hero] });
  page.run(source);
  assert.equal(page.timers[0]?.delay, DEFERRED_BOOTSTRAP_FALLBACK_MS);

  await settle();
  assert.equal(page.inserted.length, 0, "nothing loads while the document is parsed");
  page.fire("DOMContentLoaded");
  assert.equal(page.selector(), 'img[fetchpriority="high"]:not([loading="lazy"])');
  await settle();
  assert.equal(page.frames.length, 0, "frames wait for the hero image");

  hero.emit("load");
  await settle();
  assert.ok(hero.decoded, "the hero image is decoded before it counts as painted");
  page.nextFrame();
  assert.equal(page.inserted.length, 0, "the first frame paints the hero image");
  page.nextFrame();
  assert.deepEqual(
    page.inserted.map(({ tag, rel, href, type, src }) => ({ tag, rel, href, type, src })),
    [
      { tag: "link", rel: "modulepreload", href: "/assets/routes-b.js", type: undefined, src: undefined },
      { tag: "script", rel: undefined, href: undefined, type: "module", src: "/assets/index-a.js" },
    ],
  );
  assert.equal(page.inserted[1]["@async"], "", "React finds the entry as an async script resource");

  page.timers[0].callback();
  assert.equal(page.inserted.length, 2, "the fallback never inserts a second entry");
});

test("a failed hero image or a parsed document does not hold hydration back", async () => {
  const broken = new FakeImage(false);
  const page = fakePage({ readyState: "interactive", images: [broken] });
  page.run(source);
  broken.emit("error");
  await settle();
  page.nextFrame();
  page.nextFrame();
  assert.equal(page.inserted.length, 2);
});

test("frame callbacks before first contentful paint cannot start the bulk client", async () => {
  const hero = new FakeImage(true);
  const page = fakePage({ readyState: "interactive", images: [hero], paintSupport: "supported" });
  page.run(source);
  await settle();
  page.nextFrame();
  page.nextFrame();
  assert.equal(hero.decoded, true);
  assert.equal(page.inserted.length, 0, "Two animation frames do not prove content reached the screen");
  assert.deepEqual(page.observers[0].options, { type: "paint", buffered: true });
  page.paint("first-paint");
  assert.equal(page.inserted.length, 0, "A blank first paint must not release hydration");
  page.paint();
  assert.equal(page.inserted.length, 2);
  assert.equal(page.observers[0].disconnected, true);
  assert.equal(page.listenerCount("focusin"), 0);
  page.timers[0].callback();
  assert.equal(page.inserted.length, 2);
});

test("an existing contentful paint still waits for the real hero image to decode", async () => {
  const hero = new FakeImage(false);
  const page = fakePage({ readyState: "interactive", images: [hero], paintSupport: "supported", painted: true });
  page.run(source);
  await settle();
  assert.equal(page.inserted.length, 0);
  assert.equal(page.frames.length, 0);
  hero.emit("load");
  await settle();
  page.nextFrame();
  page.nextFrame();
  assert.equal(hero.decoded, true);
  assert.equal(page.inserted.length, 2);
  assert.equal(page.observers.length, 0, "A recorded paint needs no extra observer");
});

for (const wake of ["pointerdown", "keydown", "focusin", "fallback"]) {
  test(`${wake} bypasses a pending paint observer and releases it`, async () => {
    const page = fakePage({ readyState: "interactive", paintSupport: "supported" });
    page.run(source);
    await settle();
    page.nextFrame();
    page.nextFrame();
    assert.equal(page.inserted.length, 0);
    if (wake === "fallback") page.timers[0].callback();
    else page.fire(wake);
    assert.equal(page.inserted.length, 2);
    assert.equal(page.observers[0].disconnected, true);
    page.paint();
    assert.equal(page.inserted.length, 2);
  });
}

for (const paintSupport of ["unsupported", "throws"]) {
  test(`${paintSupport} paint observation retains the decoded image and two-frame fallback`, async () => {
    const page = fakePage({ readyState: "interactive", paintSupport });
    page.run(source);
    await settle();
    page.nextFrame();
    assert.equal(page.inserted.length, 0);
    page.nextFrame();
    assert.equal(page.inserted.length, 2);
    if (paintSupport === "throws") assert.equal(page.observers[0].disconnected, true);
  });
}

test("the fallback timer hydrates when frames never run", () => {
  const page = fakePage({ images: [new FakeImage(false)] });
  page.run(source);
  page.timers[0].callback();
  assert.equal(page.inserted.length, 2);
});

for (const intent of ["pointerdown", "keydown", "focusin"]) {
  test(`early ${intent} starts the client without waiting for the hero image`, async () => {
    const hero = new FakeImage(false);
    const page = fakePage({ readyState: "interactive", images: [hero] });
    page.run(source);

    page.fire(intent);
    assert.equal(page.inserted.length, 2, "Interaction intent should start the client immediately.");
    assert.equal(hero.decoded, false, "The unfinished image must not delay interaction readiness.");
    assert.equal(page.listenerCount("DOMContentLoaded"), 0);
    for (const event of ["pointerdown", "keydown", "focusin"]) {
      assert.equal(page.listenerCount(event), 0, "Release every intent listener once loading starts.");
      page.fire(event);
    }
    hero.emit("load");
    await settle();
    page.nextFrame();
    page.nextFrame();
    page.timers[0].callback();
    assert.equal(page.inserted.length, 2, "Image completion, later intent and fallback share one bootstrap.");
  });
}

test("normal image loading also removes the interaction listeners", async () => {
  const page = fakePage({ readyState: "interactive" });
  page.run(source);
  assert.equal(page.listenerCount("pointerdown"), 1);
  await settle();
  page.nextFrame();
  page.nextFrame();
  for (const intent of ["pointerdown", "keydown", "focusin"]) {
    assert.equal(page.listenerCount(intent), 0);
  }
});

test("asset lists cannot close the inline script", () => {
  const hostile = deferredBootstrapSource(["/assets/a.js</script><script>alert(1)//"], []);
  assert.doesNotMatch(hostile, /<\/script/i);
  assert.match(hostile, /\\u003c\/script>/);
});

test("only Start's module entry and module preloads are deferred", () => {
  assert.ok(isModuleEntry({ tag: "script", attrs: { type: "module", async: true, src: "/a.js" } }));
  assert.ok(!isModuleEntry({ tag: "script", attrs: { src: "/a.js" } }));
  assert.ok(!isModuleEntry({ tag: "script", attrs: { type: "module" }, children: "x()" }));
  assert.ok(isModulePreload({ tag: "link", attrs: { rel: "modulepreload", href: "/a.js" } }));
  assert.ok(!isModulePreload({ tag: "link", attrs: { rel: "preload", href: "/a.woff2" } }));
});

