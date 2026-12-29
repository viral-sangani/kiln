#!/usr/bin/env node
// Start an opaque theme with Porcelain's API, Tailwind scan and examples. The three new files belong to
// the theme author from here on. Adding components to Porcelain never needs a second run.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [id, ...words] = process.argv.slice(2);
if (!id || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)) {
  console.error("Usage: pnpm theme:add <lowercase-theme-id> [display name]");
  process.exit(1);
}
const name = words.join(" ") || id.replaceAll("-", " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
const pkg = fileURLToPath(new URL("../packages/kiln/", import.meta.url));
const manifest = join(pkg, "package.json");
const target = join(pkg, "src/themes", id);
const base = join(pkg, "src/themes/porcelain");
const read = (path) => readFileSync(path, "utf8");
const json = (value) => JSON.stringify(value, null, 2) + "\n";
const kiln = JSON.parse(read(manifest));
// A theme ID takes precedence over a category or page at the same URL in the playground.
if (["all", "components", "tokens", "sdk", "studio"].includes(id) || existsSync(join(pkg, "../../apps/playground/src/demos/porcelain", id))) {
  console.error(`The playground already uses /${id}. Choose another theme ID.`);
  process.exit(1);
}
if (existsSync(target) || Object.keys(kiln.exports).some((key) => key === `./${id}` || key.startsWith(`./${id}/`))) {
  console.error(`Kiln already has a theme directory or an export for "${id}".`);
  process.exit(1);
}

const { id: baseId, name: baseName, ...details } = JSON.parse(read(join(base, "theme.json")));
const tokens = read(join(base, "tokens.css")).replace(/^[\s\S]*?(?=:root \{)/, "");
const styles = `@import "../../core/theme.css";
@import "./tokens.css";

/* The package exports point straight to Porcelain's modules. */
@config "../porcelain/sources.mjs";
`;
const descriptor = {
  id,
  name,
  extends: baseId,
  ...details,
  originals: `${name} uses ${baseName}'s components and blocks with their original attribution. ${details.originals}`,
};

mkdirSync(target);
writeFileSync(join(target, "tokens.css"), tokens);
writeFileSync(join(target, "styles.css"), styles);
writeFileSync(join(target, "theme.json"), json(descriptor));

// The JS and types share their physical paths. CSS and metadata belong to this theme.
for (const suffix of ["", "/blocks", "/components/*"]) {
  kiln.exports[`./${id}${suffix}`] = kiln.exports[`./${baseId}${suffix}`];
}
for (const file of ["styles.css", "theme.json"]) kiln.exports[`./${id}/${file}`] = `./dist/themes/${id}/${file}`;
writeFileSync(manifest, json(kiln));
console.log(`Created ${name} in packages/kiln/src/themes/${id}/ and added its exports. Follow docs/adding-themes.md to customise and check it.`);
