// @vitest-environment jsdom
// The shared ref helpers (src/core/refs.ts).
import { render } from "@testing-library/react";
import { createRef, useRef, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { assignRef, useMergedRefs } from "../src/core/refs.js";

describe("assignRef", () => {
  it("fills an object, calls a function and passes its cleanup on, and takes no ref at all", () => {
    const object = createRef<string>();
    assignRef(object, "node");
    expect(object.current).toBe("node");
    const cleanup = () => {};
    expect(assignRef(() => cleanup, "node")).toBe(cleanup);
    expect(() => assignRef(undefined, "node")).not.toThrow();
  });
});

describe("useMergedRefs", () => {
  let own: { current: HTMLElement | null } = { current: null };
  function Box({ ref, label = "a" }: { ref?: Ref<HTMLDivElement>; label?: string }) {
    const inner = useRef<HTMLDivElement>(null);
    own = inner;
    return <div ref={useMergedRefs(inner, ref)}>{label}</div>;
  }

  it("gives the element to the component and the caller, and lets go of both", () => {
    const theirs = createRef<HTMLDivElement>();
    const { unmount } = render(<Box ref={theirs} />);
    expect(theirs.current?.textContent).toBe("a");
    expect(own.current).toBe(theirs.current);
    unmount();
    expect(theirs.current).toBeNull();
    expect(own.current).toBeNull();
  });

  it("works without a caller's ref, and calls a stable function ref once, not on every render", () => {
    const { rerender, unmount } = render(<Box />);
    expect(own.current?.textContent).toBe("a");
    const theirs = vi.fn();
    rerender(<Box ref={theirs} label="b" />);
    rerender(<Box ref={theirs} label="c" />);
    expect(theirs.mock.calls.map(([node]) => (node as HTMLElement | null)?.tagName ?? null)).toEqual(["DIV"]);
    unmount();
    expect(theirs).toHaveBeenLastCalledWith(null);
  });

  it("runs the cleanup a function ref returns, instead of calling it with null", () => {
    const cleanup = vi.fn();
    const theirs = vi.fn(() => cleanup);
    const { unmount } = render(<Box ref={theirs} />);
    unmount();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(theirs).toHaveBeenCalledOnce();
  });

  it("moves to a new ref when the caller changes it", () => {
    const first = createRef<HTMLDivElement>();
    const second = createRef<HTMLDivElement>();
    const { rerender } = render(<Box ref={first} />);
    rerender(<Box ref={second} />);
    expect(first.current).toBeNull();
    expect(second.current?.tagName).toBe("DIV");
    expect(own.current).toBe(second.current);
  });
});
