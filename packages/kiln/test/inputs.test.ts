// @vitest-environment jsdom
// The pure helpers behind the inputs track: arithmetic in a scrub field, shortcut strings, mention serialising,
// signature export, colour parsing and the rich text editor's cleaning and Markdown converters.
import { describe, expect, it } from "vitest";
import { decimalsOf, parseLocaleNumber } from "../src/core/numbers.js";
import { scrubInputEvaluate } from "../src/themes/porcelain/components/text-entry/scrub-input.js";
import {
  shortcutRecorderFormat,
  shortcutRecorderFromEvent,
  shortcutRecorderMatches,
  shortcutRecorderNormalize,
} from "../src/themes/porcelain/components/text-entry/shortcut-recorder.js";
import { mentionInputParse, mentionInputSerialize, type MentionInputValue } from "../src/themes/porcelain/components/text-entry/mention-input.js";
import {
  signaturePadIsEmpty,
  signaturePadToDataUrl,
  signaturePadToPath,
  signaturePadToSvg,
  type SignaturePadStroke,
} from "../src/themes/porcelain/components/text-entry/signature-pad.js";
import { colorPickerFormat, colorPickerParse, colorPickerToHex } from "../src/themes/porcelain/components/choice/color-picker.js";
import {
  richTextEditorFromMarkdown,
  richTextEditorNormalizeUrl,
  richTextEditorSanitize,
  richTextEditorToMarkdown,
} from "../src/themes/porcelain/components/text-entry/rich-text-editor.js";

const key = (over: Partial<KeyboardEvent>) => ({ key: "", code: "", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...over });

describe("scrubInputEvaluate", () => {
  it("does arithmetic with precedence and parentheses", () => {
    expect(scrubInputEvaluate("240 + 16", [])).toEqual({ value: 256, unit: undefined });
    expect(scrubInputEvaluate("(100 - 24) / 2", [])).toEqual({ value: 38, unit: undefined });
    expect(scrubInputEvaluate("12x2", [])).toEqual({ value: 24, unit: undefined });
    expect(scrubInputEvaluate("1,5", [])?.value).toBe(1.5);
  });
  it("reads a known unit and refuses an unknown one", () => {
    expect(scrubInputEvaluate("50%", ["px", "%"])).toEqual({ value: 50, unit: "%" });
    expect(scrubInputEvaluate("90deg", ["°"])).toEqual({ value: 90, unit: "°" });
    expect(scrubInputEvaluate("3em", ["px"])).toBeNull();
  });
  it("returns null for text that is not a sum", () => {
    expect(scrubInputEvaluate("", [])).toBeNull();
    expect(scrubInputEvaluate("abc", [])).toBeNull();
    expect(scrubInputEvaluate("2 +", [])).toBeNull();
    expect(scrubInputEvaluate("1/0", [])).toBeNull();
  });
});

describe("shortcut recorder helpers", () => {
  it("reads physical keys into one spelling per platform", () => {
    expect(shortcutRecorderFromEvent(key({ key: "˚", code: "KeyK", metaKey: true, altKey: true }), "mac")).toBe("mod+alt+k");
    expect(shortcutRecorderFromEvent(key({ key: "K", code: "KeyK", ctrlKey: true, shiftKey: true }), "other")).toBe("mod+shift+k");
    expect(shortcutRecorderFromEvent(key({ key: "Meta", code: "MetaLeft", metaKey: true }), "mac")).toBeNull();
    expect(shortcutRecorderFromEvent(key({ key: "F5", code: "F5" }), "other")).toBe("f5");
  });
  it("normalises spellings so the same combination compares equal", () => {
    expect(shortcutRecorderNormalize("shift+meta+k", "mac")).toBe("mod+shift+k");
    expect(shortcutRecorderNormalize("ctrl+k", "other")).toBe("mod+k");
    expect(shortcutRecorderMatches(key({ key: "k", code: "KeyK", ctrlKey: true }), "mod+k", "other")).toBe(true);
    expect(shortcutRecorderMatches(key({ key: "k", code: "KeyK", metaKey: true }), "mod+k", "other")).toBe(false);
  });
  it("labels keys ⌘ on a Mac and Ctrl elsewhere, with a spoken form", () => {
    expect(shortcutRecorderFormat("mod+shift+k", "mac")).toEqual({ text: "⇧⌘K", spoken: "Shift Command K" });
    expect(shortcutRecorderFormat("mod+shift+k", "other")).toEqual({ text: "Ctrl+Shift+K", spoken: "Control Shift K" });
    expect(shortcutRecorderFormat("mod+enter", "mac").text).toBe("⌘↵");
  });
});

describe("mention input helpers", () => {
  const people = [{ id: "u1", name: "Maya Ortiz" }];
  const channels = [{ id: "c1", name: "launch" }];
  const value: MentionInputValue = {
    text: "Hi @Maya Ortiz, see #launch",
    mentions: [
      { kind: "person", id: "u1", label: "Maya Ortiz", start: 3, end: 14 },
      { kind: "channel", id: "c1", label: "launch", start: 20, end: 27 },
    ],
  };
  it("serialises mentions to ids and reads them back", () => {
    const stored = mentionInputSerialize(value);
    expect(stored).toBe("Hi <@u1>, see <#c1>");
    expect(mentionInputParse(stored, { people, channels })).toEqual(value);
  });
  it("keeps unknown ids as written and accepts a custom format", () => {
    expect(mentionInputParse("cc <@nobody>", { people })).toEqual({ text: "cc <@nobody>", mentions: [] });
    expect(mentionInputSerialize(value, (m) => `[${m.label}]`)).toBe("Hi [Maya Ortiz], see [launch]");
  });
});

describe("signature pad export", () => {
  const stroke: SignaturePadStroke = {
    id: "s1",
    size: 5.6,
    points: [
      { x: 100, y: 150, p: -1, t: 0 },
      { x: 140, y: 130, p: -1, t: 16 },
      { x: 190, y: 160, p: -1, t: 32 },
      { x: 240, y: 140, p: -1, t: 48 },
    ],
  };
  it("knows when nothing is signed", () => {
    expect(signaturePadIsEmpty({ kind: "drawn", strokes: [] })).toBe(true);
    expect(signaturePadIsEmpty({ kind: "typed", name: "  " })).toBe(true);
    expect(signaturePadIsEmpty({ kind: "drawn", strokes: [stroke] })).toBe(false);
  });
  it("writes the ink as closed path data and as an SVG cropped to it", () => {
    const d = signaturePadToPath([stroke]);
    expect(d).toMatch(/^M[\d.]+ [\d.]+ Q.*Z$/);
    const svg = signaturePadToSvg({ kind: "drawn", strokes: [stroke] });
    expect(svg).toContain('fill="currentColor"');
    expect(svg).toMatch(/viewBox="7\d \d+ \d+ \d+"/);
    expect(signaturePadToSvg({ kind: "drawn", strokes: [stroke] }, { color: "#1F2328" })).toContain('fill="#1F2328"');
  });
  it("escapes a typed name and returns nothing to export when empty", () => {
    expect(signaturePadToSvg({ kind: "typed", name: "A <b>&</b>" })).toContain("A &#60;b&#62;&#38;&#60;/b&#62;");
    expect(signaturePadToSvg({ kind: "drawn", strokes: [] })).toBe("");
    // Without a 2D context (jsdom has none) there is no PNG to make.
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof getContext;
    try {
      expect(signaturePadToDataUrl({ kind: "drawn", strokes: [stroke] })).toBeNull();
    } finally {
      HTMLCanvasElement.prototype.getContext = getContext;
    }
  });
});

describe("colour helpers", () => {
  it("reads hex, rgb(), hsl() and oklch()", () => {
    expect(colorPickerToHex(colorPickerParse("#2f6bff")!)).toBe("#2F6BFF");
    expect(colorPickerToHex(colorPickerParse("#fff")!)).toBe("#FFFFFF");
    expect(colorPickerToHex(colorPickerParse("rgb(47 107 255 / 50%)")!)).toBe("#2F6BFF80");
    expect(colorPickerToHex(colorPickerParse("rgba(255, 0, 0, 0.5)")!)).toBe("#FF000080");
    expect(colorPickerToHex(colorPickerParse("hsl(120 100% 25%)")!)).toBe("#008000");
    expect(colorPickerToHex(colorPickerParse("oklch(100% 0 0)")!)).toBe("#FFFFFF");
    expect(colorPickerParse("tomato")).toBeNull();
  });
  it("keeps the hue of a grey and writes every format", () => {
    expect(colorPickerParse("#808080", 200)?.h).toBe(200);
    const hsva = colorPickerParse("#2F6BFF")!;
    expect(colorPickerFormat(hsva, "rgb")).toBe("rgb(47 107 255)");
    expect(colorPickerFormat(hsva, "hsl")).toBe("hsl(223 100% 59%)");
    expect(colorPickerFormat({ ...hsva, a: 0.5 }, "rgb")).toBe("rgb(47 107 255 / 50%)");
    expect(colorPickerFormat(hsva, "oklch")).toMatch(/^oklch\([\d.]+% [\d.]+ [\d.]+\)$/);
  });
});

describe("rich text editor converters", () => {
  it("cleans pasted HTML down to the editor's structure", () => {
    const dirty =
      '<h4 style="color:red">Title</h4><p onclick="x()">Hello <span style="font-weight:700">bold</span> <a href="javascript:alert(1)">bad</a> <a href="https://example.com" target="_blank">good</a></p><script>alert(1)</script><img src="x">';
    expect(richTextEditorSanitize(dirty)).toBe('<h3>Title</h3><p>Hello <strong>bold</strong> bad <a href="https://example.com">good</a></p>');
  });
  it("turns loose inline content into paragraphs", () => {
    expect(richTextEditorSanitize("Just <b>text</b>")).toBe("<p>Just <strong>text</strong></p>");
  });
  it("converts Markdown to HTML and back", () => {
    const markdown = "## Notes\n\nShip **the beta** and _tell_ people. See [docs](https://example.com).\n\n- One\n- Two\n\n> Quoted\n\n```\nconst a = 1;\n```";
    const html = richTextEditorFromMarkdown(markdown);
    expect(html).toBe(
      '<h2>Notes</h2><p>Ship <strong>the beta</strong> and <em>tell</em> people. See <a href="https://example.com">docs</a>.</p><ul><li>One</li><li>Two</li></ul><blockquote>Quoted</blockquote><pre>const a = 1;</pre>',
    );
    expect(richTextEditorToMarkdown(html)).toBe(markdown);
  });
  it("drops unsafe link targets from Markdown", () => {
    expect(richTextEditorFromMarkdown("[x](javascript:alert(1))")).not.toContain("href");
  });
  it("adds a scheme to bare addresses", () => {
    expect(richTextEditorNormalizeUrl("example.com/docs")).toBe("https://example.com/docs");
    expect(richTextEditorNormalizeUrl("team@example.com")).toBe("mailto:team@example.com");
    expect(richTextEditorNormalizeUrl("/pricing")).toBe("/pricing");
    expect(richTextEditorNormalizeUrl("  ")).toBe("");
  });
});

describe("parseLocaleNumber", () => {
  it("reads each locale's own marks", () => {
    expect(parseLocaleNumber("1,234.5", "en-US")).toBe(1234.5);
    expect(parseLocaleNumber("1.234,5", "de-DE")).toBe(1234.5);
    expect(parseLocaleNumber("1\u202f234,5", "fr-FR")).toBe(1234.5);
    expect(parseLocaleNumber("2,75", "de-DE")).toBe(2.75);
  });

  it("keeps a minus, typographic or not, and ignores symbols and units around the number", () => {
    expect(parseLocaleNumber("-50", "en-US")).toBe(-50);
    expect(parseLocaleNumber("\u221212,5 %", "sv-SE")).toBe(-12.5);
    expect(parseLocaleNumber("$1,250", "en-US")).toBe(1250);
    expect(parseLocaleNumber("60%", "en-US")).toBe(60);
  });

  it("returns null for empty text, a lone sign or no number", () => {
    expect(parseLocaleNumber("", "en-US")).toBeNull();
    expect(parseLocaleNumber("-", "en-US")).toBeNull();
    expect(parseLocaleNumber("abc", "en-US")).toBeNull();
  });
});

describe("decimalsOf", () => {
  it("counts a step's places, also in exponent form", () => {
    expect([decimalsOf(1), decimalsOf(0.25), decimalsOf(0.01), decimalsOf(1e-7)]).toEqual([0, 2, 2, 7]);
  });
});
