// Interaction and opened-state tests for the charts-cards track: Pixel chart, Contribution chart, Link graph, Pie chart,
// Hour heatmap, Compare bars, and the Revenue, Trends and Balance cards. Each one is driven by keyboard, checked for names and state,
// controlled and uncontrolled, and run through axe.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CompareBars, ContributionChart, HourHeatmap, LinkGraph, PieChart, PixelChart, type HourHeatmapPoint } from "@kilnui/react/porcelain";
import { BalanceCard, RevenueCard, TrendsCard } from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const again = (rerender: (ui: ReactNode) => void, ui: ReactNode) => rerender(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const press = async (key: string, el: Element = document.activeElement!, init: Record<string, unknown> = {}) => {
  await act(async () => {
    fireEvent.keyDown(el, { key, ...init });
  });
};
const focus = async (el: HTMLElement) => {
  await act(async () => {
    el.focus();
  });
};
const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
};
const live = (root: Element) => [...root.querySelectorAll("[aria-live]")].map((el) => el.textContent).join(" ");

describe("Pixel chart", () => {
  const categories = ["Mon", "Tue", "Wed"];
  const series = [
    { name: "Online", values: [10, 20, 30] },
    { name: "Store", values: [5, null, 15] },
  ];

  it("summarises the stacks and lists every group in a hidden table", () => {
    const { container } = still(<PixelChart label="Orders" categories={categories} series={series} labels={{ category: "Day" }} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Orders, Mon to Wed. Online and Store stacked. Highest total Wed, 45. Lowest total Mon, 15.");
    expect(within(container.querySelector("table")!).getAllByRole("row")).toHaveLength(categories.length + 1);
  });

  it("reads each group from a slider, by keyboard", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<PixelChart label="Orders" categories={categories} series={series} labels={{ category: "Day" }} onActiveChange={onActiveChange} />);
    const slider = screen.getByRole("slider", { name: "Orders, column by column" });
    expect(slider.getAttribute("aria-valuetext")).toBe("Wed: Online 30, Store 15, Total 45");
    await focus(slider);
    await press("ArrowLeft");
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    expect(slider.getAttribute("aria-valuetext")).toBe("Tue: Online 20, Store No data, Total 20");
    await press("Home");
    expect(slider.getAttribute("aria-valuetext")).toBe("Mon: Online 10, Store 5, Total 15");
    await press("End");
    expect(onActiveChange).toHaveBeenLastCalledWith(2);
    await press("Escape");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled group and says when there is nothing to draw", () => {
    const { rerender } = still(<PixelChart label="Orders" categories={categories} series={series} labels={{ category: "Day" }} active={0} />);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toMatch(/^Mon:/);
    again(rerender, <PixelChart label="Orders" categories={categories} series={[{ name: "Online", values: [null, null, null] }]} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Orders: No data yet.");
  });
});

describe("Contribution chart", () => {
  const days = [
    { date: "2026-12-01", count: 0 },
    { date: "2026-12-05", count: 3 },
    { date: "2026-12-10", count: 2 },
    { date: "2026-12-11", count: 5 },
    { date: "2026-12-12", count: 1 },
  ];
  const unit = { one: "commit", other: "commits" };

  it("titles itself from the total and states the busiest day and streaks", () => {
    still(<ContributionChart days={days} unit={unit} />);
    expect(screen.getByText("11 commits in the last year")).toBeTruthy();
    const stats = screen.getByText("Busiest day").closest("div")!;
    expect(stats.textContent).toContain("5");
    expect(stats.textContent).toContain("Dec 11");
    expect(screen.getByText("Longest streak").closest("div")!.textContent).toContain("3days");
    expect(screen.getByText("Current streak").closest("div")!.textContent).toContain("3days");
  });

  it("walks the days by keyboard: up and down a day, left and right a week", async () => {
    const { container } = still(<ContributionChart days={days} unit={unit} />);
    const board = screen.getByRole("group", { name: "11 commits in the last year, calendar view" });
    await focus(board);
    await press("End");
    expect(live(container)).toContain("1 commit on Sat, Dec 12, 2026");
    await press("ArrowLeft");
    expect(live(container)).toContain("3 commits on Sat, Dec 5, 2026");
    await press("ArrowDown");
    expect(live(container)).toContain("No commits on Sun, Dec 6, 2026");
    await press("Home");
    expect(live(container)).toContain("No commits on Tue, Dec 1, 2026");
    await press("Escape");
    expect(live(container).trim()).toBe("");
    expect(await violations(container)).toEqual([]);
  });

  it("switches to the 3D view, uncontrolled and controlled", async () => {
    const onViewChange = vi.fn();
    const { container, rerender } = still(<ContributionChart days={days} unit={unit} onViewChange={onViewChange} />);
    await click(screen.getByRole("radio", { name: "3D" }));
    expect(onViewChange).toHaveBeenLastCalledWith("3d");
    expect(screen.getByRole("group", { name: /3D view$/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    again(rerender, <ContributionChart days={days} unit={unit} view="calendar" />);
    expect(screen.getByRole("radio", { name: "Calendar" }).getAttribute("aria-checked")).toBe("true");
  });

  it("counts active days, and summarises the period for screen readers", () => {
    still(<ContributionChart days={days} unit={unit} />);
    expect(screen.getByText("Active days").closest("div")!.textContent).toContain("4days");
    const board = screen.getByRole("group", { name: /calendar view$/ });
    const summary = document.getElementById((board.getAttribute("aria-describedby") ?? "").split(" ")[0])?.textContent ?? "";
    expect(summary).toContain("11 commits in the last year, on 4 of 12 days");
    expect(summary).toContain("Fri, Dec 11, 2026");
  });

  it("can be a calendar on its own, with a description and no switch or stats", async () => {
    const { container } = still(<ContributionChart days={days} unit={unit} views={["calendar"]} defaultView="3d" stats={false} title="Train delays" description="Severn Tunnel, minutes per day" />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByText("Busiest day")).toBeNull();
    expect(screen.getByText("Severn Tunnel, minutes per day")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Train delays, calendar view" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("says when there are no days", () => {
    still(<ContributionChart days={[]} labels={{ empty: "No commits yet" }} />);
    expect(screen.getByRole("status").textContent).toBe("No commits yet");
  });
});

describe("Link graph", () => {
  const nodes = [
    { id: "docs", label: "Docs", hub: true, group: "Hub" },
    { id: "api", label: "API", hub: true, group: "Hub" },
    { id: "webhooks", label: "Webhooks", group: "Reference" },
    { id: "install", label: "Install", group: "Tutorial" },
    { id: "glossary", label: "Glossary", group: "Reference" },
  ];
  const links = [
    { source: "docs", target: "api" },
    { source: "docs", target: "webhooks" },
    { source: "api", target: "webhooks" },
    { source: "docs", target: "install" },
  ];
  const noun = { one: "page", other: "pages" };

  it("summarises the hubs and selects a page from search", async () => {
    const onSelectedChange = vi.fn();
    const { container } = still(<LinkGraph label="Help links" nodes={nodes} links={links} unit={noun} onSelectedChange={onSelectedChange} />);
    expect(container.textContent).toContain("5 pages and 4 links around Docs. Hubs: Docs (3 links), API (2 links).");
    const search = screen.getByRole("searchbox", { name: "Search pages" });
    await act(async () => {
      fireEvent.change(search, { target: { value: "web" } });
    });
    expect(container.textContent).toContain("1 match · Enter selects Webhooks");
    await press("Enter", search);
    expect(onSelectedChange).toHaveBeenLastCalledWith("webhooks");
    expect(live(container)).toContain("Webhooks selected, 2 connections");
    const hubs = screen.getByRole("list", { name: "Connected hubs" });
    expect(within(hubs).getAllByRole("button").map((b) => b.textContent)).toEqual(["Docs", "API"]);
    expect(await violations(container)).toEqual([]);
    await click(within(hubs).getByRole("button", { name: "API" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith("api");
    await click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(null);
  });

  it("clears with Escape on the map and filters by type", async () => {
    const onSelectedChange = vi.fn();
    still(<LinkGraph label="Help links" nodes={nodes} links={links} unit={noun} defaultSelected="install" onSelectedChange={onSelectedChange} />);
    expect(live(document.body)).toContain("Install selected, 1 connection");
    const map = screen.getByRole("group", { name: "Help links, map view" });
    await focus(map);
    await press("+");
    await press("0");
    await press("Escape");
    expect(onSelectedChange).toHaveBeenLastCalledWith(null);
    const tutorial = screen.getByRole("checkbox", { name: /Tutorial/ });
    await click(tutorial);
    expect((tutorial as HTMLInputElement).checked).toBe(false);
    await click(screen.getByRole("button", { name: "Show all" }));
    expect((screen.getByRole("checkbox", { name: /Tutorial/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole("button", { name: "Show all" })).toBeNull();
  });

  it("follows a controlled selection and view", async () => {
    const onViewChange = vi.fn();
    const { container, rerender } = still(<LinkGraph label="Help links" nodes={nodes} links={links} unit={noun} selected="glossary" view="map" onViewChange={onViewChange} />);
    expect(live(container)).toContain("Glossary selected, No connections");
    await click(screen.getByRole("radio", { name: "3D" }));
    expect(onViewChange).toHaveBeenLastCalledWith("3d");
    again(rerender, <LinkGraph label="Help links" nodes={nodes} links={links} unit={noun} selected={null} view="3d" />);
    expect(screen.getByRole("group", { name: "Help links, 3D view" })).toBeTruthy();
    expect(live(container).trim()).toBe("");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Pie chart", () => {
  const slices = [
    { label: "Email", value: 20 },
    { label: "Search", value: 50 },
    { label: "Direct", value: 30 },
  ];

  it("summarises the slices, largest first, and lists them as buttons", () => {
    still(<PieChart label="Traffic" slices={slices} />);
    expect(screen.getAllByRole("img")[0].getAttribute("aria-label")).toBe("Traffic: Search 50, 50%; Direct 30, 30%; Email 20, 20%.");
    const list = screen.getByRole("list", { name: "Traffic: slices" });
    expect(within(list).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Search: 50, 50%", "Direct: 30, 30%", "Email: 20, 20%"]);
  });

  it("as a donut, shows the total in the middle, or the slice in focus", async () => {
    const { container } = still(<PieChart variant="donut" label="Rain" slices={slices} format={(v) => `${v} mm`} labels={{ total: "All rain" }} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Rain: all rain 100 mm. Search 50 mm, 50%; Direct 30 mm, 30%; Email 20 mm, 20%.");
    expect(screen.getByText("All rain")).toBeTruthy();
    expect(screen.getByText("100 mm")).toBeTruthy();
    const buttons = within(screen.getByRole("list", { name: "Rain: slices" })).getAllByRole("button");
    await focus(buttons[2]);
    expect(screen.getAllByText("Email").length).toBe(2); // the legend row and the middle
    await waitFor(() => expect(screen.getAllByText("20 mm").length).toBe(2)); // the number counts to the slice
    expect(await violations(container)).toEqual([]);
  });

  it("moves through the legend by keyboard, pins with a click and clears with Escape", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<PieChart label="Traffic" slices={slices} onActiveChange={onActiveChange} />);
    const buttons = within(screen.getByRole("list", { name: "Traffic: slices" })).getAllByRole("button");
    await focus(buttons[0]);
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    await press("ArrowDown");
    expect(document.activeElement).toBe(buttons[1]);
    expect(onActiveChange).toHaveBeenLastCalledWith(2);
    await press("End");
    expect(document.activeElement).toBe(buttons[2]);
    await press("Home");
    expect(document.activeElement).toBe(buttons[0]);
    await press("ArrowUp");
    expect(document.activeElement).toBe(buttons[2]);
    await click(buttons[2]);
    expect(buttons[2].getAttribute("aria-pressed")).toBe("true");
    expect(await violations(container)).toEqual([]);
    await press("Escape", buttons[2]);
    expect(buttons[2].getAttribute("aria-pressed")).toBe("false");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it("follows a controlled slice and says when there is nothing to draw", () => {
    const { container, rerender } = still(<PieChart label="Traffic" slices={slices} active={2} />);
    expect(container.querySelectorAll(".bg-tint")).toHaveLength(1);
    again(rerender, <PieChart label="Traffic" slices={[{ label: "Email", value: 0 }]} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Traffic: No data yet.");
  });
});

describe("Hour heatmap", () => {
  // Hourly visits from Monday, December 7 to Saturday, December 12, 2026; the hours after 3:40 pm on the 12th are forecast.
  const points: HourHeatmapPoint[] = Array.from({ length: 6 * 24 }, (_, i) => ({ time: new Date(Date.UTC(2026, 11, 7) + i * 3_600_000).toISOString().slice(0, 16), value: i % 24 }));
  const now = "2026-12-12T15:40";

  it("is a grid of hours by day with one tab stop, walked with the arrow keys", async () => {
    const { container } = still(<HourHeatmap label="Visits" points={points} now={now} hours={[8, 18]} weekDays={7} />);
    const grid = screen.getByRole("grid", { name: /^Visits, Dec 7\s–\s13, 2026$/ });
    const cells = within(grid).getAllByRole("gridcell");
    expect(cells).toHaveLength(11 * 7);
    expect(cells.filter((c) => c.tabIndex === 0)).toHaveLength(1);
    expect(cells[0].getAttribute("aria-label")).toBe("Mon, Dec 7, 8 AM: 8 visits");
    expect(cells.some((c) => c.getAttribute("aria-label") === "Sat, Dec 12, 4 PM: 16 visits, forecast")).toBe(true);
    expect(cells.some((c) => c.getAttribute("aria-label") === "Sat, Dec 12, 3 PM: 15 visits")).toBe(true);
    await focus(cells[0]);
    await press("ArrowRight");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Tue, Dec 8, 8 AM: 8 visits");
    await press("ArrowDown");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Tue, Dec 8, 9 AM: 9 visits");
    expect((document.activeElement as HTMLElement).tabIndex).toBe(0);
    await press("End");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Sun, Dec 13, 9 AM: No data, forecast");
    await press("Home", document.activeElement!, { ctrlKey: true });
    expect(document.activeElement).toBe(cells[0]);
    await press("End", document.activeElement!, { ctrlKey: true });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Sun, Dec 13, 6 PM: No data, forecast");
    expect(await violations(container)).toEqual([]);
  });

  it("switches period and shows a table, uncontrolled", async () => {
    const onPeriodChange = vi.fn();
    const onTableChange = vi.fn();
    const { container } = still(<HourHeatmap label="Visits" points={points} now={now} onPeriodChange={onPeriodChange} onTableChange={onTableChange} />);
    expect(screen.getAllByRole("radio").map((r) => r.textContent)).toEqual(["2 weeks", "Month", "Year"]);
    await click(screen.getByRole("radio", { name: "Month" }));
    expect(onPeriodChange).toHaveBeenLastCalledWith("month");
    const grid = screen.getByRole("grid", { name: "Visits, December 2026" });
    expect(within(grid).getAllByRole("gridcell")).toHaveLength(31);
    const table = screen.getByRole("button", { name: "Table" });
    expect(table.getAttribute("aria-pressed")).toBe("false");
    await click(table);
    expect(onTableChange).toHaveBeenLastCalledWith(true);
    expect(table.getAttribute("aria-pressed")).toBe("true");
    const region = screen.getByRole("region", { name: "Visits, December 2026, table" });
    expect(within(region).getByRole("table").querySelector("caption")?.textContent).toBe("Visits, December 2026. Values in italics are forecast.");
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled period and table, and only offers the day view for data inside an hour", () => {
    const { rerender } = still(<HourHeatmap label="Visits" points={points} now={now} period="year" table={false} />);
    expect(screen.getByRole("grid", { name: "Visits, 2026" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Day" })).toBeNull();
    const fine = [...points, { time: "2026-12-12T10:20", value: 4 }];
    again(rerender, <HourHeatmap label="Visits" points={fine} now={now} period="day" table />);
    expect(screen.getByRole("radio", { name: "Day" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("region", { name: "Visits, Sat, Dec 12, 2026, table" })).toBeTruthy();
  });

  it("says when there are no points", () => {
    still(<HourHeatmap points={[]} labels={{ empty: "No visits yet" }} />);
    expect(screen.getByRole("status").textContent).toBe("No visits yet");
  });
});

describe("Revenue card", () => {
  const categories = ["Dec 9", "Dec 10", "Dec 11", "Dec 12"];
  const current = [100, 200, 300, 400];
  const previous = [100, 100, 100, 100];

  it("heads with the period's total and its change, and switches length", async () => {
    const onRangeChange = vi.fn();
    const { container } = still(<RevenueCard categories={categories} current={current} previous={previous} ranges={[2, 4]} onRangeChange={onRangeChange} />);
    expect(screen.getByRole("heading", { name: "Revenue" })).toBeTruthy();
    expect(container.textContent).toContain("$1,000");
    expect(container.textContent).toContain("+150%vs last period");
    expect(screen.getByRole("radio", { name: "4D" }).getAttribute("aria-checked")).toBe("true");
    await click(screen.getByRole("radio", { name: "2D" }));
    expect(onRangeChange).toHaveBeenLastCalledWith(2);
    expect(container.textContent).toContain("$700");
    expect(container.textContent).toContain("+250%");
    expect(screen.getByRole("slider", { name: "Revenue per day, Dec 11 to Dec 12, point by point" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("reads the day under the crosshair and follows a controlled length", async () => {
    const { container, rerender } = still(<RevenueCard categories={categories} current={current} previous={previous} dayLabel={(d) => `Day ${d}`} />);
    expect(container.textContent).toContain("Day Dec 12 (latest) · $400");
    const slider = screen.getByRole("slider");
    await focus(slider);
    await press("ArrowLeft");
    expect(container.textContent).toContain("Day Dec 11 · $300");
    again(rerender, <RevenueCard categories={categories} current={current} range={3} />);
    expect(container.textContent).toContain("$900");
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("Trends card", () => {
  const categories = Array.from({ length: 40 }, (_, i) => `Day ${i + 1}`);
  const series = [
    { name: "Conversion", values: categories.map((_, i) => (i % 2 ? 2.5 : -1.2)) },
    { name: "Refunds", values: categories.map((_, i) => (i === 39 ? null : 0.4)) },
  ];

  it("reads every series at the crosshair, the latest day at rest", async () => {
    const { container } = still(<TrendsCard categories={categories} series={series} />);
    const readings = screen.getByRole("list", { name: "Readings for Day 40" });
    expect(within(readings).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Conversion+2.5%", "Refunds—"]);
    await focus(screen.getByRole("slider"));
    await press("ArrowLeft");
    expect(within(screen.getByRole("list", { name: "Readings for Day 39" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Conversion−1.2%", "Refunds+0.4%"]);
    expect(await violations(container)).toEqual([]);
  });

  it("picks a range from its select, uncontrolled and controlled", async () => {
    const onRangeChange = vi.fn();
    const { rerender } = still(<TrendsCard categories={categories} series={series} onRangeChange={onRangeChange} />);
    expect(screen.getByRole("slider").getAttribute("aria-valuemax")).toBe("40");
    await click(screen.getByRole("combobox", { name: "Range" }));
    await click(screen.getByRole("option", { name: "Last month" }));
    expect(onRangeChange).toHaveBeenLastCalledWith("1M");
    expect(screen.getByRole("slider").getAttribute("aria-valuemax")).toBe("31");
    again(rerender, <TrendsCard categories={categories} series={series} range="all" />);
    expect(screen.getByRole("slider").getAttribute("aria-valuemax")).toBe("40");
  });
});

describe("Balance card", () => {
  const months = ["Jan", "Feb"];
  const categories = [
    { label: "Cash", values: [100, 150] },
    { label: "Savings", values: [200, 250] },
  ];

  it("states the latest month with its changes and switches to a table", async () => {
    const onViewChange = vi.fn();
    const { container } = still(<BalanceCard months={months} categories={categories} monthLabel={(m) => `${m} 2026`} onViewChange={onViewChange} />);
    const stats = container.querySelector("dl")!;
    expect(stats.getAttribute("aria-label")).toBe("Feb 2026 balance");
    expect(stats.textContent).toContain("Total$400+33.3% from Jan 2026");
    expect(stats.textContent).toContain("Cash$150+50% from Jan 2026");
    expect(stats.textContent).toContain("Savings$250+25% from Jan 2026");
    expect(await violations(container)).toEqual([]);
    await click(screen.getByRole("radio", { name: "Table" }));
    expect(onViewChange).toHaveBeenLastCalledWith("table");
    const region = screen.getByRole("region", { name: "Current balance, table" });
    const rows = within(region).getAllByRole("row");
    expect(rows.map((r) => r.textContent)).toEqual(["MonthCashSavingsTotal", "Jan 2026$100$200$300", "Feb 2026$150$250$400"]);
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled view and a named stats month", () => {
    const { container, rerender } = still(<BalanceCard months={months} categories={categories} view="table" statsMonth={0} />);
    expect(screen.getByRole("region", { name: "Current balance, table" })).toBeTruthy();
    expect(container.querySelector("dl")!.getAttribute("aria-label")).toBe("Jan balance");
    expect(container.querySelector("dl")!.textContent).not.toContain("%");
    again(rerender, <BalanceCard months={months} categories={categories} view="chart" />);
    expect(screen.queryByRole("region", { name: "Current balance, table" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Chart" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("Compare bars", () => {
  const rain = {
    title: "Rain at Kew",
    categories: ["Mon", "Tue", "Wed"],
    periods: [
      { id: "now", label: "This week", values: [4.2, 12.5, null] },
      { id: "before", label: "Last week", values: [0.4, 1.5, 22.8] },
    ],
  };

  it("writes numbers in its locale, not in fixed US dollars", () => {
    still(<CompareBars {...rain} locale="de-DE" />);
    expect(screen.getAllByRole("listitem")[1].getAttribute("aria-label")).toBe("Tue: 12,5, biggest day");
  });

  it("moves its period switch with the writing direction", async () => {
    still(
      <div dir="rtl">
        <CompareBars {...rain} />
      </div>,
    );
    const now = screen.getByRole("radio", { name: "This week" });
    now.focus();
    await press("ArrowLeft", now);
    expect(screen.getByRole("radio", { name: "Last week" }).getAttribute("aria-checked")).toBe("true");
    await press("ArrowRight");
    expect(screen.getByRole("radio", { name: "This week" }).getAttribute("aria-checked")).toBe("true");
  });
});

/** Each label as ⟨key⟩, with the slots of the ones that hold a value, so a test sees which of its words show. */
const mark = (keys: string[], slots: Record<string, string> = {}) => Object.fromEntries(keys.map((k) => [k, slots[k] ? `⟨${k} ${slots[k]}⟩` : `⟨${k}⟩`]));
/** What a person reads or hears on the page: its text, and the names, tooltips and placeholders. */
const heard = () =>
  [document.body.textContent, ...Array.from(document.body.querySelectorAll("*"), (el) => ["aria-label", "title", "placeholder", "aria-valuetext"].map((a) => el.getAttribute(a) ?? "").join(" "))].join(" ");
/** The keys whose word is nowhere on the page. */
const unheard = (keys: string[]) => keys.filter((k) => !heard().includes(`⟨${k}`));

describe("Chart cards in another language", () => {
  it("Balance card, chart and table, and its chart's own words", async () => {
    const keys = ["total", "name", "view", "chart", "table", "stats", "from", "tableRegion", "caption", "month"];
    const labels = {
      ...mark(keys, { stats: "{month}", from: "{month}", tableRegion: "{name}", caption: "{name}" }),
      chartSummary: (name: string, from: string, to: string, categories: string[]) => `⟨chartSummary ${name} ${from} ${to} ${categories.join("+")}⟩`,
    };
    const categories = [
      { label: "Cash", values: [100, 150] },
      { label: "Savings", values: [200, 250] },
    ];
    still(<BalanceCard months={["Jan", "Feb"]} categories={categories} title={<b>Balance</b>} labels={labels} chartLabels={{ total: "⟨chartTotal⟩" }} />);
    expect(screen.getByRole("radiogroup", { name: "⟨view⟩" })).toBeTruthy();
    expect(screen.getByLabelText("⟨chartSummary ⟨name⟩ Jan Feb Cash+Savings⟩")).toBeTruthy();
    expect(unheard(["total", "chart", "table", "stats", "from", "chartTotal"])).toEqual([]);
    await click(screen.getByRole("radio", { name: "⟨table⟩" }));
    expect(screen.getByRole("region", { name: "⟨tableRegion ⟨name⟩⟩" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "⟨caption ⟨name⟩⟩" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "⟨month⟩" })).toBeTruthy();
  });

  it("Revenue card", () => {
    const keys = ["daysShown", "rangeOption", "latest", "name", "chartSummary", "day"];
    const labels = { ...mark(keys, { rangeOption: "{days}", latest: "{day}", chartSummary: "{name} {from} {to}" }), versus: (period: string) => `⟨versus ${period}⟩` };
    still(
      <RevenueCard categories={["Dec 9", "Dec 10"]} current={[100, 200]} previous={[100, 100]} ranges={[1, 2]} title={<b>Revenue</b>} labels={labels} chartLabels={{ points: "⟨points {name}⟩" }} />,
    );
    expect(screen.getByRole("radiogroup", { name: "⟨daysShown⟩" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "⟨rangeOption 2⟩" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "⟨points ⟨chartSummary ⟨name⟩ Dec 9 Dec 10⟩⟩" })).toBeTruthy();
    expect(unheard(["latest", "versus", "day"])).toEqual([]);
  });

  it("Trends card, with its numbers in the locale", async () => {
    const keys = ["lastMonth", "lastTwoMonths", "allDays", "range", "readingsFor", "readings", "name", "day"];
    const labels = {
      ...mark(keys, { readingsFor: "{date}" }),
      chartSummary: (name: string, description: string, from: string, to: string) => `⟨chartSummary ${name} ${description} ${from} ${to}⟩`,
    };
    const categories = ["Day 1", "Day 2"];
    still(<TrendsCard categories={categories} series={[{ name: "Conversion", values: [1.5, 2.5] }]} title={<b>Trends</b>} locale="de-DE" labels={labels} chartLabels={{ hint: "⟨hint⟩" }} />);
    const readings = screen.getByRole("list", { name: "⟨readingsFor Day 2⟩" });
    expect(readings.textContent).toBe("Conversion+2,5%");
    expect(screen.getAllByLabelText(/⟨chartSummary ⟨name⟩ Change vs prior period Day 1 Day 2⟩/).length).toBeGreaterThan(0);
    expect(unheard(["day"])).toEqual([]);
    await click(screen.getByRole("combobox", { name: "⟨range⟩" }));
    expect(screen.getByRole("option", { name: "⟨lastMonth⟩" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "⟨lastTwoMonths⟩" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "⟨allDays⟩" })).toBeTruthy();
  });
});
