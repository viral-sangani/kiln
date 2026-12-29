// core/tailwind-sources.mjs: which theme files Tailwind scans. A file left out means a component ships unstyled, so
// these check that it follows imports far enough, and that it falls back to everything whenever it can't be sure.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { importsOf, resolveSubpath, themeSources, usedFiles } from "../src/core/tailwind-sources.mjs";

const temp: string[] = [];
afterAll(() => temp.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function write(root: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}

// Use the package's real conditional exports, including aliases that share the same physical modules.
const EXPORTS = JSON.parse(readFileSync(join(__dirname, "../package.json"), "utf8")).exports;
const shared = Object.keys(EXPORTS).filter((key) => key !== "./porcelain" && EXPORTS[key].default === EXPORTS["./porcelain"].default);

/** A project with a tiny built Kiln in node_modules: Button uses Spinner, Card stands alone, AppShell uses Button. */
function fixture(app: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "kiln-sources-"));
  temp.push(dir);
  const node = (imports: string[], names: string[], reexports: { from: string; names: [string, string][] | null }[] = []) => ({ imports, names, reexports });
  const modules = {
    "index.js": node(["core/motion.js"], ["springs"]),
    "core/motion.js": node([], ["springs"]),
    "themes/porcelain/index.js": node(["themes/porcelain/components/index.js"], [], [{ from: "themes/porcelain/components/index.js", names: null }]),
    "themes/porcelain/components/index.js": node(
      ["themes/porcelain/components/actions/button.js", "themes/porcelain/components/surfaces/card.js", "themes/porcelain/components/feedback/spinner.js"],
      [],
      [
        { from: "themes/porcelain/components/actions/button.js", names: null },
        { from: "themes/porcelain/components/surfaces/card.js", names: [["Card", "Card"], ["CardProps", "CardProps"]] },
        { from: "themes/porcelain/components/feedback/spinner.js", names: null },
      ],
    ),
    "themes/porcelain/components/actions/button.js": node(["core/motion.js", "themes/porcelain/components/feedback/spinner.js"], ["Button", "ButtonProps"]),
    "themes/porcelain/components/feedback/spinner.js": node([], ["Spinner"]),
    "themes/porcelain/components/surfaces/card.js": node([], ["Card", "CardProps"]),
    "themes/porcelain/blocks/index.js": node(["themes/porcelain/blocks/app-shell.js"], [], [{ from: "themes/porcelain/blocks/app-shell.js", names: null }]),
    "themes/porcelain/blocks/app-shell.js": node(["themes/porcelain/components/actions/button.js"], ["AppShell"]),
  };
  const kiln = join(dir, "node_modules/@kilnui/react");
  write(kiln, {
    "package.json": JSON.stringify({ name: "@kilnui/react", exports: EXPORTS }),
    "dist/sources.json": JSON.stringify({ version: 1, modules }),
    "dist/themes/porcelain/sources.mjs": "",
  });
  write(dir, { "package.json": JSON.stringify({ name: "app", dependencies: { "@kilnui/react": "1" } }), ...app });
  const pick = () => usedFiles({ root: join(kiln, "dist"), pkgRoot: kiln, cwd: dir, within: ["themes/porcelain"] });
  return { dir, kiln, pick };
}

const BUTTON = "themes/porcelain/components/actions/button.js";
const SPINNER = "themes/porcelain/components/feedback/spinner.js";
const CARD = "themes/porcelain/components/surfaces/card.js";

describe("which theme files a project uses", () => {
  it.each(shared)("resolves %s imports to just the Porcelain modules in use", (key) => {
    const entry = `@kilnui/react${key.slice(1)}`;
    const filesFor = (statement: string) => fixture({ "src/main.tsx": `import "${entry}/styles.css";\n${statement}` }).pick().files;
    expect(filesFor(`import { Button } from "${entry}";`)).toEqual([BUTTON, SPINNER]);
    expect(filesFor(`import { AppShell } from "${entry}/blocks";`)).toEqual(["themes/porcelain/blocks/app-shell.js", BUTTON, SPINNER]);
    expect(filesFor(`import { Spinner } from "${entry}/components/feedback/spinner";`)).toEqual([SPINNER]);
  });

  it("follows a named import from the theme entry to its module and that module's own imports", () => {
    const { pick } = fixture({ "src/main.tsx": `import { Button } from "@kilnui/react/porcelain";\nexport const x = <Button />;` });
    const result = pick();
    expect(result.files).toEqual([BUTTON, SPINNER]);
    expect(result.files && "unused" in result ? result.unused : []).toContain(CARD);
  });

  it("takes a component's own path, a named re-export, blocks and type-only imports as they are", () => {
    const { pick } = fixture({
      "src/a.tsx": `import { Card as Panel, type CardProps } from "@kilnui/react/porcelain";`,
      "src/b.tsx": `import { Spinner } from "@kilnui/react/porcelain/components/feedback/spinner";`,
      "src/c.ts": `import type { ButtonProps } from "@kilnui/react/porcelain";`,
      "src/d.tsx": `export { AppShell } from "@kilnui/react/porcelain/blocks";`,
    });
    expect(pick().files).toEqual(["themes/porcelain/blocks/app-shell.js", BUTTON, SPINNER, CARD]);
  });

  it("includes everything an entry reaches for `import *`, a default import, a dynamic import or a name it can't trace", () => {
    for (const code of [
      `import * as K from "@kilnui/react/porcelain";`,
      `const K = await import("@kilnui/react/porcelain");`,
      `import { NotAThing } from "@kilnui/react/porcelain";`,
      `vi.mock("@kilnui/react/porcelain");`,
    ]) {
      expect(fixture({ "src/x.ts": code }).pick().files, code).toEqual([BUTTON, SPINNER, CARD, "themes/porcelain/components/index.js", "themes/porcelain/index.js"].sort());
    }
  });

  it("answers 'everything' when the project imports nothing from Kiln, rather than nothing", () => {
    const result = fixture({ "src/x.ts": `import "./styles.css";` }).pick();
    expect(result.files).toBeNull();
  });

  it("reads a workspace's other packages, and skips node_modules, dist and dot folders", () => {
    const dir = mkdtempSync(join(tmpdir(), "kiln-sources-ws-"));
    temp.push(dir);
    write(dir, {
      "pnpm-workspace.yaml": "packages: [apps/*, packages/*]",
      "package.json": JSON.stringify({ name: "root", private: true }),
      "packages/ui/src/card.tsx": `export { Card } from "@kilnui/react/porcelain";`,
      "apps/web/dist/old.js": `import { AppShell } from "@kilnui/react/porcelain/blocks";`,
      "apps/web/.next/x.js": `import { AppShell } from "@kilnui/react/porcelain/blocks";`,
    });
    const { kiln } = fixture({});
    const result = usedFiles({ root: join(kiln, "dist"), pkgRoot: kiln, cwd: dir, within: ["themes/porcelain"] });
    expect(result.files).toEqual([CARD]); // not AppShell: dist and .next are build output
    write(dir, { "apps/web/package.json": JSON.stringify({ name: "web" }), "apps/web/src/page.tsx": `import { Button } from "@kilnui/react/porcelain";` });
    const fromApp = usedFiles({ root: join(kiln, "dist"), pkgRoot: kiln, cwd: join(dir, "apps/web"), within: ["themes/porcelain"] });
    expect(fromApp.files).toEqual([BUTTON, SPINNER, CARD]);
  });
});

describe("the Tailwind config a theme's stylesheet loads", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  it("scans the whole theme unless it is a production build", () => {
    const { kiln, dir } = fixture({ "src/main.tsx": `import { Button } from "@kilnui/react/porcelain";` });
    const url = pathToFileURL(join(kiln, "dist/themes/porcelain/sources.mjs")).href;
    const cwd = process.cwd();
    process.chdir(dir);
    try {
      process.env.NODE_ENV = "development";
      delete process.env.KILN_STYLES;
      expect(themeSources(url, ["themes/porcelain"]).content.map((c) => c.pattern)).toEqual(["themes/porcelain/**/*.js", "!**/*.{map,ts}"]);
      process.env.NODE_ENV = "production";
      const used = themeSources(url, ["themes/porcelain"]).content.map((c) => c.pattern);
      expect(used.slice(0, 2)).toEqual([BUTTON, SPINNER]);
      expect(used).toContain(`!${CARD}`);
      expect(used.at(-1)).toBe("!**/*.{map,ts}");
      process.env.KILN_STYLES = "all";
      expect(themeSources(url, ["themes/porcelain"]).content[0].pattern).toBe("themes/porcelain/**/*.js");
    } finally {
      process.chdir(cwd);
    }
  });

  it("scans the source files, all of them, in the Kiln repo itself", () => {
    process.env.NODE_ENV = "production";
    const url = pathToFileURL(join(__dirname, "../src/themes/porcelain/sources.mjs")).href;
    expect(themeSources(url, ["themes/porcelain"]).content).toEqual([{ base: join(__dirname, "../src"), pattern: "themes/porcelain/**/*.{ts,tsx}" }]);
  });
});

describe("reading imports", () => {
  it("finds named, namespace, side-effect, dynamic and re-export forms", () => {
    const code = `
      import { Button, Card as C, type CardProps } from "@kilnui/react/porcelain";
      import type { DialogProps } from "@kilnui/react/porcelain";
      import Default from "@kilnui/react/porcelain/blocks";
      export * from "@kilnui/react/glass";
      const lazy = () => import('@kilnui/react/porcelain/components/charts/line-chart');
      import "@kilnui/react/porcelain/styles.css";
      import { other } from "@kilnui/reactor";
    `;
    expect(importsOf(code, "@kilnui/react")).toEqual([
      { subpath: "/porcelain", names: ["Button", "Card"] },
      { subpath: "/porcelain/blocks", names: "*" },
      { subpath: "/glass", names: "*" },
      { subpath: "/porcelain/components/charts/line-chart", names: "*" },
      { subpath: "/porcelain/styles.css", names: "*" },
    ]);
  });

  it("maps subpaths through package.json exports, patterns included", () => {
    expect(resolveSubpath(EXPORTS, "/porcelain")).toBe("./dist/themes/porcelain/index.js");
    expect(resolveSubpath(EXPORTS, "/porcelain/components/actions/button")).toBe("./dist/themes/porcelain/components/actions/button.js");
    expect(resolveSubpath(EXPORTS, "/nope")).toBeUndefined();
    expect(resolveSubpath({ "./x": { types: "./x.d.ts", default: "./x.js" } }, "/x")).toBe("./x.js");
  });
});
