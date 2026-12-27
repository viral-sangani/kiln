// The sidebars and data track: Sidebar, AI sidebar, Voice note, Attachment upload, Data grid, and the Dual sidebar
// and Task table blocks. Their opened states (sheets, menus, rename fields, recording bars, previews) and keys, in
// controlled and uncontrolled use, with axe on the states the mount test never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AiSidebar,
  DataGrid,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  VoiceNote,
  type AiSidebarItem,
  type DataGridColumn,
  type SidebarProviderProps,
} from "@kilnui/react/porcelain";
import {
  DualSidebar,
  TaskTable,
  type DualSidebarLabels,
  type DualSidebarRailItem,
  type TaskTablePerson,
  type TaskTableProject,
  type TaskTableWordLabels,
} from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

function mount(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <main>{ui}</main>
    </MotionConfig>,
  );
}

/** Lets promises, effects, animation frames and reduced-motion exits settle. */
const settle = (ms = 40) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

/** Pretends the viewport is a phone: every max-width media query matches. */
function phoneViewport() {
  const original = window.matchMedia;
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes("max-width"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
  return () => {
    window.matchMedia = original;
  };
}

let restoreViewport: (() => void) | undefined;
afterEach(() => {
  restoreViewport?.();
  restoreViewport = undefined;
});

/* Sidebar ---------------------------------------------------------------------------------------- */

function Shell(props: Omit<SidebarProviderProps, "children">) {
  return (
    <SidebarProvider {...props}>
      <Sidebar label="Workspace">
        <SidebarContent>
          <SidebarGroup label="Projects">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton active>Overview</SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem defaultOpen={false}>
                <SidebarMenuButton>Active</SidebarMenuButton>
                <SidebarMenuSub>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton>Spring launch</SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                </SidebarMenuSub>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset as="div">
        <SidebarTrigger />
      </SidebarInset>
    </SidebarProvider>
  );
}

describe("Sidebar", () => {
  it("folds to a rail from its trigger and from Ctrl+B, uncontrolled", async () => {
    const onOpenChange = vi.fn();
    const { container } = mount(<Shell onOpenChange={onOpenChange} />);
    const panel = screen.getByRole("complementary", { name: "Workspace" });
    const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    expect(trigger.getAttribute("aria-keyshortcuts")).toBe("Control+B");
    expect(screen.getByRole("button", { name: "Overview" }).getAttribute("aria-current")).toBe("page");

    fireEvent.click(trigger);
    expect(panel.getAttribute("data-state")).toBe("collapsed");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(await violations(container)).toEqual([]);

    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(panel.getAttribute("data-state")).toBe("expanded");
    // Rich text keeps ⌘B / Ctrl+B for bold.
    const editor = document.createElement("div");
    editor.contentEditable = "true";
    Object.defineProperty(editor, "isContentEditable", { value: true });
    document.body.append(editor);
    fireEvent.keyDown(editor, { key: "b", ctrlKey: true });
    expect(panel.getAttribute("data-state")).toBe("expanded");
    editor.remove();
  });

  it("asks the owner when controlled", () => {
    const onOpenChange = vi.fn();
    mount(<Shell open={false} onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("complementary", { name: "Workspace" }).getAttribute("data-state")).toBe("collapsed");
  });

  it("folds an item's sub-menu open and shut", async () => {
    const { container } = mount(<Shell />);
    const active = screen.getByRole("button", { name: "Active" });
    expect(active.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Spring launch" })).toBeNull();
    fireEvent.click(active);
    expect(active.getAttribute("aria-expanded")).toBe("true");
    const sub = document.getElementById(active.getAttribute("aria-controls")!);
    expect(sub && within(sub).getByRole("button", { name: "Spring launch" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(active);
    await settle();
    expect(screen.queryByRole("button", { name: "Spring launch" })).toBeNull();
  });

  it("opens as a modal sheet on a phone, and a choice closes it", async () => {
    restoreViewport = phoneViewport();
    const { container } = mount(<Shell />);
    expect(screen.queryByRole("complementary", { name: "Workspace" })).toBeNull();
    const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    await settle();
    const sheet = screen.getByRole("dialog", { name: "Workspace" });
    expect(sheet.getAttribute("aria-modal")).toBe("true");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(sheet.id);
    expect(await violations(container.ownerDocument.body)).toEqual([]);

    fireEvent.click(within(sheet).getByRole("button", { name: "Overview" }));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(trigger);
    await settle();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Workspace" }), { key: "Escape" });
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes the layout it is told with `mobile`, whatever the viewport", async () => {
    const { unmount } = mount(<Shell mobile />);
    expect(screen.queryByRole("complementary", { name: "Workspace" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    await settle();
    expect(screen.getByRole("dialog", { name: "Workspace" }).getAttribute("aria-modal")).toBe("true");
    unmount();

    restoreViewport = phoneViewport();
    mount(<Shell mobile={false} />);
    expect(screen.getByRole("complementary", { name: "Workspace" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

/* AI sidebar ------------------------------------------------------------------------------------- */

const TREE: AiSidebarItem[] = [
  {
    id: "launch",
    label: "Launch plan",
    kind: "project",
    children: [
      { id: "brief", label: "Campaign brief", kind: "file" },
      { id: "timeline", label: "Timeline", kind: "file" },
    ],
  },
  { id: "research", label: "Research", kind: "folder", children: [{ id: "survey", label: "Survey results", kind: "file" }] },
  { id: "archive", label: "Archive", kind: "folder", children: [], disabled: true },
  { id: "scratch", label: "Scratchpad", kind: "file" },
];

const row = (name: string) => screen.getByRole("treeitem", { name: new RegExp(`^${name}`) });

function ControlledTree({ onMove, onRename }: { onMove?: () => Promise<void>; onRename?: (item: AiSidebarItem, label: string) => void }) {
  const [items, setItems] = useState(TREE);
  return <AiSidebar label="Workspace" items={items} onItemsChange={setItems} onMove={onMove} onRename={onRename} defaultExpandedIds={["launch"]} />;
}

describe("AI sidebar", () => {
  it("moves focus and opens folders with the arrow keys, and chooses with Enter", async () => {
    const onActiveChange = vi.fn();
    const onExpandedChange = vi.fn();
    const { container } = mount(<AiSidebar label="Workspace" defaultItems={TREE} defaultExpandedIds={["launch"]} onActiveChange={onActiveChange} onExpandedChange={onExpandedChange} />);
    const tree = screen.getByRole("tree", { name: "Workspace" });
    expect(tree.getAttribute("aria-describedby")).toBeTruthy();
    expect(within(tree).getAllByRole("treeitem").map((item) => item.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1", "-1", "-1"]);
    expect(row("Launch plan").getAttribute("aria-expanded")).toBe("true");
    expect(row("Campaign brief").getAttribute("aria-level")).toBe("2");
    expect(row("Archive").getAttribute("aria-disabled")).toBe("true");

    row("Launch plan").focus();
    fireEvent.keyDown(row("Launch plan"), { key: "ArrowDown" });
    await settle();
    expect(document.activeElement).toBe(row("Campaign brief"));
    fireEvent.keyDown(row("Campaign brief"), { key: "Enter" });
    expect(onActiveChange).toHaveBeenCalledWith("brief");
    expect(row("Campaign brief").getAttribute("aria-selected")).toBe("true");

    // Left goes to the parent, then folds it.
    fireEvent.keyDown(row("Campaign brief"), { key: "ArrowLeft" });
    await settle();
    expect(document.activeElement).toBe(row("Launch plan"));
    fireEvent.keyDown(row("Launch plan"), { key: "ArrowLeft" });
    expect(row("Launch plan").getAttribute("aria-expanded")).toBe("false");
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
    await settle();
    expect(screen.queryByRole("treeitem", { name: /^Campaign brief/ })).toBeNull();

    fireEvent.keyDown(row("Launch plan"), { key: "End" });
    await settle();
    expect(document.activeElement).toBe(row("Scratchpad"));
    // A disabled row cannot be chosen.
    fireEvent.click(row("Archive"));
    expect(onActiveChange).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });

  it("renames in place with F2: Enter saves, Escape cancels", async () => {
    const onRename = vi.fn();
    mount(<ControlledTree onRename={onRename} />);
    row("Scratchpad").focus();
    fireEvent.keyDown(row("Scratchpad"), { key: "F2" });
    await settle();
    const field = screen.getByRole("textbox", { name: "Rename Scratchpad" });
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "Notes" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await settle();
    expect(onRename).toHaveBeenCalledWith(expect.objectContaining({ id: "scratch" }), "Notes");
    expect(row("Notes")).toBeTruthy();

    fireEvent.keyDown(row("Notes"), { key: "F2" });
    await settle();
    const again = screen.getByRole("textbox", { name: "Rename Notes" });
    fireEvent.change(again, { target: { value: "Thrown away" } });
    fireEvent.keyDown(again, { key: "Escape" });
    await settle();
    expect(row("Notes")).toBeTruthy();
    expect(onRename).toHaveBeenCalledTimes(1);
  });

  it("renames from the row menu", async () => {
    const onRename = vi.fn();
    mount(<ControlledTree onRename={onRename} />);
    row("Timeline").focus();
    fireEvent.keyDown(row("Timeline"), { key: "F10", shiftKey: true });
    await settle();
    fireEvent.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Rename/ }));
    await settle();
    const field = screen.getByRole("textbox", { name: "Rename Timeline" });
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "Schedule" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await settle();
    expect(onRename).toHaveBeenCalledWith(expect.objectContaining({ id: "timeline" }), "Schedule");
  });

  it("moves a row with Alt+Shift+Arrow, announces it, and rolls back a move that fails", async () => {
    let fail = false;
    const onMove = vi.fn(() => (fail ? Promise.reject(new Error("offline")) : Promise.resolve()));
    mount(<ControlledTree onMove={onMove} />);
    const names = () => screen.getAllByRole("treeitem").map((item) => item.textContent);

    row("Scratchpad").focus();
    fireEvent.keyDown(row("Scratchpad"), { key: "ArrowUp", altKey: true, shiftKey: true });
    await settle();
    expect(onMove).toHaveBeenCalledWith({ itemId: "scratch", targetId: "archive", position: "before" });
    expect(names()).toEqual(["Launch plan", "Campaign brief", "Timeline", "Research", "Scratchpad", "Archive"]);
    expect(screen.getByText("Moved Scratchpad before Archive.")).toBeTruthy();

    fail = true;
    fireEvent.keyDown(row("Scratchpad"), { key: "ArrowUp", altKey: true, shiftKey: true });
    await settle();
    expect(names()).toEqual(["Launch plan", "Campaign brief", "Timeline", "Research", "Scratchpad", "Archive"]);
    expect(screen.getByText("Move failed. Scratchpad was restored.")).toBeTruthy();
  });

  it("opens a row's menu with Shift+F10 and with a right-click", async () => {
    const { container } = mount(<AiSidebar label="Workspace" defaultItems={TREE} defaultExpandedIds={["launch"]} menuItems={(item, entries) => [...entries, { id: "delete", label: `Delete ${item.label}`, tone: "danger", onSelect: () => {} }]} />);
    row("Timeline").focus();
    fireEvent.keyDown(row("Timeline"), { key: "F10", shiftKey: true });
    await settle();
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: /Rename/ })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: /Move up/ })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: /Delete Timeline/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.keyDown(menu, { key: "Escape" });
    await settle();
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.contextMenu(row("Scratchpad"));
    await settle();
    expect(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Delete Scratchpad/ })).toBeTruthy();
  });
});

/* Voice note ------------------------------------------------------------------------------------- */

describe("Voice note", () => {
  it("opens a recording bar, discards with Escape and sends with its button", async () => {
    const onRecordStart = vi.fn();
    const onDiscard = vi.fn();
    const onSend = vi.fn();
    const { container } = mount(<VoiceNote onRecordStart={onRecordStart} onDiscard={onDiscard} onSend={onSend} />);
    const mic = screen.getByRole("button", { name: "Record voice note" });

    fireEvent.click(mic);
    await settle();
    expect(onRecordStart).toHaveBeenCalledTimes(1);
    const send = screen.getByRole("button", { name: "Send voice note" });
    expect(document.activeElement).toBe(send);
    expect(screen.getByRole("button", { name: "Discard recording" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.keyDown(send, { key: "Escape" });
    await settle();
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Send voice note" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Record voice note" }));
    expect(screen.getByText("Recording discarded")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Record voice note" }));
    await settle(120);
    fireEvent.click(screen.getByRole("button", { name: "Send voice note" }));
    await settle();
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend.mock.calls[0]![0]).toBeGreaterThanOrEqual(0);
    expect(screen.getByText("Voice note sent")).toBeTruthy();
  });

  it("stays shut while disabled", () => {
    mount(<VoiceNote disabled />);
    const mic = screen.getByRole("button", { name: "Record voice note" }) as HTMLButtonElement;
    expect(mic.disabled).toBe(true);
  });
});

/* Data grid -------------------------------------------------------------------------------------- */

interface Account {
  id: string;
  name: string;
  company: string;
  seats: number;
  [key: string]: string | number;
}

const ACCOUNTS: Account[] = Array.from({ length: 60 }, (_, i) => ({
  id: `acc-${i + 1}`,
  name: ["Ada Brennan", "Bram Hale", "Cleo Dahl", "Dev Eze"][i % 4]!,
  company: ["Northwind", "Harbor Mill", "Fernhill"][i % 3]!,
  seats: (i * 7) % 50,
}));

const COLUMNS: DataGridColumn<Account>[] = [
  { key: "name", header: "Name", editable: true, sortable: true, width: 180 },
  { key: "company", header: "Company", sortable: true, width: 160 },
  { key: "seats", header: "Seats", sortable: true, align: "end", width: 100 },
];

const grid = (props: Partial<Parameters<typeof DataGrid<Account>>[0]> = {}) => <DataGrid<Account> label="Accounts" rows={ACCOUNTS} columns={COLUMNS} rowKey={(row) => row.id} {...props} />;

describe("Data grid", () => {
  it("draws only the rows in view and sorts from its headers, uncontrolled", async () => {
    const onSortChange = vi.fn();
    const { container } = mount(grid({ onSortChange }));
    const table = screen.getByRole("grid", { name: "Accounts" });
    expect(table.getAttribute("aria-rowcount")).toBe("61");
    const drawn = within(table).getAllByRole("row").filter((r) => r.hasAttribute("aria-rowindex"));
    expect(drawn.length).toBeGreaterThan(5);
    expect(drawn.length).toBeLessThan(40);

    const seatsHeader = screen.getByRole("columnheader", { name: /Seats/ });
    fireEvent.click(within(seatsHeader).getByRole("button", { name: /Seats/ }));
    expect(seatsHeader.getAttribute("aria-sort")).toBe("ascending");
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "seats", direction: "asc" });
    expect(screen.getByText("Sorted by Seats, ascending.")).toBeTruthy();
    fireEvent.click(within(seatsHeader).getByRole("button", { name: /Seats/ }));
    expect(seatsHeader.getAttribute("aria-sort")).toBe("descending");
    fireEvent.click(within(seatsHeader).getByRole("button", { name: /Seats/ }));
    expect(seatsHeader.hasAttribute("aria-sort")).toBe(false);
    expect(await violations(container)).toEqual([]);
  });

  it("keeps a controlled sort and selection with their owner", () => {
    const onSortChange = vi.fn();
    const onSelectedChange = vi.fn();
    mount(grid({ sort: { key: "name", direction: "asc" }, onSortChange, selectable: true, selected: ["acc-1"], onSelectedChange }));
    const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
    fireEvent.click(within(nameHeader).getByRole("button", { name: /Name/ }));
    expect(onSortChange).toHaveBeenCalledWith({ key: "name", direction: "desc" });
    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");

    const all = screen.getByRole("checkbox", { name: "Select all rows" }) as HTMLInputElement;
    expect(all.indeterminate).toBe(true);
    fireEvent.click(all);
    expect(onSelectedChange).toHaveBeenLastCalledWith(ACCOUNTS.map((a) => a.id));
    // Rows count in the order shown: sorted by name, the second row is acc-5.
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row 2" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["acc-1", "acc-5"]);
  });

  it("is one Tab stop: arrow keys move between cells, and a row menu does not open on the down arrow", async () => {
    mount(grid({ selectable: true, onDeleteRow: () => {} }));
    const body = screen.getByRole("grid", { name: "Accounts" }).querySelector("tbody")!;
    const stops = () => Array.from(body.querySelectorAll<HTMLElement>("[tabindex='0']"));
    expect(stops()).toHaveLength(1);
    expect(stops()[0]).toBe(screen.getByRole("checkbox", { name: "Select row 1" }));

    stops()[0]!.focus();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    await settle();
    expect(document.activeElement?.textContent).toBe("Ada Brennan");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    await settle();
    expect(document.activeElement?.textContent).toBe("Bram Hale");
    expect(stops()).toEqual([document.activeElement]);

    fireEvent.keyDown(document.activeElement!, { key: "End" });
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Row 2 actions" }));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    await settle();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Row 3 actions" }));
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Select row 3" }));
  });

  it("edits a cell: Enter opens it, Enter saves and moves down, Escape rolls back, typing starts over", async () => {
    const onCellEdit = vi.fn();
    const { container } = mount(grid({ onCellEdit }));
    const cell = (text: string) => screen.getAllByRole("gridcell").find((td) => td.textContent === text)!;
    cell("Ada Brennan").focus();
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    const first = screen.getByRole("textbox", { name: "Name, row 1" }) as HTMLInputElement;
    expect(document.activeElement).toBe(first);
    expect(first.value).toBe("Ada Brennan");
    fireEvent.change(first, { target: { value: "Ada Byron" } });
    fireEvent.keyDown(first, { key: "Enter" });
    await settle();
    expect(onCellEdit).toHaveBeenCalledWith("acc-1", "name", "Ada Byron");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(cell("Bram Hale"));

    fireEvent.keyDown(document.activeElement!, { key: "F2" });
    const second = screen.getByRole("textbox", { name: "Name, row 2" }) as HTMLInputElement;
    fireEvent.change(second, { target: { value: "Someone else" } });
    fireEvent.keyDown(second, { key: "Escape" });
    await settle();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(cell("Bram Hale"));
    expect(onCellEdit).toHaveBeenCalledTimes(1);

    // A character replaces the text, as in a spreadsheet.
    fireEvent.keyDown(document.activeElement!, { key: "J" });
    const typed = screen.getByRole("textbox", { name: "Name, row 2" }) as HTMLInputElement;
    expect(typed.value).toBe("J");
    expect(await violations(container)).toEqual([]);
    fireEvent.blur(typed);
    expect(onCellEdit).toHaveBeenLastCalledWith("acc-2", "name", "J");
  });

  it("saves a draft whose row scrolls out of view, instead of losing it", async () => {
    const onCellEdit = vi.fn();
    mount(grid({ onCellEdit }));
    const cell = screen.getAllByRole("gridcell").find((td) => td.textContent === "Ada Brennan")!;
    fireEvent.doubleClick(cell);
    const field = screen.getByRole("textbox", { name: "Name, row 1" });
    fireEvent.change(field, { target: { value: "Ada Lovelace" } });
    const scroller = screen.getByRole("region", { name: "Accounts" });
    scroller.scrollTop = 44 * 40;
    fireEvent.scroll(scroller);
    await settle();
    expect(screen.queryByRole("textbox", { name: "Name, row 1" })).toBeNull();
    expect(onCellEdit).toHaveBeenCalledWith("acc-1", "name", "Ada Lovelace");
  });

  it("keys rows by their id, so deleting a row leaves the selection on the rows that were picked", () => {
    const onSelectedChange = vi.fn();
    const view = (rows: Account[]) => <DataGrid label="Accounts" rows={rows} columns={COLUMNS} selectable defaultSelected={["acc-3"]} onSelectedChange={onSelectedChange} />;
    const { rerender } = mount(view(ACCOUNTS));
    expect((screen.getByRole("checkbox", { name: "Select row 3" }) as HTMLInputElement).checked).toBe(true);
    rerender(
      <MotionConfig reducedMotion="always">
        <main>{view(ACCOUNTS.slice(1))}</main>
      </MotionConfig>,
    );
    expect((screen.getByRole("checkbox", { name: "Select row 2" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("checkbox", { name: "Select row 3" }) as HTMLInputElement).checked).toBe(false);
  });

  it("renames, moves and resizes columns from the header", async () => {
    const onColumnRename = vi.fn();
    const onColumnOrderChange = vi.fn();
    const onColumnResize = vi.fn();
    const { container } = mount(grid({ onColumnRename, onColumnOrderChange, onColumnResize, reorderable: true, resizable: true, onDeleteColumn: () => {} }));

    fireEvent.click(screen.getByRole("button", { name: "Company column actions" }));
    await settle();
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: /Move left/ })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: /Delete column/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(within(menu).getByRole("menuitem", { name: /Rename column/ }));
    await settle();
    const field = screen.getByRole("textbox", { name: "Rename Company column" });
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "Organisation" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onColumnRename).toHaveBeenCalledWith("company", "Organisation");

    fireEvent.keyDown(screen.getByRole("button", { name: "Move Name column" }), { key: "ArrowRight" });
    expect(onColumnOrderChange).toHaveBeenCalledWith(["company", "name", "seats"]);
    expect(screen.getAllByRole("columnheader").map((th) => th.textContent?.trim()).filter(Boolean)).toEqual(["Company", "Name", "Seats"]);

    const handle = screen.getByRole("separator", { name: "Resize Seats column" });
    expect(handle.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("116");
    expect(onColumnResize).toHaveBeenLastCalledWith("seats", 116);
    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle.getAttribute("aria-valuenow")).toBe("72");
  });

  it("offers row actions and asks for more rows near the end", async () => {
    const onInsertRow = vi.fn();
    const onEndReached = vi.fn();
    mount(grid({ onInsertRow, onDeleteRow: () => {}, onEndReached }));
    fireEvent.click(screen.getByRole("button", { name: "Row 3 actions" }));
    await settle();
    fireEvent.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Insert row above/ }));
    expect(onInsertRow).toHaveBeenCalledWith("acc-3", "before", 2);

    const scroller = screen.getByRole("region", { name: "Accounts" });
    fireEvent.scroll(scroller);
    fireEvent.scroll(scroller);
    expect(onEndReached).toHaveBeenCalledTimes(1);
  });

  it("shows skeleton rows while loading, and an empty state with no rows", () => {
    const { rerender } = mount(grid({ rows: [], loading: true }));
    expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Loading more rows")).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <main>{grid({ rows: [] })}</main>
      </MotionConfig>,
    );
    expect(screen.getByText("No rows to show")).toBeTruthy();
  });
});

/* Dual sidebar ----------------------------------------------------------------------------------- */

const RAIL: DualSidebarRailItem[][] = [
  [
    { id: "home", label: "Home", icon: <span /> },
    { id: "inbox", label: "Inbox", icon: <span />, dot: true },
    { id: "library", label: "Library", icon: <span /> },
  ],
];

function resourceSidebar(props: Partial<Parameters<typeof DualSidebar>[0]> = {}) {
  return (
    <DualSidebar
      title="Library"
      headingLevel={3}
      rail={RAIL}
      defaultSpace="library"
      nav={[
        { id: "everything", label: "Everything", icon: <span />, count: 214 },
        { id: "pinned", label: "Pinned", icon: <span /> },
      ]}
      more={[[{ id: "archive", label: "Archive", icon: <span /> }]]}
      sections={[{ id: "collections", label: "Collections", items: [{ id: "reading", label: "Reading list", emoji: "📚" }] }]}
      {...props}
    />
  );
}

describe("Dual sidebar", () => {
  it("hides and shows its panel from the rail and from its shortcut, uncontrolled", async () => {
    const onPanelChange = vi.fn();
    const { container } = mount(resourceSidebar({ onPanelChange, shortcut: "[" }));
    expect(screen.getByRole("heading", { name: "Library", level: 3 })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Library" }).getAttribute("aria-current")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Inbox, unread" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Hide panel" }));
    await settle();
    expect(onPanelChange).toHaveBeenLastCalledWith("hidden");
    const show = screen.getByRole("button", { name: "Show panel" });
    expect(document.activeElement).toBe(show);
    expect(document.getElementById(show.getAttribute("aria-controls")!)?.hasAttribute("inert")).toBe(true);
    expect(await violations(container)).toEqual([]);

    fireEvent.keyDown(window, { key: "[" });
    expect(onPanelChange).toHaveBeenLastCalledWith("open");
    expect(screen.getByRole("button", { name: "Hide panel" })).toBeTruthy();
  });

  it("chooses pages, opens More and adds to a section", async () => {
    const onActiveChange = vi.fn();
    const onSectionAdd = vi.fn();
    const { container } = mount(resourceSidebar({ onActiveChange, onSectionAdd }));
    fireEvent.click(screen.getByRole("button", { name: /Pinned/ }));
    expect(onActiveChange).toHaveBeenCalledWith("pinned");
    expect(screen.getByRole("button", { name: /Pinned/ }).getAttribute("aria-current")).toBe("page");

    fireEvent.click(screen.getByRole("button", { name: "More" }));
    await settle();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Archive/ }));
    await settle();
    expect(onActiveChange).toHaveBeenLastCalledWith("archive");
    expect(screen.getByRole("button", { name: "More, Archive selected" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Add to Collections" }));
    expect(onSectionAdd).toHaveBeenCalledWith("collections");
  });

  it("takes every word through labels", async () => {
    const labels: DualSidebarLabels = {
      navigation: "Navigation: {title}",
      hidePanel: "Bereich ausblenden",
      showPanel: "Bereich einblenden",
      resizePanel: "Bereichsbreite ändern",
      moreSelected: "{more}, gewählt: {page}",
      addTo: "Zu {section} hinzufügen",
      unread: "{label}, ungelesen",
    };
    const { container } = mount(resourceSidebar({ resizable: true, moreLabel: "Mehr", onSectionAdd: () => {}, defaultActive: "archive", labels }));
    expect(screen.getByRole("complementary", { name: "Navigation: Library" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Inbox, ungelesen" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mehr, gewählt: Archive" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zu Collections hinzufügen" })).toBeTruthy();
    expect(screen.getByRole("separator", { name: "Bereichsbreite ändern" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Bereich ausblenden" }));
    await settle();
    expect(screen.getByRole("button", { name: "Bereich einblenden" })).toBeTruthy();
  });

  it("resizes from its edge with the arrow keys, controlled", () => {
    const onWidthChange = vi.fn();
    mount(resourceSidebar({ resizable: true, width: 260, onWidthChange }));
    const edge = screen.getByRole("separator", { name: "Resize panel" });
    expect(edge.getAttribute("aria-valuenow")).toBe("260");
    fireEvent.keyDown(edge, { key: "ArrowRight" });
    expect(onWidthChange).toHaveBeenLastCalledWith(276);
    fireEvent.keyDown(edge, { key: "End" });
    expect(onWidthChange).toHaveBeenLastCalledWith(400);
    expect(edge.getAttribute("aria-valuenow")).toBe("260");
  });

  it("floats over the page on a phone: starts hidden, and Escape puts it away", async () => {
    restoreViewport = phoneViewport();
    mount(resourceSidebar());
    const show = screen.getByRole("button", { name: "Show panel" });
    const panel = document.getElementById(show.getAttribute("aria-controls")!)!;
    expect(panel.hasAttribute("inert")).toBe(true);
    fireEvent.click(show);
    await settle();
    expect(panel.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hide panel" }));
    expect(screen.queryByRole("separator", { name: "Resize panel" })).toBeNull();
    fireEvent.keyDown(window, { key: "Escape" });
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show panel" }));
  });
});

/* Task table ------------------------------------------------------------------------------------- */

const PEOPLE: TaskTablePerson[] = [
  { id: "ada", name: "Ada Brennan" },
  { id: "femi", name: "Femi Okoro" },
];

const PROJECTS: TaskTableProject[] = [
  {
    id: "web",
    name: "Website refresh",
    visibility: "public",
    tasks: [
      { id: "t1", title: "Draft onboarding checklist", status: "todo", priority: "high", label: "research", due: "2026-01-03", assignee: "ada" },
      { id: "t2", title: "Refine export flow", status: "in-progress", priority: "medium", label: "design", due: "2026-01-12", assignee: "femi" },
      { id: "t3", title: "Ship pricing page", status: "done", priority: "low", label: "design", due: "2026-02-06", assignee: "ada" },
    ],
  },
  {
    id: "app",
    name: "Mobile app",
    visibility: "private",
    tasks: [{ id: "t4", title: "Test release notes", status: "todo", priority: "urgent", label: "research", due: "2026-02-19", assignee: "femi" }],
  },
];

const LABELS = [
  { id: "research", name: "Research", tone: "accent" as const },
  { id: "design", name: "Design", tone: "pro" as const },
];

const taskTable = (props: Partial<Parameters<typeof TaskTable>[0]> = {}) => <TaskTable headingLevel={3} projects={PROJECTS} people={PEOPLE} labels={LABELS} currentUserId="ada" {...props} />;
/** The block's own live count, e.g. "4 tasks". */
const count = () => screen.getAllByRole("status").find((el) => /^\d+ tasks?$/.test(el.textContent ?? ""))?.textContent;

describe("Task table", () => {
  it("searches, hides completed and shows only mine, with an empty state that resets", async () => {
    const { container } = mount(taskTable({ searchShortcut: true }));
    expect(count()).toBe("4 tasks");
    const search = screen.getByRole("searchbox", { name: "Search tasks" });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(document.activeElement).toBe(search);

    fireEvent.change(search, { target: { value: "export" } });
    expect(count()).toBe("1 task");
    fireEvent.change(search, { target: { value: "nothing like this" } });
    expect(screen.getByRole("heading", { name: "No tasks match" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(count()).toBe("4 tasks");

    const hide = screen.getByRole("button", { name: "Hide completed" });
    fireEvent.click(hide);
    expect(hide.getAttribute("aria-pressed")).toBe("true");
    expect(count()).toBe("3 tasks");
    fireEvent.click(screen.getByRole("button", { name: "Only my tasks" }));
    expect(count()).toBe("1 task");
  });

  it("switches views, uncontrolled and controlled", async () => {
    const onViewChange = vi.fn();
    const { container, rerender } = mount(taskTable({ onViewChange }));
    expect(screen.getByRole("tab", { name: /Overview/ }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: /Table/ }));
    expect(onViewChange).toHaveBeenCalledWith("table");
    const table = screen.getByRole("table", { name: "Tasks" });
    expect(within(table).getByText("Draft onboarding checklist")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Task pages" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    rerender(
      <MotionConfig reducedMotion="always">
        <main>{taskTable({ view: "list", onViewChange })}</main>
      </MotionConfig>,
    );
    expect(screen.getByRole("tab", { name: /List/ }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: /Overview/ }));
    expect(onViewChange).toHaveBeenLastCalledWith("overview");
    expect(screen.getByRole("tab", { name: /List/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("filters from a controlled value and sorts from its menu", async () => {
    const onSortChange = vi.fn();
    const { container } = mount(taskTable({ filters: { status: ["todo"], priority: [], label: [], assignee: [] }, onSortChange }));
    expect(count()).toBe("2 tasks");
    expect(screen.getByRole("button", { name: "Filter, 1 active" })).toBeTruthy();

    // The toolbar's sort menu; each project panel repeats it.
    fireEvent.click(screen.getAllByRole("button", { name: "Sort by due date" })[0]!);
    await settle();
    const menu = screen.getByRole("menu");
    expect(await violations(container)).toEqual([]);
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: /Priority/ }));
    await settle();
    expect(onSortChange).toHaveBeenLastCalledWith(expect.objectContaining({ key: "priority" }));
  });

  it("opens a task and marks it current", () => {
    const onTaskOpen = vi.fn();
    mount(taskTable({ onTaskOpen, onTaskAdd: () => {} }));
    const task = screen.getByRole("button", { name: /Refine export flow/ });
    fireEvent.click(task);
    expect(onTaskOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "t2", project: "web" }));
    expect(task.getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: "Add task" })).toBeTruthy();
  });

  it("folds a group shut", () => {
    mount(taskTable());
    const toggle = screen.getAllByRole("button", { name: "Research tasks" })[0]!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });
  it("writes every word from wordLabels, and dates and numbers in its locale", async () => {
    const wordLabels: TaskTableWordLabels = {
      statuses: { backlog: "‹backlog›", todo: "‹todo›", "in-progress": "‹in progress›", "in-review": "‹in review›", ready: "‹ready›", done: "‹done›", canceled: "‹canceled›", blocked: "‹blocked›" },
      priorities: { urgent: "‹urgent›", high: "‹high›", medium: "‹medium›", low: "‹low›", none: "‹no priority›" },
      views: { overview: "‹overview›", list: "‹list›", table: "‹table view›" },
      sortKeys: { due: "‹due date›", priority: "‹priority key›", title: "‹name›", status: "‹status key›" },
      groupKeys: { label: "‹by label›", assignee: "‹by assignee›", status: "‹by status›", parent: "‹by parent›", priority: "‹by priority›", none: "‹by none›" },
      statusIcon: "‹status icon› {status}",
      priorityIcon: "‹priority icon› {priority}",
      breadcrumb: "‹breadcrumb›",
      pageOptions: "‹page options›",
      oneColumn: "‹one column›",
      twoColumns: "‹two columns›",
      resetFilters: "‹reset filters›",
      search: "‹search›",
      searchPlaceholder: "‹search placeholder›",
      viewTabs: "‹views›",
      onlyMine: "‹only mine›",
      hideCompleted: "‹hide completed›",
      showCompleted: "‹show completed›",
      filter: "‹filter›",
      filterActive: "‹filter active› {count}",
      filterCount: "‹filter count› {count}",
      status: "‹status›",
      priority: "‹priority›",
      label: "‹label›",
      assignee: "‹assignee›",
      clearFilters: "‹clear filters›",
      addTask: "‹add task›",
      taskCount: (count) => `‹tasks› ${count}`,
      noMatch: "‹no match›",
      noMatchHint: "‹no match hint›",
      sort: "‹sort›",
      sortBy: "‹sort by›",
      sortByKey: (key) => `‹sort by› ${key}`,
      order: "‹order›",
      ascending: "‹ascending›",
      descending: "‹descending›",
      allTasks: "‹all tasks›",
      noLabel: "‹no label›",
      unassigned: "‹unassigned›",
      noParent: "‹no parent›",
      public: "‹public›",
      private: "‹private›",
      filterByAssignee: "‹filter by assignee› {panel}",
      assigneeIs: "‹assignee is› {name}",
      everyone: "‹everyone›",
      panelOptions: "‹panel options› {panel}",
      expandAll: "‹expand all›",
      collapseAll: "‹collapse all›",
      groupBy: "‹group by›",
      groupTasks: "‹group tasks› {group}",
      showTasks: "‹show tasks›",
      hideTasks: "‹hide tasks›",
      reverseGroup: "‹reverse› {group}",
      restoreOrder: "‹restore order›",
      reverseOrder: "‹reverse order›",
      groupPages: "‹group pages› {group}",
      subtasks: "‹subtasks›",
      dueBefore: "‹due› ",
      table: "‹table›",
      task: "‹task›",
      project: "‹project›",
      due: "‹due column›",
      items: "‹items›",
      tablePages: "‹table pages›",
      input: { clear: "‹clear›" },
      dataTable: {},
      pagination: { rowsPerPage: "‹rows per page›" },
    };
    const projects: TaskTableProject[] = [{ ...PROJECTS[0], tasks: [...PROJECTS[0].tasks, { id: "t5", title: "Write the FAQ", status: "backlog", priority: "none", subtasks: 3 }] }, PROJECTS[1]];
    const { container } = mount(taskTable({ projects, onTaskAdd: () => {}, locale: "de-DE", wordLabels }));
    // The header and toolbar.
    expect(screen.getByRole("navigation", { name: "‹breadcrumb›" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: /‹overview›$/ })).toBeTruthy();
    const search = screen.getByRole("searchbox", { name: "‹search›" }) as HTMLInputElement;
    expect(search.placeholder).toBe("‹search placeholder›");
    expect(within(screen.getByRole("tablist", { name: "‹views›" })).getAllByRole("tab").map((t) => t.textContent)).toEqual(["‹overview›", "‹list›", "‹table view›"]);
    expect(screen.getByRole("button", { name: "‹only mine›" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "‹hide completed›" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "‹filter›" }).textContent).toBe("‹filter›");
    expect(screen.getAllByRole("button", { name: "‹sort by› ‹due date›" }).length).toBe(3);
    expect(screen.getByRole("button", { name: "‹add task›" })).toBeTruthy();
    expect(screen.getAllByRole("status").some((el) => el.textContent === "‹tasks› 5")).toBe(true);
    // A panel, its groups and rows: the date in German.
    const panel = screen.getByRole("region", { name: "Website refresh" });
    expect(within(panel).getByRole("img", { name: "‹public›" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "‹private›" })).toBeTruthy();
    expect(within(panel).getByText("‹group by›")).toBeTruthy();
    expect(within(panel).getAllByRole("radio").map((r) => r.textContent)).toEqual(["‹by label›", "‹by assignee›", "‹by status›", "‹by parent›", "‹by priority›", "‹by none›"]);
    expect(within(panel).getByRole("heading", { name: "‹no label›" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "‹group tasks› Research" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "‹reverse› Research" })).toBeTruthy();
    const row = within(panel).getByRole("button", { name: /Draft onboarding checklist/ });
    expect(within(row).getByRole("img", { name: "‹status icon› ‹todo›" })).toBeTruthy();
    expect(within(row).getByRole("img", { name: "‹priority icon› ‹high›" })).toBeTruthy();
    expect(row.textContent).toContain("‹due› 3. Jan.");
    const faq = within(panel).getByRole("button", { name: /Write the FAQ/ });
    expect(within(faq).getByRole("img", { name: "‹no priority›" })).toBeTruthy();
    expect(faq.textContent).toContain("3‹subtasks›");
    expect(await violations(container)).toEqual([]);

    // Its menus.
    fireEvent.click(within(panel).getByRole("button", { name: "‹panel options› Website refresh" }));
    await settle();
    expect([...screen.getByRole("menu").querySelectorAll('[role^="menuitem"]')].map((i) => i.textContent)).toEqual(["‹expand all›", "‹collapse all›", "‹show completed›"]);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await settle();
    fireEvent.click(within(panel).getByRole("button", { name: "‹filter by assignee› Website refresh" }));
    await settle();
    expect(screen.getAllByRole("menuitemradio")[0]!.textContent).toBe("‹everyone›");
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Ada Brennan/ }));
    await settle();
    expect(within(panel).getByRole("button", { name: "‹assignee is› Ada Brennan" })).toBeTruthy();
    // Grouped by status, priority and nothing.
    fireEvent.click(within(panel).getByRole("radio", { name: "‹by status›" }));
    expect(within(panel).getAllByRole("heading", { level: 5 }).map((h) => h.textContent)).toEqual(["‹todo›", "‹done›"]);
    fireEvent.click(within(panel).getByRole("radio", { name: "‹by none›" }));
    expect(within(panel).getByRole("heading", { level: 5, name: "‹all tasks›" })).toBeTruthy();
    fireEvent.click(within(panel).getByRole("radio", { name: "‹by parent›" }));
    expect(within(panel).getByRole("heading", { level: 5, name: "‹no parent›" })).toBeTruthy();

    // The toolbar's menus.
    fireEvent.click(screen.getByRole("button", { name: "‹page options›" }));
    await settle();
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["‹one column›", "‹reset filters›"]);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "‹filter›" }));
    await settle();
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["‹status›", "‹priority›", "‹label›", "‹assignee›"]);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await settle();
    fireEvent.click(screen.getAllByRole("button", { name: "‹sort by› ‹due date›" })[0]!);
    await settle();
    const sortMenu = screen.getByRole("menu", { name: "‹sort›" });
    expect(within(sortMenu).getAllByRole("menuitemradio").map((i) => i.textContent)).toEqual(["‹due date›", "‹priority key›", "‹name›", "‹status key›", "‹ascending›", "‹descending›"]);
    expect(within(sortMenu).getByRole("group", { name: "‹sort by›" })).toBeTruthy();
    expect(within(sortMenu).getByRole("group", { name: "‹order›" })).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await settle();

    // Nothing matches.
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByRole("heading", { name: "‹no match›" })).toBeTruthy();
    expect(screen.getByText("‹no match hint›")).toBeTruthy();
    expect(screen.getByRole("button", { name: "‹clear›" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "‹reset filters›" }));

    // The list and the table.
    fireEvent.click(screen.getByRole("tab", { name: "‹list›" }));
    expect(screen.getByRole("region", { name: "‹all tasks›" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "‹table view›" }));
    const table = screen.getByRole("table", { name: "‹table›" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["‹task›", "‹project›", "‹status›", "‹priority›", "‹label›", "‹due column›", "‹assignee›"].map((name) => expect.stringContaining(name)));
    expect(within(table).getAllByText("‹todo›").length).toBe(2);
    expect(within(table).getByText("‹urgent›")).toBeTruthy();
    expect(within(table).getByText("3. Jan.")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "‹table pages›" })).toBeTruthy();
    expect(screen.getAllByText("‹rows per page›").length).toBeGreaterThan(0);
    expect(await violations(container)).toEqual([]);
  });
});
