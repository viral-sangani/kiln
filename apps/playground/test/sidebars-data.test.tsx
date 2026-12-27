// The sidebars and data track: Sidebar, AI sidebar, Voice note, Attachment upload, Data grid, and the Resource sidebar
// and Task table blocks. Their opened states (sheets, menus, rename fields, recording bars, previews) and keys, in
// controlled and uncontrolled use, with axe on the states the mount test never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AiSidebar,
  AttachmentUpload,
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
  type AttachmentUploadItem,
  type DataGridColumn,
  type SidebarProviderProps,
} from "@kiln/ui/porcelain";
import { ResourceSidebar, TaskTable, type ResourceSidebarRailItem, type TaskTablePerson, type TaskTableProject } from "@kiln/ui/porcelain/blocks";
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

/* Attachment upload ------------------------------------------------------------------------------ */

const PREVIEW = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";
const ATTACHMENTS: AttachmentUploadItem[] = [
  { id: "brief", name: "launch-brief.pdf", kind: "file", size: 482_000 },
  { id: "sketch", name: "hero-sketch.png", kind: "image", size: 24_600, preview: PREVIEW },
  { id: "board", name: "Research board", kind: "link", href: "https://example.com/board" },
  { id: "budget", name: "budget-q3.xlsx", kind: "file", size: 1_250_000, status: "failed", error: "The connection dropped" },
  { id: "deck", name: "pitch-deck.key", kind: "file", size: 8_000_000, status: "uploading", progress: 0.4 },
];

describe("Attachment upload", () => {
  it("removes, retries and shows progress, uncontrolled", async () => {
    const onRemove = vi.fn();
    const onRetry = vi.fn();
    const onValueChange = vi.fn();
    const { container } = mount(<AttachmentUpload defaultValue={ATTACHMENTS} onRemove={onRemove} onRetry={onRetry} onValueChange={onValueChange} />);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    const bar = screen.getByRole("progressbar", { name: "Uploading pitch-deck.key" });
    expect(bar.getAttribute("aria-valuenow")).toBe("40");
    expect(screen.getByRole("link", { name: "Open Research board" }).getAttribute("href")).toBe("https://example.com/board");
    expect(screen.getByText("The connection dropped")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Retry budget-q3.xlsx" }));
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ id: "budget" }));

    fireEvent.click(screen.getByRole("button", { name: "Remove launch-brief.pdf" }));
    await settle();
    expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ id: "brief" }));
    expect(onValueChange.mock.lastCall![0].map((item: AttachmentUploadItem) => item.id)).toEqual(["sketch", "board", "budget", "deck"]);
    expect(screen.queryByText("launch-brief.pdf")).toBeNull();
    expect(screen.getByText("launch-brief.pdf removed.")).toBeTruthy();
    // Focus moves to the next row's action, not to the page.
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove hero-sketch.png" }));
    expect(await violations(container)).toEqual([]);
  });

  it("previews an image in a dialog", async () => {
    const { container } = mount(<AttachmentUpload defaultValue={ATTACHMENTS} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview hero-sketch.png" }));
    await settle();
    const dialog = screen.getByRole("dialog", { name: "hero-sketch.png" });
    expect(within(dialog).getByRole("img")).toBeTruthy();
    expect(await violations(container.ownerDocument.body)).toEqual([]);
  });

  it("adds accepted files and reports the rest, controlled", async () => {
    const onFilesAdd = vi.fn();
    const onReject = vi.fn();
    function Controlled() {
      const [items, setItems] = useState<AttachmentUploadItem[]>([]);
      return <AttachmentUpload value={items} onValueChange={setItems} onFilesAdd={onFilesAdd} onReject={onReject} accept=".pdf,image/*" maxSize={1024 * 1024} />;
    }
    mount(<Controlled />);
    const input = screen.getByLabelText("Upload attachments") as HTMLInputElement;
    const ok = new File(["%PDF"], "notes.pdf", { type: "application/pdf" });
    const wrong = new File(["x"], "data.csv", { type: "text/csv" });
    const big = new File([new Uint8Array(2 * 1024 * 1024)], "huge.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [ok, wrong, big] } });
    await settle();
    expect(onFilesAdd).toHaveBeenCalledWith([expect.objectContaining({ name: "notes.pdf", kind: "file" })]);
    expect(onReject.mock.calls[0]![0].map((each: { reason: string }) => each.reason)).toEqual(["type", "size"]);
    expect(screen.getByText("notes.pdf")).toBeTruthy();
    expect(screen.queryByText("huge.png")).toBeNull();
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

/* Resource sidebar ------------------------------------------------------------------------------- */

const RAIL: ResourceSidebarRailItem[][] = [
  [
    { id: "home", label: "Home", icon: <span /> },
    { id: "inbox", label: "Inbox", icon: <span />, dot: true },
    { id: "library", label: "Library", icon: <span /> },
  ],
];

function resourceSidebar(props: Partial<Parameters<typeof ResourceSidebar>[0]> = {}) {
  return (
    <ResourceSidebar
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

describe("Resource sidebar", () => {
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
});
