// The playground as a whole: the home page, its "Copy prompt" hero and the catalog below it, the pages a reader
// moves between (a category, a component, the tokens), the search that leads to them, a component's one live preview with its looks and its
// Light and Dark switch, and axe on each kind of page. The registry of original libraries is a fixture here, so these
// don't depend on which originals exist; originals.test.tsx covers the real one. #/all is a tooling page (pnpm shoot
// uses it): problems between demos, such as duplicate ids, only show up there.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { CATEGORIES, THEMES } from "../src/demos";
import { setMode } from "../src/gallery/mode";
import { kilnPrompt } from "../src/prompt";
import { violations } from "./axe";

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

// Another theme is a full page load, which jsdom can't do: record where the page would go instead.
const loads = vi.hoisted(() => [] as string[]);
vi.mock("../src/gallery/navigate", () => ({ loadPage: (href: string) => loads.push(href) }));

const errors: string[] = [];
beforeEach(() => {
  errors.length = 0;
  loads.length = 0;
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

/** Moves to a page the way a link does: the address changes, then the window hears about it. */
async function go(hash: string) {
  await act(async () => {
    history.pushState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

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

/** Renders the app already on a page. */
function open(hash: string) {
  history.replaceState(null, "", hash);
  return render(<App />);
}

const heading = () => screen.getByRole("heading", { level: 1 });
const preview = () => screen.getByRole("region", { name: "Preview" });
const radio = (group: string, name: string) => within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name });
const checked = (group: string, name: string) => radio(group, name).getAttribute("aria-checked") === "true";
const isDark = () => document.documentElement.classList.contains("dark");

const HERO = "UI your coding agent can find";
const catalogHeading = () => screen.getByRole("heading", { level: 2, name: "Components" });

describe("the home page", () => {
  it("opens on the Copy prompt hero, with the site header, search and the catalog below it, and no footer", () => {
    render(<App />);
    expect(heading().textContent).toBe(HERO);
    expect(document.title).toBe("Kiln");
    // One Copy prompt: the hero's. The header's search is the only other button outside the catalog.
    expect(screen.getAllByRole("button", { name: /Copy prompt|Copied/ })).toHaveLength(1);
    const hero = screen.getByRole("region", { name: HERO });
    expect(within(hero).getByRole("button", { name: "Copy prompt" })).toBeTruthy();
    expect(within(hero).queryAllByRole("link")).toEqual([]);
    // The normal header, with its links and search.
    const banner = screen.getAllByRole("banner")[0]!;
    expect(within(banner).getByRole("link", { name: "Kiln home" }).getAttribute("href")).toBe("#/");
    expect(within(banner).getByRole("link", { name: "Components" }).getAttribute("href")).toBe("#/components");
    expect(within(banner).getByRole("link", { name: "Blocks" }).getAttribute("href")).toBe("#/blocks");
    expect(within(banner).getByRole("button", { name: "Search components" })).toBeTruthy();
    // The catalog follows the hero; the categories are listed there once, so no category column beside it.
    expect(catalogHeading()).toBeTruthy();
    expect(screen.getByRole("region", { name: "Categories" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Categories" })).toBeNull();
    expect(hero.compareDocumentPosition(catalogHeading()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // No theme switch, and no footer: the license notices live in the repository.
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("contentinfo")).toBeNull();
    expect(document.body.textContent).not.toMatch(/Ported components adapted from|MIT licensed/);
    expect(errors).toEqual([]);
  });

  it("is the home page in every theme, with no theme switch", () => {
    open("/?theme=glass#/");
    expect(heading().textContent).toBe(HERO);
    expect(screen.getByRole("region", { name: "Categories" })).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Theme" })).toBeNull();
  });

  it("jumps to the catalog from the header's Components link, keeping the page and its search, and back to the top from the logo", async () => {
    const scrolled: Element[] = [];
    vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      scrolled.push(this);
    });
    render(<App />);
    await type(screen.getByRole("combobox", { name: "Search components" }), "upload");
    await go("#/components");
    expect(document.title).toBe("Components · Kiln");
    expect(heading().textContent).toBe(HERO);
    expect(document.activeElement).toBe(catalogHeading());
    expect(scrolled).toContain(catalogHeading());
    expect((screen.getByRole("combobox", { name: "Search components" }) as HTMLInputElement).value).toBe("upload");

    await go("#/");
    expect(document.title).toBe("Kiln");
    expect(document.activeElement).toBe(heading());
  });

  it("passes axe in Light and Dark (WCAG 2.2 A and AA)", async () => {
    const { container } = render(<App />);
    expect(await violations(container)).toEqual([]);
    await act(async () => setMode("dark"));
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

describe("the catalog (#/components)", () => {
  it("lands a shared link on the catalog, and lists each category once, with its count and a link", () => {
    open("#/components");
    expect(document.title).toBe("Components · Kiln");
    expect(document.activeElement).toBe(catalogHeading());
    expect(screen.getByText(`${demos.length} in ${withDemos.length} categories`)).toBeTruthy();

    const section = screen.getByRole("region", { name: "Categories" });
    const links = within(section).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(withDemos.map((c) => [c.label, `#/${c.id}`]));
    for (const category of withDemos) {
      const count = demos.filter((d) => d.category === category.id).length;
      const card = within(section).getByRole("link", { name: category.label }).closest("li")!;
      expect(card.textContent, category.id).toContain(`${count} ${category.id === "blocks" ? "block" : "component"}${count === 1 ? "" : "s"}`);
    }
    expect(errors).toEqual([]);
  });

  it("searches by a component's name, summary or search words, and links each match to its page", async () => {
    open("#/components");
    const field = screen.getByRole("combobox", { name: "Search components" });
    await type(field, "upload");
    await waitFor(() => expect(screen.getByText("2 matches")).toBeTruthy());
    const results = screen.getByRole("region", { name: "Results" });
    expect(within(results).getByRole("link", { name: /File dropzone/ }).getAttribute("href")).toMatch(/^#\/[\w-]+\/file-dropzone$/);
    expect(within(results).getByRole("link", { name: /Attachment upload/ })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Categories" })).toBeNull();

    // "/" typed in a field is text, not the search dialog's shortcut.
    await act(async () => {
      fireEvent.keyDown(field, { key: "/" });
    });
    expect(screen.queryByRole("dialog")).toBeNull();

    await type(field, "zzzz");
    await waitFor(() => expect(screen.getByRole("heading", { name: "Nothing matches that" })).toBeTruthy());
    await press(screen.getByRole("button", { name: "Clear the search" }));
    await waitFor(() => expect(screen.getByRole("region", { name: "Categories" })).toBeTruthy());
  });

  it("passes axe, live covers included (WCAG 2.2 A and AA)", async () => {
    const { container } = open("#/components");
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

describe("copying the prompt", () => {
  const announced = () => screen.getAllByRole("status").map((s) => s.textContent);

  it("puts the whole prompt on the clipboard and says so, then goes back to offering it", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    render(<App />);
    vi.useFakeTimers();
    await press(screen.getByRole("button", { name: "Copy prompt" }));
    expect(writeText).toHaveBeenCalledExactlyOnceWith(kilnPrompt(theme));
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
    expect(announced()).toContain("Prompt copied to the clipboard");

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("button", { name: "Copy prompt" })).toBeTruthy();
    expect(announced()).not.toContain("Prompt copied to the clipboard");
  });

  describe("when the clipboard API refuses", () => {
    afterEach(() => {
      Reflect.deleteProperty(document, "execCommand");
    });

    it.each([
      { works: true, button: "Copied", message: "Prompt copied to the clipboard" },
      { works: false, button: "Copy prompt", message: "Couldn’t copy. Check clipboard permissions." },
    ])("falls back to a text area (copy works: $works) and reports the outcome", async ({ works, button, message }) => {
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
      let selected = "";
      const execCommand = vi.fn(() => {
        selected = document.querySelector<HTMLTextAreaElement>("textarea[readonly]")?.value ?? "";
        return works;
      });
      Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
      render(<App />);
      await press(screen.getByRole("button", { name: "Copy prompt" }));
      expect(execCommand).toHaveBeenCalledWith("copy");
      expect(selected).toBe(kilnPrompt(theme));
      expect(screen.getByRole("button", { name: button })).toBeTruthy();
      expect(announced()).toContain(message);
      expect(document.querySelector("textarea[readonly]")).toBeNull();
    });
  });

  it.each(THEMES.map((t) => [t.meta.name, t] as const))("hands over a %s prompt that installs from the repository, never from the registry", (_, t) => {
    const prompt = kilnPrompt(t);
    expect(prompt).toContain("https://github.com/viral-sangani/kiln");
    expect(prompt).toContain(`packages/kiln/bin/kiln.mjs install ${t.id}`);
    expect(prompt).toContain("never run a bare `npx kiln`");
    // Every other mention of npx names the project's own copy.
    expect(prompt.replaceAll("never run a bare `npx kiln`", "")).not.toMatch(/npx kiln/);
    // Imports and catalog pages are the theme's own, and every theme is named so the agent knows the choice.
    expect(prompt).toContain(`\`@kiln/ui/${t.id}\``);
    expect(prompt).toContain(`\`@kiln/ui/${t.id}/blocks\``);
    expect(prompt).toContain(`catalog/${t.id}/<slug>.md`);
    for (const other of THEMES.filter((o) => o.id !== t.id)) {
      expect(prompt).not.toContain(`@kiln/ui/${other.id}\``);
      expect(prompt).not.toContain(`catalog/${other.id}/`);
      expect(prompt).not.toContain(`install ${other.id}`);
    }
    for (const any of THEMES) expect(prompt).toContain(any.meta.name);
  });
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
    const nav = screen.getByRole("navigation", { name: "Categories" });
    expect(within(nav).getByRole("link", { name: /^Charts/ }).getAttribute("aria-current")).toBe("page");

    await go("#/charts/line-chart");
    expect(heading().textContent).toBe("Line chart");
    expect(document.activeElement).toBe(heading());
    expect(document.title).toBe("Line chart · Charts · Kiln");
    expect(within(nav).getByRole("link", { name: "Line chart" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: /^Charts/ }).getAttribute("aria-current")).toBeNull();

    // A demo's placeholder link ("#inbox") is not a page: the page stays.
    await go("#inbox");
    expect(heading().textContent).toBe("Line chart");
    // Back to the start.
    await go("#/");
    expect(heading().textContent).toBe(HERO);
    expect(errors).toEqual([]);
  });

  it.each(["#/", "#/components", "#/actions", "#/actions/button", "#/tokens"])("offers no way to an everything page and no token dials from %s", (hash) => {
    const { container } = open(hash);
    expect(container.querySelector('a[href="#/all"]')).toBeNull();
    expect(screen.queryByRole("button", { name: "Tune the tokens" })).toBeNull();
    expect(screen.queryByRole("link", { name: /everything|all demos/i })).toBeNull();
  });

  it("keeps a component page to the component: no API tables, import line or source link", () => {
    open("#/charts/line-chart");
    expect(screen.queryByRole("table", { name: /^Props of/ })).toBeNull();
    expect(document.querySelector('a[href*="github.com"]')).toBeNull();
    expect(screen.queryByText(/from "@kiln\/ui\/porcelain"/)).toBeNull();
    expect(screen.getByRole("navigation", { name: "Charts components" })).toBeTruthy();
  });

  it("shows a component's example code on request, and hides it again", async () => {
    open("#/actions/button");
    const toggle = screen.getByRole("button", { name: "Show code" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("button-demo.tsx")).toBeNull();

    await press(toggle);
    expect(await screen.findByText("button-demo.tsx")).toBeTruthy();
    expect(document.body.textContent).toContain("export default function ButtonDemo()");
    const hide = screen.getByRole("button", { name: "Hide code" });
    expect(hide.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(hide.getAttribute("aria-controls")!)).not.toBeNull();

    await press(hide);
    expect(screen.queryByText("button-demo.tsx")).toBeNull();
  });

  it("lands old anchors on their page and gives them the page's own address", () => {
    open("/#overlays-popover");
    expect(heading().textContent).toBe("Popover");
    expect(location.hash).toBe("#/overlays/popover");
  });

  it.each([
    { query: "gauge", hash: "#/charts/gauge", title: "Gauge" },
    { query: "tokens", hash: "#/tokens", title: "Tokens" },
  ])("opens $title from the search, which / opens", async ({ query, hash, title }) => {
    open("#/components");
    await act(async () => {
      fireEvent.keyDown(document.body, { key: "/" });
    });
    const dialog = await screen.findByRole("dialog", { name: "Search components" });
    const field = within(dialog).getByRole("combobox");
    await type(field, query);
    await act(async () => {
      fireEvent.keyDown(field, { key: "Enter" });
    });
    await waitFor(() => expect(location.hash).toBe(hash));
    await waitFor(() => expect(heading().textContent).toBe(title));
  });

  it("passes axe on a category page and on the tokens page", async () => {
    const { container } = open("#/choice");
    expect(await violations(container)).toEqual([]);
    await go("#/tokens");
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

describe("a component's preview", () => {
  const own = () => within(preview()).queryByRole("button", { name: "New invoice" });
  const original = (name: string) => within(preview()).queryByRole("button", { name: new RegExp(`^${name} fixture`) });
  const looks = () =>
    within(screen.getByRole("radiogroup", { name: "Look" }))
      .getAllByRole("radio")
      .map((r) => r.textContent);

  it("offers Kiln's theme and the originals that have this component, and nothing else", () => {
    open("#/actions/button");
    expect(looks()).toEqual([...THEMES.map((t) => t.meta.name), "UI Stacks", "Panelo"]);
    expect(checked("Look", theme.meta.name)).toBe(true);
  });

  it("offers only Kiln's themes for a component no original has", () => {
    open("#/charts/line-chart");
    expect(looks()).toEqual(THEMES.map((t) => t.meta.name));
    expect(checked("Look", theme.meta.name)).toBe(true);
  });

  it("shows one live preview at a time, and switches back to Porcelain", async () => {
    open("#/actions/button");
    expect(own()).not.toBeNull();
    expect(original("UI Stacks")).toBeNull();
    expect(original("Panelo")).toBeNull();

    await press(radio("Look", "UI Stacks"));
    expect(original("UI Stacks")).not.toBeNull();
    expect(original("Panelo")).toBeNull();
    expect(own()).toBeNull();

    await press(radio("Look", "Panelo"));
    expect(original("Panelo")).not.toBeNull();
    expect(original("UI Stacks")).toBeNull();
    expect(own()).toBeNull();

    await press(radio("Look", theme.meta.name));
    expect(own()).not.toBeNull();
    expect(original("Panelo")).toBeNull();
    expect(errors).toEqual([]);
  });

  it("switches looks with the arrow keys", async () => {
    open("#/actions/button");
    await press(radio("Look", "UI Stacks"));
    const from = radio("Look", "UI Stacks");
    from.focus();
    await act(async () => {
      fireEvent.keyDown(from, { key: "ArrowRight" });
    });
    expect(checked("Look", "Panelo")).toBe(true);
    expect(document.activeElement).toBe(radio("Look", "Panelo"));
    expect(original("Panelo")).not.toBeNull();
  });

  it("keeps Light and Dark apart from the look: each changes without the other, and the preview keeps its state", async () => {
    open("#/actions/button");
    await press(radio("Look", "UI Stacks"));
    await press(original("UI Stacks")!);
    expect(original("UI Stacks")!.textContent).toBe("UI Stacks fixture, light, pressed 1");

    await press(radio("Mode", "Dark"));
    expect(isDark()).toBe(true);
    expect(localStorage.getItem("kiln-theme")).toBe("dark");
    expect(checked("Look", "UI Stacks")).toBe(true);
    expect(original("UI Stacks")!.textContent).toBe("UI Stacks fixture, dark, pressed 1");

    await press(radio("Look", "Panelo"));
    expect(isDark()).toBe(true);
    expect(original("Panelo")!.textContent).toBe("Panelo fixture, dark, pressed 0");
    await press(radio("Look", theme.meta.name));
    expect(isDark()).toBe(true);
    expect(checked("Mode", "Dark")).toBe(true);

    await press(radio("Mode", "Light"));
    expect(isDark()).toBe(false);
    expect(localStorage.getItem("kiln-theme")).toBe("light");
    expect(checked("Look", theme.meta.name)).toBe(true);

    // The mode is the page's: the next page starts from it.
    await press(radio("Mode", "Dark"));
    await go("#/charts");
    expect(checked("Mode", "Dark")).toBe(true);
  });

  it("remembers the look for each component, and forgets it on going back to Porcelain", async () => {
    const { unmount } = open("#/actions/button");
    await press(radio("Look", "Panelo"));
    expect(JSON.parse(localStorage.getItem("kiln-looks")!)).toEqual({ "actions/button": "original:panelo" });

    await go("#/charts/line-chart");
    await go("#/actions/button");
    expect(checked("Look", "Panelo")).toBe(true);
    unmount();

    render(<App />);
    expect(checked("Look", "Panelo")).toBe(true);
    await press(radio("Look", theme.meta.name));
    expect(localStorage.getItem("kiln-looks")).toBeNull();
  });

  it.each([
    ["a source that no longer has the component", JSON.stringify({ "actions/button": "original:arc" })],
    ["unreadable settings", "{not json"],
  ])("shows Porcelain for %s", (_, saved) => {
    localStorage.setItem("kiln-looks", saved);
    open("#/actions/button");
    expect(checked("Look", theme.meta.name)).toBe(true);
    expect(own()).not.toBeNull();
  });

  it("replays the preview from the start", async () => {
    open("#/actions/button");
    await press(radio("Look", "UI Stacks"));
    await press(original("UI Stacks")!);
    await press(screen.getByRole("button", { name: "Replay the preview" }));
    expect(original("UI Stacks")!.textContent).toBe("UI Stacks fixture, light, pressed 0");
  });

  it("keeps the page working when an original throws", async () => {
    open("#/actions/icon-button");
    await press(radio("Look", "UI Stacks"));
    expect(within(preview()).getByText("The UI Stacks preview failed to render.")).toBeTruthy();
    expect(heading().textContent).toBe("Icon button");

    await press(radio("Look", theme.meta.name));
    expect(within(preview()).queryByText(/failed to render/)).toBeNull();
  });

  it("passes axe with the look picker, in Light and Dark", async () => {
    const { container } = open("#/actions/button");
    expect(await violations(container)).toEqual([]);
    await press(radio("Mode", "Dark"));
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

// Kiln's themes: Porcelain first, Liquid Glass (`?theme=glass`) on the same demos. Each theme compiles its own stylesheet,
// so moving between them is a page load with a new `?theme=`, recorded here by the navigate stand-in.
describe("the themes", () => {
  const glass = THEMES.find((t) => t.id === "glass")!;
  const stage = () => screen.getByTestId("preview-stage");

  it("registers Liquid Glass with every Porcelain demo, the same objects in the same order", () => {
    expect(glass.meta.id).toBe("glass");
    expect(glass.meta.name).toBe("Liquid Glass");
    expect(glass.demos.map((d) => `${d.category}/${d.slug}`)).toEqual(theme.demos.map((d) => `${d.category}/${d.slug}`));
  });

  it.each([
    ["no theme", "/#/", "porcelain"],
    ["?theme=glass", "/?theme=glass#/", "glass"],
    ["?theme=porcelain", "/?theme=porcelain#/", "porcelain"],
    ["an unknown theme", "/?theme=stoneware#/", "porcelain"],
  ])("previews the theme the address names: %s", (_, address, id) => {
    const shown = THEMES.find((t) => t.id === id)!;
    open(`${address}actions/button`);
    expect(checked("Look", shown.meta.name)).toBe(true);
  });

  // Themes are compared inside a preview (the Look control and the previews' own pickers), never from the site's chrome.
  it.each(["#/components", "#/charts", "#/actions/button", "#/blocks", "#/tokens"])("has no theme switch in the site header on %s", (hash) => {
    open(`/?theme=glass${hash}`);
    expect(within(screen.getAllByRole("banner")[0]!).queryByRole("radiogroup")).toBeNull();
    expect(loads).toEqual([]);
  });

  it("copies the Liquid Glass prompt from the start page of ?theme=glass", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    open("/?theme=glass#/");
    await press(screen.getByRole("button", { name: "Copy prompt" }));
    expect(writeText).toHaveBeenCalledExactlyOnceWith(kilnPrompt(glass));
    expect(writeText.mock.calls[0]![0]).toContain("kiln.mjs install glass");
  });

  it("offers both themes and the originals on a component page, and moves between them", async () => {
    open("/?theme=glass#/actions/button");
    expect(within(screen.getByRole("radiogroup", { name: "Look" })).getAllByRole("radio").map((r) => r.textContent)).toEqual([
      "Porcelain",
      "Liquid Glass",
      "UI Stacks",
      "Panelo",
    ]);
    expect(checked("Look", "Liquid Glass")).toBe(true);
    expect(within(preview()).getByRole("button", { name: "New invoice" })).toBeTruthy();
    // The theme's backdrop, which Liquid Glass paints with colour, sits behind its own preview.
    expect(stage().classList.contains("bg-backdrop")).toBe(true);
    expect(stage().classList.contains("bg-none")).toBe(false);

    // An original keeps to itself: shown on a flat stage, no colour from the theme behind it.
    await press(radio("Look", "UI Stacks"));
    expect(within(preview()).getByRole("button", { name: /^UI Stacks fixture/ })).toBeTruthy();
    expect(stage().classList.contains("bg-none")).toBe(true);
    await press(radio("Look", "Liquid Glass"));
    expect(stage().classList.contains("bg-none")).toBe(false);
    expect(loads).toEqual([]);

    await press(radio("Look", "Porcelain"));
    expect(loads).toEqual(["?theme=porcelain#/actions/button"]);
    // Another theme isn't remembered as this component's look: the address says the theme.
    expect(localStorage.getItem("kiln-looks")).toBeNull();
    expect(errors).toEqual([]);
  });

  it("goes from Porcelain to Liquid Glass on the same component, keeping the address's other settings", async () => {
    open("/?theme=porcelain&debug=1#/charts/line-chart");
    await press(radio("Look", "Liquid Glass"));
    expect(loads).toEqual(["?theme=glass&debug=1#/charts/line-chart"]);
  });

  it("shows Liquid Glass's example code, importing from @kiln/ui/glass", async () => {
    open("/?theme=glass#/actions/button");
    await press(screen.getByRole("button", { name: "Show code" }));
    expect(await screen.findByText("button-demo.tsx")).toBeTruthy();
    const code = document.getElementById("example-code")!.textContent!;
    expect(code).toContain("@kiln/ui/glass");
    expect(code).not.toContain("@kiln/ui/porcelain");
  });

  it("passes axe in Liquid Glass: the start page, the Components page, a category and a component page, in Light and Dark", async () => {
    for (const address of ["/?theme=glass#/", "/?theme=glass#/components", "/?theme=glass#/choice", "/?theme=glass#/actions/button"]) {
      const { container, unmount } = open(address);
      expect(await violations(container), address).toEqual([]);
      await act(async () => setMode("dark"));
      expect(await violations(container), `${address} dark`).toEqual([]);
      unmount();
    }
  }, 120_000);
});

describe("the header's links", () => {
  // The site header comes first; some blocks have a header of their own.
  const header = () => screen.getAllByRole("banner")[0]!;

  it("sits in the header on every page and opens the blocks gallery at full width, without the category column", async () => {
    open("#/charts");
    const link = within(header()).getByRole("link", { name: "Blocks" });
    expect(link.getAttribute("href")).toBe("#/blocks");
    expect(link.getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeTruthy();

    await go("#/blocks");
    expect(within(header()).getByRole("link", { name: "Blocks" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("navigation", { name: "Categories" })).toBeNull();

    await go("#/charts");
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeTruthy();
  });

  it("marks Components on its own page and inside it, and Blocks inside the blocks", async () => {
    const current = (name: string) => within(header()).getByRole("link", { name }).getAttribute("aria-current");
    open("#/components");
    expect(within(header()).getByRole("link", { name: "Components" }).getAttribute("href")).toBe("#/components");
    expect([current("Components"), current("Blocks")]).toEqual(["page", null]);
    await go("#/charts");
    expect([current("Components"), current("Blocks")]).toEqual(["true", null]);
    await go("#/charts/line-chart");
    expect([current("Components"), current("Blocks")]).toEqual(["true", null]);
    await go(`#/blocks/${demos.find((d) => d.category === "blocks")!.slug}`);
    expect([current("Components"), current("Blocks")]).toEqual([null, "true"]);
    await go("#/tokens");
    expect([current("Components"), current("Blocks")]).toEqual([null, null]);
  });

  it("is there in Liquid Glass too", () => {
    open("/?theme=glass#/blocks");
    expect(within(header()).getByRole("link", { name: "Blocks" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("navigation", { name: "Categories" })).toBeNull();
  });
});

describe("the Kiln logo", () => {
  it("links home from the header in both themes, named once, with the drawn mark hidden from assistive tech", () => {
    for (const address of ["#/charts", "/?theme=glass#/charts"]) {
      const { unmount } = open(address);
      const home = within(screen.getAllByRole("banner")[0]!).getByRole("link", { name: "Kiln home" });
      expect(home.getAttribute("href")).toBe("#/");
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
  it("renders the tokens and every demo at #/all", () => {
    open("#/all");
    for (const id of ["tokens", ...CATEGORIES.map((c) => c.id)]) expect(document.getElementById(id), id).not.toBeNull();
    for (const demo of demos) expect(document.getElementById(`${demo.category}-${demo.slug}`), demo.slug).not.toBeNull();
    expect(document.title).toBe("All demos · Kiln");
    expect(errors).toEqual([]);
  });

  it("passes axe as one page (WCAG 2.2 A and AA)", async () => {
    const { container } = open("#/all");
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});
