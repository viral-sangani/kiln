// @vitest-environment jsdom
// useControllableState (src/core/state.ts): the value / defaultValue / onValueChange pair that components take.
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useControllableState } from "../src/core/state.js";

const uncontrolled = (initial: string | (() => string), onChange?: (next: string) => void) =>
  renderHook(() => useControllableState<string>(undefined, initial, onChange));

describe("useControllableState", () => {
  it("keeps its own value when uncontrolled, and reports a change once", () => {
    const onChange = vi.fn();
    const { result } = uncontrolled("a", onChange);
    expect(result.current[0]).toBe("a");
    act(() => result.current[1]("b"));
    expect(result.current[0]).toBe("b");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith("b");
    // The same value again is no change.
    act(() => result.current[1]("b"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("reads a lazy default once", () => {
    const initial = vi.fn(() => "a");
    const { result, rerender } = uncontrolled(initial);
    rerender();
    act(() => result.current[1]("b"));
    expect(initial).toHaveBeenCalledTimes(1);
    expect(result.current[0]).toBe("b");
  });

  it("compares two changes in one event with each other, not with the last render", () => {
    const onChange = vi.fn();
    const { result } = uncontrolled("a", onChange);
    act(() => {
      result.current[1]("b");
      result.current[1]("a");
    });
    expect(result.current[0]).toBe("a");
    expect(onChange.mock.calls).toEqual([["b"], ["a"]]);
  });

  it("only reports when controlled, and leaves the value to the caller", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(({ value }) => useControllableState<string | null>(value, "d", onChange), {
      initialProps: { value: "x" as string | null | undefined },
    });
    act(() => result.current[1]("y"));
    expect(result.current[0]).toBe("x");
    expect(onChange).toHaveBeenLastCalledWith("y");
    // The caller ignored it, so picking it again reports again; the value the caller holds is no change.
    act(() => result.current[1]("y"));
    act(() => result.current[1]("x"));
    expect(onChange.mock.calls).toEqual([["y"], ["y"]]);
    // null is a value, not "uncontrolled".
    rerender({ value: null });
    expect(result.current[0]).toBeNull();
    act(() => result.current[1]("z"));
    expect(result.current[0]).toBeNull();
    expect(onChange).toHaveBeenLastCalledWith("z");
  });

  it("keeps one setter for the component's life, which calls the latest onChange", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(({ value, onChange }) => useControllableState<string>(value, "a", onChange), {
      initialProps: { value: undefined as string | undefined, onChange: first },
    });
    const set = result.current[1];
    rerender({ value: "x", onChange: second });
    expect(result.current[1]).toBe(set);
    act(() => set("y"));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenLastCalledWith("y");
  });

  it("gives a plain setter that reports nothing, for state derived while rendering", () => {
    const onChange = vi.fn();
    const { result } = uncontrolled("a", onChange);
    act(() => result.current[2]("c"));
    expect(result.current[0]).toBe("c");
    expect(onChange).not.toHaveBeenCalled();
    // The next change compares with what the plain setter left.
    act(() => result.current[1]("c"));
    expect(onChange).not.toHaveBeenCalled();
  });
});
