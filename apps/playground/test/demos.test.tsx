// Every demo must mount in Light and in Dark, with full and with reduced motion, without a runtime
// error or a React warning, and pass axe's WCAG 2.2 A/AA rules (colour contrast is checked separately
// by `pnpm check:contrast`, since jsdom cannot paint).
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_DEMOS, type Demo } from "../src/demos";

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

describe.each(ALL_DEMOS.map((d) => [`${d.category}/${d.slug}`, d] as const))("%s", (_, demo) => {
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

describe("coverage", () => {
  it("has a demo for every Kiln component", () => {
    const root = join(__dirname, "../../../packages/kiln/src/components");
    const slugs = readdirSync(root)
      .filter((d) => statSync(join(root, d)).isDirectory())
      .flatMap((d) => readdirSync(join(root, d)).map((f) => f.replace(/\.tsx$/, "")));
    const demoed = new Set(ALL_DEMOS.filter((d) => d.origin === "ported").map((d) => d.slug));
    expect(slugs.filter((s) => !demoed.has(s))).toEqual([]);
  });
});
