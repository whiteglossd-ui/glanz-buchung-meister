import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import { scrollPosition } from "../src/lib/compare-gesture.ts";

// Exercise the production hook effect without a website server or GSAP DOM.
const source = ts.createSourceFile(
  "scroll-motion.ts",
  readFileSync(new URL("../src/lib/scroll-motion.ts", import.meta.url), "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
let effect;
function visit(node) {
  if (ts.isCallExpression(node) && node.expression.getText(source) === "useEffect")
    effect = node.arguments[0];
  ts.forEachChild(node, visit);
}
visit(source);
assert.ok(effect);
const code = ts.transpileModule(`(${effect.getText(source)})`, {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText;
const settle = () => new Promise((resolve) => setImmediate(resolve));

function harness({ matches = true, viewport = "selector", present = true, fail = false } = {}) {
  const media = Object.assign(new EventTarget(), { matches });
  const target = present ? {} : null;
  const scope = { current: {} };
  const counts = { loads: 0, contexts: 0, setups: 0, reverts: 0, disconnects: 0 };
  let observed;
  let notify;
  let resolve;
  let reject;
  const pending = new Promise((done, error) => {
    resolve = done;
    reject = error;
  });
  const loaded = {
    gsap: {
      matchMedia(actualScope) {
        assert.equal(actualScope, scope.current);
        counts.contexts++;
        let cleanup;
        return {
          add(actualQuery, setup) {
            assert.equal(actualQuery, "desktop-motion");
            cleanup = setup();
          },
          revert() {
            counts.reverts++;
            cleanup?.();
          },
        };
      },
    },
    ScrollTrigger: {},
  };
  const viewportArgument =
    viewport === "selector" ? ".workshop-personal" : viewport === "ref" ? { current: target } : undefined;
  const cleanup = runInNewContext(code, {
    query: "desktop-motion",
    viewport: viewportArgument,
    scope,
    setupRef: {
      current(tools) {
        assert.equal(tools, loaded);
        counts.setups++;
        return () => counts.setups--;
      },
    },
    window: { matchMedia: () => media },
    document: {
      querySelector(selector) {
        assert.equal(selector, ".workshop-personal");
        return target;
      },
    },
    loadScrollMotion() {
      counts.loads++;
      return fail ? Promise.reject(new Error("offline")) : pending;
    },
    IntersectionObserver: class {
      constructor(callback, options) {
        notify = callback;
        assert.equal(options.rootMargin, "320px 0px");
      }
      observe(element) {
        observed = element;
      }
      disconnect() {
        counts.disconnects++;
      }
    },
  })();
  return {
    counts,
    cleanup,
    observed,
    target,
    resolve: () => resolve(loaded),
    reject: () => reject(new Error("offline")),
    near(value = true) {
      notify?.([{ isIntersecting: value }]);
    },
    media(value) {
      media.matches = value;
      media.dispatchEvent(new Event("change"));
    },
  };
}

test("below-the-fold motion waits for its actual viewport target", async () => {
  const h = harness();
  assert.equal(h.observed, h.target);
  assert.equal(h.counts.loads, 0);
  h.near(false);
  assert.equal(h.counts.loads, 0);
  h.near();
  assert.equal(h.counts.loads, 1);
  h.resolve();
  await settle();
  assert.equal(h.counts.setups, 1);
  h.cleanup();
  assert.equal(h.counts.setups, 0);
  assert.equal(h.counts.reverts, 1);
});

test("phone and reduced-motion queries never load tools before they match", async () => {
  const h = harness({ matches: false, viewport: "ref" });
  h.near();
  assert.equal(h.counts.loads, 0);
  h.media(true);
  assert.equal(h.counts.loads, 1);
  h.resolve();
  await settle();
  h.cleanup();
});

test("a media match alone does not download an unseen section", () => {
  const h = harness({ matches: false });
  h.media(true);
  assert.equal(h.counts.loads, 0);
  h.cleanup();
  h.near();
  h.media(true);
  assert.equal(h.counts.loads, 0);
  assert.ok(h.counts.disconnects > 0);
});

test("unmount while the tools download prevents late animation setup", async () => {
  const h = harness();
  h.near();
  h.cleanup();
  h.resolve();
  await settle();
  assert.equal(h.counts.contexts, 0);
});

test("an unavailable viewport target never downloads animation tools", () => {
  const h = harness({ present: false });
  assert.equal(h.counts.loads, 0);
  assert.equal(h.cleanup, undefined);
});

test("existing callers without viewport gating still start immediately", async () => {
  const immediate = harness({ viewport: "none" });
  assert.equal(immediate.counts.loads, 1);
  immediate.resolve();
  await settle();
  immediate.cleanup();
  assert.equal(immediate.counts.reverts, 1);
});

test("failed tool downloads leave the page static and clean up listeners", async () => {
  const h = harness({ fail: true });
  h.near();
  await settle();
  assert.equal(h.counts.contexts, 0);
  h.cleanup();
  h.media(true);
  assert.equal(h.counts.loads, 1);
});

// Exercise the active public shell's one-shot observer independently of the
// optional GSAP components above. The page itself is never served or started.
const pageMotion = ts.transpileModule(
  readFileSync(new URL("../src/lib/page-motion.ts", import.meta.url), "utf8"),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
).outputText;

function pageHarness({ width = 390, reduce = false } = {}) {
  const policies = Object.assign(new EventTarget(), { matches: reduce });
  const window = Object.assign(new EventTarget(), {
    matchMedia: (query) => query.includes("prefers-reduced-motion") ? policies : { matches: width <= 820 },
    innerHeight: 840, innerWidth: width, scrollY: 0,
  });
  const observers = [];
  const animations = [];
  class Block {
    constructor(tag, flags = {}) {
      this.tag = tag;
      this.flags = flags;
    }
    matches(selector) {
      if (selector === ":focus-within") return this.flags.focus;
      const classSelector = "." + this.flags.className;
      return selector.split(/,\s*/).some((part) =>
        part === this.tag || part === classSelector || part === this.tag + classSelector);
    }
    closest(selector) {
      if (selector === ":target") return this.flags.hash;
      return selector.split(/,\s*/).some((part) => this.flags.parents?.includes(part));
    }
    querySelector() { return this.flags.interactive; }
    animate(frames, options) {
      if (this.flags.failure) throw new Error("Missing keyframe support");
      const action = { node: this, frames, options, cancelled: false, cancel() { this.cancelled = true; } };
      animations.push(action);
      return action;
    }
  }
  const nodes = {
    heading: new Block("h2"), paragraph: new Block("p"), lead: new Block("p"),
    direct: new Block("h2", { hash: true }), focused: new Block("h3", { focus: true }),
    hero: new Block("p", { parents: [".reel", ".reel__ch--0"] }),
    chapter: new Block("h2", { parents: [".reel", ".reel__chapter"] }),
    package: new Block("h3", { className: "prow__t" }),
    step: new Block("div", { className: "h3" }), service: new Block("p", { className: "h3" }),
    topic: new Block("p", { className: "label--rule" }), kicker: new Block("p", { className: "kicker" }),
    fact: new Block("p", { className: "pl-facts__t" }), comparison: new Block("dt"),
    card: new Block("article"), button: new Block("button"),
    linkTitle: new Block("h3", { parents: ["a"] }), buttonTitle: new Block("div", { className: "h3", parents: ["[role=button]"] }),
    form: new Block("p", { parents: ["form"] }), linked: new Block("h3", { interactive: true }),
    failed: new Block("h2", { failure: true }),
    booking: new Block("h2", { parents: [".sh-end"] }), packageCard: new Block("h3", { parents: [".sh-pkg"] }),
  };
  const exports = {};
  runInNewContext(pageMotion, {
    exports, Element: Block, HTMLElement: Block, window, AbortController,
    document: Object.assign(new EventTarget(), {
      createElement: () => ({ setAttribute() {}, remove() {} }), body: { appendChild() {} },
      querySelector: (selector) => selector === ".mobile-contact" && width < 640 ? { offsetHeight: 61 } : null,
    }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class {
      watched = new Set();
      constructor(callback, options) {
        this.callback = callback;
        this.options = options;
        observers.push(this);
      }
      observe(item) { this.watched.add(item); }
      unobserve(item) { this.watched.delete(item); }
      disconnect() { this.watched.clear(); }
    },
  });
  const dispose = exports.observePageMotion({
    querySelectorAll: (selector) => Object.values(nodes).filter((node) => node.matches(selector)),
  });
  const move = (item, top) => {
    const target = nodes[item];
    const bottom = window.innerHeight + parseFloat(observers[0].options.rootMargin.split(" ")[2]);
    if (observers[0].watched.has(target)) observers[0].callback([{
      target, isIntersecting: top < bottom && top >= 0, boundingClientRect: { top }, rootBounds: { bottom },
    }]);
  };
  const enter = (item, top = 750) => { move(item, 1000); move(item, top); };
  return { window, policies, enter, move, animations, dispose, layerOffset: exports.layerOffset, exitOnScrollDown: exports.exitOnScrollDown };
}

for (const width of [390, 1440]) {
  test(`only fresh text blocks unfold at ${width}px, in reading order`, () => {
    const h = pageHarness({ width });
    h.move("lead", 300);
    h.enter("heading");
    h.enter("paragraph");
    h.enter("heading");
    h.enter("lead");
    assert.equal(h.animations.length, 2);
    const [heading, text] = h.animations;
    assert.equal(heading.frames[0].transform, "translateY(1.1em)");
    assert.equal(heading.frames[1].transform, "translateY(0)");
    assert.ok(heading.frames[0].clipPath);
    assert.equal(text.frames[0].clipPath, undefined);
    assert.equal(heading.options.duration, 1050);
    assert.equal(text.options.delay - heading.options.delay, 80);
    assert.equal(text.options.fill, "backwards", "No persistent styles once finished");
    h.window.dispatchEvent(new Event("focusin"));
    assert.ok(h.animations.every((animation) => animation.cancelled));
    h.dispose();
  });
}

test("chapter, package, process and service titles unfold once without moving cards or controls", () => {
  const h = pageHarness();
  for (const name of ["hero", "card", "button", "buttonTitle", "linkTitle"]) h.enter(name);
  assert.equal(h.animations.length, 0);
  const titles = ["chapter", "package", "step", "service", "topic", "kicker", "fact", "comparison"];
  for (const name of titles) {
    h.enter(name, 400);
    h.enter(name);
  }
  assert.equal(h.animations.length, titles.length);
  assert.ok(h.animations.every(({ frames, options }) => frames[0].clipPath && options.delay === 0));
  h.dispose();
});

test("every page uses the stronger entrance, except in the booking section", () => {
  const h = pageHarness();
  for (const name of ["heading", "paragraph", "booking", "packageCard"]) h.enter(name);
  const [heading, text, booking] = h.animations;
  assert.equal(h.animations.length, 3, "Package cards move as a whole, not line by line");
  assert.equal(heading.frames[0].opacity, 0);
  assert.equal(heading.frames[0].transform, "translateY(1.1em)");
  assert.equal(heading.frames[1].transform, "translateY(0)");
  assert.equal(heading.options.id, "wg-unfold");
  assert.equal(heading.options.fill, "backwards", "No persistent styles once finished");
  assert.equal(text.frames[0].transform, "translateY(28px)");
  assert.equal(booking.frames[0].opacity, 0.65, "The booking section keeps its previous motion");
  h.dispose();
});

test("the mobile action bar does not cover the first heading animation", () => {
  const h = pageHarness();
  h.move("heading", 810);
  assert.equal(h.animations.length, 0);
  h.move("heading", 770);
  assert.equal(h.animations.length, 1);
  h.dispose();
});

test("anchor, focus, form, interactive content and fast jumps remain immediately readable", () => {
  const h = pageHarness();
  for (const name of ["direct", "focused", "form", "linked", "failed"]) h.enter(name);
  h.enter("lead", 15);
  h.enter("chapter", 15);
  assert.equal(h.animations.length, 0);
  h.enter("paragraph");
  assert.equal(h.animations.length, 1, "An unsupported keyframe did not break later entries");
  h.dispose();
  h.enter("heading");
  assert.equal(h.animations.length, 1);
  assert.ok(h.animations[0].cancelled);
});

test("reduced motion is live and prevents later entries replaying visited text", () => {
  const h = pageHarness({ reduce: true });
  h.enter("heading");
  h.policies.matches = false;
  h.policies.dispatchEvent(new Event("change"));
  h.enter("heading");
  assert.equal(h.animations.length, 0);
  h.enter("paragraph");
  h.policies.matches = true;
  h.policies.dispatchEvent(new Event("change"));
  assert.equal(h.animations.length, 1);
  assert.ok(h.animations[0].cancelled);
  h.dispose();
});

test("the full travel of each background stays within its reserved edges", () => {
  const { layerOffset, dispose } = pageHarness();
  for (const height of [150, 500, 3000]) {
    const values = [2400, 840, 480, 0, -height, -4200].map((top) => layerOffset(top, height, 840));
    assert.equal(values[0], -1);
    assert.equal(values.at(-1), 1);
    assert.deepEqual(values, values.toSorted((a, b) => a - b));
  }
  const css = readFileSync(new URL("../src/styles/page-motion.css", import.meta.url), "utf8");
  const halves = [...css.matchAll(/--wg-half-travel:\s*(\d+)px/g)].map((match) => Number(match[1]));
  assert.equal(halves.length, 2);
  assert.ok(halves[0] * 2 <= 36 && halves[1] * 2 <= 20);
  dispose();
});

test("the comparison divider reveals the result while scrolling down and stays within its frame", () => {
  const stops = [900, 700, 500, 300, 100, -300].map((top) => scrollPosition(top, 400, 840));
  assert.equal(stops[0], 88);
  assert.equal(stops.at(-1), 12);
  assert.deepEqual(stops, stops.toSorted((a, b) => b - a));
  assert.equal(scrollPosition(100, 400, 0), 50);
});

test("page headers leave only while scrolling down and rest without motion on the way back", () => {
  const { exitOnScrollDown, dispose } = pageHarness();
  assert.equal(exitOnScrollDown(0.3, 0.35, false), 0.35);
  assert.equal(exitOnScrollDown(0.9, 1, false), 0); // Ganz vorbei: Der Kopf ruht schon wieder.
  assert.equal(exitOnScrollDown(0, 0.6, true), 0); // Rückweg: keine Bewegung.
  let value = 0.5;
  for (let i = 0; i < 40 && value; i++) {
    const next = exitOnScrollDown(value, 0.45, true);
    assert.ok(next < value);
    value = next;
  }
  assert.equal(value, 0);
  dispose();
});

test("pinned chapters only move forward and skip the frozen distance invisibly", () => {
  const js = ts.transpileModule(
    readFileSync(new URL("../src/lib/scroll-chapter.ts", import.meta.url), "utf8"),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
  ).outputText;
  const target = new EventTarget();
  const frames = [];
  const drawn = [];
  const exports = {};
  const start = 2000;
  const scope = {
    exports, AbortController, innerHeight: 800, scrollY: 0,
    require: () => ({ syncSmoothScrollPosition() {} }),
    document: { activeElement: null },
    addEventListener: (type, listener, options) => target.addEventListener(type, listener, options),
    requestAnimationFrame: (callback) => frames.push(callback),
    cancelAnimationFrame() {},
    window: { setTimeout: () => 1 }, clearTimeout() {},
    scrollTo: ({ top }) => { scope.scrollY = top; },
  };
  runInNewContext(js, scope);
  const section = { contains: () => false, getBoundingClientRect: () => ({ top: start - scope.scrollY, height: 2800 }) };
  const controller = new AbortController();
  exports.scrollChapter(section, () => true, (p) => drawn.push(p), controller.signal);
  const move = (y) => {
    scope.scrollY = y;
    target.dispatchEvent(new Event("scroll"));
    frames.splice(0).forEach((callback) => callback());
    return drawn.at(-1);
  };
  const wheel = (deltaY) => target.dispatchEvent(Object.assign(new Event("wheel"), { deltaY }));
  assert.equal(move(0), 0);
  assert.equal(move(3000), 0.5);
  assert.equal(move(2600), 0.5); // Rückweg: Stand bleibt stehen.
  wheel(-100);
  assert.equal(scope.scrollY, start); // Anfang des Kapitels, Bild unverändert.
  assert.equal(move(start), 0.5);
  wheel(100);
  assert.equal(scope.scrollY, 3000); // Weiter nach unten genau am erreichten Stand.
  assert.equal(move(3500), 0.75);
  assert.equal(move(4500), 1);
  assert.equal(move(start), 0); // Sprung über einen Link an den Anfang: Kapitel beginnt vorn.
  assert.equal(move(3500), 0.75);
  assert.equal(move(1000), 0); // Wieder unter dem Fenster: neuer Durchlauf.
  controller.abort();
});
