// The pure helpers behind the text effects: the word split, the stagger cap, the letter pairing of a morph, the scramble
// frames and the reels (src/core/text-effects.tsx).
import { describe, expect, it } from "vitest";
import {
  TEXT_EFFECTS_SCRAMBLE_GLYPHS,
  textEffectsLcs,
  textEffectsMorphNext,
  textEffectsMorphStart,
  textEffectsReelKeys,
  textEffectsReelStrip,
  textEffectsScramble,
  textEffectsSeeded,
  textEffectsStep,
  textEffectsWords,
} from "../src/core/text-effects.js";

describe("textEffectsWords", () => {
  it("keeps each word with the whitespace after it", () => {
    expect(textEffectsWords("Ship it  now")).toEqual([
      { text: "Ship", trailing: " " },
      { text: "it", trailing: "  " },
      { text: "now", trailing: "" },
    ]);
  });

  it("keeps leading whitespace as its own group and returns nothing for an empty line", () => {
    expect(textEffectsWords("  hi")).toEqual([
      { text: "", trailing: "  " },
      { text: "hi", trailing: "" },
    ]);
    expect(textEffectsWords("")).toEqual([]);
  });
});

describe("textEffectsStep", () => {
  it("keeps the step for short text and shortens it so long text starts within the total", () => {
    expect(textEffectsStep(1, 0.05, 0.6)).toBe(0.05);
    expect(textEffectsStep(5, 0.05, 0.6)).toBe(0.05);
    expect(textEffectsStep(31, 0.05, 0.6)).toBeCloseTo(0.02);
  });
});

describe("textEffectsLcs", () => {
  it("pairs the longest run of letters two texts share, in order", () => {
    const a = Array.from("Publish");
    const b = Array.from("Published");
    expect(textEffectsLcs(a, b)).toEqual(a.map((_, i) => [i, i]));
    expect(textEffectsLcs(Array.from("abc"), Array.from("xyz"))).toEqual([]);
    expect(textEffectsLcs(Array.from("follow"), Array.from("following")).length).toBe(6);
  });
});

describe("textEffectsMorph", () => {
  it("keeps the ids of shared letters and numbers the new ones in reading order", () => {
    const start = textEffectsMorphStart("Draft");
    expect(start.glyphs.map((g) => g.id)).toEqual([0, 1, 2, 3, 4]);
    const next = textEffectsMorphNext(start, "Drafted");
    expect(next.glyphs.slice(0, 5).map((g) => g.id)).toEqual([0, 1, 2, 3, 4]);
    expect(next.glyphs.slice(5).map((g) => g.char)).toEqual(["e", "d"]);
    expect([...next.entering.values()]).toEqual([0, 1]);
    // A letter that moves past a change keeps its id: "Live" in "Going live" keeps l, i, v, e.
    const live = textEffectsMorphNext(textEffectsMorphStart("live"), "Going live");
    expect(live.glyphs.slice(-4).map((g) => g.id)).toEqual([0, 1, 2, 3]);
  });
});

describe("textEffectsScramble", () => {
  it("resolves left to right and never scrambles whitespace", () => {
    const random = textEffectsSeeded(7);
    const frame = textEffectsScramble("Access granted", 0.5, TEXT_EFFECTS_SCRAMBLE_GLYPHS, random);
    expect(frame).toHaveLength("Access granted".length);
    expect(frame.slice(0, 7)).toBe("Access ");
    expect(frame[6]).toBe(" ");
    for (const char of frame.slice(7)) expect(TEXT_EFFECTS_SCRAMBLE_GLYPHS).toContain(char);
  });

  it("shows the final text at the end, or when there is nothing to scramble with", () => {
    expect(textEffectsScramble("Done", 1)).toBe("Done");
    expect(textEffectsScramble("Done", 0.2, "")).toBe("Done");
  });

  it("repeats a frame for the same seed", () => {
    expect(textEffectsScramble("KILN-7Q4M", 0.3, "01", textEffectsSeeded(3))).toBe(textEffectsScramble("KILN-7Q4M", 0.3, "01", textEffectsSeeded(3)));
  });
});

describe("textEffectsReelStrip", () => {
  it("counts a digit through the wheel the way the number moved, with extra turns", () => {
    expect(textEffectsReelStrip("8", "1", 0, true, 0)).toEqual(["8", "9", "0", "1"]);
    expect(textEffectsReelStrip("1", "8", 0, false, 0)).toEqual(["1", "0", "9", "8"]);
    expect(textEffectsReelStrip("3", "3", 2, true, 0)).toEqual(["3"]);
    expect(textEffectsReelStrip("0", "2", 1, true, 0)).toHaveLength(13);
  });

  it("shuffles letters through their own alphabet and swaps anything else straight", () => {
    const strip = textEffectsReelStrip("a", "Z", 1, true, 42);
    expect(strip[0]).toBe("a");
    expect(strip.at(-1)).toBe("Z");
    for (const cell of strip.slice(1, -1)) expect(cell).toMatch(/[A-Z]/);
    expect(textEffectsReelStrip("1", ",", 1, true, 1)).toEqual(["1", ","]);
    // A mask dot spins into its digit through random digits.
    const unmask = textEffectsReelStrip("•", "7", 0, true, 9);
    expect(unmask[0]).toBe("•");
    expect(unmask.at(-1)).toBe("7");
  });
});

describe("textEffectsReelKeys", () => {
  it("keys numbers from the end, so places keep their reels as the number grows", () => {
    expect(textEffectsReelKeys(Array.from("999"), "end")).toEqual(["e2", "e1", "e0"]);
    expect(textEffectsReelKeys(Array.from("1,000"), "end")).toEqual(["e4", "e3", "e2", "e1", "e0"]);
  });

  it("keys a leading currency sign from the start and words from the start", () => {
    expect(textEffectsReelKeys(Array.from("$19"), "end")).toEqual(["p0", "e1", "e0"]);
    expect(textEffectsReelKeys(Array.from("Save"), "start")).toEqual(["s0", "s1", "s2", "s3"]);
  });
});

describe("textEffectsSeeded", () => {
  it("gives the same numbers for the same seed, in [0, 1)", () => {
    const a = textEffectsSeeded(5);
    const b = textEffectsSeeded(5);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    for (const n of first) expect(n >= 0 && n < 1).toBe(true);
  });
});
