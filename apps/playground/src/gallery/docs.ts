import { use } from "react";

/*
 * A component's catalog page, packages/kiln/catalog/<theme>/<slug>.md, read for the component pages. scripts/catalog.mjs
 * writes every one to the same outline (title, facts, summary, import, search words, Example, API with a section per
 * export, Types), so a small reader is enough. Each page loads only when someone opens its component.
 */

// Each theme's README.md is the catalog's index, not a component's page.
const PAGES = import.meta.glob<string>(["../../../../packages/kiln/catalog/*/*.md", "!**/README.md"], { query: "?raw", import: "default" });

/** One prop of a component, from its props interface. */
export interface PropDoc {
  name: string;
  type: string;
  required: boolean;
  /** Its JSDoc line(s). */
  doc: string;
  /** From the "Defaults:" line, e.g. `"primary"`. */
  defaultValue?: string;
}

/** One exported component (or hook) in the API section. */
export interface ApiEntry {
  name: string;
  /** The paragraph above its signature, if any. */
  about: string;
  /** e.g. `Button(props: ButtonProps)`. */
  signature?: string;
  /** The type its props extend, e.g. `Omit<ComponentProps<"section">, "children">`: those props are accepted too. */
  extends?: string;
  props: PropDoc[];
  /** The interface as written, shown when it has no props the table can list. */
  code?: string;
}

export interface ComponentDoc {
  /** e.g. `import { Button } from "@kilnui/react/porcelain";` */
  importLine: string;
  /** "ported from UI Stacks (MIT)", "original" and so on. */
  origin: string;
  /** The usage example: the demo as a self-contained file. */
  example: string;
  api: ApiEntry[];
  /** Other exports, such as hooks and helpers, as TypeScript. */
  alsoExported?: string;
  /** The exported types, as TypeScript. */
  types?: string;
  /** The source file, from the repository root. */
  source?: string;
}

type Block = { kind: "heading"; level: number; text: string } | { kind: "code"; lang: string; text: string } | { kind: "para"; text: string };

function blocksOf(markdown: string): Block[] {
  const lines = markdown.split("\n");
  const blocks: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      const body: string[] = [];
      for (i++; i < lines.length && !/^```\s*$/.test(lines[i]!); i++) body.push(lines[i]!);
      blocks.push({ kind: "code", lang: fence[1]!, text: body.join("\n") });
      continue;
    }
    const heading = /^(#{1,3}) (.*)$/.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1]!.length, text: heading[2]!.trim() });
      continue;
    }
    if (!line.trim()) continue;
    const last = blocks[blocks.length - 1];
    if (last?.kind === "para" && lines[i - 1]?.trim()) last.text += ` ${line.trim()}`;
    else blocks.push({ kind: "para", text: line.trim() });
  }
  return blocks;
}

/** True once every bracket in a type has closed. An arrow's ">" is not a bracket. */
function balanced(type: string) {
  let depth = 0;
  for (const char of type.replace(/=>/g, "")) {
    if ("([{<".includes(char)) depth++;
    else if (")]}>".includes(char)) depth--;
  }
  return depth <= 0;
}

/** The text of a JSDoc comment, on one line. */
const docText = (comment: string) =>
  comment
    .replace(/^\/\*\*/, "")
    .replace(/\*\/$/, "")
    .split("\n")
    .map((line) => line.trim().replace(/^\* ?/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

/** The props of the first `export interface` in a code block, and what it extends. Null when there is none. */
export function readInterface(code: string): { props: Omit<PropDoc, "defaultValue">[]; extends?: string } | null {
  const lines = code.split("\n");
  const head = lines.findIndex((line) => line.startsWith("export interface "));
  if (head < 0) return null;
  // "export interface Name<T extends X> extends Base<Y> {": skip the generics, keep what follows "extends".
  let rest = lines[head]!.slice("export interface ".length).replace(/\s*\{\s*$/, "");
  rest = rest.replace(/^[\w$]+/, "");
  if (rest.startsWith("<")) {
    let depth = 0;
    let end = 0;
    for (; end < rest.length; end++) {
      if (rest[end] === "<") depth++;
      else if (rest[end] === ">" && rest[end - 1] !== "=" && --depth === 0) break;
    }
    rest = rest.slice(end + 1);
  }
  const base = /^\s*extends\s+(.+)$/.exec(rest)?.[1]?.trim();

  const props: Omit<PropDoc, "defaultValue">[] = [];
  let doc = "";
  for (let i = head + 1; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (line === "}" && /^\}/.test(lines[i]!)) break;
    if (line.startsWith("/**")) {
      let comment = line;
      while (!comment.includes("*/") && i + 1 < lines.length) comment += `\n${lines[++i]!.trim()}`;
      doc = docText(comment);
      continue;
    }
    const prop = /^(?:readonly\s+)?("[^"]+"|[\w$]+)(\?)?:\s*(.*)$/.exec(line);
    if (prop) {
      let type = prop[3]!;
      // A type that runs over several lines ends where its brackets close and a semicolon follows.
      while ((!balanced(type) || !type.endsWith(";")) && i + 1 < lines.length) type += ` ${lines[++i]!.trim()}`;
      props.push({ name: prop[1]!.replace(/"/g, ""), required: !prop[2], type: type.replace(/;$/, "").trim(), doc });
    }
    doc = "";
  }
  return { props, ...(base ? { extends: base } : {}) };
}

/** `name = value` pairs from a signature line's "Defaults:" list. */
function defaultsOf(line: string): Record<string, string> {
  const at = line.indexOf("Defaults:");
  if (at < 0) return {};
  const found: Record<string, string> = {};
  for (const match of line.slice(at).matchAll(/`("?[\w$-]+"?) = ([^`]+)`/g)) found[match[1]!.replace(/"/g, "")] = match[2]!.trim();
  return found;
}

/** The exported types that are a plain list of choices, by name: ButtonSize is `"xs" | "sm" | "md"`. */
function choicesOf(types: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [, name, list] of types.matchAll(/^export type (\w+) =((?:\s*\|?\s*(?:"[^"]*"|-?[\d.]+|true|false|null))+);/gm))
    found.set(name!, list!.trim().replace(/^\|\s*/, "").replace(/\s*\|\s*/g, " | "));
  return found;
}

/** A prop's type with such names replaced by their choices, alone or beside others (`ButtonSize | null`). */
function spellOut(type: string, choices: Map<string, string>): string {
  const parts = type.split(" | ");
  return parts.some((part) => choices.has(part)) ? parts.map((part) => choices.get(part) ?? part).join(" | ") : type;
}

export function readDoc(markdown: string): ComponentDoc {
  const doc: ComponentDoc = { importLine: "", origin: "", example: "", api: [] };
  let section = "";
  let entry: ApiEntry | null = null;
  // The signature line comes before the props interface, so its defaults are known when the props are read.
  let defaults: Record<string, string> = {};
  for (const block of blocksOf(markdown)) {
    if (block.kind === "heading") {
      if (block.level === 2) section = block.text;
      if (block.level === 3 && section === "API") {
        entry = { name: block.text, about: "", props: [] };
        defaults = {};
        if (block.text !== "Types" && block.text !== "Also exported") doc.api.push(entry);
      }
      continue;
    }
    if (block.kind === "para") {
      const source = /^Source in the Kiln repo: `([^`]+)`/.exec(block.text);
      if (source) doc.source = source[1];
      else if (!section) {
        // The facts line: "Porcelain theme · Actions · component · ported from UI Stacks (MIT)".
        const facts = block.text.split(" · ");
        if (facts.length >= 4 && !doc.origin) doc.origin = facts.slice(3).join(" · ");
      } else if (section === "API" && entry) {
        const signature = /^`([^`]+\([^`]*\)[^`]*)`/.exec(block.text);
        if (signature && !entry.signature) {
          entry.signature = signature[1];
          defaults = defaultsOf(block.text);
        } else entry.about = entry.about ? `${entry.about} ${block.text}` : block.text;
      }
      continue;
    }
    if (!section && !doc.importLine) doc.importLine = block.text.trim();
    else if (section === "Example" && !doc.example) doc.example = block.text;
    else if (section === "API" && entry?.name === "Types") doc.types = block.text;
    else if (section === "API" && entry?.name === "Also exported") doc.alsoExported = block.text;
    else if (section === "API" && entry) {
      const read = readInterface(block.text);
      if (read?.props.length) {
        entry.props = read.props.map((prop) => (defaults[prop.name] === undefined ? prop : { ...prop, defaultValue: defaults[prop.name] }));
        if (read.extends) entry.extends = read.extends;
      } else entry.code = block.text;
    }
  }
  // A type that is only a list of choices says more as the list: `"sm" | "md"` rather than ButtonSize.
  const choices = choicesOf(doc.types ?? "");
  for (const { props } of doc.api) for (const prop of props) prop.type = spellOut(prop.type, choices);
  return doc;
}

const cache = new Map<string, Promise<ComponentDoc | null>>();

/** Loads and reads one catalog page once; null when the catalog has none. */
function loadPage(key: string): Promise<ComponentDoc | null> {
  let pending = cache.get(key);
  if (!pending) {
    const load = PAGES[`../../../../packages/kiln/catalog/${key}.md`];
    pending = load ? load().then(readDoc) : Promise.resolve(null);
    cache.set(key, pending);
  }
  return pending;
}

const themed = new Map<string, Promise<ComponentDoc | null>>();

/**
 * A component's catalog page for a theme. A theme that wears Porcelain's components may not have a page of its own
 * for one yet: then it reads Porcelain's, with the imports rewritten to the theme, as the catalog itself does. The same
 * promise comes back each time, so a component can read it with `use`.
 */
export function loadDoc(theme: string, slug: string): Promise<ComponentDoc | null> {
  const key = `${theme}/${slug}`;
  let pending = themed.get(key);
  if (!pending) {
    pending = loadPage(key).then(async (doc) => {
      if (doc || theme === "porcelain") return doc;
      const base = await loadPage(`porcelain/${slug}`);
      if (!base) return null;
      const to = (text: string) => text.replaceAll("@kilnui/react/porcelain", `@kilnui/react/${theme}`);
      return { ...base, importLine: to(base.importLine), example: to(base.example) };
    });
    // Marked as React marks a promise it has read, so `use` returns a page that has arrived at once, without suspending.
    const marked = pending as Promise<ComponentDoc | null> & { status?: string; value?: ComponentDoc | null };
    marked.status = "pending";
    void pending.then((doc) => {
      marked.status = "fulfilled";
      marked.value = doc;
    });
    themed.set(key, pending);
  }
  return pending;
}

/**
 * The catalog page of a component, null when there is none. It suspends while the page loads, so render it inside a
 * <Suspense>: on a page built ahead of time, the props and the import line are then in the HTML.
 */
export function useDoc(theme: string, slug: string): ComponentDoc | null {
  return use(loadDoc(theme, slug));
}
