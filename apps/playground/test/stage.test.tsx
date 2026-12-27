// Preview stages: the shell stays Porcelain in every theme, and a theme's own look (Liquid Glass) applies only inside
// the previews and the layers they open. See src/gallery/stage.ts and src/styles/scope-css.ts.
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button, Dialog, DropdownMenu, Input } from "@kiln/ui/porcelain";
import { THEMES } from "../src/demos";
import { ComponentPage } from "../src/gallery/ComponentPage";
import { SearchPalette } from "../src/gallery/Search";
import { markStageLayers, SHELL_LAYER, stageProps } from "../src/gallery/stage";
import { LIGHT_SURFACES, lightBlackStage, onBlack, ownImports, scopeCss, scopeSelectors, stageScope } from "../src/styles/scope-css";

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

  it("keeps Light and Dark apart on Liquid Glass's black previews: Light only adjusts what sits straight on the black", () => {
    // The theme's .dark values go only to .dark ancestors, never to every preview.
    const scoped = scopeCss(read("tokens.css"), scope);
    for (const sel of selectorsOf(scoped).filter((s) => s.includes(".dark"))) expect(sel).toMatch(/^\.dark :is\(|\)\.dark$/);

    const rules = onBlack("glass", read("tokens.css"));
    const [onStage, onSurface] = rules.split(/\n}\n/);
    const value = (block: string, token: string) => block.match(new RegExp(`${token}: ([^;]+);`))?.[1];
    const tokens = read("tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const darkBlock = tokens.slice(tokens.indexOf("\n.dark {"));
    // Straight on black: Dark's ink and lines. On a light surface inside: Light's.
    expect(value(onStage, "--kiln-ink")).toBe(darkBlock.match(/--kiln-ink: ([^;]+);/)![1]);
    expect(value(onSurface, "--kiln-ink")).toBe(tokens.match(/--kiln-ink: ([^;]+);/)![1]);
    expect(value(onStage, "--kiln-line")).toBe("oklch(1 0 0 / 0.15)");
    expect(value(onStage, "--kiln-ink-faint")).toBeDefined();
    // Surfaces themselves keep Light's values: panels, menus and pages stay light.
    for (const token of ["--kiln-panel", "--kiln-float", "--kiln-page", "--kiln-backdrop", "--kiln-contrast"]) expect(rules).not.toContain(`${token}:`);
    expect(onBlack("porcelain", read("tokens.css"))).toBe("");

    document.body.innerHTML = `<html-root class="dark"><div data-kiln-stage="glass" id="darkPreview"></div></html-root>
      <div data-kiln-stage="glass" id="preview"><div class="bg-panel/85" id="card"></div><span id="bare"></span></div>
      <div data-kiln-stage="glass" data-kiln-stage-mode="follow" id="tokens"></div><div data-kiln-stage-layer="glass" id="layer"></div>`;
    const stage = lightBlackStage("glass");
    const matches = (id: string, sel: string) => document.getElementById(id)!.matches(sel);
    expect(["preview", "darkPreview", "tokens", "layer"].map((id) => matches(id, stage))).toEqual([true, false, false, false]);
    expect(matches("card", `:where(${stage}) :is(${LIGHT_SURFACES})`)).toBe(true);
    expect(matches("bare", `:where(${stage}) :is(${LIGHT_SURFACES})`)).toBe(false);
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
    // Light's WebGL glass is tinted white on the black, not read as a dark page.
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

describe("markStageLayers", () => {
  let stop = () => {};
  afterEach(() => {
    stop();
    cleanup();
    document.body.innerHTML = "";
  });

  const flush = () => act(() => Promise.resolve());

  it("marks a layer that opens in <body> from a stage, and not one from the shell", async () => {
    document.body.innerHTML = `<div id="root"><button id="shell">Search</button><div data-kiln-stage="glass"><button id="trigger">Open</button></div></div>`;
    stop = markStageLayers();

    document.getElementById("trigger")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    const menu = document.createElement("div");
    document.body.append(menu);
    await flush();
    expect(menu.getAttribute("data-kiln-stage-layer")).toBe("glass");

    document.getElementById("shell")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    const palette = document.createElement("div");
    document.body.append(palette);
    await flush();
    expect(palette.hasAttribute("data-kiln-stage-layer")).toBe(false);
  });

  it("follows a layer opened from inside another, and one that mounts in an open dialog", async () => {
    document.body.innerHTML = `<div id="root"><div data-kiln-stage="glass"><button id="trigger">Open</button></div><dialog open id="full"></dialog></div>`;
    stop = markStageLayers();
    document.getElementById("trigger")!.dispatchEvent(new Event("focusin", { bubbles: true }));
    const menu = document.createElement("div");
    document.body.append(menu);
    await flush();
    menu.dispatchEvent(new Event("pointerover", { bubbles: true }));
    const submenu = document.createElement("div");
    document.getElementById("full")!.append(submenu);
    await flush();
    expect(submenu.getAttribute("data-kiln-stage-layer")).toBe("glass");
  });

  // The regression: a dialog that focuses its first field on open fires focusin from inside itself before the observer
  // has reported (and marked) it, which used to read as "the shell" and leave a Glass dialog Porcelain.
  it.each([
    ["pointer", (el: Element) => el.dispatchEvent(new Event("pointerdown", { bubbles: true }))],
    ["keyboard", (el: Element) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))],
  ])("keeps the stage of a dialog opened by %s that focuses inside itself at once", async (_, open) => {
    document.body.innerHTML = `<div id="root"><div data-kiln-stage="glass"><button id="trigger">Open</button></div></div>`;
    stop = markStageLayers();
    open(document.getElementById("trigger")!);
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `<input id="field" />`;
    document.body.append(dialog);
    // Same task, before any microtask: the observer has not run yet.
    document.getElementById("field")!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    expect(dialog.getAttribute("data-kiln-stage-layer")).toBe("glass");

    // A menu opened from inside it mounts in the dialog and is glass too.
    document.getElementById("field")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const menu = document.createElement("div");
    dialog.append(menu);
    await flush();
    expect(menu.getAttribute("data-kiln-stage-layer")).toBe("glass");
  });

  it("gives a layer that mounts inside a marked one that layer's mark, whatever was touched last", async () => {
    document.body.innerHTML = `<div id="root"><button id="shell">Home</button></div><dialog open data-kiln-stage-layer="glass" id="d"></dialog>`;
    stop = markStageLayers();
    document.getElementById("shell")!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    const nested = document.createElement("div");
    document.getElementById("d")!.append(nested);
    await flush();
    expect(nested.getAttribute("data-kiln-stage-layer")).toBe("glass");
  });

  it("never marks a shell layer, even when \"/\" is pressed on a stage's button", async () => {
    document.body.innerHTML = `<div id="root"><div data-kiln-stage="glass"><button id="trigger">Open</button></div></div>`;
    stop = markStageLayers();
    document.getElementById("trigger")!.dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true }));
    const palette = document.createElement("dialog");
    palette.innerHTML = `<div class="${SHELL_LAYER}"><input id="q" /></div>`;
    document.body.append(palette);
    document.getElementById("q")!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    expect(palette.hasAttribute("data-kiln-stage-layer")).toBe(false);
    // Nor what opens inside it, and focus in it counts as the shell.
    const inner = document.createElement("div");
    palette.append(inner);
    const after = document.createElement("div");
    document.body.append(after);
    await flush();
    expect(inner.hasAttribute("data-kiln-stage-layer")).toBe(false);
    expect(after.hasAttribute("data-kiln-stage-layer")).toBe(false);
  });

  it("takes the mark off a layer whose shell content arrives after it was marked", async () => {
    document.body.innerHTML = `<div id="root"><div data-kiln-stage="glass"><button id="trigger">Open</button></div></div>`;
    stop = markStageLayers();
    document.getElementById("trigger")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    const host = document.createElement("div");
    document.body.append(host);
    await flush();
    expect(host.getAttribute("data-kiln-stage-layer")).toBe("glass");
    const panel = document.createElement("div");
    panel.className = SHELL_LAYER;
    host.append(panel);
    await flush();
    expect(host.hasAttribute("data-kiln-stage-layer")).toBe(false);
  });

  it("stops listening and observing when stopped, and can be stopped twice", async () => {
    document.body.innerHTML = `<div id="root"><div data-kiln-stage="glass"><button id="trigger">Open</button></div></div>`;
    const end = markStageLayers();
    document.getElementById("trigger")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    const pending = document.createElement("div");
    document.body.append(pending);
    end();
    end();
    const later = document.createElement("div");
    document.body.append(later);
    await flush();
    expect(pending.hasAttribute("data-kiln-stage-layer")).toBe(false);
    expect(later.hasAttribute("data-kiln-stage-layer")).toBe(false);
  });

  it("marks a real Dialog opened from a stage, and the menu inside it, but not the shell's search palette", async () => {
    stop = markStageLayers();
    const glass = THEMES.find((t) => t.id === "glass")!;
    render(
      <MotionConfig reducedMotion="always">
        <SearchPalette theme={glass} />
        <div {...stageProps("glass")}>
          <Dialog trigger={<Button>Rename</Button>} title="Rename file">
            <Input label="Name" defaultValue="report.pdf" />
            <DropdownMenu trigger={<Button variant="secondary">More</Button>} items={[{ id: "copy", label: "Copy link" }]} />
          </Dialog>
        </div>
      </MotionConfig>,
    );
    const rename = screen.getByRole("button", { name: "Rename" });
    await act(async () => {
      rename.focus();
      fireEvent.keyDown(rename, { key: "Enter" });
      fireEvent.click(rename);
    });
    const dialog = screen.getByRole("dialog", { name: "Rename file" });
    expect(dialog.closest("[data-kiln-stage]")).toBeNull();
    expect(dialog.closest("[data-kiln-stage-layer]")?.getAttribute("data-kiln-stage-layer")).toBe("glass");

    const more = screen.getByRole("button", { name: "More" });
    await act(async () => {
      more.focus();
      fireEvent.keyDown(more, { key: "ArrowDown" });
    });
    expect(screen.getByRole("menu").closest("[data-kiln-stage-layer]")?.getAttribute("data-kiln-stage-layer")).toBe("glass");
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    });

    // "/" pressed on a stage's button opens the shell's palette, which stays Porcelain.
    await act(async () => {
      rename.focus();
      fireEvent.keyDown(rename, { key: "/" });
    });
    const palette = await screen.findByRole("dialog", { name: "Search components" });
    expect(palette.closest("[data-kiln-stage-layer]")).toBeNull();
  });
});
