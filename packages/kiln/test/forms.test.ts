// The pure helpers behind Porcelain's form controls (src/core/forms.tsx): the theme transitions' shapes, where the
// open eye's pupil looks, and what counts as a new error for the shake.
import { describe, expect, it } from "vitest";
import { caretRatio, shakeKey, themeTransitionFrames } from "../src/core/forms.js";

const VIEW = { w: 1000, h: 600 };

describe("themeTransitionFrames", () => {
  it("reveal grows a circle from the control until it reaches the farthest corner", () => {
    const { keyframes, duration } = themeTransitionFrames("reveal", { ...VIEW, x: 900, y: 40, forward: true });
    // The farthest corner from (900, 40) is the bottom left: hypot(900, 560) = 1059.99.
    expect(keyframes).toEqual([{ clipPath: "circle(0px at 900px 40px)" }, { clipPath: "circle(1060px at 900px 40px)" }]);
    expect(duration).toBeGreaterThan(0);
  });

  it("eclipse slides a page-covering disc in from the left into Dark and from the right back to Light", () => {
    const r = Math.ceil(Math.hypot(VIEW.w, VIEW.h));
    const into = themeTransitionFrames("eclipse", { ...VIEW, x: 0, y: 0, forward: true }).keyframes;
    const back = themeTransitionFrames("eclipse", { ...VIEW, x: 0, y: 0, forward: false }).keyframes;
    expect(into[0]).toEqual({ clipPath: `circle(${r}px at ${-r}px 300px)` });
    expect(back[0]).toEqual({ clipPath: `circle(${r}px at ${VIEW.w + r}px 300px)` });
    // Both end centred, so the disc covers the whole page.
    expect(into[1]).toEqual({ clipPath: `circle(${r}px at 500px 300px)` });
    expect(back[1]).toEqual(into[1]);
  });

  it("split opens from the middle seam and rise from the bottom edge, both ending uncut", () => {
    const split = themeTransitionFrames("split", { ...VIEW, x: 0, y: 0, forward: true }).keyframes;
    expect(split[0]).toEqual({ clipPath: "inset(0 50% 0 50%)" });
    expect(split.at(-1)).toEqual({ clipPath: "inset(0 0 0 0)" });
    const rise = themeTransitionFrames("rise", { ...VIEW, x: 0, y: 0, forward: true }).keyframes;
    expect(rise[0]).toMatchObject({ clipPath: "inset(100% 0 0 0)" });
    expect(rise.at(-1)).toEqual({ clipPath: "inset(0 0 0 0)", transform: "none" });
  });

  it("eases with cubic-bezier curves the Web Animations API accepts", () => {
    for (const effect of ["reveal", "eclipse", "split", "rise"] as const) {
      expect(themeTransitionFrames(effect, { ...VIEW, x: 10, y: 10, forward: true }).easing).toMatch(/^cubic-bezier\(([\d.-]+,){3}[\d.-]+\)$/);
    }
  });
});

describe("caretRatio", () => {
  it("is where the caret sits along the text, from 0 to 1", () => {
    expect(caretRatio(10, 0)).toBe(0);
    expect(caretRatio(10, 5)).toBe(0.5);
    expect(caretRatio(10, 10)).toBe(1);
  });

  it("looks to the end when the caret is unknown, to the start when the field is empty, and never past either", () => {
    expect(caretRatio(8, null)).toBe(1);
    expect(caretRatio(0, 0)).toBe(0);
    expect(caretRatio(4, 9)).toBe(1);
    expect(caretRatio(4, -2)).toBe(0);
  });
});

describe("shakeKey", () => {
  it("changes with a new message, and is empty without one", () => {
    expect(shakeKey("Too short")).not.toBe(shakeKey("Wrong password"));
    expect(shakeKey(undefined)).toBe("");
    expect(shakeKey(null)).toBe("");
    expect(shakeKey("")).toBe("");
    expect(shakeKey(0)).toBe("0");
  });

  it("treats any element as one error, so it shakes when one appears, not on every render", () => {
    expect(shakeKey({ type: "span" })).toBe(shakeKey({ type: "p" }));
    expect(shakeKey({ type: "span" })).not.toBe("");
  });
});
