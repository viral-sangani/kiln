#!/usr/bin/env node
/*
 * Kiln's agent catalog, generated from the source so it can never drift from the code.
 *
 * Writes into packages/kiln, so it ships inside the package:
 *   llms.txt                    the short index an agent reads first: how to use Kiln, the themes, one line per item
 *   catalog/<theme>/README.md   one theme: look, setup, how to style your own markup, tokens, contents
 *   catalog/<theme>/<slug>.md   import line, example, props and types. Token themes reuse the base page.
 *   catalog/catalog.json        the index as data, for the `kiln` CLI (packages/kiln/bin/kiln.mjs)
 *
 * It reads each theme's theme.json and index files, the token vocabulary in src/core/theme.css, each module's
 * exported types (with their JSDoc) and default props, and each playground demo
 * (apps/playground/src/demos/<theme>/<category>/): its name, summary and keywords from the category's index.ts, and its
 * example, the file <slug>.tsx, as it is. Every example is typechecked against the source.
 *
 * A theme can wear another theme's components: its modules are each one `export * from` the other theme's. Those items
 * take the other theme's demos, with the import paths and theme name rewritten, so there is one demo per
 * implementation. A demo of the theme's own, for the same slug, wins.
 *
 * Liquid Glass's re-export modules are written by packages/kiln/scripts/glass-modules.mjs, which runs first, so a new
 * Porcelain component is picked up. With --check it only reports and changes nothing.
 *
 *   node scripts/catalog.mjs           regenerate (pnpm catalog)
 *   node scripts/catalog.mjs --check   fail if a file is stale or an example does not typecheck (part of pnpm check)
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAst } from "rolldown/parseAst";
import { catalogPage } from "../packages/kiln/bin/catalog-page.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KILN = join(ROOT, "packages/kiln");
const SRC = join(KILN, "src");
const PLAYGROUND = join(ROOT, "apps/playground");
const DEMOS = join(PLAYGROUND, "src/demos");
const CHECK = process.argv.includes("--check");
/** The public site. This theme's pages are at its root, another theme's under its id (gallery/route.ts in the playground). */
const SITE = JSON.parse(readFileSync(join(KILN, "package.json"), "utf8")).homepage;
const ROOT_THEME = "porcelain";

const read = (file) => readFileSync(file, "utf8");
const posix = (path) => path.split(sep).join("/");
const fromRoot = (file) => posix(relative(ROOT, file));
const fromPackage = (file) => posix(relative(KILN, file));
const pascal = (slug) => slug.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
const oneLine = (text) => text.replace(/\s+/g, " ").trim();
/** Theme ids and slugs. bin/kiln.mjs reads only catalog/<theme>/<slug>.md pages made of these characters. */
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fail(message) {
  console.error(`catalog: ${message}`);
  process.exit(1);
}

function parse(file) {
  const src = read(file);
  try {
    return { src, ast: parseAst(src, { lang: file.endsWith(".tsx") ? "tsx" : "ts" }, file) };
  } catch (error) {
    fail(`could not parse ${fromRoot(file)}: ${error.message}`);
  }
}

/* AST helpers ------------------------------------------------------------------------------------ */

/** Calls visit(node, parent, key) for every node under `node`, depth first. */
function walk(node, visit, parent = null, key = null) {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit, parent, key);
    return;
  }
  if (!node || typeof node !== "object" || typeof node.type !== "string") return;
  visit(node, parent, key);
  for (const [childKey, value] of Object.entries(node)) {
    if (value && typeof value === "object") walk(value, visit, node, childKey);
  }
}

/** A string, number, boolean or array of them, written as a literal in the source. */
function literal(node, src) {
  switch (node?.type) {
    case "Literal":
      return node.value;
    case "TemplateLiteral":
      if (node.expressions.length === 0) return node.quasis.map((q) => q.value.cooked).join("");
      break;
    case "ArrayExpression":
      return node.elements.map((e) => literal(e, src));
    case "BinaryExpression":
      if (node.operator === "+") return literal(node.left, src) + literal(node.right, src);
      break;
    case "TSAsExpression":
    case "TSSatisfiesExpression":
      return literal(node.expression, src);
  }
  throw new Error(`expected a literal, found \`${oneLine(src.slice(node?.start ?? 0, node?.end ?? 0)).slice(0, 60)}\``);
}

/* Comments --------------------------------------------------------------------------------------- */

/** The JSDoc block directly above a statement (only whitespace between them), or "". */
const jsdocBefore = (gap) => /\/\*\*(?:[^*]|\*(?!\/))*\*\/\s*$/.exec(gap)?.[0].trim() ?? "";

/** A JSDoc block's text without the comment markers. */
const docText = (doc) =>
  doc
    .replace(/^\/\*\*\s*/, "")
    .replace(/\s*\*\/$/, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\* ?/, ""))
    .join("\n")
    .trim();

/** The first sentence of a JSDoc block, for one-line listings. */
const firstSentence = (doc) => /^[\s\S]*?[.!?](?=\s|$)/.exec(oneLine(docText(doc)))?.[0] ?? oneLine(docText(doc));

/* Modules: what a component or block file exports ----------------------------------------------- */

/** Which names an index module re-exports from each file: "*" for all, or a Set. Keyed by path without extension. */
function reExports(indexFile) {
  const { ast } = parse(indexFile);
  const map = new Map();
  const target = (source) => join(dirname(indexFile), source.replace(/\.js$/, ""));
  for (const s of ast.body) {
    if (s.type === "ExportAllDeclaration") map.set(target(s.source.value), "*");
    else if (s.type === "ExportNamedDeclaration" && s.source) {
      const names = map.get(target(s.source.value)) instanceof Set ? map.get(target(s.source.value)) : new Set();
      for (const spec of s.specifiers) {
        const local = spec.local.name ?? spec.local.value;
        const exported = spec.exported.name ?? spec.exported.value;
        if (local !== exported) fail(`${fromRoot(indexFile)} renames ${local} to ${exported}; the catalog does not follow renames`);
        names.add(exported);
      }
      map.set(target(s.source.value), names);
    }
  }
  return map;
}

/** The module that holds a component's code: `file` itself, or what it re-exports when it is only `export * from`. */
function implementation(file) {
  const statements = parse(file).ast.body.filter((s) => !(s.type === "ExpressionStatement" && s.directive));
  const only = statements.length === 1 ? statements[0] : null;
  if (only?.type !== "ExportAllDeclaration" || only.exported) return file;
  const target = moduleFile(join(dirname(file), only.source.value.replace(/\.js$/, "")));
  if (!target) fail(`${fromRoot(file)} re-exports ${only.source.value}, which does not exist`);
  return implementation(target);
}

/** The source file for a module path without extension. */
const moduleFile = (path) => [`${path}.tsx`, `${path}.ts`].find((f) => existsSync(f)) ?? null;

const themeOf = (file) => posix(relative(join(SRC, "themes"), file)).split("/")[0];

function describeFunction(name, fn, doc, src) {
  const kind = /^use[A-Z]/.test(name) ? "hook" : /^[A-Z]/.test(name) ? "component" : "function";
  const generics = fn.typeParameters ? src.slice(fn.typeParameters.start, fn.typeParameters.end) : "";
  const param = fn.params[0];
  const target = param?.type === "AssignmentPattern" ? param.left : param;
  const annotation = target?.typeAnnotation?.typeAnnotation;
  const defaults = [];
  if (target?.type === "ObjectPattern") {
    for (const p of target.properties) {
      if (p.type === "Property" && p.value?.type === "AssignmentPattern") {
        const prop = p.key.type === "Identifier" ? p.key.name : src.slice(p.key.start, p.key.end);
        defaults.push({ prop, value: oneLine(src.slice(p.value.right.start, p.value.right.end)) });
      }
    }
  }
  const returns = fn.returnType ? `: ${src.slice(fn.returnType.typeAnnotation.start, fn.returnType.typeAnnotation.end)}` : "";
  let signature;
  if (kind === "component") signature = param ? `${name}${generics}(props: ${annotation ? src.slice(annotation.start, annotation.end) : "object"})` : `${name}()`;
  else signature = `function ${name}${generics}(${fn.params.map((p) => oneLine(src.slice(p.start, p.end))).join(", ")})${returns}`;
  const propsType = annotation?.type === "TSTypeReference" && annotation.typeName.type === "Identifier" ? annotation.typeName.name : null;
  return { name, kind, signature, doc, propsType, defaults };
}

function describeConstant(name, declarator, doc, src) {
  const full = `const ${src.slice(declarator.start, declarator.end)}`;
  const annotation = declarator.id.typeAnnotation?.typeAnnotation;
  const init = declarator.init?.type === "TSAsExpression" || declarator.init?.type === "TSSatisfiesExpression" ? declarator.init.expression : declarator.init;
  let signature = full;
  if (full.split("\n").length > 16) {
    const size = init?.type === "ArrayExpression" ? ` // ${init.elements.length} entries` : init?.type === "ObjectExpression" ? ` // ${init.properties.length} keys` : "";
    signature = `const ${name}${annotation ? `: ${src.slice(annotation.start, annotation.end)}` : ""}${size}`;
  }
  const keys = init?.type === "ObjectExpression" ? init.properties.filter((p) => p.type === "Property").map((p) => p.key.name ?? p.key.value) : null;
  return { name, kind: "constant", signature, doc, keys };
}

/** A module's public API: components with their props and defaults, other values, and types, with JSDoc. */
function moduleApi(file, publicNames) {
  const { src, ast } = parse(file);
  const isPublic = (name) => publicNames === "*" || publicNames.has(name);
  const types = new Map();
  const values = [];
  let prevEnd = 0;
  for (const statement of ast.body) {
    const gap = src.slice(prevEnd, statement.start);
    prevEnd = statement.end;
    const exported = statement.type === "ExportNamedDeclaration" && Boolean(statement.declaration);
    const node = exported ? statement.declaration : statement;
    const doc = jsdocBefore(gap);
    if (node.type === "TSInterfaceDeclaration" || node.type === "TSTypeAliasDeclaration" || node.type === "TSEnumDeclaration") {
      const name = node.id.name;
      types.set(name, { name, text: (doc ? `${doc}\n` : "") + src.slice(statement.start, statement.end), isPublic: exported && isPublic(name) });
      continue;
    }
    if (!exported) continue;
    if (node.type === "FunctionDeclaration" && isPublic(node.id.name)) values.push(describeFunction(node.id.name, node, doc, src));
    if (node.type === "VariableDeclaration") {
      for (const d of node.declarations) {
        const name = d.id.name;
        if (!name || !isPublic(name)) continue;
        const fn = d.init?.type === "ArrowFunctionExpression" || d.init?.type === "FunctionExpression";
        values.push(fn ? describeFunction(name, d.init, doc, src) : describeConstant(name, d, doc, src));
      }
    }
  }
  // Components first, then hooks, functions and constants, each in source order.
  const rank = { component: 0, hook: 1, function: 2, constant: 3 };
  values.sort((a, b) => rank[a.kind] - rank[b.kind]);
  const components = values.filter((v) => v.kind === "component");
  const propsTypes = new Set(components.map((c) => c.propsType));
  const header = /^\/\*![\s\S]*?\*\//.exec(src)?.[0] ?? "";
  // "Ported from X (" for a port; "Based on X (" for one Kiln has since rewritten.
  const source = /(Ported from|Based on) ([^(\n,]+?)\s*\(/.exec(header);
  const license = /\b(MIT|Apache-2\.0|ISC|BSD-[23]-Clause)\b/.exec(header)?.[1];
  return {
    components: components.map((c) => ({ ...c, props: c.propsType ? (types.get(c.propsType)?.text ?? null) : null })),
    others: values.filter((v) => v.kind !== "component"),
    types: [...types.values()].filter((t) => t.isPublic && !propsTypes.has(t.name)),
    exports: {
      values: values.map((v) => v.name),
      types: [...types.values()].filter((t) => t.isPublic).map((t) => t.name),
    },
    provenance: source ? `${source[1].toLowerCase()} ${source[2]}${license ? ` (${license})` : ""}` : null,
  };
}

/**
 * What an import line and a list name: what someone writes to use the component. That is its components and hooks, and
 * any function its example calls (`toast`). Its other helpers and its default words (`inputLabels`) are on its own page.
 */
const mainNames = (api, example) => {
  const values = api.exports.values;
  const components = new Set(api.components.map((c) => c.name));
  const main = values.filter((name) => components.has(name) || /^use[A-Z]/.test(name) || new RegExp(`\\b${name}\\(`).test(example));
  return main.length ? main : values;
};
/** The names in an item's import line. */
const named = (item) => /\{ (.*) \}/.exec(item.import)[1];

/* Demos: summaries, keywords and examples -------------------------------------------------------- */

/** What an example may import: anything else would not work where someone pastes it. */
const EXAMPLE_IMPORTS = /^(@kilnui\/react(\/.+)?|react|motion\/react|lucide-react)$/;

/**
 * A theme's own demos. Each category folder has an index.ts that lists its entries, in display order, and one
 * <slug>.tsx per entry: the example, which the site renders and the catalog prints as it is.
 */
function readDemos(dir) {
  return categories.flatMap(({ id: category }) => {
    const folder = join(dir, category);
    if (!existsSync(folder)) return [];
    const index = join(folder, "index.ts");
    if (!existsSync(index)) fail(`${fromRoot(folder)} has no index.ts listing its demos`);
    const { src, ast } = parse(index);
    let list = ast.body.find((s) => s.type === "ExportDefaultDeclaration")?.declaration;
    while (list?.type === "TSSatisfiesExpression" || list?.type === "TSAsExpression") list = list.expression;
    if (list?.type !== "ArrayExpression") fail(`${fromRoot(index)} should default-export a list of demos`);
    const demos = list.elements.map((entry) => {
      const value = (name) => {
        try {
          return literal(entry.properties.find((p) => p.type === "Property" && (p.key.name ?? p.key.value) === name)?.value, src);
        } catch (error) {
          fail(`${fromRoot(index)}: demo field "${name}": ${error.message}`);
        }
      };
      const slug = value("slug");
      return { slug, name: value("name"), category, origin: value("origin"), summary: value("summary"), keywords: value("keywords"), example: readExample(join(folder, `${slug}.tsx`)) };
    });
    const listed = new Set(demos.map((d) => `${d.slug}.tsx`));
    const unlisted = readdirSync(folder).filter((f) => f.endsWith(".tsx") && !listed.has(f));
    if (unlisted.length) fail(`${fromRoot(folder)}: not listed in index.ts: ${unlisted.join(", ")}`);
    return demos;
  });
}

/** An example's source, checked for what a file that people copy needs. That it typechecks is checked at the end. */
function readExample(file) {
  if (!existsSync(file)) fail(`no example at ${fromRoot(file)}`);
  const { src, ast } = parse(file);
  if (!ast.body.some((s) => s.type === "ExportDefaultDeclaration")) fail(`${fromRoot(file)} needs a default export: the example`);
  let hooks = false;
  for (const s of ast.body) {
    if (s.type !== "ImportDeclaration") continue;
    if (!EXAMPLE_IMPORTS.test(s.source.value)) fail(`${fromRoot(file)} imports "${s.source.value}": an example stands on its own, with imports only from @kilnui/react, react, motion/react and lucide-react`);
    if (s.importKind !== "type") hooks ||= s.specifiers.some((spec) => spec.importKind !== "type" && /^use[A-Z]/.test(spec.local.name));
  }
  // Next.js needs "use client" on a module that holds state or passes event handlers.
  let handlers = false;
  walk(ast, (node, parent) => {
    if (parent?.type === "JSXExpressionContainer" && (node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression")) handlers = true;
  });
  if ((hooks || handlers) && !ast.body.some((s) => s.directive === "use client")) fail(`${fromRoot(file)} uses ${hooks ? "a hook" : "an event handler"}: start it with "use client";`);
  return src;
}

/* Categories and tokens --------------------------------------------------------------------------- */

function readCategories() {
  const file = join(DEMOS, "types.ts");
  const { src, ast } = parse(file);
  let list = null;
  walk(ast, (n) => {
    if (n.type === "VariableDeclarator" && n.id.name === "CATEGORIES") list = n.init.type === "TSAsExpression" ? n.init.expression : n.init;
  });
  if (!list) fail(`${fromRoot(file)} has no CATEGORIES list`);
  return list.elements.map((el) => {
    const get = (key) => literal(el.properties.find((p) => (p.key.name ?? p.key.value) === key)?.value, src);
    return { id: get("id"), label: get("label"), about: get("about") };
  });
}

/** The shared token vocabulary (src/core/theme.css), with each utility's role and, per theme, the radius sizes. */
function readTokens(themeTokensCss) {
  const css = read(join(SRC, "core/theme.css"));
  const groups = { color: [], radius: [], shadow: [], text: [], ease: [] };
  for (const m of css.matchAll(/--(color|radius|shadow|text|ease)-([\w-]+):\s*([^;]+);[ \t]*(?:\/\*\s*(.+?)\s*\*\/)?/g)) {
    const [, namespace, name, value, comment] = m;
    const entry = { name, role: comment ?? "" };
    if (namespace === "radius") {
      const token = /var\((--kiln-[\w-]+)\)/.exec(value)?.[1];
      const px = token && new RegExp(`${token}:\\s*calc\\((\\d+(?:\\.\\d+)?)px`).exec(themeTokensCss)?.[1];
      if (px) entry.px = Number(px);
    }
    if (namespace === "text") {
      entry.px = Number(comment);
      entry.role = "";
      entry.rem = value.trim();
    }
    groups[namespace].push(entry);
  }
  const missing = [...groups.color, ...groups.radius, ...groups.shadow, ...groups.ease].filter((t) => !t.role).map((t) => t.name);
  if (missing.length) fail(`src/core/theme.css: give these tokens a role comment: ${missing.join(", ")}`);
  return groups;
}

/* Markdown ---------------------------------------------------------------------------------------- */

function fence(lang, code) {
  const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  const ticks = "`".repeat(Math.max(3, longest + 1));
  return `${ticks}${lang}\n${code.trimEnd()}\n${ticks}`;
}

const inline = (code) => (code.includes("`") ? `\`\` ${code} \`\`` : `\`${code}\``);

function itemMarkdown(item, theme, category, api, example) {
  const out = [`# ${item.name}`, ""];
  out.push(`${theme.name} theme · ${category.label} · ${item.layer} · ${item.origin}`, "");
  out.push(item.summary, "");
  out.push(fence("tsx", item.import), "");
  out.push(`Search words: ${item.keywords.join(", ")}.`, "");
  out.push("## Example", "", fence("tsx", example), "");
  out.push("## API", "");
  for (const c of api.components) {
    out.push(`### ${c.name}`, "");
    if (c.doc) out.push(docText(c.doc), "");
    const defaults = c.defaults.length ? ` Defaults: ${c.defaults.map((d) => inline(`${d.prop} = ${d.value}`)).join(", ")}.` : "";
    out.push(`${inline(c.signature)}.${defaults}`, "");
    if (c.props) out.push(fence("ts", c.props), "");
  }
  if (api.others.length) {
    out.push("### Also exported", "");
    out.push(fence("ts", api.others.map((o) => (o.doc ? `${o.doc}\n` : "") + o.signature).join("\n\n")), "");
  }
  if (api.types.length) out.push("### Types", "", fence("ts", api.types.map((t) => t.text).join("\n\n")), "");
  out.push(
    `Live demo: ${SITE}${theme.id === ROOT_THEME ? "" : `/${theme.id}`}/${item.category}/${item.slug}. Source in the Kiln repo: \`packages/kiln/${item.source}\`.`,
  );
  return `${out.join("\n")}\n`;
}

function tokensMarkdown(tokens) {
  const out = [];
  out.push("### Colours", "", "Use with any colour utility: `bg-*`, `text-*`, `border-*`, `divide-*`, `ring-*`, `outline-*`, `fill-*`, `stroke-*`.", "");
  out.push("| Name | Role |", "| --- | --- |", ...tokens.color.map((t) => `| \`${t.name}\` | ${t.role} |`), "");
  out.push("### Radius", "", "`rounded-*`; every radius scales with `--kiln-roundness`.", "");
  out.push("| Name | px | Use |", "| --- | --- | --- |", ...tokens.radius.map((t) => `| \`${t.name}\` | ${t.px ?? ""} | ${t.role} |`), "");
  out.push("### Shadows", "", "`shadow-*`.", "");
  out.push("| Name | Use |", "| --- | --- |", ...tokens.shadow.map((t) => `| \`${t.name}\` | ${t.role} |`), "");
  out.push("### Type sizes", "", "`text-*`, in rem; set line height with `leading-*`.", "");
  out.push(tokens.text.map((t) => `\`${t.name}\` ${t.px}`).join(" · "), "");
  out.push("### Easing", "", "`ease-*`.", "");
  out.push(...tokens.ease.map((t) => `- \`${t.name}\`: ${t.role}`), "");
  return out;
}

/** How a theme that wears another theme's components says so. */
const sharedNote = (theme) =>
  `${theme.base.count} of its items are ${theme.base.name}'s implementations, re-exported, with the same slugs, names, exports, props and examples. Switching a project between the two means changing the import path and the stylesheet${theme.wrapper ? `, and adding or removing \`<${theme.wrapper}>\`` : ""}.`;

/** The import of a theme's root wrapper (theme.json "wrapper"). */
const wrapperImport = (theme) => `import { ${theme.wrapper} } from "${theme.imports.components}";`;

/** The first line of an example whose theme needs a root wrapper, so copied code does not lose the theme's look. */
const wrapperComment = (theme) => (theme.wrapper ? `// ${theme.name}: render <${theme.wrapper}> once, around your whole app. ${wrapperImport(theme)}\n` : "");

function themeMarkdown(theme, categories, items, tokens) {
  const out = [`# ${theme.name}`, "", theme.summary, "", `Best for: ${theme.bestFor.join("; ")}.`, ""];
  if (theme.base) out.push(sharedNote(theme), "");
  out.push("## Look", "", ...Object.entries(theme.look).map(([k, v]) => `- **${k[0].toUpperCase()}${k.slice(1)}**: ${v}`), "");
  out.push("## Setup", "", "In the root stylesheet, right after Tailwind:", "", fence("css", `@import "tailwindcss";\n@import "${theme.imports.styles}";`), "");
  if (theme.wrapper) {
    out.push(`Wrap the app once, at its root, or the components keep their CSS look without ${theme.name}'s WebGL glass. Put \`bg-page text-ink min-h-dvh\` on \`<body>\`, so the glass has light to bend.`, "");
    out.push(fence("tsx", `${wrapperImport(theme)}\n\n<${theme.wrapper}>\n  <App />\n</${theme.wrapper}>`), "");
  }
  out.push(
    fence("tsx", `import { Button } from "${theme.imports.components}";\nimport { AppShell } from "${theme.imports.blocks}";\nimport { springs, useReduceMotion } from "@kilnui/react";`),
    "",
  );
  out.push(`Modes: ${theme.modes.join(", ")}. Dark mode: put the \`dark\` class on \`<html>\` (or any ancestor).`, "");
  out.push("## Dials", "", "Set on `:root` (or any element, to change only its subtree):", "");
  out.push(...theme.dials.map((d) => `- \`${d.token}\` (default ${d.default}): ${d.about}`), "");
  out.push("## Styling your own markup", "", ...theme.guidance.map((g) => `- ${g}`), "");
  out.push("## Tokens", "", ...tokensMarkdown(tokens));
  out.push("## Contents", "");
  if (theme.extends) out.push(`The links below open the shared API reference. Run \`kiln show <slug> --theme ${theme.id}\` for the example with ${theme.name} imports.`, "");
  for (const category of categories) {
    const inCategory = items.filter((i) => i.category === category.id);
    if (!inCategory.length) continue;
    out.push(`### ${category.label}`, "", category.about, "");
    out.push(...inCategory.map((i) => `- [${i.name}](${relative(`catalog/${theme.id}`, i.doc).split(sep).join("/")}) (${named(i)}) · ${i.layer} · ${i.summary}`), "");
  }
  out.push("## Sources", "");
  out.push(...theme.sources.map((s) => `- ${s.name} (${s.url}), ${s.license}, ${s.copyright}${s.commit ? `, commit ${s.commit}` : ""}: ${s.usedFor}.`));
  if (theme.originals) out.push(`- ${theme.originals}`);
  return `${out.join("\n")}\n`;
}

function llmsTxt(pkg, themes, categories, items, core, tokens) {
  const out = ["# Kiln", ""];
  out.push(
    "> Kiln (`@kilnui/react`) is an open source (MIT) React component kit: ready-made components and page blocks, grouped in themes, built on React 19, Tailwind CSS v4 and Motion. A project uses one theme. Every theme files its components under the same categories and styles them with the same token vocabulary.",
    "",
  );
  out.push(`Version ${pkg.version}. Generated from the source by scripts/catalog.mjs; do not edit by hand.`, "");
  out.push("## Using it in a project", "");
  out.push(
    "- Add it: run `npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install <theme>` in the project's root. It installs Kiln with the project's package manager, pinned to that release, sets up Tailwind CSS 4 in a Vite or Next.js app without it, records the theme in package.json and wires the stylesheet. Run it again to update. Kiln needs React 19, Tailwind CSS 4 and `motion`.",
    "- Styles, once, in the root stylesheet right after Tailwind: `@import \"tailwindcss\";` then `@import \"@kilnui/react/<theme>/styles.css\";`.",
    "- Components: `import { Button } from \"@kilnui/react/<theme>\";`. Blocks: `@kilnui/react/<theme>/blocks`. Motion springs and `useReduceMotion`: `@kilnui/react`.",
    "- Dark mode: the `dark` class on `<html>`.",
    ...themes.filter((t) => t.wrapper).map((t) => `- ${t.name} only: render \`<${t.wrapper}>\` (\`${wrapperImport(t)}\`) once at the app root, around everything, and put \`bg-page text-ink min-h-dvh\` on \`<body>\`. Without it there is no WebGL glass, only the CSS look.`),
    "- Search with `kiln search \"<what you need>\"`. Run `kiln show <name>` for props, defaults and an example with your theme's imports. `kiln tokens` lists the utilities for your own markup.",
    "- Start with `kiln list --layer primitive` for reusable controls. Use `--layer recipe` for specialized interactions and `--layer block` for page sections. The same filters work with `kiln search`.",
    "- Style your own markup only with token utilities (`bg-panel`, `text-ink-muted`, `border-line`, `rounded-panel`, `shadow-resting`, `text-body`...), never raw colours, and follow the theme's rules in `catalog/<theme>/README.md`.",
    "",
  );
  out.push("## Themes", "");
  for (const theme of themes) {
    const count = items.filter((i) => i.theme === theme.id);
    const blocks = count.filter((i) => i.kind === "block").length;
    out.push(
      `- \`${theme.id}\` ${theme.name}: ${theme.summary} Best for: ${theme.bestFor.join("; ")}. ${count.length - blocks} components and ${blocks} blocks. Rules and tokens: catalog/${theme.id}/README.md.`,
    );
  }
  out.push("");
  for (const theme of themes) {
    out.push(`## ${theme.name}: \`${theme.imports.components}\``, "");
    // Shared items are listed once, under the theme that holds their code, so the index stays one read.
    if (theme.base) {
      out.push(`${sharedNote(theme)} Find them in ${theme.base.name}'s list, and import from \`${theme.imports.components}\` or \`${theme.imports.blocks}\`. \`kiln show <slug> --theme ${theme.id}\` prints the example with those imports.`, "");
    }
    const listed = items.filter((i) => i.theme === theme.id && !i.shares);
    if (listed.length) out.push("Each line: slug (exports): what it is for. `kiln show <slug>` for the rest.", "");
    for (const category of categories) {
      const inCategory = listed.filter((i) => i.category === category.id);
      if (!inCategory.length) continue;
      const where = category.id === "blocks" ? ` (\`${theme.imports.blocks}\`)` : "";
      out.push(`### ${category.label}${where}`, "");
      out.push(...inCategory.map((i) => `- ${i.slug} (${named(i)}) · ${i.layer} · ${i.summary}`), "");
    }
  }
  out.push("## Core: `@kilnui/react`", "", "Shared by every theme.", "");
  out.push(...core.map((v) => `- \`${v.name}\`${v.keys ? ` (${v.keys.join(", ")})` : ""}: ${v.doc ? firstSentence(v.doc) : v.signature}`), "");
  out.push("## Token utilities", "", "The same names in every theme; `kiln tokens` gives each one's role.", "");
  out.push(`- Colours (bg-, text-, border-, ring-...): ${tokens.color.map((t) => t.name).join(", ")}`);
  out.push(`- Radius (rounded-): ${tokens.radius.map((t) => t.name).join(", ")}`);
  out.push(`- Shadows (shadow-): ${tokens.shadow.map((t) => t.name).join(", ")}`);
  out.push(`- Type sizes (text-): ${tokens.text.map((t) => `${t.name} ${t.px}px`).join(", ")}`);
  out.push(`- Easing (ease-): ${tokens.ease.map((t) => t.name).join(", ")}`);
  return `${out.join("\n")}\n`;
}

/* Examples must compile ----------------------------------------------------------------------------- */

function typecheck(examples) {
  const dir = join(PLAYGROUND, ".cache/catalog-examples");
  rmSync(dir, { recursive: true, force: true });
  for (const [path, code] of examples) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), code);
  }
  // Typecheck the public paths even on a clean checkout, before building dist/. A token theme
  // exports the base theme's modules directly, so there are no local proxy files to resolve.
  const source = posix(relative(dir, SRC));
  const paths = { "@kilnui/react": [`${source}/index.ts`], "@kilnui/react/*": [`${source}/themes/*`] };
  for (const theme of themes.filter((t) => t.extends)) {
    paths[theme.imports.components] = [`${source}/themes/${theme.extends}/index.ts`];
    paths[theme.imports.blocks] = [`${source}/themes/${theme.extends}/blocks/index.ts`];
  }
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({ extends: "../../tsconfig.json", compilerOptions: { noEmit: true, types: ["node", "vite/client"], paths }, include: ["**/*.tsx"] }, null, 2),
  );
  const tsc = join(PLAYGROUND, "node_modules/.bin/tsc");
  try {
    execFileSync(tsc, ["-p", join(dir, "tsconfig.json"), "--pretty", "false"], { cwd: PLAYGROUND, encoding: "utf8", stdio: "pipe" });
    rmSync(dir, { recursive: true, force: true });
    return [];
  } catch (error) {
    const output = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim();
    return output ? output.split("\n").map((line) => line.replace(/^.*?\.cache\/catalog-examples\//, "")) : [error.message];
  }
}

/* Build ------------------------------------------------------------------------------------------- */

function sourceHash() {
  const files = [];
  const collect = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) collect(path);
      else files.push(path);
    }
  };
  collect(SRC);
  collect(DEMOS);
  const hash = createHash("sha256");
  for (const file of files) hash.update(`${fromRoot(file)}\0${read(file)}\0`);
  return hash.digest("hex").slice(0, 16);
}

const pkg = JSON.parse(read(join(KILN, "package.json")));
const categories = readCategories();
const categoryById = new Map(categories.map((c) => [c.id, c]));
const layers = JSON.parse(read(join(DEMOS, "layers.json")));
const unusedLayers = new Set(Object.keys(layers));

function layerOf(category, slug) {
  const key = `${category}/${slug}`;
  const layer = layers[key];
  const allowed = category === "blocks" ? ["block"] : ["primitive", "recipe"];
  if (!allowed.includes(layer)) fail(`demos/layers.json: assign "${key}" to ${allowed.join(" or ")}`);
  unusedLayers.delete(key);
  return layer;
}
// Before anything reads the themes' modules.
try {
  execFileSync(process.execPath, [join(KILN, "scripts/glass-modules.mjs"), ...(CHECK ? ["--check"] : [])], { stdio: "inherit" });
} catch {
  process.exit(1); // it has said what is wrong
}
const themeIds = readdirSync(join(SRC, "themes"))
  .filter((id) => existsSync(join(SRC, "themes", id, "theme.json")))
  .sort();
if (!themeIds.length) fail("no themes in packages/kiln/src/themes");
const descriptors = new Map(themeIds.map((id) => [id, JSON.parse(read(join(SRC, "themes", id, "theme.json")))]));

/** Each theme's public modules, and the themes whose code it re-exports. */
const modules = new Map(
  themeIds.map((id) => {
    const dir = join(SRC, "themes", id);
    const base = descriptors.get(id).extends;
    if (base !== undefined) {
      if (base !== ROOT_THEME || id === ROOT_THEME) fail(`theme "${id}" can only inherit from ${ROOT_THEME}`);
      return [id, { bases: [base] }];
    }
    const index = (folder) => (existsSync(join(dir, folder, "index.ts")) ? reExports(join(dir, folder, "index.ts")) : new Map());
    const publicNames = new Map([...index("components"), ...index("blocks")]);
    const bases = new Set();
    for (const path of publicNames.keys()) {
      const file = moduleFile(path);
      if (file) bases.add(themeOf(implementation(file)));
    }
    bases.delete(id);
    return [id, { publicNames, bases: [...bases].sort() }];
  }),
);
// Themes with their own code come first: they are the default the CLI shows, and their demos are inherited.
const exportOrder = Object.keys(pkg.exports);
themeIds.sort((a, b) => modules.get(a).bases.length - modules.get(b).bases.length || exportOrder.indexOf(`./${a}`) - exportOrder.indexOf(`./${b}`));

const files = new Map(); // package-relative path → content
const examples = new Map(); // <theme>/<slug>.tsx → code
const themes = [];
const items = [];
const demosByTheme = new Map();
let tokens = null;

for (const id of themeIds) {
  const dir = join(SRC, "themes", id);
  const meta = descriptors.get(id);
  if (!KEBAB.test(id)) fail(`theme folder "${id}": use lowercase letters, digits and hyphens`);
  if (meta.id !== id) fail(`${fromRoot(join(dir, "theme.json"))}: id "${meta.id}" should be "${id}"`);
  const theme = {
    ...meta,
    imports: { components: `@kilnui/react/${id}`, blocks: `@kilnui/react/${id}/blocks`, styles: `@kilnui/react/${id}/styles.css` },
  };
  const { bases } = modules.get(id);
  const { publicNames } = modules.get(meta.extends ?? id);
  const moduleDir = join(SRC, "themes", meta.extends ?? id);
  // The theme's own values come first, so they win over the ones it takes from the theme it builds on.
  const themeTokens = readTokens([id, ...bases].map((t) => read(join(SRC, "themes", t, "tokens.css"))).join("\n"));
  tokens ??= themeTokens;

  const demoDir = join(DEMOS, id);
  if (!meta.extends && !existsSync(demoDir)) fail(`no demos for theme "${id}": add apps/playground/src/demos/${id}/`);
  const own = readDemos(demoDir);
  const ownSlugs = new Set(own.map((d) => d.slug));
  const inherited = bases.flatMap((base) =>
    (demosByTheme.get(base) ?? fail(`theme "${id}" re-exports "${base}", which re-exports another theme itself`))
      .filter((d) => !ownSlugs.has(d.slug))
      .map((d) => ({ ...d, from: base })),
  );
  demosByTheme.set(id, own);
  const demos = [...own, ...inherited];
  const order = (d) => categories.findIndex((c) => c.id === d.category);
  demos.sort((a, b) => order(a) - order(b));

  const themeItems = [];
  for (const demo of demos) {
    if (!KEBAB.test(demo.slug ?? "")) fail(`demo slug "${demo.slug}" in theme "${id}": use lowercase letters, digits and hyphens`);
    const category = categoryById.get(demo.category);
    if (!category) fail(`demo "${demo.slug}" has unknown category "${demo.category}"`);
    const kind = demo.category === "blocks" ? "block" : "component";
    const path = kind === "block" ? join(moduleDir, "blocks", demo.slug) : join(moduleDir, "components", demo.category, demo.slug);
    const file = moduleFile(path);
    if (!file) fail(`demo "${id}/${demo.slug}" has no module at ${fromRoot(path)}.tsx or .ts`);
    const names = publicNames.get(path);
    if (!names) fail(`${fromRoot(file)} is not exported from its theme's index.ts`);
    const code = implementation(file);
    const shares = themeOf(code) === id ? null : `${themeOf(code)}/${demo.slug}`;
    // The other theme's words, said about this one: its import paths and its name.
    const reword = demo.from
      ? (text) =>
          text
            .replaceAll(new RegExp(`@kilnui/react/${demo.from}(?![\\w-])`, "g"), `@kilnui/react/${id}`)
            .replaceAll(new RegExp(`\\b${themes.find((t) => t.id === demo.from).name}\\b`, "g"), theme.name)
      : (text) => text;
    const example = `${wrapperComment(theme)}${reword(demo.example)}`;
    const api = moduleApi(code, names);
    if (!api.exports.values.length) fail(`${fromRoot(code)} exports no components or values`);
    const origin = demo.origin === "ported" ? (api.provenance ?? "ported (see the theme's sources)") : "original Kiln work";
    const entry = kind === "block" ? theme.imports.blocks : theme.imports.components;
    const item = {
      id: `${id}/${demo.slug}`,
      theme: id,
      slug: demo.slug,
      name: demo.name,
      kind,
      layer: layerOf(demo.category, demo.slug),
      ...(shares ? { shares } : {}),
      category: demo.category,
      origin,
      summary: demo.summary,
      keywords: demo.keywords,
      import: `import { ${mainNames(api, example).join(", ")} } from "${entry}";`,
      exports: api.exports,
      props: api.components.map((c) => ({ component: c.name, type: c.propsType })),
      doc: `catalog/${id}/${demo.slug}.md`,
      source: fromPackage(code),
    };
    themeItems.push(item);
    examples.set(`${id}/${demo.slug}.tsx`, example);
    const page = reword(itemMarkdown(item, theme, category, api, example));
    if (meta.extends && demo.from) {
      // Verify the shared page yields the complete, theme-specific text, not just a compiling example.
      item.doc = `catalog/${meta.extends}/${demo.slug}.md`;
      if (catalogPage(files.get(item.doc), theme, item) !== page) fail(`shared example for ${item.id} differs from its source`);
    } else files.set(item.doc, page);
  }
  const duplicates = themeItems.map((i) => i.slug).filter((s, i, all) => all.indexOf(s) !== i);
  if (duplicates.length) fail(`theme "${id}" has two demos for: ${duplicates.join(", ")}`);
  const [base] = bases;
  if (base) theme.base = { id: base, name: themes.find((t) => t.id === base).name, count: themeItems.filter((i) => i.shares?.startsWith(`${base}/`)).length };
  files.set(`catalog/${id}/README.md`, themeMarkdown(theme, categories, themeItems, themeTokens));
  const blocks = themeItems.filter((i) => i.kind === "block").length;
  const primitives = themeItems.filter((i) => i.layer === "primitive").length;
  const counts = { components: themeItems.length - blocks, primitives, recipes: themeItems.length - blocks - primitives, blocks };
  themes.push({ ...theme, counts, readme: `catalog/${id}/README.md`, tokens: themeTokens });
  items.push(...themeItems);
}

if (unusedLayers.size) fail(`demos/layers.json has no matching demos for ${[...unusedLayers].join(", ")}`);

const coreApi = [
  ...moduleApi(join(SRC, "core/motion.ts"), reExports(join(SRC, "index.ts")).get(join(SRC, "core/motion")) ?? new Set()).others,
  ...moduleApi(join(SRC, "core/use-reduce-motion.ts"), reExports(join(SRC, "index.ts")).get(join(SRC, "core/use-reduce-motion")) ?? new Set()).others,
];

const catalog = {
  $comment: "Generated by scripts/catalog.mjs from the Kiln source. Do not edit. Read it with the kiln CLI (bin/kiln.mjs).",
  name: pkg.name,
  version: pkg.version,
  sourceHash: sourceHash(),
  categories,
  core: {
    import: "@kilnui/react",
    exports: coreApi.map((v) => ({ name: v.name, kind: v.kind, ...(v.keys ? { keys: v.keys } : {}), about: v.doc ? firstSentence(v.doc) : "" })),
  },
  themes,
  items,
};
files.set("catalog/catalog.json", `${JSON.stringify(catalog, null, 2)}\n`);
files.set("llms.txt", llmsTxt(pkg, themes, categories, items, coreApi, tokens));

/* Write or check ------------------------------------------------------------------------------------ */

const stale = [];
for (const [path, content] of files) {
  const target = join(KILN, path);
  const current = existsSync(target) ? read(target) : null;
  if (current === content) continue;
  stale.push(`${current === null ? "missing" : "changed"}: packages/kiln/${path}`);
  if (!CHECK) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}
const catalogDir = join(KILN, "catalog");
if (existsSync(catalogDir)) {
  for (const name of readdirSync(catalogDir)) {
    const path = join(catalogDir, name);
    if (!statSync(path).isDirectory()) {
      if (!files.has(`catalog/${name}`)) stale.push(`extra: packages/kiln/catalog/${name}`), CHECK || rmSync(path);
      continue;
    }
    for (const file of readdirSync(path)) {
      if (!files.has(`catalog/${name}/${file}`)) stale.push(`extra: packages/kiln/catalog/${name}/${file}`), CHECK || rmSync(join(path, file));
    }
    if (!CHECK && readdirSync(path).length === 0) rmSync(path, { recursive: true });
  }
}

const errors = typecheck(examples);
if (errors.length) {
  console.error("catalog: these examples do not typecheck (paths are <theme>/<slug>.tsx, from the demos):");
  console.error(errors.map((line) => `  ${line}`).join("\n"));
}
if (CHECK && stale.length) {
  console.error(`catalog: out of date. Run \`pnpm catalog\`.\n${stale.map((s) => `  ${s}`).join("\n")}`);
}
if (errors.length || (CHECK && stale.length)) process.exit(1);

const summary = `${items.length} items in ${themes.length} theme${themes.length === 1 ? "" : "s"} (${themes.map((t) => `${t.id}: ${t.counts.components} components, ${t.counts.blocks} blocks`).join("; ")}), ${examples.size} examples typechecked`;
console.log(CHECK ? `catalog: up to date. ${summary}.` : `catalog: ${stale.length ? `wrote ${stale.length} file${stale.length === 1 ? "" : "s"}` : "no changes"}. ${summary}.`);
