"use client";

// Shared by Kiln's anchored menus and lists (Dropdown menu, Context menu, Hover card, Select, Multi-select): state
// that works controlled or uncontrolled, option groups, shortcut names for screen readers, and the side and corner a
// floating panel grows from. Nothing here renders.

import { useCallback, useState } from "react";

export type MenuSide = "top" | "right" | "bottom" | "left";
export type MenuAlign = "start" | "center" | "end";
/** A Floating UI placement, such as "bottom-start" or "right". */
export type MenuPlacement = MenuSide | `${MenuSide}-${"start" | "end"}`;

/**
 * A value that the caller may control (`value` + `onChange`) or leave to the component (`defaultValue`). Returns the
 * current value and a setter that updates the component's own copy when uncontrolled and reports every change.
 */
export function useControllableState<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [own, setOwn] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : own;
  const set = useCallback(
    (next: T) => {
      if (Object.is(next, current)) return;
      if (!controlled) setOwn(next);
      onChange?.(next);
    },
    [controlled, current, onChange],
  );
  return [current, set];
}

/** The Floating UI placement for a side and an alignment. */
export function placementOf(side: MenuSide, align: MenuAlign): MenuPlacement {
  return align === "center" ? side : `${side}-${align}`;
}

/** The CSS transform-origin of a panel at `placement`: the edge, and the corner, nearest the thing it is anchored to. */
export function originOf(placement: string): string {
  const [side, align] = placement.split("-");
  const cross = align === "start" ? "0%" : align === "end" ? "100%" : "50%";
  if (side === "top") return `${cross} 100%`;
  if (side === "left") return `100% ${cross}`;
  if (side === "right") return `0% ${cross}`;
  return `${cross} 0%`;
}

/** An offset of `distance` px toward the anchor, for a panel that slides out of it. */
export function towardAnchor(placement: string, distance: number): { x: number; y: number } {
  const side = placement.split("-")[0];
  if (side === "top") return { x: 0, y: distance };
  if (side === "left") return { x: distance, y: 0 };
  if (side === "right") return { x: -distance, y: 0 };
  return { x: 0, y: -distance };
}

// Key glyphs as people write them on screen, and their names in aria-keyshortcuts.
const KEY_NAMES: Record<string, string> = {
  "⌘": "Meta",
  "⇧": "Shift",
  "⌥": "Alt",
  "⌃": "Control",
  "↵": "Enter",
  "⌫": "Backspace",
  "⌦": "Delete",
  "⇥": "Tab",
  "⎋": "Escape",
  "↑": "ArrowUp",
  "↓": "ArrowDown",
  "←": "ArrowLeft",
  "→": "ArrowRight",
  Cmd: "Meta",
  Ctrl: "Control",
  Option: "Alt",
  Opt: "Alt",
  Esc: "Escape",
  Del: "Delete",
  Space: "Space",
};

/** Turns the keys of a shortcut, e.g. ["⌘", "⇧", "D"], into an aria-keyshortcuts value, e.g. "Meta+Shift+D". */
export function ariaKeyShortcuts(keys: readonly string[]): string {
  return keys.map((k) => KEY_NAMES[k] ?? (k.length === 1 ? k.toUpperCase() : k)).join("+");
}

/** A group of options under a heading. */
export interface OptionGroupLike<O> {
  label: string;
  options: O[];
}

/** True for a group of options, false for a single option. */
export function isOptionGroup<O extends object>(entry: O | OptionGroupLike<O>): entry is OptionGroupLike<O> {
  return "options" in entry && Array.isArray((entry as OptionGroupLike<O>).options);
}

/**
 * Splits a mixed list of options and groups into sections. A run of loose options becomes one section without a
 * heading. Each option keeps its position in the flat list, which is the order arrow keys walk.
 */
export function sectionOptions<O extends object>(entries: readonly (O | OptionGroupLike<O>)[]): { label: string; options: { option: O; index: number }[] }[] {
  const sections: { label: string; options: { option: O; index: number }[] }[] = [];
  let index = 0;
  for (const entry of entries) {
    if (isOptionGroup(entry)) {
      sections.push({ label: entry.label, options: entry.options.map((option) => ({ option, index: index++ })) });
    } else {
      const last = sections[sections.length - 1];
      const row = { option: entry, index: index++ };
      if (last && last.label === "") last.options.push(row);
      else sections.push({ label: "", options: [row] });
    }
  }
  return sections;
}

/** Every option in order, groups flattened. */
export function flattenOptions<O extends object>(entries: readonly (O | OptionGroupLike<O>)[]): O[] {
  return entries.flatMap((entry) => (isOptionGroup(entry) ? entry.options : [entry]));
}

/** The first index whose item is not disabled, or -1. */
export function firstEnabled<O extends { disabled?: boolean }>(list: readonly O[]): number {
  return list.findIndex((o) => !o.disabled);
}

/** The last index whose item is not disabled, or -1. */
export function lastEnabled<O extends { disabled?: boolean }>(list: readonly O[]): number {
  return list.findLastIndex((o) => !o.disabled);
}
