// The pure helpers behind Toast, Segmented control, Toggle group, Slider and File dropzone (src/core/controls.ts).
import { describe, expect, it } from "vitest";
import { acceptsFile, clamp, decimalsOf, formatBytes, isFocusVisible, rovingIndex, rubberBand } from "../src/core/controls.js";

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

describe("formatBytes", () => {
  it("prints sizes as people read them", () => {
    expect(formatBytes(812)).toBe("812 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(48 * 1024)).toBe("48 KB");
    expect(formatBytes(3.4 * 1024 * 1024)).toBe("3.4 MB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2 MB");
    expect(formatBytes(12.4 * 1024 * 1024)).toBe("12 MB");
    expect(formatBytes(1.2 * 1024 ** 3)).toBe("1.2 GB");
  });

  it("never prints 1024 of a unit", () => {
    expect(formatBytes(1024 * 1024 - 100)).toBe("1 MB");
    expect(formatBytes(1024 ** 3 - 1000)).toBe("1 GB");
  });
});

describe("acceptsFile", () => {
  const pdf = { name: "Invoice March.PDF", type: "application/pdf" };
  const png = { name: "scan.png", type: "image/png" };
  const unknown = { name: "notes", type: "" };

  it("accepts everything without a list", () => {
    expect(acceptsFile(unknown, undefined)).toBe(true);
    expect(acceptsFile(pdf, "")).toBe(true);
  });

  it("matches extensions without case, exact types and wildcards", () => {
    expect(acceptsFile(pdf, ".pdf")).toBe(true);
    expect(acceptsFile(png, "image/png")).toBe(true);
    expect(acceptsFile(png, "image/*")).toBe(true);
    expect(acceptsFile(pdf, "image/*, .docx")).toBe(false);
    expect(acceptsFile(pdf, "image/*, .pdf")).toBe(true);
    expect(acceptsFile(unknown, "image/*")).toBe(false);
  });
});
