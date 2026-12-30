import { pieces, read, screens, versions } from "./files.ts";
import {
  direction,
  sectionsFor,
  templateDesign,
  titleOf,
  placements,
  type Project,
  type Revision,
} from "../src/model.ts";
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

type Layout = ReturnType<typeof sectionsFor>;
type Chunk = string | [number, number];
type Part = { id: string; label: string; filename: string };

// A project may already use different versions by the time it reads an approval.
function tokens(theme: string, dark: boolean) {
  const [light, night] = read("src/themes/" + theme + "/tokens.css")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(/\.dark\s*\{/);
  const values = (light + (dark ? night : "")).matchAll(/(--kiln-[\w-]+):\s*([^;]+);/g);
  const take = new Set([
    "page",
    "panel",
    "ink",
    "ink-muted",
    "line",
    "contrast",
    "signal-hue",
    "signal",
    "roundness",
    "radius-control",
    "radius-panel",
    "glass-action",
    "glass-selection",
  ]);
  return Object.fromEntries(
    [...values].filter(([, key]) => take.has(key.slice(7))).map(([, key, value]) => [key, value.trim()]),
  );
}

// Only named imports and examples from Kiln's own generated catalog are compiled into the file.
// Give each demo its own closure so repeated fixtures, helpers and names cannot shadow each other.
function examples(slugs: string[]) {
  if (!slugs.length) return ["function CatalogExample(_props:{slug:string}) { return null; }"];
  const types = new Set<string>();
  const modules = slugs.map((slug) => {
    const doc = catalog.items.find((x) => x.theme === "porcelain" && x.slug === slug)?.doc;
    const example = doc && read(doc).match(/## Example\n\n```tsx\n([\s\S]*?)\n```\n/)?.[1];
    if (!example) throw Error("Unknown catalog example: " + slug);
    const component = "Example_" + slug.replaceAll("-", "_");
    const aliases: string[] = [];
    const imports: string[] = [];
    const body = example.replace(
      /^import\s+(type )?\{([^}]*)\}\s+from\s+"([^"]+)";/gm,
      (_, typeOnly: string, names: string, lib: string) => {
        const bindings: string[] = [];
        for (const raw of names.split(",")) {
          if (!raw.trim()) continue;
          const [name, local = name] = raw
            .trim()
            .replace(/^type /, "")
            .split(/\s+as\s+/);
          if (typeOnly || raw.trim().startsWith("type ")) {
            if (!types.has(local)) bindings.push("type " + raw.trim().replace(/^type /, ""));
            types.add(local);
          } else {
            // Preserve local names without shadowing other examples or globals like Map.
            const binding = component + "_" + local;
            bindings.push(name + " as " + binding);
            aliases.push("  const " + local + " = " + binding + ";");
          }
        }
        if (bindings.length) imports.push("import { " + bindings.join(", ") + ' } from "' + lib + '";');
        return "";
      },
    );
    const content = body
      .replace(/^"use client";\s*/, "")
      .replace("export default function ", "return function ")
      // The SDK's chat fixture uses an ES2023 method, but the exported screen supports ES2022.
      .replace("messages.slice(0, index).findLast(", "messages.slice(0, index).reverse().find(");
    return {
      component,
      imports: imports.join("\n"),
      code: "const " + component + " = (() => {\n" + aliases.join("\n") + "\n" + content + "\n})();",
    };
  });
  return [
    'import { LayerContainer as ExampleFrame } from "@kilnui/react";',
    ...modules.map((m) => m.imports),
    ...modules.map((m) => m.code),
    "function CatalogExample({slug}: {slug:string}) {\n" +
      modules
        .map(
          (m, i) =>
            "  if(slug === " +
            JSON.stringify(slugs[i]) +
            ') return <ExampleFrame className="@container relative isolate flex min-h-32 min-w-0 w-full items-center justify-center [contain:layout]"><' +
            m.component +
            " /></ExampleFrame>;",
        )
        .join("\n") +
      "\n  return null;\n}",
  ];
}

function group(layout: Layout, id: string) {
  const selected = new Set([id]);
  const root = { ...layout.find((s) => s.id === id)! };
  // Detached children keep the visual choices they inherited from a parent group.
  for (let depth = 0; root.parent && depth < layout.length; depth++) {
    const parent = layout.find((s) => s.id === root.parent);
    root.parent = parent?.parent;
    root.density ??= parent?.density;
    root.spacing ??= parent?.spacing;
    root.typography ??= parent?.typography;
  }
  return layout
    .filter((s) => {
      if (s.parent && selected.has(s.parent)) selected.add(s.id);
      return selected.has(s.id);
    })
    .map((s) => (s.id === id ? root : s));
}

// Freeze every file at approval time. Keep a single copy of large identical source fragments
// (the template, embedded photos and catalog fixtures) in the SQLite row.
export function handoff(p: Project, r: Revision) {
  const root = direction(p, r.design.primary) ? "Screen" : p.kind === "coast" ? "Coast" : "Folio";
  const d = root === "Screen" ? r.design : templateDesign(p, r.design);
  const layout = sectionsFor(p, r.design);
  const theme = (code: string) => code.replaceAll("@kilnui/react/porcelain", "@kilnui/react/" + d.theme);
  const screen = screens[root]
    .replace(/^"use client";\s*/, "")
    .replace(/^import .* from "\.\/(Pieces|CatalogExample)";$/gm, "");
  const parameters = "const approved: Design = " + JSON.stringify(d, null, 2) + ";";
  const shared = theme(pieces);
  function render(scope?: string) {
    const selected = scope ? group(layout, scope) : layout;
    const snippets =
      root === "Screen"
        ? examples([
            ...new Set(selected.flatMap((s) => (s.type === "CatalogExample" && s.slug ? [s.slug] : []))),
          ]).map(theme)
        : [];
    const props =
      root === "Screen" ? " sections={layout}" : scope ? " region={" + JSON.stringify(scope) + "}" : "";
    return [
      shared,
      theme(screen),
      ...snippets,
      parameters,
      ...(root === "Screen"
        ? [
            "const layout: (Section & Placement)[] = [",
            ...selected.map((s) => JSON.stringify(s, null, 2) + ","),
            "];",
          ]
        : []),
      "export default function Approved" +
        (scope ? "Section" : "Screen") +
        "() {\n  return <" +
        root +
        " design={approved}" +
        props +
        " />;\n}\n",
    ];
  }
  const filename = root + ".tsx";
  const source = render().join("\n");
  const parts: Part[] = [{ id: "screen", label: "Full screen", filename }];
  const files: Record<string, Chunk[]> = {};
  const add = (part: Part, chunks: string[]) => {
    parts.push(part);
    files[part.id] = chunks.map((chunk) => {
      const start = source.indexOf(chunk);
      return start < 0 ? chunk : [start, chunk.length];
    });
  };
  const areas =
    root === "Screen"
      ? layout.map((s) => ({ id: s.id, title: s.title }))
      : [
          "Header",
          "Lead section",
          "Second section",
          ...(root === "Folio" && d.primary !== 1 && d.secondary !== 1 ? ["Holdings"] : []),
        ].map((id) => ({ id, title: id }));
  for (const { id, title } of areas) {
    add({ id: "section:" + id, label: title, filename: id.replaceAll(" ", "-") + ".tsx" }, render(id));
  }
  const slots =
    root === "Screen"
      ? new Set(layout.flatMap((s) => s.controls ?? []))
      : new Set(["Button", "Badge", ...(root === "Folio" || d.secondary === 8 ? ["Input"] : [])]);
  for (const name of slots) {
    add({ id: "control:" + name, label: name, filename: name + ".tsx" }, [
      shared,
      parameters,
      "export default function Approved" +
        name +
        '() {\n  return <Element kind="' +
        name +
        '" elements={approved.elements} />;\n}\n',
    ]);
  }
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
    decisions: {
      layout: titleOf(p, r.design),
      note: direction(p, r.design.primary)?.note,
      placements: placements(p, r.design),
      treatments: d.elements,
      frozen: p.frozen,
      locks: p.locks,
    },
    tokens: tokens(d.theme, r.dark),
    filename,
    source,
    parts,
    files,
  };
}

// Use the saved source, even if the SDK or themes have changed since approval.
// Legacy approvals already contain an immutable screen, but have no part index.
export function selectArtifact(saved: ReturnType<typeof handoff>, part = "screen") {
  const { files, ...artifact } = saved;
  if (part === "screen") return artifact;
  const entry = artifact.parts?.find((item) => item.id === part);
  if (!entry || !files?.[part]) return undefined;
  const source = files[part]
    .map((x) => (typeof x === "string" ? x : artifact.source.slice(x[0], x[0] + x[1])))
    .join("\n");
  return { ...artifact, filename: entry.filename, source };
}
