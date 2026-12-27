// Toast, Segmented control, Toggle group, Slider and File dropzone: keyboard, roles and state, controlled and
// uncontrolled, and axe on the states the mount test never reaches (a toast on screen, a refusal, a failed upload).
// Toast also follows the modal dialog on top, keeping its toasts and their timers as it moves.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, Dialog, FileDropzone, Input, SegmentedControl, Slider, ToggleGroup, ToggleGroupItem, Toaster, toast, type FileDropzoneFile } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (children: ReactNode) => <MotionConfig reducedMotion="always">{children}</MotionConfig>;
const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));

/**
 * jsdom has no :modal. A browser matches it on a dialog opened with showModal(); here, on any open dialog. A plain
 * patch rather than a spy, which would record every one of the many `matches` calls a role query makes. Returns the
 * function that undoes it.
 */
function treatOpenDialogsAsModal() {
  const matches = Element.prototype.matches;
  Element.prototype.matches = function (this: Element, selector: string) {
    return selector === ":modal" ? this instanceof HTMLDialogElement && this.open : matches.call(this, selector);
  } as typeof matches;
  return () => {
    Element.prototype.matches = matches;
  };
}

/** A modal opened over the toasts, the way an app does. */
function ShareDialog({ open }: { open: boolean }) {
  return (
    <>
      <Dialog open={open} title="Share project">
        <Input aria-label="Email" defaultValue="maya@acme.co" />
      </Dialog>
      <Toaster />
    </>
  );
}

/**
 * Three modals, opened one by one as `step` rises. Settings and Billing open from the page; Leave workspace opens from
 * its button in Settings, so it mounts inside Settings, earlier in the page than Billing, though it opens last.
 */
function WorkspaceDialogs({ step }: { step: number }) {
  return (
    <>
      <Dialog open={step >= 1} title="Workspace settings">
        <Dialog open={step >= 3} title="Leave workspace?" trigger={<Button>Leave workspace</Button>} />
      </Dialog>
      <Dialog open={step >= 2} title="Billing" trigger={<Button>Billing</Button>} />
      <Toaster />
    </>
  );
}

describe("Toast", () => {
  afterEach(async () => {
    act(() => toast.dismiss());
    await wait(300);
  });

  const region = () => screen.getByRole("region", { name: "Notifications (F8)" });
  const items = () => within(region()).queryAllByRole("listitem");

  it("shows a toast and reads it out politely; errors are read at once", async () => {
    const { container } = render(still(<Toaster />));
    act(() => {
      toast.success("Changes saved", { description: "Your profile is up to date." });
    });
    expect(items()).toHaveLength(1);
    expect(items()[0]!.textContent).toContain("Changes saved");
    expect(screen.getByRole("status").textContent).toBe("Success: Changes saved. Your profile is up to date.");

    act(() => {
      toast.error("Payment failed", { description: "The card was declined." });
    });
    expect(items()).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toBe("Error: Payment failed. The card was declined.");
    expect(screen.getByRole("status").textContent).not.toContain("Payment failed");
    expect(await violations(container)).toEqual([]);
  });

  it("hands the region to a caller's ref, as well as using it itself", async () => {
    const objectRef = { current: null as HTMLElement | null };
    const { unmount } = render(still(<Toaster ref={objectRef} />));
    expect(objectRef.current).toBe(region());
    unmount();
    expect(objectRef.current).toBeNull();

    const callback = vi.fn();
    render(still(<Toaster ref={callback} />));
    expect(callback).toHaveBeenLastCalledWith(region());
    // It keeps working as before: F8 moves focus to the newest toast.
    act(() => {
      toast("Draft archived");
    });
    fireEvent.keyDown(document, { key: "F8" });
    expect(document.activeElement).toBe(items()[0]);
  });

  it("runs its action and closes, unless the action updates the toast in place", async () => {
    render(still(<Toaster />));
    const archive = vi.fn();
    act(() => {
      toast("Report shared", { action: { label: "Open", onClick: archive } });
    });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(archive).toHaveBeenCalledOnce();
    await wait(300);
    expect(items()).toHaveLength(0);

    act(() => {
      toast("Draft archived", {
        action: { label: "Undo", onClick: (id) => toast.success("Draft restored", { id }) },
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await wait(300);
    expect(items()).toHaveLength(1);
    expect(items()[0]!.textContent).toContain("Draft restored");
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("closes from its close button and from Escape, and reports each close", async () => {
    render(still(<Toaster />));
    const onDismiss = vi.fn();
    act(() => {
      toast("Link copied", { onDismiss });
      toast("Invite sent", { onDismiss });
    });
    expect(items()).toHaveLength(2);
    fireEvent.click(within(items()[0]!).getByRole("button", { name: "Dismiss notification" }));
    await wait(300);
    expect(items()).toHaveLength(1);
    expect(items()[0]!.textContent).toContain("Link copied");
    fireEvent.keyDown(items()[0]!, { key: "Escape" });
    await wait(300);
    expect(items()).toHaveLength(0);
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it("turns a promise into loading, then success or error", async () => {
    render(still(<Toaster />));
    let finish!: (count: number) => void;
    let fail!: (error: Error) => void;
    act(() => {
      toast.promise(new Promise<number>((r) => (finish = r)), {
        loading: "Exporting contacts",
        success: (count) => `${count} contacts exported`,
        error: "Export failed",
      });
    });
    expect(items()[0]!.textContent).toContain("Exporting contacts");
    expect(screen.getByRole("status").textContent).toContain("In progress: Exporting contacts");
    await act(async () => finish(42));
    expect(items()[0]!.textContent).toContain("42 contacts exported");
    expect(screen.getByRole("status").textContent).toContain("Success: 42 contacts exported");

    act(() => {
      toast.promise(new Promise<number>((_, r) => (fail = r)), { loading: "Syncing", success: "Synced", error: (e) => (e as Error).message });
    });
    await act(async () => fail(new Error("The server did not answer")));
    expect(items()[0]!.textContent).toContain("The server did not answer");
    expect(screen.getByRole("alert").textContent).toContain("Error: The server did not answer");
  });

  it("closes on its own, but not while the pointer is on the stack", async () => {
    render(still(<Toaster duration={400} />));
    act(() => {
      toast("Saved");
    });
    const list = within(region()).getByRole("list");
    fireEvent.pointerEnter(list, { pointerType: "mouse" });
    await wait(700);
    expect(items()).toHaveLength(1);
    fireEvent.pointerLeave(list, { pointerType: "mouse" });
    await wait(700);
    expect(items()).toHaveLength(0);
  });

  it("moves focus to the newest toast with F8", () => {
    render(still(<Toaster />));
    act(() => {
      toast("First");
      toast("Second");
    });
    fireEvent.keyDown(document, { key: "F8" });
    expect(document.activeElement).toBe(items()[0]);
    expect(items()[0]!.textContent).toContain("Second");
  });

  it("moves into an open modal dialog and back, keeping a dark home's look there", async () => {
    const restore = treatOpenDialogsAsModal();
    const dialog = document.createElement("dialog");
    document.body.append(dialog);
    try {
      render(
        still(
          <div className="dark" data-testid="home">
            <Toaster />
          </div>,
        ),
      );
      const home = screen.getByTestId("home");
      act(() => {
        toast("Draft saved");
      });
      expect(region().closest(".dark")).toBe(home);
      await act(async () => {
        dialog.setAttribute("open", "");
      });
      expect(dialog.contains(region())).toBe(true);
      // The dialog sits outside the dark scope, so the region brings its own.
      expect(dialog.contains(region().closest(".dark"))).toBe(true);
      expect(items()[0]!.textContent).toContain("Draft saved");
      await act(async () => {
        dialog.removeAttribute("open");
      });
      expect(dialog.contains(region())).toBe(false);
      expect(region().closest(".dark")).toBe(home);
    } finally {
      restore();
      dialog.remove();
    }
  });

  it("keeps each toast's remaining time through moves into a dialog and back", async () => {
    // Only the toast's clock is fake; animation frames stay real, so Motion's frame loop is never left waiting.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const restore = treatOpenDialogsAsModal();
    const onDismiss = vi.fn();
    try {
      const { rerender } = render(still(<ShareDialog open={false} />));
      act(() => {
        toast("Link copied", { duration: 4000, onDismiss });
      });
      const advance = (ms: number) =>
        act(async () => {
          await vi.advanceTimersByTimeAsync(ms);
        });
      await advance(2000);
      rerender(still(<ShareDialog open />));
      await advance(0);
      expect(screen.getByRole("dialog", { name: "Share project" }).contains(region())).toBe(true);
      await advance(1000);
      rerender(still(<ShareDialog open={false} />));
      // waitFor drains with a setTimeout, which the fake clock holds: wait frame by frame for the dialog to leave.
      for (let frame = 0; frame < 60 && document.querySelector("dialog"); frame++) {
        await act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));
      }
      expect(document.querySelector("dialog")).toBeNull();
      // 3 s in, after two moves: a timer that started over would still have most of its 4 s to go.
      await advance(900);
      expect(onDismiss).not.toHaveBeenCalled();
      await advance(200);
      expect(onDismiss).toHaveBeenCalledOnce();
      vi.useRealTimers();
      await waitFor(() => expect(items()).toHaveLength(0));
    } finally {
      vi.useRealTimers();
      restore();
    }
  });

  it("moves without re-mounting, so toasts on screen stay put and do not enter again", async () => {
    const restore = treatOpenDialogsAsModal();
    try {
      const { rerender } = render(still(<ShareDialog open={false} />));
      act(() => {
        toast("Link copied");
        toast.success("Invite sent");
      });
      const [regionBefore, itemsBefore] = [region(), items()];
      rerender(still(<ShareDialog open />));
      await waitFor(() => expect(screen.getByRole("dialog", { name: "Share project" }).contains(region())).toBe(true));
      expect(region()).toBe(regionBefore);
      expect(items()).toEqual(itemsBefore);
      rerender(still(<ShareDialog open={false} />));
      await waitFor(() => expect(document.querySelector("dialog")).toBeNull());
      expect(region()).toBe(regionBefore);
      expect(items()).toEqual(itemsBefore);
      expect(items().map((item) => item.style.opacity)).toEqual(["1", "1"]);
    } finally {
      restore();
    }
  });

  it("carries on where it stopped when the Toaster mounts again, as after a route change", async () => {
    // The fake clock covers performance.now too, which a toast reads to know how much time it has left.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    // jsdom lays nothing out: give toasts a height, so they enter and take their place in the stack as in a browser.
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(56);
    const onDismiss = vi.fn();
    const advance = (ms: number) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });
    const frames = async () => {
      for (let i = 0; i < 3; i++) await act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));
    };
    try {
      // Full motion, so a toast that enters fades in from 0, which the frozen clock holds it at.
      const first = render(<Toaster />);
      act(() => {
        toast("Link copied", { duration: 4000, onDismiss });
      });
      expect(screen.getByRole("status").textContent).toBe("Notice: Link copied");
      await advance(3000);
      first.unmount();
      // While no Toaster shows it, its clock waits.
      await advance(5000);
      expect(onDismiss).not.toHaveBeenCalled();

      render(<Toaster />);
      await frames();
      expect(items()).toHaveLength(1);
      // In its place at once rather than entering again, and not read out a second time.
      expect(items()[0]!.style.opacity).toBe("1");
      expect(screen.getByRole("status").textContent).toBe("");
      // A toast that is new to the page still enters.
      act(() => {
        toast("Invite sent");
      });
      await frames();
      expect(items()[0]!.textContent).toContain("Invite sent");
      expect(items()[0]!.style.opacity).toBe("0");
      expect(screen.getByRole("status").textContent).toBe("Notice: Invite sent");

      // 3 of its 4 s went before the unmount: a clock that started over would have most of 4 s to go.
      await advance(900);
      expect(onDismiss).not.toHaveBeenCalled();
      await advance(200);
      expect(onDismiss).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
      height.mockRestore();
    }
  });

  it("goes to the modal opened last, wherever it sits in the page, then back down the stack", async () => {
    const restore = treatOpenDialogsAsModal();
    try {
      const { rerender } = render(still(<WorkspaceDialogs step={0} />));
      act(() => {
        toast("Draft saved");
      });
      const dialog = (name: string) => screen.getByRole("dialog", { name });
      const step = async (n: number) => {
        rerender(still(<WorkspaceDialogs step={n} />));
        await act(() => new Promise<void>((r) => setTimeout(r, 300)));
      };
      await step(1);
      expect(dialog("Workspace settings").contains(region())).toBe(true);
      await step(2);
      expect(dialog("Billing").contains(region())).toBe(true);
      // Leave workspace opens from its button in Settings, so it sits in Settings, above Billing in the page.
      await step(3);
      const leave = dialog("Leave workspace?");
      expect(leave.compareDocumentPosition(dialog("Billing")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(leave.contains(region())).toBe(true);
      await step(2);
      expect(dialog("Billing").contains(region())).toBe(true);
      await step(1);
      expect(dialog("Workspace settings").contains(region())).toBe(true);
      await step(0);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(items()[0]!.textContent).toContain("Draft saved");
      fireEvent.click(within(items()[0]!).getByRole("button", { name: "Dismiss notification" }));
      await wait(300);
      expect(items()).toHaveLength(0);
    } finally {
      restore();
    }
  });
});

const VIEWS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month", disabled: true },
  { value: "year", label: "Year" },
];

describe("Segmented control", () => {
  it("is a radio group: arrows choose and skip disabled options, Home and End jump", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<SegmentedControl aria-label="Calendar view" options={VIEWS} defaultValue="week" onValueChange={onValueChange} />));
    const group = screen.getByRole("radiogroup", { name: "Calendar view" });
    const radio = (name: string) => within(group).getByRole("radio", { name });
    expect(radio("Week").getAttribute("aria-checked")).toBe("true");
    expect(radio("Week").tabIndex).toBe(0);
    expect(radio("Day").tabIndex).toBe(-1);
    expect((radio("Month") as HTMLButtonElement).disabled).toBe(true);

    radio("Week").focus();
    fireEvent.keyDown(radio("Week"), { key: "ArrowRight" });
    expect(radio("Year").getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radio("Year"));
    expect(onValueChange).toHaveBeenLastCalledWith("year");

    fireEvent.keyDown(radio("Year"), { key: "ArrowRight" });
    expect(radio("Day").getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radio("Day"), { key: "End" });
    expect(radio("Year").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(radio("Month"));
    expect(radio("Year").getAttribute("aria-checked")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled value, and a disabled control turns off every option", () => {
    function Controlled() {
      const [view, setView] = useState("day");
      return <SegmentedControl aria-label="View" options={VIEWS} value={view} onValueChange={(next) => next !== "year" && setView(next)} />;
    }
    const { unmount } = render(still(<Controlled />));
    fireEvent.click(screen.getByRole("radio", { name: "Week" }));
    expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Year" }));
    expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
    unmount();

    render(still(<SegmentedControl aria-label="View" options={VIEWS} defaultValue="day" disabled />));
    expect(screen.getByRole("radiogroup").getAttribute("aria-disabled")).toBe("true");
    screen.getAllByRole("radio").forEach((r) => expect((r as HTMLButtonElement).disabled).toBe(true));
  });
});

function TextStyle(props: { onValueChange?: (value: string[]) => void }) {
  return (
    <ToggleGroup type="multiple" aria-label="Text style" defaultValue={["bold"]} onValueChange={props.onValueChange}>
      <ToggleGroupItem value="bold" label="Bold">
        B
      </ToggleGroupItem>
      <ToggleGroupItem value="italic" label="Italic">
        I
      </ToggleGroupItem>
      <ToggleGroupItem value="underline" label="Underline" disabled>
        U
      </ToggleGroupItem>
      <ToggleGroupItem value="strike" label="Strikethrough">
        S
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

describe("Toggle group", () => {
  it("keeps its tab stop when the caller holds a ref, and its arrows follow a right-to-left layout", () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      still(
        <div dir="rtl">
          <ToggleGroup ref={ref} aria-label="Terrain" type="multiple" defaultValue={["forest"]}>
            <ToggleGroupItem value="forest" label="Forest">Forest</ToggleGroupItem>
            <ToggleGroupItem value="ridge" label="Ridge">Ridge</ToggleGroupItem>
            <ToggleGroupItem value="coast" label="Coast">Coast</ToggleGroupItem>
          </ToggleGroup>
        </div>,
      ),
    );
    const group = screen.getByRole("group", { name: "Terrain" });
    expect(ref.current).toBe(group);
    const button = (name: string) => within(group).getByRole("button", { name });
    // The tab stop is worked out from the items the group finds through its own node.
    expect(button("Forest").tabIndex).toBe(0);
    act(() => button("Forest").focus());
    // In a right-to-left page the next item is on the left.
    fireEvent.keyDown(button("Forest"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(button("Ridge"));
    fireEvent.keyDown(button("Ridge"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(button("Forest"));
  });

  it("multiple: each button toggles on its own, and arrows only move focus", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<TextStyle onValueChange={onValueChange} />));
    const group = screen.getByRole("group", { name: "Text style" });
    const button = (name: string) => within(group).getByRole("button", { name });
    expect(button("Bold").getAttribute("aria-pressed")).toBe("true");
    expect(button("Bold").tabIndex).toBe(0);
    expect(button("Italic").tabIndex).toBe(-1);

    fireEvent.click(button("Strikethrough"));
    expect(onValueChange).toHaveBeenLastCalledWith(["bold", "strike"]);
    fireEvent.click(button("Bold"));
    expect(onValueChange).toHaveBeenLastCalledWith(["strike"]);
    expect(button("Bold").getAttribute("aria-pressed")).toBe("false");

    button("Italic").focus();
    fireEvent.keyDown(button("Italic"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(button("Strikethrough"));
    fireEvent.keyDown(button("Strikethrough"), { key: "Home" });
    expect(document.activeElement).toBe(button("Bold"));
    fireEvent.keyDown(button("Bold"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(button("Strikethrough"));
    expect(button("Italic").getAttribute("aria-pressed")).toBe("false");
    expect(await violations(container)).toEqual([]);
  });

  it("single: one at a time, cleared by pressing it again unless deselectable is false", () => {
    const onValueChange = vi.fn();
    const items = (
      <>
        <ToggleGroupItem value="left" label="Align left">
          L
        </ToggleGroupItem>
        <ToggleGroupItem value="center" label="Align centre">
          C
        </ToggleGroupItem>
      </>
    );
    const { unmount } = render(still(<ToggleGroup aria-label="Alignment" defaultValue="left" onValueChange={onValueChange}>{items}</ToggleGroup>));
    const button = (name: string) => screen.getByRole("button", { name });
    fireEvent.click(button("Align centre"));
    expect(onValueChange).toHaveBeenLastCalledWith("center");
    expect(button("Align centre").getAttribute("aria-pressed")).toBe("true");
    expect(button("Align left").getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button("Align centre"));
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(button("Align centre").getAttribute("aria-pressed")).toBe("false");
    unmount();

    function Controlled() {
      const [align, setAlign] = useState("left");
      return (
        <ToggleGroup aria-label="Alignment" value={align} onValueChange={setAlign} deselectable={false}>
          {items}
        </ToggleGroup>
      );
    }
    render(still(<Controlled />));
    fireEvent.click(button("Align left"));
    expect(button("Align left").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(button("Align centre"));
    expect(button("Align centre").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Slider", () => {
  it("one thumb: arrows step, Page keys take large steps, Home and End go to the ends", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<Slider label="Volume" defaultValue={40} format={(v) => `${v}%`} onValueChange={onValueChange} />));
    const thumb = screen.getByRole("slider", { name: "Volume" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("40");
    expect(thumb.getAttribute("aria-valuetext")).toBe("40%");
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("41");
    expect(onValueChange).toHaveBeenLastCalledWith(41);
    fireEvent.keyDown(thumb, { key: "ArrowDown" });
    fireEvent.keyDown(thumb, { key: "ArrowDown" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("39");
    fireEvent.keyDown(thumb, { key: "PageUp" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("49");
    fireEvent.keyDown(thumb, { key: "End" });
    expect(thumb.getAttribute("aria-valuetext")).toBe("100%");
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(thumb, { key: "Home" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("0");
    expect(await violations(container)).toEqual([]);
  });

  it("two thumbs keep their distance, and each one's limits follow the other", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(<Slider label="Price" min={0} max={200} step={10} minStepsBetweenThumbs={2} defaultValue={[40, 120]} format={(v) => `€${v}`} onValueChange={onValueChange} />),
    );
    const low = screen.getByRole("slider", { name: "Price, minimum" });
    const high = screen.getByRole("slider", { name: "Price, maximum" });
    expect(low.getAttribute("aria-valuemax")).toBe("100");
    expect(high.getAttribute("aria-valuemin")).toBe("60");
    fireEvent.keyDown(low, { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith([50, 120]);
    fireEvent.keyDown(low, { key: "End" });
    expect(low.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(low, { key: "ArrowRight" });
    expect(low.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(high, { key: "Home" });
    expect(high.getAttribute("aria-valuenow")).toBe("120");
    fireEvent.keyDown(high, { key: "End" });
    expect(high.getAttribute("aria-valuetext")).toBe("€200");
    expect(onValueChange).toHaveBeenLastCalledWith([100, 200]);
    expect(await violations(container)).toEqual([]);
  });

  it("shows the focus ring once the keyboard moves a thumb a pointer focused", () => {
    render(still(<Slider label="Volume" defaultValue={40} />));
    const thumb = screen.getByRole("slider", { name: "Volume" });
    act(() => thumb.focus({ focusVisible: false } as FocusOptions));
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.hasAttribute("data-keyboard")).toBe(true);
    fireEvent.blur(thumb);
    expect(thumb.hasAttribute("data-keyboard")).toBe(false);
  });

  it("follows a controlled value", () => {
    function Controlled() {
      const [value, setValue] = useState(5);
      return <Slider aria-label="Distance" min={0} max={20} value={value} onValueChange={(next) => setValue(Math.min(next, 6))} />;
    }
    render(still(<Controlled />));
    const thumb = screen.getByRole("slider", { name: "Distance" });
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("6");
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("6");
  });
});

const KB = 1024;
const file = (name: string, size: number, type: string) => new File([new Uint8Array(size)], name, { type, lastModified: 1 });
const choose = (input: HTMLInputElement, files: File[]) =>
  act(async () => {
    fireEvent.change(input, { target: { files } });
  });

describe("File dropzone", () => {
  const input = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="file"]')!;

  it("adds chosen files to the list and says so", async () => {
    const onFilesAdd = vi.fn();
    const { container } = render(still(<FileDropzone label="Upload receipts" accept="image/*,.pdf" onFilesAdd={onFilesAdd} />));
    const trigger = screen.getByRole("button", { name: "Upload receipts" });
    expect(trigger.getAttribute("aria-describedby")).toBeTruthy();
    await choose(input(container), [file("March invoice.pdf", 240 * KB, "application/pdf"), file("Taxi.png", 12 * KB, "image/png")]);
    const list = screen.getByRole("list", { name: "Files" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(list.textContent).toContain("March invoice.pdf");
    expect(list.textContent).toContain("240 KB");
    expect(onFilesAdd).toHaveBeenCalledOnce();
    expect(onFilesAdd.mock.calls[0]![0]).toHaveLength(2);
    expect(screen.getByRole("status").textContent).toBe("2 files added.");
    expect(await violations(container)).toEqual([]);
  });

  it("refuses the wrong type, too large and too many, and says why", async () => {
    const onReject = vi.fn();
    const { container } = render(still(<FileDropzone label="Upload receipts" accept="image/*,.pdf" maxSize={100 * KB} maxFiles={2} onReject={onReject} />));
    await choose(input(container), [file("notes.txt", KB, "text/plain"), file("Scan.png", 300 * KB, "image/png"), file("a.png", KB, "image/png")]);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("notes.txt isn't an accepted file type.");
    expect(alert.textContent).toContain("Scan.png is larger than 100 KB.");
    expect(onReject.mock.calls[0]![0].map((r: { reason: string }) => r.reason)).toEqual(["type", "size"]);
    expect(screen.getByRole("button", { name: "Upload receipts" }).getAttribute("aria-describedby")).toContain(alert.id);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);

    await choose(input(container), [file("b.png", KB, "image/png"), file("c.png", KB, "image/png")]);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toContain("You can add up to 2 files.");
    expect(await violations(container)).toEqual([]);
  });

  it("removes a file and retries a failed one", async () => {
    const files: FileDropzoneFile[] = [
      { id: "a", name: "Hotel.pdf", size: 240 * KB, type: "application/pdf", status: "uploaded" },
      { id: "b", name: "Taxi.jpg", size: 1800 * KB, type: "image/jpeg", status: "failed", error: "Network connection lost" },
    ];
    const onFileRetry = vi.fn();
    const onFileRemove = vi.fn();
    const { container } = render(still(<FileDropzone defaultValue={files} onFileRetry={onFileRetry} onFileRemove={onFileRemove} />));
    expect(screen.getByText("Network connection lost")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Retry Taxi.jpg" }));
    expect(onFileRetry).toHaveBeenCalledWith(files[1]);
    expect(screen.getByRole("status").textContent).toBe("Retrying Taxi.jpg.");

    fireEvent.click(screen.getByRole("button", { name: "Remove Hotel.pdf" }));
    await wait(300);
    expect(onFileRemove).toHaveBeenCalledWith(files[0]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("status").textContent).toBe("Hotel.pdf removed.");
  });

  it("reads out status changes that arrive through a controlled value", () => {
    const queued: FileDropzoneFile[] = [{ id: "a", name: "Hotel.pdf", size: 240 * KB, status: "uploading", progress: 40 }];
    const { rerender } = render(still(<FileDropzone value={queued} />));
    expect(screen.getByRole("progressbar", { name: "Uploading Hotel.pdf" })).toBeTruthy();
    rerender(still(<FileDropzone value={[{ ...queued[0]!, status: "uploaded", progress: 100 }]} />));
    expect(screen.getByRole("status").textContent).toBe("Hotel.pdf uploaded.");
  });
});
