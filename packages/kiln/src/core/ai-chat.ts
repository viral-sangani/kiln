// Helpers shared by the AI chat components (Prompt input, Message, the Chat panel block). Pure functions, no styles.

/** A file size for a chip or a card: 900 → "900 B", 1536 → "1.5 KB", 2_400_000 → "2.4 MB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1000) return `${Math.round(bytes)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`;
}

/** True for an image MIME type, such as "image/png". Images get a thumbnail instead of a file glyph. */
export function isImageType(type: string | undefined): boolean {
  return typeof type === "string" && type.startsWith("image/");
}

/**
 * Whether a file matches an `accept` list, as `<input type="file" accept>` reads it: extensions (".pdf"), exact types
 * ("application/pdf") and wildcards ("image/*"), separated by commas. An empty or missing list accepts everything. The
 * picker filters on its own; pasted and dropped files go through this.
 */
export function acceptsFile(file: { name: string; type?: string }, accept: string | undefined): boolean {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type ?? "").toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/* ---------------------------------------------------------------------------------------------- */
/* Chat text: a small, partial-safe reader for the Markdown-style text models write                */
/* ---------------------------------------------------------------------------------------------- */

/** A run of visible text. `start` is its offset in the source, so a streamed reply can fade in only what is new. */
export interface ChatTextRun {
  kind: "text" | "code" | "strong" | "em";
  text: string;
  start: number;
}

/** One line of runs. A paragraph's lines are separated by line breaks. */
export type ChatTextLine = ChatTextRun[];

export type ChatTextBlock =
  | { kind: "paragraph"; lines: ChatTextLine[] }
  | { kind: "heading"; lines: ChatTextLine[] }
  | { kind: "list"; ordered: boolean; start: number; items: ChatTextLine[][] }
  | { kind: "code"; lang: string; text: string; start: number };

const FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
const FENCE_CLOSE = /^\s*(`{3,}|~{3,})\s*$/;
const ITEM = /^(\s*)([-*+]|(\d{1,9})[.)])\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
/** A last line that may turn into markup with the next characters: "-", "1.", "*", "#", "`", "``", "```py". */
const PENDING = /^\s*([-*+]|\d{1,9}[.)]?|#{1,6}|`{1,2}|`{3,}[\w+#.-]*|~{3,}[\w+#.-]*)$/;

const WORD = /[\p{L}\p{N}]/u;
const SPACE = /\s/;

/**
 * Where a single * or _ at `i` closes emphasis, or -1. As in CommonMark, it opens only before a non-space and not
 * inside a word, and closes only after a non-space and not before a word, so 2 * 3, 2*3 and snake_case stay text.
 */
function emphasisEnd(text: string, i: number): number {
  const mark = text[i];
  const next = text[i + 1];
  if (next === undefined || SPACE.test(next) || next === mark || WORD.test(text[i - 1] ?? "")) return -2;
  for (let j = i + 2; j < text.length; j++) {
    if (text[j] === mark && !SPACE.test(text[j - 1]) && text[j + 1] !== mark && !WORD.test(text[j + 1] ?? "")) return j;
  }
  return -1;
}

function runs(text: string, base: number, tail: boolean): ChatTextRun[] {
  const out: ChatTextRun[] = [];
  let from = 0;
  let i = 0;
  const flush = (end: number) => {
    if (end > from) out.push({ kind: "text", text: text.slice(from, end), start: base + from });
  };
  while (i < text.length) {
    const pair = text[i] === "*" && text[i + 1] === "*";
    const single = !pair && (text[i] === "*" || text[i] === "_");
    if (text[i] === "`" || pair || single) {
      const mark = pair ? "**" : text[i];
      const kind = pair ? "strong" : single ? "em" : "code";
      const close = single ? emphasisEnd(text, i) : text.indexOf(mark, i + mark.length);
      const open = i + mark.length;
      if (close === -2) {
        // Not an opener here: a * or _ between words or before a space.
        i += 1;
        continue;
      }
      if (close !== -1 || tail) {
        // Closed, or still being written: the markers hide and the rest takes the style until they close.
        const end = close === -1 ? text.length : close;
        flush(i);
        if (end > open) out.push({ kind, text: text.slice(open, end), start: base + open });
        i = from = close === -1 ? text.length : close + mark.length;
        continue;
      }
    }
    i += 1;
  }
  let end = text.length;
  // A lone * at the end of the line being written may be the first half of **.
  if (tail && end > from && text[end - 1] === "*") end -= 1;
  flush(end);
  return out;
}

/**
 * Reads model text into blocks: paragraphs (a single line break stays a break), `-`, `*`, `+` and `1.` lists,
 * `#` headings, fenced code, `inline code`, **bold** and *emphasis*. With `partial`, the text is still streaming: markup that has
 * opened but not closed takes effect at once, and a last line that may become markup ("-", "1.", "```") waits for
 * its next characters, so nothing flickers from plain text into a list or a code block.
 */
export function parseChatText(source: string, partial = false): ChatTextBlock[] {
  const lines: { text: string; start: number; last: boolean }[] = [];
  for (let at = 0; ; ) {
    const nl = source.indexOf("\n", at);
    if (nl === -1) {
      lines.push({ text: source.slice(at), start: at, last: true });
      break;
    }
    lines.push({ text: source.slice(at, nl), start: at, last: false });
    at = nl + 1;
  }

  const blocks: ChatTextBlock[] = [];
  let open: Extract<ChatTextBlock, { kind: "paragraph" | "list" }> | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tail = partial && line.last;
    if (line.text.trim() === "") {
      open = null;
      continue;
    }
    if (tail && PENDING.test(line.text)) continue;

    const fence = FENCE_OPEN.exec(line.text);
    if (fence) {
      open = null;
      const body: typeof lines = [];
      let j = i + 1;
      for (; j < lines.length; j++) {
        if (FENCE_CLOSE.test(lines[j].text) && lines[j].text.trim()[0] === fence[1][0]) break;
        body.push(lines[j]);
      }
      // The closing fence, half typed, is not code.
      const lastBody = body[body.length - 1];
      if (j === lines.length && partial && lastBody?.last && /^\s*[`~]{1,2}$/.test(lastBody.text)) body.pop();
      const first = body[0];
      const final = body[body.length - 1];
      const start = first ? first.start : line.start + line.text.length;
      const end = final ? final.start + final.text.length : start;
      blocks.push({ kind: "code", lang: fence[2] ?? "", text: source.slice(start, end), start });
      i = j;
      continue;
    }

    const heading = HEADING.exec(line.text);
    if (heading) {
      open = null;
      const at = line.text.length - heading[2].length;
      blocks.push({ kind: "heading", lines: [runs(heading[2], line.start + at, tail)] });
      continue;
    }

    const item = ITEM.exec(line.text);
    if (item) {
      if (tail && item[4] === "") continue;
      const ordered = item[3] !== undefined;
      const at = line.text.length - item[4].length;
      const content = runs(item[4], line.start + at, tail);
      if (open?.kind === "list" && open.ordered === ordered) {
        open.items.push([content]);
      } else {
        open = { kind: "list", ordered, start: ordered ? Number(item[3]) : 1, items: [[content]] };
        blocks.push(open);
      }
      continue;
    }

    const indent = line.text.length - line.text.trimStart().length;
    const text = runs(line.text.slice(indent), line.start + indent, tail);
    // Only markers so far (a "**" being written): nothing to show yet.
    if (tail && text.length === 0) continue;
    if (open?.kind === "list" && indent > 0) {
      // An indented line under an item continues it, on a new line.
      open.items[open.items.length - 1].push(text);
      continue;
    }
    if (open?.kind === "paragraph") {
      open.lines.push(text);
      continue;
    }
    open = { kind: "paragraph", lines: [text] };
    blocks.push(open);
  }
  return blocks;
}

/** The blocks as plain text without markup, e.g. for a screen reader announcement or a copy button. */
export function chatPlainText(blocks: ChatTextBlock[]): string {
  const line = (l: ChatTextLine) => l.map((r) => r.text).join("");
  return blocks
    .map((b) =>
      b.kind === "code" ? b.text : b.kind === "list" ? b.items.map((item) => item.map(line).join(" ")).join("\n") : b.lines.map(line).join("\n"),
    )
    .join("\n\n");
}
