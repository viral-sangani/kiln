import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import catalog from "../../../packages/kiln/catalog/catalog.json";
import { THEMES } from "../src/demos";
import { kilnPrompt } from "../src/prompt";

const cli = join(import.meta.dirname, "../../../packages/kiln/bin/kiln.mjs");

/** The slugs the inventory lists, under its two headings. */
function inventory(prompt: string) {
  const text = prompt.slice(prompt.indexOf("\n## Inventory"), prompt.indexOf("\n## My need"));
  const [components = "", blocks = ""] = text.split("\nBlocks, from ");
  return {
    components: components.split("\n").flatMap((line) => (line.startsWith("- ") ? line.slice(line.indexOf(": ") + 2).split(", ") : [])),
    blocks: blocks.trim().split("\n").at(-1)!.split(", "),
  };
}

describe.each(THEMES.map((t) => [t.meta.name, t] as const))("the %s prompt", (_, theme) => {
  const prompt = kilnPrompt(theme);

  it("lists every slug the catalog has for the theme, once, split into components and blocks", () => {
    const items = catalog.items.filter((i) => i.theme === theme.id);
    const slugs = (kind: string) => items.filter((i) => i.kind === kind).map((i) => i.slug).sort();
    const listed = inventory(prompt);
    expect(listed.components.sort()).toEqual(slugs("component"));
    expect(listed.blocks.sort()).toEqual(slugs("block"));
    expect(prompt).toContain(`All ${items.length} slugs`);
  });

  it("ends where the need is typed", () => {
    expect(prompt.endsWith("\n## My need\n\n")).toBe(true);
  });

  it("searches before it sets anything up", () => {
    const build = prompt.indexOf("## 4. Only when I ask you to build");
    expect(build).toBeGreaterThan(prompt.indexOf("## 1. Search by need"));
    expect(prompt.indexOf(`kiln-ui.tgz install ${theme.id}`)).toBeGreaterThan(build);
    expect(prompt.slice(0, build)).toContain("do not install anything or edit any file");
  });

  it("puts the project's theme ahead of the one it was copied from", () => {
    expect(prompt).toContain(`\`"kiln": { "theme" }\``);
    expect(prompt).toContain("Never switch a project's theme without asking.");
  });

  // The prompt's own two commands, run as written, so a renamed command, flag or item fails here.
  it("shows search and show commands that work", () => {
    const commands = [...prompt.matchAll(/^ {4}kiln (.+)$/gm)].map((m) => m[1]!);
    expect(commands).toHaveLength(2);
    for (const command of commands) {
      const args = command.match(/"[^"]*"|\S+/g)!.map((arg) => arg.replaceAll('"', ""));
      const output = execFileSync(process.execPath, [cli, ...args], { encoding: "utf8" });
      expect(output.toLowerCase(), command).toContain("combobox");
      expect(output, command).toContain(`@kilnui/react/${theme.id}`);
    }
  });
});

it("installs and searches from the newest release, never from a registry, and never says whose kit it is", () => {
  for (const theme of THEMES) {
    const prompt = kilnPrompt(theme);
    expect(prompt).toContain(`npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install ${theme.id}`);
    expect(prompt).not.toMatch(/\bmy (React )?component kit\b|not published|git clone/i);
  }
});

it("asks for the root wrapper in Liquid Glass's prompt alone, with its import", () => {
  for (const theme of THEMES) {
    const prompt = kilnPrompt(theme);
    expect(prompt.includes('`import { GlassSurfaces } from "@kilnui/react/glass";`'), theme.id).toBe(theme.id === "glass");
    expect(prompt.includes("GlassSurfaces"), theme.id).toBe(theme.id === "glass");
  }
});

it("tells a theme that shares components where else its API is documented, and no other theme", () => {
  const fallback = "take the API from that";
  const base = THEMES[0]!;
  for (const theme of THEMES) {
    const shared = theme !== base && theme.demos.every((demo, i) => demo === base.demos[i]);
    const prompt = kilnPrompt(theme);
    expect(prompt.includes(fallback), theme.id).toBe(shared);
    expect(prompt).toContain(`catalog/${theme.id}/README.md`);
    expect(prompt).toContain(`https://kiln.sidemaxx.ing/catalog/${theme.id}/<slug>.md`);
    expect(prompt).toContain("--layer recipe");
  }
});
