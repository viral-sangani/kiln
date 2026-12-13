// The pure helpers behind Porcelain's sliders and pickers: physical springs, snapping to a step, release velocity,
// the wheel picker's drum and the arc picker's curve (src/core/sliders.tsx).
import { describe, expect, it } from "vitest";
import { arcPlacement, drumGeometry, drumRowAt, physicalSpring, releaseVelocity, snapToStep, stepFrom } from "../src/core/sliders.js";

describe("physicalSpring", () => {
  it("turns a visual duration into stiffness, and bounce into lower damping", () => {
    const calm = physicalSpring(0.5);
    const root = (2 * Math.PI) / 0.6;
    expect(calm.stiffness).toBeCloseTo(root * root);
    expect(calm.damping).toBeCloseTo(2 * root);
    expect(physicalSpring(0.5, 0.4).damping).toBeCloseTo(calm.damping * 0.6);
  });

  it("settles a slower spring with less stiffness, and rests at the given precision", () => {
    expect(physicalSpring(1).stiffness).toBeLessThan(physicalSpring(0.3).stiffness);
    const spring = physicalSpring(0.5, 0, 0.05);
    expect(spring.restDelta).toBe(0.05);
    expect(spring.restSpeed).toBeCloseTo(0.5);
    expect(spring.type).toBe("spring");
  });
});

describe("snapToStep", () => {
  it("rounds to the nearest step from min and stays in range", () => {
    expect(snapToStep(43, 0, 100, 5)).toBe(45);
    expect(snapToStep(42, 0, 100, 5)).toBe(40);
    expect(snapToStep(-8, 0, 100, 5)).toBe(0);
    expect(snapToStep(140, 0, 100, 5)).toBe(100);
    expect(snapToStep(31, 1, 100, 10)).toBe(31);
  });

  it("makes max a stop when the step does not divide the range", () => {
    expect(snapToStep(9.4, 0, 10, 4)).toBe(10);
    expect(snapToStep(8.9, 0, 10, 4)).toBe(8);
    expect(snapToStep(9, 0, 10, 4)).toBe(10);
  });

  it("keeps decimals clean and handles a range or step that is no use", () => {
    expect(snapToStep(0.30000000000000004, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(72.74, 30, 180, 0.5)).toBe(72.5);
    expect(snapToStep(5, 10, 10, 1)).toBe(10);
    expect(snapToStep(3.3, 0, 10, 0)).toBe(3.3);
    expect(snapToStep(12, 0, 10, 0)).toBe(10);
  });
});

describe("stepFrom", () => {
  it("moves by a step, or several, along the grid", () => {
    expect(stepFrom(40, 5, 0, 100, 5)).toBe(45);
    expect(stepFrom(40, -50, 0, 100, 5)).toBe(0);
    expect(stepFrom(72.5, 0.5, 30, 180, 0.5)).toBe(73);
  });

  it("treats an end stop off the grid as the stop after the last one", () => {
    expect(stepFrom(9, 3, 0, 10, 3)).toBe(10);
    expect(stepFrom(10, -3, 0, 10, 3)).toBe(9);
    expect(stepFrom(10, -6, 0, 10, 3)).toBe(6);
    expect(stepFrom(10, 3, 0, 10, 3)).toBe(10);
  });
});

describe("releaseVelocity", () => {
  it("is the distance over time between the first and last samples, per second", () => {
    const samples = [
      { t: 0, p: 0 },
      { t: 20, p: 4 },
      { t: 50, p: 10 },
    ];
    expect(releaseVelocity(samples, 60)).toBeCloseTo(200);
  });

  it("is zero for a held pointer, a burst too short to measure, or no samples", () => {
    const samples = [
      { t: 0, p: 0 },
      { t: 50, p: 10 },
    ];
    expect(releaseVelocity(samples, 110)).toBe(0);
    expect(
      releaseVelocity(
        [
          { t: 0, p: 0 },
          { t: 5, p: 10 },
        ],
        5,
      ),
    ).toBe(0);
    expect(releaseVelocity([], 0)).toBe(0);
  });
});

describe("drumGeometry and drumRowAt", () => {
  it("fits the rows that show on a quarter turn, with one more row hidden on each side", () => {
    const { itemAngle, radius, height, hideBeyond } = drumGeometry(5, 36);
    expect(hideBeyond).toBe(3);
    expect(itemAngle).toBe(30);
    expect(radius).toBeCloseTo(36 / Math.tan(Math.PI / 6));
    expect(height).toBe(Math.round(2 * radius * Math.sin(Math.PI / 3) + 36));
  });

  it("shows at least one row on each side of the centre", () => {
    expect(drumGeometry(1, 36).hideBeyond).toBe(2);
    expect(drumGeometry(7, 40).itemAngle).toBeCloseTo(22.5);
  });

  it("finds the row under a tap from its offset from the centre", () => {
    const { itemAngle, radius } = drumGeometry(5, 36);
    expect(drumRowAt(0, radius, itemAngle)).toBe(0);
    expect(drumRowAt(radius * Math.sin(Math.PI / 6), radius, itemAngle)).toBe(1);
    expect(drumRowAt(-radius * Math.sin(Math.PI / 3), radius, itemAngle)).toBe(-2);
    expect(drumRowAt(radius * 4, radius, itemAngle)).toBe(3);
  });
});

describe("arcPlacement", () => {
  it("puts the centred option at the origin, upright", () => {
    for (const side of ["top", "bottom", "left", "right"] as const) {
      const { x, y, rotate } = arcPlacement(0, 48, 240, side);
      expect([Math.abs(x), Math.abs(y), Math.abs(rotate)]).toEqual([0, 0, 0]);
    }
  });

  it("bends options away from the side the arc opens on, and tilts them along it", () => {
    const right = arcPlacement(1, 48, 240, "right");
    expect(right.y).toBeCloseTo(240 * Math.sin(0.2));
    expect(right.x).toBeCloseTo(-240 * (1 - Math.cos(0.2)));
    expect(right.rotate).toBeCloseTo((0.2 * 180) / Math.PI);
    const left = arcPlacement(1, 48, 240, "left");
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.rotate).toBeCloseTo(-right.rotate);
    const top = arcPlacement(-1, 48, 240, "top");
    expect(top.x).toBeCloseTo(-240 * Math.sin(0.2));
    expect(top.y).toBeGreaterThan(0);
    expect(arcPlacement(-1, 48, 240, "bottom").y).toBeLessThan(0);
  });

  it("stops bending far from the centre, so distant options don't wrap around", () => {
    expect(arcPlacement(40, 48, 240, "right")).toEqual(arcPlacement(80, 48, 240, "right"));
  });
});
