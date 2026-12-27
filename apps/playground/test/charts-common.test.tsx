// What every chart shares: a caller's ref and native props reach the root without taking over the chart's own use of
// it. Each chart gets small, valid data here; the family files test what each one does with it.
import { act, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MotionConfig } from "motion/react";
import { createRef, type ComponentType, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as kiln from "@kilnui/react/porcelain";

const days = Array.from({ length: 21 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, count: (i * 7) % 5 }));
const months = ["Jan", "Feb", "Mar", "Apr"];

/** Every chart with data that draws something. */
export const CHARTS: Record<string, Record<string, unknown>> = {
  BarChart: { categories: months, series: [{ name: "Rain", values: [52, 40, 61, 38] }] },
  BrushChart: { categories: months, series: [{ name: "Level", values: [2.1, 2.4, 1.9, 2.8] }] },
  BumpChart: { categories: months, series: [{ name: "Avon", ranks: [1, 2, 1, 1] }, { name: "Severn", ranks: [2, 1, 2, 2] }] },
  CompareBars: { title: "Rain", categories: ["Mon", "Tue", "Wed"], periods: [{ id: "a", label: "This week", values: [3, 5, null] }, { id: "b", label: "Last week", values: [2, 4, 6] }] },
  CompositionChart: { categories: months, series: [{ name: "Wind", values: [3, 4, 5, 4] }, { name: "Hydro", values: [2, 2, 3, 3] }] },
  ContributionChart: { days, end: "2026-11-21", weeks: 4 },
  FunnelChart: { stages: [{ label: "Booked", value: 100 }, { label: "Boarded", value: 80 }] },
  Gauge: { value: 72, label: "River level" },
  HourHeatmap: { points: [{ time: "2026-11-20T08:00", value: 4 }, { time: "2026-11-21T09:30", value: 2 }], now: "2026-11-21T12:00" },
  LineChart: { categories: months, series: [{ name: "Tide", values: [1.2, 3.4, 2.2, 4.1] }] },
  LinkGraph: { nodes: [{ id: "a", label: "Bristol" }, { id: "b", label: "Bath" }], links: [{ source: "a", target: "b" }] },
  PieChart: { slices: [{ label: "Rain", value: 3 }, { label: "Snow", value: 1 }] },
  PixelChart: { categories: months, series: [{ name: "Trains", values: [12, 30, 22, 18] }] },
  Ridgeline: { series: [{ name: "Jan", values: [1, 2, 2, 3, 4] }, { name: "Feb", values: [2, 3, 3, 4, 5] }] },
  RingStats: { rings: [{ label: "Runs", value: 3, goal: 5 }] },
  SankeyChart: { nodes: [{ id: "a", label: "Rain" }, { id: "b", label: "River" }], links: [{ source: "a", target: "b", value: 10 }] },
  SlopeChart: { categories: ["2025", "2026"], series: [{ name: "Avon", values: [3, 5] }, { name: "Wye", values: [4, 2] }] },
  SparklineChart: { values: [1, 3, 2, 5], label: "Tide" },
  StatusBar: { data: [{ label: "Mon", status: "up" }, { label: "Tue", status: "down" }], statuses: [{ id: "up", label: "On time" }, { id: "down", label: "Late" }] },
  Streamgraph: { categories: months, series: [{ name: "Wind", values: [3, 4, 5, 4] }, { name: "Hydro", values: [2, 2, 3, 3] }] },
  Treemap: { items: [{ label: "Avon", value: 4 }, { label: "Wye", value: 2 }] },
  WaffleChart: { slices: [{ label: "Rain", value: 3 }, { label: "Snow", value: 1 }] },
};

/** Lets effects and zero-length animations finish, as a browser would within a frame or two. */
const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 40)));
const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
/** What a reader gets from a chart: its text and the size of each drawing. */
const seen = (el: Element) => ({ text: el.textContent, drawings: [...el.querySelectorAll("svg")].map((svg) => svg.getAttribute("width")) });
const component = (name: string) => (kiln as unknown as Record<string, ComponentType<Record<string, unknown>>>)[name];

// Observers that answer at once, as a browser does: every box is 480 px wide and on screen. A chart that measures or
// waits to be seen must be watching its own element, or it stays at its fallback width and never draws in.
let watched: Element[] = [];
const saved = { ResizeObserver: globalThis.ResizeObserver, IntersectionObserver: globalThis.IntersectionObserver };
beforeEach(() => {
  watched = [];
  class Resize {
    constructor(private cb: ResizeObserverCallback) {}
    observe(el: Element) {
      watched.push(el);
      this.cb([{ target: el, contentRect: { width: 480, height: 240 } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve() {}
    disconnect() {}
  }
  class Intersection {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) {
      watched.push(el);
      this.cb([{ target: el, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  globalThis.ResizeObserver = Resize as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver = Intersection as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  globalThis.ResizeObserver = saved.ResizeObserver;
  globalThis.IntersectionObserver = saved.IntersectionObserver;
});

describe("Every chart", () => {
  it.each(Object.keys(CHARTS))("%s hands its root to a caller's ref and still measures itself", async (name) => {
    const Chart = component(name);
    expect(Chart, `${name} is exported`).toBeTypeOf("function");
    const plain = still(<Chart {...CHARTS[name]} />);
    await settle();
    const html = seen(plain.container);
    const alone = watched.length;
    plain.unmount();
    watched = [];

    const ref = createRef<HTMLDivElement>();
    const withRef = still(<Chart {...CHARTS[name]} ref={ref} />);
    await settle();
    expect(ref.current).toBe(withRef.container.firstElementChild);
    expect(watched.length).toBe(alone);
    expect(seen(withRef.container)).toEqual(html);
  });

  it.each(Object.keys(CHARTS))("%s passes id, style, data and aria attributes and handlers to its root", (name) => {
    const Chart = component(name);
    let pressed = "";
    const { container } = still(
      <Chart {...CHARTS[name]} id="chart" style={{ marginTop: 3 }} data-river="avon" aria-describedby="note" onKeyDown={(e: { key: string }) => (pressed = e.key)} className="extra" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.id).toBe("chart");
    expect(root.style.marginTop).toBe("3px");
    expect(root.dataset.river).toBe("avon");
    expect(root.getAttribute("aria-describedby")).toBe("note");
    expect(root.className).toMatch(/extra$/);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true }));
    expect(pressed).toBe("x");
  });

  it.each(Object.keys(CHARTS))("%s writes the same page on a server as in a browser", (name) => {
    const Chart = component(name);
    const html = renderToString(<Chart {...CHARTS[name]} />);
    // Browsers and Node disagree in the last digits of long decimals, and about the spaces Intl puts in dates.
    const long = [...html.matchAll(/ ([\w:-]+)="[^"]*?\d\.\d{5,}[^"]*"/g)].map((m) => `${m[1]}: ${m[0].slice(0, 70)}`);
    expect(long).toEqual([]);
    expect(html).not.toMatch(/[\u2009\u202F]/);
  });
});

/** The exported English defaults of a chart's `labels`, e.g. `lineChartLabels` for LineChart. */
const defaultsOf = (name: string) => (kiln as unknown as Record<string, Record<string, string> | undefined>)[`${name[0].toLowerCase()}${name.slice(1)}Labels`];
/** The plain words of a template, without its `{blanks}`, long enough not to turn up in the data by chance. */
const wordsOf = (template: string) =>
  template
    .split(/\{\w+\}/)
    .map((w) => w.trim().replace(/^[.,;:·]+|[.,;:·]+$/g, "").trim())
    .filter((w) => w.length >= 5 && /[a-z]{3}/i.test(w));

describe("Every chart's words and numbers", () => {
  it.each(Object.keys(CHARTS).filter((name) => name !== "BumpChart"))("%s writes its numbers in the locale it is given", (name) => {
    const Chart = component(name);
    const html = renderToString(<Chart {...CHARTS[name]} locale="ar-EG" />);
    expect(html).toMatch(/[\u0660-\u0669]/);
  });

  it.each(Object.keys(CHARTS))("%s takes every word it writes from `labels`", (name) => {
    const Chart = component(name);
    const defaults = defaultsOf(name);
    expect(defaults, `${name} exports its labels`).toBeTypeOf("object");
    // Words only, not class names such as an icon's "lucide-table-2".
    const words = (html: string) => html.replace(/ class="[^"]*"/g, "");
    const plain = words(renderToString(<Chart {...CHARTS[name]} />));
    const replaced = words(renderToString(<Chart {...CHARTS[name]} labels={Object.fromEntries(Object.keys(defaults!).map((k, i) => [k, `«${i}»`]))} />));
    const shown = Object.values(defaults!).flatMap(wordsOf).filter((w) => plain.includes(w));
    // Gauge names only a target, and Ring stats only a goal met, which this data has neither of.
    if (name !== "Gauge" && name !== "RingStats") expect(shown.length, `${name} shows some of its words by default`).toBeGreaterThan(0);
    expect(shown.filter((w) => replaced.includes(w))).toEqual([]);
  });
});
