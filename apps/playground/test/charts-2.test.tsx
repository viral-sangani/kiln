// Interaction and opened-state tests for the charts-2 track: Streamgraph, Brush chart, Ridgeline, Waffle chart, Slope
// chart and Funnel chart. Each one is driven by keyboard, checked for names and state, and run through axe.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { BrushChart, FunnelChart, Ridgeline, SlopeChart, type SlopeChartSeries, Streamgraph, WaffleChart } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const press = async (key: string, el: Element = document.activeElement!) => {
  await act(async () => {
    fireEvent.keyDown(el, { key });
  });
};
const focus = async (el: HTMLElement) => {
  await act(async () => {
    el.focus();
  });
};

describe("Streamgraph", () => {
  const weeks = ["Sep 6", "Sep 13", "Sep 20", "Sep 27"];
  const series = [
    { name: "Billing", values: [120, 140, 160, 150] },
    { name: "Shipping", values: [80, 90, 70, 110] },
    { name: "Returns", values: [30, 35, 40, 45] },
  ];

  it("names the plot with a summary and lists every value in a hidden table", () => {
    const { container } = still(<Streamgraph label="Tickets by topic" categories={weeks} series={series} />);
    const img = screen.getByRole("img");
    expect(img.getAttribute("aria-label")).toBe("Tickets by topic, Sep 6 to Sep 27. Billing from 120 to 150, Shipping from 80 to 110, Returns from 30 to 45.");
    const table = container.querySelector("table")!;
    expect(within(table).getByText("Tickets by topic")).toBeTruthy();
    expect(within(table).getAllByRole("row")).toHaveLength(weeks.length + 1);
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Period", "Billing", "Shipping", "Returns"]);
  });

  it("walks the time points by keyboard, with each one's values as its name and a tooltip", async () => {
    const { container } = still(<Streamgraph label="Tickets" categories={weeks} series={series} categoryLabel={(w) => `Week of ${w}`} />);
    const points = within(screen.getByRole("list", { name: "Tickets, by time point" })).getAllByRole("listitem");
    expect(points).toHaveLength(4);
    // One tab stop: the latest point.
    expect(points.map((p) => p.tabIndex)).toEqual([-1, -1, -1, 0]);
    await focus(points[3]);
    expect(points[3].getAttribute("aria-label")).toBe("Week of Sep 27: Billing 150, Shipping 110, Returns 45; Total 305");
    expect(container.textContent).toContain("Week of Sep 27");
    await press("ArrowLeft");
    expect(document.activeElement).toBe(points[2]);
    await press("Home");
    expect(document.activeElement).toBe(points[0]);
    await press("End");
    expect(document.activeElement).toBe(points[3]);
    expect(await violations(container)).toEqual([]);
  });

  it("toggles layers from the legend, uncontrolled and controlled", async () => {
    const onHiddenSeriesChange = vi.fn();
    const { rerender } = still(<Streamgraph label="Tickets" categories={weeks} series={series} onHiddenSeriesChange={onHiddenSeriesChange} />);
    const legend = screen.getByRole("group", { name: "Tickets: layers" });
    const returns = within(legend).getByRole("button", { name: "Returns" });
    expect(returns.getAttribute("aria-pressed")).toBe("true");
    await act(async () => {
      fireEvent.click(returns);
    });
    expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(["Returns"]);
    expect(returns.getAttribute("aria-pressed")).toBe("false");
    // A hidden layer leaves the readings.
    expect(screen.getAllByRole("listitem")[0].getAttribute("aria-label")).toBe("Sep 6: Billing 120, Shipping 80; Total 200");

    rerender(
      <MotionConfig reducedMotion="always">
        <Streamgraph label="Tickets" categories={weeks} series={series} hiddenSeries={["Billing"]} onHiddenSeriesChange={onHiddenSeriesChange} />
      </MotionConfig>,
    );
    const billing = screen.getByRole("button", { name: "Billing" });
    expect(billing.getAttribute("aria-pressed")).toBe("false");
    await act(async () => {
      fireEvent.click(billing);
    });
    expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
    // Controlled: it stays hidden until the parent says otherwise.
    expect(billing.getAttribute("aria-pressed")).toBe("false");
  });

  it("shows a message with no data", async () => {
    const { container } = still(<Streamgraph label="Tickets" categories={[]} series={[]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Tickets. No data yet.");
    expect(screen.queryByRole("list")).toBeNull();
    expect(container.querySelector("table")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Brush chart", () => {
  const days = Array.from({ length: 30 }, (_, i) => `Nov ${i + 1}`);
  const signups = days.map((_, i) => 100 + i * 3);

  it("moves the range by keyboard on its handles and fires onRangeChange", async () => {
    const onRangeChange = vi.fn();
    const { container } = still(<BrushChart label="Sign-ups" categories={days} series={[{ name: "Sign-ups", values: signups }]} defaultRange={[10, 19]} minSpan={5} onRangeChange={onRangeChange} />);
    const [start, windowSlider, end] = screen.getAllByRole("slider");
    expect(start.getAttribute("aria-label")).toBe("Sign-ups: range start");
    expect(windowSlider.getAttribute("aria-label")).toBe("Sign-ups: range");
    expect(end.getAttribute("aria-label")).toBe("Sign-ups: range end");
    expect(start.getAttribute("aria-valuenow")).toBe("10");
    expect(start.getAttribute("aria-valuetext")).toBe("Nov 11");
    expect(end.getAttribute("aria-valuenow")).toBe("19");

    await focus(start);
    await press("ArrowRight");
    expect(onRangeChange).toHaveBeenLastCalledWith([11, 19]);
    expect(start.getAttribute("aria-valuenow")).toBe("11");
    // The start can't come closer to the end than minSpan points.
    await press("End");
    expect(onRangeChange).toHaveBeenLastCalledWith([15, 19]);
    await press("Home");
    expect(onRangeChange).toHaveBeenLastCalledWith([0, 19]);

    await focus(end);
    await press("ArrowLeft");
    expect(onRangeChange).toHaveBeenLastCalledWith([0, 18]);
    await press("End");
    expect(onRangeChange).toHaveBeenLastCalledWith([0, 29]);
    expect(end.getAttribute("aria-valuetext")).toBe("Nov 30");

    // The window moves as a whole and keeps its width.
    await press("Home", end);
    expect(onRangeChange).toHaveBeenLastCalledWith([0, 4]);
    await focus(windowSlider);
    await press("ArrowRight");
    expect(onRangeChange).toHaveBeenLastCalledWith([1, 5]);
    await press("End");
    expect(onRangeChange).toHaveBeenLastCalledWith([25, 29]);
    expect(windowSlider.getAttribute("aria-valuetext")).toBe("Nov 26 to Nov 30");
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled range", async () => {
    const onRangeChange = vi.fn();
    const props = { label: "Sign-ups", categories: days, series: [{ name: "Sign-ups", values: signups }], onRangeChange };
    const { rerender } = still(<BrushChart {...props} range={[5, 14]} />);
    const [start] = screen.getAllByRole("slider");
    await focus(start);
    await press("ArrowLeft");
    expect(onRangeChange).toHaveBeenLastCalledWith([4, 14]);
    expect(start.getAttribute("aria-valuenow")).toBe("5");
    rerender(
      <MotionConfig reducedMotion="always">
        <BrushChart {...props} range={[4, 14]} />
      </MotionConfig>,
    );
    expect(start.getAttribute("aria-valuenow")).toBe("4");
  });

  it("reads the points in the window by keyboard, with a tooltip, and tables them", async () => {
    const { container } = still(
      <BrushChart
        label="Sign-ups"
        categories={days}
        series={[
          { name: "Sign-ups", values: signups },
          { name: "Activated", values: signups.map((v) => Math.round(v / 2)) },
        ]}
        defaultRange={[20, 29]}
        categoryLabel={(d) => `${d}, 2026`}
      />,
    );
    const list = screen.getByRole("list", { name: "Sign-ups, Nov 21, 2026 to Nov 30, 2026" });
    const points = within(list).getAllByRole("listitem");
    expect(points).toHaveLength(10);
    const current = points.find((p) => p.tabIndex === 0)!;
    await focus(current);
    expect(current.getAttribute("aria-label")).toBe("Nov 30, 2026: Sign-ups 187, Activated 94");
    expect(container.textContent).toContain("Nov 30, 2026");
    await press("ArrowLeft");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Nov 29, 2026: Sign-ups 184, Activated 92");
    const table = container.querySelector("table")!;
    expect(table.querySelector("caption")?.textContent).toBe("Sign-ups, Nov 21, 2026 to Nov 30, 2026");
    expect(within(table).getAllByRole("row")).toHaveLength(11);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Showing Nov 21, 2026 to Nov 30, 2026");
    expect(await violations(container)).toEqual([]);
  });

  it("shows a message with fewer than two points", () => {
    still(<BrushChart label="Sign-ups" categories={["Nov 1"]} series={[{ name: "Sign-ups", values: [3] }]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
  });

  it("takes its value axis below zero when a value in view is negative", () => {
    const { container } = still(<BrushChart categories={["Mon", "Tue", "Wed", "Thu"]} series={[{ name: "Tide", values: [-1.2, 0.8, 2.6, -0.4] }]} />);
    const ticks = [...container.querySelectorAll('svg text[text-anchor="end"]')].map((t) => t.textContent ?? "");
    expect(ticks.some((t) => /^[-−]\d/.test(t))).toBe(true);
  });
});

describe("Ridgeline", () => {
  const series = [
    { name: "Jan", values: [12, 14, 15, 15, 16, 17, 13] },
    { name: "Feb", values: [14, 15, 16, 18, 17, 16, 15] },
    { name: "Mar", values: [16, 18, 19, 20, 21, 18, 17] },
  ];

  it("lifts a ridge per row by keyboard, reports it, and reads the cursor", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<Ridgeline label="Daily highs" series={series} format={(v) => `${v}°`} onActiveChange={onActiveChange} />);
    const rows = within(screen.getByRole("list", { name: "Daily highs, by row" })).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(rows[0].getAttribute("aria-label")).toBe("Jan: median 15°, middle half 13.5° to 15.5°, range 12° to 17°, 7 values");
    await focus(rows[0]);
    expect(onActiveChange).toHaveBeenLastCalledWith("Jan");
    expect(container.textContent).toContain("Middle half");
    await press("ArrowDown");
    expect(document.activeElement).toBe(rows[1]);
    expect(onActiveChange).toHaveBeenLastCalledWith("Feb");
    await press("End");
    expect(document.activeElement).toBe(rows[2]);
    // Left and right move a value cursor along the lifted ridge.
    await press("ArrowRight");
    expect(screen.getByRole("status").textContent).toMatch(/^\d+% of Mar at or below \d+(\.\d)?°$/);
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled active ridge", () => {
    still(<Ridgeline label="Daily highs" series={series} active="Feb" />);
    const tip = document.body.textContent ?? "";
    expect(tip).toContain("Median");
    expect(tip).toContain("Feb");
  });

  it("tables the statistics and handles no data", async () => {
    const { container, unmount } = still(<Ridgeline label="Daily highs" series={series} />);
    const table = container.querySelector("table")!;
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    expect(within(table).getByRole("rowheader", { name: "Mar" })).toBeTruthy();
    unmount();
    const empty = still(<Ridgeline label="Daily highs" series={[{ name: "Jan", values: [] }]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(await violations(empty.container)).toEqual([]);
  });
});

describe("Waffle chart", () => {
  const slices = [
    { label: "Wind and solar", value: 148.2 },
    { label: "Gas", value: 102.6 },
    { label: "Nuclear", value: 81.4 },
    { label: "Hydro", value: 63.9 },
    { label: "Coal", value: 41.7 },
  ];

  it("gives every group a legend entry you focus and pin, uncontrolled", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<WaffleChart label="Electricity by source" slices={slices} format={(v) => `${v} TWh`} onActiveChange={onActiveChange} />);
    const legend = screen.getByRole("list", { name: "Electricity by source: slices" });
    const buttons = within(legend).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Wind and solar: 34%, 148.2 TWh, 34 of 100 cells",
      "Gas: 23%, 102.6 TWh, 23 of 100 cells",
      // Cells go by largest remainder, so they always add up to 100 even when the rounded shares don't.
      "Nuclear: 19%, 81.4 TWh, 19 of 100 cells",
      "Hydro: 15%, 63.9 TWh, 15 of 100 cells",
      "Coal: 10%, 41.7 TWh, 9 of 100 cells",
    ]);
    await focus(buttons[1]);
    await press("ArrowDown");
    expect(document.activeElement).toBe(buttons[2]);
    await act(async () => {
      fireEvent.click(buttons[2]);
    });
    expect(buttons[2].getAttribute("aria-pressed")).toBe("true");
    expect(onActiveChange).toHaveBeenLastCalledWith(2);
    expect(await violations(container)).toEqual([]);
    await press("Escape");
    expect(buttons[2].getAttribute("aria-pressed")).toBe("false");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it("shows the group's tooltip on the grid when it is focused from the keyboard", async () => {
    const { container } = still(<WaffleChart label="Energy" slices={slices} />);
    const gas = screen.getByRole("button", { name: /^Gas:/ });
    await focus(gas);
    // jsdom has no input modality, so :focus-visible may or may not match; when it does the tooltip names the group.
    if (gas.matches(":focus-visible")) expect(within(screen.getByRole("img")).getByText("Gas")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled active slice, summarises and tables the shares", () => {
    const { container } = still(<WaffleChart label="Energy" slices={slices} active={0} />);
    expect(screen.getByRole("button", { name: /^Wind and solar:/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Energy, 100 cells. Wind and solar 34%, Gas 23%, Nuclear 19%, Hydro 15%, Coal 10%.");
    const cells = [...container.querySelectorAll("tbody tr")].map((tr) => tr.lastElementChild?.textContent);
    expect(cells).toEqual(["34", "23", "19", "15", "9"]);
  });

  it("shows a message when the total is zero", async () => {
    const { container } = still(<WaffleChart label="Energy" slices={[{ label: "Gas", value: 0 }]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Slope chart", () => {
  const series: { name: string; values: [number, number] }[] = [
    { name: "Paid search", values: [3.1, 4.4] },
    { name: "Email", values: [5.8, 5.2] },
    { name: "Social", values: [1.2, 1.9] },
  ];

  it("walks the items in second-column order, with their change and rank", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<SlopeChart label="Conversion" categories={["Q2", "Q3"]} series={series} format={(v) => `${v.toFixed(1)}%`} onActiveChange={onActiveChange} highlight="Paid search" />);
    const items = within(screen.getByRole("list", { name: "Conversion, in Q3 order" })).getAllByRole("listitem");
    expect(items.map((i) => i.getAttribute("aria-label"))).toEqual([
      "Email: Q2 5.8%, Q3 5.2%, −0.6%, same rank",
      "Paid search: Q2 3.1%, Q3 4.4%, +1.3%, same rank",
      "Social: Q2 1.2%, Q3 1.9%, +0.7%, same rank",
    ]);
    await focus(items[0]);
    expect(onActiveChange).toHaveBeenLastCalledWith("Email");
    expect(container.textContent).toContain("same rank");
    await press("ArrowDown");
    expect(document.activeElement).toBe(items[1]);
    expect(onActiveChange).toHaveBeenLastCalledWith("Paid search");
    await press("End");
    expect(document.activeElement).toBe(items[2]);
    await press("Escape");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    expect(await violations(container)).toEqual([]);
  });

  it("reads rank moves, summarises and tables the items", () => {
    const { container } = still(
      <SlopeChart
        label="Conversion"
        categories={["Q2", "Q3"]}
        series={[
          { name: "A", values: [1, 3] },
          { name: "B", values: [2, 1] },
        ]}
      />,
    );
    expect(screen.getAllByRole("listitem")[0].getAttribute("aria-label")).toBe("A: Q2 1, Q3 3, +2, up 1 to rank 1");
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Conversion, Q2 to Q3. A 1 to 3, B 2 to 1.");
    expect(within(container.querySelector("table")!).getAllByRole("row")).toHaveLength(3);
  });

  it("shows a message with no items", async () => {
    const { container } = still(<SlopeChart label="Conversion" categories={["Q2", "Q3"]} series={[]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Funnel chart", () => {
  const stages = [
    { label: "Visited the store", value: 48210 },
    { label: "Viewed a product", value: 21940 },
    { label: "Added to cart", value: 6830 },
    { label: "Paid", value: 1920 },
  ];

  it("shows stage-to-stage and overall rates, and reads each stage by keyboard", async () => {
    const { container } = still(<FunnelChart label="Checkout" stages={stages} unit="visitors" />);
    // The rate between each pair of stages sits on their boundary, as a chip.
    const chips = [...container.querySelectorAll("span.rounded-full[aria-hidden]")].map((c) => c.textContent);
    expect(chips).toEqual(["45.5%", "31.1%", "28.1%"]);
    expect(screen.getByText("Overall conversion").nextElementSibling?.textContent).toBe("4.0%");
    const items = within(screen.getByRole("list", { name: "Checkout: stages" })).getAllByRole("listitem");
    expect(items[1].getAttribute("aria-label")).toBe("Viewed a product: 21,940 visitors, 45.5% of the start, 45.5% of the stage before, 26,270 dropped");
    await focus(items[0]);
    await press("ArrowDown");
    expect(document.activeElement).toBe(items[1]);
    expect(container.textContent).toContain("26,270 dropped");
    await press("End");
    expect(document.activeElement).toBe(items[3]);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Checkout: Visited the store 48,210, Viewed a product 21,940, Added to cart 6,830, Paid 1,920. Overall conversion 4.0%.");
    expect(within(container.querySelector("table")!).getAllByRole("row")).toHaveLength(5);
    expect(await violations(container)).toEqual([]);
  });

  it("lays out horizontally and passes axe", async () => {
    const { container } = still(<FunnelChart label="Checkout" stages={stages} orientation="horizontal" />);
    const items = screen.getAllByRole("listitem");
    await focus(items[2]);
    await press("ArrowLeft");
    expect(document.activeElement).toBe(items[1]);
    expect(await violations(container)).toEqual([]);
  });

  it("leaves out invalid counts and shows a message with no stages", async () => {
    const { unmount } = still(<FunnelChart label="Checkout" stages={[{ label: "Visited", value: 10 }, { label: "Broken", value: -1 }]} summary={false} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByText("Overall conversion")).toBeNull();
    unmount();
    const { container } = still(<FunnelChart label="Checkout" stages={[]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Slope chart's own words come from labels", () => {
  it("names each item's change in the summary, and each rank change in the table", () => {
    const series: SlopeChartSeries[] = [
      { name: "E-Mail", values: [5.8, 5.2] },
      { name: "Suche", values: [3.1, 6.4] },
    ];
    still(<SlopeChart label="Konversion" categories={["Q2", "Q3"]} series={series} ranks labels={{ itemRange: "{item}: {from} → {to}", rankRange: "Platz {from} → {to}" }} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Suche: 3.1 → 6.4");
    expect(screen.getByRole("table").textContent).toContain("Platz 2 → 1");
  });
});
