// The playground as a whole: the home page, its "Copy prompt" hero with the themes, the catalog and the install
// steps below it, the pages a reader moves between (a category, a component, the tokens, a missing address), the search
// and the menu that lead to them, a component's page with its one live preview, its original to compare with, its import
// line and props, and axe on each kind of page. The registry of original libraries is a fixture here, so these
// don't depend on which originals exist; originals.test.tsx covers the real one. /all is a tooling page (pnpm shoot
// uses it): problems between demos, such as duplicate ids, only show up there.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORIES, THEMES } from "../src/demos";
import { packRows } from "../src/gallery/DemoTile";
import { setMode } from "../src/gallery/mode";
import { nearestDemos } from "../src/gallery/NotFoundPage";
import { installSteps } from "../src/install";
import { kilnPrompt } from "../src/prompt";
import { BETWEEN_PARTS, violations } from "./axe";
import { go, open } from "./site";

vi.mock("../src/originals", () => {
  /** Stands in for an original component: says its mode, and keeps a count so a remount shows. */
  const fixture = (name: string) =>
    function Fixture({ dark }: { dark: boolean }) {
      const [presses, setPresses] = useState(0);
      return (
        <button type="button" onClick={() => setPresses((n) => n + 1)}>
          {name} fixture, {dark ? "dark" : "light"}, pressed {presses}
        </button>
      );
    };
  const Broken = () => {
    throw new Error("fixture preview that throws");
  };
  const found: Record<string, unknown[]> = {
    button: [
      { id: "uistacks", label: "UI Stacks", Preview: fixture("UI Stacks") },
      { id: "panelo", label: "Panelo", Preview: fixture("Panelo") },
    ],
    "icon-button": [{ id: "uistacks", label: "UI Stacks", Preview: Broken }],
  };
  const none: unknown[] = [];
  return { useOriginals: (slug: string) => found[slug] ?? none };
});

// A component that changed its name, as packages/kiln/renamed.json lists one.
vi.mock("../../../packages/kiln/renamed.json", () => ({
  default: [{ from: "actions/press-button", name: "PressButton", to: "actions/button", how: "Use <Button>." }],
}));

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
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const theme = THEMES[0]!;
const demos = theme.demos;
const withDemos = CATEGORIES.filter((c) => demos.some((d) => d.category === c.id));

async function press(element: Element) {
  await act(async () => {
    fireEvent.click(element);
  });
}

async function type(field: Element, value: string) {
  await act(async () => {
    fireEvent.change(field, { target: { value } });
  });
}

const heading = () => screen.getByRole("heading", { level: 1 });
const preview = () => screen.getByRole("region", { name: "Preview" });
const isDark = () => document.documentElement.classList.contains("dark");

const HERO = "React components and blocks";
const catalogHeading = () => screen.getByRole("heading", { level: 2, name: "Components" });
const catalog = () => screen.getByRole("region", { name: "Components" });
const copyPrompt = (name = theme.meta.name) => screen.getByRole("button", { name: `Copy ${name} prompt` });
/** The site header; some blocks have a header of their own. */
const header = () => screen.getAllByRole("banner")[0]!;
const picker = (parent: HTMLElement) => within(parent).getByRole<HTMLSelectElement>("combobox", { name: "Theme" });
/** A radio group inside the component page's preview, apart from the header's. */
const inPreview = (group: string, name: string) => within(within(preview()).getByRole("radiogroup", { name: group })).getByRole("radio", { name });
const checkedInPreview = (group: string, name: string) => inPreview(group, name).getAttribute("aria-checked") === "true";

describe("the home page", () => {
  it("offers the public SDK and the private Studio on this origin", async () => {
    const { container } = await open("/");
    expect(screen.getByRole("link", { name: "UI SDK" }).getAttribute("href")).toBe("/sdk");
    expect(screen.getByRole("link", { name: "Studio" }).getAttribute("href")).toBe("/studio/");
    expect(await violations(container)).toEqual([]);
    await act(async () => setMode("dark"));
    expect(await violations(container)).toEqual([]);
  });
});

describe("the SDK overview", () => {
  it("opens on the Copy prompt hero with every theme, then the catalog and the install steps, and no footer", async () => {
    await open("/sdk");
    expect(heading().textContent).toBe(HERO);
    expect(document.title).toBe("Kiln: UI your coding agent can find");
    const hero = screen.getByRole("region", { name: HERO });
    expect(within(hero).getAllByRole("button")).toEqual([copyPrompt()]);
    expect(hero.textContent).not.toContain(theme.meta.summary);
    // The themes, each a way to the site in that theme, the chosen one marked.
    const themes = within(hero).getByRole("navigation", { name: "Theme" });
    for (const t of THEMES) {
      const link = within(themes).getByRole("link", { name: new RegExp(`^${t.meta.name}`) });
      expect(link.getAttribute("href")).toBe(t === theme ? "/sdk" : `/${t.id}`);
      expect(link.getAttribute("aria-current")).toBe(t === theme ? "page" : null);
    }
    // Each shows the same small interface, in its own theme, out of the way of assistive tech and the keyboard.
    for (const t of THEMES) {
      const sample = themes.querySelector(`[data-kiln-stage="${t.id}"]`)!;
      expect(sample.getAttribute("aria-hidden")).toBe("true");
      expect(sample.hasAttribute("inert")).toBe(true);
    }
    // The header: home, the sections, search, GitHub, the theme and the mode.
    expect(within(header()).getByRole("link", { name: "Kiln home" }).getAttribute("href")).toBe("/");
    expect(within(header()).getByRole("link", { name: "Components" }).getAttribute("href")).toBe("/components");
    expect(within(header()).getByRole("link", { name: "Blocks" }).getAttribute("href")).toBe("/blocks");
    expect(within(header()).getByRole("button", { name: "Search components" })).toBeTruthy();
    expect(within(header()).getByRole("link", { name: /GitHub/ }).getAttribute("href")).toBe("https://github.com/viral-sangani/kiln");
    expect(picker(header()).value).toBe(theme.id);
    expect(within(header()).getByRole("radiogroup", { name: "Mode" })).toBeTruthy();
    // One search: the header's. The catalog follows the hero, then how to add Kiln by hand.
    expect(screen.getAllByRole("combobox")).toEqual([picker(header())]);
    expect(hero.compareDocumentPosition(catalogHeading()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const install = screen.getByRole("region", { name: "Install Kiln" });
    for (const step of installSteps(theme)) {
      expect(install.textContent).toContain(step.command);
      expect(within(install).getByRole("button", { name: `Copy: ${step.label}` })).toBeTruthy();
    }
    expect(screen.queryByRole("contentinfo")).toBeNull();
    expect(document.body.textContent).not.toMatch(/Ported components adapted from|MIT licensed/);
    expect(errors).toEqual([]);
  });

  it("is the same page in Liquid Glass, with Glass chosen, its covers and its install steps", async () => {
    await open("/glass/");
    expect(heading().textContent).toBe(HERO);
    const themes = screen.getByRole("navigation", { name: "Theme" });
    expect(within(themes).getByRole("link", { name: /^Liquid Glass/ }).getAttribute("aria-current")).toBe("page");
    expect(copyPrompt("Liquid Glass")).toBeTruthy();
    // The covers wear the chosen theme.
    const covers = catalog().querySelectorAll("[data-kiln-stage]");
    expect(covers.length).toBeGreaterThan(0);
    for (const cover of covers) expect(cover.getAttribute("data-kiln-stage")).toBe("glass");
    expect(screen.getByRole("region", { name: "Install Kiln" }).textContent).toContain("install glass");
  });

  it("keeps the page when the hero moves the site to the other theme", async () => {
    await open("/sdk");
    const hero = screen.getByRole("region", { name: HERO });
    await go("/glass");
    expect(screen.getByRole("region", { name: HERO })).toBe(hero);
    expect(copyPrompt("Liquid Glass")).toBeTruthy();
  });

  it("jumps to the catalog from the header's Components link, and back to the top from the logo", async () => {
    const scrolled: Element[] = [];
    vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      scrolled.push(this);
    });
    await open("/sdk");
    await go("/components");
    expect(document.title).toBe("Components · Kiln");
    expect(heading().textContent).toBe(HERO);
    expect(document.activeElement).toBe(catalogHeading());
    expect(scrolled).toContain(catalogHeading());

    await go("/sdk");
    expect(document.title).toBe("Kiln: UI your coding agent can find");
    expect(document.activeElement).toBe(heading());
  });

  it("passes axe in Light and Dark (WCAG 2.2 A and AA)", async () => {
    const { container } = await open("/sdk");
    expect(await violations(container)).toEqual([]);
    await act(async () => setMode("dark"));
    expect(await violations(container)).toEqual([]);
  }, 180_000);
});

describe("the catalog (/components)", () => {
  it("lands a shared link on the catalog, and lists each category once, with its count and a link", async () => {
    await open("/components");
    expect(document.title).toBe("Components · Kiln");
    expect(document.activeElement).toBe(catalogHeading());
    expect(catalog().textContent).not.toContain("categories, shown in");

    const links = within(catalog()).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(withDemos.map((c) => [c.label, `/${c.id}`]));
    for (const category of withDemos) {
      const count = demos.filter((d) => d.category === category.id).length;
      const card = within(catalog()).getByRole("link", { name: category.label }).closest("li")!;
      expect(card.textContent, category.id).toContain(`${count} ${category.id === "blocks" ? "block" : "component"}${count === 1 ? "" : "s"}`);
    }
    expect(errors).toEqual([]);
  });

  it("passes axe, live covers included (WCAG 2.2 A and AA)", async () => {
    const { container } = await open("/components");
    expect(await violations(container)).toEqual([]);
  }, 180_000);
});

describe("copying the prompt", () => {
  const announced = () => screen.getAllByRole("status").map((s) => s.textContent);

  it("puts the whole prompt on the clipboard and says so, then goes back to offering it", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    await open("/sdk");
    vi.useFakeTimers();
    await press(copyPrompt());
    expect(writeText).toHaveBeenCalledExactlyOnceWith(kilnPrompt(theme));
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
    expect(announced()).toContain("Prompt copied to the clipboard");

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(copyPrompt()).toBeTruthy();
    expect(announced()).not.toContain("Prompt copied to the clipboard");
  });

  describe("when the clipboard API refuses", () => {
    afterEach(() => {
      Reflect.deleteProperty(document, "execCommand");
    });

    it.each([
      { works: true, button: "Copied", message: "Prompt copied to the clipboard" },
      { works: false, button: "Copy Porcelain prompt", message: "Couldn’t copy. Check clipboard permissions." },
    ])("falls back to a text area (copy works: $works) and reports the outcome", async ({ works, button, message }) => {
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
      let selected = "";
      const execCommand = vi.fn(() => {
        selected = document.querySelector<HTMLTextAreaElement>("textarea[readonly]")?.value ?? "";
        return works;
      });
      Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
      await open("/sdk");
      await press(copyPrompt());
      expect(execCommand).toHaveBeenCalledWith("copy");
      expect(selected).toBe(kilnPrompt(theme));
      expect(screen.getByRole("button", { name: button })).toBeTruthy();
      expect(announced()).toContain(message);
      expect(document.querySelector("textarea[readonly]")).toBeNull();
    });
  });

  it.each(THEMES.map((t) => [t.meta.name, t] as const))("hands over a %s prompt that installs from the repository's releases, never from the registry", (_, t) => {
    const prompt = kilnPrompt(t);
    expect(prompt).toContain("https://github.com/viral-sangani/kiln");
    expect(prompt).toContain(`releases/latest/download/kiln-ui.tgz install ${t.id}`);
    expect(prompt).toContain("never run a bare `npx kiln`");
    // Every other mention of npx names the project's own copy.
    expect(prompt.replaceAll("never run a bare `npx kiln`", "")).not.toMatch(/npx kiln/);
    // Imports and catalog pages are the theme's own, and every theme is named so the agent knows the choice.
    expect(prompt).toContain(`\`@kilnui/react/${t.id}\``);
    expect(prompt).toContain(`\`@kilnui/react/${t.id}/blocks\``);
    expect(prompt).toContain(`catalog/${t.id}/<slug>.md`);
    for (const other of THEMES.filter((o) => o.id !== t.id)) {
      expect(prompt).not.toContain(`@kilnui/react/${other.id}\``);
      expect(prompt).not.toContain(`catalog/${other.id}/`);
      expect(prompt).not.toContain(`install ${other.id}`);
    }
    for (const any of THEMES) expect(prompt).toContain(any.meta.name);
  });
});

describe("moving between pages", () => {
  it("follows the address, gives each page its title and puts focus on its heading", async () => {
    await open("/sdk");
    await go("/charts");
    expect(heading().textContent).toBe("Charts");
    expect(document.activeElement).toBe(heading());
    expect(document.title).toBe("Charts · Kiln");
    const charts = demos.filter((d) => d.category === "charts");
    for (const demo of charts) expect(document.getElementById(`charts-${demo.slug}`), demo.slug).not.toBeNull();
    const nav = screen.getByRole("navigation", { name: "Categories" });
    expect(within(nav).getByRole("link", { name: /^Charts/ }).getAttribute("aria-current")).toBe("page");

    await go("/charts/line-chart");
    expect(heading().textContent).toBe("Line chart");
    expect(document.activeElement).toBe(heading());
    expect(document.title).toBe("Line chart · Charts · Kiln");
    expect(within(nav).getByRole("link", { name: "Line chart" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: /^Charts/ }).getAttribute("aria-current")).toBeNull();

    // A demo's placeholder link ("#inbox") is not a page: the page stays.
    await go("#inbox");
    expect(heading().textContent).toBe("Line chart");
    // Back to the start.
    await go("/sdk");
    expect(heading().textContent).toBe(HERO);
    expect(errors).toEqual([]);
  });

  it.each(["/sdk", "/components", "/actions", "/actions/button", "/tokens"])("offers no way to an everything page and no token dials from %s", async (path) => {
    const { container } = await open(path);
    expect(container.querySelector('a[href="/all"]')).toBeNull();
    expect(screen.queryByRole("button", { name: "Tune the tokens" })).toBeNull();
    expect(screen.queryByRole("link", { name: /everything|all demos/i })).toBeNull();
  });

  it("keeps the summary as the preview description alongside source, import and props", async () => {
    await open("/charts/line-chart");
    const demo = demos.find((d) => d.slug === "line-chart")!;
    expect(screen.queryByText(demo.summary)).toBeNull();
    expect(preview().getAttribute("aria-description")).toBe(demo.summary);
    expect(within(screen.getByRole("main")).getByRole("link", { name: "Charts" }).getAttribute("href")).toBe("/charts");
    expect(screen.getByRole("link", { name: /^Source/ }).getAttribute("href")).toBe(
      "https://github.com/viral-sangani/kiln/blob/main/packages/kiln/src/themes/porcelain/components/charts/line-chart.tsx",
    );
    const use = await screen.findByRole("region", { name: "Import" });
    expect(use.textContent).toContain('import { LineChart } from "@kilnui/react/porcelain";');
    const props = screen.getByRole("table", { name: /Props|LineChart/ });
    const rows = within(props).getAllByRole("row").slice(1);
    expect(rows.length).toBeGreaterThan(3);
    expect(within(props).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Name", "Type", "Default", "Description"]);
    // A required prop says so.
    expect(rows.some((row) => row.textContent!.includes("required"))).toBe(true);
    expect(screen.getByRole("navigation", { name: "Charts: before and after" })).toBeTruthy();
  });

  it("copies a prompt for this component: its name, import line and catalog page", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    await open("/glass/charts/line-chart");
    await press(screen.getByRole("button", { name: "Copy agent prompt" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const prompt = writeText.mock.calls[0]![0];
    expect(prompt).toContain("Line chart");
    expect(prompt).toContain(demos.find((demo) => demo.slug === "line-chart")!.summary);
    expect(prompt).toContain("Liquid Glass");
    expect(prompt).toContain('import { LineChart } from "@kilnui/react/glass";');
    expect(prompt).toContain("https://kiln.sidemaxx.ing/catalog/glass/line-chart.md");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("shows a component's example code on request, and hides it again", async () => {
    await open("/actions/button");
    const toggle = screen.getByRole("button", { name: "Show code" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("button.tsx")).toBeNull();

    await press(toggle);
    expect(await screen.findByText("button.tsx")).toBeTruthy();
    expect(document.getElementById("example-code")!.textContent).toContain("export default function ButtonDemo()");
    const hide = screen.getByRole("button", { name: "Hide code" });
    expect(hide.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(hide.getAttribute("aria-controls")!)).not.toBeNull();

    await press(hide);
    expect(screen.queryByText("button.tsx")).toBeNull();
  });

  it("offers the nearest components for an address that names nothing, and a search", async () => {
    await open("/charts/line-chrt");
    expect(heading().textContent).toBe("Page not found");
    expect(document.title).toBe("Page not found · Kiln");
    const near = screen.getByRole("region", { name: "Did you mean" });
    expect(within(near).getAllByRole("link")[0]!.getAttribute("href")).toBe("/charts/line-chart");
    expect(within(screen.getByRole("main")).getByRole("link", { name: "Browse Charts" }).getAttribute("href")).toBe("/charts");
    await press(within(screen.getByRole("main")).getByRole("button", { name: "Search components" }));
    expect(await screen.findByRole("dialog", { name: "Search components" })).toBeTruthy();
    expect(errors).toEqual([]);
  });

  it("points a component that changed its name to the one that replaced it", async () => {
    await open("/glass/actions/press-button");
    expect(heading().textContent).toBe("PressButton has moved");
    const link = within(screen.getByRole("main")).getByRole("link", { name: /^Button/ });
    expect(link.getAttribute("href")).toBe("/glass/actions/button");
    expect(link.textContent).toContain("Use <Button>.");
  });

  it("finds near matches by spelling, by search word and inside the asked category, and nothing for gibberish", () => {
    expect(nearestDemos(theme, "/charts/linechart")[0]!.slug).toBe("line-chart");
    expect(nearestDemos(theme, "/glass/actions/buton")[0]!.slug).toBe("button");
    expect(nearestDemos(theme, "/qqqqqqqqqqqqqq")).toEqual([]);
    expect(nearestDemos(theme, "/")).toEqual([]);
  });

  it.each([
    { query: "gauge", path: "/charts/gauge", title: "Gauge" },
    { query: "tokens", path: "/tokens", title: "Tokens" },
  ])("opens $title from the search, which / opens", async ({ query, path, title }) => {
    await open("/components");
    await act(async () => {
      fireEvent.keyDown(document.body, { key: "/" });
    });
    const dialog = await screen.findByRole("dialog", { name: "Search components" });
    const field = within(dialog).getByRole("combobox");
    await type(field, query);
    await act(async () => {
      fireEvent.keyDown(field, { key: "Enter" });
    });
    await waitFor(() => expect(location.pathname).toBe(path));
    await waitFor(() => expect(heading().textContent).toBe(title));
  });

  it("keeps descriptions on the category links without adding a paragraph to each tile", async () => {
    await open("/effects");
    for (const demo of demos.filter((d) => d.category === "effects")) {
      const tile = document.getElementById(`effects-${demo.slug}`)!;
      expect(within(tile).getByRole("heading", { level: 2, name: demo.name })).toBeTruthy();
      expect(tile.textContent, demo.slug).not.toContain(demo.summary);
      expect(within(tile).getByRole("link", { name: demo.name }).getAttribute("aria-description")).toBe(demo.summary);
    }
  });

  it("packs tiles into full rows, in order, whatever their widths", () => {
    // A wide tile that doesn't fit beside the one before makes that one grow; the last tile fills its row.
    expect(packRows([1, 2, 1], 2)).toEqual([2, 2, 2]);
    expect(packRows([1, 1, 1], 2)).toEqual([1, 1, 2]);
    expect(packRows([1, 2, 1, 1, 3, 1], 3)).toEqual([1, 2, 1, 2, 3, 3]);
    expect(packRows([3, 3], 2)).toEqual([2, 2]);
    for (const columns of [2, 3])
      for (const wants of [[1], [2, 1, 1, 2, 1], [1, 1, 3, 2, 2, 1, 1, 1]]) {
        let used = 0;
        for (const span of packRows(wants, columns)) {
          expect(used + span).toBeLessThanOrEqual(columns);
          used = (used + span) % columns;
        }
        expect(used).toBe(0);
      }
  });

  it("passes axe on a category page and on the tokens page", async () => {
    const { container } = await open("/choice");
    expect(await violations(container)).toEqual([]);
    await go("/tokens");
    expect(await violations(container)).toEqual([]);
  }, 180_000);
});

describe("a component's preview", () => {
  const own = () => within(preview()).queryByRole("button", { name: "Start cooking" });
  const original = (name: string) => within(preview()).queryByRole("button", { name: new RegExp(`^${name} fixture`) });
  const themes = () =>
    within(picker(preview()))
      .getAllByRole("option")
      .map((r) => r.textContent);
  const compare = (name: string) => within(preview()).getByRole("button", { name: `Compare with ${name}` });
  const back = () => within(preview()).getByRole("button", { name: `Back to ${theme.meta.name}` });

  it("switches between Kiln's themes only, and offers each original apart, to compare with", async () => {
    await open("/actions/button");
    expect(themes()).toEqual(THEMES.map((t) => t.meta.name));
    expect(picker(preview()).value).toBe(theme.id);
    expect(compare("UI Stacks")).toBeTruthy();
    expect(compare("Panelo")).toBeTruthy();
  });

  it("offers nothing to compare with for a component no original has", async () => {
    await open("/charts/line-chart");
    expect(themes()).toEqual(THEMES.map((t) => t.meta.name));
    expect(within(preview()).queryByRole("button", { name: /^Compare with/ })).toBeNull();
  });

  it("shows one live preview at a time, labelled, and goes back to Kiln's", async () => {
    await open("/actions/button");
    expect(own()).not.toBeNull();
    expect(original("UI Stacks")).toBeNull();

    await press(compare("UI Stacks"));
    expect(original("UI Stacks")).not.toBeNull();
    const label = within(preview()).getByText("UI Stacks original");
    expect(screen.getByTestId("preview-stage").contains(label)).toBe(false);
    expect(own()).toBeNull();
    // Comparing doesn't change the theme.
    expect(picker(preview()).value).toBe(theme.id);

    await press(back());
    expect(own()).not.toBeNull();
    expect(original("UI Stacks")).toBeNull();

    await press(compare("Panelo"));
    expect(original("Panelo")).not.toBeNull();
    expect(errors).toEqual([]);
  });

  it("keeps Light and Dark apart from the comparison: each changes without the other, and the preview keeps its state", async () => {
    await open("/actions/button");
    await press(compare("UI Stacks"));
    await press(original("UI Stacks")!);
    expect(original("UI Stacks")!.textContent).toBe("UI Stacks fixture, light, pressed 1");

    await press(inPreview("Mode", "Dark"));
    expect(isDark()).toBe(true);
    expect(localStorage.getItem("kiln-theme")).toBe("dark");
    expect(original("UI Stacks")!.textContent).toBe("UI Stacks fixture, dark, pressed 1");

    await press(back());
    expect(isDark()).toBe(true);
    expect(checkedInPreview("Mode", "Dark")).toBe(true);
    await press(inPreview("Mode", "Light"));
    expect(isDark()).toBe(false);
    expect(localStorage.getItem("kiln-theme")).toBe("light");

    // The mode is the page's: the next page starts from it, and the header says so too.
    await press(inPreview("Mode", "Dark"));
    await go("/charts");
    expect(within(within(header()).getByRole("radiogroup", { name: "Mode" })).getByRole("radio", { name: "Dark" }).getAttribute("aria-checked")).toBe("true");
  });

  it("replays the preview from the start", async () => {
    await open("/actions/button");
    await press(compare("UI Stacks"));
    await press(original("UI Stacks")!);
    await press(screen.getByRole("button", { name: "Replay the preview" }));
    expect(original("UI Stacks")!.textContent).toBe("UI Stacks fixture, light, pressed 0");
  });

  it("keeps the page working when an original throws", async () => {
    await open("/actions/icon-button");
    await press(compare("UI Stacks"));
    expect(within(preview()).getByText("UI Stacks original failed to render.")).toBeTruthy();
    expect(heading().textContent).toBe("Icon button");

    await press(back());
    expect(within(preview()).queryByText(/failed to render/)).toBeNull();
  });

  it("passes axe, in Light and Dark, and comparing", async () => {
    const { container } = await open("/actions/button");
    expect(await violations(container)).toEqual([]);
    await press(inPreview("Mode", "Dark"));
    await press(compare("UI Stacks"));
    expect(await violations(container)).toEqual([]);
  }, 180_000);
});

// Kiln's themes: Porcelain at the root, Liquid Glass on the same demos and pages under /glass. A theme's look loads when a
// preview first wears it, so moving between them is a move to the same page's other address.
describe("the themes", () => {
  const glass = THEMES.find((t) => t.id === "glass")!;
  const stage = () => screen.getByTestId("preview-stage");

  it("registers Liquid Glass with every Porcelain demo, the same objects in the same order", () => {
    expect(glass.meta.name).toBe("Liquid Glass");
    expect(glass.demos.map((d) => `${d.category}/${d.slug}`)).toEqual(theme.demos.map((d) => `${d.category}/${d.slug}`));
  });

  it.each([
    ["/actions/button", "porcelain"],
    ["/glass/actions/button", "glass"],
  ])("previews the theme the address names: %s", async (address, id) => {
    await open(address);
    expect(picker(preview()).value).toBe(id);
    expect(stage().getAttribute("data-kiln-stage")).toBe(id);
  });

  it.each(["/components", "/charts", "/actions/button", "/blocks", "/tokens"])("moves %s to the other theme from the header's switch", async (path) => {
    await open(`/glass${path}`);
    expect(picker(header()).value).toBe("glass");
    await type(picker(header()), "porcelain");
    await waitFor(() => expect(location.pathname).toBe(path));
  });

  it("copies the Liquid Glass prompt from its own start page", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    await open("/glass/");
    await press(copyPrompt("Liquid Glass"));
    expect(writeText).toHaveBeenCalledExactlyOnceWith(kilnPrompt(glass));
    expect(writeText.mock.calls[0]![0]).toContain("kiln-ui.tgz install glass");
  });

  it("keeps an original apart from the theme's stage, and moves between themes on a component page", async () => {
    await open("/glass/actions/button");
    expect(picker(preview()).value).toBe("glass");
    expect(within(preview()).getByRole("button", { name: "Start cooking" })).toBeTruthy();
    expect(stage().getAttribute("data-kiln-stage")).toBe("glass");
    expect(stage().classList.contains("bg-none")).toBe(false);

    // An original keeps to itself: shown on a flat stage, not the theme's.
    await press(within(preview()).getByRole("button", { name: "Compare with UI Stacks" }));
    expect(within(preview()).getByRole("button", { name: /^UI Stacks fixture/ })).toBeTruthy();
    expect(stage().classList.contains("bg-none")).toBe(true);
    expect(stage().hasAttribute("data-kiln-stage")).toBe(false);
    await press(within(preview()).getByRole("button", { name: "Back to Liquid Glass" }));
    expect(stage().classList.contains("bg-none")).toBe(false);
    expect(location.pathname).toBe("/glass/actions/button");

    await type(picker(preview()), "porcelain");
    expect(location.pathname).toBe("/actions/button");
    expect(picker(preview()).value).toBe("porcelain");
    expect(errors).toEqual([]);
  });

  it("goes from Porcelain to Liquid Glass on the same component, keeping the address's other settings", async () => {
    await open("/charts/line-chart?debug=1");
    await type(picker(preview()), "glass");
    expect(`${location.pathname}${location.search}`).toBe("/glass/charts/line-chart?debug=1");
  });

  it("shows Liquid Glass's example code and import line, from @kilnui/react/glass, and links Porcelain's source it wears", async () => {
    await open("/glass/actions/button");
    await press(screen.getByRole("button", { name: "Show code" }));
    expect(await screen.findByText("button.tsx")).toBeTruthy();
    const code = document.getElementById("example-code")!.textContent!;
    expect(code).toContain("@kilnui/react/glass");
    expect(code).not.toContain("@kilnui/react/porcelain");
    expect(screen.getByRole("region", { name: "Import" }).textContent).toContain('from "@kilnui/react/glass"');
    expect(screen.getByRole("link", { name: /^Source/ }).getAttribute("href")).toContain("/themes/porcelain/components/actions/button.tsx");
  });

  it("passes axe in Liquid Glass: the start page, the Components page, a category and a component page, in Light and Dark", async () => {
    for (const address of ["/glass/", "/glass/components", "/glass/choice", "/glass/actions/button"]) {
      const { container, unmount } = await open(address);
      expect(await violations(container), address).toEqual([]);
      await act(async () => setMode("dark"));
      expect(await violations(container), `${address} dark`).toEqual([]);
      unmount();
    }
  }, 120_000);
});

describe("the header's links", () => {

  it("sits in the header on every page and opens the blocks gallery at full width, without the category column", async () => {
    await open("/charts");
    const link = within(header()).getByRole("link", { name: "Blocks" });
    expect(link.getAttribute("href")).toBe("/blocks");
    expect(link.getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeTruthy();

    await go("/blocks");
    expect(within(header()).getByRole("link", { name: "Blocks" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("navigation", { name: "Categories" })).toBeNull();

    await go("/charts");
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeTruthy();
  });

  it("marks Components on its own page and inside it, and Blocks inside the blocks", async () => {
    const current = (name: string) => within(header()).getByRole("link", { name }).getAttribute("aria-current");
    await open("/components");
    expect(within(header()).getByRole("link", { name: "Components" }).getAttribute("href")).toBe("/components");
    expect([current("Components"), current("Blocks")]).toEqual(["page", null]);
    await go("/charts");
    expect([current("Components"), current("Blocks")]).toEqual(["true", null]);
    await go("/charts/line-chart");
    expect([current("Components"), current("Blocks")]).toEqual(["true", null]);
    await go(`/blocks/${demos.find((d) => d.category === "blocks")!.slug}`);
    expect([current("Components"), current("Blocks")]).toEqual([null, "true"]);
    await go("/tokens");
    expect([current("Components"), current("Blocks")]).toEqual([null, null]);
  });

  it("has a menu with the sections, the theme, the mode and every category, which a link closes", async () => {
    await open("/charts/line-chart");
    const menu = within(header()).getByRole("button", { name: "Menu" });
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    await press(menu);
    const drawer = await screen.findByRole("dialog", { name: "Kiln" });
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    expect(picker(drawer).value).toBe(theme.id);
    expect(within(drawer).getByRole("radiogroup", { name: "Mode" })).toBeTruthy();
    expect(within(drawer).getByRole("link", { name: "Blocks" }).getAttribute("href")).toBe("/blocks");
    const categories = within(drawer).getByRole("navigation", { name: "Categories" });
    // The open category lists its components, the current one marked.
    expect(within(categories).getByRole("link", { name: "Line chart" }).getAttribute("aria-current")).toBe("page");
    await press(within(categories).getByRole("link", { name: /^Effects/ }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Kiln" })).toBeNull());
  });

  it("is there in Liquid Glass too", async () => {
    await open("/glass/blocks");
    expect(within(header()).getByRole("link", { name: "Blocks" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("navigation", { name: "Categories" })).toBeNull();
  });
});

describe("the Kiln logo", () => {
  it("links home from the header in both themes, named once, with the drawn mark hidden from assistive tech", async () => {
    for (const [address, start] of [["/charts", "/"], ["/glass/charts", "/"]] as const) {
      const { unmount } = await open(address);
      const home = within(screen.getAllByRole("banner")[0]!).getByRole("link", { name: "Kiln home" });
      expect(home.getAttribute("href")).toBe(start);
      const logo = home.querySelector("svg")!;
      expect(logo.getAttribute("aria-hidden")).toBe("true");
      // Drawn as vectors, never an embedded picture.
      expect(logo.querySelector("image")).toBeNull();
      expect(logo.querySelectorAll("path")).toHaveLength(1);
      unmount();
    }
  });
});

// Not in the navigation: `pnpm shoot` loads it.
describe("the page with everything", () => {
  it("renders the tokens and every demo at /all", async () => {
    await open("/all");
    for (const id of ["tokens", ...CATEGORIES.map((c) => c.id)]) expect(document.getElementById(id), id).not.toBeNull();
    for (const demo of demos) expect(document.getElementById(`${demo.category}-${demo.slug}`), demo.slug).not.toBeNull();
    expect(document.title).toBe("All demos · Kiln");
    expect(errors).toEqual([]);
  }, 180_000);

  // demos.test.tsx runs every rule on every demo; this is what only shows with all of them on one page.
  it("holds no two demos that clash, such as one id used twice", async () => {
    const { container } = await open("/all");
    expect(await violations(container, [], BETWEEN_PARTS)).toEqual([]);
  }, 180_000);
});
