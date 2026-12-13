import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import { articles } from "../src/data/ratgeber.ts";
import { customerPhotos, featuredPhotoIds } from "../src/data/customer-photos.ts";
import { gallerySelection, galleryVehicle } from "../src/lib/gallery-order.ts";

test("every guide ships all paragraphs in closed native disclosures, with direct targets", () => {
  const file = new URL("../src/components/guide-sections.tsx", import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    require(name) {
      assert.equal(name, "react/jsx-runtime");
      return jsxRuntime;
    },
  });
  const sitemap = readFileSync(new URL("../src/data/sitemap-static.xml", import.meta.url), "utf8");
  const slugs = [
    ...sitemap.matchAll(/<loc>https:\/\/white-gloss\.de\/ratgeber\/([^<]+)<\/loc>/g),
  ].map((match) => match[1]);
  assert.deepEqual(articles.map(({ slug }) => slug).sort(), slugs.sort());
  for (const { slug, sections, category, excerpt } of articles) {
    assert.ok(category && excerpt && sections.length, slug);
    const html = renderToStaticMarkup(createElement(exports.GuideSections, { sections }));
    assert.doesNotMatch(html, /<details\b[^>]*\bopen\b/);
    const chapters = [...html.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/g)];
    assert.equal(chapters.length, sections.length, slug);
    for (const [i, { heading, paragraphs }] of sections.entries()) {
      const chapter = chapters[i][1];
      assert.ok(chapter.startsWith(`<summary id="abschnitt-${i + 1}"`), slug);
      const [summary, body] = chapter.split("</summary>");
      assert.ok(summary.includes(renderToStaticMarkup(heading)), slug);
      for (const paragraph of paragraphs)
        assert.ok(body.includes(renderToStaticMarkup(paragraph)), slug);
    }
  }
});

test("photo filters group both documented vehicles and never add unselected Studio media", () => {
  const curated = gallerySelection("Auswahl").visible;
  assert.deepEqual(curated.map((item) => item.id).sort(), [...featuredPhotoIds].sort());
  const all = gallerySelection("Alle").visible;
  assert.deepEqual(all.map((item) => item.id).sort(), customerPhotos.map((item) => item.id).sort());
  for (const items of [curated, all]) {
    const cars = items.map((item) => galleryVehicle(item.id));
    const groups = cars.filter((car, index) => car !== cars[index - 1]);
    assert.deepEqual(groups.sort(), ["BMW", "Mercedes S-Klasse Coupé"]);
  }
  assert.equal(gallerySelection("BMW").visible.length, 19);
  assert.equal(gallerySelection("Mercedes S-Klasse Coupé").visible.length, 6);
  const published = [
    { ...all[0], id: "static:customer-01" },
    { ...all[1], id: "upload:1" },
  ];
  assert.deepEqual(gallerySelection("BMW", published).visible, [published[0]]);
  assert.deepEqual(gallerySelection("Alle", published).visible, published);
  assert.equal(galleryVehicle("upload:1"), undefined);
  assert.deepEqual(gallerySelection("Auswahl", []).visible, []);
});
