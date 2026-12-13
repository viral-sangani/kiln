// The playground as a whole: the overview and its "Copy prompt" button, the pages a reader moves between (a category,
// a component, the tokens), the search that leads to them, a component's one live preview with its looks and its
// Light and Dark switch, and axe on each kind of page. The registry of original libraries is a fixture here, so these
// don't depend on which originals exist; originals.test.tsx covers the real one. #/all is a tooling page (pnpm shoot
// uses it): problems between demos, such as duplicate ids, only show up there.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { CATEGORIES, THEMES } from "../src/demos";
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

describe("the overview", () => {
  it("lists each category once, with its count and a link, and leaves the components to the category pages", () => {
    render(<App />);
    expect(heading().textContent).toBe("Components");
    expect(document.title).toBe(`Kiln · ${theme.meta.name}`);
    expect(screen.getByText(`${demos.length} in ${withDemos.length} categories · ${theme.meta.name}`)).toBeTruthy();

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
    render(<App />);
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
    const { container } = render(<App />);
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
    expect(writeText).toHaveBeenCalledExactlyOnceWith(kilnPrompt);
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
      expect(selected).toBe(kilnPrompt);
      expect(screen.getByRole("button", { name: button })).toBeTruthy();
      expect(announced()).toContain(message);
      expect(document.querySelector("textarea[readonly]")).toBeNull();
    });
  });

  it("hands over a prompt that installs from the repository, never from the registry", () => {
    expect(kilnPrompt).toContain("https://github.com/viral-sangani/kiln");
    expect(kilnPrompt).toContain("packages/kiln/bin/kiln.mjs install porcelain");
    expect(kilnPrompt).toContain("never run a bare `npx kiln`");
    // Every other mention of npx names the project's own copy.
    expect(kilnPrompt.replaceAll("never run a bare `npx kiln`", "")).not.toMatch(/npx kiln/);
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
    expect(heading().textContent).toBe("Components");
    expect(errors).toEqual([]);
  });

  it.each(["#/", "#/actions", "#/actions/button", "#/tokens"])("offers no way to an everything page and no token dials from %s", (hash) => {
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
    render(<App />);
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
    expect(looks()).toEqual([theme.meta.name, "UI Stacks", "Panelo"]);
    expect(checked("Look", theme.meta.name)).toBe(true);
  });

  it("names the theme, with no picker, for a component no original has", () => {
    open("#/charts/line-chart");
    expect(screen.queryByRole("radiogroup", { name: "Look" })).toBeNull();
    expect(within(preview()).getByText(theme.meta.name)).toBeTruthy();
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
    const first = radio("Look", theme.meta.name);
    first.focus();
    await act(async () => {
      fireEvent.keyDown(first, { key: "ArrowRight" });
    });
    expect(checked("Look", "UI Stacks")).toBe(true);
    expect(document.activeElement).toBe(radio("Look", "UI Stacks"));
    expect(original("UI Stacks")).not.toBeNull();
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
