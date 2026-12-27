// The pure helpers behind Toast, Segmented control, Toggle group, Slider and File dropzone (src/core/controls.ts).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { clamp, decimalsOf, fillLabel, fillNodes, isFocusVisible, rovingIndex, rubberBand } from "../src/core/controls.js";

describe("clamp and decimalsOf", () => {
  it("keeps a number between two limits", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
  });

  it("counts the decimal places a step is written with", () => {
    expect(decimalsOf(1)).toBe(0);
    expect(decimalsOf(0.5)).toBe(1);
    expect(decimalsOf(0.25)).toBe(2);
  });
});

describe("rubberBand", () => {
  it("gives way less and less, never past the limit, in the direction of the pull", () => {
    expect(rubberBand(0, 9)).toBe(0);
    const pulls = [5, 20, 80, 400, 4000].map((d) => rubberBand(d, 9));
    pulls.forEach((value, i) => {
      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThan(9);
      if (i) expect(value).toBeGreaterThan(pulls[i - 1]!);
    });
    expect(rubberBand(-80, 9)).toBeCloseTo(-rubberBand(80, 9));
  });
});

describe("rovingIndex", () => {
  const all = () => true;

  it("moves forward with Right and Down, back with Left and Up, and wraps", () => {
    expect(rovingIndex("ArrowRight", 0, 4, all)).toBe(1);
    expect(rovingIndex("ArrowDown", 3, 4, all)).toBe(0);
    expect(rovingIndex("ArrowLeft", 0, 4, all)).toBe(3);
    expect(rovingIndex("ArrowUp", 2, 4, all)).toBe(1);
  });

  it("jumps to the ends with Home and End, and ignores other keys", () => {
    expect(rovingIndex("Home", 2, 4, all)).toBe(0);
    expect(rovingIndex("End", 0, 4, all)).toBe(3);
    expect(rovingIndex("Enter", 1, 4, all)).toBe(-1);
  });

  it("skips disabled items, at the ends too", () => {
    const enabled = (i: number) => i !== 1 && i !== 3;
    expect(rovingIndex("ArrowRight", 0, 4, enabled)).toBe(2);
    expect(rovingIndex("ArrowRight", 2, 4, enabled)).toBe(0);
    expect(rovingIndex("ArrowLeft", 0, 4, enabled)).toBe(2);
    expect(rovingIndex("End", 0, 4, enabled)).toBe(2);
    expect(rovingIndex("Home", 2, 4, (i) => i > 0)).toBe(1);
  });

  it("starts beside a disabled or unknown index, and gives up when nothing is enabled", () => {
    const enabled = (i: number) => i !== 1;
    expect(rovingIndex("ArrowRight", 1, 4, enabled)).toBe(2);
    expect(rovingIndex("ArrowLeft", 1, 4, enabled)).toBe(0);
    expect(rovingIndex("ArrowRight", -1, 3, all)).toBe(0);
    expect(rovingIndex("ArrowRight", 0, 3, () => false)).toBe(-1);
  });
});

describe("isFocusVisible", () => {
  it("reads :focus-visible, and counts every focus where the selector is unknown", () => {
    expect(isFocusVisible({ matches: () => false } as unknown as Element)).toBe(false);
    expect(isFocusVisible({ matches: () => true } as unknown as Element)).toBe(true);
    const old = {
      matches: () => {
        throw new SyntaxError("unknown pseudo-class");
      },
    } as unknown as Element;
    expect(isFocusVisible(old)).toBe(true);
  });
});

describe("fillLabel and fillNodes", () => {
  const html = (template: string, values: Parameters<typeof fillNodes>[1]) => renderToStaticMarkup(fillNodes(template, values));

  it("fills the slots with values, wherever a language puts them", () => {
    expect(fillLabel("{count} of {total} done", { count: 2, total: 5 })).toBe("2 of 5 done");
    expect(fillLabel("Von {total} sind {count} fertig", { count: 2, total: 5 })).toBe("Von 5 sind 2 fertig");
  });

  it("fills them with elements too, and keeps the spaces around them", () => {
    const name = createElement("strong", null, "Imani");
    expect(html("{name} added {count} notes", { name, count: 3 })).toBe("<strong>Imani</strong> added 3 notes");
    expect(html("Added by {name}", { name })).toBe("Added by <strong>Imani</strong>");
  });

  it("leaves a slot without a value as written, and a template without slots alone", () => {
    expect(fillLabel("Moved to {column}", {})).toBe("Moved to {column}");
    expect(html("Moved to {column}", {})).toBe("Moved to {column}");
    expect(html("Nothing here", { name: "Imani" })).toBe("Nothing here");
  });
});
