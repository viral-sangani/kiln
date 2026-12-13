// beUI's previews that draw with Paper Shaders, and what the beUI port may import. originals.test.tsx mounts every
// beUI preview; this checks what jsdom, which has no WebGL, shows in place of a shader, and that the shader package
// stays at an Apache-2.0 release (0.0.76, the version beUI pins, is PolyForm Shield).
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { leftOut, previews } from "../src/originals/beui";

const BEUI = join(import.meta.dirname, "../src/originals/beui");

afterEach(() => vi.restoreAllMocks());

describe("beUI's shader previews", () => {
  it.each([
    ["shader-background", 1],
    ["carousel", 8],
  ])("%s shows a labelled still stand-in for each shader where WebGL 2 is missing", async (slug, shaders) => {
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void errors.push(args.map(String).join(" ")));
    const Preview = await previews[slug]!.load();
    const view = render(<Preview dark={false} />);
    await act(async () => {});
    const stills = view.container.querySelectorAll("[data-shader-fallback]");
    expect(stills).toHaveLength(shaders);
    for (const still of stills) {
      expect(still.textContent).toBe("Still stand-in: WebGL 2 is unavailable");
      expect((still as HTMLElement).style.background).toContain("linear-gradient");
    }
    expect(view.container.querySelector("canvas")).toBeNull();
    view.unmount();
    expect(errors).toEqual([]);
  });

  it("leave no matching Kiln demo out", () => {
    expect(leftOut).toEqual({});
  });

  it("use an Apache-2.0 release of Paper Shaders, with its NOTICE", () => {
    const require = createRequire(import.meta.url);
    const react = join(require.resolve("@paper-design/shaders-react"), "../..");
    const core = join(createRequire(join(react, "package.json")).resolve("@paper-design/shaders"), "../..");
    for (const dir of [react, core]) {
      const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      expect(pkg.version).toBe("0.0.82");
      expect(pkg.license).toBe("Apache-2.0");
      expect(readFileSync(join(dir, "LICENSE"), "utf8")).toContain("Apache License");
      expect(readFileSync(join(dir, "NOTICE"), "utf8")).toContain("Powered by Paper Shaders");
    }
  });
});

describe("the beUI port", () => {
  it("imports packages by name, never from another package's node_modules", () => {
    const files = readdirSync(BEUI, { recursive: true, encoding: "utf8" }).filter((f) => /\.(tsx?|mjs)$/.test(f));
    const reaching = files.filter((f) => /from\s+["'][^"']*node_modules\//.test(readFileSync(join(BEUI, f), "utf8")));
    expect(reaching).toEqual([]);
  });
});
