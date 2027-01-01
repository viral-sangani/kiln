// Preview stages: the shell stays Porcelain in every theme, and a theme's own look (Liquid Glass) applies only inside
// the previews and the layers they open. See src/gallery/stage.ts and src/styles/scope-css.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "../src/demos";
import { ComponentPage } from "../src/gallery/ComponentPage";
import { SearchPalette } from "../src/gallery/Search";
import { stageProps } from "../src/gallery/stage";
import { Live } from "../src/gallery/Live";
import { Stopped, createHand, text } from "../src/gallery/play/engine";
import { loadExample } from "../src/demos";
import { ownImports, sampleTokens, scopeCss, scopeSelectors, stageScope } from "../src/styles/scope-css";

const glassDir = join(dirname(fileURLToPath(import.meta.url)), "../../../packages/kiln/src/themes/glass");
const read = (file: string) => readFileSync(join(glassDir, file), "utf8");
const scope = stageScope("glass");

/** The selectors of every style rule in `css` (comments removed, at-rule preludes skipped). */
const selectorsOf = (css: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*\}/g)]
    .map((m) => m[1].trim())
    .filter((sel) => !sel.startsWith("@"));

describe("scopeCss", () => {
  it("keeps all of the tokens the homepage sample depends on in either mode", () => {
    const samples = sampleTokens(`
      :root { --kiln-panel: var(--kiln-sheet); --kiln-sheet: var(--kiln-page); --kiln-page: white; --kiln-viz-5: red; }
      .dark { --kiln-panel: var(--kiln-float); --kiln-float: black; }
    `);
    expect(samples).toContain("--kiln-page: white");
    expect(samples).toContain("--kiln-float: black");
    expect(samples).not.toContain("--kiln-viz-5");
  });

  it("finds the theme's own stylesheets in its styles.css, not core's", () => {
    expect(ownImports(read("styles.css"))).toEqual(expect.arrayContaining(["./tokens.css", "./material.css"]));
    expect(ownImports(read("styles.css")).some((file) => file.includes("core"))).toBe(false);
  });

  it("moves every Liquid Glass token from :root and .dark onto the stage", () => {
    const tokens = read("tokens.css");
    const scoped = scopeCss(tokens, scope);
    expect(scoped).not.toMatch(/(^|[\s,}]):root\b/);
    // The same declarations, every one of them.
    const decls = (css: string) => [...css.matchAll(/(--kiln-[\w-]+)\s*:/g)].map((m) => m[1]).sort();
    expect(decls(scoped)).toEqual(decls(tokens.replace(/\/\*[\s\S]*?\*\//g, "")));
    expect(scoped).toContain(`:is(${scope}) {`);
    expect(scoped).toContain(`.dark :is(${scope})`);
    expect(scoped).toContain("@media (prefers-reduced-transparency: reduce)");
  });

  it("scopes every material rule and keeps its layer", () => {
    const material = read("material.css");
    const scoped = scopeCss(material, scope);
    for (const list of selectorsOf(scoped)) for (const sel of list.split(",\n")) expect(sel).toContain(scope);
    expect(scoped).toMatch(/@layer components \{/);
    expect(scoped).toMatch(/@layer utilities \{/);
    expect(selectorsOf(scoped).length).toBe(selectorsOf(material).length);
  });

  it("adds no specificity to a class rule, and reaches the stage element itself", () => {
    expect(scopeSelectors(".bg-float", "[s]")).toBe(":where([s]) .bg-float,\n.bg-float:where([s])");
    expect(scopeSelectors(".a::before", "[s]")).toBe(":where([s]) .a::before");
    expect(scopeSelectors(":root", "[s]")).toBe(":is([s])");
    expect(scopeSelectors(".dark", "[s]")).toBe(".dark :is([s]),\n:is([s]).dark,\n:is([s]) .dark");
    expect(scopeSelectors('.x:is(.a, .b), [class*="bg-scrim/"]', "[s]").split(",\n")).toHaveLength(4);
  });

  it("scopes dark tokens to the stage, including a dark panel inside a light stage", () => {
    const scoped = scopeCss(read("tokens.css"), scope);
    for (const sel of selectorsOf(scoped).filter((s) => s.includes(".dark"))) expect(sel).toMatch(/^\.dark :is\(|\) ?\.dark$/);
  });

  it("paints no gradient behind Liquid Glass: a flat page, black in Dark, and a photograph for each mode behind its previews", () => {
    const tokens = read("tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect([...tokens.matchAll(/--kiln-glass-ambient:\s*([^;]+);/g)].map((m) => m[1])).toEqual(["none"]);
    const dark = tokens.slice(tokens.indexOf("\n.dark {"));
    expect(dark).toContain("--kiln-page: oklch(0 0 0);");
    expect(dark).toContain("--kiln-backdrop: oklch(0 0 0);");

    const here = dirname(fileURLToPath(import.meta.url));
    const stage = readFileSync(join(here, "../src/styles/glass.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stage).not.toContain("gradient(");
    // A preview wears the theme as a project gets it: its stage sets a backdrop, and none of the theme's own values.
    expect(stage).not.toMatch(/--[\w-]+\s*:/);
    // Small photographs, each with a tiny inline copy under it so the stage is never blank while it loads.
    const photo = (file: string) => new RegExp(`background-color: #[0-9a-f]{6};\\s*background-image: url\\("\\./backdrop/${file}"\\), url\\("data:image/webp;base64,`);
    const [light, night] = [...stage.matchAll(/\[data-kiln-stage="glass"\]:not\(\[data-kiln-stage-mode\]\)([^{]*)\{([^}]*)\}/g)];
    expect(light[1].trim()).toBe("");
    expect(light[2]).toMatch(photo("brofjorden-fog.webp"));
    expect(night[1].trim()).toBe(":is(.dark, .dark *)");
    expect(night[2]).toMatch(photo("brofjorden.webp"));
    const backdrop = join(here, "../src/styles/backdrop");
    for (const file of ["brofjorden-fog.webp", "brofjorden.webp"]) expect(statSync(join(backdrop, file)).size).toBeLessThan(30_000);
    // Their source, author and licence travel with them, and into the site's notices.
    const about = readFileSync(join(backdrop, "README.md"), "utf8");
    for (const page of ["File:Fog_over_Brofjorden_3.jpg", "File:Waxing_half_moon_over_Brofjorden_1.jpg"]) expect(about).toContain(`https://commons.wikimedia.org/wiki/${page}`);
    expect(about).toMatch(/W\.carter[\s\S]*CC0/);
    expect(readFileSync(join(here, "../vite.config.ts"), "utf8")).toContain('"src/styles/backdrop/README.md"');
  });
});

describe("stages", () => {
  const glass = THEMES.find((t) => t.id === "glass")!;
  const demo = glass.demos.find((d) => d.slug === "button") ?? glass.demos[0];

  it("makes a component's preview a stage in the page's theme", () => {
    const { getByTestId } = render(<ComponentPage theme={glass} demo={demo} />);
    expect(getByTestId("preview-stage").getAttribute("data-kiln-stage")).toBe("glass");
    expect(getByTestId("preview-stage").closest("section")?.hasAttribute("data-kiln-stage")).toBe(false);
  });

  it("names the theme", () => {
    expect(stageProps(glass)).toEqual({ "data-kiln-stage": "glass" });
    expect(stageProps("porcelain")).toEqual({ "data-kiln-stage": "porcelain" });
    expect(stageProps("glass", "follow")).toEqual({ "data-kiln-stage": "glass", "data-kiln-stage-mode": "follow" });
  });
});

describe("layers in previews", () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
  });

  it.each(["porcelain", "glass"])("opens a preview's layers inside its %s stage and the shell's palette outside every stage", async (id) => {
    const theme = THEMES.find((t) => t.id === id)!;
    const demo = theme.demos.find((d) => d.category === "overlays" && d.slug === "dialog")!;
    await loadExample(id, demo);
    render(
      <MotionConfig reducedMotion="always">
        <SearchPalette theme={theme} />
        <div {...stageProps(theme)} data-testid="stage">
          <Live theme={theme} demo={demo} place="page" />
        </div>
      </MotionConfig>,
    );
    const stage = screen.getByTestId("stage");
    const open = await within(stage).findByRole("button");
    // Every preview is a layer container.
    expect(stage.querySelector("[data-kiln-layer-container]")).not.toBeNull();
    await act(async () => {
      open.focus();
      fireEvent.click(open);
    });
    const dialog = await screen.findByRole("dialog");
    expect(dialog.closest("[data-kiln-stage]")).toBe(stage);

    // "/" opens the shell's palette, which is no stage's.
    await act(async () => {
      fireEvent.keyDown(document.body, { key: "/" });
    });
    const palette = await screen.findByRole("dialog", { name: "Search components" });
    expect(palette.closest("[data-kiln-stage]")).toBeNull();
  });

  it("gives a preview that opens a dialog room for it", async () => {
    const porcelain = THEMES.find((t) => t.id === "porcelain")!;
    const dialog = porcelain.demos.find((d) => d.category === "overlays" && d.slug === "dialog")!;
    const button = porcelain.demos.find((d) => d.category === "actions" && d.slug === "button")!;
    await Promise.all([loadExample("porcelain", dialog), loadExample("porcelain", button)]);
    const { container, rerender } = render(<Live theme={porcelain} demo={dialog} place="tile" />);
    const box = () => container.querySelector<HTMLElement>("[data-kiln-layer-container]")!;
    expect(parseFloat(box().style.minHeight)).toBeGreaterThanOrEqual(300);
    expect(box().style.overflow).toBe("clip");
    rerender(<Live theme={porcelain} demo={button} place="tile" />);
    // One that opens nothing keeps its own size and lets its shadows show past its edge.
    expect(box().style.minHeight).toBe("");
    expect(box().style.overflow).toBe("visible");
  });
});

describe("the drawn hand", () => {
  it("has a demo for every script", () => {
    const play = join(dirname(fileURLToPath(import.meta.url)), "../src/gallery/play");
    const scripts = readdirSync(play, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((category) => readdirSync(join(play, category.name)).map((file) => `${category.name}/${file.replace(/\.ts$/, "")}`));
    const demos = new Set(THEMES[0]!.demos.map((demo) => `${demo.category}/${demo.slug}`));
    expect(scripts.length).toBeGreaterThan(80);
    expect(scripts.filter((script) => !demos.has(script))).toEqual([]);
  });

  // In a test the hand runs instant, as under reduced motion: every step at once, with nothing drawn.
  const setup = ({ instant = true } = {}) => {
    const onClick = vi.fn();
    const onEnter = vi.fn();
    const onLeave = vi.fn();
    render(
      <div data-kiln-stage="">
        <div data-testid="root">
          <input aria-label="Name" />
          <button type="button" onClick={onClick} onPointerEnter={onEnter} onPointerLeave={onLeave}>
            Book a seat
          </button>
        </div>
      </div>,
    );
    const root = screen.getByTestId("root");
    const stage = root.parentElement!;
    const controller = new AbortController();
    const hand = createHand({ root, stage, place: "page", instant, signal: controller.signal, draw: () => {} });
    return { hand, controller, onClick, onEnter, onLeave };
  };

  it("presses with the events the demo's own code listens for, and leaves focus and the page alone", async () => {
    const { hand, onClick, onEnter } = setup();
    const field = screen.getByLabelText("Name");
    field.focus();
    await act(() => hand.press(text("Book a seat")));
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(field);
    expect(window.scrollY).toBe(0);
    hand.release();
  });

  it("drags in a few moves even when nothing is animated, so a control can tell a drag from a press", async () => {
    const { hand } = setup();
    const button = screen.getByRole("button");
    button.getBoundingClientRect = () => new DOMRect(0, 0, 200, 40);
    const moves: number[] = [];
    button.addEventListener("pointermove", (event) => event.buttons && moves.push(event.clientX));
    await act(() => hand.drag({ target: button, x: 0.75 }, { target: button, x: 0.25 }));
    expect(moves).toEqual([135, 100, 50]);
    hand.release();
  });

  it("does the rest at once when time runs out, and still rests where its script ends", async () => {
    const { hand, onClick, onEnter, onLeave } = setup({ instant: false });
    const play = (async () => {
      await hand.hover(text("Book a seat"), 60_000);
      await hand.press(text("Book a seat"));
      await hand.wait(60_000);
      hand.stay();
    })();
    await act(async () => {
      await vi.waitFor(() => expect(onEnter).toHaveBeenCalled());
      hand.finish();
      await play;
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    hand.release();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("stops, with nothing left pressed, as soon as its play is called off", async () => {
    const { hand, controller } = setup();
    controller.abort();
    await expect(hand.press("button")).rejects.toBeInstanceOf(Stopped);
    hand.release();
  });
});
