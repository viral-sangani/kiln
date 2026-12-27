// Preview stages: the shell stays Porcelain in every theme, and a theme's own look (Liquid Glass) applies only inside
// the previews and the layers they open. See src/gallery/stage.ts and src/styles/scope-css.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "../src/demos";
import { ComponentPage } from "../src/gallery/ComponentPage";
import { SearchPalette } from "../src/gallery/Search";
import { stageProps } from "../src/gallery/stage";
import { Live } from "../src/gallery/Live";
import { Stopped, createHand, text } from "../src/gallery/play/engine";
import { loadExample } from "../src/demos";
import { LIGHT_SURFACES, lightPhotoStage, onPhoto, ownImports, scopeCss, scopeSelectors, stageScope } from "../src/styles/scope-css";

const glassDir = join(dirname(fileURLToPath(import.meta.url)), "../../../packages/kiln/src/themes/glass");
const read = (file: string) => readFileSync(join(glassDir, file), "utf8");
const scope = stageScope("glass");

/** The selectors of every style rule in `css` (comments removed, at-rule preludes skipped). */
const selectorsOf = (css: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*\}/g)]
    .map((m) => m[1].trim())
    .filter((sel) => !sel.startsWith("@"));

describe("scopeCss", () => {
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
    expect(scopeSelectors(".dark", "[s]")).toBe(".dark :is([s]),\n:is([s]).dark");
    expect(scopeSelectors('.x:is(.a, .b), [class*="bg-scrim/"]', "[s]").split(",\n")).toHaveLength(4);
  });

  it("keeps Light and Dark apart on Liquid Glass's previews: Light only adjusts what sits straight on the photo", () => {
    // The theme's .dark values go only to .dark ancestors, never to every preview.
    const scoped = scopeCss(read("tokens.css"), scope);
    for (const sel of selectorsOf(scoped).filter((s) => s.includes(".dark"))) expect(sel).toMatch(/^\.dark :is\(|\)\.dark$/);

    const rules = onPhoto("glass", read("tokens.css"));
    const [onStage, onSurface] = rules.split(/\n}\n/);
    const value = (block: string, token: string) => block.match(new RegExp(`${token}: ([^;]+);`))?.[1];
    const tokens = read("tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const darkBlock = tokens.slice(tokens.indexOf("\n.dark {"));
    // Straight on the photo: Dark's ink and lines. On a light surface inside: Light's.
    expect(value(onStage, "--kiln-ink")).toBe(darkBlock.match(/--kiln-ink: ([^;]+);/)![1]);
    expect(value(onSurface, "--kiln-ink")).toBe(tokens.match(/--kiln-ink: ([^;]+);/)![1]);
    expect(value(onStage, "--kiln-line")).toBe("oklch(1 0 0 / 0.15)");
    expect(value(onStage, "--kiln-ink-faint")).toBeDefined();
    // Surfaces themselves keep Light's values: panels, menus and pages stay light.
    for (const token of ["--kiln-panel", "--kiln-float", "--kiln-page", "--kiln-backdrop", "--kiln-contrast"]) expect(rules).not.toContain(`${token}:`);
    expect(onPhoto("porcelain", read("tokens.css"))).toBe("");

    document.body.innerHTML = `<html-root class="dark"><div data-kiln-stage="glass" id="darkPreview"></div></html-root>
      <div data-kiln-stage="glass" id="preview"><div class="bg-panel/85" id="card"></div><span id="bare"></span></div>
      <div data-kiln-stage="glass" data-kiln-stage-mode="follow" id="tokens"></div><div data-kiln-stage-layer="glass" id="layer"></div>`;
    const stage = lightPhotoStage("glass");
    const matches = (id: string, sel: string) => document.getElementById(id)!.matches(sel);
    expect(["preview", "darkPreview", "tokens", "layer"].map((id) => matches(id, stage))).toEqual([true, false, false, false]);
    expect(matches("card", `:where(${stage}) :is(${LIGHT_SURFACES})`)).toBe(true);
    expect(matches("bare", `:where(${stage}) :is(${LIGHT_SURFACES})`)).toBe(false);

    // A chosen segment's light thumb is a child under its label, or slides under it: that segment reads as light too.
    document.body.innerHTML = `<div data-kiln-stage="glass">
      <div class="bg-tint"><button id="on" aria-checked="true"><span class="absolute inset-0 -z-10 bg-panel"></span>Week</button><button id="off" aria-checked="false">Day</button></div>
      <div class="bg-tint" id="track"><span class="absolute inset-y-1 bg-panel"></span><button id="light" aria-checked="true"></button><button id="dark" aria-checked="false"></button></div></div>`;
    expect(["on", "off", "track", "light", "dark"].map((id) => matches(id, `:where(${stage}) :is(${LIGHT_SURFACES})`))).toEqual([true, false, false, true, false]);
    document.body.innerHTML = "";
  });

  it("paints no gradient behind Liquid Glass: a flat page, black in Dark, and a photograph behind its previews", () => {
    const tokens = read("tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect([...tokens.matchAll(/--kiln-glass-ambient:\s*([^;]+);/g)].map((m) => m[1])).toEqual(["none"]);
    const dark = tokens.slice(tokens.indexOf("\n.dark {"));
    expect(dark).toContain("--kiln-page: oklch(0 0 0);");
    expect(dark).toContain("--kiln-backdrop: oklch(0 0 0);");

    const stage = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/styles/glass.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    // A small photograph, with a tiny inline copy under it so the stage is never blank while it loads.
    expect(stage).toMatch(/\[data-kiln-stage="glass"\]:not\(\[data-kiln-stage-mode\]\) \{\s*background-color: #[0-9a-f]{6};\s*background-image: url\("\.\/backdrop\/brofjorden\.webp"\), url\("data:image\/webp;base64,/);
    expect(stage).not.toContain("gradient(");
    const backdrop = join(dirname(fileURLToPath(import.meta.url)), "../src/styles/backdrop");
    expect(statSync(join(backdrop, "brofjorden.webp")).size).toBeLessThan(60_000);
    // Its source, author and licence travel with it, and into the site's notices.
    expect(readFileSync(join(backdrop, "README.md"), "utf8")).toMatch(/commons\.wikimedia\.org[\s\S]*W\.carter[\s\S]*CC0/);
    expect(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../vite.config.ts"), "utf8")).toContain('"src/styles/backdrop/README.md"');
    // Dark utilities follow the page's mode inside a preview, as everywhere else.
    expect(stage).not.toContain("@custom-variant dark");
    // Light's WebGL glass is tinted white over the photo, not read as a dark page.
    expect(stage).toMatch(/:not\(\.dark \*\) \{[^}]*--glass-tint: #ffffff;/);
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

  it("opens a preview's layers inside its stage, so they wear its theme, and the shell's palette outside every stage", async () => {
    const porcelain = THEMES.find((t) => t.id === "porcelain")!;
    const demo = porcelain.demos.find((d) => d.category === "overlays" && d.slug === "dialog")!;
    await loadExample("porcelain", demo);
    render(
      <MotionConfig reducedMotion="always">
        <SearchPalette theme={porcelain} />
        <div {...stageProps(porcelain)} data-testid="stage">
          <Live theme={porcelain} demo={demo} place="page" />
        </div>
      </MotionConfig>,
    );
    const stage = screen.getByTestId("stage");
    // Every preview is a layer container.
    expect(stage.querySelector("[data-kiln-layer-container]")).not.toBeNull();
    const open = stage.querySelector<HTMLButtonElement>("button")!;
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
  const setup = (onClick = vi.fn(), onEnter = vi.fn()) => {
    render(
      <div data-kiln-stage="">
        <div data-testid="root">
          <input aria-label="Name" />
          <button type="button" onClick={onClick} onPointerEnter={onEnter}>
            Book a seat
          </button>
        </div>
      </div>,
    );
    const root = screen.getByTestId("root");
    const stage = root.parentElement!;
    const controller = new AbortController();
    const hand = createHand({ root, stage, place: "page", instant: true, signal: controller.signal, draw: () => {} });
    return { hand, controller, onClick, onEnter };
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

  it("stops, with nothing left pressed, as soon as its play is called off", async () => {
    const { hand, controller } = setup();
    controller.abort();
    await expect(hand.press("button")).rejects.toBeInstanceOf(Stopped);
    hand.release();
  });
});
