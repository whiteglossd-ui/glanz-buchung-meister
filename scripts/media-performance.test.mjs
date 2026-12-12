import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { clampPercent, positionFromPointer } from "../src/lib/compare-gesture.ts";

// Execute the actual TSX callbacks, not copies of their implementation. The
// browser dependencies are isolated so these regressions need no live website,
// customer data, network requests, or extra test framework.
function sourceFile(name) {
  const path = new URL(`../src/components/${name}.tsx`, import.meta.url);
  return ts.createSourceFile(name + ".tsx", readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function find(source, predicate) {
  let found;
  function visit(node) {
    if (!found && predicate(node)) found = node;
    if (!found) ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(found, "Expected production callback or image renderer is present");
  return found;
}
function execute(node, source, scope = {}) {
  const code = ts.transpileModule(`const actual = ${node.getText(source)}; actual;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
  }).outputText;
  return runInNewContext(code, scope);
}
function sliderCallback(name, scope) {
  const source = sourceFile("before-after-slider");
  const declaration = find(source, (node) => ts.isVariableDeclaration(node) && node.name.getText(source) === name);
  const callback = ts.isCallExpression(declaration.initializer)
    ? declaration.initializer.arguments[0]
    : declaration.initializer;
  return execute(callback, source, scope);
}

function mediaRail({ observerSupported = true, scrollLeft = 0 } = {}) {
  const source = sourceFile("media-rail");
  const effect = find(source, (node) => ts.isCallExpression(node) && node.expression.getText(source) === "useEffect");
  const frames = new Map();
  const counts = { geometry: 0, resizeObservers: 0 };
  const state = { visible: { first: 1, last: 1 }, edges: { start: true, end: false }, overflowing: false };
  let viewport, resize, nextFrame = 0;
  const list = Object.assign(new EventTarget(), {
    scrollLeft,
    getBoundingClientRect() { counts.geometry++; return { left: 0, right: 300, width: 300 }; },
  });
  Object.defineProperties(list, {
    clientWidth: { get() { counts.geometry++; return 300; } },
    scrollWidth: { get() { counts.geometry++; return 900; } },
    children: { value: [0, 1, 2].map((index) => ({
      getBoundingClientRect() {
        counts.geometry++;
        return { left: index * 300 - list.scrollLeft, right: (index + 1) * 300 - list.scrollLeft, width: 300 };
      },
    })) },
  });
  const update = (key) => (next) => { state[key] = typeof next === "function" ? next(state[key]) : next; };
  const cleanup = execute(effect.arguments[0], source, {
    track: { current: list },
    setOverflowing: update("overflowing"),
    setEdges: update("edges"),
    setVisible: update("visible"),
    requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    ResizeObserver: class {
      constructor(callback) { counts.resizeObservers++; resize = this; this.callback = callback; }
      observe(element) { assert.equal(element, list); }
      disconnect() { this.disconnected = true; }
    },
    IntersectionObserver: observerSupported ? class {
      constructor(callback, options) { viewport = this; this.callback = callback; this.options = options; }
      observe(element) { assert.equal(element, list); }
      disconnect() { this.disconnected = true; }
    } : undefined,
  })();
  return {
    counts, state, list, cleanup, frames,
    viewport: () => viewport,
    resize: () => resize,
    near(value = true) { viewport?.callback([{ isIntersecting: value }]); },
    flush() { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach((callback) => callback()); },
  };
}

test("offscreen rails do no geometry work until a real viewport approach", () => {
  const h = mediaRail();
  assert.equal(h.viewport().options.rootMargin, "240px 0px");
  h.near(false);
  h.flush();
  assert.equal(h.counts.geometry, 0);
  assert.equal(h.counts.resizeObservers, 0);
  h.near();
  h.resize().callback();
  assert.equal(h.frames.size, 1, "activation and initial resize share one frame");
  h.flush();
  assert.ok(h.counts.geometry > 0);
  assert.equal(h.state.overflowing, true);
  assert.equal(h.state.visible.first, 1);
  assert.equal(h.viewport().disconnected, true);
  const measured = h.counts.geometry;
  h.resize().callback();
  h.flush();
  assert.ok(h.counts.geometry > measured, "active rails keep responding to resize");
  h.cleanup();
});

test("rail activation respects restored horizontal position and subsequent scrolling", () => {
  const h = mediaRail({ scrollLeft: 600 });
  h.list.dispatchEvent(new Event("scroll"));
  h.flush();
  assert.equal(h.state.visible.first, 3);
  assert.equal(h.state.edges.end, true);
  h.list.scrollLeft = 300;
  h.list.dispatchEvent(new Event("scroll"));
  h.flush();
  assert.equal(h.state.visible.first, 2);
  assert.equal(h.state.edges.start, false);
  assert.equal(h.state.edges.end, false);
  h.cleanup();
});

for (const event of ["focusin", "pointerdown"]) {
  test(`rail ${event} activates controls before viewport observation`, () => {
    const h = mediaRail();
    h.list.dispatchEvent(new Event(event));
    h.flush();
    assert.equal(h.state.overflowing, true);
    assert.equal(h.counts.resizeObservers, 1);
    h.cleanup();
  });
}

test("rail controls remain available without IntersectionObserver and clean up queued work", () => {
  const h = mediaRail({ observerSupported: false });
  h.flush();
  assert.equal(h.state.overflowing, true);
  h.resize().callback();
  h.cleanup();
  assert.equal(h.frames.size, 0);
  assert.equal(h.resize().disconnected, true);
  const pending = mediaRail();
  pending.cleanup();
  pending.near();
  pending.list.dispatchEvent(new Event("focusin"));
  assert.equal(pending.frames.size, 0);
  assert.equal(pending.counts.resizeObservers, 0);
});

test("home progress avoids document layout at the top and measures restored scroll positions", () => {
  const source = sourceFile("home-polish");
  const declaration = find(source, (node) => ts.isVariableDeclaration(node) && node.name.getText(source) === "paint");
  let heightReads = 0;
  const progressEl = { style: {} };
  const window = { scrollY: 0, innerHeight: 800, requestAnimationFrame() { return 1; } };
  const paint = execute(declaration.initializer, source, {
    window, progressEl, pageP: 0, frame: 0, paint: () => paint(),
    document: { documentElement: { get scrollHeight() { heightReads++; return 1800; } } },
  });
  paint();
  assert.equal(heightReads, 0);
  assert.equal(progressEl.style.transform, "scaleX(0)");
  window.scrollY = 500;
  paint();
  assert.equal(heightReads, 1);
  assert.equal(progressEl.style.transform, "scaleX(0.09)");
});
function hero({ ready = false, reduced = false, saveData = false, idle = true } = {}) {
  const source = sourceFile("media");
  const effect = find(source, (node) => ts.isCallExpression(node) && node.expression.getText(source) === "useEffect" && node.arguments[0]?.getText(source).includes("if (!imageReady) return;"));
  const document = Object.assign(new EventTarget(), { readyState: ready ? "complete" : "loading", hidden: false });
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  const connection = Object.assign(new EventTarget(), { saveData });
  const window = new EventTarget();
  const pending = new Map();
  let nextId = 0;
  const schedule = (callback) => { pending.set(++nextId, callback); return nextId; };
  Object.assign(window, {
    matchMedia: (query) => query.includes("prefers-reduced-motion") ? motion : { matches: false },
    requestIdleCallback: idle ? schedule : undefined,
    cancelIdleCallback: (id) => pending.delete(id),
    setTimeout: schedule,
    clearTimeout: (id) => pending.delete(id),
  });
  const attributes = new Map();
  const downloads = [];
  let plays = 0;
  const video = {
    poster: "",
    getAttribute: (name) => attributes.get(name) ?? null,
    removeAttribute: (name) => attributes.delete(name),
    set src(value) { attributes.set("src", value); downloads.push(value); },
    play() { plays++; return Promise.resolve(); },
    pause() {},
    load() {},
  };
  let observer;
  const pausedRef = { current: false };
  const syncPlayback = { current() {} };
  const image = { currentSrc: "/media/hero-1080.avif" };
  const cleanup = execute(effect.arguments[0], source, {
    imageReady: true,
    containerRef: { current: { querySelector: () => image } },
    videoRef: { current: video },
    pausedRef,
    syncPlayback,
    setMotionAllowed() {},
    setPaused() {},
    document,
    window,
    navigator: { connection },
    pickHeroLoop: () => "/media/hero-loop.webm",
    IntersectionObserver: class {
      constructor(callback) { this.callback = callback; observer = this; }
      observe() {}
      disconnect() { this.disconnected = true; }
    },
  })();
  return {
    downloads, video, document, connection, motion, pausedRef, cleanup,
    get plays() { return plays; },
    visible(value = true) { if (!observer.disconnected) observer.callback([{ isIntersecting: value }]); },
    flush() { const callbacks = [...pending.values()]; pending.clear(); callbacks.forEach((callback) => callback()); },
    load() { document.readyState = "complete"; window.dispatchEvent(new Event("load")); },
  };
}

test("hero does not download decorative video while the page is still loading", () => {
  const h = hero();
  h.visible();
  h.flush();
  assert.equal(h.downloads.length, 0);
  h.load();
  h.flush();
  assert.equal(h.downloads.length, 1);
  h.cleanup();
});

test("hero reuses the already selected responsive image as the video poster", () => {
  const h = hero({ ready: true });
  h.visible();
  h.flush();
  assert.equal(h.video.poster, "/media/hero-1080.avif");
  assert.equal(h.plays, 1);
  h.cleanup();
});

test("hero supports browsers without requestIdleCallback without starting before load", () => {
  const h = hero({ idle: false });
  h.visible();
  h.flush();
  assert.equal(h.downloads.length, 0);
  h.load();
  h.flush();
  assert.equal(h.plays, 1);
  h.cleanup();
});

test("unmounting before page load cancels the pending media start", () => {
  const h = hero();
  h.visible();
  h.cleanup();
  h.load();
  h.flush();
  assert.equal(h.downloads.length, 0);
});

for (const options of [{ reduced: true }, { saveData: true }]) {
  test(`hero respects ${options.reduced ? "reduced motion" : "data saver"}`, () => {
    const h = hero({ ready: true, ...options });
    h.visible();
    h.flush();
    assert.equal(h.downloads.length, 0);
    h.cleanup();
  });
}

test("hero cancels a queued start when it leaves the viewport", () => {
  const h = hero({ ready: true });
  h.visible();
  h.visible(false);
  h.flush();
  assert.equal(h.downloads.length, 0);
  h.cleanup();
});

test("hero rechecks tab visibility before a queued start", () => {
  const h = hero({ ready: true });
  h.visible();
  h.document.hidden = true;
  h.flush();
  assert.equal(h.downloads.length, 0);
  h.cleanup();
});

for (const [key, expected] of [["ArrowLeft", 45], ["ArrowDown", 45], ["ArrowRight", 55], ["ArrowUp", 55], ["Home", 0], ["End", 100]]) {
  test(`comparison ${key} updates its value without scrolling the page`, () => {
    let position = 50;
    let prevented = false;
    const handle = sliderCallback("handleKeyDown", { posRef: { current: position }, step(value) { position = clampPercent(value); } });
    handle({ key, preventDefault() { prevented = true; } });
    assert.equal(position, expected);
    assert.equal(prevented, true);
  });
}

test("comparison keeps Tab available for normal keyboard navigation", () => {
  let position = 50;
  let prevented = false;
  const handle = sliderCallback("handleKeyDown", { posRef: { current: position }, step(value) { position = clampPercent(value); } });
  handle({ key: "Tab", preventDefault() { prevented = true; } });
  assert.equal(position, 50);
  assert.equal(prevented, false);
});

test("comparison never writes NaN for a zero-width container", () => {
  let position = 50;
  const update = sliderCallback("track", {
    containerRef: { current: { getBoundingClientRect: () => ({ left: 0, width: 0 }) } },
    positionFromPointer,
    commit(value) { position = value; },
  });
  update(20, 0);
  assert.equal(position, 50);
});

test("comparison pointer movement remains clamped to its visible range", () => {
  let position = 50;
  const update = sliderCallback("track", {
    containerRef: { current: { getBoundingClientRect: () => ({ left: 20, width: 100 }) } },
    positionFromPointer,
    commit(value) { position = value; },
  });
  for (const [x, expected] of [[0, 0], [70, 50], [200, 100]]) {
    update(x, 0);
    assert.equal(position, expected);
  }
});

function imageMarkup(src) {
  const source = sourceFile("before-after-slider");
  const renderer = find(source, (node) => ts.isFunctionDeclaration(node) && node.name?.text === "ComparisonImage");
  const React = { createElement(type, props, ...children) { return { type, props: props ?? {}, children }; } };
  const root = execute(renderer, source, { React })({ src, alt: "Test" });
  const elements = [];
  function walk(node) {
    if (node && typeof node === "object") {
      elements.push(node);
      node.children?.flat(Infinity).forEach(walk);
    }
  }
  walk(root);
  return elements;
}

test("comparison default photos expose AVIF/WebP sizes, dimensions and lazy loading", () => {
  for (const name of ["compare-before", "compare-after"]) {
    const elements = imageMarkup(`/media/${name}-800.webp`);
    const sources = elements.filter((element) => element.type === "source");
    assert.equal(sources.length, 2);
    for (const [index, format] of ["avif", "webp"].entries()) {
      assert.equal(sources[index].props.type, `image/${format}`);
      for (const width of [480, 800, 1200]) assert.ok(sources[index].props.srcSet.includes(`/media/${name}-${width}.${format} ${width}w`));
      assert.ok(sources[index].props.sizes);
    }
    const image = elements.find((element) => element.type === "img");
    assert.equal(image.props.width, 1200);
    assert.equal(image.props.height, 904);
    assert.equal(image.props.loading, "lazy");
    assert.equal(image.props.fetchPriority, "low");
  }
});

test("comparison custom URLs are not rewritten to nonexistent image variants", () => {
  const src = "/uploads/customer-comparison.webp";
  const elements = imageMarkup(src);
  assert.equal(elements.filter((element) => element.type === "source").length, 0);
  const image = elements.find((element) => element.type === "img");
  assert.equal(image.props.src, src);
  assert.equal(image.props.width, undefined);
  assert.equal(image.props.height, undefined);
});

test("Kundenfilm liefert Metadaten, freie Sprünge und lückenlose Folgeabschnitte", async () => {
  const { showcaseRange, showcasePath } = await import("../server/showcase-range.ts");
  const original = readFileSync(new URL("../public" + showcasePath, import.meta.url));
  const asset = {
    path: "../public" + showcasePath, size: original.length, type: "video/mp4",
    etag: '"film"', mtime: "2026-12-10T00:00:00Z",
  };
  const read = (range, headers) => showcaseRange(
    new Request("https://white-gloss.de" + showcasePath, { headers: { range, ...headers } }),
    asset, import.meta.url,
  );
  for (const [range, start, end] of [
    ["bytes=0-31", 0, 31],
    ["bytes=4000000-4000032", 4000000, 4000032],
    ["bytes=-17", original.length - 17, original.length - 1],
    [`bytes=${original.length - 8}-99999999`, original.length - 8, original.length - 1],
  ]) {
    const part = await read(range, { "If-Range": asset.etag });
    assert.equal(part.status, 206);
    assert.equal(part.headers.get("content-range"), `bytes ${start}-${end}/${original.length}`);
    assert.equal(part.headers.get("accept-ranges"), "bytes");
    assert.equal(part.headers.get("content-type"), "video/mp4");
    assert.equal(part.headers.get("etag"), asset.etag);
    assert.equal(Number(part.headers.get("content-length")), end - start + 1);
    assert.deepEqual(Buffer.from(await part.arrayBuffer()), original.subarray(start, end + 1));
  }
  let offset = 0;
  while (offset < original.length) {
    const part = await read(`bytes=${offset}-`);
    const data = Buffer.from(await part.arrayBuffer());
    assert.ok(data.length > 0 && data.length <= 512 * 1024);
    assert.deepEqual(data, original.subarray(offset, offset + data.length));
    offset += data.length;
  }
  assert.equal(offset, original.length);
  assert.equal((await read(`bytes=${original.length}-`)).status, 416);
  assert.equal((await read("bytes=-0")).status, 416);
  assert.equal(await read("bytes=0-1,4-5"), undefined);
  assert.equal(await read("bytes=0-1", { "If-Range": '"anderer-film"' }), undefined);
});
