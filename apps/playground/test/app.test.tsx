// The playground as a whole: the pages a reader moves between (the overview, a category, a component, the tokens and
// the page with everything), the search and the filter that lead to them, the header's theme toggle and token dials
// reaching <html>, and axe on each kind of page. Problems between demos, such as duplicate ids, only show up on the
// page with everything.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { CATEGORIES, THEMES } from "../src/demos";
import { violations } from "./axe";

const errors: string[] = [];
beforeEach(() => {
  errors.length = 0;
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
  localStorage.clear();
  history.replaceState(null, "", "/");
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
});
afterEach(() => vi.restoreAllMocks());

const demos = THEMES[0]!.demos;
const withDemos = CATEGORIES.filter((c) => demos.some((d) => d.category === c.id));

/** Moves to a page the way a link does: the address changes, then the window hears about it. */
async function go(hash: string) {
  await act(async () => {
    history.pushState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

const heading = () => screen.getByRole("heading", { level: 1 });

describe("the overview", () => {
  it("shows every category on a card, with a link to the category and to each of its components", () => {
    render(<App />);
    expect(heading().textContent).toBe("Every component, by what it's for");
    expect(document.title).toBe("Kiln · Porcelain");
    const section = screen.getByRole("region", { name: "Categories" });
    for (const category of withDemos) {
      expect(within(section).getByRole("link", { name: category.label }).getAttribute("href")).toBe(`#/${category.id}`);
      const list = within(section).getByRole("list", { name: `${category.label} components` });
      const names = within(list)
        .getAllByRole("link")
        .map((link) => link.textContent);
      expect(names).toEqual(demos.filter((d) => d.category === category.id).map((d) => d.name));
    }
    expect(errors).toEqual([]);
  });

  it("filters the cards by a component's name, summary or search words", async () => {
    render(<App />);
    const filter = screen.getByRole("combobox", { name: "Filter components" });
    await act(async () => {
      fireEvent.change(filter, { target: { value: "upload" } });
    });
    await waitFor(() => expect(screen.getByText("2 matches in 1 category")).toBeTruthy());
    const section = screen.getByRole("region", { name: "Categories" });
    expect(within(section).getAllByRole("link", { name: /File dropzone/ })).toHaveLength(1);
    expect(within(section).getAllByRole("link", { name: /Attachment upload/ })).toHaveLength(1);
    expect(within(section).queryByRole("link", { name: "Charts" })).toBeNull();

    await act(async () => {
      fireEvent.change(filter, { target: { value: "zzzz" } });
    });
    await waitFor(() => expect(screen.getByRole("heading", { name: "Nothing matches that" })).toBeTruthy());
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear the filter" }));
    });
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Categories" })).getByRole("link", { name: "Charts" })).toBeTruthy());
  });

  it("passes axe, live covers included (WCAG 2.2 A and AA)", async () => {
    const { container } = render(<App />);
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

describe("moving between pages", () => {
  it("follows the address, gives each page its title and puts focus on its heading", async () => {
    render(<App />);
    await go("#/charts");
    expect(heading().textContent).toBe("Charts");
    expect(document.activeElement).toBe(heading());
    expect(document.title).toBe("Charts · Kiln");
    const charts = demos.filter((d) => d.category === "charts");
    for (const demo of charts) expect(document.getElementById(`charts-${demo.slug}`), demo.slug).not.toBeNull();
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeTruthy();

    await go("#/charts/line-chart");
    expect(heading().textContent).toContain("Line chart");
    expect(document.activeElement).toBe(heading());
    expect(document.title).toBe("Line chart · Charts · Kiln");
    // The example and the API come from the component's catalog page, which loads on demand.
    expect(await screen.findByText('import { LineChart } from "@kiln/ui/porcelain";')).toBeTruthy();
    const props = await screen.findByRole("table", { name: "Props of LineChart" });
    expect(within(props).getByRole("rowheader", { name: /^categories/ })).toBeTruthy();
    expect(within(props).getByRole("rowheader", { name: /^curve/ }).closest("tr")!.textContent).toContain('"smooth"');
    expect(screen.getByRole("link", { name: /packages\/kiln\/src\/themes\/porcelain\/components\/charts\/line-chart\.tsx/ }).getAttribute("href")).toBe(
      "https://github.com/viral-sangani/kiln/blob/main/packages/kiln/src/themes/porcelain/components/charts/line-chart.tsx",
    );

    // A demo's placeholder link ("#inbox") is not a page: the page stays.
    await go("#inbox");
    expect(heading().textContent).toContain("Line chart");
    // Back to the start.
    await go("#/");
    expect(heading().textContent).toBe("Every component, by what it's for");
    expect(errors).toEqual([]);
  });

  it("shows a component's example code on request", async () => {
    history.replaceState(null, "", "#/actions/button");
    render(<App />);
    await screen.findByText('import { Button } from "@kiln/ui/porcelain";');
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: "Code" }));
    });
    expect(screen.getByText("button-demo.tsx")).toBeTruthy();
    expect(document.body.textContent).toContain("export default function ButtonDemo()");
  });

  it("lands old anchors on their page and gives them the page's own address", () => {
    history.replaceState(null, "", "/#overlays-popover");
    render(<App />);
    expect(heading().textContent).toContain("Popover");
    expect(location.hash).toBe("#/overlays/popover");
  });

  it("opens a component from the search, which / opens", async () => {
    render(<App />);
    await act(async () => {
      fireEvent.keyDown(document.body, { key: "/" });
    });
    const dialog = await screen.findByRole("dialog", { name: "Search components" });
    const field = within(dialog).getByRole("combobox");
    await act(async () => {
      fireEvent.change(field, { target: { value: "gauge" } });
    });
    await act(async () => {
      fireEvent.keyDown(field, { key: "Enter" });
    });
    await waitFor(() => expect(location.hash).toBe("#/charts/gauge"));
    await waitFor(() => expect(heading().textContent).toContain("Gauge"));
  });

  it("passes axe on a component page with its API loaded", async () => {
    history.replaceState(null, "", "#/choice/segmented-control");
    const { container } = render(<App />);
    await screen.findByRole("table", { name: "Props of SegmentedControl" });
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

describe("the page with everything", () => {
  it("renders every section, and the theme and dials reach <html>", async () => {
    history.replaceState(null, "", "#/all");
    render(<App />);
    for (const id of ["tokens", ...CATEGORIES.map((c) => c.id)]) expect(document.getElementById(id), id).not.toBeNull();
    for (const demo of demos) expect(document.getElementById(`${demo.category}-${demo.slug}`), demo.slug).not.toBeNull();

    // Testing Library counts every <header> as a banner (each demo tile has one), so find the page header from
    // its one-of-a-kind dials button. Its theme toggle is not the Theme toggle demo's.
    const tune = screen.getByRole("button", { name: "Tune the tokens" });
    const header = tune.closest("header");
    expect(header).not.toBeNull();
    await act(async () => {
      fireEvent.click(within(header!).getByRole("radio", { name: "Dark" }));
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("kiln-theme")).toBe("dark");

    await act(async () => {
      fireEvent.click(tune);
    });
    const dialog = await screen.findByRole("dialog", { name: "Tune the tokens" });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("radio", { name: "Teal" }));
    });
    expect(document.documentElement.style.getPropertyValue("--kiln-signal-hue")).toBe("190");
    expect(localStorage.getItem("kiln-hue")).toBe("190");
    expect(errors).toEqual([]);
  });

  it("passes axe as one page (WCAG 2.2 A and AA)", async () => {
    history.replaceState(null, "", "#/all");
    const { container } = render(<App />);
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});
