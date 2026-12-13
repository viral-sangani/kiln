// The pure helpers behind Porcelain's buttons: Action swap's letter morph, the press depth, the hold hint and the
// promise test (src/core/buttons.tsx).
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { assignRef, glyphRuns, holdSeconds, isThenable, pressScaleFor } from "../src/core/buttons.js";

describe("glyphRuns", () => {
  it("keeps the letters two labels share at the start and the end", () => {
    // "Save" to "Saved": the four letters stay, only the d arrives.
    expect(glyphRuns("Save", "Saved")).toEqual({ start: 4, end: 0 });
    // "Copy link" to "Copied link": "Cop" leads and " link" trails.
    expect(glyphRuns("Copy link", "Copied link")).toEqual({ start: 3, end: 5 });
  });

  it("drops a shared run of one letter, so unrelated words swap whole instead of keeping a stray letter", () => {
    expect(glyphRuns("Send", "Sent")).toEqual({ start: 3, end: 0 });
    expect(glyphRuns("Follow", "Following")).toEqual({ start: 6, end: 0 });
    expect(glyphRuns("Share", "Saved")).toEqual({ start: 0, end: 0 });
    expect(glyphRuns("Ready", "Done")).toEqual({ start: 0, end: 0 });
  });

  it("never counts a letter in both runs", () => {
    const { start, end } = glyphRuns("aaaa", "aaa");
    expect(start + end).toBeLessThanOrEqual(3);
  });

  it("counts letters, not UTF-16 units", () => {
    expect(glyphRuns("👍 Liked", "👍 Like")).toEqual({ start: 6, end: 0 });
  });
});

describe("pressScaleFor", () => {
  it("sinks a wide button less, so its edges travel about as far as a small one's", () => {
    expect(pressScaleFor(120)).toBe(0.97);
    expect(pressScaleFor(320)).toBe(0.985);
    expect(pressScaleFor(320)).toBeGreaterThan(pressScaleFor(120));
  });
});

describe("holdSeconds", () => {
  it("speaks the hold length in seconds, to one decimal", () => {
    expect(holdSeconds(1200)).toBe("1.2 seconds");
    expect(holdSeconds(1000)).toBe("1 second");
    expect(holdSeconds(2000)).toBe("2 seconds");
    expect(holdSeconds(1640)).toBe("1.6 seconds");
  });
});

describe("isThenable", () => {
  it("is true for promises and promise-likes only", () => {
    expect(isThenable(Promise.resolve())).toBe(true);
    expect(isThenable({ then: () => undefined })).toBe(true);
    expect(isThenable(undefined)).toBe(false);
    expect(isThenable(false)).toBe(false);
    expect(isThenable({ then: 1 })).toBe(false);
  });
});

describe("assignRef", () => {
  it("hands the node to a callback ref or an object ref, and ignores no ref", () => {
    const node = { id: "button" };
    const callback = vi.fn();
    assignRef(callback, node);
    expect(callback).toHaveBeenCalledWith(node);
    const object = createRef<typeof node>();
    assignRef(object, node);
    expect(object.current).toBe(node);
    expect(() => assignRef(undefined, node)).not.toThrow();
  });
});
