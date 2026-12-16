/**
 * Small HTML-to-Markdown converter for the site's own server-rendered pages.
 * It reads only the first <main> element and keeps headings, paragraphs,
 * lists, links, emphasis and simple tables. Decorative and interactive parts
 * (aria-hidden, hidden, scripts, styles, SVG, forms, buttons, images) are left out.
 */

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const SKIP = new Set(["script", "style", "svg", "noscript", "template", "form", "button", "select", "textarea", "iframe", "video", "audio", "picture", "canvas", "dialog"]);
const BLOCK = new Set([
  "address", "article", "aside", "blockquote", "caption", "dd", "details", "div", "dl", "dt", "fieldset",
  "figcaption", "figure", "footer", "header", "main", "nav", "p", "section", "summary", "table",
]);

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const value = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

function attribute(attrs: string, name: string): string | undefined {
  const match = attrs.match(new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?`, "i"));
  if (!match) return undefined;
  return decodeEntities(match[1] ?? match[2] ?? match[3] ?? "");
}

function isHidden(attrs: string): boolean {
  return attribute(attrs, "aria-hidden") === "true" || attribute(attrs, "hidden") !== undefined;
}

/** Returns the inner HTML of the first <main>, or undefined. */
export function mainHtml(html: string): string | undefined {
  return html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
}

type Frame = {
  tag: string;
  list?: "ul" | "ol";
  index?: number;
  /** Width of a list item's marker ("- " or "12. "), which nested content is indented by. */
  marker?: number;
  href?: string;
  /** Where the link started: offset in the current line, number of finished lines, text before it. */
  start?: number;
  outIndex?: number;
  prefix?: string;
  skip?: boolean;
};

export function htmlToMarkdown(html: string, pageUrl: string): string {
  const out: string[] = [];
  let line = "";
  const stack: Frame[] = [];
  let skipDepth = 0;
  let rowCount = 0;
  let cellCount = 0;
  // Separate inline siblings that the HTML only separated by element borders.
  let afterClose = false;
  const listDepth = () => stack.filter((frame) => frame.list).length;
  const listIndent = () => stack.reduce((width, frame) => width + (frame.tag === "li" && !frame.skip ? frame.marker ?? 0 : 0), 0);
  const inListItem = () => stack.some((frame) => frame.tag === "li" && !frame.skip);

  // U+0001 marks one space of list indentation, so whitespace collapsing cannot remove it.
  const normalize = (text: string) => text.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim()
    .replace(/^\u0001+/, (marks) => " ".repeat(marks.length));
  const flush = () => {
    const text = normalize(line);
    if (text && !/^[-*]$|^\d+\.$/.test(text.trim())) out.push(text);
    line = "";
  };
  const block = () => {
    flush();
    if (out.length && out[out.length - 1] !== "") out.push("");
  };
  const append = (text: string) => {
    line += text;
  };
  const resolve = (href: string) => {
    try {
      return new URL(href, pageUrl).href;
    } catch {
      return href;
    }
  };

  // A link that wraps headings or paragraphs: its text was already written as
  // separate lines, so the first of them becomes the link text.
  const linkFirstBlock = (frame: Frame) => {
    for (let index = frame.outIndex ?? out.length; index < out.length; index++) {
      let head = "";
      let rest = out[index];
      if (index === frame.outIndex && frame.prefix && rest.startsWith(frame.prefix)) {
        head = frame.prefix;
        rest = rest.slice(head.length);
      }
      const match = rest.match(/^(\s*(?:#{1,6} |[-*] |\d+\. )?)(\S[\s\S]*)$/);
      if (!match) continue;
      out[index] = `${head}${match[1]}[${match[2].trim()}](${frame.href})`;
      return;
    }
    const label = line.slice(frame.start ?? 0).trim();
    if (label) line = line.slice(0, frame.start) + `[${label}](${frame.href})`;
  };

  const tokens = html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)|</g);
  for (const token of tokens) {
    const [whole, closing, rawTag, attrs = "", selfClosing, text] = token;
    if (whole.startsWith("<!--")) continue;
    if (text !== undefined || !rawTag) {
      if (!skipDepth) {
        const value = decodeEntities(text ?? whole).replace(/\s+/g, " ");
        if (afterClose && /^[\p{L}\p{N}]/u.test(value) && /[\p{L}\p{N})]$/u.test(line)) append(" ");
        append(value);
        afterClose = false;
      }
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (!closing) {
      if (skipDepth) {
        if (!VOID.has(tag) && !selfClosing) {
          stack.push({ tag, skip: true });
          skipDepth++;
        }
        continue;
      }
      if (SKIP.has(tag) || isHidden(attrs)) {
        if (!VOID.has(tag) && !selfClosing) {
          stack.push({ tag, skip: true });
          skipDepth++;
        }
        continue;
      }
      if (VOID.has(tag) || selfClosing) {
        if (tag === "br") append("\n");
        continue;
      }
      const frame: Frame = { tag };
      if (/^h[1-6]$/.test(tag) && inListItem()) append(" ");
      else if (/^h[1-6]$/.test(tag)) {
        block();
        append("#".repeat(Number(tag[1])) + " ");
      } else if (tag === "ul" || tag === "ol") {
        flush();
        frame.list = tag;
        frame.index = Number(attribute(attrs, "start") ?? 1) - 1;
      } else if (tag === "li") {
        flush();
        const list = [...stack].reverse().find((item) => item.list);
        const indent = "\u0001".repeat(listIndent());
        let marker = "- ";
        if (list?.list === "ol") {
          list.index = (list.index ?? 0) + 1;
          marker = `${list.index}. `;
        }
        append(indent + marker);
        frame.marker = marker.length;
      } else if (tag === "a") {
        const href = attribute(attrs, "href");
        if (href && !/^(?:javascript|data):/i.test(href)) {
          frame.href = resolve(href);
          if (/\)$/.test(line)) append(" ");
          frame.start = line.length;
          frame.outIndex = out.length;
          frame.prefix = normalize(line);
        }
      } else if (tag === "strong" || tag === "b") append("**");
      else if (tag === "em") append("_");
      else if (tag === "table") {
        block();
        rowCount = 0;
      } else if (tag === "tr") {
        flush();
        cellCount = 0;
        append("|");
      } else if (tag === "th" || tag === "td") {
        cellCount++;
        append(" ");
      } else if (tag === "dd") append(" ");
      else if (tag === "summary" && !inListItem()) {
        block();
        append("**");
      }
      else if (BLOCK.has(tag)) {
        if (inListItem()) append(" ");
        else block();
      }
      stack.push(frame);
      continue;
    }
    // Closing tag: unwind to the matching element.
    let index = stack.length - 1;
    while (index >= 0 && stack[index].tag !== tag) index--;
    if (index < 0) continue;
    let closedVisible = false;
    while (stack.length > index) {
      const frame = stack.pop()!;
      if (frame.skip) {
        skipDepth--;
        continue;
      }
      closedVisible = true;
      if (/^h[1-6]$/.test(frame.tag)) {
        if (inListItem()) append(" ");
        else block();
      }
      else if (frame.tag === "a" && frame.href !== undefined) {
        if (frame.outIndex === out.length) {
          const label = line.slice(frame.start).trim();
          if (label) line = line.slice(0, frame.start) + `[${label}](${frame.href})`;
        } else linkFirstBlock(frame);
      } else if (frame.tag === "strong" || frame.tag === "b") {
        line = line.endsWith("**") ? line.slice(0, -2) : line + "**";
      } else if (frame.tag === "em") line = line.endsWith("_") ? line.slice(0, -1) : line + "_";
      else if (frame.tag === "th" || frame.tag === "td") append(" |");
      else if (frame.tag === "tr") {
        flush();
        rowCount++;
        if (rowCount === 1 && cellCount) out.push("|" + " --- |".repeat(cellCount));
      } else if (frame.tag === "li") flush();
      else if (frame.list) {
        if (listDepth() === 0) block();
        else flush();
      } else if (frame.tag === "dt") append(":");
      else if (frame.tag === "summary" && !inListItem()) {
        line = line.replace(/\s+$/, "") + "**";
        block();
      }
      else if (frame.tag === "table") block();
      else if (BLOCK.has(frame.tag)) {
        if (inListItem()) append(" ");
        else block();
      }
    }
    if (closedVisible) afterClose = true;
  }
  flush();
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
