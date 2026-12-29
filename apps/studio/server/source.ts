import { pieces, read, screens, versions } from "./files.ts";
import { direction, sectionsFor, type Project, type Revision } from "../src/model.ts";
// @ts-expect-error The package CLI shares its JavaScript catalog reader with Studio.
import { catalogPage } from "../../../packages/kiln/bin/catalog-page.mjs";

type Item = {
  theme: string;
  name: string;
  slug: string;
  category: string;
  layer: string;
  keywords: string[];
  summary: string;
  doc: string;
};
type Catalog = {
  version: string;
  sourceHash: string;
  items: Item[];
  themes: { name: string; id: string; summary: string }[];
};
const catalog: Catalog = JSON.parse(read("catalog/catalog.json"));
export const sdk = catalog.version;
export const themes = catalog.themes.map(({ name, id, summary }) => ({ name, id, summary }));
export const knownTheme = (id: string) => themes.some((t) => t.id === id);
export function search(theme: string, query: string, layer?: string) {
  const words = query.toLowerCase().split(/\s+/);
  return catalog.items
    .filter(
      (i) =>
        i.theme === theme &&
        (!layer || i.layer === layer) &&
        words.every((w) =>
          [i.name, i.category, i.slug, ...i.keywords, i.summary].join(" ").toLowerCase().includes(w),
        ),
    )
    .sort((a, b) => Number(b.slug === query) - Number(a.slug === query))
    .map(({ name, slug, layer, summary }) => ({ name, slug, layer, summary }));
}
export function reference(theme: string, slug: string): string | undefined {
  const item = catalog.items.find((i) => i.theme === theme && i.slug === slug);
  if (item)
    return catalogPage(
      read(item.doc),
      catalog.themes.find((t) => t.id === theme),
      item,
    );
}

// Freeze the file when the revision is approved. Retrieval never rebuilds against a newer SDK.
export function handoff(p: Project, r: Revision) {
  const d = r.design;
  const root = direction(p, d.primary) ? "Screen" : p.kind === "coast" ? "Coast" : "Folio";
  const code = (
    pieces +
    "\n" +
    screens[root].replace(/^"use client";\s*/, "").replace(/^import .* from "\.\/Pieces";$/m, "")
  ).replaceAll("@kilnui/react/porcelain", "@kilnui/react/" + d.theme);
  const file =
    code +
    "\nconst approved: Design = " +
    JSON.stringify(d, null, 2) +
    ";\n" +
    (root === "Screen"
      ? "const layout: (Section & Placement)[] = " + JSON.stringify(sectionsFor(p, d), null, 2) + ";\n"
      : "") +
    "\nexport default function ApprovedScreen() {\n  return <" +
    root +
    " design={approved}" +
    (root === "Screen" ? " sections={layout}" : "") +
    " />;\n}\n";
  return {
    revision: r.id,
    board: p.key,
    sourceHash: catalog.sourceHash,
    theme: d.theme,
    dark: r.dark,
    dependencies: { "@kilnui/react": r.sdk, ...versions },
    instructions:
      "Import @kilnui/react/" +
      d.theme +
      "/styles.css after Tailwind CSS. " +
      (d.theme === "glass" ? "Wrap the app in GlassSurfaces. " : "") +
      "Connect placeholder interactions and sample data to the project.",
    notes: Object.entries(r.threads)
      .filter(([, t]) => !t.resolved && t.comments.length)
      .map(([region, t]) => ({ region, ...t })),
    filename: root + ".tsx",
    source: file,
  };
}
