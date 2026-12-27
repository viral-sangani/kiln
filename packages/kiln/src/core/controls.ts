// Small helpers the controls share: Toast, Segmented control, Toggle group, Slider, File dropzone and the pickers. Pure
// functions, apart from reading the writing direction, so they are tested on their own (packages/kiln/test/controls.test.ts).
import { Fragment, createElement, type ReactNode } from "react";

/** Keeps a number between two limits. */
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** How many decimal places a number has as written, so stepped values print without float noise (0.1 + 0.2). */
export const decimalsOf = (value: number) => (String(value).split(".")[1] ?? "").length;

/**
 * iOS-style resistance past an edge: a pull keeps moving, but less and less, and never more than `limit` pixels.
 * The sign follows the pull.
 */
export const rubberBand = (distance: number, limit: number) => Math.sign(distance) * (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) * limit;

/**
 * Roving focus for a row of items: the index an arrow key, Home or End moves to from `index`, skipping the items
 * `enabled` rules out and wrapping at the ends. Returns -1 for any other key, or when nothing is enabled.
 * Right and Down move forward, Left and Up back, as in the WAI-ARIA radio group and toolbar patterns.
 */
export function rovingIndex(key: string, index: number, count: number, enabled: (i: number) => boolean = () => true): number {
  const order = Array.from({ length: count }, (_, i) => i).filter(enabled);
  if (order.length === 0) return -1;
  if (key === "Home") return order[0]!;
  if (key === "End") return order[order.length - 1]!;
  const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : 0;
  if (step === 0) return -1;
  // From a disabled or unknown index, start beside where it would sit.
  const at = order.indexOf(index);
  if (at < 0) {
    const after = order.findIndex((i) => i > index);
    if (step > 0) return order[after < 0 ? 0 : after]!;
    return order[after < 0 ? order.length - 1 : (after - 1 + order.length) % order.length]!;
  }
  return order[(at + step + order.length) % order.length]!;
}

/** True when the element shows a keyboard focus ring. Old engines without :focus-visible count every focus. */
export function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * Fills `{name}` slots in a label template from `values`: fillLabel("{count} results", { count: 3 }) is "3 results". A
 * slot without a value stays as written. Components keep their words in a `labels` object of such templates.
 */
export function fillLabel(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}

/**
 * `fillLabel` for a sentence that holds elements, such as a name in bold or a chip:
 * fillNodes("{actor} added a note", { actor: <Actor /> }). The text around the slots keeps its spaces, and a slot without a
 * value stays as written.
 */
export function fillNodes(template: string, values: Record<string, ReactNode>): ReactNode {
  const parts = template.split(/(\{\w+\})/).map((part) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return key !== undefined && key in values ? values[key] : part;
  });
  return createElement(Fragment, null, ...parts);
}

/** True when `element` is laid out right to left, so horizontal arrow keys and swipes turn around. */
export function isRtl(element: Element | null | undefined): boolean {
  if (!element) return false;
  const dir = element.closest("[dir]")?.getAttribute("dir");
  if (dir === "rtl" || dir === "ltr") return dir === "rtl";
  try {
    return getComputedStyle(element).direction === "rtl";
  } catch {
    return false;
  }
}

/** The key as a left-to-right layout means it: in a right-to-left one ArrowLeft moves forward and ArrowRight back. */
export function logicalKey(key: string, rtl: boolean): string {
  if (!rtl) return key;
  return key === "ArrowLeft" ? "ArrowRight" : key === "ArrowRight" ? "ArrowLeft" : key;
}
