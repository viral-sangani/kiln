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
 * A stand-in for the Kiln repo and for pnpm, so `kiln install` runs for real without building, packing or touching
 * the network. Its pnpm writes an empty tarball for `pack` and records what `add` was asked for.
 */
function fakeRepo() {
  const root = project({ name: "fake-kiln" });
  const pkg = join(root, "packages/kiln");
  for (const dir of ["bin", "catalog", "src"]) mkdirSync(join(pkg, dir), { recursive: true });
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "path"));
  writeFileSync(join(root, "pnpm-workspace.yaml"), "");
  writeFileSync(join(root, "scripts/catalog.mjs"), "");
  for (const file of ["bin/kiln.mjs", "catalog/catalog.json", "package.json"]) copyFileSync(join(PKG, file), join(pkg, file));
  const log = join(root, "added.log");
  writeFileSync(
    join(root, "path/pnpm"),
    `#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
if (args[0] === "pack") fs.writeFileSync(args[2] + "/kiln.tgz", "");
if (args[0] === "add") fs.appendFileSync(${JSON.stringify(log)}, args.slice(1).join(" ") + "\\n");
`,
  );
  chmodSync(join(root, "path/pnpm"), 0o755);

  /** Runs `kiln install` in an app. Returns the output and what it added besides Kiln's own tarball. */
  return function install(app: string, theme = "porcelain") {
    rmSync(log, { force: true });
    const env = { ...process.env, PATH: `${join(root, "path")}${delimiter}${process.env.PATH}` };
    const result = spawnSync(process.execPath, [join(pkg, "bin/kiln.mjs"), "install", theme], { cwd: app, env, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    const added = readFileSync(log, "utf8").trim().split("\n").filter((line) => !line.startsWith("./vendor/"));
    return { out: result.stdout, added };
  };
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

  it("lists a component two themes share once, until a theme is chosen", () => {
    const found = kilnJson<Item[]>(["search", "dropdown"]);
    expect(new Set(found.map((i) => i.slug)).size).toBe(found.length);
    expect(found[0]).toMatchObject({ id: "porcelain/dropdown-menu", alsoIn: ["glass"] });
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
    expect(shown.out).toMatch(/import \{ SplitButton \} from "@kiln\/ui\/glass";/);
    expect(shown.out).not.toContain("@kiln/ui/porcelain");
    expect(kiln(["show", "app-shell"], app).out).toContain('from "@kiln/ui/glass/blocks";');
    expect(kiln(["show", "glass/button"]).out).toContain("Liquid Glass theme");
    const setup = kiln(["setup", "glass"]).out;
    expect(setup).toContain('@import "@kiln/ui/glass/styles.css";');
    expect(setup).toContain("theme **Liquid Glass**");
    expect(kilnJson<{ theme: string }>(["tokens", "--theme", "glass"]).theme).toBe("glass");
  });

  it("has every Porcelain item in Liquid Glass, under the same names, with no Porcelain imports", () => {
    const { items } = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[] };
    const of = (theme: string) => items.filter((i) => i.theme === theme);
    const shape = (i: Item) => ({ slug: i.slug, category: i.category, exports: i.exports });
    expect(of("glass").map(shape)).toEqual(of("porcelain").map(shape));
    expect(of("glass").every((i) => i.shares === `porcelain/${i.slug}`)).toBe(true);
    expect(of("glass").filter((i) => readFileSync(join(PKG, i.doc), "utf8").includes("@kiln/ui/porcelain"))).toEqual([]);
  });

  it("keeps llms.txt to one line per shared component", () => {
    const index = readFileSync(join(PKG, "llms.txt"), "utf8");
    expect(index.match(/^- split-button \(/gm)).toHaveLength(1);
    expect(index).toContain("## Liquid Glass: `@kiln/ui/glass`");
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
      expect(kiln(["show", "analytics-dashboard", "--theme", theme]).out).toContain("searches by name, channel, owner and status");
    });
  });

  it("shows an item by slug, display name or export", () => {
    for (const name of ["split-button", "Split button", "SplitButtonAction"]) {
      const shown = kiln(["show", name]);
      expect(shown.code).toBe(0);
      expect(shown.out).toMatch(/^# Split button/);
      expect(shown.out).toMatch(/## Example/);
      expect(shown.out).toMatch(/import \{ SplitButton \} from "@kiln\/ui\/porcelain";/);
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

  it("gives the token utilities and the theme's rules", () => {
    expect(kiln(["tokens"]).err).toMatch(/pick a theme: porcelain, glass/);
    const tokens = kilnJson<{ theme: string; tokens: { color: { name: string; role: string }[] }; guidance: string[] }>(["tokens", "--theme", "porcelain"]);
    expect(tokens.theme).toBe("porcelain");
    expect(tokens.tokens.color.find((c) => c.name === "panel")?.role).toBeTruthy();
    expect(tokens.guidance.length).toBeGreaterThan(3);
  });

  it("prints setup steps with the stylesheet and a note for AGENTS.md", () => {
    const out = kiln(["setup", "porcelain"]).out;
    expect(out).toContain('@import "@kiln/ui/porcelain/styles.css";');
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
    const installed = join(app, "node_modules/@kiln/ui/catalog");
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
    const store = join(app, "node_modules/.pnpm/@kiln+ui/node_modules/@kiln/ui");
    mkdirSync(join(store, "catalog/porcelain"), { recursive: true });
    mkdirSync(join(app, "node_modules/@kiln"), { recursive: true });
    symlinkSync(store, join(app, "node_modules/@kiln/ui"));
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
    mkdirSync(join(app, "node_modules/@kiln/ui/catalog"), { recursive: true });
    writeFileSync(join(app, "node_modules/@kiln/ui/catalog/catalog.json"), JSON.stringify({ items: "nope" }));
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
      ]);
      expect(out).toContain("not as a bare `npx kiln`");
    }
  });

  it("installs from the repo's themes, not the project's current copy", () => {
    const repo = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { themes: { id: string }[] };
    const app = project({ name: "app" });
    mkdirSync(join(app, "node_modules/@kiln/ui/catalog"), { recursive: true });
    // An old copy whose only theme the repo no longer has.
    const old = { ...repo, sourceHash: "older", themes: [{ ...repo.themes[0], id: "retired" }], items: [] };
    writeFileSync(join(app, "node_modules/@kiln/ui/catalog/catalog.json"), JSON.stringify(old));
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
    const fresh = install(project({ name: "app" }));
    expect(fresh.added).toEqual([`${motion} ${lucide}`]);
    expect(fresh.out).toContain("added motion and lucide-react");
    // Only the missing one, wherever the project declares the other.
    expect(install(project({ name: "app", devDependencies: { motion: "^14.20.0" } })).added).toEqual([lucide]);
    expect(install(project({ name: "app", dependencies: { "lucide-react": "^1.90.0" } })).added).toEqual([motion]);
  });

  it("keeps the versions a project already declares, and warns only about ones Kiln cannot use", () => {
    const install = fakeRepo();
    const compatible = project({ name: "app", dependencies: { motion: "^14.20.0", "lucide-react": "^1.0.0" } });
    installedPackage(compatible, "motion", "14.20.1");
    installedPackage(compatible, "lucide-react", "1.90.0");
    const kept = install(compatible);
    expect(kept.added).toEqual([]);
    expect(kept.out).not.toMatch(/left as it is/);

    const old = project({ name: "app", dependencies: { motion: "^14.0.0", "lucide-react": "^0.460.0" } });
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
    const line = 'import { GlassSurfaces } from "@kiln/ui/glass";';

    it("is in the setup steps, the agent note, the themes and every example, and only Liquid Glass's", () => {
      const setup = kiln(["setup", "glass"]).out;
      expect(setup).toContain(line);
      expect(setup).toContain("<GlassSurfaces>{children}</GlassSurfaces>");
      expect(setup).toContain("bg-page text-ink min-h-dvh");
      expect(setup).toContain("all of this except step 3");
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
      const app = project({ name: "app" });
      const agents = () => readFileSync(join(app, "AGENTS.md"), "utf8");

      expect(install(app, "glass").out).toContain(line);
      expect(agents()).toContain(line);

      const back = install(app, "porcelain").out;
      expect(back).toContain("remove <GlassSurfaces> from its root");
      expect(back).not.toContain(line);
      expect(agents()).not.toContain("GlassSurfaces");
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
