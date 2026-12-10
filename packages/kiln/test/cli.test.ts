// The kiln CLI (bin/kiln.mjs) against the committed catalog: what agents rely on to find components.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const PKG = join(__dirname, "..");
const BIN = join(PKG, "bin/kiln.mjs");

interface Item {
  id: string;
  slug: string;
  theme: string;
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

describe("kiln CLI", () => {
  it("lists the themes", () => {
    const themes = kilnJson<{ id: string; counts: { components: number; blocks: number } }[]>(["themes"]);
    expect(themes.map((t) => t.id)).toContain("porcelain");
    expect(themes.find((t) => t.id === "porcelain")!.counts.components).toBeGreaterThan(60);
  });

  it("finds components by what people call them", () => {
    const first = (query: string) => kilnJson<Item[]>(["search", query])[0]?.slug;
    expect(first("dropdown")).toBe("combobox");
    expect(first("tags input")).toBe("chip-input");
    expect(first("dark mode toggle")).toBe("theme-toggle");
    expect(first("kpi card")).toBe("stat-card");
    expect(kilnJson<Item[]>(["search", "loading spinner"]).map((i) => i.slug)).toContain("progress");
  });

  it("returns nothing, and says so, when nothing matches", () => {
    expect(kilnJson<Item[]>(["search", "xylophone quartz"])).toEqual([]);
    expect(kiln(["search", "xylophone quartz"]).out).toMatch(/Nothing in Kiln matches/);
  });

  it("flags loose matches", () => {
    expect(kiln(["search", "date picker"]).out).toMatch(/Only loose matches/);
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
    const tokens = kilnJson<{ theme: string; tokens: { color: { name: string; role: string }[] }; guidance: string[] }>(["tokens"]);
    expect(tokens.theme).toBe("porcelain");
    expect(tokens.tokens.color.find((c) => c.name === "panel")?.role).toBeTruthy();
    expect(tokens.guidance.length).toBeGreaterThan(3);
  });

  it("prints setup steps with the stylesheet and a note for AGENTS.md", () => {
    const out = kiln(["setup", "porcelain"]).out;
    expect(out).toContain('@import "@kiln/ui/porcelain/styles.css";');
    expect(out).toContain("<!-- kiln:start -->");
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

  it("knows the repo it belongs to", () => {
    expect(kiln(["repo"]).out.trim()).toBe(join(PKG, "../.."));
  });

  it("has a page for every catalog item", () => {
    const catalog = JSON.parse(readFileSync(join(PKG, "catalog/catalog.json"), "utf8")) as { items: Item[] };
    const missing = catalog.items.filter((i) => !existsSync(join(PKG, i.doc))).map((i) => i.id);
    expect(missing).toEqual([]);
  });
});
