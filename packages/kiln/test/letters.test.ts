// How a text comes apart for the letter effects and the rolling figures (src/core/letters.ts).
import { describe, expect, it } from "vitest";
import { splitLetters, splitNumber } from "../src/core/letters.js";

describe("splitLetters", () => {
  it("splits plain text into its characters", () => {
    expect(splitLetters("Go on")).toEqual(["G", "o", " ", "o", "n"]);
    expect(splitLetters("")).toEqual([]);
  });

  it("keeps an accent, an emoji and a flag whole", () => {
    expect(splitLetters("re\u0301do")).toEqual(["r", "e\u0301", "d", "o"]);
    expect(splitLetters("👩🏽‍🚀 🇵🇹")).toEqual(["👩🏽‍🚀", " ", "🇵🇹"]);
  });

  it("keeps whole words where letters join, and still splits the words around them", () => {
    expect(splitLetters("تم الحفظ")).toEqual(["تم", " ", "الحفظ"]);
    expect(splitLetters("सहेजा गया")).toEqual(["सहेजा", " ", "गया"]);
    expect(splitLetters("v2 تم")).toEqual(["v", "2", " ", "تم"]);
    // Hebrew letters stand apart, as Latin ones do.
    expect(splitLetters("שמור")).toHaveLength(4);
  });
});

describe("splitNumber", () => {
  it("parts a sign, a currency and a unit from the digits", () => {
    expect(splitNumber("-€1,250.00 / mo")).toEqual({ before: "-€", number: "1,250.00", after: " / mo" });
    expect(splitNumber("42")).toEqual({ before: "", number: "42", after: "" });
    expect(splitNumber("80 – 260 km")).toEqual({ before: "", number: "80 – 260", after: " km" });
    expect(splitNumber("١٬٢٣٤ ج.م.")).toEqual({ before: "", number: "١٬٢٣٤", after: " ج.م." });
  });

  it("calls a text without digits all before", () => {
    expect(splitNumber("Free")).toEqual({ before: "Free", number: "", after: "" });
    expect(splitNumber("")).toEqual({ before: "", number: "", after: "" });
  });
});
