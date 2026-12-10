/*!
 * Kiln · core · state that the caller may own or leave to the component
 * Ported from beUI (https://github.com/starc007/ui-components), lib/hooks/use-controllable.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a lazy default; values compare with Object.is; two changes in one event compare with each other,
 * not with the last render, and an unchanged value is not set either. One copy for every family that had its own.
 */
"use client";

// The value / defaultValue / onValueChange pairs that components take (docs/design-system.md, Part 2). Tested in
// packages/kiln/test/state.test.ts.

import { useCallback, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * A value the caller may control (`value`; `undefined` means uncontrolled, so `null` is a value) or leave to the
 * component (`defaultValue`, or a function that returns it, read once). Returns three things:
 * - the current value;
 * - a setter, the same function for the component's whole life, that keeps the component's own copy when
 *   uncontrolled and reports the change to `onChange`. A value equal (`Object.is`) to the current one changes nothing
 *   and reports nothing;
 * - the own copy's plain setter, which reports nothing, for state a component works out while it renders.
 */
export function useControllableState<T>(
  value: T | undefined,
  defaultValue: T | (() => T),
  onChange?: (next: T) => void,
): readonly [T, (next: T) => void, Dispatch<SetStateAction<T>>] {
  const [own, setOwn] = useState<T>(defaultValue);
  // What the setter reads: the latest props, and the own copy as last set, so two changes in one event compare with
  // each other.
  const latest = useRef({ value, own, onChange });
  useLayoutEffect(() => {
    latest.current = { value, own, onChange };
  });
  const set = useCallback((next: T) => {
    const now = latest.current;
    const controlled = now.value !== undefined;
    if (Object.is(next, controlled ? now.value : now.own)) return;
    if (!controlled) {
      now.own = next;
      setOwn(next);
    }
    now.onChange?.(next);
  }, []);
  return [value !== undefined ? value : own, set, setOwn] as const;
}
