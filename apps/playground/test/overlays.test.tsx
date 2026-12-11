// Tooltip: where its layer mounts, how it opens and closes, what it says to assistive tech, and the parts of placement
// jsdom can show (it has no layout, so rects are stubbed where a test needs them). Escape inside a modal dialog is
// checked in layers-in-modals.test.tsx.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, Dialog, Tooltip } from "@kiln/ui/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
/** Floating UI places in a microtask; focus moves in the next frame. */
const flush = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))));
const focus = async (el: HTMLElement) => {
  await act(async () => el.focus());
  await flush();
};
const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
  await flush();
};
const escape = async () => {
  await act(async () => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  });
  await flush();
};
const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
/** With reduced motion a layer leaves at once: well before the 120 ms exit it plays otherwise. */
const leavesAtOnce = (el: Element) => waitFor(() => expect(el.isConnected).toBe(false), { timeout: 100, interval: 5 });

afterEach(() => vi.restoreAllMocks());

describe("Tooltip", () => {
  it("renders in a layer outside a parent that clips, and passes axe open", async () => {
    const { container } = still(
      <div data-testid="clip" style={{ overflow: "hidden", width: 40, height: 40 }}>
        <Tooltip content="Copies a link to this task" shortcut={["⌘", "L"]} delay={0}>
          <Button variant="secondary">Copy link</Button>
        </Tooltip>
      </div>,
    );
    await focus(screen.getByRole("button", { name: "Copy link" }));
    const tip = screen.getByRole("tooltip");
    expect(tip.textContent).toContain("Copies a link to this task");
    expect(screen.getByTestId("clip").contains(tip)).toBe(false);
    expect(container.contains(tip)).toBe(false);
    expect(document.body.contains(tip)).toBe(true);
    expect(await violations(document.body)).toEqual([]);
  });

  it("mounts inside the open modal dialog that holds its trigger", async () => {
    still(
      <Dialog trigger={<Button>Edit task</Button>} title="Edit task">
        <Tooltip content="Copies a link to this task" delay={0}>
          <Button variant="secondary">Copy link</Button>
        </Tooltip>
      </Dialog>,
    );
    await click(screen.getByRole("button", { name: "Edit task" }));
    const dialog = screen.getByRole("dialog", { name: "Edit task" });
    await focus(screen.getByRole("button", { name: "Copy link" }));
    expect(dialog.contains(screen.getByRole("tooltip"))).toBe(true);
    expect(await violations()).toEqual([]);
  });

  it("describes its trigger only while it shows, and keeps the trigger's own description", async () => {
    still(
      <>
        <p id="plan-note">Your plan allows 3 links.</p>
        <Tooltip content="Copies a link to this task" delay={0}>
          <Button variant="secondary" aria-describedby="plan-note">
            Copy link
          </Button>
        </Tooltip>
      </>,
    );
    const button = screen.getByRole("button", { name: "Copy link" });
    expect(button.getAttribute("aria-describedby")).toBe("plan-note");
    await focus(button);
    const tip = screen.getByRole("tooltip");
    expect(button.getAttribute("aria-describedby")).toBe(`plan-note ${tip.id}`);
    await escape();
    expect(button.getAttribute("aria-describedby")).toBe("plan-note");
    await leavesAtOnce(tip);
  });

  it("opens on hover after the delay, stays while the pointer is on it, and hides on a press", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      still(
        <Tooltip content="Bold" shortcut={["⌘", "B"]} delay={300}>
          <Button variant="secondary">B</Button>
        </Tooltip>,
      );
      const wrapper = screen.getByRole("button", { name: "B" }).parentElement!;
      fireEvent.mouseEnter(wrapper);
      await act(async () => vi.advanceTimersByTime(250));
      expect(screen.queryByRole("tooltip")).toBeNull();
      await act(async () => vi.advanceTimersByTime(60));
      const tip = screen.getByRole("tooltip");

      // Leaving starts the grace period; reaching the bubble within it keeps it open.
      fireEvent.mouseLeave(wrapper);
      await act(async () => vi.advanceTimersByTime(60));
      fireEvent.mouseEnter(tip);
      await act(async () => vi.advanceTimersByTime(500));
      expect(screen.getByRole("tooltip")).toBe(tip);

      // Leaving the bubble hides it once the grace period is over.
      fireEvent.mouseLeave(tip);
      await act(async () => vi.advanceTimersByTime(200));
      expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-describedby")).toBeNull();

      // A press on the trigger hides it at once.
      fireEvent.mouseEnter(wrapper);
      await act(async () => vi.advanceTimersByTime(310));
      expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-describedby")).not.toBeNull();
      fireEvent.pointerDown(screen.getByRole("button", { name: "B" }));
      expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-describedby")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("flips to the other side when the preferred one has no room", async () => {
    still(
      <Tooltip content="Archive" delay={0} placement="top">
        <Button variant="secondary">Archive</Button>
      </Tooltip>,
    );
    const button = screen.getByRole("button", { name: "Archive" });
    // jsdom's viewport has no size; Floating UI reads it from the root element.
    const root = document.documentElement;
    Object.defineProperties(root, { clientWidth: { configurable: true, value: 1024 }, clientHeight: { configurable: true, value: 768 } });
    try {
      // The wrapper is the trigger Floating UI measures: a few pixels below the viewport's top edge.
      vi.spyOn(button.parentElement!, "getBoundingClientRect").mockReturnValue(rect(200, 2, 80, 28));
      await focus(button);
      await flush();
      expect(screen.getByRole("tooltip").getAttribute("data-side")).toBe("bottom");
    } finally {
      delete (root as { clientWidth?: number }).clientWidth;
      delete (root as { clientHeight?: number }).clientHeight;
    }
  });

  it("with reduced motion, leaves at once", async () => {
    still(
      <Tooltip content="Archive" delay={0}>
        <Button variant="secondary">Archive</Button>
      </Tooltip>,
    );
    await focus(screen.getByRole("button", { name: "Archive" }));
    const tip = screen.getByRole("tooltip");
    await escape();
    await leavesAtOnce(tip);
  });
});
