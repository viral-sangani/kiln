// The Analytics dashboard block: the sidebar folds and opens as a sheet on a phone, the nav tracks the current page,
// the metrics are worked out from the daily values for the chosen range and pick what the chart draws, and the table
// filters, searches, sorts, hides columns and selects rows. Loading and error states, labels and refs. axe runs on the
// states the playground demo never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import type { DataTableColumn } from "@kilnui/react/porcelain";
import {
  AnalyticsDashboard,
  analyticsDashboardFigures,
  type AnalyticsDashboardFilter,
  type AnalyticsDashboardMetric,
  type AnalyticsDashboardNavSection,
  type AnalyticsDashboardProps,
} from "@kilnui/react/porcelain/blocks";
import { AnalyticsDashboard as GlassAnalyticsDashboard } from "@kilnui/react/glass/blocks";
import { violations } from "./axe";

function mount(ui: ReactNode) {
  return render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
}

/** Lets promises, effects, animation frames and reduced-motion exits settle. */
const settle = (ms = 40) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

async function click(element: Element) {
  await act(async () => {
    fireEvent.click(element);
  });
}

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

/** Pretends the viewport is `width` px wide: max-width queries are measured against it. */
function viewportOf(width: number) {
  const original = window.matchMedia;
  window.matchMedia = (query: string) => {
    const max = /max-width:\s*([\d.]+)px/.exec(query);
    return {
      matches: max ? width <= Number(max[1]) : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList;
  };
  return () => {
    window.matchMedia = original;
  };
}

/** Gives every element a layout box `width` px wide, as a narrow column or a phone-width preview frame would. */
function boxesOf(width: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ x: 0, y: 0, top: 0, left: 0, right: width, bottom: 600, width, height: 600, toJSON: () => ({}) });
}

let restoreViewport: (() => void) | undefined;
afterEach(() => {
  restoreViewport?.();
  restoreViewport = undefined;
  vi.restoreAllMocks();
});

const NAV: AnalyticsDashboardNavSection[] = [
  {
    id: "main",
    items: [
      { id: "overview", label: "Overview" },
      { id: "issues", label: "Issues" },
    ],
  },
  { id: "pub", label: "Publication", items: [{ id: "website", label: "Website" }] },
];

// 56 days ending 30 November 2026. Sign-ups are 10 a day for the first 28 days and 12 a day after, so 4 weeks reads
// 336, up 20% on the 280 before; unsubscribes are 3 a day throughout, so their change is flat.
const DATES = Array.from({ length: 56 }, (_, i) => new Date(2026, 10, 30 - (55 - i)));
const METRICS: AnalyticsDashboardMetric[] = [
  { id: "signups", label: "New subscribers", values: DATES.map((_, i) => (i < 28 ? 10 : 12)) },
  { id: "unsubs", label: "Unsubscribes", values: DATES.map(() => 3), goodDirection: "down" },
  { id: "opens", label: "Open rate", values: DATES.map((_, i) => (i < 28 ? 50 : 52.5)), aggregate: "mean", change: "points", format: (v) => `${v}%` },
];

interface Issue {
  id: string;
  title: string;
  status: "sent" | "draft";
  opened: number;
  editor: string;
}
const ROWS: Issue[] = [
  { id: "a", title: "Night trains are back", status: "sent", opened: 54, editor: "Ines Duarte" },
  { id: "b", title: "The slow way to Lisbon", status: "sent", opened: 61, editor: "Tomasz Wrona" },
  { id: "c", title: "Seat reservations, answered", status: "draft", opened: 0, editor: "Ama Owusu" },
  { id: "d", title: "Booking windows", status: "sent", opened: 48, editor: "Ines Duarte" },
];
const COLUMNS: DataTableColumn<Issue>[] = [
  { key: "title", header: "Issue", sortable: true },
  { key: "status", header: "Status" },
  { key: "opened", header: "Opened", numeric: true, sortable: true },
  { key: "editor", header: "Editor" },
];
const FILTERS: AnalyticsDashboardFilter<Issue>[] = [
  { value: "sent", label: "Sent", match: (r) => r.status === "sent" },
  { value: "draft", label: "Drafts", match: (r) => r.status === "draft" },
];

function Dashboard(props: Partial<AnalyticsDashboardProps<Issue>>) {
  return (
    <AnalyticsDashboard<Issue>
      brand="Northbound"
      nav={NAV}
      defaultActiveNav="overview"
      dates={DATES}
      metrics={METRICS}
      rows={ROWS}
      columns={COLUMNS}
      tableTitle="Issues"
      filters={FILTERS}
      defaultSort={{ key: "opened", direction: "desc" }}
      {...props}
    />
  );
}

const table = () => screen.getByRole("table", { name: "Issues" });
const names = () => within(table()).getAllByRole("rowheader").map((cell) => cell.textContent);
/** The table's count line. Data table has a live region of its own, so pick ours by its text. */
const countLine = () => screen.getAllByRole("status").find((s) => / of \d+ /.test(s.textContent ?? ""))?.textContent;
/** The header's trigger; the sidebar's edge rail is a second, pointer-only toggle with the same name. */
const trigger = () => screen.getAllByRole("button", { name: "Toggle sidebar" }).find((b) => b.hasAttribute("aria-expanded"))!;
const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(`^${name}`) });
const tile = (name: string) => within(screen.getByRole("list", { name: "Key metrics" })).getByRole("button", { name: new RegExp(`^${name}`) });

describe("Analytics dashboard", () => {
  it("works out each figure and its change from the values, for the range and the one before", () => {
    expect(analyticsDashboardFigures(METRICS[0], 28)).toEqual({ current: 336, before: 280, delta: 20 });
    expect(analyticsDashboardFigures(METRICS[2], 28)).toEqual({ current: 52.5, before: 50, delta: 2.5 });
    expect(analyticsDashboardFigures({ id: "x", label: "Total", values: [5, 7, 9, 12], aggregate: "last" }, 2)).toEqual({ current: 12, before: 7, delta: (5 / 7) * 100 });
    // Without a whole range before it there is nothing to compare with.
    expect(analyticsDashboardFigures(METRICS[0], 40).delta).toBeUndefined();
  });

  it("accepts alternate content below the same header and metrics", async () => {
    const { container } = mount(
      <AnalyticsDashboard nav={NAV} metrics={[{ id: "mrr", label: "Monthly revenue", value: "$18,420", delta: 4.2 }]} title="Operations">
        <h3>Service checks</h3>
      </AnalyticsDashboard>,
    );
    expect(screen.getByRole("heading", { name: "Operations" })).toBeTruthy();
    const metrics = screen.getByRole("list", { name: "Key metrics" });
    expect(within(metrics).getByText("$18,420")).toBeTruthy();
    expect(within(metrics).getByText("+4.2%")).toBeTruthy();
    expect(within(metrics).queryByRole("button")).toBeNull();
    expect(screen.getByRole("heading", { name: "Service checks" })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("renders as the page's main landmark with metrics, chart and table, and passes axe", async () => {
    const { container } = mount(<Dashboard />);
    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Overview" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "New subscribers" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Issues" })).toBeTruthy();
    const metrics = screen.getByRole("list", { name: "Key metrics" });
    expect(within(metrics).getAllByRole("listitem")).toHaveLength(3);
    // The middle range (4 weeks) shows first.
    expect(within(tile("New subscribers")).getByText("336")).toBeTruthy();
    expect(within(tile("New subscribers")).getByText("+20%")).toBeTruthy();
    expect(within(tile("New subscribers")).getByText("vs 280 before")).toBeTruthy();
    // A flat change is neutral, and points carry their unit.
    expect(within(tile("Unsubscribes")).getByText("0%")).toBeTruthy();
    expect(within(tile("Open rate")).getByText("+2.5 pts")).toBeTruthy();
    expect(screen.getByText("Nov 3 – Nov 30, 2026")).toBeTruthy();
    expect(screen.getByRole("img", { name: /^New subscribers, Nov 3/ })).toBeTruthy();
    expect(names()).toEqual(["The slow way to Lisbon", "Night trains are back", "Booking windows", "Seat reservations, answered"]);
    expect(header("Opened").getAttribute("aria-sort")).toBe("descending");
    expect(await violations(container)).toEqual([]);
  });

  it("draws the metric someone picks, against the period before, controlled or not", async () => {
    const onMetricChange = vi.fn();
    const { unmount } = mount(<Dashboard onMetricChange={onMetricChange} />);
    expect(tile("New subscribers").getAttribute("aria-pressed")).toBe("true");
    await click(tile("Open rate"));
    expect(onMetricChange).toHaveBeenCalledWith("opens");
    expect(tile("Open rate").getAttribute("aria-pressed")).toBe("true");
    expect(tile("New subscribers").getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("heading", { level: 3, name: "Open rate" })).toBeTruthy();
    expect(screen.getByRole("img", { name: /^Open rate/ })).toBeTruthy();
    // The chart's hidden table has the period before as a second series.
    expect(screen.getAllByRole("columnheader", { name: "Previous period" }).length).toBeGreaterThan(0);
    unmount();

    mount(<Dashboard metric="unsubs" onMetricChange={onMetricChange} />);
    await click(tile("Open rate"));
    expect(onMetricChange).toHaveBeenLastCalledWith("opens");
    expect(tile("Unsubscribes").getAttribute("aria-pressed")).toBe("true");
  });

  it("re-cuts the figures and the chart by range, controlled or not", async () => {
    const onRangeChange = vi.fn();
    const { unmount } = mount(<Dashboard onRangeChange={onRangeChange} />);
    const group = screen.getByRole("radiogroup", { name: "Time range" });
    await click(within(group).getByRole("radio", { name: "7 days" }));
    expect(onRangeChange).toHaveBeenCalledWith("7d");
    expect(within(tile("New subscribers")).getByText("84")).toBeTruthy();
    // The 7 days before are also at 12 a day.
    expect(within(tile("New subscribers")).getByText("0%")).toBeTruthy();
    expect(screen.getByText("Nov 24 – Nov 30, 2026")).toBeTruthy();
    // The chart's hidden table holds only the days in range.
    expect(screen.getAllByRole("rowheader").filter((cell) => !table().contains(cell))).toHaveLength(7);
    // 12 weeks reaches past the data: the whole 56 days show, with nothing before them to compare.
    await click(within(group).getByRole("radio", { name: "12 weeks" }));
    expect(within(tile("New subscribers")).getByText("616")).toBeTruthy();
    expect(within(tile("New subscribers")).queryByText(/%$/)).toBeNull();
    unmount();

    mount(<Dashboard range="7d" onRangeChange={onRangeChange} />);
    await click(screen.getByRole("radio", { name: "4 weeks" }));
    expect(onRangeChange).toHaveBeenLastCalledWith("28d");
    expect(within(tile("New subscribers")).getByText("84")).toBeTruthy();
  });

  it("shows placeholders while loading, and an error with a retry", async () => {
    const onRetry = vi.fn();
    const { container, rerender } = mount(<Dashboard loading />);
    expect(screen.getAllByRole("status").some((s) => s.textContent === "Loading the dashboard")).toBe(true);
    expect(screen.queryByRole("table")).toBeNull();
    expect(await violations(container)).toEqual([]);
    rerender(
      <MotionConfig reducedMotion="always">
        <Dashboard error="We couldn't load the last 4 weeks" onRetry={onRetry} />
      </MotionConfig>,
    );
    expect(screen.getByRole("heading", { name: "We couldn't load the last 4 weeks" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Key metrics" })).toBeNull();
    await click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
  });

  it("says so when there are no rows yet, and takes its words from labels", () => {
    mount(<Dashboard rows={[]} labels={{ sidebar: "Hauptmenü", metrics: "Kennzahlen", noRows: () => "Noch keine Ausgaben", all: "Alle" }} />);
    expect(screen.getByRole("complementary", { name: "Hauptmenü" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Kennzahlen" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Noch keine Ausgaben" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /^Alle/ })).toBeTruthy();
  });

  it("formats numbers and dates in its locale, and hands its root to a ref", () => {
    const ref = createRef<HTMLDivElement>();
    mount(<Dashboard locale="de-DE" ref={ref} data-testid="dash" />);
    expect(screen.getByText("3. Nov. – 30. Nov. 2026")).toBeTruthy();
    expect(within(tile("Open rate")).getByText("+2,5 pts")).toBeTruthy();
    expect(ref.current).toBe(screen.getByTestId("dash"));
  });

  it("is a plain div when embedded, and takes a heading level", () => {
    mount(<Dashboard embedded headingLevel={3} title="Overview" />);
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Overview" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 4, name: "New subscribers" })).toBeTruthy();
  });

  it("folds the sidebar to a rail from its trigger, and asks the owner when controlled", async () => {
    const onSidebarOpenChange = vi.fn();
    const { container, unmount } = mount(<Dashboard onSidebarOpenChange={onSidebarOpenChange} />);
    const panel = screen.getByRole("complementary", { name: "Main" });
    const toggle = trigger();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await click(toggle);
    expect(panel.getAttribute("data-state")).toBe("collapsed");
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(false);
    expect(await violations(container)).toEqual([]);
    // The shortcut is off by default, so the block leaves Ctrl+B to the app.
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(panel.getAttribute("data-state")).toBe("collapsed");
    unmount();

    const onChange = vi.fn();
    mount(<Dashboard sidebarOpen={false} onSidebarOpenChange={onChange} sidebarShortcut="b" />);
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("complementary", { name: "Main" }).getAttribute("data-state")).toBe("collapsed");
  });

  it("moves the current page with a click, uncontrolled, and reports it", async () => {
    const onNavigate = vi.fn();
    mount(<Dashboard onNavigate={onNavigate} />);
    const dashboard = screen.getByRole("button", { name: "Overview" });
    const reports = screen.getByRole("button", { name: "Website" });
    expect(dashboard.getAttribute("aria-current")).toBe("page");
    await click(reports);
    expect(reports.getAttribute("aria-current")).toBe("page");
    expect(dashboard.getAttribute("aria-current")).toBeNull();
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ id: "website" }), expect.anything());
  });

  it("opens the sidebar as a modal sheet on a phone, and a choice closes it", async () => {
    restoreViewport = phoneViewport();
    mount(<Dashboard />);
    expect(screen.queryByRole("complementary", { name: "Main" })).toBeNull();
    await click(trigger());
    await settle();
    const sheet = screen.getByRole("dialog", { name: "Main" });
    expect(sheet.getAttribute("aria-modal")).toBe("true");
    expect(await violations(document.body)).toEqual([]);
    await click(within(sheet).getByRole("button", { name: "Issues" }));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes the sheet when the dashboard itself is phone-narrow in a wide window, and docks it when it is wide", async () => {
    restoreViewport = viewportOf(1280);
    boxesOf(390);
    const { unmount } = mount(<Dashboard embedded />);
    await settle();
    expect(screen.queryByRole("complementary", { name: "Main" })).toBeNull();
    await click(trigger());
    await settle();
    expect(screen.getByRole("dialog", { name: "Main" }).getAttribute("aria-modal")).toBe("true");
    unmount();

    vi.restoreAllMocks();
    boxesOf(1100);
    mount(<Dashboard embedded />);
    await settle();
    expect(screen.getByRole("complementary", { name: "Main" })).toBeTruthy();
  });

  it("filters by tab and by search, with counts, and offers a way back from an empty result", async () => {
    const { container } = mount(<Dashboard />);
    const tabs = screen.getByRole("tablist", { name: "Filter issues" });
    expect(within(tabs).getByRole("tab", { name: /^Sent/ }).textContent).toContain("3");
    await click(within(tabs).getByRole("tab", { name: /^Sent/ }));
    expect(names()).toEqual(["The slow way to Lisbon", "Night trains are back", "Booking windows"]);
    expect(countLine()).toBe("3 of 4 issues");

    await click(within(tabs).getByRole("tab", { name: /^All/ }));
    const search = screen.getByRole("combobox", { name: "Search issues" });
    // Search reads every column's text by default, so an editor's name finds their issues.
    await act(async () => {
      fireEvent.change(search, { target: { value: "ines" } });
    });
    expect(names()).toEqual(["Night trains are back", "Booking windows"]);
    expect(within(tabs).getByRole("tab", { name: /^Drafts/ }).textContent).toContain("0");

    await act(async () => {
      fireEvent.change(search, { target: { value: "nothing like this" } });
    });
    expect(within(table()).queryByRole("rowheader")).toBeNull();
    expect(screen.getByRole("heading", { name: "No issues match" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(4);
  });

  it("searches what searchText returns, or leaves search out", async () => {
    const { unmount } = mount(<Dashboard searchText={(r) => r.title} />);
    await act(async () => {
      fireEvent.change(screen.getByRole("combobox", { name: "Search issues" }), { target: { value: "ines" } });
    });
    expect(within(table()).queryByRole("rowheader")).toBeNull();
    unmount();
    mount(<Dashboard searchText={false} />);
    expect(screen.queryByRole("combobox", { name: "Search issues" })).toBeNull();
  });

  it("sorts by a column header", async () => {
    mount(<Dashboard />);
    await click(within(header("Issue")).getByRole("button"));
    expect(header("Issue").getAttribute("aria-sort")).toBe("ascending");
    expect(names()).toEqual(["Booking windows", "Night trains are back", "Seat reservations, answered", "The slow way to Lisbon"]);
  });

  it("hides and shows columns from the Columns menu, but never the first", async () => {
    mount(<Dashboard defaultHiddenColumns={["editor"]} />);
    expect(screen.queryByRole("columnheader", { name: /^Editor/ })).toBeNull();
    await click(screen.getByRole("button", { name: "Columns" }));
    await settle();
    const menu = screen.getByRole("menu");
    expect(await violations(document.body)).toEqual([]);
    expect(within(menu).queryByRole("menuitemcheckbox", { name: "Issue" })).toBeNull();
    const editor = within(menu).getByRole("menuitemcheckbox", { name: "Editor" });
    expect(editor.getAttribute("aria-checked")).toBe("false");
    await click(editor);
    expect(screen.getByRole("columnheader", { name: /^Editor/ })).toBeTruthy();
    await click(within(screen.getByRole("menu")).getByRole("menuitemcheckbox", { name: "Status" }));
    expect(screen.queryByRole("columnheader", { name: /^Status/ })).toBeNull();
  });

  it("selects rows, announces the count, clears the selection, and opens a row", async () => {
    const onSelectedChange = vi.fn();
    const onRowOpen = vi.fn();
    mount(<Dashboard onSelectedChange={onSelectedChange} onRowOpen={onRowOpen} />);
    const boxes = within(table()).getAllByRole("checkbox");
    await click(boxes[1]);
    expect(onSelectedChange).toHaveBeenLastCalledWith(["b"]);
    expect(countLine()).toBe("1 of 4 selected");
    await click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
    expect(countLine()).toBe("4 of 4 issues");

    await click(within(table()).getByRole("button", { name: "Night trains are back" }));
    expect(onRowOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }));
  });

  it("is the same block under Liquid Glass's import path", () => {
    expect(GlassAnalyticsDashboard).toBe(AnalyticsDashboard);
  });
});
