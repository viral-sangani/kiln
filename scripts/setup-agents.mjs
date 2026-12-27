#!/usr/bin/env node
/*
 * Makes Kiln available to every coding agent on this machine:
 *   ~/.local/bin/kiln          -> packages/kiln/bin/kiln.mjs   (the CLI, from any folder)
 *   ~/.agents/skills/kiln      -> skills/kiln                  (the skill: when and how to use Kiln)
 *   ~/.claude/skills/kiln      -> ../../.agents/skills/kiln    (Claude Code, if installed)
 *   ~/.codex/skills/kiln       -> ../../.agents/skills/kiln    (Codex, if installed)
 *
 * Everything is a symlink into this repo, so pulling or editing the repo updates them. Run it again after moving
 * the repo. It only ever replaces symlinks, never real files or folders.
 *
 *   node scripts/setup-agents.mjs            link (pnpm setup:agents)
 *   node scripts/setup-agents.mjs --remove   unlink
 */

import { existsSync, lstatSync, mkdirSync, readlinkSync, symlinkSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const HOME = homedir();
const remove = process.argv.includes("--remove");

const links = [
  { path: join(HOME, ".local/bin/kiln"), target: join(ROOT, "packages/kiln/bin/kiln.mjs"), make: true },
  { path: join(HOME, ".agents/skills/kiln"), target: join(ROOT, "skills/kiln"), make: true },
  // Agents that read skills from their own folder get a relative link to the shared one, like the other skills here.
  { path: join(HOME, ".claude/skills/kiln"), target: "../../.agents/skills/kiln", make: false },
  { path: join(HOME, ".codex/skills/kiln"), target: "../../.agents/skills/kiln", make: false },
];

const isLink = (path) => {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
};
const exists = (path) => isLink(path) || existsSync(path);

for (const { path, target, make } of links) {
  const shown = path.replace(HOME, "~");
  if (remove) {
    // Only the links this script makes; another tool may own one of the same name.
    if (isLink(path) && readlinkSync(path) === target) {
      unlinkSync(path);
      console.log(`removed ${shown}`);
    }
    continue;
  }
  if (!existsSync(dirname(path))) {
    if (!make) {
      console.log(`skipped ${shown} (no ${dirname(path).replace(HOME, "~")} here)`);
      continue;
    }
    mkdirSync(dirname(path), { recursive: true });
  }
  if (exists(path)) {
    if (!isLink(path)) {
      console.log(`left ${shown} alone: it is a real file or folder, not a link. Move it away and run this again.`);
      continue;
    }
    if (readlinkSync(path) === target) {
      console.log(`ok ${shown} -> ${target.replace(HOME, "~")}`);
      continue;
    }
    unlinkSync(path);
  }
  symlinkSync(target, path);
  console.log(`linked ${shown} -> ${target.replace(HOME, "~")}`);
}

if (!remove) {
  const bin = join(HOME, ".local/bin");
  const onPath = (process.env.PATH ?? "").split(":").some((p) => resolve(p) === bin);
  if (!onPath) console.log(`\n~/.local/bin is not on PATH: add it, or call the CLI as node ${join(ROOT, "packages/kiln/bin/kiln.mjs")}`);
  else console.log('\nDone. Try: kiln search "searchable dropdown"');
}
