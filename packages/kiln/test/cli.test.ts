// The kiln CLI (bin/kiln.mjs) against the committed catalog: what agents rely on to find components.
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const PKG = join(__dirname, "..");
const BIN = join(PKG, "bin/kiln.mjs");

interface Item {
  id: string;
  slug: string;
  theme: string;
  shares?: string;
  alsoIn?: string[];
  category: string;
  layer: "primitive" | "recipe" | "block";
  import: string;
  doc: string;
  exports: { values: string[]; types: string[] };
}

function kiln(args: string[], cwd = PKG) {
  const result = spawnSync(process.execPath, [BIN, ...args], { cwd, encoding: "utf8" });
  return { code: result.status, out: result.stdout, err: result.stderr };
}
const kilnJson = <T>(args: string[], cwd?: string) => JSON.parse(kiln([...args, "--json"], cwd).out) as T;

const temp: string[] = [];
function project(pkg: object) {
  const dir = mkdtempSync(join(tmpdir(), "kiln-cli-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
  temp.push(dir);
  return dir;
}
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

/**
 * A stand-in for a package manager, written as `pnpm`, `npm`, `yarn` and `bun` into a folder for PATH. It records each
 * `add`/`install` in a log and writes the specs into package.json as the real ones do, so a second `kiln install` sees
 * what the first added; `pack` writes an empty tarball.
 */
function fakePackageManagers(root: string) {
  const bin = join(root, "path");
  mkdirSync(bin, { recursive: true });
  const log = join(root, "added.log");
  const script = `#!/usr/bin/env node
const fs = require("node:fs");
const [command, ...args] = process.argv.slice(2);
if (command === "pack") fs.writeFileSync(args[1] + "/kiln.tgz", "");
if (command === "remove" || command === "uninstall") {
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  for (const name of args) delete pkg.dependencies[name];
  fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\\n");
}
if (command === "add" || command === "install") {
  fs.appendFileSync(${JSON.stringify(log)}, args.join(" ") + "\\n");
  const dev = args.some((a) => a === "--save-dev" || a === "--dev");
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  const field = dev ? "devDependencies" : "dependencies";
  for (const spec of args.filter((a) => !a.startsWith("--"))) {
    const at = spec.indexOf("@", 1);
    pkg[field] = { ...pkg[field], [spec.slice(0, at)]: spec.slice(at + 1) };
  }
  fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\\n");
}
`;
  for (const pm of ["pnpm", "npm", "yarn", "bun"]) {
    writeFileSync(join(bin, pm), script);
    chmodSync(join(bin, pm), 0o755);
  }
  return {
    env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` },
    /** Each add since the last call, without Kiln's own spec; then forgets them. */
    added() {
      const lines = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [];
      rmSync(log, { force: true });
      return lines.map((line) => line.split(" ").filter((a) => !a.startsWith("@kilnui/react@")).join(" ")).filter(Boolean);
    },
    /** Kiln's own specs since the last call to added(). */
    kilnSpecs: () => (existsSync(log) ? readFileSync(log, "utf8").split(/\s+/).filter((a) => a.startsWith("@kilnui/react@")) : []),
  };
}

/**
 * A stand-in for the Kiln repo, so `kiln install` runs for real without building, packing or touching the network.
 */
function fakeRepo() {
  const root = project({ name: "fake-kiln" });
  const pkg = join(root, "packages/kiln");
  for (const dir of ["bin", "catalog", "src"]) mkdirSync(join(pkg, dir), { recursive: true });
  mkdirSync(join(root, "scripts"));
  writeFileSync(join(root, "pnpm-workspace.yaml"), "");
  writeFileSync(join(root, "scripts/catalog.mjs"), "");
  for (const file of ["bin/kiln.mjs", "bin/catalog-page.mjs", "catalog/catalog.json", "package.json"]) copyFileSync(join(PKG, file), join(pkg, file));
  const pms = fakePackageManagers(root);

  /** Runs `kiln install` in an app. Returns the output and what it added besides Kiln itself. */
  return function install(app: string, theme = "porcelain") {
    const result = spawnSync(process.execPath, [join(pkg, "bin/kiln.mjs"), "install", theme], { cwd: app, env: pms.env, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    return { out: result.stdout, added: pms.added() };
  };
}

/**
 * A copy of the CLI as a release tarball unpacks it: no repo around it. Its installs go to a stand-in package manager,
 * and its release address to KILN_RELEASES.
 */
function releaseCopy() {
  const root = project({ name: "unpacked" });
  const pkg = join(root, "node_modules/@kilnui/react");
  for (const dir of ["bin", "catalog"]) mkdirSync(join(pkg, dir), { recursive: true });
  for (const file of ["bin/kiln.mjs", "bin/catalog-page.mjs", "catalog/catalog.json", "package.json"]) copyFileSync(join(PKG, file), join(pkg, file));
  const pms = fakePackageManagers(root);
  const env = { ...pms.env, KILN_RELEASES: "http://127.0.0.1:9/releases", npm_config_user_agent: "" };
  const run = (app: string, args: string[], more: Record<string, string> = {}) => {
    const result = spawnSync(process.execPath, [join(pkg, "bin/kiln.mjs"), ...args], { cwd: app, env: { ...env, ...more }, encoding: "utf8" });
    return { code: result.status, out: result.stdout, err: result.stderr };
  };
  return { run, pms };
}

/** An app with what Kiln stands on: React 19 and Tailwind CSS 4. */
function app(extra: { dependencies?: Record<string, string>; devDependencies?: Record<string, string>; kiln?: object } = {}) {
  return project({ name: "app", ...extra, dependencies: { react: "^19.2.0", "react-dom": "^19.2.0", tailwindcss: "^4.1.0", ...extra.dependencies } });
}

function installedPackage(app: string, name: string, version: string) {
  mkdirSync(join(app, "node_modules", name), { recursive: true });
  writeFileSync(join(app, "node_modules", name, "package.json"), JSON.stringify({ name, version }));
}

describe("kiln CLI", () => {
  it("lists the themes", () => {
    const themes = kilnJson<{ id: string; counts: { components: number; blocks: number } }[]>(["themes"]);
    expect(themes.map((t) => t.id)).toContain("porcelain");
    expect(themes.find((t) => t.id === "porcelain")!.counts.components).toBeGreaterThan(60);
  });

  it("finds components by what people call them", () => {
    const first = (query: string) => kilnJson<Item[]>(["search", query])[0]?.slug;
    expect(first("dropdown")).toBe("dropdown-menu");
    expect(first("tags input")).toBe("chip-input");
    expect(first("dark mode toggle")).toBe("theme-toggle");
    expect(first("kpi card")).toBe("stat-card");
    expect(kilnJson<Item[]>(["search", "loading spinner"]).map((i) => i.slug)).toContain("progress");
  });

  it("returns nothing, and says so, when nothing matches", () => {
    expect(kilnJson<Item[]>(["search", "xylophone quartz"])).toEqual([]);
    expect(kiln(["search", "xylophone quartz"]).out).toMatch(/Nothing in Kiln matches/);
  });

  it("lists a shared component once and names every matching theme, until a theme is chosen", () => {
    const found = kilnJson<Item[]>(["search", "dropdown"]);
    expect(new Set(found.map((i) => i.slug)).size).toBe(found.length);
    const others = kilnJson<{ id: string; base?: { id: string } }[]>(["themes"]).filter((t) => t.base?.id === "porcelain").map((t) => t.id);
    expect(found[0]).toMatchObject({ id: "porcelain/dropdown-menu", alsoIn: others });
    expect(kiln(["search", "dropdown"]).out).toContain("· porcelain, glass");

    const inGlass = kilnJson<Item[]>(["search", "dropdown", "--theme", "glass"]);
    expect(inGlass.map((i) => i.slug)).toEqual(found.map((i) => i.slug));
    expect(inGlass.every((i) => i.theme === "glass" && !i.alsoIn)).toBe(true);

    const listed = kilnJson<Item[]>(["list"]);
    expect(new Set(listed.map((i) => i.slug)).size).toBe(listed.length);
    expect(kiln(["list"]).out.match(/^ {2}split-button \(/gm)).toHaveLength(1);
  });

  it("finds, shows and sets up Liquid Glass with its own import paths", () => {
    const app = project({ name: "app", kiln: { theme: "glass" } });
    const shown = kiln(["show", "SplitButtonAction"], app);
    expect(shown.code).toBe(0);
    expect(shown.out).toMatch(/import \{ SplitButton \} from "@kilnui\/react\/glass";/);
    expect(shown.out).not.toContain("@kilnui/react/porcelain");
    expect(kiln(["show", "app-shell"], app).out).toContain('from "@kilnui/react/glass/blocks";');
    expect(kiln(["show", "glass/button"]).out).toContain("Liquid Glass theme");
    const setup = kiln(["setup", "glass"]).out;
    expect(setup).toContain('@import "@kilnui/react/glass/styles.css";');
    expect(setup).toContain("theme **Liquid Glass**");
    expect(kilnJson<{ theme: string }>(["tokens", "--theme", "glass"]).theme).toBe("glass");
  });

  it("has every Porcelain item in Liquid Glass, under the same names, with no Porcelain imports", () => {
    const { items } = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[] };
    const of = (theme: string) => items.filter((i) => i.theme === theme);
    const shape = (i: Item) => ({ slug: i.slug, category: i.category, exports: i.exports });
    expect(of("glass").map(shape)).toEqual(of("porcelain").map(shape));
    expect(of("glass").every((i) => i.shares === `porcelain/${i.slug}`)).toBe(true);
    expect(of("glass").filter((i) => readFileSync(join(PKG, i.doc), "utf8").includes("@kilnui/react/porcelain"))).toEqual([]);
  });

  it("keeps llms.txt to one line per shared component", () => {
    const index = readFileSync(join(PKG, "llms.txt"), "utf8");
    expect(index.match(/^- split-button \(/gm)).toHaveLength(1);
    expect(index).toContain("## Liquid Glass: `@kilnui/react/glass`");
  });

  it("renders the shared API with each inherited theme's project imports, links and example", () => {
    const catalog = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[]; themes: { id: string; base?: { id: string } }[] };
    const themes = catalog.themes.filter((t) => t.base?.id === "porcelain").map((t) => t.id);
    expect(themes).toContain("glass");
    const base = catalog.items.filter((i) => i.theme === "porcelain");
    for (const theme of themes) {
      const items = catalog.items.filter((i) => i.theme === theme);
      expect(items.map((i) => [i.shares, i.layer])).toEqual(base.map((i) => [i.id, i.layer]));
      const item = kilnJson<Item & { markdown: string }>(["show", "button", "--theme", theme]);
      expect(item.import).toBe(`import { Button } from "@kilnui/react/${theme}";`);
      expect(item.markdown).toContain(`/${theme}/actions/button`);
      expect(item.markdown).not.toContain("@kilnui/react/porcelain");
      expect(item.markdown).toContain("src/themes/porcelain/components/actions/button.tsx");
      expect(kiln(["show", "app-shell", "--theme", theme]).out).toContain(`from "@kilnui/react/${theme}/blocks";`);
    }
  });

  it("flags loose matches", () => {
    expect(kiln(["search", "map view"]).out).toMatch(/Only loose matches/);
  });

  describe.each(["porcelain", "glass"])("judging how sure it is, in %s", (theme) => {
    const search = (query: string) => kiln(["search", query, "--theme", theme]).out;
    const top = (query: string, count = 1) => kilnJson<Item[]>(["search", query, "--theme", theme]).slice(0, count).map((i) => i.slug);

    it("does not take part of another word for a match", () => {
      // "marker" shares a stem with "mark", and "map" sits inside the type name BrandLogoMap.
      for (const query of ["map with markers", "map markers", "interactive map with location pins"]) {
        expect(search(query), query).toMatch(/Only loose matches/);
        expect(top(query), query).not.toContain("brand-mark");
      }
    });

    it("is not put off by the filler words of a sentence", () => {
      for (const query of ["confirm before deleting something", "I want to confirm before deleting something", "ask the user to confirm when they delete something"]) {
        expect(search(query), query).not.toMatch(/Only loose matches/);
        expect(top(query), query).toEqual(["confirm-button"]);
      }
      expect(top("need a date picker")).toEqual(["date-picker"]);
      // Words that are filler elsewhere still count where they mean something.
      expect(top("before and after comparison")).toEqual(["image-compare"]);
    });

    it("still doubts a sentence about something it lacks", () => {
      for (const query of ["something for payments", "show something loading on a pdf viewer"]) {
        expect(search(query), query).toMatch(/Only loose matches/);
      }
      expect(search("xylophone quartz before something")).toMatch(/Nothing in Kiln matches/);
    });
  });

  describe.each(["porcelain", "glass"])("the words people use for it, in %s", (theme) => {
    it("finds Multi-select when asked for a way to pick people", () => {
      const found = (query: string) => kilnJson<Item[]>(["search", query, "--theme", theme]).map((i) => i.slug);
      for (const query of ["assignee picker", "people picker", "user picker", "pick multiple people"]) {
        expect(kiln(["search", query, "--theme", theme]).out, query).not.toMatch(/Only loose matches/);
      }
      for (const query of ["assignee picker", "people picker", "pick multiple people"]) expect(found(query)[0], query).toBe("multi-select");
      // Mention input answers to "user picker" too.
      expect(found("user picker").slice(0, 2)).toContain("multi-select");
    });

    it("says what the dashboard's table search looks at", () => {
      expect(kiln(["show", "analytics-dashboard", "--theme", theme]).out).toContain("metrics that pick what the chart draws");
    });
  });

  it("shows an item by slug, display name or export", () => {
    for (const name of ["split-button", "Split button", "SplitButtonAction"]) {
      const shown = kiln(["show", name]);
      expect(shown.code).toBe(0);
      expect(shown.out).toMatch(/^# Split button/);
      expect(shown.out).toMatch(/## Example/);
      expect(shown.out).toMatch(/import \{ SplitButton \} from "@kilnui\/react\/porcelain";/);
    }
    const json = kilnJson<Item & { markdown: string }>(["show", "combobox"]);
    expect(json.exports.types).toContain("ComboboxOption");
    expect(json.markdown).toMatch(/## API/);
  });

  it("fails clearly on an unknown name", () => {
    const result = kiln(["show", "no-such-thing"]);
    expect(result.code).toBe(1);
    expect(result.err).toMatch(/nothing called "no-such-thing"/);
  });

  it("filters the list by category", () => {
    const items = kilnJson<Item[]>(["list", "--category", "choice"]);
    expect(items.length).toBeGreaterThan(5);
    expect(items.every((i) => i.category === "choice")).toBe(true);
  });

  it("partitions the catalog by layer and combines layer with category, query and theme", () => {
    const listed = kilnJson<Item[]>(["list"]);
    const layers = ["primitive", "recipe", "block"];
    const groups = layers.map((layer) => kilnJson<Item[]>(["list", "--layer", layer]));
    expect(groups.every((group, i) => group.length > 0 && group.every((item) => item.layer === layers[i]))).toBe(true);
    expect(groups.flat().map((item) => item.id).sort()).toEqual(listed.map((item) => item.id).sort());
    const primitives = kilnJson<Item[]>(["list", "--layer", "primitives", "--category", "actions", "--theme", "glass"]);
    expect(primitives.map((item) => item.id)).toContain("glass/button");
    expect(primitives.every((item) => item.category === "actions" && item.layer === "primitive")).toBe(true);
    const recipes = kilnJson<Item[]>(["search", "button", "--layer=recipe", "--theme", "porcelain"]);
    expect(recipes.length).toBeGreaterThan(0);
    expect(recipes.every((item) => item.layer === "recipe" && item.theme === "porcelain")).toBe(true);
    expect(kiln(["list", "--layer", "foo"]).code).toBe(1);
    expect(kiln(["search", "button", "--layer", "foo"]).err).toContain("--layer");
  });

  it("gives the token utilities and the theme's rules", () => {
    expect(kiln(["tokens"]).err).toMatch(/pick a theme: porcelain, glass/);
    const tokens = kilnJson<{ theme: string; tokens: { color: { name: string; role: string }[] }; guidance: string[] }>(["tokens", "--theme", "porcelain"]);
    expect(tokens.theme).toBe("porcelain");
    expect(tokens.tokens.color.find((c) => c.name === "panel")?.role).toBeTruthy();
    expect(tokens.guidance.length).toBeGreaterThan(3);
  });

  it("prints setup steps with the stylesheet and a note for AGENTS.md", () => {
    const out = kiln(["setup", "porcelain"]).out;
    expect(out).toContain('@import "@kilnui/react/porcelain/styles.css";');
    expect(out).toContain("<!-- kiln:start -->");
    expect(out).toMatch(/pnpm add "motion@\^14[\d.]*" "lucide-react@\^1[\d.]*"/);
  });

  it("uses the project's theme from package.json", () => {
    expect(kiln(["themes"], project({ name: "app", kiln: { theme: "porcelain" } })).out).toMatch(/Porcelain \(porcelain\)\s+<- this project/);
    const wrong = kiln(["list"], project({ name: "app", kiln: { theme: "nope" } }));
    expect(wrong.code).toBe(1);
    expect(wrong.err).toMatch(/no theme "nope"/);
  });

  it("reads a project's installed copy, and says when the repo has more", () => {
    const repo = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { sourceHash: string; items: Item[] };
    const app = project({ name: "app", kiln: { theme: "porcelain" } });
    // An older install: a different source hash, and without the first item.
    const installed = join(app, "node_modules/@kilnui/react/catalog");
    mkdirSync(installed, { recursive: true });
    writeFileSync(join(installed, "catalog.json"), JSON.stringify({ ...repo, sourceHash: "older", items: repo.items.slice(1) }));
    const result = kiln(["search", "dropdown", "--json"], app);
    expect(JSON.parse(result.out).map((i: Item) => i.id)).not.toContain(repo.items[0].id);
    expect(result.err).toContain(`new: ${repo.items[0].id}`);
    expect(result.err).toContain("kiln install");
  });

  it("reads item pages only from inside an installed copy's catalog folder", () => {
    const repo = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[] };
    const app = project({ name: "app", kiln: { theme: "porcelain" } });
    writeFileSync(join(app, "secret.txt"), "TOP SECRET");
    // Linked in from a store folder, the way pnpm installs it.
    const store = join(app, "node_modules/.pnpm/@kilnui+react/node_modules/@kilnui/react");
    mkdirSync(join(store, "catalog/porcelain"), { recursive: true });
    mkdirSync(join(app, "node_modules/@kilnui"), { recursive: true });
    symlinkSync(store, join(app, "node_modules/@kilnui/react"));
    writeFileSync(join(store, "catalog/porcelain/button.md"), "# Button, from the installed copy\n");
    // A tampered catalog: one page path climbs out of the package, and one page is a link to a file outside it.
    const items = repo.items.map((i) => (i.slug === "combobox" ? { ...i, doc: "../../../../../../secret.txt" } : i));
    symlinkSync(join(app, "secret.txt"), join(store, "catalog/porcelain/split-button.md"));
    writeFileSync(join(store, "catalog/catalog.json"), JSON.stringify({ ...repo, items }));

    expect(kiln(["show", "button"], app).out).toBe("# Button, from the installed copy\n");
    for (const name of ["combobox", "split-button"]) {
      const result = kiln(["show", name], app);
      expect(result.code).toBe(1);
      expect(result.out).not.toContain("TOP SECRET");
      expect(result.err).toMatch(/refusing to read/);
    }
  });

  it("rejects an installed catalog that is not one", () => {
    const app = project({ name: "app" });
    mkdirSync(join(app, "node_modules/@kilnui/react/catalog"), { recursive: true });
    writeFileSync(join(app, "node_modules/@kilnui/react/catalog/catalog.json"), JSON.stringify({ items: "nope" }));
    const result = kiln(["search", "button"], app);
    expect(result.code).toBe(1);
    expect(result.err).toMatch(/is not a Kiln catalog/);
  });

  it("tells a project's agents to run its own copy of the CLI, never a bare npx kiln", () => {
    const forms = { "pnpm-lock.yaml": "pnpm exec kiln", "package-lock.json": "npx --no -- kiln", "yarn.lock": "yarn kiln", "bun.lock": "bun run kiln" };
    for (const [lockfile, cli] of Object.entries(forms)) {
      const app = project({ name: "app" });
      writeFileSync(join(app, lockfile), "");
      const out = kiln(["setup", "porcelain"], app).out;
      const code = out.split("`").filter((_, i) => i % 2 === 1);
      expect(code.filter((span) => /\bkiln (search|show|tokens)\b/.test(span))).toEqual([
        `${cli} search "<what you need>"`,
        `${cli} show <name>`,
        `${cli} tokens`,
        `${cli} show <old name>`,
      ]);
      expect(out).toContain("not as a bare `npx kiln`");
    }
  });

  it("installs from the repo's themes, not the project's current copy", () => {
    const repo = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { themes: { id: string }[] };
    const app = project({ name: "app" });
    mkdirSync(join(app, "node_modules/@kilnui/react/catalog"), { recursive: true });
    // An old copy whose only theme the repo no longer has.
    const old = { ...repo, sourceHash: "older", themes: [{ ...repo.themes[0], id: "retired" }], items: [] };
    writeFileSync(join(app, "node_modules/@kilnui/react/catalog/catalog.json"), JSON.stringify(old));
    expect(kiln(["setup", "porcelain"], app).code).toBe(0);
    const install = kiln(["install", "nope"], app);
    expect(install.code).toBe(1);
    expect(install.err).toMatch(/no theme "nope"\. Themes: porcelain/);
    expect(kiln(["themes"], app).err).toContain("new: theme porcelain");
  });

  it("declares motion and lucide-react in a project that has neither, at Kiln's own ranges", () => {
    const own = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")) as { dependencies: Record<string, string>; peerDependencies: Record<string, string> };
    const motion = `motion@${own.peerDependencies.motion}`;
    const lucide = `lucide-react@${own.dependencies["lucide-react"]}`;
    const install = fakeRepo();
    const fresh = install(app());
    expect(fresh.added).toEqual([`${motion} ${lucide}`]);
    expect(fresh.out).toContain("added motion and lucide-react");
    // Only the missing one, wherever the project declares the other.
    expect(install(app({ devDependencies: { motion: "^14.20.0" } })).added).toEqual([lucide]);
    expect(install(app({ dependencies: { "lucide-react": "^1.90.0" } })).added).toEqual([motion]);
  });

  it("keeps the versions a project already declares, and warns only about ones Kiln cannot use", () => {
    const install = fakeRepo();
    const compatible = app({ dependencies: { motion: "^14.20.0", "lucide-react": "^1.0.0" } });
    installedPackage(compatible, "motion", "14.20.1");
    installedPackage(compatible, "lucide-react", "1.90.0");
    const kept = install(compatible);
    expect(kept.added).toEqual([]);
    expect(kept.out).not.toMatch(/left as it is/);

    const old = app({ dependencies: { motion: "^14.0.0", "lucide-react": "^0.460.0" } });
    installedPackage(old, "motion", "14.0.3");
    const warned = install(old);
    expect(warned.added).toEqual([]);
    // Read from node_modules where there is a copy, else from the declared range.
    expect(warned.out).toMatch(/uses motion \S+; this project has 14\.0\.3, which was left as it is/);
    expect(warned.out).toMatch(/uses lucide-react \S+; this project has \^0\.460\.0, which was left as it is/);
    const declared = JSON.parse(readFileSync(join(old, "package.json"), "utf8")) as { dependencies: Record<string, string> };
    expect(declared.dependencies).toMatchObject({ motion: "^14.0.0", "lucide-react": "^0.460.0" });
  });

  describe("Liquid Glass's root wrapper", () => {
    const line = 'import { GlassSurfaces } from "@kilnui/react/glass";';

    it("is in the setup steps, the agent note, the themes and every example, and only Liquid Glass's", () => {
      const setup = kiln(["setup", "glass"]).out;
      expect(setup).toContain(line);
      expect(setup).toContain("<GlassSurfaces>{children}</GlassSurfaces>");
      expect(setup).toContain("bg-page text-ink min-h-dvh");
      expect(setup).toContain("all of this except step 4");
      expect(setup.split("<!-- kiln:start -->")[1]).toContain(line);
      expect(kiln(["themes"]).out.match(/Render <GlassSurfaces> once/g)).toHaveLength(1);
      for (const name of ["button", "app-shell"]) {
        expect(kiln(["show", name, "--theme", "glass"]).out, name).toContain(line);
        expect(kiln(["show", name, "--theme", "porcelain"]).out, name).not.toContain("GlassSurfaces");
      }
      expect(kiln(["setup", "porcelain"]).out).not.toContain("GlassSurfaces");
    });

    it("is asked for after install, and its removal after a switch back", () => {
      const install = fakeRepo();
      const dir = app();
      const agents = () => readFileSync(join(dir, "AGENTS.md"), "utf8");

      expect(install(dir, "glass").out).toContain(line);
      expect(agents()).toContain(line);

      const back = install(dir, "porcelain").out;
      expect(back).toContain("remove <GlassSurfaces> from its root");
      expect(back).not.toContain(line);
      expect(agents()).not.toContain("GlassSurfaces");
    });
  });

  describe("installing from a release", () => {
    const RELEASE = "@kilnui/react@http://127.0.0.1:9/releases/download/v";

    it("adds the release's own versioned address, so the lockfile pins it and nothing large is committed", () => {
      const { run, pms } = releaseCopy();
      const dir = app();
      writeFileSync(join(dir, "package-lock.json"), "{}");
      mkdirSync(join(dir, "src"));
      writeFileSync(join(dir, "src/index.css"), '@import "tailwindcss";\n');
      const first = run(dir, ["install", "porcelain"]);
      expect(first.code, first.err).toBe(0);
      const version = (JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")) as { version: string }).version;
      expect(pms.kilnSpecs()).toEqual([`${RELEASE}${version}/kiln-ui.tgz`]);
      expect(first.err).toContain("$ npm install @kilnui/react@http://127.0.0.1:9/");
      expect(existsSync(join(dir, "vendor"))).toBe(false);
      expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toContain("npx -y http://127.0.0.1:9/releases/latest/download/kiln-ui.tgz install porcelain");
      pms.added();

      // Twice is the same as once.
      const files = () => ["package.json", "src/index.css", "AGENTS.md"].map((f) => readFileSync(join(dir, f), "utf8"));
      const before = files();
      expect(run(dir, ["install", "porcelain"]).code).toBe(0);
      expect(files()).toEqual(before);
      expect(pms.added()).toEqual([]);
      expect(before[1].match(/@kilnui\/react\/porcelain\/styles\.css/g)).toHaveLength(1);
    });

    it("uses the package manager that ran it when the project has no lockfile yet", () => {
      const { run } = releaseCopy();
      expect(run(app(), ["install", "porcelain", "--no-write"]).err).toContain("$ npm install @kilnui/react@");
      const viaPnpm = run(app(), ["install", "porcelain", "--no-write"], { npm_config_user_agent: "pnpm/10.25.0 npm/? node/v24.18.0 darwin arm64" });
      expect(viaPnpm.err).toContain("$ pnpm add @kilnui/react@");
      expect(run(app({ kiln: {} }), ["install", "porcelain", "--no-write"], { npm_config_user_agent: "bun/1.3.5" }).err).toContain("$ bun add @kilnui/react@");
    });

    it("explains what is missing, and changes nothing, without React 19 or Tailwind CSS 4", () => {
      const { run, pms } = releaseCopy();
      const cases: [object, RegExp][] = [
        [{ name: "app" }, /React 19 kit, and this project has no react/],
        [{ name: "app", dependencies: { react: "^18.3.1", tailwindcss: "^4.1.0" } }, /needs React 19; this project has react \^18\.3\.1/],
        [{ name: "app", dependencies: { react: "^19.2.0", tailwindcss: "^3.4.0" } }, /needs Tailwind CSS 4; this project has tailwindcss \^3\.4\.0/],
        [{ name: "app", dependencies: { react: "19.1.0", "react-dom": "19.1.0", tailwindcss: "4.0.6" } }, /needs react \^19\.2\.0 and react-dom \^19\.2\.0 and tailwindcss \^4\.1\.0; this project has react 19\.1\.0/],
        [{ name: "app", dependencies: { react: "^19.2.0" } }, /needs Tailwind CSS 4, and this project has none/],
      ];
      for (const [pkg, message] of cases) {
        const dir = project(pkg);
        const result = run(dir, ["install", "porcelain"]);
        expect(result.code).toBe(1);
        expect(result.err).toMatch(message);
        expect(JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))).toEqual(pkg);
        expect(existsSync(join(dir, "AGENTS.md"))).toBe(false);
      }
      expect(pms.added()).toEqual([]);
    });

    it("moves a project off the package's old name", () => {
      const { run } = releaseCopy();
      const dir = project({ name: "app", dependencies: { react: "^19.2.0", "react-dom": "^19.2.0", tailwindcss: "^4.0.0", "@kiln/ui": "file:vendor/kiln-ui-0.1.0-73678417.tgz" }, kiln: { theme: "porcelain" } });
      writeFileSync(join(dir, "app.css"), '@import "tailwindcss";\n@import "@kiln/ui/porcelain/styles.css";\n');
      const old = join(dir, "node_modules/@kiln/ui/catalog");
      mkdirSync(old, { recursive: true });
      copyFileSync(join(PKG, "catalog/catalog.json"), join(old, "catalog.json"));
      const result = run(dir, ["install", "porcelain"]);
      expect(result.code, result.err).toBe(0);
      const { dependencies } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      expect(Object.keys(dependencies)).toContain("@kilnui/react");
      expect(Object.keys(dependencies)).not.toContain("@kiln/ui");
      expect(readFileSync(join(dir, "app.css"), "utf8")).toBe('@import "tailwindcss";\n@import "@kilnui/react/porcelain/styles.css";\n');
      expect(result.out).toContain('change imports of "@kiln/ui" in this project\'s code to "@kilnui/react"');
    });

    it("sets up Tailwind in a new Vite app that has none", () => {
      const { run, pms } = releaseCopy();
      const dir = project({ name: "vite-app", dependencies: { react: "^19.2.0", "react-dom": "^19.2.0" }, devDependencies: { vite: "^8.0.0" } });
      mkdirSync(join(dir, "src"));
      writeFileSync(join(dir, "index.html"), '<div id="root"></div><script type="module" src="/src/main.tsx"></script>');
      writeFileSync(join(dir, "src/main.tsx"), "import { createRoot } from 'react-dom/client'\nimport './index.css'\n");
      writeFileSync(join(dir, "src/index.css"), ":root { color-scheme: light dark; }\n");
      const config = "import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\n\nexport default defineConfig({\n  plugins: [react()],\n})\n";
      writeFileSync(join(dir, "vite.config.ts"), config);
      const result = run(dir, ["install", "glass"]);
      expect(result.code, result.err).toBe(0);
      expect(pms.added()).toEqual([expect.stringMatching(/^motion@\S+ lucide-react@\S+$/), "--save-dev tailwindcss@^4 @tailwindcss/vite@^4"]);
      expect(readFileSync(join(dir, "vite.config.ts"), "utf8")).toBe(
        "import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\nimport tailwindcss from \"@tailwindcss/vite\";\n\nexport default defineConfig({\n  plugins: [tailwindcss(), react()],\n})\n",
      );
      expect(readFileSync(join(dir, "src/index.css"), "utf8")).toBe('@import "tailwindcss";\n@import "@kilnui/react/glass/styles.css";\n:root { color-scheme: light dark; }\n');
      expect(result.out).toContain("set up Tailwind CSS 4");
      // Again: Tailwind is there now, so nothing is added or edited twice.
      expect(run(dir, ["install", "glass"]).code).toBe(0);
      expect(readFileSync(join(dir, "vite.config.ts"), "utf8").match(/tailwindcss\(\)/g)).toHaveLength(1);
      expect(pms.added()).toEqual([]);
    });

    it("edits a Vite config whose imports span lines and whose comments mention plugins, and passes by broken links", () => {
      const vite = () => {
        const dir = project({ name: "vite-app", dependencies: { react: "^19.2.0", "react-dom": "^19.2.0" }, devDependencies: { vite: "^8.0.0" } });
        mkdirSync(join(dir, "src"));
        writeFileSync(join(dir, "index.html"), '<script type="module" src="/src/main.tsx"></script>');
        writeFileSync(join(dir, "src/main.tsx"), "import './index.css'\n");
        writeFileSync(join(dir, "src/index.css"), ":root {}\n");
        symlinkSync(join(dir, "nowhere"), join(dir, "src/broken-link"));
        const config = 'import {\n  defineConfig,\n  loadEnv,\n} from "vite";\n/*\nimport old from "old";\n*/\n// plugins: [old()],\nexport default defineConfig({ plugins: [] });\n';
        writeFileSync(join(dir, "vite.config.ts"), config);
        return { dir, config };
      };
      const { run } = releaseCopy();
      const { dir } = vite();
      const result = run(dir, ["install", "porcelain"]);
      expect(result.code, result.err).toBe(0);
      expect(readFileSync(join(dir, "vite.config.ts"), "utf8")).toBe(
        'import {\n  defineConfig,\n  loadEnv,\n} from "vite";\nimport tailwindcss from "@tailwindcss/vite";\n/*\nimport old from "old";\n*/\n// plugins: [old()],\nexport default defineConfig({ plugins: [tailwindcss(), ] });\n',
      );
      expect(readFileSync(join(dir, "src/index.css"), "utf8")).toContain("@kilnui/react/porcelain/styles.css");
      // --no-write leaves both alone and says what is left to do.
      const kept = vite();
      const quiet = run(kept.dir, ["install", "porcelain", "--no-write"]);
      expect(quiet.code, quiet.err).toBe(0);
      expect(readFileSync(join(kept.dir, "vite.config.ts"), "utf8")).toBe(kept.config);
      expect(readFileSync(join(kept.dir, "src/index.css"), "utf8")).toBe(":root {}\n");
      expect(quiet.out).toContain("vite.config.ts and src/index.css");
    });

    it("sets up Tailwind in a new Next.js app that has none", () => {
      const { run, pms } = releaseCopy();
      const dir = project({ name: "next-app", dependencies: { next: "^16.0.0", react: "^19.2.0", "react-dom": "^19.2.0" } });
      mkdirSync(join(dir, "app"));
      writeFileSync(join(dir, "app/globals.css"), "body { margin: 0; }\n");
      const result = run(dir, ["install", "porcelain"]);
      expect(result.code, result.err).toBe(0);
      expect(pms.added()[1]).toBe("--save-dev tailwindcss@^4 @tailwindcss/postcss@^4");
      expect(readFileSync(join(dir, "postcss.config.mjs"), "utf8")).toContain('"@tailwindcss/postcss": {}');
      expect(readFileSync(join(dir, "app/globals.css"), "utf8")).toBe('@import "tailwindcss";\n@import "@kilnui/react/porcelain/styles.css";\nbody { margin: 0; }\n');
    });
  });

  describe("components that are gone", () => {
    function withRenamed() {
      const dir = app({ kiln: { theme: "porcelain" } });
      const copy = join(dir, "node_modules/@kilnui/react");
      mkdirSync(join(copy, "catalog/porcelain"), { recursive: true });
      copyFileSync(join(PKG, "catalog/catalog.json"), join(copy, "catalog/catalog.json"));
      writeFileSync(join(copy, "catalog/porcelain/button.md"), "# Button\n");
      const entry = { from: "actions/old-button", name: "OldButton", to: "actions/button", how: 'Use <Button variant="primary">.' };
      writeFileSync(join(copy, "renamed.json"), JSON.stringify([entry]));
      return dir;
    }

    it("says what replaced one, by its old slug or export, and shows the replacement", () => {
      const dir = withRenamed();
      for (const name of ["old-button", "OldButton", "actions/old-button"]) {
        const shown = kiln(["show", name], dir);
        expect(shown.code, name).toBe(0);
        expect(shown.out).toBe('old-button (OldButton) is no longer in Kiln: it became button. Use <Button variant="primary">.\n\n# Button\n');
      }
      const json = kilnJson<{ renamed: { to: string }; replacement: { slug: string } }>(["show", "old-button"], dir);
      expect(json.renamed.to).toBe("actions/button");
      expect(json.replacement.slug).toBe("button");
      expect(kiln(["search", "old button"], dir).out).toContain("old-button is no longer in Kiln: it became button.");
    });

    it("ships its list of renamed components", () => {
      const pkg = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")) as { files: string[] };
      expect(pkg.files).toContain("renamed.json");
      expect(Array.isArray(JSON.parse(readFileSync(join(PKG, "renamed.json"), "utf8")))).toBe(true);
    });

    it("never redirects a current catalog slug to a replacement", () => {
      const renamed = JSON.parse(readFileSync(join(PKG, "renamed.json"), "utf8")) as { from: string }[];
      const { items } = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[] };
      // Markdown links use the slug alone, even if the component changed categories.
      const live = new Set(items.map((item) => item.slug));
      expect(renamed.filter(({ from }) => live.has(from.split("/")[1]!))).toEqual([]);
    });
  });

  it("knows the repo it belongs to", () => {
    expect(kiln(["repo"]).out.trim()).toBe(join(PKG, "../.."));
  });

  it("has a page for every catalog item", () => {
    const catalog = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[] };
    const missing = catalog.items.filter((i) => !existsSync(join(PKG, i.doc))).map((i) => i.id);
    expect(missing).toEqual([]);
  });
});
