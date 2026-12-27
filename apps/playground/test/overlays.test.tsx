// Tooltip and Popover: where their layers mount, how they open and close, what they say to assistive tech, and the
// parts of placement jsdom can show (it has no layout, so rects are stubbed where a test needs them). Escape inside a
// modal dialog is checked for both in layers-in-modals.test.tsx.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BloomMenu, Button, Dialog, Lightbox, Popover, Tooltip, type PopoverPadding } from "@kilnui/react/porcelain";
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

  it("describes a trigger whose aria-label is its words by the shortcut alone, so they are not read twice", async () => {
    still(
      <>
        <Tooltip content="Bold" shortcut={["⌘", "B"]} delay={0}>
          <Button variant="ghost" aria-label="Bold">
            B
          </Button>
        </Tooltip>
        <Tooltip content="Undo" delay={0}>
          <Button variant="ghost" aria-label="Undo">
            U
          </Button>
        </Tooltip>
      </>,
    );
    const bold = screen.getByRole("button", { name: "Bold" });
    await focus(bold);
    const keys = document.getElementById(bold.getAttribute("aria-describedby") ?? "");
    expect(keys?.textContent).toBe("⌘B");
    const tip = screen.getByRole("tooltip");
    expect(tip.contains(keys)).toBe(true);
    await escape();
    await leavesAtOnce(tip);

    const undo = screen.getByRole("button", { name: "Undo" });
    await focus(undo);
    expect(screen.getByRole("tooltip").textContent).toBe("Undo");
    expect(undo.getAttribute("aria-describedby")).toBeNull();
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
      <Tooltip content="Archive" delay={0} side="top">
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

  it("passes native props and a ref to the wrapper around its trigger", () => {
    const ref = { current: null as HTMLSpanElement | null };
    const onPointerEnter = vi.fn();
    still(
      <Tooltip ref={ref} content="Archive" side="bottom" align="start" data-testid="wrap" style={{ marginInlineStart: 4 }} onPointerEnter={onPointerEnter}>
        <Button variant="secondary">Archive</Button>
      </Tooltip>,
    );
    const wrap = screen.getByTestId("wrap");
    expect(ref.current).toBe(wrap);
    expect(wrap.style.marginInlineStart).toBe("4px");
    fireEvent.pointerEnter(wrap);
    expect(onPointerEnter).toHaveBeenCalled();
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

describe("Popover", () => {
  const body = () => screen.getByText("Pick a time.").parentElement!;

  for (const [padding, alone, titled] of [
    ["md", "p-4", "px-4 pb-4 pt-3"],
    ["sm", "p-1.5", "px-1.5 pb-1.5 pt-3"],
    ["none", "", ""],
  ] as const) {
    it(`pads its body for padding="${padding}", with and without a title`, async () => {
      const { unmount } = still(
        <Popover padding={padding as PopoverPadding} aria-label="Snooze" trigger={<Button>Snooze</Button>}>
          <p>Pick a time.</p>
        </Popover>,
      );
      await click(screen.getByRole("button", { name: "Snooze" }));
      expect(body().className).toBe(alone);
      expect(await violations()).toEqual([]);
      unmount();
      still(
        <Popover padding={padding as PopoverPadding} title="Snooze this thread" trigger={<Button>Snooze</Button>}>
          <p>Pick a time.</p>
        </Popover>,
      );
      await click(screen.getByRole("button", { name: "Snooze" }));
      expect(body().className).toBe(titled);
    });
  }

  it('pads with 16 px ("md") by default', async () => {
    still(
      <Popover aria-label="Snooze" trigger={<Button>Snooze</Button>}>
        <p>Pick a time.</p>
      </Popover>,
    );
    await click(screen.getByRole("button", { name: "Snooze" }));
    expect(body().className).toBe("p-4");
  });

  function Anchored({ portal }: { portal: boolean }) {
    const row = useRef<HTMLDivElement>(null);
    return (
      <div>
        <div ref={row} data-testid="row">
          Invoice INV-2049
        </div>
        <Popover portal={portal} anchor={row} title="Invoice actions" trigger={<Button>More</Button>}>
          <Button>Duplicate</Button>
        </Popover>
      </div>
    );
  }

  for (const portal of [false, true]) {
    it(`places the panel against \`anchor\`, not the trigger${portal ? ", in a portal" : ""}`, async () => {
      still(<Anchored portal={portal} />);
      const trigger = screen.getByRole("button", { name: "More" });
      vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue(rect(100, 40, 40, 32));
      vi.spyOn(screen.getByTestId("row"), "getBoundingClientRect").mockReturnValue(rect(400, 200, 100, 40));
      await focus(trigger);
      await click(trigger);
      const panel = screen.getByRole("dialog", { name: "Invoice actions" });
      // Centred under the anchor (400 + 100 / 2; jsdom gives the panel no width) and 10 px below it (240 + 10).
      expect(panel.style.left).toBe("450px");
      expect(panel.style.top).toBe("250px");
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      // Focus moved in; Escape closes it and hands focus back to the trigger, which also toggles it.
      await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
      await escape();
      await waitFor(() => expect(panel.isConnected).toBe(false));
      expect(document.activeElement).toBe(trigger);
      await click(trigger);
      expect(screen.getByRole("dialog", { name: "Invoice actions" })).toBeTruthy();
      await click(trigger);
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Invoice actions" })).toBeNull());
    });
  }

  it("with `portal`, its wrapper takes no box, so the trigger keeps its own layout", async () => {
    still(
      <>
        <Popover portal aria-label="Event" trigger={<Button>Standup</Button>}>
          <p>9:30 – 9:45</p>
        </Popover>
        <Popover aria-label="Note" trigger={<Button>Note</Button>}>
          <p>Bring the numbers.</p>
        </Popover>
      </>,
    );
    expect(screen.getByRole("button", { name: "Standup" }).parentElement!.className).toBe("contents");
    // Inline, the panel is placed inside the wrapper, which stays a positioned box.
    expect(screen.getByRole("button", { name: "Note" }).parentElement!.className).toBe("relative inline-flex");
  });

  for (const portal of [false, true]) {
    it(`hands focus back to the trigger when its parent closes it${portal ? ", in a portal" : ""}`, async () => {
      function Caption() {
        const [open, setOpen] = useState(false);
        return (
          <Popover portal={portal} open={open} onOpenChange={setOpen} title="Edit caption" trigger={<Button>Caption</Button>}>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </Popover>
        );
      }
      still(<Caption />);
      const trigger = screen.getByRole("button", { name: "Caption" });
      await focus(trigger);
      await click(trigger);
      const save = screen.getByRole("button", { name: "Save" });
      await focus(save);
      await click(save);
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit caption" })).toBeNull());
      expect(document.activeElement).toBe(trigger);
    });
  }

  it("leaves focus where it is when its parent closes it and focus is elsewhere", async () => {
    function Caption() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Popover open={open} onOpenChange={setOpen} title="Edit caption" trigger={<Button>Caption</Button>}>
            <p>Harbour at dawn</p>
          </Popover>
          <Button onClick={() => setOpen(false)}>Hide caption</Button>
        </>
      );
    }
    still(<Caption />);
    const hide = screen.getByRole("button", { name: "Hide caption" });
    await focus(hide);
    await click(hide);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit caption" })).toBeNull());
    expect(document.activeElement).toBe(hide);
  });

  it("opens on `side` and `align`, beside the trigger too, and mirrors start and end right to left", async () => {
    const { unmount } = still(
      <Popover portal side="right" align="center" aria-label="Plate details" trigger={<Button>Plate 41</Button>}>
        <p>Glass negative, 1912.</p>
      </Popover>,
    );
    let trigger = screen.getByRole("button", { name: "Plate 41" });
    vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue(rect(100, 40, 40, 32));
    await click(trigger);
    let panel = screen.getByRole("dialog", { name: "Plate details" });
    // 10 px right of the trigger (140 + 10), centred on it (40 + 32 / 2; jsdom gives the panel no height).
    expect(panel.style.left).toBe("150px");
    expect(panel.style.top).toBe("56px");
    expect(panel.querySelector("[data-popover-arrow]")!.getAttribute("class")).toContain("-rotate-90");
    unmount();

    still(
      <div dir="rtl">
        <Popover portal side="bottom" align="start" aria-label="Plate details" trigger={<Button>Plate 41</Button>}>
          <p>Glass negative, 1912.</p>
        </Popover>
      </div>,
    );
    trigger = screen.getByRole("button", { name: "Plate 41" });
    vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue(rect(100, 40, 40, 32));
    await click(trigger);
    panel = screen.getByRole("dialog", { name: "Plate details" });
    // Start is the trigger's right edge (100 + 40) right to left.
    expect(panel.style.left).toBe("140px");
    expect(panel.style.top).toBe("82px");
  });

  it('with entrance="reveal", uncovers the panel with a clip and draws no arrow', async () => {
    render(
      <Popover entrance="reveal" aria-label="Share" trigger={<Button>Share</Button>}>
        <p>Anyone with the link can view.</p>
      </Popover>,
    );
    await click(screen.getByRole("button", { name: "Share" }));
    const panel = screen.getByRole("dialog", { name: "Share" });
    expect(panel.style.clipPath).toContain("inset(");
    expect(panel.querySelector("[data-popover-arrow]")).toBeNull();
  });

  it('with entrance="reveal" and reduced motion, fades in and still draws no arrow, so it looks the same', async () => {
    still(
      <Popover entrance="reveal" aria-label="Share" trigger={<Button>Share</Button>}>
        <p>Anyone with the link can view.</p>
      </Popover>,
    );
    await click(screen.getByRole("button", { name: "Share" }));
    const panel = screen.getByRole("dialog", { name: "Share" });
    expect(panel.style.clipPath).toBe("");
    expect(panel.querySelector("[data-popover-arrow]")).toBeNull();
  });

  it("passes native props and a ref to the panel, and names its close button from `labels`", async () => {
    const ref = { current: null as HTMLDivElement | null };
    const onKeyDown = vi.fn();
    still(
      <Popover
        ref={ref}
        id="caption-editor"
        data-testid="panel"
        style={{ minHeight: 120 }}
        onKeyDown={onKeyDown}
        showClose
        labels={{ close: "Fermer" }}
        title="Légende"
        trigger={<Button>Légende</Button>}
      >
        <p>Port à l'aube.</p>
      </Popover>,
    );
    const trigger = screen.getByRole("button", { name: "Légende" });
    await click(trigger);
    const panel = screen.getByTestId("panel");
    expect(ref.current).toBe(panel);
    expect(panel.id).toBe("caption-editor");
    expect(trigger.getAttribute("aria-controls")).toBe("caption-editor");
    expect(panel.style.minHeight).toBe("120px");
    fireEvent.keyDown(panel, { key: "a" });
    expect(onKeyDown).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Fermer" })).toBeTruthy();
  });

  it("with reduced motion, leaves at once", async () => {
    still(
      <Popover portal aria-label="Snooze" trigger={<Button>Snooze</Button>}>
        <p>Pick a time.</p>
      </Popover>,
    );
    await click(screen.getByRole("button", { name: "Snooze" }));
    const panel = screen.getByRole("dialog", { name: "Snooze" });
    await escape();
    await leavesAtOnce(panel);
  });
});

describe("Lightbox and Bloom menu labels", () => {
  const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
  const plates = ["Harbour", "Ridge"].map((alt, i) => ({ id: `plate-${i + 1}`, src: PIXEL, alt, width: 1200, height: 800 }));

  it("Lightbox writes its words from labels", async () => {
    still(
      <Lightbox
        label="Harbour plates"
        images={plates}
        labels={{ open: (alt) => `Ouvrir ${alt}`, close: "Fermer", next: "Suivante", position: (n, count) => `Image ${n} sur ${count} :` }}
      />,
    );
    await flush();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Ouvrir Harbour" }));
    });
    await flush();
    const dialog = screen.getByRole("dialog", { name: "Harbour plates" });
    expect(dialog.textContent).toContain("Image 1 sur 2 :");
    expect(screen.getByRole("button", { name: "Fermer" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Suivante" })).toBeTruthy();
  });

  it("Bloom menu names its close button from labels", async () => {
    still(<BloomMenu items={[{ id: "catalogue", label: "Catalogue", icon: <span /> }]} labels={{ close: "Fermer le menu" }} />);
    const trigger = screen.getAllByRole("button")[0]!;
    await act(async () => {
      fireEvent.click(trigger);
    });
    await flush();
    expect(screen.getByRole("button", { name: "Fermer le menu" })).toBeTruthy();
  });
});
