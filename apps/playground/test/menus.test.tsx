// Menus, Context menu, Hover card, Select and Multi-select: opened from the keyboard, driven with keys, checked for
// roles, names and state, and run through axe while open.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, ContextMenu, DropdownMenu, HoverCard, HoverCardProfile, MultiSelect, Select, type DropdownMenuEntry } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => <MotionConfig reducedMotion="always">{ui}</MotionConfig>;
// Floating UI moves focus in a microtask or the next frame.
const flush = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))));
// A key as a browser delivers it: on a button, Enter clicks on key down and Space clicks on key up, unless a handler
// called preventDefault on the key down.
const key = async (el: Element, k: string, init: KeyboardEventInit = {}) => {
  await act(async () => {
    const go = fireEvent.keyDown(el, { key: k, ...init });
    const button = el instanceof HTMLButtonElement && !el.disabled;
    if (go && button && k === "Enter") fireEvent.click(el);
    fireEvent.keyUp(el, { key: k, ...init });
    if (go && button && k === " ") fireEvent.click(el);
  });
  await flush();
};

const FILE_ITEMS: DropdownMenuEntry[] = [
  { id: "rename", label: "Rename", shortcut: ["⌘", "R"] },
  { id: "duplicate", label: "Duplicate", description: "Makes a copy in the same folder" },
  { id: "archive", label: "Archive", disabled: true },
  {
    type: "sub",
    id: "move",
    label: "Move to",
    items: [
      { id: "move-drafts", label: "Drafts" },
      { id: "move-shared", label: "Shared" },
    ],
  },
  { type: "separator" },
  {
    type: "group",
    id: "view",
    label: "View",
    items: [
      { type: "checkbox", id: "grid", label: "Show grid", defaultChecked: true },
      {
        type: "radio",
        id: "sort",
        label: "Sort by",
        defaultValue: "name",
        options: [
          { value: "name", label: "Name" },
          { value: "date", label: "Date modified" },
        ],
      },
    ],
  },
  { type: "separator" },
  { id: "delete", label: "Delete", tone: "danger" },
];

function FileMenu(props: { onAction?: (id: string) => void }) {
  return still(<DropdownMenu trigger={<Button variant="secondary">File</Button>} items={FILE_ITEMS} onAction={props.onAction} />);
}

const focused = () => document.activeElement as HTMLElement;

describe("Dropdown menu", () => {
  it("opens with Enter, Space and ↓ on the first row, and ↑ on the last", async () => {
    render(<FileMenu />);
    const trigger = screen.getByRole("button", { name: "File" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    for (const k of ["Enter", " ", "ArrowDown"]) {
      trigger.focus();
      await key(trigger, k);
      expect(screen.getByRole("menu", { name: "File" })).toBeTruthy();
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(focused().textContent).toContain("Rename");
      await key(focused(), "Escape");
      expect(screen.queryByRole("menu")).toBeNull();
      expect(focused()).toBe(trigger);
    }
    await key(trigger, "ArrowUp");
    expect(focused().textContent).toContain("Delete");
  });

  it("moves with arrows, skips disabled rows, loops, and jumps with Home, End and typeahead", async () => {
    render(<FileMenu />);
    const trigger = screen.getByRole("button", { name: "File" });
    trigger.focus();
    await key(trigger, "ArrowDown");
    const menu = screen.getByRole("menu");
    await key(focused(), "ArrowDown");
    expect(focused().textContent).toContain("Duplicate");
    await key(focused(), "ArrowDown");
    expect(focused().textContent).toContain("Move to");
    await key(focused(), "End");
    expect(focused().textContent).toContain("Delete");
    await key(focused(), "ArrowDown");
    expect(focused().textContent).toContain("Rename");
    await key(focused(), "Home");
    expect(focused().textContent).toContain("Rename");
    await key(menu, "d");
    expect(focused().textContent).toContain("Duplicate");
    expect(screen.getByRole("menuitem", { name: "Archive" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("names rows, describes them, and exposes shortcuts", async () => {
    render(<FileMenu />);
    const trigger = screen.getByRole("button", { name: "File" });
    await key(trigger, "Enter");
    const rename = screen.getByRole("menuitem", { name: "Rename" });
    expect(rename.getAttribute("aria-keyshortcuts")).toBe("Meta+R");
    const duplicate = screen.getByRole("menuitem", { name: "Duplicate" });
    expect(duplicate.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.getByRole("group", { name: "View" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Sort by" })).toBeTruthy();
  });

  it("opens a submenu with → and closes it with ←, returning to its row", async () => {
    const onAction = vi.fn();
    render(<FileMenu onAction={onAction} />);
    const trigger = screen.getByRole("button", { name: "File" });
    await key(trigger, "ArrowDown");
    await key(focused(), "End");
    await key(focused(), "Home");
    for (let i = 0; i < 2; i++) await key(focused(), "ArrowDown");
    const moveRow = screen.getByRole("menuitem", { name: "Move to" });
    expect(focused()).toBe(moveRow);
    expect(moveRow.getAttribute("aria-haspopup")).toBe("menu");
    await key(moveRow, "ArrowRight");
    expect(moveRow.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getAllByRole("menu")).toHaveLength(2);
    expect(focused().textContent).toContain("Drafts");
    await key(focused(), "ArrowLeft");
    expect(screen.getAllByRole("menu")).toHaveLength(1);
    expect(focused()).toBe(moveRow);
    // Pick in the submenu: the whole menu closes and focus returns to the trigger.
    await key(moveRow, "ArrowRight");
    await key(focused(), "ArrowDown");
    await act(async () => {
      fireEvent.click(focused());
    });
    await flush();
    expect(onAction).toHaveBeenCalledWith("move-shared");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(focused()).toBe(trigger);
  });

  it("closes only the open submenu on Escape, returning to its row; a second Escape closes the menu", async () => {
    render(<FileMenu />);
    const trigger = screen.getByRole("button", { name: "File" });
    await key(trigger, "ArrowDown");
    for (let i = 0; i < 2; i++) await key(focused(), "ArrowDown");
    const moveRow = screen.getByRole("menuitem", { name: "Move to" });
    await key(moveRow, "ArrowRight");
    expect(screen.getAllByRole("menu")).toHaveLength(2);
    await key(focused(), "Escape");
    expect(screen.getAllByRole("menu")).toHaveLength(1);
    expect(moveRow.getAttribute("aria-expanded")).toBe("false");
    expect(focused()).toBe(moveRow);
    await key(focused(), "Escape");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(focused()).toBe(trigger);
  });

  it("toggles checkbox rows and picks radio rows without closing", async () => {
    render(<FileMenu />);
    await key(screen.getByRole("button", { name: "File" }), "Enter");
    const grid = screen.getByRole("menuitemcheckbox", { name: "Show grid" });
    expect(grid.getAttribute("aria-checked")).toBe("true");
    await act(async () => {
      fireEvent.click(grid);
    });
    expect(grid.getAttribute("aria-checked")).toBe("false");
    const date = screen.getByRole("menuitemradio", { name: "Date modified" });
    expect(date.getAttribute("aria-checked")).toBe("false");
    await act(async () => {
      fireEvent.click(date);
    });
    expect(date.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitemradio", { name: "Name" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("menu")).toBeTruthy();
  });

  it("works controlled", async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(true);
      const [sort, setSort] = useState("name");
      return still(
        <>
          <DropdownMenu
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
            trigger={<Button>Sort</Button>}
            items={[{ type: "radio", id: "sort", value: sort, onValueChange: setSort, options: [{ value: "name", label: "Name" }, { value: "size", label: "Size" }] }]}
          />
          <output>{sort}</output>
        </>,
      );
    }
    render(<Controlled />);
    await flush();
    expect(screen.getByRole("menu")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitemradio", { name: "Size" }));
    });
    expect(screen.getByRole("status").textContent).toBe("size");
    await key(focused(), "Escape");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("mounts inside an open dialog that holds its trigger", async () => {
    render(
      still(
        <dialog open aria-label="Project settings">
          <DropdownMenu trigger={<Button>More</Button>} items={[{ id: "leave", label: "Leave project" }]} />
        </dialog>,
      ),
    );
    await key(screen.getByRole("button", { name: "More" }), "Enter");
    const menu = screen.getByRole("menu");
    expect(menu.closest("dialog")).toBe(screen.getByRole("dialog"));
  });

  it("passes axe while open, with a submenu open", async () => {
    const { container } = render(<FileMenu />);
    await key(screen.getByRole("button", { name: "File" }), "Enter");
    await key(focused(), "ArrowDown");
    await key(focused(), "ArrowDown");
    await key(focused(), "ArrowRight");
    expect(screen.getAllByRole("menu")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
    expect(await violations(document.body)).toEqual([]);
  });

  it("closes on Tab and hands focus to the trigger, so the browser moves on from there", async () => {
    render(<FileMenu />);
    const trigger = screen.getByRole("button", { name: "File" });
    await key(trigger, "ArrowDown");
    await key(focused(), "ArrowDown");
    await key(focused(), "ArrowDown");
    await key(focused(), "ArrowRight");
    expect(screen.getAllByRole("menu")).toHaveLength(2);
    await key(focused(), "Tab");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(focused()).toBe(trigger);
  });
});

const ROW_ITEMS: DropdownMenuEntry[] = [
  { id: "open", label: "Open" },
  { id: "share", label: "Share…" },
  { type: "separator" },
  { id: "remove", label: "Remove", tone: "danger" },
];

describe("Dropdown menu, native props", () => {
  it("passes native props, style and a ref to the menu panel", async () => {
    let node: HTMLDivElement | null = null;
    render(
      still(
        <DropdownMenu
          trigger={<Button variant="secondary">Plate</Button>}
          items={FILE_ITEMS}
          data-part="plate-menu"
          style={{ maxHeight: 320 }}
          ref={(el) => {
            node = el;
          }}
        />,
      ),
    );
    await key(screen.getByRole("button", { name: "Plate" }), "Enter");
    const panel = document.querySelector<HTMLElement>("[data-part='plate-menu']");
    expect(panel).not.toBeNull();
    expect(panel!.style.maxHeight).toBe("320px");
    expect(node).toBe(panel);
    expect(panel!.contains(screen.getByRole("menuitem", { name: /Rename/ }))).toBe(true);
  });
});

describe("Context menu", () => {
  it("opens on Shift+F10 at the focused element, with focus on the first row", async () => {
    const onAction = vi.fn();
    render(
      still(
        <ContextMenu items={ROW_ITEMS} onAction={onAction} menuLabel="Actions for Q3 report">
          <button type="button">Q3 report</button>
        </ContextMenu>,
      ),
    );
    const row = screen.getByRole("button", { name: "Q3 report" });
    row.focus();
    await key(row, "F10", { shiftKey: true });
    const menu = screen.getByRole("menu", { name: "Actions for Q3 report" });
    expect(menu).toBeTruthy();
    expect(focused().textContent).toContain("Open");
    await key(focused(), "ArrowDown");
    expect(focused().textContent).toContain("Share");
    await key(focused(), "Escape");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(focused()).toBe(row);
    // The Menu key does the same, and Enter picks.
    await key(row, "ContextMenu");
    await key(focused(), "Enter");
    expect(onAction).toHaveBeenCalledWith("open");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens at the pointer on right-click and passes axe", async () => {
    const { container } = render(
      still(
        <ContextMenu items={ROW_ITEMS} menuLabel="Card actions">
          <div tabIndex={0}>Drop files here</div>
        </ContextMenu>,
      ),
    );
    const area = screen.getByText("Drop files here");
    let prevented = false;
    await act(async () => {
      prevented = !fireEvent.contextMenu(area, { clientX: 120, clientY: 80 });
    });
    await flush();
    expect(prevented).toBe(true);
    expect(screen.getByRole("menu", { name: "Card actions" })).toBeTruthy();
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    expect(await violations(container)).toEqual([]);
    expect(await violations(document.body)).toEqual([]);
  });

  it("opens on a long press with a finger, and swallows the click that ends it", async () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    try {
      render(
        still(
          <ContextMenu items={ROW_ITEMS}>
            <button type="button" onClick={onClick}>
              Photo
            </button>
          </ContextMenu>,
        ),
      );
      const photo = screen.getByRole("button", { name: "Photo" });
      act(() => {
        fireEvent.pointerDown(photo, { pointerType: "touch", clientX: 40, clientY: 40 });
      });
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(screen.getByRole("menu")).toBeTruthy();
      act(() => {
        fireEvent.pointerUp(photo, { pointerType: "touch" });
        fireEvent.click(photo);
      });
      expect(onClick).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Context menu, nested", () => {
  const OUTER: DropdownMenuEntry[] = [{ id: "new-folder", label: "New folder" }];
  const INNER: DropdownMenuEntry[] = [{ id: "open-scan", label: "Open scan" }];
  const Nested = () =>
    still(
      <ContextMenu items={OUTER} menuLabel="Folder actions">
        <p>Glass negatives, 1910–1925</p>
        <ContextMenu items={INNER} menuLabel="Scan actions">
          <button type="button">Harbour at dawn</button>
        </ContextMenu>
      </ContextMenu>,
    );

  it("opens only the innermost menu on a right-click", async () => {
    render(<Nested />);
    await act(async () => {
      fireEvent.contextMenu(screen.getByRole("button", { name: "Harbour at dawn" }), { clientX: 60, clientY: 60 });
    });
    await flush();
    expect(screen.getAllByRole("menu").map((m) => m.getAttribute("aria-label"))).toEqual(["Scan actions"]);
  });

  it("opens only the innermost menu on a long press", async () => {
    vi.useFakeTimers();
    try {
      render(<Nested />);
      act(() => {
        fireEvent.pointerDown(screen.getByRole("button", { name: "Harbour at dawn" }), { pointerType: "touch", clientX: 40, clientY: 40 });
      });
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(screen.getAllByRole("menu").map((m) => m.getAttribute("aria-label"))).toEqual(["Scan actions"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens the outer menu on a right-click outside the inner area", async () => {
    render(<Nested />);
    await act(async () => {
      fireEvent.contextMenu(screen.getByText("Glass negatives, 1910–1925"), { clientX: 20, clientY: 20 });
    });
    await flush();
    expect(screen.getAllByRole("menu").map((m) => m.getAttribute("aria-label"))).toEqual(["Folder actions"]);
  });
});

describe("Hover card", () => {
  it("opens on keyboard focus, describes its trigger, and closes on Escape", async () => {
    const { container } = render(
      still(
        <HoverCard content={<HoverCardProfile name="Ines Okafor" role="Product designer, Payments" bio="Designs the checkout flows." stats={[{ label: "Reviews", value: 128 }]} />}>
          <a href="/people/ines">@ines</a>
        </HoverCard>,
      ),
    );
    const link = screen.getByRole("link", { name: "@ines" });
    await act(async () => {
      link.focus();
    });
    await flush();
    const card = screen.getByRole("tooltip");
    expect(card.textContent).toContain("Ines Okafor");
    expect(link.getAttribute("aria-describedby")).toBe(card.id);
    expect(await violations(container)).toEqual([]);
    expect(await violations(document.body)).toEqual([]);
    await key(link, "Escape");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("leaves a tap on touch to the trigger: the card opens for a mouse, never for a finger", async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      still(
        <HoverCard openDelay={0} closeDelay={0} content={<HoverCardProfile name="Ines Okafor" role="Registrar" />}>
          <a href="/people/ines" onClick={onClick}>@ines</a>
        </HoverCard>,
      ),
    );
    const link = screen.getByRole("link", { name: "@ines" });
    fireEvent.pointerEnter(link, { pointerType: "touch" });
    fireEvent.mouseEnter(link);
    fireEvent.pointerDown(link, { pointerType: "touch" });
    fireEvent.pointerUp(link, { pointerType: "touch" });
    fireEvent.click(link);
    await act(() => new Promise((done) => setTimeout(done, 120)));
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.pointerLeave(link, { pointerType: "touch" });
    fireEvent.mouseLeave(link);
    fireEvent.pointerEnter(link, { pointerType: "mouse" });
    fireEvent.mouseEnter(link);
    fireEvent.mouseMove(link);
    // A card closed moments ago leaves the next one a short intent wait.
    await act(() => new Promise((done) => setTimeout(done, 120)));
    await flush();
    expect(screen.getByRole("tooltip").textContent).toContain("Ines Okafor");
  });
});

const REGIONS = [
  { value: "us-east", label: "US East", description: "Virginia" },
  { value: "us-west", label: "US West", description: "Oregon", disabled: true },
  { label: "Europe", options: [
    { value: "eu-west", label: "Europe West", description: "Ireland" },
    { value: "eu-central", label: "Europe Central", description: "Frankfurt" },
  ] },
];

describe("Select", () => {
  it("opens from the keyboard, moves with arrows and typing, and picks with Enter into the form", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(
        <form aria-label="Deploy">
          <Select label="Region" name="region" options={REGIONS} onValueChange={onValueChange} placeholder="Choose a region" />
        </form>,
      ),
    );
    const field = screen.getByRole("combobox", { name: "Region" });
    expect(field.textContent).toContain("Choose a region");
    field.focus();
    await key(field, "ArrowDown");
    const list = screen.getByRole("listbox", { name: "Region" });
    expect(field.getAttribute("aria-expanded")).toBe("true");
    expect(focused()).toBe(field);
    const active = () => document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent ?? "";
    expect(active()).toContain("US East");
    await key(field, "ArrowDown");
    // US West is disabled and skipped.
    expect(active()).toContain("Europe West");
    expect(within(list).getByRole("group", { name: "Europe" })).toBeTruthy();
    await key(field, "e");
    await key(field, "u");
    await key(field, "r");
    await key(field, "o");
    await key(field, "p");
    await key(field, "e");
    await key(field, " ");
    await key(field, "c");
    expect(active()).toContain("Europe Central");
    expect(await violations(container)).toEqual([]);
    expect(await violations(document.body)).toEqual([]);
    await new Promise((r) => setTimeout(r, 800));
    await key(field, "Enter");
    expect(onValueChange).toHaveBeenCalledWith("eu-central", expect.objectContaining({ value: "eu-central" }));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field.textContent).toContain("Europe Central");
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("region")).toBe("eu-central");
    // Reopening starts on the chosen option, which is marked selected.
    await key(field, "Enter");
    expect(active()).toContain("Europe Central");
    expect(screen.getByRole("option", { name: /Europe Central/ }).getAttribute("aria-selected")).toBe("true");
    await key(field, "Escape");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(focused()).toBe(field);
  });

  it("opens on a typed letter at the match, and works controlled", async () => {
    function Controlled() {
      const [region, setRegion] = useState("us-east");
      return still(
        <>
          <Select aria-label="Region" options={REGIONS} value={region} onValueChange={setRegion} />
          <output>{region}</output>
        </>,
      );
    }
    render(<Controlled />);
    const field = screen.getByRole("combobox", { name: "Region" });
    field.focus();
    await key(field, "e");
    expect(screen.getByRole("listbox")).toBeTruthy();
    const active = () => document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent ?? "";
    expect(active()).toContain("Europe West");
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /Europe Central/ }));
    });
    await flush();
    expect(screen.getByRole("status").textContent).toBe("eu-central");
  });

  it("leaves focus where the next click put it (Arc issue #34)", async () => {
    render(
      still(
        <>
          <Select label="Region" options={REGIONS} />
          <label>
            Project name
            <input />
          </label>
        </>,
      ),
    );
    const field = screen.getByRole("combobox", { name: "Region" });
    await act(async () => {
      fireEvent.pointerDown(field, { pointerType: "mouse", button: 0 });
      fireEvent.click(field);
    });
    await flush();
    expect(screen.getByRole("listbox")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /US East/ }));
    });
    const other = screen.getByRole("textbox", { name: "Project name" });
    await act(async () => {
      other.focus();
    });
    for (let t = 0; t < 6; t++) await flush();
    await act(() => new Promise<void>((r) => setTimeout(r, 300)));
    expect(field.textContent).toContain("US East");
    expect(focused()).toBe(other);
  });
});

const TEAMS = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research" },
  { value: "platform", label: "Platform" },
  { value: "growth", label: "Growth" },
  { value: "legal", label: "Legal", disabled: true },
];

describe("Multi-select", () => {
  it("shows picks as chips with remove buttons and a +N for the rest", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(
        <form aria-label="Access">
          <MultiSelect label="Teams" name="teams" options={TEAMS} defaultValue={["design", "research", "platform"]} onValueChange={onValueChange} />
        </form>,
      ),
    );
    const field = screen.getByRole("button", { name: /Teams/ });
    expect(field.getAttribute("aria-haspopup")).toBe("dialog");
    expect(screen.getByRole("button", { name: "Remove Design" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove Research" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remove Platform" })).toBeNull();
    expect(container.textContent).toContain("+1");
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).getAll("teams")).toEqual(["design", "research", "platform"]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove Design" }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith(["research", "platform"]);
    expect(screen.queryByRole("button", { name: "Remove Design" })).toBeNull();
    expect(screen.getByRole("button", { name: "Remove Platform" })).toBeTruthy();
    expect(focused()).toBe(field);
    expect(await violations(container)).toEqual([]);
  });

  it("searches, toggles with Enter, caps at max, and selects all and clears", async () => {
    const { container } = render(still(<MultiSelect label="Reviewers" options={TEAMS} max={2} />));
    const field = screen.getByRole("button", { name: /Reviewers/ });
    await key(field, "Enter");
    const panel = screen.getByRole("dialog", { name: "Reviewers" });
    const search = within(panel).getByRole("combobox", { name: "Search" });
    expect(focused()).toBe(search);
    const list = within(panel).getByRole("listbox");
    expect(list.getAttribute("aria-multiselectable")).toBe("true");
    await act(async () => {
      fireEvent.change(search, { target: { value: "gr" } });
    });
    expect(within(list).getAllByRole("option")).toHaveLength(1);
    await key(search, "ArrowDown");
    await key(search, "Enter");
    expect(within(list).getByRole("option", { name: "Growth" }).getAttribute("aria-selected")).toBe("true");
    await act(async () => {
      fireEvent.change(search, { target: { value: "" } });
    });
    await key(search, "ArrowDown");
    await key(search, "Enter");
    expect(within(list).getByRole("option", { name: "Design" }).getAttribute("aria-selected")).toBe("true");
    // Two is the cap: the rest turn off and the limit is spoken.
    expect(within(list).getByRole("option", { name: "Research" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getAllByRole("status").some((s) => s.textContent?.includes("Limit reached"))).toBe(true);
    expect(await violations(container)).toEqual([]);
    expect(await violations(document.body)).toEqual([]);
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Clear" }));
    });
    expect(within(list).queryAllByRole("option", { selected: true })).toHaveLength(0);
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Select all" }));
    });
    expect(within(list).getAllByRole("option", { selected: true })).toHaveLength(2);
    await key(search, "Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(focused()).toBe(field);
  });
});
