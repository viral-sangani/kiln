// Runs after `vite build`. Tailwind drops any utility it never saw, silently, so a broken @source or a missed
// alias would ship a page with no surfaces and no focus rings. This checks the built CSS for:
//   - utilities used only inside the Kiln package (proves Tailwind scanned the package, not just the playground),
//   - utilities used by the playground, and the token layer itself,
//   - every var(--kiln-*) the CSS reads being defined somewhere in it.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const assets = join(dirname(fileURLToPath(import.meta.url)), "../dist/assets");
const css = readdirSync(assets)
  .filter((file) => file.endsWith(".css"))
  .map((file) => readFileSync(join(assets, file), "utf8"))
  .join("\n");

if (!css) {
  console.error("verify-css: no CSS found in dist/assets. Run vite build first.");
  process.exit(1);
}

// Class names as they appear in CSS, with Tailwind's escapes.
const expected = {
  "package-only utilities": [
    ".rounded-control-lg", // Button xl
    ".bg-ai-wash", // GenerationProgress
    ".text-code-keyword", // CodeBlock
    ".focus-visible\\:ring-signal", // every focus ring
    ".bg-positive-wash", // Badge success, StatCard
  ],
  "playground and block utilities": [".bg-panel", ".bg-backdrop", ".text-ink", ".text-ink-muted", ".rounded-panel", ".shadow-resting", ".text-label", ".text-display-sm"],
  "token layer": ["--kiln-page:", "--kiln-signal-hue:", "--kiln-roundness:", ".dark"],
};

let failures = 0;
for (const [group, needles] of Object.entries(expected)) {
  const missing = needles.filter((needle) => !css.includes(needle));
  if (missing.length) {
    failures += missing.length;
    console.error(`verify-css: missing ${group}: ${missing.join(", ")}`);
  }
}

const defined = new Set([...css.matchAll(/(--kiln-[\w-]+)\s*:/g)].map((m) => m[1]));
const read = new Set([...css.matchAll(/var\(\s*(--kiln-[\w-]+)/g)].map((m) => m[1]));
const undefinedVars = [...read].filter((name) => !defined.has(name));
if (undefinedVars.length) {
  failures += undefinedVars.length;
  console.error(`verify-css: read but never defined: ${undefinedVars.join(", ")}`);
}

if (failures) process.exit(1);
console.log(`verify-css: ok (${(css.length / 1024).toFixed(0)} KB of CSS, ${defined.size} Kiln tokens, ${read.size} read).`);
