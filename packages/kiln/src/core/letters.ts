// How a text comes apart for effects that move its pieces, and a formatted number for figures that roll. Pure
// functions, no styles. Tested in packages/kiln/test/letters.test.ts.

/** Scripts whose letters join, stack or hang from one line: drawn apart, they change shape and stop reading. */
const JOINED =
  /(?=\p{L})[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mandaic}\p{Script=Nko}\p{Script=Adlam}\p{Script=Hanifi_Rohingya}\p{Script=Mongolian}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;
const PLAIN = /^[\x20-\x7e]*$/;
let segmenter: Intl.Segmenter | undefined;

/**
 * The pieces of a text that can move on their own: what a reader counts as one letter, so an accent, an emoji or a
 * flag stays whole, and the whole word in a script whose letters join, such as Arabic or Hindi.
 *
 * Pieces drawn as boxes of their own follow the page's direction, not their text's. Put them in one element with
 * `dir="auto"`, so an English line still reads left to right on a right-to-left page.
 */
export function splitLetters(text: string): string[] {
  if (PLAIN.test(text)) return [...text];
  const graphemes = (segmenter ??= new Intl.Segmenter("en", { granularity: "grapheme" }));
  return text
    .split(/(\s+)/)
    .filter(Boolean)
    .flatMap((run) => (JOINED.test(run) ? [run] : Array.from(graphemes.segment(run), ({ segment }) => segment)));
}

/** A formatted number in three parts: "-€1,250.00 / mo" is "-€", "1,250.00" and " / mo". */
export interface NumberParts {
  /** What stands before the first digit: a sign, a currency. The whole text when it has no digit. */
  before: string;
  /** The digits and the marks between them. Always read left to right, whatever the language. */
  number: string;
  /** What stands after the last digit: a percent sign, a unit. */
  after: string;
}

export function splitNumber(text: string): NumberParts {
  const match = /^(\P{Nd}*)(\p{Nd}(?:.*\p{Nd})?)(\P{Nd}*)$/su.exec(text);
  return match ? { before: match[1]!, number: match[2]!, after: match[3]! } : { before: text, number: "", after: "" };
}
