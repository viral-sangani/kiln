// The tables track: Data table, Tree table, Filter toolbar, JSON viewer and the Records table block. Sorting, selection,
// tree keys, copying and the block's views, search and export, in controlled and uncontrolled use, with axe on the
// states the demo mount never reaches. jsdom turns no key press into a click, so where a native button would get Enter
// or Space, the test moves focus with the arrow keys and then clicks the focused element.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataGrid, DataTable, FilterToolbar, JsonViewer, TreeTable, type DataTableColumn, type FilterToolbarField, type TreeTableColumn, type TreeTableRow } from "@kilnui/react/porcelain";
import { RecordsTable, type RecordsTableColumn, type RecordsTableView } from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

const still = (node: ReactNode) => render(<MotionConfig reducedMotion="always">{node}</MotionConfig>);
const flush = () => act(async () => {});

/* Data ------------------------------------------------------------------------------------------ */

interface Item {
  id: string;
  name: string;
  team: string;
  amount: number;
}
const ITEMS: Item[] = [
  { id: "a", name: "Cedar", team: "Ops", amount: 300 },
  { id: "b", name: "Alder", team: "Sales", amount: 1200 },
  { id: "c", name: "Birch", team: "Ops", amount: 50 },
];
const COLUMNS: DataTableColumn<Item>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "team", header: "Team" },
  { key: "amount", header: "Amount", sortable: true, numeric: true },
];
const names = (table: HTMLElement) => within(table).getAllByRole("rowheader").map((cell) => cell.textContent);
const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(`^${name}`) });

/* Data table ------------------------------------------------------------------------------------ */

describe("Data table", () => {
  it("sorts by click: ascending, descending, then back to the rows' own order, with aria-sort on that column only", async () => {
    const { container } = still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);
    const table = screen.getByRole("table", { name: "Items" });
    expect(names(table)).toEqual(["Cedar", "Alder", "Birch"]);
    expect(header("Name").getAttribute("aria-sort")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Amount/ }));
    expect(header("Amount").getAttribute("aria-sort")).toBe("ascending");
    expect(header("Name").getAttribute("aria-sort")).toBeNull();
    expect(names(table)).toEqual(["Birch", "Cedar", "Alder"]);

    fireEvent.click(screen.getByRole("button", { name: /^Amount/ }));
    expect(header("Amount").getAttribute("aria-sort")).toBe("descending");
    expect(names(table)).toEqual(["Alder", "Cedar", "Birch"]);

    fireEvent.click(screen.getByRole("button", { name: /^Amount/ }));
    expect(header("Amount").getAttribute("aria-sort")).toBeNull();
    expect(names(table)).toEqual(["Cedar", "Alder", "Birch"]);
    expect(await violations(container)).toEqual([]);
  });

  it("sorts from the keyboard: arrows walk the header buttons, and the change is announced", async () => {
    still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);
    const name = screen.getByRole("button", { name: /^Name/ });
    name.focus();
    fireEvent.keyDown(name, { key: "ArrowRight" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Amount/ }));
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(document.activeElement).toBe(name);
    fireEvent.click(document.activeElement!); // Enter on the focused button
    expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    expect(names(screen.getByRole("table"))).toEqual(["Alder", "Birch", "Cedar"]);
    expect(screen.getAllByRole("status").some((s) => s.textContent?.includes("Sorted by Name, ascending"))).toBe(true);
  });

  it("controlled sort reports the next sort and shows only what it is given", () => {
    const onSortChange = vi.fn();
    const { rerender } = still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} sort={{ key: "amount", direction: "desc" }} onSortChange={onSortChange} />);
    expect(header("Amount").getAttribute("aria-sort")).toBe("descending");
    fireEvent.click(screen.getByRole("button", { name: /^Amount/ }));
    expect(onSortChange).toHaveBeenLastCalledWith(null);
    expect(header("Amount").getAttribute("aria-sort")).toBe("descending");
    rerender(
      <MotionConfig reducedMotion="always">
        <DataTable label="Items" rows={ITEMS} columns={COLUMNS} sort={null} onSortChange={onSortChange} />
      </MotionConfig>,
    );
    expect(header("Amount").getAttribute("aria-sort")).toBeNull();
  });

  it("select all turns mixed with some rows on, selects every row, and Escape clears", async () => {
    const onSelectedChange = vi.fn();
    const { container } = still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} selectable onSelectedChange={onSelectedChange} />);
    const all = screen.getByRole("checkbox", { name: "Select all rows" }) as HTMLInputElement;
    expect(all.checked).toBe(false);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Alder" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["b"]);
    expect(all.indeterminate).toBe(true);
    expect(await violations(container)).toEqual([]);

    fireEvent.click(all);
    expect(onSelectedChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
    expect(all.checked).toBe(true);
    expect(all.indeterminate).toBe(false);

    fireEvent.keyDown(all, { key: "Escape" });
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
    expect(all.checked).toBe(false);
  });

  it("controlled selection keeps ids from other pages", () => {
    const onSelectedChange = vi.fn();
    still(<DataTable label="Items" rows={ITEMS.slice(0, 2)} columns={COLUMNS} selectable selected={["c"]} onSelectedChange={onSelectedChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(expect.arrayContaining(["a", "b", "c"]));
  });

  it("keys rows without an id by rowKey, and even without one never ticks every row at once", () => {
    const seeds = [
      { sku: "TOM-01", name: "Brandywine" },
      { sku: "BEA-04", name: "Scarlet runner" },
    ];
    const columns: DataTableColumn<(typeof seeds)[number]>[] = [{ key: "name", header: "Variety" }];
    const onSelectedChange = vi.fn();
    const { unmount } = still(<DataTable label="Seeds" rows={seeds} rowKey="sku" columns={columns} selectable onSelectedChange={onSelectedChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Brandywine" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["TOM-01"]);
    unmount();

    // The types ask for rowKey here; plain JavaScript that leaves it out still gets one row per tick.
    still(<DataTable label="Seeds" rows={seeds} columns={columns} selectable {...({} as { rowKey: "sku" })} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Brandywine" }));
    expect((screen.getByRole("checkbox", { name: "Select Brandywine" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("checkbox", { name: "Select Scarlet runner" }) as HTMLInputElement).checked).toBe(false);
  });

  it("activates a row from its first cell, and shows an empty state", () => {
    const onRowActivate = vi.fn();
    const { rerender } = still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} onRowActivate={onRowActivate} />);
    fireEvent.click(screen.getByRole("button", { name: "Birch" }));
    expect(onRowActivate).toHaveBeenCalledWith(ITEMS[2]);
    rerender(
      <MotionConfig reducedMotion="always">
        <DataTable label="Items" rows={[]} columns={COLUMNS} />
      </MotionConfig>,
    );
    expect(screen.getByText("No rows to show")).toBeTruthy();
  });

  describe("on a narrow screen", () => {
    const sizes = {
      scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
    };
    afterEach(() => {
      for (const [key, descriptor] of Object.entries(sizes)) if (descriptor) Object.defineProperty(HTMLElement.prototype, key, descriptor);
    });

    it("makes the scroll region focusable and named only while the table overflows", async () => {
      const { unmount } = still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);
      expect(screen.getByRole("region", { name: "Items" }).getAttribute("tabindex")).toBeNull();
      unmount();

      Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => 900 });
      Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 360 });
      const { container } = still(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);
      const region = screen.getByRole("region", { name: "Items" });
      expect(region.getAttribute("tabindex")).toBe("0");
      region.focus();
      expect(document.activeElement).toBe(region);
      expect(await violations(container)).toEqual([]);
    });
  });
});

describe("Loading errors", () => {
  it("shows an error in place of the rows, as an alert, in every table", () => {
    still(
      <>
        <DataTable label="Seed packets" rows={ITEMS} columns={COLUMNS} error />
        <DataTable label="Orders" rows={ITEMS} columns={COLUMNS} error="The order list is offline. Try again in a minute." />
        <DataGrid label="Stock" rows={ITEMS} columns={[{ key: "name", header: "Name" }]} error labels={{ error: "Lager nicht geladen" }} />
        <TreeTable label="Beds" rows={[{ id: "a", data: { name: "Bed A" } }]} columns={[{ key: "name", header: "Name" }]} error />
      </>,
    );
    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent);
    expect(alerts).toHaveLength(4);
    expect(alerts[0]).toContain("Couldn’t load the rows");
    expect(alerts[1]).toContain("The order list is offline");
    expect(alerts[2]).toContain("Lager nicht geladen");
    expect(screen.queryByText("Cedar")).toBeNull();
    expect(screen.queryByText("Bed A")).toBeNull();
  });
});

/* Tree table ------------------------------------------------------------------------------------ */

interface Line {
  name: string;
  budget: number;
}
const TREE: TreeTableRow<Line>[] = [
  {
    id: "product",
    data: { name: "Product", budget: 100 },
    children: [
      { id: "design", data: { name: "Design", budget: 40 } },
      { id: "web", data: { name: "Web", budget: 60 } },
    ],
  },
  { id: "ops", data: { name: "Operations", budget: 30 } },
];
const TREE_COLUMNS: TreeTableColumn<Line>[] = [
  { key: "name", header: "Team", sortable: true },
  { key: "budget", header: "Budget", numeric: true, sortable: true },
];
const row = (name: string) => screen.getAllByRole("row").find((r) => r.getAttribute("aria-level") && within(r).queryByText(name))!;

describe("Tree table", () => {
  it("opens and closes rows with the arrow keys, as in the treegrid pattern", async () => {
    const onExpandedChange = vi.fn();
    const { container } = still(<TreeTable label="Budget" rows={TREE} columns={TREE_COLUMNS} onExpandedChange={onExpandedChange} />);
    const grid = screen.getByRole("treegrid", { name: "Budget" });
    const product = row("Product");
    expect(product.getAttribute("aria-expanded")).toBe("false");
    expect(product.getAttribute("tabindex")).toBe("0");
    expect(within(grid).queryByText("Design")).toBeNull();

    product.focus();
    fireEvent.keyDown(product, { key: "ArrowRight" });
    expect(onExpandedChange).toHaveBeenLastCalledWith(["product"]);
    expect(row("Product").getAttribute("aria-expanded")).toBe("true");
    expect(row("Design").getAttribute("aria-level")).toBe("2");
    expect(row("Design").getAttribute("aria-posinset")).toBe("1");
    expect(row("Design").getAttribute("aria-setsize")).toBe("2");

    fireEvent.keyDown(row("Product"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(row("Design"));
    fireEvent.keyDown(row("Design"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(row("Web"));
    fireEvent.keyDown(row("Web"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(row("Product"));
    expect(await violations(container)).toEqual([]);

    fireEvent.keyDown(row("Product"), { key: "ArrowLeft" });
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
    expect(row("Product").getAttribute("aria-expanded")).toBe("false");
    await flush();
  });

  it("mirrors its arrows right to left, and names everything from labels", () => {
    const onExpandedChange = vi.fn();
    still(
      <div style={{ direction: "rtl" }}>
        <TreeTable label="Budget" rows={TREE} columns={TREE_COLUMNS} selectable onExpandedChange={onExpandedChange} labels={{ selectAll: "Tout sélectionner", expandAll: "Tout déplier" }} />
      </div>,
    );
    expect(screen.getByRole("checkbox", { name: "Tout sélectionner" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tout déplier" })).toBeTruthy();
    row("Product").focus();
    fireEvent.keyDown(row("Product"), { key: "ArrowRight" });
    expect(onExpandedChange).not.toHaveBeenCalled();
    fireEvent.keyDown(row("Product"), { key: "ArrowLeft" });
    expect(onExpandedChange).toHaveBeenLastCalledWith(["product"]);
  });

  it("cascades selection: Space on a parent selects its children, and one child makes the parent mixed", async () => {
    const onSelectedChange = vi.fn();
    const { container } = still(<TreeTable label="Budget" rows={TREE} columns={TREE_COLUMNS} selectable defaultExpanded={["product"]} onSelectedChange={onSelectedChange} />);
    const product = row("Product");
    product.focus();
    fireEvent.keyDown(product, { key: " " });
    expect(onSelectedChange).toHaveBeenLastCalledWith(expect.arrayContaining(["product", "design", "web"]));
    expect(row("Design").getAttribute("aria-selected")).toBe("true");

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Design" }));
    expect(row("Design").getAttribute("aria-selected")).toBe("false");
    expect((screen.getByRole("checkbox", { name: "Select Product" }) as HTMLInputElement).indeterminate).toBe(true);
    expect((screen.getByRole("checkbox", { name: "Select all rows" }) as HTMLInputElement).indeterminate).toBe(true);
    expect(await violations(container)).toEqual([]);
  });

  it("sorts each level on its own with a controlled sort", () => {
    still(<TreeTable label="Budget" rows={TREE} columns={TREE_COLUMNS} defaultExpanded={["product"]} sort={{ key: "budget", direction: "desc" }} />);
    const order = screen
      .getAllByRole("row")
      .filter((r) => r.getAttribute("aria-level"))
      .map((r) => within(r).getAllByRole("gridcell").map((c) => c.textContent)[0]);
    expect(order).toEqual(["Product", "Web", "Design", "Operations"]);
    expect(screen.getByRole("columnheader", { name: /^Budget/ }).getAttribute("aria-sort")).toBe("descending");
  });
});

/* JSON viewer ----------------------------------------------------------------------------------- */

const PAYLOAD = {
  id: "ord_1",
  paid: true,
  note: null,
  customer: { name: "Ada", tags: ["vip"] },
  lines: Array.from({ length: 60 }, (_, i) => i * 10),
};
const item = (name: RegExp) => screen.getByRole("treeitem", { name });

describe("JSON viewer", () => {
  it("expands branches from the keyboard and folds long arrays into pages", async () => {
    const onExpandedChange = vi.fn();
    const { container } = still(<JsonViewer data={PAYLOAD} rootName="order" label="Order" onExpandedChange={onExpandedChange} />);
    expect(screen.getByRole("tree", { name: "Order" })).toBeTruthy();
    const root = item(/^order, object/);
    expect(root.getAttribute("aria-expanded")).toBe("true");
    const customer = item(/^customer, object, 2 keys/);
    expect(customer.getAttribute("aria-expanded")).toBe("false");
    expect(customer.getAttribute("aria-level")).toBe("2");

    root.focus();
    for (let i = 0; i < 4; i++) fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(item(/^customer, object/));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(onExpandedChange).toHaveBeenLastCalledWith(["order", "order.customer"]);
    expect(item(/^customer, object/).getAttribute("aria-expanded")).toBe("true");
    expect(item(/^name: Ada/).getAttribute("aria-level")).toBe("3");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(item(/^name: Ada/));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(item(/^customer, object/));

    fireEvent.keyDown(document.activeElement!, { key: "End" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(item(/^lines, array, 60 items/).getAttribute("aria-expanded")).toBe("true");
    const more = item(/^Show 10 more, 10 hidden/);
    expect(screen.getAllByRole("treeitem", { name: /^\d+: \d+$/ })).toHaveLength(50);
    fireEvent.click(more);
    expect(screen.getAllByRole("treeitem", { name: /^\d+: \d+$/ })).toHaveLength(60);
    expect(await violations(container)).toEqual([]);
    await flush();
  });

  it("copies the current row's value and path with the buttons and with ⌘C / Ctrl+C", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText");
    const onCopy = vi.fn();
    still(<JsonViewer data={PAYLOAD} rootName="order" onCopy={onCopy} />);
    const id = item(/^id: ord_1/);
    fireEvent.click(id);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy path order.id" }));
    });
    expect(write).toHaveBeenLastCalledWith("order.id");
    expect(onCopy).toHaveBeenLastCalledWith({ kind: "path", path: "order.id", text: "order.id" });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy value of order.id" }));
    });
    expect(write).toHaveBeenLastCalledWith("ord_1");

    const customer = item(/^customer, object/);
    customer.focus();
    fireEvent.click(customer);
    await act(async () => {
      fireEvent.keyDown(document.activeElement!, { key: "c", ctrlKey: true });
    });
    expect(write).toHaveBeenLastCalledWith(JSON.stringify(PAYLOAD.customer, null, 2));
    await act(async () => {
      fireEvent.keyDown(document.activeElement!, { key: "c", ctrlKey: true, shiftKey: true });
    });
    expect(write).toHaveBeenLastCalledWith("order.customer");
    expect(onCopy).toHaveBeenLastCalledWith({ kind: "path", path: "order.customer", text: "order.customer" });
    write.mockRestore();
  });

  it("searches keys and values, opens the branches that hold them, and steps through matches", async () => {
    const { container } = still(<JsonViewer data={PAYLOAD} rootName="order" defaultQuery="vip" />);
    expect(screen.getByText("Match 1 of 1")).toBeTruthy();
    expect(item(/^customer, object/).getAttribute("aria-expanded")).toBe("true");
    expect(item(/^tags, array/).getAttribute("aria-expanded")).toBe("true");
    expect(item(/^0: vip/)).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search JSON" }), { target: { value: "zzz" } });
    expect(screen.getByText("No matches")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next match" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("writes counts in its locale, takes its words from labels, and stays left to right on a right-to-left page", () => {
    const big = { lines: Array.from({ length: 1200 }, (_, i) => i) };
    still(
      <div style={{ direction: "rtl" }}>
        <JsonViewer
          data={big}
          rootName="graines"
          locale="de-DE"
          defaultExpanded={["graines", "graines.lines"]}
          labels={{ items: "{count} Einträge", key: "{count} Schlüssel", expandAll: "Alles öffnen", showMore: "{count} weitere", hidden: "{count} verborgen" }}
        />
      </div>,
    );
    expect(item(/^lines, array, 1\.200 Einträge/)).toBeTruthy();
    expect(item(/^50 weitere, 1\.150 verborgen/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Alles öffnen" })).toBeTruthy();
    item(/^graines, object/).focus();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(item(/^lines, array/));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(item(/^lines, array/).getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(item(/^lines, array/).getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(item(/^0: 0$/));
  });
});

/* Filter toolbar -------------------------------------------------------------------------------- */

const FIELDS: FilterToolbarField[] = [
  {
    id: "status",
    label: "Status",
    options: [
      { value: "open", label: "Open", count: 4 },
      { value: "closed", label: "Closed", count: 2 },
    ],
  },
  {
    id: "priority",
    label: "Priority",
    options: [
      { value: "high", label: "High", count: 3 },
      { value: "low", label: "Low", count: 3 },
    ],
  },
];

describe("Filter toolbar", () => {
  it("adds a filter in two steps, shows it as a chip, and removes it with focus handed on", async () => {
    const onFiltersChange = vi.fn();
    const { container } = still(<FilterToolbar label="Ticket filters" fields={FIELDS} quickFilter="status" onFiltersChange={onFiltersChange} resultCount={6} />);
    expect(screen.getByRole("group", { name: "Ticket filters" })).toBeTruthy();
    expect(screen.getByText("6 results").getAttribute("role")).toBe("status");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    });
    const menu = screen.getByRole("dialog", { name: "Add filter" });
    // The quick filter already has its chips, so only Priority is offered.
    expect(within(menu).queryByRole("button", { name: /Status/ })).toBeNull();
    expect(await violations(container.ownerDocument.body)).toEqual([]);

    await act(async () => {
      fireEvent.click(within(menu).getByRole("button", { name: "Priority" }));
    });
    const values = screen.getByRole("dialog", { name: "Priority filter" });
    expect(document.activeElement).toBe(within(values).getByRole("checkbox", { name: /^High/ }));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(within(values).getByRole("checkbox", { name: /^Low/ }));
    fireEvent.click(within(values).getByRole("checkbox", { name: /^High/ }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ priority: ["high"] });
    expect(await violations(container.ownerDocument.body)).toEqual([]);

    await act(async () => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    });
    await flush();
    expect(screen.getByRole("button", { name: "Priority: High" })).toBeTruthy();
    const remove = screen.getByRole("button", { name: "Remove the Priority filter" });
    remove.focus();
    await act(async () => {
      fireEvent.click(remove);
    });
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Filter" }));
    await flush();
  });

  it("toggles quick filter chips and clears everything, controlled", () => {
    const onFiltersChange = vi.fn();
    const onSearchChange = vi.fn();
    still(
      <FilterToolbar
        fields={FIELDS}
        quickFilter="status"
        filters={{ priority: ["high", "low"] }}
        onFiltersChange={onFiltersChange}
        search="refund"
        onSearchChange={onSearchChange}
        resultCount={2}
        totalCount={6}
        itemLabel={{ one: "ticket", other: "tickets" }}
      />,
    );
    expect(screen.getByText("2 of 6 tickets").getAttribute("role")).toBe("status");
    expect(screen.getByRole("button", { name: "Priority: High, Low" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Open/ }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ priority: ["high", "low"], status: ["open"] });
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(onSearchChange).toHaveBeenLastCalledWith("");
  });

  it("switches views with the arrow keys and picks a sort", async () => {
    const onViewChange = vi.fn();
    const onSortChange = vi.fn();
    still(
      <FilterToolbar
        searchable={false}
        views={[
          { value: "list", label: "List", icon: <span /> },
          { value: "board", label: "Board", icon: <span /> },
        ]}
        onViewChange={onViewChange}
        sortOptions={[
          { key: "updated", label: "Last reply" },
          { key: "title", label: "Title" },
        ]}
        onSortChange={onSortChange}
      />,
    );
    const list = screen.getByRole("radio", { name: "List" });
    expect(list.getAttribute("aria-checked")).toBe("true");
    list.focus();
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(onViewChange).toHaveBeenLastCalledWith("board");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Board" }));
    expect(screen.getByRole("radio", { name: "Board" }).getAttribute("aria-checked")).toBe("true");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Sort" }));
    });
    const panel = screen.getByRole("dialog", { name: "Sort" });
    fireEvent.click(within(panel).getByRole("radio", { name: "Title" }));
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "title", direction: "asc" });
    fireEvent.click(within(panel).getByRole("radio", { name: "Descending" }));
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "title", direction: "desc" });
    await flush();
  });
});

/* Records table --------------------------------------------------------------------------------- */

interface Deal {
  id: string;
  name: string;
  stage: "open" | "won";
  value: number;
}
const DEALS: Deal[] = [
  { id: "d1", name: "Renewal", stage: "open", value: 2000 },
  { id: "d2", name: "Upgrade", stage: "won", value: 9000 },
  { id: "d3", name: "Pilot, phase 2", stage: "won", value: 500 },
  { id: "d4", name: "Seats", stage: "open", value: 1200 },
];
const DEAL_COLUMNS: RecordsTableColumn<Deal>[] = [
  { key: "name", header: "Deal", sortable: true },
  {
    key: "stage",
    header: "Stage",
    filter: {
      options: [
        { value: "open", label: "Open" },
        { value: "won", label: "Won" },
      ],
      value: (d) => d.stage,
    },
  },
  { key: "value", header: "Value", numeric: true, sortable: true },
];
const VIEWS: RecordsTableView[] = [
  { id: "all", label: "All" },
  { id: "won", label: "Won", filters: { stage: ["won"] }, sort: { key: "value", direction: "desc" } },
];

describe("Records table", () => {
  it("switches saved views, searches, and exports the matching rows as CSV", async () => {
    const onExport = vi.fn();
    const onViewChange = vi.fn();
    const { container } = still(
      <RecordsTable title="Deals" rows={DEALS} columns={DEAL_COLUMNS} views={VIEWS} onViewChange={onViewChange} onExport={onExport} itemLabel={{ one: "deal", other: "deals" }} />,
    );
    const table = screen.getByRole("table", { name: "Deals" });
    expect(names(table)).toEqual(["Renewal", "Upgrade", "Pilot, phase 2", "Seats"]);
    expect(screen.getByRole("tab", { name: /^Won/ }).textContent).toContain("2");
    expect(await violations(container)).toEqual([]);

    fireEvent.click(screen.getByRole("tab", { name: /^Won/ }));
    expect(onViewChange).toHaveBeenLastCalledWith("won");
    expect(names(table)).toEqual(["Upgrade", "Pilot, phase 2"]);
    expect(screen.getByRole("columnheader", { name: /^Value/ }).getAttribute("aria-sort")).toBe("descending");
    expect(screen.getByRole("button", { name: "Stage: Won" })).toBeTruthy();
    expect(screen.getAllByRole("status").some((s) => s.textContent === "2 of 4 deals")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(onExport).toHaveBeenCalledTimes(1);
    const [csv, rows] = onExport.mock.calls[0]!;
    expect(csv).toBe(["Deal,Stage,Value", "Upgrade,won,9000", '"Pilot, phase 2",won,500'].join("\r\n"));
    expect(rows).toEqual([DEALS[1], DEALS[2]]);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "pilot" } });
    expect(names(table)).toEqual(["Pilot, phase 2"]);
    expect(screen.getAllByRole("status").some((s) => s.textContent === "1 of 4 deals")).toBe(true);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "nothing like this" } });
    expect(screen.getByText("No deals match")).toBeTruthy();
    // Clearing filters keeps the view's sort: value, highest first.
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names(table)).toEqual(["Upgrade", "Renewal", "Seats", "Pilot, phase 2"]);
    expect(await violations(container)).toEqual([]);
    await flush();
  });

  it("shows a bulk action bar for selected rows and hands the action their ids", async () => {
    const onSelect = vi.fn();
    const onExport = vi.fn();
    const { container } = still(
      <RecordsTable title="Deals" rows={DEALS} columns={DEAL_COLUMNS} onExport={onExport} bulkActions={[{ id: "archive", label: "Archive", tone: "critical", onSelect }]} />,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Upgrade" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Seats" }));
    const bar = screen.getByRole("group", { name: "Selected rows" });
    expect(within(bar).getByText("2 selected")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.click(within(bar).getByRole("button", { name: "Export selected" }));
    expect(onExport.mock.calls[0]![1]).toEqual([DEALS[1], DEALS[3]]);
    fireEvent.click(within(bar).getByRole("button", { name: "Archive" }));
    expect(onSelect).toHaveBeenCalledWith(["d2", "d4"]);
    expect((screen.getByRole("checkbox", { name: "Select all rows" }) as HTMLInputElement).checked).toBe(false);
    await flush();
  });
});
