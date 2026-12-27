// Interaction and opened-state tests for the charts-flow track: Sankey chart, Bump chart, Composition chart, Status bar,
// Bracket and Seat map. Each one is driven by keyboard, checked for names and state, and run through axe.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Bracket, BumpChart, CompositionChart, SankeyChart, SeatMap, StatusBar, type BracketMatch, type BracketRound } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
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

describe("Sankey chart", () => {
  const nodes = [
    { id: "a", label: "Ads" },
    { id: "b", label: "Blog" },
    { id: "t", label: "Trial", description: "Fourteen days" },
    { id: "p", label: "Paid" },
    { id: "l", label: "Lost" },
  ];
  const links = [
    { source: "a", target: "t", value: 60 },
    { source: "b", target: "t", value: 40 },
    { source: "t", target: "p", value: 70 },
    { source: "t", target: "l", value: 30 },
  ];

  it("names the plot with a summary and lists every flow in a hidden table", () => {
    const { container } = still(<SankeyChart label="Signups" nodes={nodes} links={links} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Signups: 4 flows between 5 nodes in 3 columns. Largest: Trial to Paid 70; Ads to Trial 60; Blog to Trial 40.");
    const table = container.querySelector("table")!;
    expect(within(table).getAllByRole("row")).toHaveLength(links.length + 1);
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Flow", "Value", "Share of source"]);
  });

  it("walks the nodes by keyboard, lighting each one with its flows as its name", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<SankeyChart label="Signups" nodes={nodes} links={links} onActiveChange={onActiveChange} />);
    const items = within(screen.getByRole("list", { name: "Signups: nodes" })).getAllByRole("listitem");
    expect(items.map((i) => i.tabIndex)).toEqual([0, -1, -1, -1, -1]);
    await focus(items[0]);
    expect(onActiveChange).toHaveBeenLastCalledWith("a");
    await press("ArrowRight");
    const trial = document.activeElement as HTMLElement;
    expect(trial.getAttribute("aria-label")).toBe("Trial: 100; in 100, out 100; From Ads 60, Blog 40; To Paid 70, Lost 30; Fourteen days");
    expect(trial.tabIndex).toBe(0);
    expect(container.textContent).toContain("Fourteen days");
    await press("ArrowRight");
    expect((document.activeElement as HTMLElement).getAttribute("aria-label")).toMatch(/^(Paid|Lost):/);
    await press("Home");
    expect(document.activeElement).toBe(items[0]);
    await press("End");
    expect(document.activeElement).toBe(items[4]);
    await press("Escape");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    expect(await violations(container)).toEqual([]);
  });

  it("lights a node or a flow when controlled", () => {
    const { container, rerender } = still(<SankeyChart label="Signups" nodes={nodes} links={links} active="t" />);
    expect(container.querySelector("li[data-active]")?.getAttribute("aria-label")).toMatch(/^Trial:/);
    expect(container.textContent).toContain("From");
    rerender(
      <MotionConfig reducedMotion="always">
        <SankeyChart label="Signups" nodes={nodes} links={links} active="t:p" />
      </MotionConfig>,
    );
    expect(container.querySelector("li[data-active]")).toBeNull();
    expect(container.textContent).toContain("Trial → Paid");
    expect(container.textContent).toContain("70% of Trial");
  });

  it("says when there is nothing to draw", () => {
    still(<SankeyChart label="Signups" nodes={nodes} links={[]} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Signups. No flows to show.");
  });
});

describe("Bump chart", () => {
  const periods = ["Q1", "Q2", "Q3"];
  const series = [
    { name: "North", ranks: [1, 2, 1] },
    { name: "South", ranks: [2, 1, null] },
    { name: "East", ranks: [3, 3, 2] },
  ];

  it("summarises each line and lists the ranks in a hidden table", () => {
    const { container } = still(<BumpChart label="Regions" categories={periods} series={series} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Regions, Q1 to Q3. North: from rank 1 to rank 1; South: from rank 2 to rank 1; East: from rank 3 to rank 2.");
    expect(within(container.querySelector("table")!).getAllByRole("row")).toHaveLength(periods.length + 1);
  });

  it("moves along a line with left and right, and between ranks with up and down", async () => {
    const { container } = still(<BumpChart label="Regions" categories={periods} series={series} />);
    const points = within(screen.getByRole("group", { name: "Regions: ranks by period" })).getAllByRole("button");
    expect(points).toHaveLength(8);
    const start = points.find((p) => p.tabIndex === 0)!;
    expect(start.getAttribute("aria-label")).toBe("North, Q3: rank 1, up 1 place");
    await focus(start);
    await press("ArrowLeft");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("North, Q2: rank 2, down 1 place");
    await press("ArrowDown");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("East, Q2: rank 3, no change");
    await press("ArrowUp");
    await press("ArrowUp");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("South, Q2: rank 1, up 1 place");
    // South has no Q3 rank, so right stays put; Home goes to its first rank.
    await press("ArrowRight");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("South, Q2: rank 1, up 1 place");
    await press("Home");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("South, Q1: rank 2, no earlier rank");
    expect(container.textContent).toContain("No earlier rank");
    expect(await violations(container)).toEqual([]);
  });

  it("pins a line from a point or the legend, uncontrolled and controlled", async () => {
    const onActiveChange = vi.fn();
    const { rerender } = still(<BumpChart label="Regions" categories={periods} series={series} onActiveChange={onActiveChange} />);
    const legend = within(screen.getByRole("group", { name: "Regions: series" }));
    const north = legend.getByRole("button", { name: "North: rank 1, no change since Q1" });
    await click(north);
    expect(north.getAttribute("aria-pressed")).toBe("true");
    expect(onActiveChange).toHaveBeenLastCalledWith("North");
    await focus(north);
    await press("Escape");
    expect(north.getAttribute("aria-pressed")).toBe("false");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    rerender(
      <MotionConfig reducedMotion="always">
        <BumpChart label="Regions" categories={periods} series={series} active="East" />
      </MotionConfig>,
    );
    expect(legend.getByRole("button", { name: "East: rank 2, up 1 place since Q1" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "East, Q3: rank 2, up 1 place" }).getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Composition chart", () => {
  const categories = ["Jan", "Feb", "Mar"];
  const series = [
    { name: "Web", values: [1, 3, 1] },
    { name: "Store", values: [1, 1, 3] },
  ];

  it("reads each period's shares from a slider, by keyboard", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<CompositionChart label="Mix" categories={categories} series={series} onActiveChange={onActiveChange} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Mix, Jan to Mar. Mar: Web 25.0%, Store 75.0%. Largest change: Web, from 50.0% to 25.0%.");
    const slider = screen.getByRole("slider", { name: "Mix, period by period" });
    expect(slider.getAttribute("aria-valuenow")).toBe("3");
    expect(slider.getAttribute("aria-valuetext")).toBe("Mar: Web 25.0% (1), Store 75.0% (3)");
    await focus(slider);
    await press("ArrowLeft");
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    expect(slider.getAttribute("aria-valuetext")).toBe("Feb: Web 75.0% (3), Store 25.0% (1)");
    await press("Home");
    expect(slider.getAttribute("aria-valuenow")).toBe("1");
    await press("End");
    expect(slider.getAttribute("aria-valuenow")).toBe("3");
    await press("Escape");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    expect(await violations(container)).toEqual([]);
  });

  it("highlights a part from the legend, uncontrolled and controlled, in both variants", async () => {
    const onHighlightChange = vi.fn();
    const { container, rerender } = still(<CompositionChart label="Mix" categories={categories} series={series} onHighlightChange={onHighlightChange} />);
    const legend = within(screen.getByRole("group", { name: "Mix: parts" }));
    const web = legend.getByRole("button", { name: "Web: 25.0%" });
    await click(web);
    expect(web.getAttribute("aria-pressed")).toBe("true");
    expect(onHighlightChange).toHaveBeenLastCalledWith("Web");
    rerender(
      <MotionConfig reducedMotion="always">
        <CompositionChart label="Mix" categories={categories} series={series} variant="area" highlight="Store" active={0} />
      </MotionConfig>,
    );
    expect(legend.getByRole("button", { name: "Store: 50.0%" }).getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("Jan");
    expect(await violations(container)).toEqual([]);
  });

  it("marks a period with a missing value as having no data", () => {
    still(<CompositionChart label="Mix" categories={categories} series={[series[0], { name: "Store", values: [1, null, 3] }]} active={1} />);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Feb: no complete data");
  });
});

describe("Status bar", () => {
  const data = [
    { label: "Dec 7", status: "operational" },
    { label: "Dec 8", status: "degraded", description: "Slow uploads" },
    { label: "Dec 9", status: "outage" },
    { label: "Dec 10", status: "mystery" },
    { label: "Dec 11", status: "operational" },
  ];

  it("summarises the history and reads each period from a slider", async () => {
    const onActiveChange = vi.fn();
    const { container } = still(<StatusBar label="API" data={data} counts onActiveChange={onActiveChange} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("API, Dec 7 to Dec 11: Operational 2, Degraded 1, Outage 1. Latest: Operational.");
    const slider = screen.getByRole("slider", { name: "API, period by period" });
    expect(slider.getAttribute("aria-valuetext")).toBe("Dec 11. Operational");
    await focus(slider);
    await press("ArrowLeft");
    expect(onActiveChange).toHaveBeenLastCalledWith(3);
    // An unknown status still reads, by its id.
    expect(slider.getAttribute("aria-valuetext")).toBe("Dec 10. mystery");
    await press("ArrowLeft");
    await press("ArrowLeft");
    expect(slider.getAttribute("aria-valuetext")).toBe("Dec 8. Degraded. Slow uploads");
    expect(container.textContent).toContain("Slow uploads");
    await press("Escape");
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    const legend = within(screen.getByRole("list", { name: "API: statuses" }));
    expect(legend.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Operational(2)", "Degraded(1)", "Outage(1)", "Maintenance(0)", "No data(0)"]);
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled period and takes custom statuses", () => {
    still(
      <StatusBar
        label="Jobs"
        data={[
          { label: "Mon", status: "ok" },
          { label: "Tue", status: "late" },
        ]}
        statuses={[
          { id: "ok", label: "On time", tone: "positive" },
          { id: "late", label: "Late", tone: "caution" },
        ]}
        active={0}
      />,
    );
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Mon. On time");
  });
});

/* A 16-team draw, so the rounds layout has more rounds than columns and pages. */
const names = ["Ash", "Birch", "Cedar", "Dune", "Elm", "Fern", "Glen", "Heath", "Iris", "Juniper", "Kelp", "Larch", "Moss", "Nettle", "Oak", "Pine"];
const match = (id: string, home: string, away: string, hs: number, as: number): BracketMatch => ({
  id,
  home: { team: { name: home }, score: hs },
  away: { team: { name: away }, score: as },
  winner: hs > as ? "home" : "away",
});
const winnerOf = (m: BracketMatch) => m[m.winner!].team!.name;
function draw(): BracketRound[] {
  const r16 = Array.from({ length: 8 }, (_, i) => match(`r16-${i}`, names[2 * i], names[2 * i + 1], 2, 1));
  const qf = Array.from({ length: 4 }, (_, i) => match(`qf-${i}`, winnerOf(r16[2 * i]), winnerOf(r16[2 * i + 1]), 1, 0));
  const sf = Array.from({ length: 2 }, (_, i) => match(`sf-${i}`, winnerOf(qf[2 * i]), winnerOf(qf[2 * i + 1]), 0, 3));
  const final: BracketMatch = { id: "final", home: { team: { name: winnerOf(sf[0]) } }, away: { team: { name: winnerOf(sf[1]) } }, date: "Sat, 12 Dec", time: "19:45" };
  return [
    { name: "Round of 16", matches: r16 },
    { name: "Quarter-finals", matches: qf },
    { name: "Semi-finals", matches: sf },
    { name: "Final", matches: [final] },
  ];
}

describe("Bracket", () => {
  it("says every match, with the winner, and pages through the rounds", async () => {
    const onRoundChange = vi.fn();
    const { container } = still(<Bracket label="Cup" rounds={draw()} onRoundChange={onRoundChange} />);
    const bracket = screen.getByRole("group", { name: "Cup" });
    const r16 = within(bracket).getByRole("list", { name: "Round of 16" });
    expect(within(r16).getAllByRole("listitem")).toHaveLength(8);
    expect(within(r16).getAllByRole("listitem")[0].textContent).toContain("Round of 16: Ash 2 and Birch 1, Ash won");
    // Rounds outside the columns shown are hidden until paged to.
    expect(within(bracket).queryByRole("list", { name: "Final" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Previous round" })).toBeNull();
    const next = screen.getByRole("button", { name: "Next round" });
    await focus(next);
    await click(next);
    expect(onRoundChange).toHaveBeenLastCalledWith(1);
    expect(container.textContent).toContain("Showing Quarter-finals, Semi-finals, and Final");
    // The last page hides Next, so focus moves to Previous rather than falling to the page.
    expect(screen.queryByRole("button", { name: "Next round" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Previous round" }));
    expect(r16.getAttribute("aria-hidden")).toBe("true");
    expect(within(bracket).getByRole("list", { name: "Final" }).textContent).toContain("Final: Elm versus Moss, Sat, 12 Dec, 19:45");
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled round and shows the third-place match", () => {
    const third = match("third", "Iris", "Cedar", 1, 2);
    still(<Bracket label="Cup" rounds={draw()} round={1} thirdPlace={third} />);
    expect(screen.getByRole("button", { name: "Previous round" })).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Third place play-off" })).getByRole("listitem").textContent).toContain("Iris 1 and Cedar 2, Cedar won");
  });

  it("draws the radial layout as a wheel you walk by keyboard", async () => {
    const rounds = draw();
    rounds[3].matches[0] = { ...match("final", "Ash", "Moss", 2, 0) };
    const { container } = still(<Bracket label="Cup" rounds={rounds} layout="radial" />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Cup, won by Ash");
    const marks = within(screen.getByRole("group", { name: "Cup: matches" })).getAllByRole("button");
    // The final, 2 + 4 + 8 matches on the rings, and 16 teams on the rim.
    expect(marks).toHaveLength(31);
    const hub = marks.find((m) => m.tabIndex === 0)!;
    expect(hub.getAttribute("aria-label")).toBe("Final: Ash 2 and Moss 0, Ash won");
    await focus(hub);
    await press("ArrowDown");
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Semi-finals: /);
    await press("ArrowDown");
    await press("ArrowDown");
    await press("ArrowDown");
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^(Ash|Birch), Round of 16$/);
    await press("ArrowRight");
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/, Round of 16$/);
    await press("ArrowUp");
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Round of 16: /);
    await click(document.activeElement!);
    expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true");
    await press("Escape");
    expect(document.activeElement?.getAttribute("aria-pressed")).toBe("false");
    await press("Home");
    expect(document.activeElement).toBe(hub);
    // Every result is listed too, the final first.
    expect(within(container.querySelector(".sr-only")!).getAllByRole("list").map((l) => l.getAttribute("aria-label"))).toEqual(["Final", "Semi-finals", "Quarter-finals", "Round of 16"]);
    expect(await violations(container)).toEqual([]);
  });

  it("says when there are no matches", () => {
    still(<Bracket label="Cup" rounds={[]} />);
    expect(screen.getByText("No matches yet")).toBeTruthy();
  });
});

describe("Seat map", () => {
  const layout = {
    columns: ["A", "B", "", "C", "D"],
    sections: [
      { from: 1, to: 2, type: "premium" as const, price: 50 },
      { from: 3, to: 4 },
    ],
    exitRows: [3],
  };
  const passengers = [
    { id: "p1", name: "Ana Lima" },
    { id: "p2", name: "Ben Ode" },
  ];

  it("is one grid with a roving tab stop and arrow keys across the aisle", async () => {
    const { container } = still(<SeatMap label="Seats" layout={layout} passengers={passengers} taken={["1A"]} />);
    const grid = screen.getByRole("grid", { name: "Seats" });
    expect(within(grid).getAllByRole("row")).toHaveLength(5);
    expect(within(grid).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["A", "B", "Row", "C", "D"]);
    const seats = within(grid).getAllByRole("button");
    expect(seats).toHaveLength(16);
    const stop = seats.filter((s) => s.tabIndex === 0);
    expect(stop.map((s) => s.getAttribute("aria-label"))).toEqual(["Seat 1B, aisle, premium, $50, available"]);
    expect(screen.getByRole("button", { name: "Seat 1A, window, premium, $50, taken" }).getAttribute("aria-disabled")).toBe("true");
    await focus(stop[0]);
    const at = () => document.activeElement?.getAttribute("data-seat");
    await press("ArrowRight");
    expect(at()).toBe("1C");
    await press("ArrowDown");
    expect(at()).toBe("2C");
    await press("End");
    expect(at()).toBe("2D");
    await press("Home");
    expect(at()).toBe("2A");
    await press("End", document.activeElement!, { ctrlKey: true });
    expect(at()).toBe("4D");
    expect(screen.getByRole("button", { name: "Seat 4D, window, standard, included, available" }).tabIndex).toBe(0);
    await press("PageUp");
    expect(at()).toBe("1D");
    expect(await violations(container)).toEqual([]);
  });

  it("seats each passenger in turn, switches to a seat's holder, and clears", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<SeatMap label="Seats" layout={layout} passengers={passengers} taken={["1A"]} onValueChange={onValueChange} />);
    const list = within(screen.getByRole("list", { name: "Passengers" }));
    const ana = list.getByRole("button", { name: /^Ana Lima/ });
    const ben = list.getByRole("button", { name: /^Ben Ode/ });
    expect(ana.getAttribute("aria-pressed")).toBe("true");
    await click(screen.getByRole("button", { name: /^Seat 1B,/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({ p1: "1B" });
    expect(container.textContent).toContain("Seat 1B selected for Ana Lima");
    expect(screen.getByRole("button", { name: "Seat 1B, aisle, premium, $50, selected for Ana Lima" }).closest("[role=gridcell]")?.getAttribute("aria-selected")).toBe("true");
    expect(ben.getAttribute("aria-pressed")).toBe("true");
    // A taken seat says so and changes nothing.
    await click(screen.getByRole("button", { name: /^Seat 1A,/ }));
    expect(container.textContent).toContain("Seat 1A is taken");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await click(screen.getByRole("button", { name: /^Seat 3D,/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({ p1: "1B", p2: "3D" });
    // With everyone seated, Ben stays the one being seated; his seat shows in the list with the total.
    expect(ben.getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("Total$50");
    // Picking someone else's seat switches to them; picking your own gives it up.
    await click(screen.getByRole("button", { name: /^Seat 1B,/ }));
    expect(ana.getAttribute("aria-pressed")).toBe("true");
    await click(screen.getByRole("button", { name: /^Seat 1B,/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({ p1: null, p2: "3D" });
    expect(container.textContent).toContain("Seat removed for Ana Lima");
    await click(list.getByRole("button", { name: "Remove seat for Ben Ode" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ p1: null, p2: null });
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled selection and passenger", async () => {
    const onPassengerChange = vi.fn();
    still(<SeatMap label="Seats" layout={layout} passengers={passengers} value={{ p1: "2B", p2: null }} passenger="p2" onPassengerChange={onPassengerChange} currency="EUR" locale="en-IE" />);
    const list = within(screen.getByRole("list", { name: "Passengers" }));
    expect(list.getByRole("button", { name: /^Ben Ode/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Seat 2B, aisle, premium, €50, selected for Ana Lima" })).toBeTruthy();
    await click(list.getByRole("button", { name: /^Ana Lima/ }));
    expect(onPassengerChange).toHaveBeenLastCalledWith("p1");
    // Still controlled: Ben stays pressed until the caller changes `passenger`.
    expect(list.getByRole("button", { name: /^Ben Ode/ }).getAttribute("aria-pressed")).toBe("true");
  });

  it("is a single-seat picker with one passenger", () => {
    still(<SeatMap label="Seats" layout={layout} passengers={[passengers[0]]} />);
    expect(within(screen.getByRole("list", { name: "Passengers" })).queryAllByRole("button")).toHaveLength(0);
  });
});

describe("Flow charts' own words come from labels", () => {
  it("Composition chart: the legend's heading and group, and the tooltip for a period with missing data", () => {
    const series = [
      { name: "Web", values: [1, 3, 1] },
      { name: "Laden", values: [1, null, 3] },
    ];
    const labels = { latest: "Zuletzt · {category}", parts: "{name}: Anteile", noComplete: "Für diesen Zeitraum fehlen Daten" };
    const { container, rerender } = still(<CompositionChart label="Mix" categories={["Jan", "Feb", "Mär"]} series={series} labels={labels} />);
    expect(screen.getByRole("group", { name: "Mix: Anteile" })).toBeTruthy();
    expect(container.textContent).toContain("Zuletzt · Mär");
    rerender(
      <MotionConfig reducedMotion="always">
        <CompositionChart label="Mix" categories={["Jan", "Feb", "Mär"]} series={series} active={1} labels={labels} />
      </MotionConfig>,
    );
    expect(container.textContent).toContain("Für diesen Zeitraum fehlen Daten");
  });

  it("Status bar: the legend's name", () => {
    still(<StatusBar label="API" data={[{ label: "7. Dez.", status: "operational" }]} labels={{ statuses: "{name}: Zustände" }} />);
    expect(screen.getByRole("list", { name: "API: Zustände" })).toBeTruthy();
  });
});
