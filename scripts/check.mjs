#!/usr/bin/env node
/*
 * Everything that has to pass before a change is done (`pnpm check`): types, contrast, the catalog, tests and builds.
 * Parts that don't depend on each other run side by side, KILN_JOBS at a time (3 unless set). A part's output shows
 * only when it fails; all of it is kept in node_modules/.cache/kiln-check/<part>.log.
 *
 *   node scripts/check.mjs                 all of it
 *   node scripts/check.mjs types catalog   only the parts whose name has one of these words
 *   node scripts/check.mjs --groups        the parts as JSON, in groups that can run on separate machines (a part and
 *                                          the parts it waits for stay together): what CI's job matrix runs
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const LOGS = join(ROOT, "node_modules/.cache/kiln-check");
const JOBS = Math.max(1, Number(process.env.KILN_JOBS) || 3);

const ui = (...args) => ["--filter", "@kilnui/react", ...args];
const site = (...args) => ["--filter", "@kiln/playground", ...args];
const vitest = ["exec", "vitest", "run", "--maxWorkers=2"];
// The test files that take longest, each a part of its own. Every demo is mounted and checked in demos.test.tsx, in
// thirds: KILN_DEMOS says which.
const LONG = ["test/demos.test.tsx", "test/originals.test.tsx", "test/app.test.tsx"];
const [DEMOS, ORIGINALS, APP] = LONG;

/** Slowest first, so they start first. `after` names the parts that must have passed. */
const PARTS = [
  ...[1, 2, 3].map((n) => ({ name: `tests-demos-${n}`, run: site(...vitest, DEMOS), env: { KILN_DEMOS: `${n}/3` } })),
  { name: "tests-site", run: site(...vitest, ...LONG.flatMap((file) => ["--exclude", file])) },
  { name: "tests-originals", run: site(...vitest, ORIGINALS) },
  { name: "tests-app", run: site(...vitest, APP) },
  { name: "tests-package", run: ui(...vitest) },
  { name: "types-package", run: ui("typecheck") },
  { name: "types-site", run: site("typecheck") },
  { name: "catalog", run: ["catalog:check"] },
  { name: "contrast", run: ["check:contrast"] },
  // The package's build rewrites Glass's modules when they are out of date: the catalog check has to see that first.
  { name: "build-package", run: ui("build"), after: "catalog" },
  { name: "studio", run: ["--filter", "@kiln/studio", "check"], after: "build-package" },
  // Both Studio checks invoke Vite in the same project. Keep them on one dependency chain, even for a partial run.
  { name: "build-site", run: site("build"), after: "studio" },
  { name: "glass-site", run: site("check:glass"), after: "build-site" },
  // Every page of that build in Chrome: hydration, console errors, failed requests, sideways scrolling.
  { name: "pages-site", run: site("check:pages"), after: "glass-site" },
  // The site again, on the compiled package, the way an app installs it. It writes the same dist/, so after the pages.
  { name: "build-site-dist", run: site("build:dist"), after: "pages-site" },
  { name: "hosted", run: ["check:hosted"], after: "build-site-dist" },
];

if (process.argv.includes("--groups")) {
  const group = new Map(PARTS.map((part) => [part.name, [part.name]]));
  for (const part of PARTS.filter((p) => p.after)) {
    const mine = group.get(part.name);
    const theirs = group.get(part.after);
    if (mine === theirs) continue;
    theirs.push(...mine);
    for (const name of mine) group.set(name, theirs);
  }
  // Slowest first, as in PARTS; each group's parts in the order they run.
  const groups = [...new Set(group.values())].map((names) => PARTS.filter((p) => names.includes(p.name)).map((p) => p.name).join(" "));
  console.log(JSON.stringify(groups));
  process.exit(0);
}

const words = process.argv.slice(2);
/** Whether `word` asks for `part`: a part's whole name asks for that one alone, a piece of a name for every part with it. */
const asksFor = (word, part) => (PARTS.some((p) => p.name === word) ? part.name === word : part.name.includes(word));
const waiting = PARTS.filter((part) => words.length === 0 || words.some((word) => asksFor(word, part)));
if (waiting.length === 0) {
  console.error(`check: no part matches "${words.join(" ")}". The parts: ${PARTS.map((part) => part.name).join(", ")}`);
  process.exit(1);
}
const picked = new Set(waiting.map((part) => part.name));
/** What `part` waits for: the nearest picked part up its chain, so one that was left out hands the wait on. */
function firstOf(part) {
  let name = part.after;
  while (name && !picked.has(name)) name = PARTS.find((p) => p.name === name).after;
  return name;
}
const results = new Map();
const started = Date.now();
const seconds = (since) => `${Math.round((Date.now() - since) / 1000)}s`;
mkdirSync(LOGS, { recursive: true });

function run(part) {
  const since = Date.now();
  return new Promise((done) => {
    const child = spawn("pnpm", part.run, { cwd: ROOT, env: { ...process.env, CI: "1", ...part.env }, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (text) => (output += text));
    child.stderr.on("data", (text) => (output += text));
    child.on("error", (error) => (output += error.message));
    child.on("close", (code) => {
      writeFileSync(join(LOGS, `${part.name}.log`), output);
      results.set(part.name, code === 0);
      console.log(`${code === 0 ? "✓" : "✗"} ${part.name} (${seconds(since)})`);
      if (code !== 0) console.log(`${output.trim().split("\n").slice(-60).join("\n")}\n  All of it: ${join(LOGS, `${part.name}.log`)}\n`);
      done();
    });
  });
}

/** Takes parts until none is left that can still run. */
async function work(running) {
  while (waiting.length > 0) {
    const at = waiting.findIndex((part) => !firstOf(part) || results.has(firstOf(part)));
    if (at < 0) {
      await Promise.race(running);
      continue;
    }
    const [part] = waiting.splice(at, 1);
    if (results.get(firstOf(part)) === false) {
      results.set(part.name, false);
      console.log(`- ${part.name}: not run, as ${firstOf(part)} failed`);
      continue;
    }
    const job = run(part).then(() => running.delete(job));
    running.add(job);
    await job;
  }
}

const running = new Set();
await Promise.all(Array.from({ length: Math.min(JOBS, waiting.length) }, () => work(running)));
const failed = [...results].filter(([, passed]) => !passed).map(([name]) => name);
console.log(failed.length ? `\ncheck: failed in ${seconds(started)}: ${failed.join(", ")}` : `\ncheck: all ${results.size} parts passed in ${seconds(started)}`);
process.exit(failed.length ? 1 : 0);
