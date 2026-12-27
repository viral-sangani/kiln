#!/usr/bin/env node
/*
 * The changelog. Each area writes what changed in .changes/<area>.md (see .changes/README.md); a release gathers them.
 *
 *   node scripts/changelog.mjs 0.2.0            gather .changes/ into a "## 0.2.0" section at the top of CHANGELOG.md,
 *                                               set packages/kiln/package.json to 0.2.0, and empty .changes/
 *   node scripts/changelog.mjs 0.2.0 --dry-run  print that section and change nothing
 *   node scripts/changelog.mjs --notes 0.2.0    print CHANGELOG.md's section for 0.2.0, for the GitHub Release (the
 *                                               release workflow runs this); fails when there is none
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHANGES = join(ROOT, ".changes");
const CHANGELOG = join(ROOT, "CHANGELOG.md");
const PACKAGE = join(ROOT, "packages/kiln/package.json");
const ORDER = ["Breaking", "Added", "Fixed"];

const args = process.argv.slice(2);
const notes = args.includes("--notes");
const dry = args.includes("--dry-run");
const version = args.find((a) => !a.startsWith("--"))?.replace(/^v/, "");
if (!version || !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  console.error("changelog: give a version, like 0.2.0. node scripts/changelog.mjs <version> [--dry-run] | --notes <version>");
  process.exit(1);
}

const changelog = existsSync(CHANGELOG) ? readFileSync(CHANGELOG, "utf8") : "# Changelog\n";

if (notes) {
  const start = changelog.search(new RegExp(`^## ${version.replace(/\./g, "\\.")}(\\s|$)`, "m"));
  if (start < 0) {
    console.error(`changelog: CHANGELOG.md has no section for ${version}. Run node scripts/changelog.mjs ${version} before tagging.`);
    process.exit(1);
  }
  const rest = changelog.slice(start);
  const end = rest.slice(3).search(/^## /m);
  const section = (end < 0 ? rest : rest.slice(0, end + 3)).replace(/^## .*\n/, "").trim();
  process.stdout.write(`${section}\n`);
  process.exit(0);
}

/** One area's file, as { section: [lines] }. Lines before any heading go under "Changed". */
function sectionsOf(text) {
  const out = {};
  let current = "Changed";
  for (const line of text.split("\n")) {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) current = heading[1];
    else if (line.trim()) (out[current] ??= []).push(line.replace(/\s+$/, ""));
  }
  return out;
}

const files = existsSync(CHANGES) ? readdirSync(CHANGES).filter((f) => f.endsWith(".md") && f !== "README.md").sort() : [];
const gathered = {};
for (const file of files) {
  for (const [section, lines] of Object.entries(sectionsOf(readFileSync(join(CHANGES, file), "utf8")))) (gathered[section] ??= []).push(...lines);
}
const sections = [...ORDER.filter((s) => gathered[s]), ...Object.keys(gathered).filter((s) => !ORDER.includes(s)).sort()];
if (!sections.length) {
  console.error("changelog: .changes/ has nothing to release.");
  process.exit(1);
}
if (new RegExp(`^## ${version.replace(/\./g, "\\.")}(\\s|$)`, "m").test(changelog)) {
  console.error(`changelog: CHANGELOG.md already has a section for ${version}.`);
  process.exit(1);
}

const date = new Date().toISOString().slice(0, 10);
const section = `## ${version} (${date})\n\n${sections.map((s) => `### ${s}\n\n${gathered[s].join("\n")}\n`).join("\n")}`;
if (dry) {
  process.stdout.write(section);
  process.exit(0);
}

// The new section goes above the newest one, under the file's heading and introduction.
const first = changelog.search(/^## /m);
const next = first < 0 ? `${changelog.trimEnd()}\n\n${section}` : `${changelog.slice(0, first)}${section}\n${changelog.slice(first)}`;
writeFileSync(CHANGELOG, next);
const pkg = JSON.parse(readFileSync(PACKAGE, "utf8"));
pkg.version = version;
writeFileSync(PACKAGE, `${JSON.stringify(pkg, null, 2)}\n`);
for (const file of files) rmSync(join(CHANGES, file));
console.log(`CHANGELOG.md has ${version}, from ${files.length} file${files.length === 1 ? "" : "s"} in .changes/, and the package is ${version}.
Next: pnpm catalog, commit, then tag and push the tag: git tag v${version} && git push origin v${version}`);
