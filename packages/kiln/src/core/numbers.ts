// Reading numbers the way people type them in their own locale, for Number input and other fields that format a
// number while it isn't being edited. Pure functions, no styles. Tested in packages/kiln/test/inputs.test.ts.

/** A locale's decimal mark and grouping mark, e.g. "," and "." for de-DE, "." and "," for en-US. */
export function numberMarks(locale: string): { decimal: string; group: string } {
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn", useGrouping: true }).formatToParts(11111.1);
  return {
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
    group: parts.find((p) => p.type === "group")?.value ?? ",",
  };
}

/**
 * Reads a number typed the way `locale` writes it: "1.234,5" in de-DE and "1,234.5" in en-US are both 1234.5. A minus
 * (also the typographic −), spaces, and any symbol or unit around it ("$", "%", "kg") are fine. Returns null for
 * empty text, a lone sign or text with no number in it.
 */
export function parseLocaleNumber(text: string, locale: string): number | null {
  const { decimal, group } = numberMarks(locale);
  const negative = /^[^\d]*[-\u2212]/.test(text);
  // Spaces of any kind group digits in many locales (fr-FR writes 1 234,5 with a narrow no-break space).
  let body = text.replace(/[\s\u00a0\u202f]/g, "");
  if (!/\s/.test(group)) body = body.split(group).join("");
  // The locale's mark is the decimal point. Where "." doesn't group digits, a typed "." means one too.
  body = body.split(decimal).join(".");
  body = body.replace(/[^\d.]/g, "");
  const point = body.indexOf(".");
  if (point >= 0) body = body.slice(0, point + 1) + body.slice(point + 1).replace(/\./g, "");
  if (!/\d/.test(body)) return null;
  const n = Number(body);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

/** Decimal places a step implies: 1 → 0, 0.25 → 2, 1e-7 → 7. */
export function decimalsOf(n: number): number {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return s.includes(".") ? s.split(".")[1].length : 0;
}
