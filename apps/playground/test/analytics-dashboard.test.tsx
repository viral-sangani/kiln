// The Analytics dashboard block: the sidebar folds and opens as a sheet on a phone, the nav tracks the current page,
// the range control re-cuts the chart and its total, and the table filters by status and search, sorts, hides columns
// and selects rows. axe runs on the states the playground demo never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AnalyticsDashboard,
  type AnalyticsDashboardMetric,
  type AnalyticsDashboardNavSection,
  type AnalyticsDashboardPoint,
  type AnalyticsDashboardProps,
  type AnalyticsDashboardRow,
} from "@kiln/ui/porcelain/blocks";
import { AnalyticsDashboard as GlassAnalyticsDashboard } from "@kiln/ui/glass/blocks";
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
      { id: "dashboard", label: "Dashboard" },
      { id: "analytics", label: "Analytics" },
    ],
  },
  { id: "docs", label: "Documents", items: [{ id: "reports", label: "Reports" }] },
];

const METRICS: AnalyticsDashboardMetric[] = [
  { id: "revenue", label: "Total revenue", value: "$48,210", delta: 12.5, trend: "Trending up", detail: "Last 6 months" },
  { id: "churn", label: "Churn", value: "2.1%", delta: 0.4, goodDirection: "down", deltaUnit: " pts" },
];

// 90 days ending 30 June 2026; every day is 10 desktop and 5 mobile, so a range's total is 15 × its days.
const POINTS: AnalyticsDashboardPoint[] = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(2026, 5, 30 - (89 - i)),
  values: [10, 5],
}));

const ROWS: AnalyticsDashboardRow[] = [
  { id: "a", name: "Spring launch", channel: "Email", status: "live", visitors: 300, conversion: 3.4, owner: { name: "Mira Chen" } },
  { id: "b", name: "Pricing refresh", channel: "Search", status: "live", visitors: 1200, conversion: 4.1, owner: { name: "Jonah Reyes" } },
  { id: "c", name: "Partner webinar", channel: "Social", status: "scheduled", visitors: 0, conversion: 0, owner: { name: "Aiko Tanaka" } },
  { id: "d", name: "Winback series", channel: "Email", status: "paused", visitors: 50, conversion: 1.8, owner: { name: "Mira Chen" } },
];

function Dashboard(props: Partial<AnalyticsDashboardProps>) {
  return (
    <AnalyticsDashboard
      brand="Northwind"
      nav={NAV}
      defaultActiveNav="dashboard"
      metrics={METRICS}
      series={["Desktop", "Mobile"]}
      points={POINTS}
      rows={ROWS}
      {...props}
    />
  );
}

const table = () => screen.getByRole("table", { name: "Campaigns" });
const names = () => within(table()).getAllByRole("rowheader").map((cell) => cell.textContent);
/** The table's count line. Data table has a live region of its own, so pick ours by its text. */
const countLine = () => screen.getAllByRole("status").find((s) => / of \d+ /.test(s.textContent ?? ""))?.textContent;
/** The header's trigger; the sidebar's edge rail is a second, pointer-only toggle with the same name. */
const trigger = () => screen.getAllByRole("button", { name: "Toggle sidebar" }).find((b) => b.hasAttribute("aria-expanded"))!;
const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(`^${name}`) });

describe("Analytics dashboard", () => {
  it("accepts alternate content below the same header and metrics", async () => {
    const { container } = mount(
      <AnalyticsDashboard nav={NAV} metrics={METRICS} title="Operations">
        <h3>Service checks</h3>
      </AnalyticsDashboard>,
    );
    expect(screen.getByRole("heading", { name: "Operations" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Key metrics" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Service checks" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Visitors" })).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("renders as the page's main landmark with metrics, chart and table, and passes axe", async () => {
    const { container } = mount(<Dashboard />);
    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Visitors" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Campaigns" })).toBeTruthy();
    const metrics = screen.getByRole("list", { name: "Key metrics" });
    expect(within(metrics).getAllByRole("listitem")).toHaveLength(2);
    expect(within(metrics).getByText("+12.5%")).toBeTruthy();
    // Points carry their unit.
    expect(within(metrics).getByText("+0.4 pts")).toBeTruthy();
    expect(screen.getByRole("img", { name: /^Visitors/ })).toBeTruthy();
    // Sorted by visitors, most first, until someone picks another sort.
    expect(names()).toEqual(["Pricing refresh", "Spring launch", "Winback series", "Partner webinar"]);
    expect(header("Visitors").getAttribute("aria-sort")).toBe("descending");
    expect(await violations(container)).toEqual([]);
  });

  it("is a plain div when embedded, and takes a heading level", () => {
    mount(<Dashboard embedded headingLevel={3} title="Overview" />);
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Overview" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 4, name: "Visitors" })).toBeTruthy();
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
    const dashboard = screen.getByRole("button", { name: "Dashboard" });
    const reports = screen.getByRole("button", { name: "Reports" });
    expect(dashboard.getAttribute("aria-current")).toBe("page");
    await click(reports);
    expect(reports.getAttribute("aria-current")).toBe("page");
    expect(dashboard.getAttribute("aria-current")).toBeNull();
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ id: "reports" }), expect.anything());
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
    await click(within(sheet).getByRole("button", { name: "Analytics" }));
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

  it("re-cuts the chart and its total by range, controlled or not", async () => {
    const onRangeChange = vi.fn();
    const { unmount } = mount(<Dashboard onRangeChange={onRangeChange} />);
    const group = screen.getByRole("radiogroup", { name: "Time range" });
    expect(screen.getByText("Total for the last 3 months")).toBeTruthy();
    expect(screen.getByText((90 * 15).toLocaleString("en-US"))).toBeTruthy();
    await click(within(group).getByRole("radio", { name: "7 days" }));
    expect(onRangeChange).toHaveBeenCalledWith("7d");
    expect(within(group).getByRole("radio", { name: "7 days" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("Total for the last 7 days")).toBeTruthy();
    expect(screen.getByText(String(7 * 15))).toBeTruthy();
    // The chart's hidden table holds only the days in range.
    expect(screen.getAllByRole("rowheader").filter((cell) => !table().contains(cell))).toHaveLength(7);
    unmount();

    mount(<Dashboard range="30d" onRangeChange={onRangeChange} />);
    expect(screen.getByText(String(30 * 15))).toBeTruthy();
    await click(screen.getByRole("radio", { name: "90 days" }));
    expect(onRangeChange).toHaveBeenLastCalledWith("90d");
    expect(screen.getByText(String(30 * 15))).toBeTruthy();
  });

  it("filters by status tab and by search, with counts, and offers a way back from an empty result", async () => {
    const { container } = mount(<Dashboard />);
    const tabs = screen.getByRole("tablist", { name: "Filter campaigns by status" });
    expect(within(tabs).getByRole("tab", { name: /^Live/ }).textContent).toContain("2");
    await click(within(tabs).getByRole("tab", { name: /^Live/ }));
    expect(names()).toEqual(["Pricing refresh", "Spring launch"]);
    expect(countLine()).toBe("2 of 4 campaigns");

    await click(within(tabs).getByRole("tab", { name: /^All/ }));
    const search = screen.getByRole("combobox", { name: "Search campaigns" });
    await act(async () => {
      fireEvent.change(search, { target: { value: "mira" } });
    });
    expect(names()).toEqual(["Spring launch", "Winback series"]);
    expect(within(tabs).getByRole("tab", { name: /^Live/ }).textContent).toContain("1");

    await act(async () => {
      fireEvent.change(search, { target: { value: "nothing like this" } });
    });
    expect(within(table()).queryByRole("rowheader")).toBeNull();
    expect(screen.getByRole("heading", { name: "No campaigns match" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(4);
  });

  it("sorts by a column header", async () => {
    mount(<Dashboard />);
    await click(screen.getByRole("button", { name: /^Name/ }));
    expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    expect(names()).toEqual(["Partner webinar", "Pricing refresh", "Spring launch", "Winback series"]);
    await click(screen.getByRole("button", { name: /^Name/ }));
    expect(names()).toEqual(["Winback series", "Spring launch", "Pricing refresh", "Partner webinar"]);
  });

  it("hides and shows columns from the Columns menu", async () => {
    mount(<Dashboard defaultHiddenColumns={["owner"]} />);
    expect(screen.queryByRole("columnheader", { name: /^Owner/ })).toBeNull();
    await click(screen.getByRole("button", { name: "Columns" }));
    await settle();
    const menu = screen.getByRole("menu");
    expect(await violations(document.body)).toEqual([]);
    const owner = within(menu).getByRole("menuitemcheckbox", { name: "Owner" });
    expect(owner.getAttribute("aria-checked")).toBe("false");
    await click(owner);
    expect(screen.getByRole("columnheader", { name: /^Owner/ })).toBeTruthy();
    await click(within(screen.getByRole("menu")).getByRole("menuitemcheckbox", { name: "Channel" }));
    expect(screen.queryByRole("columnheader", { name: /^Channel/ })).toBeNull();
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
    expect(countLine()).toBe("4 of 4 campaigns");

    await click(within(table()).getByRole("button", { name: "Spring launch" }));
    expect(onRowOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }));
  });

  it("is the same block under Liquid Glass's import path", () => {
    expect(GlassAnalyticsDashboard).toBe(AnalyticsDashboard);
  });
});
