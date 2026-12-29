// Glass shares the examples but adds hosts, canvases and moving selections. Exercise both trees.
// Pure token themes share Porcelain's list and markup, and jsdom does not paint their CSS.
// Every demo must mount in Light and in Dark, with full and with reduced motion, without a runtime
// error or a React warning, and pass axe's WCAG 2.2 A/AA rules (colour contrast is checked separately
// by `pnpm check:contrast`, since jsdom cannot paint).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { GlassSurfaces } from "@kilnui/react/glass";
import { render } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Example, loadExample, THEMES, type Demo } from "../src/demos";
import { wordsOf } from "../src/demos/words";
import { violations } from "./axe";

const errors: string[] = [];
beforeEach(() => {
  errors.length = 0;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
});
afterEach(() => vi.restoreAllMocks());

function mount(id: string, demo: Demo, theme: "light" | "dark", reduced: boolean) {
  const example = <Example theme={id} demo={demo} />;
  return render(
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <div className={theme === "dark" ? "dark" : undefined}>
        <main>{id === "glass" ? <GlassSurfaces>{example}</GlassSurfaces> : example}</main>
      </div>
    </MotionConfig>,
  );
}

const lists = THEMES.filter((theme, i) => theme.id === "glass" || THEMES.findIndex((t) => t.demos === theme.demos) === i);
const ALL = lists.flatMap((theme) => theme.demos.map((demo) => [`${theme.id}/${demo.category}/${demo.slug}`, theme.id, demo] as const));

// `pnpm check` runs the demos in parts at the same time: KILN_DEMOS="2/3" is every third demo, from the second. For one
// category or demo, use the name: vitest run test/demos.test.tsx -t "porcelain/charts/".
const [part = 1, parts = 1] = (process.env.KILN_DEMOS ?? "1/1").split("/").map(Number);
const PART = ALL.filter((_, i) => i % parts === part - 1);

describe.each(PART)("%s", (_, id, demo) => {
  beforeAll(async () => {
    await loadExample(id, demo);
  });

  it("mounts in Light and Dark, with and without motion, cleanly", () => {
    mount(id, demo, "light", false).unmount();
    mount(id, demo, "dark", true).unmount();
    expect(errors).toEqual([]);
  });

  it("passes axe (WCAG 2.2 A and AA)", async () => {
    const { container } = mount(id, demo, "light", true);
    if (id === "glass" && demo.category === "blocks") {
      expect(container.querySelector("[data-kiln-glass]")).toBeTruthy();
      expect(container.querySelector(":is(.bg-page,.bg-backdrop):not(.kiln-glass-canvas,.kiln-glass-panel,.kiln-glass-bar,.kiln-glass-rail)")).toBeNull();
    }
    if (id === "porcelain") expect(container.querySelector("[data-kiln-glass]")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});

// Each demo is also the source of its component's catalog entry (scripts/catalog.mjs), so every component and
// block needs one, with search keywords.
const themesDir = join(__dirname, "../../../packages/kiln/src/themes");
it("registers every theme the SDK ships", () => {
  const ids = readdirSync(themesDir).filter((id) => existsSync(join(themesDir, id, "theme.json")));
  expect(THEMES.map((theme) => theme.id).sort()).toEqual(ids.sort());
});

describe.each(THEMES.map((theme) => [theme.id, theme] as const))("coverage: %s", (id, theme) => {
  const descriptor = JSON.parse(readFileSync(join(themesDir, id, "theme.json"), "utf8"));
  const root = join(themesDir, descriptor.extends ?? id);
  const files = (dir: string, skip: string[] = []) =>
    readdirSync(dir)
      .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".d.ts") && f !== "index.ts" && !skip.includes(f))
      .map((f) => f.replace(/\.tsx?$/, ""));
  // A theme's module is .tsx, or .ts for a theme such as Liquid Glass whose modules re-export Porcelain's.
  const module = (dir: string, slug: string) => existsSync(join(dir, `${slug}.tsx`)) || existsSync(join(dir, `${slug}.ts`));

  it("has a demo for every component", () => {
    const groups = readdirSync(join(root, "components")).filter((d) => statSync(join(root, "components", d)).isDirectory());
    const slugs = groups.flatMap((group) => files(join(root, "components", group)));
    const demoed = new Set(theme.demos.filter((d) => d.category !== "blocks").map((d) => d.slug));
    expect(slugs.filter((s) => !demoed.has(s))).toEqual([]);
    // The catalog finds a component at components/<category>/<slug>.tsx, so the demo's category must match the folder.
    const misfiled = theme.demos.filter((d) => d.category !== "blocks" && !module(join(root, "components", d.category), d.slug));
    expect(misfiled.map((d) => `${d.category}/${d.slug}`)).toEqual([]);
  });

  it("has a demo for every block", () => {
    // parts is the blocks' shared panel and helpers, not a block.
    const slugs = files(join(root, "blocks"), ["parts.tsx", "parts.ts"]);
    const demoed = theme.demos.filter((d) => d.category === "blocks").map((d) => d.slug);
    expect(demoed.sort()).toEqual(slugs.sort());
  });

  it("gives every demo a summary and at least three search keywords", () => {
    const thin = theme.demos.filter((d) => d.summary.length < 20 || wordsOf(d, theme.id).length < 3).map((d) => d.slug);
    expect(thin).toEqual([]);
  });
});
