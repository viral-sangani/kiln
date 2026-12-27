// The AI chat helpers: the partial-safe reader for streamed model text. Attachment sizes and types are in files.test.ts.
import { describe, expect, it } from "vitest";
import { chatPlainText, parseChatText, type ChatTextBlock } from "../src/core/ai-chat.js";

/** The blocks with offsets left out, so the expectations read like the text. */
function shape(blocks: ChatTextBlock[]) {
  const line = (runs: { kind: string; text: string }[]) => runs.map((r) => (r.kind === "text" ? r.text : `<${r.kind}>${r.text}</${r.kind}>`)).join("");
  return blocks.map((b) => {
    if (b.kind === "code") return { code: b.text, lang: b.lang };
    if (b.kind === "table") return { table: [b.head, ...b.rows].map((row) => row.map(line)), align: b.align };
    if (b.kind === "list") return { [b.ordered ? "ol" : "ul"]: b.items.map((item) => item.map(line).join(" / ")), start: b.start };
    return { [b.kind]: b.lines.map(line).join(" / ") };
  });
}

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

describe("parseChatText tables", () => {
  const TABLE = ["Species | Workers", "", "| Species | Colony | Workers |", "|:--|:-:|--:|", "| *Apis mellifera* | perennial | 50,000 |", "| *Bombus terrestris* | annual | 350 |", "", "Done."].join("\n");

  it("reads a pipe table with its alignment, and leaves a pipe line without a rule as text", () => {
    expect(shape(parseChatText(TABLE))).toEqual([
      { paragraph: "Species | Workers" },
      {
        table: [
          ["Species", "Colony", "Workers"],
          ["<em>Apis mellifera</em>", "perennial", "50,000"],
          ["<em>Bombus terrestris</em>", "annual", "350"],
        ],
        align: ["start", "center", "end"],
      },
      { paragraph: "Done." },
    ]);
  });

  it("while streaming, waits for the rule before showing a table, then grows it a row at a time", () => {
    expect(shape(parseChatText("Here:\n\n| Species | Workers |", true))).toEqual([{ paragraph: "Here:" }]);
    expect(shape(parseChatText("Here:\n\n| Species | Workers |\n|--", true))).toEqual([{ paragraph: "Here:" }]);
    expect(shape(parseChatText("| Species | Workers |\n|---|---|\n| Apis | 50,0", true))).toEqual([{ table: [["Species", "Workers"], ["Apis", "50,0"]], align: ["start", "start"] }]);
  });

  it("is read row by row as plain text", () => {
    expect(chatPlainText(parseChatText("| Bee | Stings |\n|---|---|\n| Honey bee | once |"))).toBe("Bee, Stings\nHoney bee, once");
  });
});

describe("chatPlainText", () => {
  it("drops the markup and keeps the reading order", () => {
    const blocks = parseChatText("# Plan\n\nTeam fits: **$96**.\n\n- 12 seats\n- `SSO` is extra\n\n```\nok\n```");
    expect(chatPlainText(blocks)).toBe("Plan\n\nTeam fits: $96.\n\n12 seats\nSSO is extra\n\nok");
  });
});
