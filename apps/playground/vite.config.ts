import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { ownImports, sampleTokens, scopeCss, stageScope } from "./src/styles/scope-css.ts";

// By default the playground runs on the package source for instant reloads. KILN_FROM=dist builds it
// against the compiled package instead, the way an app installs it.
const fromDist = process.env.KILN_FROM === "dist";
const src = (path: string) => fileURLToPath(new URL(`../../packages/kiln/src/${path}`, import.meta.url));

// Token themes have their own styles and descriptor, and no modules or demo list. Use the package's export order
// for the picker, so adding a theme with scripts/add-shared-theme.mjs needs no parallel list here.
const pkg = JSON.parse(readFileSync(new URL("../../packages/kiln/package.json", import.meta.url), "utf8"));
const inherited = Object.keys(pkg.exports).flatMap((key) => {
  const id = /^\.\/([\w-]+)\/theme\.json$/.exec(key)?.[1];
  if (!id) return [];
  const descriptor = JSON.parse(readFileSync(src(`themes/${id}/theme.json`), "utf8"));
  return descriptor.extends === "porcelain" ? [id] : [];
});

// The licences of the code this site ships require their notices to travel with it, and minifying drops the
// source headers. The build gathers them into one text file, linked from the page's <head> so nothing shows:
// first the files that hold the notices of vendored code, then the LICENSE and NOTICE files of every npm package
// whose code ends up in the bundle (React DOM, Floating UI, Motion, Paper Shaders, ...), found from the module
// graph so a new dependency cannot be missed. A missing file, or a bundled package without one, fails the build.
const NOTICE_FILES = [
  "../../packages/kiln/THIRD_PARTY_NOTICES.md", // Kiln's components, ported from the four libraries
  "src/originals/uistacks/LICENSE",
  "src/originals/arc/NOTICE.md",
  "src/originals/beui/LICENSE-beui.txt",
  "src/originals/panelo/bundle/LICENSES.txt", // the packages compiled into Panelo's bundle, which is imported raw
  "src/styles/backdrop/README.md", // the photographs behind Liquid Glass previews (CC0)
];
const LICENSE_FILE = /^(licen[cs]e|notice|copying)(\.|-|$)/i;

/** The packages under node_modules that the bundled modules come from, as "name@version" -> package folder. */
function bundledPackages(moduleIds: Iterable<string>) {
  const packages = new Map<string, string>();
  for (const raw of moduleIds) {
    const id = raw.replace(/^\0/, "").split("?")[0].replaceAll("\\", "/");
    const at = id.lastIndexOf("/node_modules/");
    if (at < 0) continue;
    const rest = id.slice(at + "/node_modules/".length).split("/");
    const name = rest[0].startsWith("@") ? `${rest[0]}/${rest[1]}` : rest[0];
    const dir = id.slice(0, at) + "/node_modules/" + name;
    if (!existsSync(join(dir, "package.json"))) continue;
    const { version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { version: string };
    packages.set(`${name}@${version}`, dir);
  }
  return new Map([...packages].sort(([a], [b]) => a.localeCompare(b)));
}

const thirdPartyNotices = (): Plugin => ({
  name: "third-party-notices",
  apply: "build",
  generateBundle(_options, bundle) {
    const vendored = NOTICE_FILES.map((path) => {
      const text = readFileSync(new URL(path, import.meta.url), "utf8").trim();
      return `===== ${path.replace("../../", "")} =====\n\n${text}\n`;
    });
    const ids = Object.values(bundle).flatMap((file) => (file.type === "chunk" ? file.moduleIds : []));
    const packages = [...bundledPackages(ids)].map(([key, dir]) => {
      const files = readdirSync(dir).filter((file) => LICENSE_FILE.test(file)).sort();
      if (files.length === 0) this.error(`${key} is in the bundle but has no LICENSE or NOTICE file to ship.`);
      const { license } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { license?: string };
      const texts = files.map((file) => readFileSync(join(dir, file), "utf8").trim());
      return `===== npm: ${key}${license ? ` (${license})` : ""} =====\n\n${texts.join("\n\n")}\n`;
    });
    this.emitFile({ type: "asset", fileName: "third-party-notices.txt", source: [...vendored, ...packages].join("\n\n") });
  },
  transformIndexHtml: () => [{ tag: "link", attrs: { rel: "license", href: "/third-party-notices.txt" }, injectTo: "head" }],
});

// `virtual:kiln-stage/<theme>.css`: a theme's own stylesheets (tokens.css, material.css ...), scoped to the
// playground's preview stages, so the shell stays Porcelain and the theme shows only where a preview is
// (src/styles/scope-css.ts). Read from the package as it resolves, so KILN_FROM=dist scopes the compiled files.
const STAGE_PREFIX = "virtual:kiln-stage/";
const INHERITED = "virtual:kiln-inherited-themes";
const SAMPLES = "virtual:kiln-samples.css?inline";
const kilnStages = (): Plugin => ({
  name: "kiln-stages",
  enforce: "pre",
  resolveId(id) {
    if (id === INHERITED || id === SAMPLES || (id.startsWith(STAGE_PREFIX) && id.endsWith(".css"))) return `\0${id}`;
  },
  async load(id) {
    if (id === `\0${INHERITED}`) {
      // Named imports keep the rest of each descriptor (sources, licences, guidance) out of the shell.
      const imports = inherited.map((theme, i) => `import { name as n${i}, summary as s${i} } from "@kilnui/react/${theme}/theme.json";`);
      const themes = inherited.map((theme, i) =>
        `{ id: "${theme}", meta: { name: n${i}, summary: s${i} }, stylesheet: () => import("${STAGE_PREFIX}${theme}.css") }`,
      );
      return `${imports.join("\n")}\nexport default [${themes.join(",\n")}];`;
    }
    const samples = id === `\0${SAMPLES}`;
    if (!samples && !id.startsWith(`\0${STAGE_PREFIX}`)) return;
    const themes = samples ? inherited : [id.slice(STAGE_PREFIX.length + 1, -".css".length)];
    const scoped: string[] = [];
    for (const theme of themes) {
      const styles = await this.resolve(`@kilnui/react/${theme}/styles.css`);
      if (!styles) this.error(`kiln-stages: no stylesheet for the theme "${theme}".`);
      const stylesPath = styles.id.split("?")[0];
      this.addWatchFile(stylesPath);
      const files = ownImports(readFileSync(stylesPath, "utf8")).map((file) => join(dirname(stylesPath), file));
      const scope = samples ? `[data-kiln-sample][data-kiln-stage="${theme}"]` : stageScope(theme);
      for (const file of files) {
        // The overview sample needs the palette and shape tokens, not overrides for other controls.
        if (samples && file !== join(dirname(stylesPath), "tokens.css")) continue;
        this.addWatchFile(file);
        scoped.push(scopeCss(readFileSync(file, "utf8"), scope));
      }
    }
    const css = scoped.join("\n");
    return samples ? sampleTokens(css) : css;
  },
});

// The demos' lists (src/demos/<theme>/<category>/index.ts) name each demo's search words, which only a search needs and
// which weigh as much as the names and summaries. Pages get the lists without them; `<list>?words` has them alone, by
// slug (src/demos/words.ts).
const LIST = /\/src\/demos\/[\w-]+\/[\w-]+\/index\.ts$/;
const WORDS = /^[ \t]*keywords: (\[(?:[^\]"]|"(?:[^"\\]|\\.)*")*\]),?\n/gm;
const searchWords = (): Plugin => ({
  name: "kiln-search-words",
  enforce: "pre",
  load(id) {
    const [file, query] = id.split("?");
    if (query !== "words" || !LIST.test(file)) return;
    this.addWatchFile(file);
    const entries = readFileSync(file, "utf8").split(/^[ \t]*slug: /m).slice(1);
    const words = entries.map((entry) => {
      const slug = /^"([\w-]+)"/.exec(entry)?.[1];
      const [found] = entry.matchAll(WORDS);
      if (!slug || !found) return this.error(`${file}: an entry${slug ? ` ("${slug}")` : ""} has no \`keywords: ["…"],\` line of its own.`);
      return `${JSON.stringify(slug)}: ${found[1]}`;
    });
    return `export default {${words.join(",")}};`;
  },
  transform(code, id) {
    if (LIST.test(id)) return { code: code.replace(WORDS, ""), map: null };
  },
});

export default defineConfig({
  plugins: [kilnStages(), searchWords(), react(), tailwindcss(), thirdPartyNotices()],
  // The playground puts every component on one page, so its single chunk is large on purpose. Apps that import
  // a few components get only those: the package is one ES module per component.
  build: { chunkSizeWarningLimit: 4000 },
  resolve: {
    // "@kilnui/react" is the shared core; "@kilnui/react/<theme>[/blocks|/components/<group>/<name>|/styles.css|/theme.json]"
    // maps onto src/themes/<theme>/... . Inherited themes point just their JS imports to Porcelain, like the package.
    alias: fromDist
      ? []
      : [
          { find: /^@kilnui\/react$/, replacement: src("index.ts") },
          ...inherited.map((id) => ({ find: new RegExp(`^@kilnui/react/${id}(?=$|/blocks$|/components/)`), replacement: src("themes/porcelain") })),
          { find: /^@kilnui\/react\/([\w-]+)\/components\/(.+)$/, replacement: src("themes/$1/components/$2") },
          { find: /^@kilnui\/react\/([\w-]+)\/blocks$/, replacement: src("themes/$1/blocks/index.ts") },
          { find: /^@kilnui\/react\/([\w-]+)\/(styles\.css|theme\.json)$/, replacement: src("themes/$1/$2") },
          { find: /^@kilnui\/react\/([\w-]+)$/, replacement: src("themes/$1/index.ts") },
        ],
  },
});
