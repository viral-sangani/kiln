// The pure helpers behind the micro-actions: the label roll, the share fan, the resend countdown and the click burst
// (src/core/micro-actions.tsx).
import { describe, expect, it } from "vitest";
import { microActionsArc, microActionsBurst, microActionsFormatCount, microActionsFormatCountdown, microActionsRollSlots, microActionsTap } from "../src/core/micro-actions.js";

/** A small seeded generator, so a burst comes out the same every run. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("microActionsRollSlots", () => {
  it("lines words up from the start, so Save to Saved only adds a slot", () => {
    const save = microActionsRollSlots("Save", "start").map((s) => s.key);
    const saved = microActionsRollSlots("Saved", "start").map((s) => s.key);
    expect(save).toEqual(["s0", "s1", "s2", "s3"]);
    expect(saved.slice(0, 4)).toEqual(save);
    expect(saved[4]).toBe("s4");
  });

  it("lines numbers up from the end, so 99 to 100 keeps the last two slots", () => {
    expect(microActionsRollSlots("99", "end")).toEqual([
      { key: "e1", char: "9" },
      { key: "e0", char: "9" },
    ]);
    expect(microActionsRollSlots("100", "end").map((s) => s.key)).toEqual(["e2", "e1", "e0"]);
  });

  it("keeps characters outside the basic plane in one slot", () => {
    expect(microActionsRollSlots("a😀b", "start").map((s) => s.char)).toEqual(["a", "😀", "b"]);
  });
});

describe("microActionsArc", () => {
  it("puts a single option straight above the button", () => {
    expect(microActionsArc(0, 1, 50)).toEqual({ x: 0, y: -50 });
  });

  it("spreads options from the left end of the arc to the right", () => {
    const first = microActionsArc(0, 3, 60);
    const middle = microActionsArc(1, 3, 60);
    const last = microActionsArc(2, 3, 60);
    expect(first.x).toBeLessThan(0);
    expect(middle).toEqual({ x: 0, y: -60 });
    expect(last.x).toBe(-first.x);
    expect(last.y).toBe(first.y);
    // Each one sits on the circle.
    expect(Math.hypot(first.x, first.y)).toBeCloseTo(60, 1);
  });

  it("can open downwards with angles below the horizon", () => {
    expect(microActionsArc(0, 1, 40, -158, -22).y).toBe(40);
  });
});

describe("microActionsFormatCountdown and microActionsFormatCount", () => {
  it("writes seconds as m:ss", () => {
    expect(microActionsFormatCountdown(90)).toBe("1:30");
    expect(microActionsFormatCountdown(5)).toBe("0:05");
    expect(microActionsFormatCountdown(0)).toBe("0:00");
  });

  it("rounds part seconds up and reads negative time as zero", () => {
    expect(microActionsFormatCountdown(4.2)).toBe("0:05");
    expect(microActionsFormatCountdown(-3)).toBe("0:00");
  });

  it("groups thousands", () => {
    expect(microActionsFormatCount(1284)).toBe("1,284");
    expect(microActionsFormatCount(42)).toBe("42");
  });

  it("groups thousands the caller's way", () => {
    expect(microActionsFormatCount(1284, "de-DE")).toBe("1.284");
  });
});

describe("microActionsBurst", () => {
  it("makes the pieces asked for, two stars to every dot, in the given colours", () => {
    const pieces = microActionsBurst(12, 34, ["a", "b", "c"], seeded(1));
    expect(pieces).toHaveLength(12);
    expect(pieces.filter((p) => p.star)).toHaveLength(8);
    expect(pieces.map((p) => p.color).slice(0, 4)).toEqual(["a", "b", "c", "a"]);
    expect(new Set(pieces.map((p) => p.id)).size).toBe(12);
  });

  it("flies each piece between 55% and 110% of the spread, with a short stagger", () => {
    for (const piece of microActionsBurst(24, 40, ["x"], seeded(7))) {
      const distance = Math.hypot(piece.x, piece.y);
      expect(distance).toBeGreaterThanOrEqual(40 * 0.55 - 1e-9);
      expect(distance).toBeLessThanOrEqual(40 * 1.1 + 1e-9);
      expect(piece.delay).toBeGreaterThanOrEqual(0);
      expect(piece.delay).toBeLessThan(0.06);
      expect(Math.abs(piece.spin)).toBeLessThanOrEqual(80);
    }
  });

  it("repeats exactly with the same seed", () => {
    expect(microActionsBurst(10, 30, ["x"], seeded(3))).toEqual(microActionsBurst(10, 30, ["x"], seeded(3)));
  });

  it("copes with no pieces and no colours", () => {
    expect(microActionsBurst(0, 30, ["x"])).toEqual([]);
    expect(microActionsBurst(-2, 30, ["x"])).toEqual([]);
    expect(microActionsBurst(2, 30, [], seeded(2)).map((p) => p.color)).toEqual(["currentColor", "currentColor"]);
  });
});

describe("microActionsTap", () => {
  it("presses round buttons a little deeper, and not at all with reduced motion or when inactive", () => {
    expect(microActionsTap(false)).toEqual({ scale: 0.95 });
    expect(microActionsTap(false, false, true)).toEqual({ scale: 0.92 });
    expect(microActionsTap(false, true)).toEqual({ scale: 1 });
    expect(microActionsTap(true)).toBeUndefined();
  });
});
