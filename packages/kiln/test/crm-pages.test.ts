// @vitest-environment jsdom
// The pure helpers behind the record and profile blocks (company record, contact record, designer profile).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { crmAbsoluteUrl, crmCopy, crmCountKinds, crmFilterGroups, crmFindPanel, crmMovePanel, crmPlural, crmTruncate, useCrmNotice } from "../src/core/crm-pages.js";

const groups = [
  { id: "upcoming", label: "Upcoming", items: [{ id: "a", kind: "meeting" }] },
  { id: "week", label: "This week", items: [{ id: "b", kind: "email" }, { id: "c", kind: "note" }, { id: "d", kind: "email" }] },
  { id: "older", label: "Older", items: [{ id: "e", kind: "file" }] },
];

describe("crmPlural", () => {
  it("picks the word by count and formats the number", () => {
    expect(crmPlural(1, "item")).toBe("1 item");
    expect(crmPlural(0, "item")).toBe("0 items");
    expect(crmPlural(2, "person", "people")).toBe("2 people");
    expect(crmPlural(1200, "email")).toBe("1,200 emails");
  });
});

describe("crmFilterGroups", () => {
  it("keeps matching items in order and drops emptied groups", () => {
    const out = crmFilterGroups(groups, ["email", "file"]);
    expect(out.map((g) => g.id)).toEqual(["week", "older"]);
    expect(out[0]!.items.map((i) => i.id)).toEqual(["b", "d"]);
    // Other fields on the group survive.
    expect(out[0]!.label).toBe("This week");
  });

  it("leaves the input alone and returns nothing for no kinds", () => {
    expect(crmFilterGroups(groups, [])).toEqual([]);
    expect(groups[1]!.items).toHaveLength(3);
  });
});

describe("crmCountKinds", () => {
  it("counts matching items across groups", () => {
    expect(crmCountKinds(groups, ["email"])).toBe(2);
    expect(crmCountKinds(groups, ["meeting", "note", "file"])).toBe(3);
    expect(crmCountKinds(groups, [])).toBe(0);
  });
});

describe("crmMovePanel and crmFindPanel", () => {
  const layout = { start: ["contact", "about"], end: ["company"] };

  it("reorders within a column", () => {
    expect(crmMovePanel(layout, "about", "start", 0)).toEqual({ start: ["about", "contact"], end: ["company"] });
    expect(crmMovePanel(layout, "contact", "start", 1)).toEqual({ start: ["about", "contact"], end: ["company"] });
  });

  it("moves across columns and clamps the index", () => {
    expect(crmMovePanel(layout, "about", "end", 99)).toEqual({ start: ["contact"], end: ["company", "about"] });
    expect(crmMovePanel(layout, "company", "start", -4)).toEqual({ start: ["company", "contact", "about"], end: [] });
  });

  it("returns a new layout", () => {
    const next = crmMovePanel(layout, "about", "end", 0);
    expect(next).not.toBe(layout);
    expect(layout).toEqual({ start: ["contact", "about"], end: ["company"] });
  });

  it("finds a panel's column and position", () => {
    expect(crmFindPanel(layout, "about")).toEqual({ column: "start", index: 1 });
    expect(crmFindPanel(layout, "company")).toEqual({ column: "end", index: 0 });
    expect(crmFindPanel(layout as Record<string, string[]>, "missing")).toBeNull();
  });
});

describe("crmTruncate", () => {
  it("returns null when the text fits", () => {
    expect(crmTruncate("Short bio.", 40)).toBeNull();
  });

  it("cuts at a whole word and trims trailing punctuation", () => {
    expect(crmTruncate("Designs onboarding flows, and writes about them often.", 26)).toBe("Designs onboarding flows");
    expect(crmTruncate("Supercalifragilistic", 5)).toBe("Super");
  });
});

describe("crmCopy", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the Clipboard API when it is there", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await expect(crmCopy("hello")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to execCommand when the Clipboard API refuses", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    await expect(crmCopy("fallback")).resolves.toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    // The helper textarea is gone again.
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("resolves false when nothing can copy", async () => {
    vi.stubGlobal("navigator", {});
    Object.defineProperty(document, "execCommand", { value: () => false, configurable: true });
    await expect(crmCopy("nope")).resolves.toBe(false);
  });
});

describe("crmAbsoluteUrl", () => {
  it("resolves a relative link against the base or the page", () => {
    expect(crmAbsoluteUrl("/@rosa", "https://kiln.example/people/")).toBe("https://kiln.example/@rosa");
    expect(crmAbsoluteUrl("#people/rosa", "https://kiln.example/app")).toBe("https://kiln.example/app#people/rosa");
    expect(crmAbsoluteUrl("#people/rosa")).toBe(`${location.origin}${location.pathname}${location.search}#people/rosa`);
  });

  it("keeps an absolute link, and hands back what it can't parse", () => {
    expect(crmAbsoluteUrl("https://rosa.example/work", "https://kiln.example/")).toBe("https://rosa.example/work");
    expect(crmAbsoluteUrl("rosa", "not a url")).toBe("rosa");
  });
});

describe("useCrmNotice", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows a message for a while and changes the live text when it repeats", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCrmNotice(1000));
    expect(result.current.liveText).toBe("");
    act(() => result.current.say("Saved"));
    expect(result.current.shown).toBe(true);
    expect(result.current.notice).toMatchObject({ text: "Saved", ok: true });
    const first = result.current.liveText;
    act(() => result.current.say("Saved"));
    expect(result.current.liveText).not.toBe(first);
    expect(result.current.liveText.trim()).toBe("Saved");
    act(() => result.current.say("Couldn’t copy", false));
    expect(result.current.notice).toMatchObject({ text: "Couldn’t copy", ok: false });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.shown).toBe(false);
    // The live region keeps the last message after the chip hides.
    expect(result.current.liveText.trim()).toBe("Couldn’t copy");
  });
});
