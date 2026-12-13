// The gesture and morphing components: their roles and names, the keyboard paths that stand in for each gesture,
// controlled and uncontrolled state, and axe on the states the mount test never reaches.
import { useState, type ReactNode } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { describe, expect, it, vi } from "vitest";
import {
  ActionBar,
  BloomMenu,
  BounceNav,
  Dock,
  DockItem,
  DockSeparator,
  DynamicIsland,
  DynamicIslandView,
  ExpandableTabs,
  MorphingSearch,
  MorphingTabs,
  OverflowActions,
  PreviewRail,
  PullToRefresh,
  SwipeActions,
  SwipeActionsRow,
} from "@kiln/ui/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const key = (el: Element, k: string, init: Partial<KeyboardEventInit> = {}) => act(async () => void fireEvent.keyDown(el, { key: k, ...init }));
const click = (el: Element) => act(async () => void fireEvent.click(el));

describe("Swipe actions", () => {
  const row = (onArchive = () => {}, onRead = () => {}) => (
    <SwipeActionsRow
      key="a"
      value="a"
      label="Invoice ready"
      leading={[{ id: "read", label: "Mark read", icon: <i />, keepRow: true, onSelect: onRead }]}
      trailing={[{ id: "archive", label: "Archive", icon: <i />, tone: "success", onSelect: onArchive }]}
    >
      <p>Invoice ready</p>
    </SwipeActionsRow>
  );

  it("names the list and gives every row a menu with the same actions", async () => {
    const onArchive = vi.fn();
    const { container } = still(<SwipeActions aria-label="Inbox">{row(onArchive)}</SwipeActions>);
    expect(screen.getByRole("list", { name: "Inbox" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    const more = screen.getByRole("button", { name: "More actions for Invoice ready" });
    await click(more);
    const menu = await screen.findByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((el) => el.textContent)).toEqual(["Mark read", "Archive"]);
    expect(await violations(container)).toEqual([]);
    await click(within(menu).getByRole("menuitem", { name: "Archive" }));
    expect(onArchive).toHaveBeenCalledTimes(1);
  });

  it("keeps the revealed action buttons out of the tab order and the accessibility tree", () => {
    still(
      <SwipeActions aria-label="Inbox" defaultValue={{ row: "a", side: "trailing" }}>
        {row()}
      </SwipeActions>,
    );
    expect(screen.queryByRole("button", { name: "Archive" })).toBeNull();
  });

  it("closes the open row on Escape and claims the key", () => {
    const onValueChange = vi.fn();
    still(
      <SwipeActions aria-label="Inbox" defaultValue={{ row: "a", side: "trailing" }} onValueChange={onValueChange}>
        {row()}
      </SwipeActions>,
    );
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => void document.body.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it("follows a controlled open row", () => {
    function Controlled() {
      const [open, setOpen] = useState<{ row: string; side: "leading" | "trailing" } | null>({ row: "a", side: "leading" });
      return (
        <>
          <p data-testid="open">{open ? `${open.row}:${open.side}` : "none"}</p>
          <SwipeActions aria-label="Inbox" value={open} onValueChange={setOpen}>
            {row()}
          </SwipeActions>
        </>
      );
    }
    still(<Controlled />);
    expect(screen.getByTestId("open").textContent).toBe("a:leading");
    act(() => void document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(screen.getByTestId("open").textContent).toBe("none");
  });
});

describe("Pull to refresh", () => {
  it("refreshes from its keyboard button and announces the result", async () => {
    let finish = () => {};
    const onRefresh = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const onStatusChange = vi.fn();
    const { container } = still(
      <PullToRefresh onRefresh={onRefresh} onStatusChange={onStatusChange} aria-label="Team activity" className="h-60">
        <p>Feed</p>
      </PullToRefresh>,
    );
    expect(screen.getByRole("region", { name: "Team activity" })).toBeTruthy();
    const button = screen.getByRole("button", { name: "Refresh" });
    await click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("Refreshing");
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(onStatusChange).toHaveBeenCalledWith("refreshing");
    expect(await violations(container)).toEqual([]);
    await act(async () => finish());
    expect(screen.getByRole("status").textContent).toBe("Up to date");
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });

  it("shows a refresh the caller runs through `refreshing`", () => {
    const { rerender } = still(
      <PullToRefresh onRefresh={() => {}} refreshing aria-label="Feed">
        <p>Feed</p>
      </PullToRefresh>,
    );
    expect(screen.getByRole("status").textContent).toBe("Refreshing");
    rerender(
      <MotionConfig reducedMotion="always">
        <PullToRefresh onRefresh={() => {}} refreshing={false} aria-label="Feed">
          <p>Feed</p>
        </PullToRefresh>
      </MotionConfig>,
    );
    expect(screen.getByRole("status").textContent).toBe("Up to date");
  });
});

describe("Dynamic island", () => {
  const island = (view: string | null) => (
    <MotionConfig reducedMotion="always">
      <DynamicIsland view={view} compact={<span>Recording</span>}>
        <DynamicIslandView id="call">On a call with Rosa</DynamicIslandView>
        <DynamicIslandView id="timer">Timer 07:45</DynamicIslandView>
      </DynamicIsland>
    </MotionConfig>
  );

  it("shows the compact pill, then the view it is given, in a live region", async () => {
    const { rerender } = render(island(null));
    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Recording");
    rerender(island("call"));
    expect(await screen.findByText("On a call with Rosa")).toBeTruthy();
    rerender(island("timer"));
    expect(await screen.findByText("Timer 07:45")).toBeTruthy();
  });

  it("turns the live region off for a view that holds a form", () => {
    still(
      <DynamicIsland live={false} view="call">
        <DynamicIslandView id="call">Call</DynamicIslandView>
      </DynamicIsland>,
    );
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("Action bar", () => {
  const items = [
    { id: "reply", label: "Reply", icon: <i />, shortcut: ["R"] },
    { id: "forward", label: "Forward", icon: <i />, disabled: true },
    { id: "archive", label: "Archive", icon: <i /> },
  ];

  it("is a toolbar with one tab stop, arrow keys between buttons, and names that never hide", async () => {
    const onAction = vi.fn();
    const { container } = still(<ActionBar aria-label="Email actions" items={items} onAction={onAction} />);
    const bar = screen.getByRole("toolbar", { name: "Email actions" });
    const [reply, forward, archive] = within(bar).getAllByRole("button");
    expect([reply, forward, archive].map((b) => b!.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    expect(reply!.getAttribute("aria-keyshortcuts")).toBe("R");
    expect(screen.getByRole("button", { name: /Archive/ })).toBe(archive);
    act(() => reply!.focus());
    await key(reply!, "ArrowRight");
    expect(document.activeElement).toBe(archive);
    await key(archive!, "Home");
    expect(document.activeElement).toBe(reply);
    await click(archive!);
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ id: "archive" }));
    expect(await violations(container)).toEqual([]);
  });

  it("folds on Escape, controlled or not", async () => {
    const onExpandedChange = vi.fn();
    still(<ActionBar aria-label="Email actions" items={items} defaultExpanded onExpandedChange={onExpandedChange} />);
    const reply = screen.getAllByRole("button")[0]!;
    await key(reply, "Escape");
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it("marks the active action with aria-pressed only when there is one", () => {
    still(<ActionBar aria-label="View" items={items} activeId="archive" />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "true"]);
  });
});

describe("Overflow actions", () => {
  const primary = [{ id: "share", label: "Share" }];
  const more = [
    { id: "duplicate", label: "Duplicate" },
    { id: "export", label: "Export" },
  ];

  it("slides its extras out of the toggle and folds them on Escape, with focus on the toggle", async () => {
    const onAction = vi.fn();
    const { container } = still(<OverflowActions aria-label="Document actions" primaryActions={primary} overflowActions={more} onAction={onAction} />);
    expect(screen.getByRole("group", { name: "Document actions" })).toBeTruthy();
    const toggle = screen.getByRole("button", { name: "More actions" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Duplicate" })).toBeNull();
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toBeTruthy();
    const duplicate = screen.getByRole("button", { name: "Duplicate" });
    expect(await violations(container)).toEqual([]);
    await click(duplicate);
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ id: "duplicate" }));
    act(() => duplicate.focus());
    await key(duplicate, "Escape");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("follows a controlled `expanded`", () => {
    const onExpandedChange = vi.fn();
    still(<OverflowActions aria-label="Document actions" primaryActions={primary} overflowActions={more} expanded onExpandedChange={onExpandedChange} />);
    expect(screen.getByRole("button", { name: "Export" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    expect(onExpandedChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("button", { name: "Export" })).toBeTruthy();
  });
});

describe("Expandable tabs", () => {
  const items = [
    { id: "home", label: "Home", icon: <i />, content: <p>Good morning</p> },
    { id: "search", label: "Search", icon: <i />, content: <p>Recent searches</p> },
    { id: "alerts", label: "Alerts", icon: <i />, content: <p>Two alerts</p>, disabled: true },
  ];

  it("opens a tab's panel, closes it on a second press, and moves focus with the arrows", async () => {
    const { container } = still(<ExpandableTabs aria-label="App sections" items={items} />);
    const list = screen.getByRole("tablist", { name: "App sections" });
    const [home, search] = within(list).getAllByRole("tab");
    expect(home!.getAttribute("aria-selected")).toBe("false");
    expect(screen.queryByRole("tabpanel")).toBeNull();
    await click(home!);
    expect(home!.getAttribute("aria-selected")).toBe("true");
    const panel = screen.getByRole("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(home!.id);
    expect(panel.textContent).toBe("Good morning");
    expect(await violations(container)).toEqual([]);
    act(() => home!.focus());
    await key(home!, "ArrowRight");
    expect(document.activeElement).toBe(search);
    // Manual activation: arrows move focus, Enter or a press picks.
    expect(home!.getAttribute("aria-selected")).toBe("true");
    await click(home!);
    expect(screen.queryByRole("tabpanel")).toBeNull();
  });

  it("closes on Escape and returns focus to the tab", async () => {
    const onValueChange = vi.fn();
    still(<ExpandableTabs items={items} defaultValue="search" onValueChange={onValueChange} />);
    const panel = screen.getByRole("tabpanel");
    act(() => panel.focus());
    await key(panel, "Escape");
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Search" }));
  });
});

describe("Morphing tabs", () => {
  const items = [
    { id: "overview", label: "Overview", content: <p>Overview panel</p> },
    { id: "reports", label: "Reports", content: <p>Reports panel</p> },
    { id: "team", label: "Team", content: <p>Team panel</p> },
  ];

  it("selects with the arrows, reorders with Alt+Arrow and closes with Delete", async () => {
    const onOrderChange = vi.fn();
    const onClose = vi.fn();
    const { container } = still(<MorphingTabs aria-label="Workspace" items={items} onOrderChange={onOrderChange} onClose={onClose} />);
    const tabs = within(screen.getByRole("tablist", { name: "Workspace" })).getAllByRole("tab");
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(screen.getByRole("tabpanel").textContent).toBe("Overview panel");
    expect(await violations(container)).toEqual([]);
    act(() => tabs[0]!.focus());
    await key(tabs[0]!, "ArrowRight");
    expect(screen.getByRole("tab", { name: /Reports/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toBe("Reports panel");
    await key(screen.getByRole("tab", { name: /Reports/ }), "ArrowRight", { altKey: true });
    expect(onOrderChange).toHaveBeenLastCalledWith(["overview", "team", "reports"]);
    await key(screen.getByRole("tab", { name: /Reports/ }), "Delete");
    expect(onClose).toHaveBeenCalledWith("reports");
  });

  it("keeps a controlled value and order", async () => {
    const onValueChange = vi.fn();
    still(<MorphingTabs aria-label="Workspace" items={items} value="team" order={["team", "overview", "reports"]} onValueChange={onValueChange} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["Team", "Overview", "Reports"]);
    expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
    await click(tabs[2]!);
    expect(onValueChange).toHaveBeenCalledWith("reports");
    expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
  });
});

describe("Morphing search", () => {
  const results = [
    { id: "invoices", title: "Invoices", description: "Sent and paid", keywords: ["billing"] },
    { id: "calendar", title: "Calendar", description: "Meetings" },
  ];

  it("picks a result from the keyboard, matching on keywords too", async () => {
    const onSelect = vi.fn();
    const { container } = still(<MorphingSearch results={results} onSelect={onSelect} label="Jump to a page" />);
    const box = screen.getByRole("combobox", { name: "Jump to a page" });
    expect(box.getAttribute("aria-expanded")).toBe("false");
    await act(async () => void fireEvent.focus(box));
    expect(box.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
    await act(async () => void fireEvent.change(box, { target: { value: "bill" } }));
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["InvoicesSent and paid"]);
    expect(box.getAttribute("aria-activedescendant")).toBe(options[0]!.id);
    await key(box, "Enter");
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "invoices" }));
    expect(box.getAttribute("aria-expanded")).toBe("false");
  });

  it("says when nothing matches, outside the listbox", async () => {
    still(<MorphingSearch results={results} label="Jump to a page" />);
    const box = screen.getByRole("combobox");
    await act(async () => void fireEvent.focus(box));
    await act(async () => void fireEvent.change(box, { target: { value: "zzz" } }));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByText("No results")).toBeTruthy();
  });

  it("clears the text, then closes, one Escape at a time", async () => {
    still(<MorphingSearch results={results} label="Jump to a page" />);
    const box = screen.getByRole("combobox") as HTMLInputElement;
    await act(async () => void fireEvent.focus(box));
    await act(async () => void fireEvent.change(box, { target: { value: "cal" } }));
    await key(box, "Escape");
    expect(box.value).toBe("");
    expect(box.getAttribute("aria-expanded")).toBe("true");
    await key(box, "Escape");
    expect(box.getAttribute("aria-expanded")).toBe("false");
  });

  it("turns terms into chips, and Backspace marks the last before removing it", async () => {
    const onChipsChange = vi.fn();
    const { container } = still(<MorphingSearch suggestions={["Paid", "Pending"]} defaultChips={["Refunded"]} onChipsChange={onChipsChange} placeholder="Filter orders" name="status" />);
    const box = screen.getByRole("combobox", { name: "Filter orders" }) as HTMLInputElement;
    await act(async () => void fireEvent.focus(box));
    await act(async () => void fireEvent.change(box, { target: { value: "pa" } }));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["pa", "Paid"]);
    await key(box, "ArrowDown");
    await key(box, "Enter");
    expect(onChipsChange).toHaveBeenLastCalledWith(["Refunded", "Paid"]);
    expect(screen.getByRole("button", { name: "Remove filter Paid" })).toBeTruthy();
    expect(container.querySelectorAll('input[type="hidden"][name="status"]')).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
    box.setSelectionRange(0, 0);
    await key(box, "Backspace");
    expect(onChipsChange).toHaveBeenCalledTimes(1);
    await key(box, "Backspace");
    expect(onChipsChange).toHaveBeenLastCalledWith(["Refunded"]);
  });

  it("focuses from its single-key shortcut, but not while typing elsewhere", async () => {
    still(
      <>
        <input aria-label="Other field" />
        <MorphingSearch results={results} label="Jump to a page" shortcut="/" />
      </>,
    );
    const box = screen.getByRole("combobox");
    expect(box.getAttribute("aria-keyshortcuts")).toBe("/");
    await key(screen.getByRole("textbox", { name: "Other field" }), "/");
    expect(document.activeElement).not.toBe(box);
    await key(document.body, "/");
    expect(document.activeElement).toBe(box);
  });
});

describe("Dock", () => {
  it("names its items, marks the current one and moves along with the arrows", async () => {
    const { container } = still(
      <Dock aria-label="Apps">
        <DockItem label="Home" active>
          <i />
        </DockItem>
        <DockItem label="Inbox" disabled>
          <i />
        </DockItem>
        <DockSeparator />
        <DockItem label="Calendar" href="/calendar">
          <i />
        </DockItem>
      </Dock>,
    );
    const nav = screen.getByRole("navigation", { name: "Apps" });
    const home = within(nav).getByRole("button", { name: "Home" });
    const calendar = within(nav).getByRole("link", { name: "Calendar" });
    expect(home.getAttribute("aria-current")).toBe("true");
    expect(calendar.getAttribute("aria-current")).toBeNull();
    act(() => home.focus());
    await key(home, "ArrowRight");
    expect(document.activeElement).toBe(calendar);
    await key(calendar, "Home");
    expect(document.activeElement).toBe(home);
    expect(await violations(container)).toEqual([]);
  });

  it("uses aria-current=page for the current link", () => {
    still(
      <Dock>
        <DockItem label="Calendar" href="/calendar" active>
          <i />
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("link", { name: "Calendar" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("navigation", { name: "Dock" })).toBeTruthy();
  });
});

describe("Preview rail", () => {
  const items = [
    { id: "intro", label: "Introduction", description: "What it does" },
    { id: "install", label: "Installation", description: "Add the package" },
    { id: "faq", label: "FAQ", href: "#faq" },
  ];

  it("names each tick, describes it, and marks the current one", async () => {
    const onValueChange = vi.fn();
    const onItemSelect = vi.fn();
    const { container } = still(<PreviewRail aria-label="Guide sections" items={items} onValueChange={onValueChange} onItemSelect={onItemSelect} />);
    const nav = screen.getByRole("navigation", { name: "Guide sections" });
    const intro = within(nav).getByRole("button", { name: "Introduction" });
    const install = within(nav).getByRole("button", { name: "Installation" });
    expect(intro.getAttribute("aria-current")).toBe("location");
    expect(document.getElementById(install.getAttribute("aria-describedby")!)?.textContent).toBe("Add the package");
    await click(install);
    expect(onValueChange).toHaveBeenCalledWith("install");
    expect(onItemSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "install" }));
    expect(install.getAttribute("aria-current")).toBe("location");
    expect(intro.getAttribute("aria-current")).toBeNull();
    expect(within(nav).getByRole("link", { name: "FAQ" }).getAttribute("aria-current")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled value", async () => {
    still(<PreviewRail items={items} value="faq" />);
    expect(screen.getByRole("link", { name: "FAQ" }).getAttribute("aria-current")).toBe("page");
    await click(screen.getByRole("button", { name: "Installation" }));
    expect(screen.getByRole("link", { name: "FAQ" }).getAttribute("aria-current")).toBe("page");
  });
});

describe("Bloom menu", () => {
  const items = [
    { id: "note", label: "Note", icon: <i /> },
    { id: "task", label: "Task", icon: <i /> },
    { id: "event", label: "Event", icon: <i /> },
    { id: "contact", label: "Contact", icon: <i />, disabled: true },
    { id: "poll", label: "Poll", icon: <i /> },
  ];

  it("opens into a grid menu with focus on the first cell and walks it with the arrows", async () => {
    const onSelect = vi.fn();
    const { container } = still(<BloomMenu items={items} onSelect={onSelect} />);
    const trigger = screen.getByRole("button", { name: "Create" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    await click(trigger);
    const menu = screen.getByRole("menu", { name: "Create" });
    const cells = within(menu).getAllByRole("menuitem");
    expect(cells).toHaveLength(5);
    expect(document.activeElement).toBe(cells[0]);
    expect(cells.map((c) => c.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1", "-1"]);
    expect(await violations(container)).toEqual([]);
    await key(cells[0]!, "ArrowRight");
    expect(document.activeElement).toBe(cells[1]);
    await key(cells[1]!, "ArrowDown");
    expect(document.activeElement).toBe(cells[4]);
    await key(cells[4]!, "Home");
    expect(document.activeElement).toBe(cells[0]);
    // A disabled cell takes focus but does nothing.
    await click(cells[3]!);
    expect(onSelect).not.toHaveBeenCalled();
    await click(cells[1]!);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "task" }));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Create" }));
  });

  it("claims Escape and returns focus to the trigger", async () => {
    const onOpenChange = vi.fn();
    still(<BloomMenu items={items} label="New" defaultOpen onOpenChange={onOpenChange} />);
    const cell = screen.getAllByRole("menuitem")[0]!;
    act(() => cell.focus());
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => void cell.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "New" }));
  });

  it("closes from the close button", async () => {
    still(<BloomMenu items={items} defaultOpen />);
    await click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("Bounce nav", () => {
  const items = [
    { id: "today", label: "Today" },
    { id: "inbox", label: "Inbox", href: "#inbox" },
    { id: "reports", label: "Reports", disabled: true },
  ];

  it("marks the current page and moves it on a pick", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<BounceNav aria-label="Workspace" items={items} onValueChange={onValueChange} />);
    const nav = screen.getByRole("navigation", { name: "Workspace" });
    const today = within(nav).getByRole("button", { name: "Today" });
    const inbox = within(nav).getByRole("link", { name: "Inbox" });
    expect(today.getAttribute("aria-current")).toBe("page");
    await click(inbox);
    expect(onValueChange).toHaveBeenCalledWith("inbox");
    expect(inbox.getAttribute("aria-current")).toBe("page");
    expect(today.getAttribute("aria-current")).toBeNull();
    expect((within(nav).getByRole("button", { name: "Reports" }) as HTMLButtonElement).disabled).toBe(true);
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled value", async () => {
    still(<BounceNav items={items} value="inbox" />);
    await click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByRole("link", { name: "Inbox" }).getAttribute("aria-current")).toBe("page");
  });
});
