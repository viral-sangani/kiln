import { execFileSync } from "node:child_process";
import { existsSync, readFileSync as read, writeFileSync as write, mkdirSync } from "node:fs";
import { ownImports, scopeCss, stageScope } from "../playground/src/styles/scope-css.ts";
const get = (file) => read(file, "utf8");
const kit = "node_modules/@kilnui/react";
// Standalone type checks and export tests can run before the first workspace build.
if (!existsSync(kit + "/dist/index.js"))
  execFileSync("pnpm", ["--filter", "@kilnui/react", "build"], { stdio: "inherit" });
const { themes, version } = JSON.parse(get(kit + "/catalog/catalog.json"));
const files = themes
  .filter((t) => t.id !== "porcelain")
  .map((t) => {
    const path = kit + "/dist/themes/" + t.id + "/";
    return ownImports(get(path + "styles.css"))
      .map((name) => scopeCss(get(path + name), stageScope(t.id)))
      .join("\n");
  });
mkdirSync(".cache", { recursive: true });
write(".cache/themes.css", files.join("\n"));
write(
  ".cache/themes.json",
  JSON.stringify({ version, themes: themes.map(({ id, name, summary }) => ({ id, name, summary })) }),
);
