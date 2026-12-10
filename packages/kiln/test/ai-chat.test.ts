// The AI chat helpers: file sizes and types for attachments, and the partial-safe reader for streamed model text.
import { describe, expect, it } from "vitest";
import { acceptsFile, chatPlainText, formatBytes, isImageType, parseChatText, type ChatTextBlock } from "../src/core/ai-chat.js";

/** The blocks with offsets left out, so the expectations read like the text. */
function shape(blocks: ChatTextBlock[]) {
  const line = (runs: { kind: string; text: string }[]) => runs.map((r) => (r.kind === "text" ? r.text : `<${r.kind}>${r.text}</${r.kind}>`)).join("");
  return blocks.map((b) => {
    if (b.kind === "code") return { code: b.text, lang: b.lang };
    if (b.kind === "list") return { [b.ordered ? "ol" : "ul"]: b.items.map((item) => item.map(line).join(" / ")), start: b.start };
    return { [b.kind]: b.lines.map(line).join(" / ") };
  });
}

describe("formatBytes", () => {
  it("reads like a file manager", () => {
    expect(formatBytes(900)).toBe("900 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(248_000)).toBe("242 KB");
    expect(formatBytes(2_400_000)).toBe("2.3 MB");
    expect(formatBytes(5 * 1024 ** 3)).toBe("5 GB");
  });

  it("gives nothing for a size it can't read", () => {
    expect(formatBytes(Number.NaN)).toBe("");
    expect(formatBytes(-1)).toBe("");
  });
});

describe("isImageType and acceptsFile", () => {
  it("knows images by MIME type", () => {
    expect(isImageType("image/png")).toBe(true);
    expect(isImageType("application/pdf")).toBe(false);
    expect(isImageType(undefined)).toBe(false);
  });

  it("matches extensions, exact types and wildcards like the file input does", () => {
    const pdf = { name: "Brief.PDF", type: "application/pdf" };
    const png = { name: "screen.png", type: "image/png" };
    const csv = { name: "export.csv", type: "" };
    expect(acceptsFile(pdf, undefined)).toBe(true);
    expect(acceptsFile(pdf, " ")).toBe(true);
    expect(acceptsFile(pdf, ".pdf")).toBe(true);
    expect(acceptsFile(pdf, "application/pdf")).toBe(true);
    expect(acceptsFile(png, "image/*,.pdf")).toBe(true);
    expect(acceptsFile(csv, "image/*, .csv")).toBe(true);
    expect(acceptsFile(csv, "image/*,.pdf")).toBe(false);
  });
});

describe("parseChatText", () => {
  it("reads paragraphs, line breaks, headings, lists and code", () => {
    const text = ["# Rotating a key", "", "Do this:", "first, then", "", "1. Create a key", "2. Deploy `it`", "   with care", "", "- **Note**: old keys work", "", "```ts", "const a = 1;", "```"].join("\n");
    expect(shape(parseChatText(text))).toEqual([
      { heading: "Rotating a key" },
      { paragraph: "Do this: / first, then" },
      { ol: ["Create a key", "Deploy <code>it</code> / with care"], start: 1 },
      { ul: ["<strong>Note</strong>: old keys work"], start: 1 },
      { code: "const a = 1;", lang: "ts" },
    ]);
  });

  it("keeps an ordered list's first number", () => {
    expect(shape(parseChatText("3. Third\n4. Fourth"))).toEqual([{ ol: ["Third", "Fourth"], start: 3 }]);
  });

  it("reads *emphasis* and _emphasis_, but not a * or _ inside words or between spaces", () => {
    expect(shape(parseChatText("Most name *price* as the _main_ reason."))).toEqual([{ paragraph: "Most name <em>price</em> as the <em>main</em> reason." }]);
    expect(shape(parseChatText("2 * 3 = 6, 2*3*4 = 24 and snake_case_name stay put"))).toEqual([{ paragraph: "2 * 3 = 6, 2*3*4 = 24 and snake_case_name stay put" }]);
    expect(shape(parseChatText("*Note:* **bold** then *em*"))).toEqual([{ paragraph: "<em>Note:</em> <strong>bold</strong> then <em>em</em>" }]);
    // While streaming, an opened emphasis applies at once, like bold.
    expect(shape(parseChatText("It is *very", true))).toEqual([{ paragraph: "It is <em>very</em>" }]);
  });

  it("leaves unclosed markup as text once the reply is complete", () => {
    expect(shape(parseChatText("2 ** 3 is 8, and a `tick"))).toEqual([{ paragraph: "2 ** 3 is 8, and a `tick" }]);
  });

  it("while streaming, styles markup that has opened but not closed", () => {
    expect(shape(parseChatText("Use **bold and `co", true))).toEqual([{ paragraph: "Use <strong>bold and `co</strong>" }]);
    expect(shape(parseChatText("Run `npm i", true))).toEqual([{ paragraph: "Run <code>npm i</code>" }]);
  });

  it("while streaming, holds back a last line that may still become markup", () => {
    for (const tail of ["-", "1.", "12", "#", "##", "`", "``", "```py", "* "]) {
      expect(shape(parseChatText(`Steps:\n\n${tail}`, true))).toEqual([{ paragraph: "Steps:" }]);
    }
    // The same text, finished, is shown as written.
    expect(shape(parseChatText("Steps:\n\n12"))).toEqual([{ paragraph: "Steps:" }, { paragraph: "12" }]);
  });

  it("while streaming, hides a lone * that may be the start of **", () => {
    expect(shape(parseChatText("That is *", true))).toEqual([{ paragraph: "That is " }]);
    expect(shape(parseChatText("That is **", true))).toEqual([{ paragraph: "That is " }]);
    expect(shape(parseChatText("Line\n**", true))).toEqual([{ paragraph: "Line" }]);
  });

  it("while streaming, shows an open code block and drops a half-typed closing fence", () => {
    expect(shape(parseChatText("```sh\nnpm run build", true))).toEqual([{ code: "npm run build", lang: "sh" }]);
    expect(shape(parseChatText("```sh\nnpm run build\n``", true))).toEqual([{ code: "npm run build", lang: "sh" }]);
    expect(shape(parseChatText("```\n", true))).toEqual([{ code: "", lang: "" }]);
  });

  it("gives each run its offset in the source, for fading in only what is new", () => {
    const [block] = parseChatText("Hi **there**");
    expect(block.kind === "paragraph" && block.lines[0].map((r) => [r.text, r.start])).toEqual([
      ["Hi ", 0],
      ["there", 5],
    ]);
  });
});

describe("chatPlainText", () => {
  it("drops the markup and keeps the reading order", () => {
    const blocks = parseChatText("# Plan\n\nTeam fits: **$96**.\n\n- 12 seats\n- `SSO` is extra\n\n```\nok\n```");
    expect(chatPlainText(blocks)).toBe("Plan\n\nTeam fits: $96.\n\n12 seats\nSSO is extra\n\nok");
  });
});
