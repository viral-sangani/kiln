// The modal layers: Dialog, Alert dialog, Drawer, Bottom sheet and Command palette. Each opens from its trigger and
// from a controlled `open`, keeps Tab inside, closes on Escape (and the backdrop, where allowed), hands focus back,
// and passes axe while open. jsdom has no showModal(), so the dialogs fall back to the `open` attribute here.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AlertDialog, BottomSheet, Button, CommandPalette, Dialog, Drawer, Input, Popover, type CommandPaletteItem } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);

const press = async (key: string, init: KeyboardEventInit = {}, target: Element | null = document.activeElement) => {
  await act(async () => {
    fireEvent.keyDown(target ?? document.body, { key, ...init });
    fireEvent.keyUp(target ?? document.body, { key, ...init });
  });
};

const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
};

/** A press that starts and ends on the same spot, as a real click on the backdrop does. */
const clickOn = async (el: Element) => {
  await act(async () => {
    fireEvent.pointerDown(el);
    fireEvent.click(el);
  });
};

/** Waits until the layer has played its exit and left the DOM, not just closed. */
const gone = (role: string, name: string) =>
  waitFor(() => {
    expect(screen.queryByRole(role, { name })).toBeNull();
    const titled = [...document.querySelectorAll("dialog")].filter(
      (d) => d.getAttribute("aria-label") === name || document.getElementById(d.getAttribute("aria-labelledby") ?? "")?.textContent === name,
    );
    expect(titled).toEqual([]);
  });

/** The full-viewport layer that holds the panel: a press on it, and not on the panel, is a backdrop press. */
const backdropOf = (dialog: HTMLElement) => dialog.children[1] as HTMLElement;

function RenameDialog(props: { dismissOnBackdrop?: boolean; dismissOnEscape?: boolean }) {
  return (
    <Dialog
      {...props}
      trigger={<Button>Rename</Button>}
      title="Rename file"
      description="Names show in shared links."
      footer={({ close }) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={close}>Save</Button>
        </>
      )}
    >
      <Input label="File name" defaultValue="Quarterly plan.pdf" />
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens from its trigger, focuses the first field, and passes axe", async () => {
    still(<RenameDialog />);
    const trigger = screen.getByRole("button", { name: "Rename" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    await click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Rename file" });
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "File name" }));
    expect(screen.getByText("Names show in shared links.").id).toBe(dialog.getAttribute("aria-describedby"));
    expect(await violations()).toEqual([]);
  });

  it("closes on Escape and hands focus back to the trigger", async () => {
    still(<RenameDialog />);
    const trigger = screen.getByRole("button", { name: "Rename" });
    trigger.focus();
    await click(trigger);
    expect(document.documentElement.style.overflow).toBe("hidden");
    await press("Escape");
    await gone("dialog", "Rename file");
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("closes from inside through the footer's close", async () => {
    still(<RenameDialog />);
    const trigger = screen.getByRole("button", { name: "Rename" });
    trigger.focus();
    await click(trigger);
    await click(screen.getByRole("button", { name: "Save" }));
    await gone("dialog", "Rename file");
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps Tab inside: the last stop wraps to the first, and back", async () => {
    still(<RenameDialog />);
    await click(screen.getByRole("button", { name: "Rename" }));
    const field = screen.getByRole("textbox", { name: "File name" });
    const closeButton = screen.getByRole("button", { name: "Close" });
    closeButton.focus();
    await press("Tab");
    expect(document.activeElement).toBe(field);
    await press("Tab", { shiftKey: true });
    expect(document.activeElement).toBe(closeButton);
    // Between the ends, Tab is left to the browser.
    field.focus();
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    await act(async () => {
      field.dispatchEvent(tab);
    });
    expect(tab.defaultPrevented).toBe(false);
  });

  it("closes on a backdrop click, but not on a press that started on the panel", async () => {
    still(<RenameDialog />);
    await click(screen.getByRole("button", { name: "Rename" }));
    const dialog = screen.getByRole("dialog", { name: "Rename file" });
    const backdrop = backdropOf(dialog);
    // Selecting text from the panel out onto the backdrop.
    await act(async () => {
      fireEvent.pointerDown(screen.getByRole("textbox", { name: "File name" }));
      fireEvent.click(backdrop);
    });
    expect(screen.getByRole("dialog", { name: "Rename file" })).toBeTruthy();
    // A press on the panel itself.
    await clickOn(screen.getByText("Names show in shared links."));
    expect(screen.getByRole("dialog", { name: "Rename file" })).toBeTruthy();
    await clickOn(backdrop);
    await gone("dialog", "Rename file");
  });

  it("can turn off Escape and backdrop dismissal", async () => {
    still(<RenameDialog dismissOnBackdrop={false} dismissOnEscape={false} />);
    await click(screen.getByRole("button", { name: "Rename" }));
    const dialog = screen.getByRole("dialog", { name: "Rename file" });
    await clickOn(backdropOf(dialog));
    await press("Escape");
    expect(screen.getByRole("dialog", { name: "Rename file" })).toBe(dialog);
    await click(screen.getByRole("button", { name: "Cancel" }));
    await gone("dialog", "Rename file");
  });

  it("opens from a controlled `open` and reports closing through onOpenChange", async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Edit profile</Button>
          <Dialog
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
            title="Edit profile"
          >
            {({ close }) => <Button onClick={close}>Done</Button>}
          </Dialog>
        </>
      );
    }
    still(<Controlled />);
    const opener = screen.getByRole("button", { name: "Edit profile" });
    opener.focus();
    await click(opener);
    expect(screen.getByRole("dialog", { name: "Edit profile" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Done" }));
    expect(await violations()).toEqual([]);
    await press("Escape");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await gone("dialog", "Edit profile");
    expect(document.activeElement).toBe(opener);
    // Opening again mounts it beside the page again, not inside itself (it takes focus before its host is worked out).
    await click(opener);
    const again = screen.getByRole("dialog", { name: "Edit profile" });
    expect(again.parentElement).toBe(document.body);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Done" }));
  });

  it("puts focus on `initialFocus` when it opens", async () => {
    function WithInitialFocus() {
      const [ref] = useState(() => ({ current: null as HTMLButtonElement | null }));
      return (
        <Dialog trigger={<Button>Share</Button>} title="Share" initialFocus={ref}>
          <Input label="Link" defaultValue="https://example.com/doc" readOnly />
          <Button ref={(node) => void (ref.current = node)}>Copy link</Button>
        </Dialog>
      );
    }
    still(<WithInitialFocus />);
    await click(screen.getByRole("button", { name: "Share" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy link" }));
  });

  it("stacks: Escape closes only the top dialog, and focus returns inside the one below", async () => {
    still(
      <Dialog trigger={<Button>Settings</Button>} title="Settings">
        <Dialog trigger={<Button>Delete workspace</Button>} title="Delete workspace">
          <p>This can't be undone.</p>
        </Dialog>
      </Dialog>,
    );
    await click(screen.getByRole("button", { name: "Settings" }));
    const outer = screen.getByRole("dialog", { name: "Settings" });
    const inner = within(outer).getByRole("button", { name: "Delete workspace" });
    inner.focus();
    await click(inner);
    const top = screen.getByRole("dialog", { name: "Delete workspace" });
    // The nested dialog mounts inside the one that holds its trigger, so it stays interactive there.
    expect(outer.contains(top)).toBe(true);
    expect(document.activeElement).toBe(within(top).getByRole("button", { name: "Close" }));
    await press("Escape");
    await gone("dialog", "Delete workspace");
    expect(screen.getByRole("dialog", { name: "Settings" })).toBe(outer);
    expect(document.activeElement).toBe(inner);
    expect(document.documentElement.style.overflow).toBe("hidden");
    await press("Escape");
    await gone("dialog", "Settings");
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("mounts a portalled Popover inside the open dialog, and Escape closes only the Popover", async () => {
    still(
      <Dialog trigger={<Button>Invite people</Button>} title="Invite people">
        <Popover portal title="Link expiry" trigger={<Button>Change expiry</Button>}>
          <p>Links expire after 7 days.</p>
        </Popover>
      </Dialog>,
    );
    await click(screen.getByRole("button", { name: "Invite people" }));
    const dialog = screen.getByRole("dialog", { name: "Invite people" });
    const opener = screen.getByRole("button", { name: "Change expiry" });
    await click(opener);
    const text = await screen.findByText("Links expire after 7 days.");
    expect(dialog.contains(text)).toBe(true);
    expect(await violations()).toEqual([]);
    await press("Escape");
    await waitFor(() => expect(screen.queryByText("Links expire after 7 days.")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Invite people" })).toBe(dialog);
  });
});

describe("Dialog with views", () => {
  function PrintRequest({ onViewChange }: { onViewChange?: (view: string) => void }) {
    return (
      <Dialog
        trigger={<Button>Request a print</Button>}
        defaultView="size"
        onViewChange={onViewChange}
        title={({ view }) => (view === "size" ? "Choose a size" : "Confirm the request")}
      >
        {({ view, setView, close }) =>
          view === "size" ? (
            <Button onClick={() => setView("confirm")}>Continue with A3</Button>
          ) : (
            <div className="grid gap-3">
              <Button variant="secondary" onClick={() => setView("size")}>
                Back
              </Button>
              <Button onClick={close}>Send request</Button>
            </div>
          )
        }
      </Dialog>
    );
  }

  it("moves between views, renaming itself and handing focus to the new view, then starts over when it opens again", async () => {
    const onViewChange = vi.fn();
    still(<PrintRequest onViewChange={onViewChange} />);
    const trigger = screen.getByRole("button", { name: "Request a print" });
    trigger.focus();
    await click(trigger);
    expect(screen.getByRole("dialog", { name: "Choose a size" })).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Continue with A3" })));
    await click(screen.getByRole("button", { name: "Continue with A3" }));
    expect(onViewChange).toHaveBeenLastCalledWith("confirm");
    const dialog = await screen.findByRole("dialog", { name: "Confirm the request" });
    await waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Back" })));
    expect(await violations()).toEqual([]);
    await press("Escape");
    await gone("dialog", "Confirm the request");
    expect(document.activeElement).toBe(trigger);
    await click(trigger);
    expect(screen.getByRole("dialog", { name: "Choose a size" })).toBeTruthy();
  });

  it("follows a controlled view", async () => {
    still(
      <Dialog defaultOpen view="done" title={({ view }) => (view === "done" ? "Request sent" : "Choose a size")}>
        {({ view }) => <p>{view === "done" ? "We'll email you when the print is ready." : "Pick a size."}</p>}
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Request sent" })).toBeTruthy();
    expect(screen.getByText("We'll email you when the print is ready.")).toBeTruthy();
  });

  it('with entrance="unfold", reveals the panel with a clip', async () => {
    render(
      <Dialog defaultOpen entrance="unfold" title="Plate 1912-041">
        <p>Harbour at dawn.</p>
      </Dialog>,
    );
    const panel = screen.getByRole("heading", { name: "Plate 1912-041" }).closest("header")!.parentElement!;
    expect(panel.style.clipPath).toContain("inset(");
  });
});

describe("Alert dialog", () => {
  it("opens as an alertdialog with focus on the least destructive action, and ignores the backdrop", async () => {
    still(
      <AlertDialog
        trigger={<Button variant="destructive">Delete project</Button>}
        tone="danger"
        title="Delete this project?"
        description="Its files and history go for good."
        confirmLabel="Delete"
      />,
    );
    const trigger = screen.getByRole("button", { name: "Delete project" });
    trigger.focus();
    await click(trigger);
    const dialog = screen.getByRole("alertdialog", { name: "Delete this project?" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
    expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
    expect(await violations()).toEqual([]);
    await clickOn(backdropOf(dialog));
    expect(screen.getByRole("alertdialog", { name: "Delete this project?" })).toBe(dialog);
    await press("Escape");
    await gone("alertdialog", "Delete this project?");
    expect(document.activeElement).toBe(trigger);
  });

  it("waits on an async confirm with a pending state, then closes", async () => {
    let finish = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    still(<AlertDialog trigger={<Button>Archive</Button>} title="Archive this board?" confirmLabel="Archive board" onConfirm={onConfirm} />);
    await click(screen.getByRole("button", { name: "Archive" }));
    const dialog = screen.getByRole("alertdialog", { name: "Archive this board?" });
    await click(screen.getByRole("button", { name: "Archive board" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(dialog.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(true);
    // Escape can't walk away from a request in flight.
    await press("Escape", {}, dialog);
    expect(screen.getByRole("alertdialog", { name: "Archive this board?" })).toBe(dialog);
    expect(await violations()).toEqual([]);
    await act(async () => finish());
    await gone("alertdialog", "Archive this board?");
  });

  it("stays open when the confirm fails, so it can be tried again", async () => {
    const onConfirm = vi.fn(() => Promise.reject(new Error("Network")));
    still(<AlertDialog defaultOpen title="Leave the team?" confirmLabel="Leave" onConfirm={onConfirm} />);
    await click(screen.getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(false));
    expect(screen.getByRole("alertdialog", { name: "Leave the team?" })).toBeTruthy();
  });

  it("calls onCancel and closes from Cancel", async () => {
    const onCancel = vi.fn();
    still(<AlertDialog defaultOpen title="Discard draft?" confirmLabel="Discard" onCancel={onCancel} />);
    await click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await gone("alertdialog", "Discard draft?");
  });
});

describe("Drawer", () => {
  it("opens from its trigger, keeps Tab inside, closes on Escape and the backdrop", async () => {
    still(
      <Drawer trigger={<Button>Order details</Button>} title="Order #1042" description="Placed today" footer={<Button>Refund</Button>}>
        <p>Two items.</p>
      </Drawer>,
    );
    const trigger = screen.getByRole("button", { name: "Order details" });
    trigger.focus();
    await click(trigger);
    const drawer = screen.getByRole("dialog", { name: "Order #1042" });
    expect(document.activeElement).toBe(within(drawer).getByRole("button", { name: "Refund" }));
    expect(await violations()).toEqual([]);
    screen.getByRole("button", { name: "Close" }).focus();
    await press("Tab");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Refund" }));
    await press("Escape");
    await gone("dialog", "Order #1042");
    expect(document.activeElement).toBe(trigger);

    await click(trigger);
    await clickOn(backdropOf(screen.getByRole("dialog", { name: "Order #1042" })));
    await gone("dialog", "Order #1042");
  });

  it("opens controlled from any side", async () => {
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Filters</Button>
          <Drawer side="left" open={open} onOpenChange={setOpen} title="Filters">
            {({ close }) => <Button onClick={close}>Apply</Button>}
          </Drawer>
        </>
      );
    }
    still(<Controlled />);
    await click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog", { name: "Filters" })).toBeTruthy();
    expect(await violations()).toEqual([]);
    await click(screen.getByRole("button", { name: "Apply" }));
    await gone("dialog", "Filters");
  });

  it("springs back when a drag asks to close and the parent keeps it open", async () => {
    function Kept() {
      const [asks, setAsks] = useState(0);
      return (
        <>
          <output>{asks}</output>
          <Drawer open onOpenChange={() => setAsks((n) => n + 1)} side="right" title="Box 14">
            <p>Glass plates, 1908 to 1915.</p>
          </Drawer>
        </>
      );
    }
    render(<Kept />); // with motion: the drag is a Motion pan
    await act(() => new Promise<void>((r) => setTimeout(r, 500)));
    const header = screen.getByRole("heading", { name: "Box 14" }).parentElement!;
    const pointer = (type: string, x: number, target: Element | Window) =>
      fireEvent(target, new PointerEvent(type, { bubbles: true, clientX: x, clientY: 10, pointerId: 1, isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, pointerType: "mouse" }));
    await act(async () => {
      pointer("pointerdown", 100, header);
    });
    for (let i = 1; i <= 10; i++) {
      await act(async () => {
        pointer("pointermove", 100 + i * 40, window);
        await new Promise((r) => setTimeout(r, 16));
      });
    }
    await act(async () => {
      pointer("pointerup", 500, window);
    });
    await waitFor(() => expect(document.querySelector("output")?.textContent).toBe("1"), { timeout: 5000 });
    // Without the spring back it would stay 400 px out, gone, over a page that is still inert.
    await waitFor(() => expect(header.parentElement!.style.transform).toMatch(/^(none|translateX\(0px\))$/), { timeout: 3000 });
    expect(screen.getByRole("dialog", { name: "Box 14" })).toBeTruthy();
  });
});

describe("Bottom sheet", () => {
  it("opens from its trigger, steps snap points from the handle, and closes on Escape", async () => {
    const onSnapChange = vi.fn();
    still(
      <BottomSheet trigger={<Button>Filters</Button>} title="Filters" snapPoints={[0.4, 0.9]} onSnapChange={onSnapChange}>
        <p>Price, rooms and amenities.</p>
      </BottomSheet>,
    );
    const trigger = screen.getByRole("button", { name: "Filters" });
    trigger.focus();
    await click(trigger);
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(sheet.hasAttribute("open")).toBe(true);
    expect(await violations()).toEqual([]);
    const handle = screen.getByRole("button", { name: "Resize sheet" });
    expect(handle.getAttribute("aria-expanded")).toBe("false");
    handle.focus();
    await press("ArrowUp");
    expect(onSnapChange).toHaveBeenLastCalledWith(1);
    await waitFor(() => expect(handle.getAttribute("aria-expanded")).toBe("true"));
    await press("ArrowDown");
    expect(onSnapChange).toHaveBeenLastCalledWith(0);
    await press("Escape");
    await gone("dialog", "Filters");
    expect(document.activeElement).toBe(trigger);
  });

  it("opens controlled and closes from its close button and the backdrop", async () => {
    function Controlled() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Share</Button>
          <BottomSheet open={open} onOpenChange={setOpen} title="Share">
            <p>Copy the link or send it.</p>
          </BottomSheet>
        </>
      );
    }
    still(<Controlled />);
    const sheet = screen.getByRole("dialog", { name: "Share" });
    await click(within(sheet).getByRole("button", { name: "Close" }));
    await gone("dialog", "Share");
    await click(screen.getByRole("button", { name: "Share" }));
    // The scrim behind the sheet is the backdrop.
    const scrim = screen.getByRole("dialog", { name: "Share" }).querySelector("[aria-hidden]") as HTMLElement;
    await clickOn(scrim);
    await gone("dialog", "Share");
  });
});

const COMMANDS: CommandPaletteItem[] = [
  { id: "new", label: "New project", group: "Projects", shortcut: ["⌘", "N"], keywords: ["create"] },
  { id: "archive", label: "Archive project", group: "Projects", disabled: true },
  { id: "settings", label: "Open settings", group: "Navigation", description: "Profile, billing and keys" },
  {
    id: "theme",
    label: "Change theme",
    group: "Preferences",
    items: [
      { id: "light", label: "Light" },
      { id: "dark", label: "Dark" },
    ],
  },
];

describe("Command palette", () => {
  it("opens with Ctrl K, filters as you type, and runs a command with the arrows and Enter", async () => {
    const onSelect = vi.fn();
    const onNew = vi.fn();
    const items = COMMANDS.map((item) => (item.id === "new" ? { ...item, onSelect: onNew } : item));
    still(<CommandPalette items={items} onSelect={onSelect} trigger={<Button>Commands</Button>} />);
    const trigger = screen.getByRole("button", { name: "Commands" });
    trigger.focus();
    await press("k", { ctrlKey: true }, document.body);
    const palette = screen.getByRole("dialog", { name: "Command palette" });
    const input = within(palette).getByRole("combobox", { name: "Search commands" });
    expect(document.activeElement).toBe(input);
    expect(within(palette).getAllByRole("option")).toHaveLength(4);
    expect(await violations()).toEqual([]);

    await act(async () => {
      fireEvent.change(input, { target: { value: "proj" } });
    });
    const options = within(palette).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([expect.stringContaining("New project"), expect.stringContaining("Archive project")]);
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0]!.id);
    expect(options[1]!.getAttribute("aria-disabled")).toBe("true");
    // The disabled command is skipped.
    await press("ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0]!.id);
    await press("Enter");
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "new" }));
    await gone("dialog", "Command palette");
    expect(document.activeElement).toBe(trigger);
  });

  it("shows the empty message outside the listbox", async () => {
    still(<CommandPalette items={COMMANDS} defaultOpen />);
    const palette = screen.getByRole("dialog", { name: "Command palette" });
    const input = within(palette).getByRole("combobox");
    await act(async () => {
      fireEvent.change(input, { target: { value: "zzz" } });
    });
    const list = within(palette).getByRole("listbox");
    expect(within(list).queryAllByRole("option")).toHaveLength(0);
    expect(list.textContent).toBe("");
    expect(screen.getByText("No results for “zzz”")).toBeTruthy();
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    expect(await violations()).toEqual([]);
    // Escape clears the search before it closes the palette.
    await press("Escape");
    expect((input as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("dialog", { name: "Command palette" })).toBe(palette);
    await press("Escape");
    await gone("dialog", "Command palette");
  });

  it("lists recent commands first, and opens nested pages", async () => {
    const onSelect = vi.fn();
    still(<CommandPalette items={COMMANDS} defaultOpen defaultRecent={["dark"]} onSelect={onSelect} />);
    const palette = screen.getByRole("dialog", { name: "Command palette" });
    const recent = within(palette).getByRole("group", { name: "Recent" });
    expect(within(recent).getByRole("option").textContent).toContain("Dark");
    await click(within(palette).getByRole("option", { name: /Change theme/ }));
    const input = within(palette).getByRole("combobox", { name: "Search Change theme" });
    expect(within(palette).getAllByRole("option").map((o) => o.textContent)).toEqual(["Light", "Dark"]);
    expect(await violations()).toEqual([]);
    // Backspace on an empty search goes back up.
    await press("Backspace", {}, input);
    expect(within(palette).getByRole("combobox", { name: "Search commands" })).toBeTruthy();
    await click(within(palette).getByRole("option", { name: /Change theme/ }));
    await click(within(palette).getByRole("option", { name: "Light" }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "light" }));
    await gone("dialog", "Command palette");
  });

  it("opens controlled, and Ctrl K closes it again", async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Search</Button>
          <CommandPalette
            items={COMMANDS}
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
          />
        </>
      );
    }
    still(<Controlled />);
    await click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getByRole("dialog", { name: "Command palette" })).toBeTruthy();
    await press("k", { metaKey: true });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await gone("dialog", "Command palette");
  });
});

describe("Labels and native props", () => {
  it("Dialog, Drawer and BottomSheet name their close button from labels", async () => {
    const { unmount } = still(
      <>
        <Dialog trigger={<Button>Caption</Button>} title="Edit caption" labels={{ close: "Fermer la légende" }}>
          <p>Harbour at dawn</p>
        </Dialog>
        <Drawer trigger={<Button>Details</Button>} title="Plate details" labels={{ close: "Fermer les détails" }}>
          <p>1912-041</p>
        </Drawer>
      </>,
    );
    await click(screen.getByRole("button", { name: "Caption" }));
    expect(within(screen.getByRole("dialog", { name: "Edit caption" })).getByRole("button", { name: "Fermer la légende" })).toBeTruthy();
    await press("Escape");
    await click(screen.getByRole("button", { name: "Details" }));
    expect(within(screen.getByRole("dialog", { name: "Plate details" })).getByRole("button", { name: "Fermer les détails" })).toBeTruthy();
    unmount();
  });

  it("BottomSheet names its handle and close button and announces stops from labels", async () => {
    still(
      <BottomSheet
        trigger={<Button>Filters</Button>}
        title="Filters"
        snapPoints={[0.4, 0.9]}
        labels={{ close: "Fermer", handle: "Redimensionner", expanded: "Feuille agrandie", collapsed: "Feuille réduite", at: (n) => `Feuille à ${n} %` }}
      >
        <p>Decade, photographer, place.</p>
      </BottomSheet>,
    );
    await click(screen.getByRole("button", { name: "Filters" }));
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(within(sheet).getByRole("button", { name: "Fermer" })).toBeTruthy();
    const handle = within(sheet).getByRole("button", { name: "Redimensionner" });
    handle.focus();
    await press("ArrowUp", {}, handle);
    await waitFor(() => expect(sheet.textContent).toContain("Feuille agrandie"));
  });

  it("AlertDialog passes native props and a ref to its dialog", async () => {
    let node: HTMLDialogElement | null = null;
    still(
      <AlertDialog
        ref={(el) => {
          node = el;
        }}
        data-part="withdraw"
        trigger={<Button variant="destructive">Withdraw loan</Button>}
        tone="danger"
        title="Withdraw this loan?"
        description="The lender is told at once."
        confirmLabel="Withdraw"
      />,
    );
    await click(screen.getByRole("button", { name: "Withdraw loan" }));
    const dialog = screen.getByRole("alertdialog", { name: "Withdraw this loan?" });
    expect(dialog.closest("[data-part='withdraw']")).not.toBeNull();
    expect(node).not.toBeNull();
    expect((node as HTMLDialogElement | null)?.dataset.part).toBe("withdraw");
  });

  it("CommandPalette writes its own words from labels", async () => {
    still(<CommandPalette items={COMMANDS} trigger={<Button>Commands</Button>} labels={{ close: "Fermer la palette", commands: "Commandes" }} />);
    await click(screen.getByRole("button", { name: "Commands" }));
    const palette = screen.getByRole("dialog", { name: "Command palette" });
    expect(within(palette).getByRole("button", { name: "Fermer la palette" })).toBeTruthy();
    expect(within(palette).getByRole("listbox", { name: "Commandes" })).toBeTruthy();
  });
});
