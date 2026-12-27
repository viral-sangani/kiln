// Line chart, Bar chart, Sparkline chart, Gauge, Activity heatmap and Treemap: the hidden text that stands in for the
// picture, the keyboard paths through points, bars, days and tiles (with the tooltip each one shows), legends and empty
// data, with axe on every state reached. Motion is reduced so states settle at once.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { ActivityHeatmap, BarChart, Gauge, LineChart, SparklineChart, Treemap, type TreemapItem } from "@kiln/ui/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const press = (el: Element, key: string, init: Partial<KeyboardEventInit> = {}) =>
  act(async () => {
    fireEvent.keyDown(el, { key, ...init });
  });
const focus = (el: HTMLElement) =>
  act(async () => {
    el.focus();
  });

describe("Line chart", () => {
  const props = {
    title: "Signups",
    categories: ["Mon", "Tue", "Wed", "Thu"],
    series: [
      { name: "Signups", values: [10, null, 30, 25] },
      { name: "Previous", values: [8, 12, 9, 15], dashed: true },
    ],
    references: [{ value: 20, label: "Goal" }],
  };

  it("has a summary and a hidden table, with No data for a missing value", async () => {
    const { container } = still(<LineChart {...props} />);
    const summary = screen.getByRole("img").getAttribute("aria-label") ?? "";
    expect(summary).toContain("Signups, Mon to Thu");
    expect(summary).toContain("Goal 20");
    const table = screen.getByRole("table", { name: "Signups" });
    expect(within(table).getAllByRole("row")).toHaveLength(5);
    expect(within(table).getByRole("rowheader", { name: "Tue" }).parentElement?.textContent).toBe("TueNo data12");
    expect(await violations(container)).toEqual([]);
  });

  it("reads each point from the keyboard and shows it in the tooltip", async () => {
    const { container } = still(<LineChart {...props} />);
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-valuetext")).toBe("Thu: Signups 25, Previous 15");
    await focus(slider);
    await press(slider, "Home");
    expect(slider.getAttribute("aria-valuenow")).toBe("1");
    expect(slider.getAttribute("aria-valuetext")).toBe("Mon: Signups 10, Previous 8");
    await press(slider, "ArrowRight");
    expect(slider.getAttribute("aria-valuetext")).toBe("Tue: Signups no data, Previous 12");
    expect(screen.getAllByText("No data")).toHaveLength(2); // the table cell and the tooltip row for the gap
    expect(await violations(container)).toEqual([]);
    await press(slider, "End");
    expect(slider.getAttribute("aria-valuenow")).toBe("4");
    await press(slider, "Escape");
    expect(screen.getAllByText("No data")).toHaveLength(1);
  });

  it("works controlled through active and onActiveChange", async () => {
    function Controlled() {
      const [active, setActive] = useState<number | null>(2);
      return (
        <>
          <LineChart {...props} active={active} onActiveChange={setActive} />
          <output>{active === null ? "none" : props.categories[active]}</output>
        </>
      );
    }
    still(<Controlled />);
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-valuenow")).toBe("3");
    await press(slider, "ArrowLeft");
    expect(screen.getByRole("status").textContent).toBe("Tue");
    await press(slider, "Escape");
    expect(screen.getByRole("status").textContent).toBe("none");
  });

  it("shows a legend for several series, none when turned off", () => {
    const { unmount } = still(<LineChart {...props} />);
    expect(screen.getAllByText("Previous")).toHaveLength(2); // the legend and the table's header
    unmount();
    still(<LineChart {...props} legend={false} />);
    expect(screen.getAllByText("Previous")).toHaveLength(1);
  });

  it("keeps a touched point after the finger lifts, until the next tap elsewhere", async () => {
    still(<LineChart {...props} />);
    const slider = screen.getByRole("slider");
    await act(async () => {
      fireEvent.pointerDown(slider, { pointerType: "touch", clientX: 0 });
    });
    expect(screen.getAllByText("No data")).toHaveLength(1); // only the table: Mon has a value
    expect(screen.getAllByText("Mon").length).toBeGreaterThan(1);
    const tip = () => document.querySelector(".pointer-events-none.absolute.z-10");
    expect(tip()).not.toBeNull();
    await act(async () => {
      fireEvent.pointerUp(slider, { pointerType: "touch" });
      fireEvent.pointerLeave(slider, { pointerType: "touch" });
    });
    expect(tip()).not.toBeNull();
    await act(async () => {
      fireEvent.pointerDown(document.body, { pointerType: "touch" });
    });
    expect(tip()).toBeNull();
  });

  it("hides the tooltip when a mouse leaves", async () => {
    still(<LineChart {...props} />);
    const slider = screen.getByRole("slider");
    await act(async () => {
      fireEvent.pointerMove(slider, { pointerType: "mouse", clientX: 0 });
    });
    expect(document.querySelector(".pointer-events-none.absolute.z-10")).not.toBeNull();
    await act(async () => {
      fireEvent.pointerLeave(slider, { pointerType: "mouse" });
    });
    expect(document.querySelector(".pointer-events-none.absolute.z-10")).toBeNull();
  });

  it("says when there is nothing to draw", async () => {
    const { container } = still(<LineChart title="Signups" categories={["Mon", "Tue"]} series={[{ name: "Signups", values: [null, null] }]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Bar chart", () => {
  const props = {
    title: "Net revenue",
    categories: ["Jul", "Aug", "Sep"],
    series: [
      { name: "Subscriptions", values: [40, 45, 50] },
      { name: "Refunds", values: [-5, -2, -8] },
    ],
    stacked: true,
    references: [{ value: 50, label: "Target" }],
  };

  it("names each group and describes the highest and lowest", async () => {
    const { container } = still(<BarChart {...props} />);
    const list = screen.getByRole("list", { name: "Net revenue" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((el) => el.getAttribute("aria-label"))).toEqual([
      "Jul: Subscriptions 40, Refunds -5, total 35",
      "Aug: Subscriptions 45, Refunds -2, total 43",
      "Sep: Subscriptions 50, Refunds -8, total 42",
    ]);
    const summary = document.getElementById(list.getAttribute("aria-describedby") ?? "")?.textContent;
    expect(summary).toBe("3 groups, 2 series stacked. Highest total Aug, 43. Lowest total Jul, 35. Target 50.");
    expect(await violations(container)).toEqual([]);
  });

  it("moves between groups with the arrow keys and shows the tooltip", async () => {
    const { container } = still(<BarChart {...props} />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((el) => el.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    await focus(items[0]);
    await press(items[0], "ArrowRight");
    expect(document.activeElement).toBe(items[1]);
    expect(items[1].getAttribute("tabindex")).toBe("0");
    expect(screen.getByText("Total")).toBeTruthy();
    expect(screen.getByText("43")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await press(items[1], "End");
    expect(document.activeElement).toBe(items[2]);
    await press(items[2], "Home");
    expect(document.activeElement).toBe(items[0]);
    await press(items[0], "Escape");
    expect(screen.queryByText("Total")).toBeNull();
  });

  it("lists references in the legend, or labels them on the plot without one", () => {
    const { unmount } = still(<BarChart {...props} />);
    expect(screen.getByText("Target 50")).toBeTruthy();
    expect(screen.getByText("Subscriptions")).toBeTruthy();
    unmount();
    const { container } = still(<BarChart {...props} legend={false} />);
    expect(screen.queryByText("Subscriptions")).toBeNull();
    expect(container.querySelector("svg text")?.textContent).not.toBe("Target 50");
    expect([...container.querySelectorAll("svg text")].some((t) => t.textContent === "Target 50")).toBe(true);
  });

  it("works horizontally", async () => {
    const { container } = still(<BarChart {...props} orientation="horizontal" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(await violations(container)).toEqual([]);
  });

  it("says when there is nothing to draw", async () => {
    const { container } = still(<BarChart title="Net revenue" categories={["Jul"]} series={[{ name: "Subscriptions", values: [null] }]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Net revenue: No data yet.");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Sparkline chart", () => {
  const values = [3, 5, 2, 8, 6];
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri"];

  it("describes the trend in its name", async () => {
    const { container } = still(<SparklineChart label="Orders" values={values} labels={labels} />);
    const name = screen.getByRole("img").getAttribute("aria-label") ?? "";
    expect(name).toContain("Orders");
    expect(name).toContain("high 8 (Thu)");
    expect(name).toContain("low 2 (Wed)");
    expect(screen.queryByRole("slider")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("reads each point from the keyboard when interactive", async () => {
    const { container } = still(<SparklineChart label="Orders" values={values} labels={labels} interactive variant="bars" />);
    const slider = screen.getByRole("slider");
    await focus(slider);
    await press(slider, "Home");
    expect(slider.getAttribute("aria-valuetext")).toBe("Mon: 3");
    await press(slider, "ArrowRight");
    expect(slider.getAttribute("aria-valuetext")).toBe("Tue: 5");
    expect(await violations(container)).toEqual([]);
  });

  it("says when there is nothing to draw", async () => {
    const { container } = still(<SparklineChart label="Orders" values={[]} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Orders: no data");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Gauge", () => {
  it("is a meter that names its band and target", async () => {
    const { container } = still(
      <Gauge
        label="CPU usage"
        value={72}
        target={80}
        targetLabel="Alert at"
        thresholds={[
          { from: 0, tone: "success", label: "Healthy" },
          { from: 60, tone: "warning", label: "Busy" },
          { from: 85, tone: "danger", label: "Overloaded" },
        ]}
      />,
    );
    const meter = screen.getByRole("meter", { name: "CPU usage" });
    expect(meter.getAttribute("aria-valuenow")).toBe("72");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
    expect(meter.getAttribute("aria-valuetext")).toBe("72%, Busy, alert at 80%");
    expect(screen.getByText("Busy")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("formats its own range on the three-quarter arc", async () => {
    const { container } = still(<Gauge label="Storage" value={1.42} max={2} variant="three-quarter" format={(v) => `${v} TB`} />);
    expect(screen.getByRole("meter", { name: "Storage" }).getAttribute("aria-valuetext")).toBe("1.42 TB");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Activity heatmap", () => {
  // Ten days ending on Thursday, December 10, 2026; nothing on the 5th.
  const days = Array.from({ length: 10 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, "0")}`, count: i === 4 ? 0 : i + 1 }));
  const props = { title: "Commits", days, weeks: 3, end: "2026-12-10", unit: { one: "commit", other: "commits" } };

  it("sums up the period for screen readers and keeps the legend", async () => {
    const { container } = still(<ActivityHeatmap {...props} />);
    const grid = screen.getByRole("grid", { name: "Commits" });
    const described = (grid.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "");
    expect(described[0]).toContain("50 commits");
    expect(described[0]).toContain("on 9 of");
    expect(described[0]).toContain("December 10, 2026");
    expect(screen.getByText("Less")).toBeTruthy();
    expect(screen.getByText("More")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("moves by day and week from the keyboard and shows the day in the tooltip", async () => {
    const { container } = still(<ActivityHeatmap {...props} />);
    const stop = screen.getAllByRole("gridcell").filter((c) => c.getAttribute("tabindex") === "0");
    expect(stop).toHaveLength(1);
    expect(stop[0].getAttribute("aria-label")).toBe("10 commits, Thursday, December 10, 2026");
    await focus(stop[0]);
    await press(stop[0], "ArrowUp");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("9 commits, Wednesday, December 9, 2026");
    await press(document.activeElement!, "ArrowLeft");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("2 commits, Wednesday, December 2, 2026");
    expect(screen.getByText("2 commits")).toBeTruthy(); // the tooltip
    expect(await violations(container)).toEqual([]);
    await press(document.activeElement!, "End", { ctrlKey: true });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("10 commits, Thursday, December 10, 2026");
    await press(document.activeElement!, "ArrowRight"); // past the last day: stays put
    expect(document.activeElement?.getAttribute("aria-label")).toBe("10 commits, Thursday, December 10, 2026");
    await press(document.activeElement!, "Escape");
    expect(screen.queryByText("10 commits")).toBeNull();
  });

  it("says when there is no activity", async () => {
    const { container } = still(<ActivityHeatmap title="Commits" days={[]} weeks={3} end="2026-12-10" />);
    expect(screen.getByRole("status").textContent).toBe("No activity yet");
    expect(screen.queryByRole("grid")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Treemap", () => {
  const items: TreemapItem[] = [
    { label: "Americas", children: [{ label: "United States", value: 60 }, { label: "Canada", value: 20 }] },
    { label: "Europe", children: [{ label: "Germany", value: 30 }, { label: "France", value: 10 }] },
    { label: "Asia", value: 30 },
  ];
  // The tiles, not the breadcrumb's list items.
  const tiles = () => within(screen.getByRole("list", { name: /^Revenue, / })).getAllByRole("listitem");
  const names = () => tiles().map((t) => t.getAttribute("aria-label")?.split(":")[0]);

  it("lists every node in a hidden table", async () => {
    const { container } = still(<Treemap title="Revenue" items={items} />);
    const table = screen.getByRole("table", { name: "Revenue" });
    expect(within(table).getAllByRole("row")).toHaveLength(8);
    expect(within(table).getByRole("rowheader", { name: "Americas / Canada" }).parentElement?.textContent).toContain("25% of Americas");
    expect(tiles().map((t) => t.getAttribute("aria-label"))).toEqual([
      "Americas: 80, 53.3% of All, 2 items inside",
      "Europe: 40, 26.7% of All, 2 items inside",
      "Asia: 30, 20% of All",
    ]);
    expect(await violations(container)).toEqual([]);
  });

  it("moves between tiles, zooms in with Enter and out with Escape", async () => {
    const { container } = still(<Treemap title="Revenue" items={items} />);
    const first = tiles()[0];
    await focus(first);
    expect(screen.getAllByText("Americas").length).toBeGreaterThan(1); // the tile and its tooltip
    await press(first, "ArrowRight");
    expect(document.activeElement).not.toBe(first);
    expect(document.activeElement?.getAttribute("role")).toBe("listitem");
    await press(document.activeElement!, "Home");
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Americas/);
    await press(document.activeElement!, "Enter");
    expect(screen.getByRole("status").textContent).toBe("Americas: 80, 2 items");
    expect(names()).toEqual(["United States", "Canada"]);
    expect(document.activeElement).toBe(tiles()[0]);
    expect(screen.getByRole("navigation").textContent).toContain("Americas");
    expect(await violations(container)).toEqual([]);
    await press(document.activeElement!, "Escape");
    expect(tiles()).toHaveLength(3);
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Americas/);
    // Out through the breadcrumbs: the button turns into the current crumb, and focus returns to the tile.
    await press(document.activeElement!, "Enter");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "All" }));
    });
    expect(tiles()).toHaveLength(3);
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Americas/);
  });

  it("works controlled through zoom and onZoomChange", async () => {
    function Controlled() {
      const [zoom, setZoom] = useState<string[]>(["Europe"]);
      return (
        <>
          <Treemap title="Revenue" items={items} zoom={zoom} onZoomChange={setZoom} />
          <output>{zoom.join("/") || "top"}</output>
        </>
      );
    }
    still(<Controlled />);
    expect(names()).toEqual(["Germany", "France"]);
    const tile = tiles()[0];
    await focus(tile);
    await press(tile, "Escape");
    expect(screen.getAllByRole("status").some((s) => s.textContent === "top")).toBe(true);
  });

  it("says when there is nothing to draw", async () => {
    const { container } = still(<Treemap title="Revenue" items={[]} />);
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.queryByRole("list", { name: /^Revenue, / })).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});
