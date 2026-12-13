// The media family's pure helpers: drag release speed, the rubber band past an edge, the ring a cylinder carousel
// turns on, and where masonry cards go.
import { describe, expect, it } from "vitest";
import {
  clamp,
  masonryColumns,
  masonryLayout,
  pushSample,
  releaseVelocity,
  ringIndex,
  ringOffset,
  rubberBand,
  rubberBandInverse,
  type PointerSample,
} from "../src/core/media.js";

describe("releaseVelocity", () => {
  it("reads px per second from the last 90 ms", () => {
    const samples: PointerSample[] = [
      { t: 0, x: 0, y: 0 },
      { t: 100, x: 10, y: 0 },
      { t: 150, x: 60, y: 20 },
      { t: 200, x: 110, y: 40 },
    ];
    // The sample at 100 ms is 100 ms old at 200 ms, outside the window; 150 → 200 is 50 px in 50 ms.
    expect(releaseVelocity(samples, 200)).toEqual({ x: 1000, y: 400 });
  });

  it("reads still after a pause, and with too few samples", () => {
    const samples: PointerSample[] = [
      { t: 0, x: 0, y: 0 },
      { t: 40, x: 80, y: 0 },
    ];
    expect(releaseVelocity(samples, 120)).toEqual({ x: 0, y: 0 });
    expect(releaseVelocity([{ t: 0, x: 5, y: 5 }], 10)).toEqual({ x: 0, y: 0 });
    expect(releaseVelocity([], 10)).toEqual({ x: 0, y: 0 });
  });

  it("keeps only the latest samples", () => {
    const samples: PointerSample[] = [];
    for (let i = 0; i < 20; i++) pushSample(samples, { t: i, x: i, y: 0 }, 16);
    expect(samples).toHaveLength(16);
    expect(samples[0]!.t).toBe(4);
  });
});

describe("rubberBand", () => {
  it("gives less with every pixel and never reaches the dimension", () => {
    const first = rubberBand(50, 300);
    const second = rubberBand(100, 300) - first;
    expect(first).toBeGreaterThan(0);
    expect(second).toBeLessThan(first);
    expect(rubberBand(1e9, 300)).toBeLessThan(300);
    expect(rubberBand(-50, 300)).toBeCloseTo(-first);
    expect(rubberBand(50, 0)).toBe(0);
  });

  it("inverts", () => {
    for (const overshoot of [1, 40, 250, -120]) {
      expect(rubberBandInverse(rubberBand(overshoot, 400), 400)).toBeCloseTo(overshoot, 6);
    }
  });
});

describe("the ring", () => {
  it("takes the short way round", () => {
    expect(ringOffset(0, 5, 6)).toBe(1);
    expect(ringOffset(5, 0, 6)).toBe(-1);
    // Halfway round either way is as short.
    expect(Math.abs(ringOffset(3, 0, 6))).toBe(3);
    expect(ringOffset(2, 2.25, 6)).toBeCloseTo(-0.25);
    expect(ringOffset(1, 0, 0)).toBe(0);
  });

  it("wraps a position onto a slot", () => {
    expect(ringIndex(0, 5)).toBe(0);
    expect(ringIndex(6, 5)).toBe(1);
    expect(ringIndex(-1, 5)).toBe(4);
    expect(ringIndex(2.6, 5)).toBe(3);
    expect(ringIndex(3, 0)).toBe(0);
  });

  it("clamps", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });
});

describe("masonry", () => {
  it("fits as many columns as the width allows, from one to the most", () => {
    expect(masonryColumns(0, 200, 4, 12)).toBe(1);
    expect(masonryColumns(150, 200, 4, 12)).toBe(1);
    expect(masonryColumns(412, 200, 4, 12)).toBe(2);
    expect(masonryColumns(411, 200, 4, 12)).toBe(1);
    expect(masonryColumns(5000, 200, 4, 12)).toBe(4);
  });

  it("drops each card into the shortest column, leftmost on a tie", () => {
    const { slots, height } = masonryLayout([100, 50, 80, 30, 40], 3, 100, 10);
    expect(slots).toEqual([
      { lane: 0, x: 0, y: 0 },
      { lane: 1, x: 110, y: 0 },
      { lane: 2, x: 220, y: 0 },
      // Column 1 ends at 60, the shortest.
      { lane: 1, x: 110, y: 60 },
      // Columns now end at 110, 100 and 90.
      { lane: 2, x: 220, y: 90 },
    ]);
    // The tallest column: 0 + 100 = 100, or 60 + 30 = 90, or 90 + 40 = 130.
    expect(height).toBe(130);
  });

  it("has no height without cards", () => {
    expect(masonryLayout([], 3, 100, 10)).toEqual({ slots: [], height: 0 });
  });
});
