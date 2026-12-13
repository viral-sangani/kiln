/*!
 * Kiln · core · helpers for the content blocks ported from Arc (FAQ section, Comparison table, Plan comparison, Blog
 * grid, Changelog feed) and the issue stack and figure visuals folded into Newsletter signup and Stats band.
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/faq-section/faq-section.tsx,
 * comparison-table/comparison-table.tsx, blog-grid/blog-grid.tsx, changelog-feed/changelog-feed.tsx and
 * stats-band/stats-band-world.ts @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: pure functions shared by the blocks and tested on their own; search highlights come back as parts
 * instead of elements; "only differences" works on any set of columns; paging clamps the page; the world grid is
 * decoded once.
 */

// Pure functions, no React. Tested in packages/kiln/test/content-blocks.test.ts.

/* ---------------------------------------------------------------------------------------------- */
/* Search: FAQ section                                                                            */
/* ---------------------------------------------------------------------------------------------- */

/** Text folded for matching: lower case, accents dropped, so "Résumé" matches "resume". */
export function contentFold(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Whether `text` contains `query`, ignoring case and accents. An empty query matches everything. */
export function contentMatches(text: string, query: string): boolean {
  const needle = contentFold(query.trim());
  return !needle || contentFold(text).includes(needle);
}

/** One piece of a highlighted string. */
export interface ContentHighlightPart {
  text: string;
  /** True for a piece that matches the query. */
  match: boolean;
}

/**
 * Splits `text` around every match of `query` (case and accents ignored), keeping the original spelling, so the
 * caller can wrap the matches in <mark>: ("Install Kiln", "kiln") → [{ "Install ", false }, { "Kiln", true }].
 */
export function contentHighlight(text: string, query: string): ContentHighlightPart[] {
  const needle = contentFold(query.trim());
  if (!needle) return text ? [{ text, match: false }] : [];
  // Folding can change a string's length (a precomposed letter becomes two code units, then one again once the
  // accent is dropped), so map each folded position back to its place in the original.
  const map: number[] = [];
  let folded = "";
  for (let i = 0; i < text.length; i++) {
    const piece = contentFold(text[i]!);
    for (let j = 0; j < piece.length; j++) map.push(i);
    folded += piece;
  }
  map.push(text.length);
  const parts: ContentHighlightPart[] = [];
  let from = 0;
  let at = folded.indexOf(needle);
  while (at >= 0) {
    const start = map[at]!;
    const end = map[at + needle.length] ?? text.length;
    if (start > from) parts.push({ text: text.slice(from, start), match: false });
    parts.push({ text: text.slice(start, end), match: true });
    from = end;
    at = folded.indexOf(needle, at + needle.length);
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
}

/**
 * A short window of `text` around the first match of `query`, with ellipses where it was cut, for a closed answer
 * that matches only in its body. Null when nothing matches.
 */
export function contentSnippet(text: string, query: string, before = 36, after = 60): string | null {
  const needle = contentFold(query.trim());
  if (!needle) return null;
  const at = contentFold(text).indexOf(needle);
  if (at < 0) return null;
  const start = at <= before ? 0 : text.lastIndexOf(" ", at - before) + 1;
  let end = Math.min(text.length, at + needle.length + after);
  if (end < text.length) {
    const space = text.indexOf(" ", end);
    end = space < 0 ? text.length : space;
  }
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

/* ---------------------------------------------------------------------------------------------- */
/* Comparisons: Comparison table, Plan comparison                                                 */
/* ---------------------------------------------------------------------------------------------- */

/** What a comparison cell holds: true (included), false (not), "partial", or text such as "Up to 50". */
export type ContentCellValue = boolean | "partial" | string;

/** A cell with an optional note under it, e.g. { value: "partial", note: "Desktop app only" }. */
export type ContentCell = ContentCellValue | { value: ContentCellValue; note?: string };

/** A cell's value without its note; a missing cell counts as not included. */
export function contentCellValue(cell: ContentCell | undefined): ContentCellValue {
  if (cell === undefined) return false;
  return typeof cell === "object" ? cell.value : cell;
}

/** A cell's note, if it has one. */
export function contentCellNote(cell: ContentCell | undefined): string | undefined {
  return typeof cell === "object" ? cell.note : undefined;
}

/** True when the columns don't all hold the same value for a row, so "only differences" keeps it. */
export function contentRowDiffers(values: Record<string, ContentCell | undefined>, columns: readonly string[]): boolean {
  return new Set(columns.map((id) => String(contentCellValue(values[id])))).size > 1;
}

/* ---------------------------------------------------------------------------------------------- */
/* Paging: Blog grid                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** What one page of a blog index shows. */
export interface ContentPage<T> {
  /** Every post in the category, newest first. */
  filtered: T[];
  /** The large card on page one, or null. */
  featured: T | null;
  /** The posts on this page, below the featured one. */
  posts: T[];
  /** The page actually shown, clamped to 1…pageCount. */
  page: number;
  pageCount: number;
  /** How many posts the pager pages through (the featured one is not among them). */
  total: number;
}

/**
 * Sorts posts newest first, keeps one category (null keeps every post), takes the featured post out for page one
 * (the one marked `featured`, else the newest, and only when at least two posts remain), and slices the rest into pages.
 */
export function contentPage<T extends { date: string; category: string; featured?: boolean }>(
  items: readonly T[],
  { category, page, pageSize, showFeatured }: { category: string | null; page: number; pageSize: number; showFeatured: boolean },
): ContentPage<T> {
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
  const filtered = category === null ? sorted : sorted.filter((item) => item.category === category);
  const featured = showFeatured && filtered.length > 1 ? (filtered.find((item) => item.featured) ?? filtered[0]!) : null;
  const rest = featured ? filtered.filter((item) => item !== featured) : filtered;
  const size = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(rest.length / size));
  const shown = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return { filtered, featured, posts: rest.slice((shown - 1) * size, shown * size), page: shown, pageCount, total: rest.length };
}

/* ---------------------------------------------------------------------------------------------- */
/* Grouping: Changelog feed                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/** How many items have each kind: { new: 4, improved: 3, fixed: 2 }. */
export function contentCountBy<K extends string>(items: readonly { kind: K }[], kinds: readonly K[]): Record<K, number> {
  const counts = Object.fromEntries(kinds.map((kind) => [kind, 0])) as Record<K, number>;
  for (const item of items) if (item.kind in counts) counts[item.kind]++;
  return counts;
}

/** The month key of an ISO date: "2026-11-04" → "2026-11". */
export const contentMonthKey = (iso: string): string => iso.slice(0, 7);

/**
 * Items grouped by month, newest month first, keeping the items' order inside a month: [{ key: "2026-09", items }].
 * Items without a valid date land in a group keyed "".
 */
export function contentGroupByMonth<T extends { date: string }>(items: readonly T[]): { key: string; items: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = /^\d{4}-\d{2}/.test(item.date) ? contentMonthKey(item.date) : "";
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }
  return [...groups].sort(([a], [b]) => b.localeCompare(a)).map(([key, list]) => ({ key, items: list }));
}

/* ---------------------------------------------------------------------------------------------- */
/* Email: Changelog feed, Newsletter signup                                                       */
/* ---------------------------------------------------------------------------------------------- */

/** A loose check that an address looks complete: something@something.tld. The server still has the final say. */
export function contentEmailLooksValid(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/* ---------------------------------------------------------------------------------------------- */
/* The dotted world: Stats band                                                                   */
/* ---------------------------------------------------------------------------------------------- */

/**
 * A coarse dotted world for the map visual: 80 columns by 30 rows, from 168° W to 192° E and 76° N to 56° S
 * (Antarctica left out). Each row is hex, four columns per digit, most significant bit first.
 */
const WORLD_ROWS = [
  "001f007f800020fc0000", "7fc0cc7f00781ffffff8", "7ffffe38c0dffffffff8", "7fff0e1003bfffffff60", "40ffcf0009bffffff0c0",
  "007fff801ffffffff880", "003fff0007fffffff000", "003ffc001c737fffec00", "003ff800181f7fff4800", "001ff0000f07ffff3000",
  "000f80001fff7fff0000", "000f00003ffb9fff0000", "000340003fffc7b80000", "0001c0003ffd82380000", "000020003ffe021c0000",
  "00001f001fff00100000", "00000fc001ff00010000", "00000fe001fe00028000", "00001ff800fc00080c00", "00000ff800fc00000200",
  "000007f800fc00003000", "000003f800fd0000fc00", "000003f000790001fe00", "000007e000780001fe00", "000007c000700001de00",
  "00000780000000000e00", "00000600000000000008", "00000600000000000020", "00000400000000000000", "00000400000000000000",
];

/** The grid's size and the box it covers, in degrees. */
export const CONTENT_WORLD = { columns: 80, rows: 30, west: -168, east: 192, north: 76, south: -56 } as const;

/** Land cells, row by row: CONTENT_WORLD_LAND[row * columns + column]. */
export const CONTENT_WORLD_LAND: readonly boolean[] = WORLD_ROWS.flatMap((row) =>
  [...row].flatMap((digit) => {
    const bits = parseInt(digit, 16);
    return [8, 4, 2, 1].map((bit) => (bits & bit) !== 0);
  }),
);

/** The grid cell a [longitude, latitude] point falls in, clamped to the grid. */
export function contentWorldCell(lon: number, lat: number): [number, number] {
  const { columns, rows, west, east, north, south } = CONTENT_WORLD;
  const x = Math.floor(((((lon - west) % 360) + 360) % 360) / (east - west) * columns);
  const y = Math.floor(((north - lat) / (north - south)) * rows);
  return [Math.min(columns - 1, Math.max(0, x)), Math.min(rows - 1, Math.max(0, y))];
}

/** The index of the land dot nearest a point (within two cells), so a coastal city never lights a dot in the sea. */
export function contentWorldNearestLand(lon: number, lat: number): number {
  const { columns, rows } = CONTENT_WORLD;
  const [x, y] = contentWorldCell(lon, lat);
  let best = y * columns + x;
  let distance = Infinity;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= columns || cy >= rows || !CONTENT_WORLD_LAND[cy * columns + cx]) continue;
      const d = dx * dx + dy * dy;
      if (d < distance) {
        distance = d;
        best = cy * columns + cx;
      }
    }
  }
  return best;
}
