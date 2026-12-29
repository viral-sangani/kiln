const dist = process.argv[2] ?? "dist";
import { readFileSync, writeFileSync } from "node:fs";
const files = [
  "../../packages/kiln/LICENSE",
  "../../packages/kiln/THIRD_PARTY_NOTICES.md",
  "../playground/src/styles/backdrop/README.md",
  dist + "/.vite/license.md",
];
writeFileSync(dist + "/third-party-notices.txt", files.map((f) => readFileSync(f, "utf8")).join("\n\n"));
