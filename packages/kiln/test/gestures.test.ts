// @vitest-environment jsdom
// The pure helpers behind Swipe actions, Pull to refresh, Morphing tabs, Morphing search and Bloom menu
// (src/core/gestures.ts), and the shape Morphing tabs draws.
import { describe, expect, it } from "vitest";
import { displacedIndex, isEditableTarget, moveItem, reconcileOrder, releaseVelocity, resistPull, roundnessOf, sameOrder } from "../src/core/gestures.js";
import { morphingTabsPath } from "../src/themes/porcelain/components/navigation/morphing-tabs.js";

describe("releaseVelocity", () => {
  it("measures px per second over the last readings of a drag", () => {
    expect(releaseVelocity([[0, 0], [40, 20], [80, 60]])).toBe(750);
    expect(releaseVelocity([[0, 100], [50, 50]])).toBe(-1000);
  });

  it("ignores readings older than the window, so a pause before release is not a flick", () => {
    expect(releaseVelocity([[0, 0], [10, 200], [300, 200], [320, 204]])).toBe(200);
    expect(releaseVelocity([[0, 0], [10, 200], [300, 200]])).toBe(0);
  });

  it("is zero with fewer than two readings", () => {
    expect(releaseVelocity([])).toBe(0);
    expect(releaseVelocity([[16, 40]])).toBe(0);
  });
});

describe("resistPull", () => {
  it("follows at first and approaches the limit without reaching it", () => {
    expect(resistPull(0, 128)).toBe(0);
    expect(resistPull(10, 128)).toBeGreaterThan(9);
    expect(resistPull(10_000, 128)).toBeLessThanOrEqual(128);
    expect(resistPull(400, 128)).toBeGreaterThan(resistPull(200, 128));
  });

  it("pulls nothing for an upward drag or a zero limit", () => {
    expect(resistPull(-40, 128)).toBe(0);
    expect(resistPull(80, 0)).toBe(0);
  });
});

describe("moveItem and displacedIndex", () => {
  it("moves an item and returns a copy", () => {
    const list = ["a", "b", "c", "d"];
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(list, 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(moveItem(list, 1, 9)).toEqual(list);
    expect(moveItem(list, 1, 9)).not.toBe(list);
  });

  it("shifts the items a dragged one passes toward where it came from", () => {
    // Dragging index 0 to 2: b and c shift left, d stays.
    expect([0, 1, 2, 3].map((i) => displacedIndex(i, 0, 2))).toEqual([2, 0, 1, 3]);
    // Dragging index 3 to 1: b and c shift right.
    expect([0, 1, 2, 3].map((i) => displacedIndex(i, 3, 1))).toEqual([0, 2, 3, 1]);
    expect(displacedIndex(2, -1, 0)).toBe(2);
  });

  it("agrees with moveItem", () => {
    const list = ["a", "b", "c", "d", "e"];
    for (const [from, to] of [[0, 4], [4, 0], [1, 3], [3, 1]] as const) {
      const placed: string[] = [];
      list.forEach((id, i) => (placed[displacedIndex(i, from, to)] = id));
      expect(placed).toEqual(moveItem(list, from, to));
    }
  });
});

describe("sameOrder and reconcileOrder", () => {
  it("compares orders", () => {
    expect(sameOrder(["a", "b"], ["a", "b"])).toBe(true);
    expect(sameOrder(["a", "b"], ["b", "a"])).toBe(false);
    expect(sameOrder(["a"], ["a", "b"])).toBe(false);
  });

  it("keeps a chosen order as items come and go", () => {
    expect(reconcileOrder(["c", "a", "b"], ["a", "b", "c", "d"])).toEqual(["c", "a", "b", "d"]);
    expect(reconcileOrder(["c", "a", "b"], ["a", "b"])).toEqual(["a", "b"]);
  });

  it("returns the same array when nothing changed, so state does not churn", () => {
    const order = ["b", "a"];
    expect(reconcileOrder(order, ["a", "b"])).toBe(order);
  });
});

describe("isEditableTarget", () => {
  it("is true where people type", () => {
    for (const tag of ["input", "textarea", "select"]) expect(isEditableTarget(document.createElement(tag))).toBe(true);
    const editable = document.createElement("div");
    Object.defineProperty(editable, "isContentEditable", { value: true });
    expect(isEditableTarget(editable)).toBe(true);
  });

  it("is false elsewhere", () => {
    expect(isEditableTarget(document.createElement("button"))).toBe(false);
    expect(isEditableTarget(document.body)).toBe(false);
    expect(isEditableTarget(window)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});

describe("roundnessOf", () => {
  it("reads the dial, keeping 0 for square corners", () => {
    const el = document.createElement("div");
    document.body.append(el);
    expect(roundnessOf(el)).toBe(1);
    el.style.setProperty("--kiln-roundness", "0");
    expect(roundnessOf(el)).toBe(0);
    el.style.setProperty("--kiln-roundness", "1.4");
    expect(roundnessOf(el)).toBe(1.4);
    el.remove();
  });
});

describe("morphingTabsPath", () => {
  const geometry = { width: 480, tab: 140, tabRadius: 14, panelRadius: 18 };

  it("draws one closed shape from the tab down into the panel", () => {
    const path = morphingTabsPath(100, geometry);
    expect(path.startsWith("M")).toBe(true);
    expect(path.trim().endsWith("Z")).toBe(true);
    expect(path).not.toMatch(/NaN|Infinity/);
  });

  it("moves with the tab", () => {
    expect(morphingTabsPath(12, geometry)).not.toBe(morphingTabsPath(200, geometry));
  });

  it("stays valid at the edges and with square corners", () => {
    for (const left of [0, geometry.width - geometry.tab]) expect(morphingTabsPath(left, geometry)).not.toMatch(/NaN|Infinity/);
    expect(morphingTabsPath(100, { ...geometry, tabRadius: 0, panelRadius: 0 })).not.toMatch(/NaN|Infinity/);
  });
});
