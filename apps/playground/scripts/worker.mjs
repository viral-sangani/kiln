// Emit Cloudflare's prebuilt output so CI deploys exactly the files tested here.
import { cp, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { rolldown } from "rolldown";
import {
  cleanBuildOutputDir,
  getWorkerBundleDir,
  getWorkerAssetsDir,
  writeAssets,
  writeRootConfig,
  writeWorkerConfig,
  readBuildOutput,
} from "@cloudflare/build-output-utils";
import { read, pieces, screens, versions } from "../../studio/server/files.ts";
import config from "../cloudflare.config.ts";

const root = process.cwd();
const file = "worker.mjs";
await cleanBuildOutputDir(root);
await writeRootConfig({ root, buildContext: { isPreview: false } });
await writeAssets({ root, sourceDirectory: resolve("dist") });
await cp(resolve("../studio/.cache/hosted"), join(getWorkerAssetsDir(root), "studio"), {
  recursive: true,
  filter: (file) => !file.endsWith("/.vite"),
});

// A Worker has no checkout. Bind the same catalog and renderer sources the local server
// reads, at build time. Only the catalog's own document paths enter the bundle.
const catalog = JSON.parse(read("catalog/catalog.json"));
const pages = Object.fromEntries([...new Set(catalog.items.map((i) => i.doc))].map((path) => [path, read(path)]));
for (const { id } of catalog.themes) {
  const path = "src/themes/" + id + "/tokens.css";
  pages[path] = read(path);
}
const catalogFile = JSON.stringify({
  version: catalog.version,
  sourceHash: catalog.sourceHash,
  themes: catalog.themes.map(({ name, id, summary, imports, extends: base }) => ({
    name,
    id,
    summary,
    imports,
    extends: base,
  })),
  items: catalog.items.map(({ theme, name, slug, category, layer, keywords, summary, doc }) => ({
    theme,
    name,
    slug,
    category,
    layer,
    keywords,
    summary,
    doc,
  })),
});
const bundle = await rolldown({
  input: resolve(config.worker.entrypoint),
  external: [/^node:/, /^cloudflare:/],
  platform: "neutral",
  resolve: { conditionNames: ["workerd", "worker", "browser", "import", "default"], mainFields: ["module", "main"] },
  plugins: [
    {
      name: "kiln-catalog",
      resolveId(id, from) {
        if (id === "./files.ts" && from?.endsWith("studio/server/source.ts")) return "\0kiln-data";
      },
      load(id) {
        if (id !== "\0kiln-data") return;
        return (
          "export const pieces=" +
          JSON.stringify(pieces) +
          ",screens=" +
          JSON.stringify(screens) +
          ",versions=" +
          JSON.stringify(versions) +
          ";const files=" +
          JSON.stringify({ ...pages, "catalog/catalog.json": catalogFile }) +
          "; export function read(name){return files[name]}"
        );
      },
    },
  ],
});
const { output } = await bundle.generate({ format: "esm", minify: true, codeSplitting: false });
await bundle.close();
if (output.length !== 1) throw Error("Expected one Worker module.");
const code = output[0].code;
const dest = getWorkerBundleDir(root);
await mkdir(dest, { recursive: true });
await writeFile(join(dest, file), code);
await writeWorkerConfig({
  root,
  config: { ...config.worker, entrypoint: file },
  manifest: { type: "complete", mainModule: file, modules: { [file]: { type: "esm" } } },
});
await readBuildOutput(root);
console.log("Cloudflare Worker ready", Math.ceil(gzipSync(code).length / 1024), "KiB compressed");
