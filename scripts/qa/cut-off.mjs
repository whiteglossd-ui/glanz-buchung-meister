// Findet Texte und Bedienelemente, die rechts aus dem Bild laufen.
// `main` schneidet Überstand ab (overflow-x: clip). document.scrollWidth bleibt dann unauffällig, obwohl zum Beispiel
// Preis und Senden-Knopf nicht zu sehen sind. Deshalb zählt hier die gemessene Kante jedes Inhalts.
export function cutOffContent(page, root = "body") {
  return page.evaluate((selector) => {
    const width = document.documentElement.clientWidth;
    const frame = "html, body, #root, main, .wgt";
    // Eigene Laufleisten und Bildrahmen (Bewertungen, Slogan-Band, Tabellen) dürfen breiter sein als das Bild.
    const contained = (element) => {
      for (let node = element.parentElement; node && !node.matches(frame); node = node.parentElement) {
        const overflow = getComputedStyle(node).overflowX;
        if (/auto|scroll/.test(overflow)) return true;
        if (/hidden|clip/.test(overflow) && node.getBoundingClientRect().right <= width + 1) return true;
      }
      return false;
    };
    const hidden = (element) =>
      !!element.closest('[aria-hidden="true"], [hidden], dialog:not([open]), script, style, noscript, template') ||
      !element.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const outside = (box) => box.width > 1 && box.height > 1 && box.right > width + 1;
    const found = new Set();
    const report = (element, box, text) => {
      if (hidden(element) || contained(element)) return;
      found.add(`${element.tagName.toLowerCase()} „${text.trim().slice(0, 50)}“ endet bei ${Math.round(box.right)} von ${width} px`);
    };
    const starts = document.querySelectorAll(selector);
    if (!starts.length) return [`Bereich ${selector} fehlt`];
    for (const start of starts) {
      const walker = document.createTreeWalker(start, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.data.trim() || !node.parentElement) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = [...range.getClientRects()].find(outside);
        if (box) report(node.parentElement, box, node.data);
      }
      for (const control of start.querySelectorAll("button, input, select, textarea, a[href]")) {
        const box = control.getBoundingClientRect();
        if (outside(box)) report(control, box, control.getAttribute("aria-label") ?? control.textContent ?? control.getAttribute("name") ?? "");
      }
    }
    return [...found].slice(0, 6);
  }, root);
}
