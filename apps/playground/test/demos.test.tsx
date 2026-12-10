// Every demo must mount in Light and in Dark, with full and with reduced motion, without a runtime
// error or a React warning, and pass axe's WCAG 2.2 A/AA rules (colour contrast is checked separately
// by `pnpm check:contrast`, since jsdom cannot paint).
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEMES, type Demo } from "../src/demos";

const errors: string[] = [];
beforeEach(() => {
  errors.length = 0;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
});
afterEach(() => vi.restoreAllMocks());

function mount(demo: Demo, theme: "light" | "dark", reduced: boolean) {
  return render(
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <div className={theme === "dark" ? "dark" : undefined}>
        <main>{demo.render()}</main>
      </div>
    </MotionConfig>,
  );
}

const ALL = THEMES.flatMap((theme) => theme.demos.map((demo) => [`${theme.id}/${demo.category}/${demo.slug}`, demo] as const));

describe.each(ALL)("%s", (_, demo) => {
  it("mounts in Light and Dark, with and without motion, cleanly", () => {
    mount(demo, "light", false).unmount();
    mount(demo, "dark", true).unmount();
    expect(errors).toEqual([]);
  });

  it("passes axe (WCAG 2.2 A and AA)", async () => {
    const { container } = mount(demo, "light", true);
    const result = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    const violations = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
    expect(violations).toEqual([]);
  });
});

// Each demo is also the source of its component's catalog entry (scripts/catalog.mjs), so every component and
// block needs one, with search keywords.
describe.each(THEMES.map((theme) => [theme.id, theme] as const))("coverage: %s", (id, theme) => {
  const root = join(__dirname, `../../../packages/kiln/src/themes/${id}`);
  const files = (dir: string, skip: string[] = []) =>
    readdirSync(dir)
      .filter((f) => f.endsWith(".tsx") && !skip.includes(f))
      .map((f) => f.replace(/\.tsx$/, ""));

  it("has a demo for every component", () => {
    const groups = readdirSync(join(root, "components")).filter((d) => statSync(join(root, "components", d)).isDirectory());
    const slugs = groups.flatMap((group) => files(join(root, "components", group)));
    const demoed = new Set(theme.demos.filter((d) => d.category !== "blocks").map((d) => d.slug));
    expect(slugs.filter((s) => !demoed.has(s))).toEqual([]);
    // The catalog finds a component at components/<category>/<slug>.tsx, so the demo's category must match the folder.
    const misfiled = theme.demos.filter((d) => d.category !== "blocks" && !existsSync(join(root, "components", d.category, `${d.slug}.tsx`)));
    expect(misfiled.map((d) => `${d.category}/${d.slug}`)).toEqual([]);
  });

  it("has a demo for every block", () => {
    const slugs = files(join(root, "blocks"));
    const demoed = theme.demos.filter((d) => d.category === "blocks").map((d) => d.slug);
    expect(demoed.sort()).toEqual(slugs.sort());
  });

  it("gives every demo a summary and at least three search keywords", () => {
    const thin = theme.demos.filter((d) => d.summary.length < 20 || d.keywords.length < 3).map((d) => d.slug);
    expect(thin).toEqual([]);
  });
});
