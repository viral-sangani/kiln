import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { THEMES, type Demo } from "../src/demos";
import assignments from "../src/demos/layers.json";
import { CategoryPage } from "../src/gallery/CategoryPage";
import { layerOf } from "../src/gallery/layers";
import { SearchPalette } from "../src/gallery/Search";
import { violations } from "./axe";

// Exercise the real tiles and links without mounting the controls inside every preview.
vi.mock("../src/gallery/Live", () => ({ Live: () => null }));

const porcelain = THEMES[0]!;
const glass = THEMES.find((theme) => theme.id === "glass")!;
const keyOf = (demo: Demo) => `${demo.category}/${demo.slug}`;
const byDemo: Record<string, string> = assignments;

beforeEach(() => {
  history.replaceState(null, "", "/");
  localStorage.clear();
});

describe("catalog layers", () => {
  it("classifies each demo once, independently of its theme", () => {
    const demos = THEMES.flatMap((theme) => theme.demos);
    expect(new Set(Object.keys(assignments))).toEqual(new Set(demos.map(keyOf)));
    for (const demo of demos) expect(layerOf(demo).id, keyOf(demo)).toBe(byDemo[keyOf(demo)]);
  });

  it("filters a category with the arrow keys, preserving order, links and the choice across themes", async () => {
    history.replaceState({ scroll: 10 }, "", "/actions?debug=1#top");
    const { unmount } = render(<CategoryPage theme={porcelain} category="actions" />);
    const actions = porcelain.demos.filter((demo) => demo.category === "actions");
    const tiles = () => Array.from(document.querySelectorAll("article"), (tile) => tile.id);
    const expected = (layer?: string) => actions.filter((demo) => !layer || byDemo[keyOf(demo)] === layer).map((demo) => `actions-${demo.slug}`);
    const chip = (name: RegExp) => within(screen.getByRole("radiogroup", { name: "Filter by layer" })).getByRole("radio", { name });
    expect(tiles()).toEqual(expected());
    expect(within(screen.getByRole("article", { name: "Button" })).getByText("Primitive")).toBeTruthy();
    expect(within(screen.getByRole("article", { name: "Follow button" })).getByText("Recipe")).toBeTruthy();

    fireEvent.keyDown(chip(/^All /), { key: "ArrowRight" });
    expect(document.activeElement).toBe(chip(/^Primitives /));
    expect(tiles()).toEqual(expected("primitive"));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(tiles()).toEqual(expected("recipe"));
    expect(screen.getByRole("status").textContent).toBe(`${expected("recipe").length} recipes`);
    expect(screen.queryByText("Recipe")).toBeNull();
    expect(location.search).toBe("?debug=1&layer=recipe");
    expect(location.hash).toBe("#top");
    expect(history.state).toEqual({ scroll: 10 });
    unmount();

    history.replaceState(null, "", `/glass/actions${location.search}`);
    const { container } = render(<CategoryPage theme={glass} category="actions" />);
    expect(chip(/^Recipes /).getAttribute("aria-checked")).toBe("true");
    expect(tiles()).toEqual(expected("recipe"));
    expect(screen.getByRole("link", { name: "Follow button" }).getAttribute("href")).toBe("/glass/actions/follow-button");
    expect(await violations(container)).toEqual([]);
    fireEvent.click(chip(/^All /));
    expect(tiles()).toEqual(expected());
    expect(location.search).toBe("?debug=1");
  });

  it("ignores unknown filters and skips redundant choices when a category has only one layer", () => {
    history.replaceState(null, "", "/actions?layer=unknown");
    const { unmount } = render(<CategoryPage theme={porcelain} category="actions" />);
    expect(screen.getByRole("radio", { name: /^All / }).getAttribute("aria-checked")).toBe("true");
    unmount();
    const primitives = porcelain.demos.filter((demo) => demo.category === "actions" && byDemo[keyOf(demo)] === "primitive");
    render(<CategoryPage theme={{ ...porcelain, demos: primitives }} category="actions" />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(`${primitives.length} primitives`);
    expect(screen.queryByText("Primitive")).toBeNull();
    expect(screen.getAllByRole("article")).toHaveLength(primitives.length);
  });

  it("combines layer names with search terms and keeps the Blocks gallery first for its name", async () => {
    render(<SearchPalette theme={porcelain} />);
    fireEvent.click(screen.getByRole("button", { name: "Search components" }));
    const dialog = await screen.findByRole("dialog", { name: "Search components" });
    const field = within(dialog).getByRole("combobox");
    fireEvent.change(field, { target: { value: "primitive button" } });
    expect(within(dialog).getByRole("option", { selected: true }).textContent).toMatch(/^Button.*Primitive/);
    expect(within(dialog).queryByRole("option", { name: /^Follow button/ })).toBeNull();
    // Words that appear only in the summary still match, without filling each row with the summary.
    fireEvent.change(field, { target: { value: "folding sidebar" } });
    const result = within(dialog).getByRole("option", { name: /^Analytics dashboard/ });
    expect(result.textContent).not.toContain("folding sidebar");
    fireEvent.change(field, { target: { value: "blocks" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(location.pathname).toBe("/blocks");
  });

  it("browses each layer across categories and keeps one recent link when searching within a layer", async () => {
    const href = "/glass/actions/follow-button";
    localStorage.setItem("kiln-recent", JSON.stringify(["/glass/tokens", href]));
    render(<SearchPalette theme={glass} />);
    await act(async () => {
      fireEvent.keyDown(document.body, { key: "/" });
    });
    const dialog = await screen.findByRole("dialog", { name: "Search components" });
    const field = within(dialog).getByRole("combobox");
    const key = (key: string) => fireEvent.keyDown(field, { key });
    const search = (value: string) => fireEvent.change(field, { target: { value } });
    for (const id of ["primitive", "block", "recipe"]) {
      const group = within(dialog).getByRole("group", { name: "Browse by layer" });
      const demos = glass.demos.filter((demo) => byDemo[keyOf(demo)] === id);
      const label = `All ${id}s`;
      fireEvent.click(within(group).getByRole("option", { name: new RegExp(`^${label}.* ${demos.length} `) }));
      const list = within(dialog).getByRole("listbox", { name: label });
      const rows = Array.from(list.querySelectorAll('[role="option"]'), (option) => option.textContent);
      expect(rows).toEqual(demos.map((demo) => demo.name));
      expect(document.activeElement).toBe(field);
      if (id !== "recipe") key("Backspace");
    }
    search("subscribe button");
    expect(within(dialog).getByRole("option", { selected: true }).textContent).toContain("Follow button");
    expect(await violations(dialog)).toEqual([]);
    key("Enter");
    expect(location.pathname).toBe(href);
    expect(JSON.parse(localStorage.getItem("kiln-recent")!)).toEqual([href, "/glass/tokens"]);
  });
});
