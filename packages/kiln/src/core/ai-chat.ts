// Helpers shared by the AI chat components (Prompt input, Message, the Chat panel block). Pure functions, no styles.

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
  | { kind: "code"; lang: string; text: string; start: number }
  | { kind: "table"; align: ChatTableAlign[]; head: ChatTextLine[]; rows: ChatTextLine[][]; start: number };

/** How a table column lines up, from its delimiter row: `:--` start, `:-:` centre, `--:` end. */
export type ChatTableAlign = "start" | "center" | "end";

const FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
const FENCE_CLOSE = /^\s*(`{3,}|~{3,})\s*$/;
const ITEM = /^(\s*)([-*+]|(\d{1,9})[.)])\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const TABLE_ROW = /^\s*\|/;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
/** A delimiter row still being written: pipes, dashes, colons and spaces only. */
const TABLE_RULE_PENDING = /^\s*\|[\s|:-]*$/;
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

/** The cells of a `| a | b |` row, each with its offset in the source. */
function tableCells(text: string, base: number): { text: string; start: number }[] {
  let from = text.indexOf("|") + 1;
  let to = text.trimEnd().length;
  if (text[to - 1] === "|" && to - 1 >= from) to -= 1;
  const out: { text: string; start: number }[] = [];
  while (from <= to) {
    let end = text.indexOf("|", from);
    if (end === -1 || end > to) end = to;
    const raw = text.slice(from, end);
    const lead = raw.length - raw.trimStart().length;
    out.push({ text: raw.trim(), start: base + from + lead });
    from = end + 1;
    if (end === to) break;
  }
  return out;
}

const alignOf = (cell: string): ChatTableAlign => {
  const c = cell.trim();
  return c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "end" : "start";
};

/**
 * Reads model text into blocks: paragraphs (a single line break stays a break), `-`, `*`, `+` and `1.` lists,
 * `#` headings, fenced code, `| pipe | tables |`, `inline code`, **bold** and *emphasis*. With `partial`, the text is still streaming: markup that has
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

    if (TABLE_ROW.test(line.text)) {
      const rule = lines[i + 1];
      // A header row, or a delimiter row, still arriving: wait, so it never shows as text first.
      // A rule still being typed counts once it has a cell for every heading.
      const ruleShort = partial && rule?.last && tableCells(rule.text, 0).length < tableCells(line.text, 0).length;
      if (tail || (partial && rule?.last && TABLE_RULE_PENDING.test(rule.text) && (ruleShort || !TABLE_RULE.test(rule.text)))) break;
      if (rule && TABLE_RULE.test(rule.text)) {
        open = null;
        const cells = (l: (typeof lines)[number]) => tableCells(l.text, l.start).map((c) => runs(c.text, c.start, partial && l.last));
        const head = cells(line);
        const align = tableCells(rule.text, rule.start).map((c) => alignOf(c.text));
        const rows: ChatTextLine[][] = [];
        let j = i + 2;
        for (; j < lines.length && TABLE_ROW.test(lines[j].text); j++) rows.push(cells(lines[j]));
        blocks.push({ kind: "table", align, head, rows, start: line.start });
        i = j - 1;
        continue;
      }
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
      b.kind === "code"
        ? b.text
        : b.kind === "table"
          ? [b.head, ...b.rows].map((row) => row.map(line).join(", ")).join("\n")
          : b.kind === "list" ? b.items.map((item) => item.map(line).join(" ")).join("\n") : b.lines.map(line).join("\n"),
    )
    .join("\n\n");
}
