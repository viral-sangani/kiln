// The pure helpers behind Dropdown menu, Context menu, Hover card, Select and Multi-select.
import { describe, expect, it } from "vitest";
import {
  ariaKeyShortcuts,
  firstEnabled,
  flattenOptions,
  isOptionGroup,
  lastEnabled,
  originOf,
  placementOf,
  sectionOptions,
  towardAnchor,
} from "../src/core/menus.js";

describe("ariaKeyShortcuts", () => {
  it("names glyphs and words as aria-keyshortcuts does", () => {
    expect(ariaKeyShortcuts(["⌘", "D"])).toBe("Meta+D");
    expect(ariaKeyShortcuts(["⌘", "⇧", "p"])).toBe("Meta+Shift+P");
    expect(ariaKeyShortcuts(["Ctrl", "Alt", "Del"])).toBe("Control+Alt+Delete");
    expect(ariaKeyShortcuts(["⌥", "↑"])).toBe("Alt+ArrowUp");
    expect(ariaKeyShortcuts(["F2"])).toBe("F2");
  });
});

describe("placement", () => {
  it("joins a side and an alignment into a Floating UI placement", () => {
    expect(placementOf("bottom", "start")).toBe("bottom-start");
    expect(placementOf("right", "end")).toBe("right-end");
    expect(placementOf("top", "center")).toBe("top");
  });

  it("grows a panel from the edge and corner nearest its anchor", () => {
    expect(originOf("bottom-start")).toBe("0% 0%");
    expect(originOf("bottom-end")).toBe("100% 0%");
    expect(originOf("top")).toBe("50% 100%");
    expect(originOf("right-start")).toBe("0% 0%");
    expect(originOf("left-end")).toBe("100% 100%");
  });

  it("starts a panel a few px toward its anchor", () => {
    expect(towardAnchor("bottom-start", 4)).toEqual({ x: 0, y: -4 });
    expect(towardAnchor("top", 4)).toEqual({ x: 0, y: 4 });
    expect(towardAnchor("left-end", 4)).toEqual({ x: 4, y: 0 });
    expect(towardAnchor("right", 4)).toEqual({ x: -4, y: 0 });
  });
});

type Option = { value: string; disabled?: boolean };
const OPTIONS: (Option | { label: string; options: Option[] })[] = [
  { value: "a", disabled: true },
  { value: "b" },
  { label: "Group", options: [{ value: "c" }, { value: "d", disabled: true }] },
  { value: "e" },
  { value: "f", disabled: true },
];

describe("option groups", () => {
  it("tells groups from options", () => {
    expect(isOptionGroup(OPTIONS[0])).toBe(false);
    expect(isOptionGroup(OPTIONS[2])).toBe(true);
  });

  it("flattens in order and keeps each option's place in sections", () => {
    expect(flattenOptions(OPTIONS).map((o) => o.value)).toEqual(["a", "b", "c", "d", "e", "f"]);
    const sections = sectionOptions(OPTIONS);
    expect(sections.map((s) => s.label)).toEqual(["", "Group", ""]);
    expect(sections.map((s) => s.options.map((o) => `${o.option.value}${o.index}`))).toEqual([["a0", "b1"], ["c2", "d3"], ["e4", "f5"]]);
  });

  it("finds the first and last options that can be picked", () => {
    const flat = flattenOptions(OPTIONS);
    expect(firstEnabled(flat)).toBe(1);
    expect(lastEnabled(flat)).toBe(4);
    expect(firstEnabled([{ disabled: true }])).toBe(-1);
  });
});
