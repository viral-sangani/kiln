// Small helpers the controls share: Toast, Segmented control, Toggle group, Slider and File dropzone. Pure functions
// only, so they are tested on their own (packages/kiln/test/controls.test.ts).

/** Keeps a number between two limits. */
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** How many decimal places a number has as written, so stepped values print without float noise (0.1 + 0.2). */
export const decimalsOf = (value: number) => (String(value).split(".")[1] ?? "").length;

/**
 * iOS-style resistance past an edge: a pull keeps moving, but less and less, and never more than `limit` pixels.
 * The sign follows the pull.
 */
export const rubberBand = (distance: number, limit: number) => Math.sign(distance) * (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) * limit;

/**
 * Roving focus for a row of items: the index an arrow key, Home or End moves to from `index`, skipping the items
 * `enabled` rules out and wrapping at the ends. Returns -1 for any other key, or when nothing is enabled.
 * Right and Down move forward, Left and Up back, as in the WAI-ARIA radio group and toolbar patterns.
 */
export function rovingIndex(key: string, index: number, count: number, enabled: (i: number) => boolean = () => true): number {
  const order = Array.from({ length: count }, (_, i) => i).filter(enabled);
  if (order.length === 0) return -1;
  if (key === "Home") return order[0]!;
  if (key === "End") return order[order.length - 1]!;
  const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : 0;
  if (step === 0) return -1;
  // From a disabled or unknown index, start beside where it would sit.
  const at = order.indexOf(index);
  if (at < 0) {
    const after = order.findIndex((i) => i > index);
    if (step > 0) return order[after < 0 ? 0 : after]!;
    return order[after < 0 ? order.length - 1 : (after - 1 + order.length) % order.length]!;
  }
  return order[(at + step + order.length) % order.length]!;
}

/** True when the element shows a keyboard focus ring. Old engines without :focus-visible count every focus. */
export function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A byte count as people read it: 812 B, 48 KB, 3.4 MB, 12 MB, 1.2 GB. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  // Anything that would round up to 1024 moves to the next unit.
  if (kb < 1023.5) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1023.5) return `${mb >= 10 ? Math.round(mb) : Number(mb.toFixed(1))} MB`;
  const gb = mb / 1024;
  return `${gb >= 10 ? Math.round(gb) : Number(gb.toFixed(1))} GB`;
}

/**
 * Whether a file matches an `accept` list as the file input reads it: extensions (".pdf"), exact MIME types
 * ("image/png") and wildcards ("image/*"). An empty or missing list accepts everything.
 */
export function acceptsFile(file: { name: string; type: string }, accept: string | undefined): boolean {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return rules.some((rule) => (rule.startsWith(".") ? name.endsWith(rule) : rule.endsWith("/*") ? type.startsWith(rule.slice(0, -1)) : type === rule));
}
