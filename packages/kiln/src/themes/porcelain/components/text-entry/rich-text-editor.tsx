/*!
 * Kiln · Porcelain · Rich text editor
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/rich-text-editor/rich-text-editor.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module, Kiln's Tooltip, Kiln's motion tokens and reduced-motion
 * hook, a fixed APG toolbar (roving focus, aria-pressed, Alt+F10) with lists and headings in place of the floating
 * selection toolbar, a value / defaultValue / onValueChange pair carrying HTML, shortcuts for headings, lists and quotes,
 * a fallback for bold, italic and strikethrough where execCommand is missing, and the converters renamed after the
 * component. The slash menu is not ported.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent as ReactClipboardEvent,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Bold, Check, Code, Heading1, Heading2, Italic, Link, List, ListOrdered, Quote, Strikethrough, Unlink } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";
import { Tooltip } from "../overlays/tooltip.js";

/* ------------------------------------------------------------------------------------------------
 * Markdown and HTML: small converters for the subset the editor writes.
 * ---------------------------------------------------------------------------------------------- */

type BlockType = "p" | "h1" | "h2" | "h3" | "ul" | "ol" | "blockquote" | "pre" | "hr";

const ZWSP = /​/g;
const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const safeUrl = (url: string) => /^(https?:|mailto:|tel:|\/|#)/i.test(url.trim());

/** Adds a scheme to a bare address, so "example.com/docs" becomes "https://example.com/docs" and an email becomes a mailto: link. */
export function richTextEditorNormalizeUrl(input: string) {
  const url = input.trim();
  if (!url) return "";
  if (/^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith("/") || url.startsWith("#")) return url;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url)) return `mailto:${url}`;
  return `https://${url}`;
}

function inlineMarkdown(text: string) {
  const codes: string[] = [];
  let out = escapeHtml(text).replace(/`([^`]+)`/g, (_, code: string) => `\u0000${codes.push(code) - 1}\u0000`);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => (safeUrl(url) ? `<a href="${url}">${label}</a>` : label));
  out = out.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "<strong>$2</strong>");
  out = out.replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<s>$1</s>");
  out = out.replace(/(^|[^\w*])\*(?=\S)([^*]*?\S)\*(?!\*)/g, "$1<em>$2</em>");
  out = out.replace(/(^|[^\w_])_(?=\S)([^_]*?\S)_(?![\w_])/g, "$1<em>$2</em>");
  return out.replace(/\u0000(\d+)\u0000/g, (_, index: string) => `<code>${codes[Number(index)]}</code>`);
}

function listMarkdown(lines: string[]) {
  const items = lines.map((line) => {
    const match = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line)!;
    return { indent: match[1]!.replace(/\t/g, "  ").length, tag: /\d/.test(match[2]!) ? "ol" : "ul", text: match[3]! };
  });
  let html = "";
  const stack: { indent: number; tag: string }[] = [];
  for (const item of items) {
    while (stack.length > 1 && item.indent < stack[stack.length - 1]!.indent) html += `</li></${stack.pop()!.tag}>`;
    const top = stack[stack.length - 1];
    if (!top || item.indent > top.indent) {
      html += `<${item.tag}><li>`;
      stack.push({ indent: item.indent, tag: item.tag });
    } else if (top.tag !== item.tag) {
      html += `</li></${top.tag}><${item.tag}><li>`;
      top.tag = item.tag;
    } else html += "</li><li>";
    html += inlineMarkdown(item.text);
  }
  while (stack.length) html += `</li></${stack.pop()!.tag}>`;
  return html;
}

/** Markdown to the editor's HTML: headings (three levels), lists, quotes, fenced code, rules and inline marks. */
export function richTextEditorFromMarkdown(markdown: string) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  const paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) {
      out.push(`<p>${inlineMarkdown(paragraph.join(" "))}</p>`);
      paragraph.length = 0;
    }
  };
  const isItem = (line: string) => /^\s*([-*+]|\d+[.)])\s+/.test(line);
  for (let index = 0; index < lines.length; ) {
    const line = lines[index]!;
    if (/^\s*```/.test(line)) {
      flush();
      const code: string[] = [];
      index++;
      while (index < lines.length && !/^\s*```/.test(lines[index]!)) code.push(lines[index++]!);
      index++;
      out.push(`<pre>${escapeHtml(code.join("\n")) || "<br>"}</pre>`);
      continue;
    }
    if (!line.trim()) {
      flush();
      index++;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      const level = Math.min(3, heading[1]!.length);
      out.push(`<h${level}>${inlineMarkdown(heading[2]!)}</h${level}>`);
      index++;
      continue;
    }
    if (/^ {0,3}([-*_])( *\1){2,} *$/.test(line)) {
      flush();
      out.push("<hr>");
      index++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      flush();
      const quote: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index]!)) quote.push(lines[index++]!.replace(/^\s*>\s?/, ""));
      out.push(`<blockquote>${quote.map(inlineMarkdown).join("<br>")}</blockquote>`);
      continue;
    }
    if (isItem(line)) {
      flush();
      const items: string[] = [];
      while (index < lines.length && isItem(lines[index]!)) items.push(lines[index++]!);
      out.push(listMarkdown(items));
      continue;
    }
    paragraph.push(line.trim());
    index++;
  }
  flush();
  return out.join("") || "<p><br></p>";
}

function wrapMark(inner: string, mark: string) {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner)!;
  return match[2] ? `${match[1]}${mark}${match[2]}${mark}${match[3]}` : inner;
}

function inlineToMarkdown(node: Node): string {
  let out = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      out += (child as Text).data.replace(ZWSP, "");
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const element = child as HTMLElement;
    switch (element.nodeName) {
      case "BR":
        out += "\n";
        break;
      case "STRONG":
      case "B":
        out += wrapMark(inlineToMarkdown(element), "**");
        break;
      case "EM":
      case "I":
        out += wrapMark(inlineToMarkdown(element), "_");
        break;
      case "S":
      case "STRIKE":
      case "DEL":
        out += wrapMark(inlineToMarkdown(element), "~~");
        break;
      case "CODE":
        out += `\`${(element.textContent ?? "").replace(ZWSP, "")}\``;
        break;
      case "A":
        out += `[${inlineToMarkdown(element)}](${element.getAttribute("href") ?? ""})`;
        break;
      case "UL":
      case "OL":
        break;
      default:
        out += inlineToMarkdown(element);
    }
  });
  return out;
}

function listToMarkdown(list: Element, indent: string): string {
  let number = 1;
  return Array.from(list.children)
    .filter((item) => item.nodeName === "LI")
    .map((item) => {
      const marker = list.nodeName === "OL" ? `${number++}. ` : "- ";
      const nested = Array.from(item.children)
        .filter((child) => child.nodeName === "UL" || child.nodeName === "OL")
        .map((child) => listToMarkdown(child, indent + " ".repeat(marker.length)));
      return [`${indent}${marker}${inlineToMarkdown(item).trim()}`, ...nested].join("\n");
    })
    .join("\n");
}

function blockToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node as Text).data.replace(ZWSP, "").trim();
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const element = node as HTMLElement;
  switch (element.nodeName) {
    case "H1":
      return `# ${inlineToMarkdown(element).trim()}`;
    case "H2":
      return `## ${inlineToMarkdown(element).trim()}`;
    case "H3":
      return `### ${inlineToMarkdown(element).trim()}`;
    case "HR":
      return "---";
    case "PRE":
      return `\`\`\`\n${(element.textContent ?? "").replace(ZWSP, "").replace(/\n$/, "")}\n\`\`\``;
    case "UL":
    case "OL":
      return listToMarkdown(element, "");
    case "BLOCKQUOTE": {
      const blocks = Array.from(element.children).some((child) => BLOCK_TAGS.has(child.nodeName));
      const body = blocks ? Array.from(element.childNodes).map(blockToMarkdown).filter(Boolean).join("\n\n") : inlineToMarkdown(element).trim();
      return body
        .split("\n")
        .map((line) => (line ? `> ${line}` : ">"))
        .join("\n");
    }
    default:
      return inlineToMarkdown(element).trim();
  }
}

function parseHtml(html: string) {
  // A document of its own, where nothing loads and no handler runs: the string may come from anywhere.
  return new DOMParser().parseFromString(html, "text/html").body;
}

/** The editor's HTML (or an element holding it) as Markdown. */
export function richTextEditorToMarkdown(input: string | HTMLElement) {
  const root = typeof input === "string" ? parseHtml(input) : input;
  return Array.from(root.childNodes).map(blockToMarkdown).filter(Boolean).join("\n\n");
}

const insertAfter = (reference: Node, ...nodes: Node[]) => {
  let at = reference;
  nodes.forEach((node) => {
    at.parentNode!.insertBefore(node, at.nextSibling);
    at = node;
  });
};
const insertBefore = (reference: Node, ...nodes: Node[]) => nodes.forEach((node) => reference.parentNode!.insertBefore(node, reference));
const replaceNode = (old: Node, ...nodes: Node[]) => {
  insertBefore(old, ...nodes);
  old.parentNode!.removeChild(old);
};
const appendNodes = (parent: Node, ...nodes: Node[]) => nodes.forEach((node) => parent.appendChild(node));

const INLINE_MAP: Record<string, string> = { B: "strong", STRONG: "strong", I: "em", EM: "em", S: "s", STRIKE: "s", DEL: "s", CODE: "code", A: "a", BR: "br" };
const BLOCK_MAP: Record<string, string> = {
  P: "p",
  H1: "h1",
  H2: "h2",
  H3: "h3",
  H4: "h3",
  H5: "h3",
  H6: "h3",
  UL: "ul",
  OL: "ol",
  LI: "li",
  BLOCKQUOTE: "blockquote",
  PRE: "pre",
  HR: "hr",
};
const DROP = new Set(["SCRIPT", "STYLE", "META", "LINK", "TITLE", "TEMPLATE", "IFRAME", "OBJECT", "EMBED", "SVG", "CANVAS", "IMG", "VIDEO", "AUDIO", "INPUT", "BUTTON", "SELECT", "TEXTAREA", "HEAD"]);
const BLOCK_TAGS = new Set(["P", "H1", "H2", "H3", "LI", "PRE", "BLOCKQUOTE", "DIV", "UL", "OL", "HR"]);

/**
 * Cleans HTML down to the structure the editor writes: paragraphs, three heading levels, lists, quotes, code, rules, bold,
 * italic, strikethrough, inline code and links. Every attribute goes except a safe link href (http, https, mailto, tel,
 * or a relative path); scripts, styles, images and embeds are dropped. Bold and italic spans from other editors become marks.
 */
export function richTextEditorSanitize(html: string) {
  const source = new DOMParser().parseFromString(html, "text/html").body;
  const out = document.createElement("div");
  const convert = (from: Node, into: Node) => {
    from.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        into.appendChild(document.createTextNode((child as Text).data));
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const element = child as HTMLElement;
      if (DROP.has(element.nodeName)) return;
      const style = element.getAttribute("style") ?? "";
      let tag = INLINE_MAP[element.nodeName] ?? BLOCK_MAP[element.nodeName];
      if (element.nodeName === "B" && /font-weight:\s*(normal|[1-4]00)/.test(style)) tag = "";
      if (element.nodeName === "SPAN")
        tag = /font-weight:\s*(bold|[6-9]00)/.test(style) ? "strong" : /font-style:\s*italic/.test(style) ? "em" : /line-through/.test(style) ? "s" : "";
      if (!tag) {
        convert(element, into);
        return;
      }
      const next = document.createElement(tag);
      if (tag === "a") {
        const href = element.getAttribute("href") ?? "";
        if (!safeUrl(href)) {
          convert(element, into);
          return;
        }
        next.setAttribute("href", href);
      }
      if (tag === "pre") next.textContent = element.textContent ?? "";
      else if (tag !== "br" && tag !== "hr") convert(element, next);
      into.appendChild(next);
    });
  };
  convert(source, out);
  // Inline runs at the top level become paragraphs; whitespace between blocks disappears.
  const fixed = document.createElement("div");
  let run: HTMLElement | null = null;
  Array.from(out.childNodes).forEach((node) => {
    const block = node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has(node.nodeName);
    if (block) {
      run = null;
      fixed.appendChild(node);
      return;
    }
    if (node.nodeType === Node.TEXT_NODE && !(node as Text).data.trim() && !run) return;
    if (!run) {
      run = document.createElement("p");
      fixed.appendChild(run);
    }
    run.appendChild(node);
  });
  fixed.querySelectorAll("li > p").forEach((p) => replaceNode(p, ...Array.from(p.childNodes)));
  // The editor keeps typed whitespace, so formatting whitespace between blocks and list items has to go.
  [fixed, ...Array.from(fixed.querySelectorAll("ul, ol, blockquote, li"))].forEach((parent) =>
    Array.from(parent.childNodes).forEach((node) => {
      if (
        isText(node) &&
        !node.data.trim() &&
        (parent === fixed ||
          parent.nodeName === "UL" ||
          parent.nodeName === "OL" ||
          (node.previousSibling && BLOCK_TAGS.has(node.previousSibling.nodeName)) ||
          (node.nextSibling && BLOCK_TAGS.has(node.nextSibling.nodeName)))
      )
        node.remove();
    }),
  );
  return fixed.innerHTML;
}

/* ------------------------------------------------------------------------------------------------
 * DOM helpers. Positions are character offsets where every block start and line break counts as one
 * character, so the caret survives any rewrite that keeps the text.
 * ---------------------------------------------------------------------------------------------- */

const COUNTED = new Set(["P", "H1", "H2", "H3", "LI", "PRE", "BLOCKQUOTE", "DIV"]);
const isElement = (node: Node | null): node is HTMLElement => !!node && node.nodeType === Node.ELEMENT_NODE;
const isText = (node: Node | null): node is Text => !!node && node.nodeType === Node.TEXT_NODE;
const elementOf = (node: Node) => (isElement(node) ? node : node.parentElement);

function pointToOffset(root: Node, container: Node, offset: number) {
  let count = 0;
  let found = -1;
  const visit = (node: Node) => {
    if (found >= 0) return;
    if (isText(node)) {
      if (node === container) found = count + offset;
      else count += node.data.length;
      return;
    }
    if (!isElement(node)) return;
    if (node !== root && COUNTED.has(node.nodeName)) count += 1;
    if (node.nodeName === "BR" || node.nodeName === "HR") count += 1;
    const children = node.childNodes;
    for (let index = 0; index < children.length; index++) {
      if (node === container && index === offset) {
        found = count;
        return;
      }
      visit(children[index]!);
      if (found >= 0) return;
    }
    if (node === container) found = count;
  };
  visit(root);
  return found < 0 ? count : found;
}

function offsetToPoint(root: Node, target: number): [Node, number] {
  let count = 0;
  let result: [Node, number] | null = null;
  const visit = (node: Node) => {
    if (result) return;
    if (isText(node)) {
      if (target <= count + node.data.length) {
        result = [node, Math.max(0, target - count)];
        return;
      }
      count += node.data.length;
      return;
    }
    if (!isElement(node)) return;
    if (node !== root && COUNTED.has(node.nodeName)) count += 1;
    if (node.nodeName === "BR" || node.nodeName === "HR") {
      if (count === target && node.parentNode) {
        result = [node.parentNode, Array.prototype.indexOf.call(node.parentNode.childNodes, node)];
        return;
      }
      count += 1;
      return;
    }
    node.childNodes.forEach(visit);
    if (!result && count === target && node !== root && COUNTED.has(node.nodeName)) result = [node, node.childNodes.length];
  };
  visit(root);
  if (result) return result;
  const last = root.lastChild;
  return last && isElement(last) && last.nodeName !== "HR" ? [last, last.childNodes.length] : [root, root.childNodes.length];
}

type Offsets = { start: number; end: number };

function readOffsets(root: HTMLElement): Offsets | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  return { start: pointToOffset(root, range.startContainer, range.startOffset), end: pointToOffset(root, range.endContainer, range.endOffset) };
}

function writeOffsets(root: HTMLElement, offsets: Offsets | null) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  if (!offsets) {
    range.selectNodeContents(root.lastElementChild ?? root);
    range.collapse(false);
  } else {
    const [startNode, startOffset] = offsetToPoint(root, offsets.start);
    const [endNode, endOffset] = offsets.end === offsets.start ? [startNode, startOffset] : offsetToPoint(root, offsets.end);
    range.setStart(startNode, startOffset);
    range.setEnd(endNode, endOffset);
  }
  selection.removeAllRanges();
  selection.addRange(range);
}

function select(range: Range) {
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

function placeCaret(node: Node, offset: number) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  select(range);
}

function placeAtStart(element: HTMLElement) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const first = walker.nextNode();
  if (first) placeCaret(first, 0);
  else placeCaret(element, 0);
}

/** The nearest block around a node: a paragraph, heading, list item, quote or code block. */
function blockAt(root: HTMLElement, node: Node | null): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== root) {
    if (isElement(current) && COUNTED.has(current.nodeName)) return current;
    current = current.parentNode;
  }
  return null;
}

const visibleText = (element: Node) => (element.textContent ?? "").replace(ZWSP, "");

function ensureFilled(element: HTMLElement) {
  if (element.nodeName === "HR") return;
  if (!visibleText(element) && !element.querySelector("br, hr, ul, ol")) element.appendChild(document.createElement("br"));
}

function textBefore(block: HTMLElement, range: Range) {
  const before = document.createRange();
  before.setStart(block, 0);
  before.setEnd(range.startContainer, range.startOffset);
  return before.toString().replace(ZWSP, "").replace(/ /g, " ");
}

function atBlockStart(block: HTMLElement, range: Range) {
  if (!range.collapsed) return false;
  const before = document.createRange();
  before.setStart(block, 0);
  before.setEnd(range.startContainer, range.startOffset);
  return !before.toString().replace(ZWSP, "") && !before.cloneContents().querySelector("br, hr");
}

function moveChildren(from: Node, to: Node) {
  while (from.firstChild) to.appendChild(from.firstChild);
}

/** Plain text of a block, with line breaks for `<br>`, for moving content into a code block. */
function plainText(element: HTMLElement) {
  let out = "";
  const walk = (node: Node) =>
    node.childNodes.forEach((child) => {
      if (isText(child)) out += child.data.replace(ZWSP, "");
      else if (child.nodeName === "BR") out += "\n";
      else walk(child);
    });
  walk(element);
  return out.replace(/\n$/, "");
}

function linesToNodes(text: string) {
  const nodes: Node[] = [];
  text
    .replace(/\n$/, "")
    .split("\n")
    .forEach((line, index) => {
      if (index) nodes.push(document.createElement("br"));
      if (line) nodes.push(document.createTextNode(line));
    });
  return nodes;
}

function mergeAdjacentLists(list: HTMLElement) {
  const next = list.nextElementSibling;
  if (next && next.nodeName === list.nodeName) {
    moveChildren(next, list);
    next.remove();
  }
  const previous = list.previousElementSibling;
  if (previous && previous.nodeName === list.nodeName) {
    moveChildren(list, previous);
    list.remove();
    return previous as HTMLElement;
  }
  return list;
}

/** Moves a list item one level out. A top-level item leaves the list and becomes a paragraph between its halves. */
function outdent(item: HTMLElement): HTMLElement {
  const list = item.parentElement!;
  const parentItem = list.parentElement;
  const following: Node[] = [];
  for (let node = item.nextSibling; node; node = node.nextSibling) following.push(node);
  if (parentItem?.nodeName === "LI") {
    if (following.length) {
      const sub = document.createElement(list.nodeName.toLowerCase());
      following.forEach((node) => sub.appendChild(node));
      item.appendChild(sub);
    }
    insertAfter(parentItem, item);
    if (!list.children.length) list.remove();
    return item;
  }
  const paragraph = document.createElement("p");
  const nested: Node[] = [];
  Array.from(item.childNodes).forEach((child) => {
    if (child.nodeName === "UL" || child.nodeName === "OL") nested.push(child);
    else paragraph.appendChild(child);
  });
  ensureFilled(paragraph);
  const tail = following.length || nested.length ? document.createElement(list.nodeName.toLowerCase()) : null;
  if (tail) {
    nested.forEach((sub) => Array.from(sub.childNodes).forEach((node) => tail.appendChild(node)));
    following.forEach((node) => tail.appendChild(node));
  }
  insertAfter(list, paragraph);
  if (tail) insertAfter(paragraph, tail);
  item.remove();
  if (!list.children.length) list.remove();
  return paragraph;
}

function indent(item: HTMLElement) {
  const previous = item.previousElementSibling as HTMLElement | null;
  if (!previous || previous.nodeName !== "LI") return false;
  const listTag = item.parentElement!.nodeName;
  let sub = previous.lastElementChild as HTMLElement | null;
  if (!sub || (sub.nodeName !== "UL" && sub.nodeName !== "OL")) {
    sub = document.createElement(listTag.toLowerCase());
    previous.appendChild(sub);
  }
  sub.appendChild(item);
  return true;
}

/** Turns one block into another type, keeping its content. Choosing the type a block already has turns it back into a paragraph. */
function convertBlock(block: HTMLElement, type: Exclude<BlockType, "hr">): HTMLElement {
  if (block.nodeName === "LI") {
    const list = block.parentElement!;
    if (type === "ul" || type === "ol") {
      if (list.nodeName.toLowerCase() === type) return outdent(block);
      const swapped = document.createElement(type);
      moveChildren(list, swapped);
      replaceNode(list, swapped);
      return block;
    }
    const paragraph = outdent(block);
    return paragraph.nodeName === "P" && type !== "p" ? convertBlock(paragraph, type) : paragraph;
  }
  if (type === "ul" || type === "ol") {
    const item = document.createElement("li");
    if (block.nodeName === "PRE") appendNodes(item, ...linesToNodes(block.textContent ?? ""));
    else moveChildren(block, item);
    ensureFilled(item);
    const list = document.createElement(type);
    list.appendChild(item);
    replaceNode(block, list);
    mergeAdjacentLists(list);
    return item;
  }
  const tag = block.nodeName.toLowerCase() === type ? "p" : type;
  const next = document.createElement(tag);
  if (tag === "pre") next.textContent = plainText(block);
  else if (block.nodeName === "PRE") appendNodes(next, ...linesToNodes(block.textContent ?? ""));
  else moveChildren(block, next);
  ensureFilled(next);
  replaceNode(block, next);
  return next;
}

/** Makes sure a paragraph follows a block the caret cannot type after, such as a rule or a code block at the end. */
function paragraphAfter(block: Element) {
  const next = block.nextElementSibling;
  if (next && next.nodeName === "P") return next as HTMLElement;
  const paragraph = document.createElement("p");
  paragraph.appendChild(document.createElement("br"));
  insertAfter(block, paragraph);
  return paragraph;
}

/** Repairs what browsers leave behind: styled spans from merges, stray inline content at the top level, and an empty root. */
function tidy(root: HTMLElement) {
  const loose = Array.from(root.childNodes).some((node) => (isText(node) && node.data.trim()) || (isElement(node) && !BLOCK_TAGS.has(node.nodeName)));
  const dirty = loose || !root.firstChild || root.querySelector("span, font, [style], div, b, i, strike");
  if (!dirty) return;
  const offsets = readOffsets(root);
  root.querySelectorAll("[style]").forEach((element) => {
    const style = element.getAttribute("style") ?? "";
    if (element.nodeName === "SPAN" && /font-weight:\s*(bold|[6-9]00)/.test(style)) {
      const strong = document.createElement("strong");
      moveChildren(element, strong);
      replaceNode(element, strong);
    } else element.removeAttribute("style");
  });
  const rename = (selector: string, tag: string) =>
    root.querySelectorAll(selector).forEach((element) => {
      const next = document.createElement(tag);
      moveChildren(element, next);
      replaceNode(element, next);
    });
  rename("b", "strong");
  rename("i", "em");
  rename("strike", "s");
  rename(":scope > div", "p");
  root.querySelectorAll("span, font, div").forEach((element) => replaceNode(element, ...Array.from(element.childNodes)));
  let run: HTMLElement | null = null;
  Array.from(root.childNodes).forEach((node) => {
    if (isElement(node) && BLOCK_TAGS.has(node.nodeName)) {
      run = null;
      return;
    }
    if (isText(node) && !node.data.trim() && !run) {
      node.remove();
      return;
    }
    if (!run) {
      run = document.createElement("p");
      insertBefore(node, run);
    }
    run.appendChild(node);
  });
  if (!root.firstChild) root.innerHTML = "<p><br></p>";
  if (root.contains(document.activeElement) || document.activeElement === root) writeOffsets(root, offsets);
}

/** A clean copy for output: canonical tags, no attributes but links, no invisible helpers, no empty marks or trailing empty lines. */
function cleanClone(root: HTMLElement) {
  const clone = root.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("*").forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      if (!(element.nodeName === "A" && attribute.name === "href")) element.removeAttribute(attribute.name);
    });
  });
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  const empty: Text[] = [];
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    node.data = node.data.replace(ZWSP, "");
    if (!node.data) empty.push(node);
  }
  empty.forEach((node) => node.remove());
  clone.querySelectorAll("strong, em, s, code, a").forEach((mark) => {
    if (!mark.textContent && !mark.querySelector("br")) mark.remove();
  });
  clone.querySelectorAll("p, h1, h2, h3, li, blockquote").forEach((block) => {
    const last = block.lastChild;
    if (last?.nodeName === "BR" && visibleText(block)) last.remove();
  });
  clone.querySelectorAll("pre").forEach((pre) => {
    pre.textContent = (pre.textContent ?? "").replace(/\n$/, "");
  });
  while (clone.lastElementChild && clone.lastElementChild.nodeName !== "HR" && !visibleText(clone.lastElementChild) && clone.children.length > 1) clone.lastElementChild.remove();
  return clone;
}

function plainOutput(clone: HTMLElement) {
  return Array.from(clone.querySelectorAll("p, h1, h2, h3, li, blockquote, pre"))
    .filter((block) => !block.querySelector("p, li"))
    .map((block) => (block.textContent ?? "").trim())
    .filter(Boolean)
    .join("\n");
}

const hasExecCommand = () => typeof document !== "undefined" && typeof document.execCommand === "function";
/** Runs a browser editing command when there is one. False when the browser lacks it, refuses it or throws. */
function editCommand(command: string, value?: string) {
  if (!hasExecCommand()) return false;
  try {
    return document.execCommand(command, false, value);
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Component
 * ---------------------------------------------------------------------------------------------- */

export type RichTextEditorMark = "bold" | "italic" | "strike" | "code";
export type RichTextEditorTool = RichTextEditorMark | "link" | "h1" | "h2" | "ul" | "ol" | "blockquote";

export interface RichTextEditorChangeDetails {
  /** The same content as Markdown, e.g. "**Ship** the _beta_". */
  markdown: string;
  /** Plain text, one line per block. */
  text: string;
  /** True when there is no text and no rule. */
  empty: boolean;
}

export interface RichTextEditorActions {
  focus: () => void;
  undo: () => void;
  redo: () => void;
  /** Replaces the content with Markdown, as one undoable step. */
  setMarkdown: (markdown: string) => void;
  clear: () => void;
}

type NativeDiv = Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "contentEditable" | "onPaste" | "onInput">;

/** Every word RichTextEditor writes itself. `{tool}` is filled in. */
export interface RichTextEditorLabels {
  // Toolbar buttons, by tool
  /** "Bold" */
  bold: string;
  /** "Italic" */
  italic: string;
  /** "Strikethrough" */
  strike: string;
  /** "Inline code" */
  code: string;
  /** "Link" */
  link: string;
  /** "Heading 1" */
  h1: string;
  /** "Heading 2" */
  h2: string;
  /** "Bulleted list" */
  ul: string;
  /** "Numbered list" */
  ol: string;
  /** "Quote" */
  blockquote: string;
  /** "Edit link": the link button while the selection is in a link. */
  editLink: string;
  /** "Formatting": the toolbar's name. */
  formatting: string;
  /** "Ctrl": the key cap for Control in shortcuts, away from Apple devices. */
  keyControl: string;
  /** "Shift": the key cap for Shift, away from Apple devices. */
  keyShift: string;
  /** "Alt": the key cap for Alt, away from Apple devices. */
  keyAlt: string;

  // The link form
  /** "Back to formatting" */
  backToFormatting: string;
  /** "Paste or type a link": the address field's placeholder. */
  linkPlaceholder: string;
  /** "Link address": the address field's name. */
  linkAddress: string;
  /** "Remove link" */
  removeLink: string;
  /** "Apply link" */
  applyLink: string;

  /** "Editor": the editing area's name without a `label` or `aria-label`. */
  editor: string;

  // Announcements
  /** "Undone" */
  undone: string;
  /** "Redone" */
  redone: string;
  /** "{tool} on": after a block tool is turned on, e.g. "Quote on". */
  toolOn: string;
  /** "{tool} off" */
  toolOff: string;
  /** "Select text to link": the link button with nothing selected. */
  selectToLink: string;
  /** "Link added" */
  linkAdded: string;
  /** "Link removed" */
  linkRemoved: string;
  /** "That address can't be linked" */
  linkRefused: string;
  /** "Formatted": after a Markdown shortcut turns into formatting. */
  formatted: string;
}

const DEFAULT_LABELS: RichTextEditorLabels = {
  bold: "Bold",
  italic: "Italic",
  strike: "Strikethrough",
  code: "Inline code",
  link: "Link",
  h1: "Heading 1",
  h2: "Heading 2",
  ul: "Bulleted list",
  ol: "Numbered list",
  blockquote: "Quote",
  editLink: "Edit link",
  formatting: "Formatting",
  keyControl: "Ctrl",
  keyShift: "Shift",
  keyAlt: "Alt",
  backToFormatting: "Back to formatting",
  linkPlaceholder: "Paste or type a link",
  linkAddress: "Link address",
  removeLink: "Remove link",
  applyLink: "Apply link",
  editor: "Editor",
  undone: "Undone",
  redone: "Redone",
  toolOn: "{tool} on",
  toolOff: "{tool} off",
  selectToLink: "Select text to link",
  linkAdded: "Link added",
  linkRemoved: "Link removed",
  linkRefused: "That address can't be linked",
  formatted: "Formatted",
};

export interface RichTextEditorProps extends NativeDiv {
  /** The visible label, e.g. "Release notes". Without one, pass `aria-label`. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "Markdown shortcuts work: **bold**, - list, # heading." */
  hint?: ReactNode;
  /** The content as HTML. The editor only rewrites itself when this differs from what it last sent. */
  value?: string;
  /** The starting HTML when uncontrolled, e.g. "<p>Hello</p>". It is cleaned like a paste. */
  defaultValue?: string;
  /** The starting content as Markdown, used when there is no HTML, e.g. "## Notes\n\n- First". */
  defaultMarkdown?: string;
  /** Called on every edit with clean HTML, plus the same content as Markdown and plain text. */
  onValueChange?: (html: string, details: RichTextEditorChangeDetails) => void;
  /** Shown while the editor is empty, e.g. "Write an update". */
  placeholder?: string;
  /** The toolbar buttons, in order. Every one by default. */
  tools?: RichTextEditorTool[];
  /** Shows the content without the toolbar and without editing. */
  readOnly?: boolean;
  /** The editing area's minimum height in lines, e.g. 6. */
  minRows?: number;
  /** Imperative actions: focus, undo, redo, setMarkdown and clear. */
  actionsRef?: Ref<RichTextEditorActions>;
  /** The name the clean HTML posts under, e.g. "notes". */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Every word the editor writes itself, e.g. `{ bold: "Gras", formatting: "Mise en forme" }`. */
  labels?: Partial<RichTextEditorLabels>;
  /** Stops the form from sending while the editor is empty. */
  required?: boolean;
  /** Classes for the wrapper. */
  className?: string;
}

type Formats = { bold: boolean; italic: boolean; strike: boolean; code: boolean; link: string | null; block: string };
type Snapshot = { html: string; selection: Offsets | null; kind: "type" | "command"; at: number };

const ALL_TOOLS: RichTextEditorTool[] = ["bold", "italic", "strike", "code", "link", "h1", "h2", "ul", "ol", "blockquote"];
const MARK_TAG: Record<RichTextEditorMark, string> = { bold: "strong", italic: "em", strike: "s", code: "code" };
const MARK_MATCH: Record<RichTextEditorMark, string> = { bold: "strong, b", italic: "em, i", strike: "s, strike, del", code: "code" };
const MARK_COMMAND: Record<Exclude<RichTextEditorMark, "code">, string> = { bold: "bold", italic: "italic", strike: "strikeThrough" };

// `mod` is Command on Apple devices and Control elsewhere.
type ToolSpec = { icon: ReactNode; keys: string[]; aria: string; group: "mark" | "block" };
const glyph = { strokeWidth: 1.75 } as const;
const TOOLS: Record<RichTextEditorTool, ToolSpec> = {
  bold: { icon: <Bold {...glyph} />, keys: ["mod", "B"], aria: "Control+B Meta+B", group: "mark" },
  italic: { icon: <Italic {...glyph} />, keys: ["mod", "I"], aria: "Control+I Meta+I", group: "mark" },
  strike: { icon: <Strikethrough {...glyph} />, keys: ["mod", "Shift", "X"], aria: "Control+Shift+X Meta+Shift+X", group: "mark" },
  code: { icon: <Code {...glyph} />, keys: ["mod", "E"], aria: "Control+E Meta+E", group: "mark" },
  link: { icon: <Link {...glyph} />, keys: ["mod", "K"], aria: "Control+K Meta+K", group: "mark" },
  h1: { icon: <Heading1 {...glyph} />, keys: ["mod", "Alt", "1"], aria: "Control+Alt+1 Meta+Alt+1", group: "block" },
  h2: { icon: <Heading2 {...glyph} />, keys: ["mod", "Alt", "2"], aria: "Control+Alt+2 Meta+Alt+2", group: "block" },
  ul: { icon: <List {...glyph} />, keys: ["mod", "Shift", "8"], aria: "Control+Shift+8 Meta+Shift+8", group: "block" },
  ol: { icon: <ListOrdered {...glyph} />, keys: ["mod", "Shift", "7"], aria: "Control+Shift+7 Meta+Shift+7", group: "block" },
  blockquote: { icon: <Quote {...glyph} />, keys: ["mod", "Shift", "9"], aria: "Control+Shift+9 Meta+Shift+9", group: "block" },
};

const noSubscribe = () => () => {};
const isMac = () => typeof navigator !== "undefined" && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
const keyLabel = (key: string, mac: boolean, text: RichTextEditorLabels) =>
  key === "mod" ? (mac ? "⌘" : text.keyControl) : key === "Shift" ? (mac ? "⇧" : text.keyShift) : key === "Alt" ? (mac ? "⌥" : text.keyAlt) : key;

const toolButton =
  "relative inline-grid size-7 shrink-0 place-items-center rounded-control-xs text-ink-muted outline-none transition-colors hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel aria-pressed:bg-ink/8 aria-pressed:text-ink [&_svg]:size-4";

/** Keeps the editor's selection when a toolbar button is pressed with the pointer. */
const keepSelection = (event: ReactMouseEvent) => event.preventDefault();

/**
 * A light rich text editor on contentEditable. Markdown shortcuts as you type, a toolbar with keyboard shortcuts, its own
 * undo history, clean pasting, and HTML plus Markdown output. No dependencies beyond Motion and icons.
 *
 * Limits: bold, italic and strikethrough use the browser's `execCommand`, which is deprecated but still the only native way
 * to format across several blocks with undo; where it is missing (or refuses) the editor wraps the selection itself, inside
 * one block only. Inline code and links always wrap within one block. Pasted content keeps only the structure above; images,
 * tables, colours and fonts are dropped. Undo is the editor's own history, not the browser's.
 */
export function RichTextEditor({
  label,
  hint,
  value,
  defaultValue,
  defaultMarkdown,
  onValueChange,
  placeholder = "Start writing",
  tools = ALL_TOOLS,
  readOnly = false,
  minRows = 6,
  actionsRef,
  name,
  form,
  required,
  labels,
  className = "",
  id,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  ...rest
}: RichTextEditorProps) {
  const fieldSkin = useSkin("field", readOnly ? "plain" : "control");
  const text = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const uid = useId();
  const editorId = id ?? `${uid}-editor`;
  const labelId = `${uid}-label`;
  const hintId = `${uid}-hint`;
  // Key caps read ⌘ on Apple devices and Ctrl elsewhere; the server render assumes a Mac.
  const mac = useSyncExternalStore(noSubscribe, isMac, () => true);

  const editorRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const lastInput = useRef("");
  const lastEmitted = useRef<string | null>(null);
  const savedRange = useRef<Range | null>(null);
  const history = useRef<{ stack: Snapshot[]; index: number }>({ stack: [], index: -1 });
  const onChangeRef = useRef(onValueChange);
  useEffect(() => {
    onChangeRef.current = onValueChange;
  }, [onValueChange]);

  const [empty, setEmpty] = useState(true);
  // What posts with a form: the clean HTML, or nothing while the editor is empty.
  const [posted, setPosted] = useState("");
  const [formats, setFormats] = useState<Formats>({ bold: false, italic: false, strike: false, code: false, link: null, block: "p" });
  const [face, setFace] = useState<"format" | "link">("format");
  const [linkDraft, setLinkDraft] = useState("");
  const [roving, setRoving] = useState(0);
  const [announce, setAnnounce] = useState("");

  /* Output and history. */
  const emit = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const clone = cleanClone(editor);
    const html = clone.innerHTML;
    const text = plainOutput(clone);
    const isEmpty = !text && !clone.querySelector("hr");
    setEmpty(isEmpty);
    setPosted(isEmpty ? "" : html);
    if (html === lastEmitted.current) return;
    const first = lastEmitted.current === null;
    lastEmitted.current = html;
    if (!first) onChangeRef.current?.(html, { markdown: richTextEditorToMarkdown(clone), text, empty: isEmpty });
  }, []);

  const record = useCallback((kind: Snapshot["kind"], boundary = false) => {
    const editor = editorRef.current;
    if (!editor) return;
    const snap: Snapshot = { html: editor.innerHTML, selection: readOffsets(editor), kind, at: Date.now() };
    const state = history.current;
    const top = state.stack[state.index];
    if (top && top.html === snap.html) {
      top.selection = snap.selection;
      return;
    }
    if (kind === "type" && top?.kind === "type" && state.index > 0 && snap.at - top.at < 1000 && !boundary) {
      state.stack[state.index] = { ...snap, at: top.at };
    } else {
      state.stack = state.stack.slice(0, state.index + 1);
      state.stack.push(snap);
      if (state.stack.length > 300) state.stack.shift();
      state.index = state.stack.length - 1;
    }
  }, []);

  const restore = useCallback(
    (snap: Snapshot) => {
      const editor = editorRef.current;
      if (!editor) return;
      editor.innerHTML = snap.html;
      editor.focus({ preventScroll: true });
      writeOffsets(editor, snap.selection);
      emit();
    },
    [emit],
  );

  const undo = useCallback(() => {
    const state = history.current;
    if (state.index <= 0) return;
    state.index -= 1;
    restore(state.stack[state.index]!);
    setAnnounce(text.undone);
  }, [restore, text.undone]);
  const redo = useCallback(() => {
    const state = history.current;
    if (state.index >= state.stack.length - 1) return;
    state.index += 1;
    restore(state.stack[state.index]!);
    setAnnounce(text.redone);
  }, [restore, text.redone]);

  /* The toolbar's pressed states follow the selection. */
  const sync = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || busy.current) return;
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !editor.contains(range.startContainer)) return;
    savedRange.current = range.cloneRange();
    const block = blockAt(editor, range.startContainer);
    const start = elementOf(range.startContainer);
    const within = (selector: string) => {
      const found = start?.closest(selector);
      return !!found && editor.contains(found);
    };
    const anchor = start?.closest("a");
    const listItem = block?.nodeName === "LI" ? (block.parentElement?.nodeName.toLowerCase() ?? "ul") : null;
    const next: Formats = {
      bold: within("strong, b"),
      italic: within("em, i"),
      strike: within("s, strike, del"),
      code: within("code") && !within("pre"),
      link: anchor && editor.contains(anchor) ? anchor.getAttribute("href") : null,
      block: listItem ?? block?.nodeName.toLowerCase() ?? "p",
    };
    setFormats((current) => ((Object.keys(next) as (keyof Formats)[]).every((key) => current[key] === next[key]) ? current : next));
  }, []);

  /** Puts the selection back in the editor, e.g. after a toolbar button took focus from the keyboard. */
  const reclaim = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return false;
    const selection = window.getSelection();
    const inside = !!selection?.rangeCount && editor.contains(selection.getRangeAt(0).startContainer);
    if (document.activeElement !== editor) editor.focus({ preventScroll: true });
    if (!inside) {
      if (savedRange.current && editor.contains(savedRange.current.startContainer)) select(savedRange.current);
      else writeOffsets(editor, null);
    }
    return true;
  }, []);

  const run = useCallback(
    (change: () => void) => {
      const editor = editorRef.current;
      if (!editor) return;
      busy.current = true;
      try {
        change();
        tidy(editor);
      } finally {
        busy.current = false;
      }
      record("command");
      emit();
      sync();
    },
    [emit, record, sync],
  );

  /* Content in and out. */
  const load = useCallback((html: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerHTML = richTextEditorSanitize(html) || "<p><br></p>";
    editor.querySelectorAll("p, h1, h2, h3, li, blockquote, pre").forEach((block) => ensureFilled(block as HTMLElement));
  }, []);

  const initial = useRef({ value, defaultValue, defaultMarkdown });
  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const start = initial.current;
    load(start.value ?? start.defaultValue ?? (start.defaultMarkdown !== undefined ? richTextEditorFromMarkdown(start.defaultMarkdown) : "<p><br></p>"));
    history.current = { stack: [{ html: editor.innerHTML, selection: null, kind: "command", at: 0 }], index: 0 };
    emit();
  }, [emit, load]);

  // A form reset puts the starting content back, as one more step to undo. A controlled value stays with its owner.
  useFormReset(editorRef, () => {
    if (value !== undefined) return;
    const start = initial.current;
    load(start.defaultValue ?? (start.defaultMarkdown !== undefined ? richTextEditorFromMarkdown(start.defaultMarkdown) : "<p><br></p>"));
    record("command");
    emit();
  }, form);

  useEffect(() => {
    if (value === undefined || value === lastEmitted.current) return;
    load(value);
    record("command");
    emit();
  }, [emit, load, record, value]);

  /* Marks, links and blocks. */
  const toggleMark = (mark: RichTextEditorMark) => {
    if (readOnly || !reclaim()) return;
    run(() => {
      const editor = editorRef.current!;
      const selection = window.getSelection();
      if (!selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      if (mark !== "code") {
        editCommand("styleWithCSS", "false");
        if (editCommand(MARK_COMMAND[mark])) return;
      }
      // Without execCommand: a mark around the caret comes off whole; otherwise the selection is wrapped, inside one block.
      const existing = elementOf(range.startContainer)?.closest(MARK_MATCH[mark]);
      if (existing && editor.contains(existing) && !(mark === "code" && existing.closest("pre"))) {
        const children = Array.from(existing.childNodes);
        replaceNode(existing, ...children);
        if (children.length) {
          const next = document.createRange();
          next.setStartBefore(children[0]!);
          next.setEndAfter(children[children.length - 1]!);
          select(next);
        }
        return;
      }
      if (blockAt(editor, range.startContainer) !== blockAt(editor, range.endContainer)) return;
      const element = document.createElement(MARK_TAG[mark]);
      if (range.collapsed) {
        // An empty mark holds the caret, so what is typed next takes the format.
        const holder = document.createTextNode("​");
        element.appendChild(holder);
        range.insertNode(element);
        placeCaret(holder, 1);
        return;
      }
      if (mark === "code") {
        element.textContent = range.toString();
        range.deleteContents();
      } else {
        const contents = range.extractContents();
        contents.querySelectorAll(MARK_MATCH[mark]).forEach((inner) => replaceNode(inner, ...Array.from(inner.childNodes)));
        element.appendChild(contents);
      }
      range.insertNode(element);
      const next = document.createRange();
      next.selectNodeContents(element);
      select(next);
    });
  };

  const applyBlock = (type: "h1" | "h2" | "ul" | "ol" | "blockquote") => {
    if (readOnly || !reclaim()) return;
    run(() => {
      const editor = editorRef.current!;
      const selection = window.getSelection();
      if (!selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      const offsets = readOffsets(editor);
      const block = blockAt(editor, range.startContainer);
      if (!block) return;
      // Several selected blocks turn together; when every one already has the type, they all turn back into paragraphs.
      const blocks = range.collapsed
        ? [block]
        : Array.from(editor.querySelectorAll<HTMLElement>("p, h1, h2, h3, li, blockquote, pre")).filter((candidate) => range.intersectsNode(candidate) && !candidate.querySelector("p, li"));
      const current = (candidate: HTMLElement) => (candidate.nodeName === "LI" ? candidate.parentElement!.nodeName.toLowerCase() : candidate.nodeName.toLowerCase());
      const allSame = blocks.every((candidate) => current(candidate) === type);
      blocks.forEach((candidate) => {
        if (allSame || current(candidate) !== type) convertBlock(candidate, type);
      });
      writeOffsets(editor, offsets);
    });
    setAnnounce(fillLabel(formats.block === type ? text.toolOff : text.toolOn, { tool: text[type] }));
  };

  const openLink = () => {
    if (readOnly || !reclaim()) return;
    const editor = editorRef.current!;
    const selection = window.getSelection();
    if (!selection?.rangeCount) return;
    let range = selection.getRangeAt(0);
    const existing = elementOf(range.startContainer)?.closest("a");
    if (existing && editor.contains(existing)) {
      range = document.createRange();
      range.selectNodeContents(existing);
      select(range);
    }
    if (range.collapsed) {
      setAnnounce(text.selectToLink);
      return;
    }
    savedRange.current = range.cloneRange();
    setLinkDraft(existing?.getAttribute("href") ?? "");
    setFace("link");
  };
  useEffect(() => {
    if (face === "link") linkInputRef.current?.focus({ preventScroll: true });
  }, [face]);

  const closeLink = (focusEditor = true) => {
    setFace("format");
    if (!focusEditor) return;
    const editor = editorRef.current;
    const range = savedRange.current;
    editor?.focus({ preventScroll: true });
    if (range) select(range);
    sync();
  };

  const applyLink = (remove = false) => {
    const range = savedRange.current;
    const editor = editorRef.current;
    const url = richTextEditorNormalizeUrl(linkDraft);
    if (!range || !editor) {
      closeLink();
      return;
    }
    editor.focus({ preventScroll: true });
    select(range);
    run(() => {
      const existing = elementOf(range.startContainer)?.closest("a");
      if (remove || !url) {
        if (existing && editor.contains(existing)) replaceNode(existing, ...Array.from(existing.childNodes));
        else editCommand("unlink");
        return;
      }
      if (!safeUrl(url)) return;
      if (existing && editor.contains(existing) && range.toString() === existing.textContent) {
        existing.setAttribute("href", url);
        return;
      }
      if (blockAt(editor, range.startContainer) !== blockAt(editor, range.endContainer)) {
        editCommand("createLink", url);
        return;
      }
      const contents = range.extractContents();
      contents.querySelectorAll("a").forEach((anchor) => replaceNode(anchor, ...Array.from(anchor.childNodes)));
      const anchor = document.createElement("a");
      anchor.setAttribute("href", url);
      anchor.appendChild(contents);
      range.insertNode(anchor);
      const after = document.createRange();
      after.setStartAfter(anchor);
      after.collapse(true);
      select(after);
    });
    setFace("format");
    setAnnounce(remove || !url ? text.linkRemoved : safeUrl(url) ? text.linkAdded : text.linkRefused);
  };

  const press = (tool: RichTextEditorTool) => {
    if (tool === "link") openLink();
    else if (tool === "bold" || tool === "italic" || tool === "strike" || tool === "code") toggleMark(tool);
    else applyBlock(tool);
  };

  /* Markdown shortcuts, applied right after the character that completes them. */
  const shortcut = (data: string | null) => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !data || !selection?.rangeCount) return false;
    const range = selection.getRangeAt(0);
    if (!range.collapsed) return false;
    const block = blockAt(editor, range.startContainer);
    if (!block || block.nodeName === "PRE") return false;
    const before = textBefore(block, range);
    const plainBlock = block.nodeName === "P" || block.nodeName === "DIV";

    if (data === " " && plainBlock && block.parentElement === editor) {
      const rules: [RegExp, Exclude<BlockType, "hr">][] = [
        [/^# $/, "h1"],
        [/^## $/, "h2"],
        [/^### $/, "h3"],
        [/^[-*+] $/, "ul"],
        [/^\d+[.)] $/, "ol"],
        [/^> $/, "blockquote"],
      ];
      const match = rules.find(([pattern]) => pattern.test(before));
      if (match) {
        const prefix = document.createRange();
        prefix.setStart(block, 0);
        prefix.setEnd(range.startContainer, range.startOffset);
        prefix.deleteContents();
        placeAtStart(convertBlock(block, match[1]));
        return true;
      }
    }
    if (data === "-" && plainBlock && block.parentElement === editor && before === "---" && visibleText(block) === "---") {
      const rule = document.createElement("hr");
      replaceNode(block, rule);
      placeAtStart(paragraphAfter(rule));
      return true;
    }
    if (data === "`" && plainBlock && block.parentElement === editor && before === "```" && visibleText(block) === "```") {
      block.textContent = "";
      placeAtStart(convertBlock(block, "pre"));
      return true;
    }
    const node = range.startContainer;
    if (!isText(node) || node.parentElement?.closest("code")) return false;
    const text = node.data.slice(0, range.startOffset);
    const inline: [RegExp, string][] = [
      [/(\*\*|__)([^*_\s](?:[^*_]*[^*_\s])?)\1$/, "strong"],
      [/~~([^~\s](?:[^~]*[^~\s])?)~~$/, "s"],
      [/`([^`]+)`$/, "code"],
      [/(?:^|[^*\w])(\*([^*\s](?:[^*]*[^*\s])?)\*)$/, "em"],
      [/(?:^|[^_\w])(_([^_\s](?:[^_]*[^_\s])?)_)$/, "em"],
    ];
    for (const [pattern, tag] of inline) {
      const match = pattern.exec(text);
      if (!match) continue;
      const whole = tag === "em" ? match[1]! : match[0];
      const inner = tag === "em" ? match[2]! : tag === "strong" ? match[2]! : match[1]!;
      const from = range.startOffset - whole.length;
      node.splitText(range.startOffset);
      const middle = node.splitText(from);
      const element = document.createElement(tag);
      element.textContent = inner;
      replaceNode(middle, element);
      // A zero-width space after the mark keeps the next keystroke outside it; the output strips it.
      const exit = document.createTextNode("​");
      insertAfter(element, exit);
      placeCaret(exit, 1);
      return true;
    }
    return false;
  };

  /* Enter, Backspace at a block edge and history go through beforeinput, so mobile keyboards behave the same. */
  const enterKey = (soft: boolean) => {
    const editor = editorRef.current!;
    const selection = window.getSelection();
    if (!selection?.rangeCount) return;
    let range = selection.getRangeAt(0);
    if (!range.collapsed) {
      range.deleteContents();
      range = selection.getRangeAt(0);
    }
    const block = blockAt(editor, range.startContainer);
    if (!block) return;

    if (block.nodeName === "PRE") {
      const full = block.textContent ?? "";
      const caret = textBefore(block, range).length;
      const head = full.slice(0, caret);
      const tail = full.slice(caret);
      if (!tail.replace(/\n$/, "") && head.endsWith("\n") && !soft) {
        block.textContent = head.slice(0, -1) || "";
        ensureFilled(block);
        const paragraph = document.createElement("p");
        paragraph.appendChild(document.createElement("br"));
        insertAfter(block, paragraph);
        placeAtStart(paragraph);
        return;
      }
      block.textContent = head + "\n" + (tail || "\n");
      placeCaret(block.firstChild!, caret + 1);
      return;
    }

    if (soft) {
      const br = document.createElement("br");
      range.insertNode(br);
      if (!br.nextSibling || (isText(br.nextSibling) && !br.nextSibling.data && !br.nextSibling.nextSibling)) insertAfter(br, document.createElement("br"));
      const after = document.createRange();
      after.setStartAfter(br);
      after.collapse(true);
      select(after);
      return;
    }

    if (block.nodeName === "LI" && !visibleText(block) && !block.querySelector("ul, ol")) {
      placeAtStart(outdent(block));
      return;
    }
    if (block.nodeName === "BLOCKQUOTE" && !visibleText(block)) {
      placeAtStart(convertBlock(block, "p"));
      return;
    }

    const tail = document.createRange();
    tail.setStart(range.startContainer, range.startOffset);
    tail.setEnd(block, block.childNodes.length);
    const atEnd = !tail.toString().replace(ZWSP, "") && !tail.cloneContents().querySelector("ul, ol");
    const heading = /^H[1-3]$/.test(block.nodeName);
    const fragment = tail.extractContents();
    const next = document.createElement(heading && atEnd ? "p" : block.nodeName.toLowerCase());
    if (!(heading && atEnd)) next.appendChild(fragment);
    if (heading && atEnd) next.appendChild(document.createElement("br"));
    insertAfter(block, next);
    block.querySelectorAll(":scope > br:last-child").forEach((br) => {
      if (visibleText(block)) br.remove();
    });
    ensureFilled(block);
    ensureFilled(next);
    // Formatting open at the caret carries into the new line only when there is text to carry.
    if (!visibleText(next))
      next.querySelectorAll("strong, em, s, code, a").forEach((element) => {
        if (!visibleText(element)) element.remove();
      });
    ensureFilled(next);
    placeAtStart(next);
  };

  const backspaceAtStart = () => {
    const editor = editorRef.current!;
    const selection = window.getSelection();
    if (!selection?.rangeCount) return false;
    const range = selection.getRangeAt(0);
    const block = blockAt(editor, range.startContainer);
    if (!block || !atBlockStart(block, range)) return false;
    if (/^(H[1-3]|BLOCKQUOTE|PRE)$/.test(block.nodeName)) {
      placeAtStart(convertBlock(block, "p"));
      return true;
    }
    if (block.nodeName === "LI") {
      placeAtStart(outdent(block));
      return true;
    }
    const previous = block.previousElementSibling;
    if (previous?.nodeName === "HR") {
      previous.remove();
      return true;
    }
    if (!previous && !visibleText(block) && block.nextElementSibling) {
      const next = block.nextElementSibling as HTMLElement;
      block.remove();
      placeAtStart(next);
      return true;
    }
    return false;
  };

  // The latest handlers, for the native beforeinput listener.
  const handlers = useRef({ undo, redo, run, enterKey, backspaceAtStart, record, emit, sync });
  useLayoutEffect(() => {
    handlers.current = { undo, redo, run, enterKey, backspaceAtStart, record, emit, sync };
  });
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || readOnly) return;
    const onBeforeInput = (event: InputEvent) => {
      const h = handlers.current;
      switch (event.inputType) {
        case "historyUndo":
          event.preventDefault();
          h.undo();
          return;
        case "historyRedo":
          event.preventDefault();
          h.redo();
          return;
        case "insertParagraph":
        case "insertLineBreak":
          event.preventDefault();
          h.run(() => h.enterKey(event.inputType === "insertLineBreak"));
          return;
        case "deleteContentBackward": {
          const selection = window.getSelection();
          if (!selection?.rangeCount || !selection.getRangeAt(0).collapsed) return;
          busy.current = true;
          let handled = false;
          try {
            handled = h.backspaceAtStart();
          } finally {
            busy.current = false;
          }
          if (handled) {
            event.preventDefault();
            tidy(editor);
            h.record("command");
            h.emit();
            h.sync();
          }
          return;
        }
        case "insertText": {
          // Typing into an emptied editor lands in a paragraph, never loose at the root.
          const selection = window.getSelection();
          if (!selection?.rangeCount || blockAt(editor, selection.anchorNode) || editor.querySelector("p, h1, h2, h3, li, pre, blockquote")) return;
          event.preventDefault();
          const paragraph = document.createElement("p");
          const text = document.createTextNode(event.data ?? "");
          paragraph.appendChild(text);
          editor.replaceChildren(paragraph);
          placeCaret(text, text.length);
          h.record("type");
          h.emit();
          h.sync();
          return;
        }
        case "insertFromDrop":
        case "formatUnderline":
          event.preventDefault();
          return;
      }
    };
    editor.addEventListener("beforeinput", onBeforeInput);
    return () => editor.removeEventListener("beforeinput", onBeforeInput);
  }, [readOnly]);

  const onInput = (event: FormEvent<HTMLDivElement>) => {
    if (busy.current) return;
    const editor = editorRef.current!;
    const native = event.nativeEvent as InputEvent;
    if (native.isComposing) return;
    busy.current = true;
    let converted = false;
    try {
      tidy(editor);
      if (native.inputType === "insertText") converted = shortcut(native.data);
    } finally {
      busy.current = false;
    }
    if (converted) {
      tidy(editor);
      record("command");
      setAnnounce(text.formatted);
    } else record("type", native.data === " " || native.inputType !== lastInput.current);
    lastInput.current = native.inputType;
    emit();
    sync();
  };

  const focusToolbar = () => {
    const buttons = toolbarRef.current?.querySelectorAll<HTMLButtonElement>("button");
    buttons?.[Math.min(roving, buttons.length - 1)]?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const mod = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    const digit = /^Digit(\d)$/.exec(event.code)?.[1] ?? (/^\d$/.test(event.key) ? event.key : null);
    const want = (tool: RichTextEditorTool) => tools.includes(tool);
    if (mod && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (mod && key === "y") {
      event.preventDefault();
      redo();
    } else if (mod && !event.shiftKey && !event.altKey && key === "b") {
      event.preventDefault();
      if (want("bold")) toggleMark("bold");
    } else if (mod && !event.shiftKey && !event.altKey && key === "i") {
      event.preventDefault();
      if (want("italic")) toggleMark("italic");
    } else if (mod && event.shiftKey && key === "x") {
      event.preventDefault();
      if (want("strike")) toggleMark("strike");
    } else if (mod && key === "e") {
      event.preventDefault();
      if (want("code")) toggleMark("code");
    } else if (mod && key === "k") {
      event.preventDefault();
      if (want("link")) openLink();
    } else if (mod && key === "u") {
      event.preventDefault();
    } else if (mod && event.altKey && (digit === "1" || digit === "2")) {
      event.preventDefault();
      const tool = digit === "1" ? "h1" : "h2";
      if (want(tool)) applyBlock(tool);
    } else if (mod && event.shiftKey && (digit === "7" || digit === "8" || digit === "9")) {
      event.preventDefault();
      const tool = digit === "7" ? "ol" : digit === "8" ? "ul" : "blockquote";
      if (want(tool)) applyBlock(tool);
    } else if (event.altKey && event.key === "F10") {
      event.preventDefault();
      focusToolbar();
    } else if (event.key === "Tab") {
      // Tab nests list items and indents code; anywhere else it leaves the editor as usual.
      const editor = editorRef.current!;
      const selection = window.getSelection();
      const block = selection?.rangeCount ? blockAt(editor, selection.anchorNode) : null;
      if (block?.nodeName === "LI") {
        event.preventDefault();
        run(() => {
          const offsets = readOffsets(editor);
          if (event.shiftKey) outdent(block);
          else indent(block);
          writeOffsets(editor, offsets);
        });
      } else if (block?.nodeName === "PRE" && !event.shiftKey) {
        event.preventDefault();
        run(() => {
          const range = selection!.getRangeAt(0);
          range.deleteContents();
          const spaces = document.createTextNode("  ");
          range.insertNode(spaces);
          placeCaret(spaces, 2);
          block.normalize();
        });
      }
    }
  };

  const onPaste = (event: ReactClipboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    event.preventDefault();
    const editor = editorRef.current!;
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    run(() => {
      const selection = window.getSelection();
      if (!selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const block = blockAt(editor, range.startContainer);
      const markdownish = /(^|\n)\s*(#{1,3}\s|[-*+]\s|\d+[.)]\s|>|```)|\*\*|`[^`]+`|\[[^\]]+\]\(/.test(text);
      const source = html ? richTextEditorSanitize(html) : markdownish || text.includes("\n\n") ? richTextEditorFromMarkdown(text) : "";
      const fragment = source ? parseHtml(source) : null;
      const single = fragment && fragment.children.length === 1 && fragment.firstElementChild!.nodeName === "P";
      // Plain text, code blocks and list items take the text as it is; everything else keeps its structure.
      if (!fragment || !block || block.nodeName === "PRE" || (block.nodeName === "LI" && !single)) {
        const plain = block?.nodeName === "PRE" ? text : text.replace(/\s*\n\s*/g, " ");
        const node = document.createTextNode(plain);
        range.insertNode(node);
        placeCaret(node, node.length);
        return;
      }
      if (single) {
        const nodes = Array.from(fragment.firstElementChild!.childNodes);
        const last = nodes[nodes.length - 1];
        const holder = document.createDocumentFragment();
        nodes.forEach((node) => holder.appendChild(node));
        range.insertNode(holder);
        if (last) {
          const after = document.createRange();
          after.setStartAfter(last);
          after.collapse(true);
          select(after);
        }
        return;
      }
      const tail = document.createRange();
      tail.setStart(range.startContainer, range.startOffset);
      tail.setEnd(block, block.childNodes.length);
      const restBlock = document.createElement(block.nodeName === "LI" ? "p" : block.nodeName.toLowerCase());
      restBlock.appendChild(tail.extractContents());
      const top = block.nodeName === "LI" ? block.closest("ul, ol")! : block;
      let anchor: Element = top;
      Array.from(fragment.childNodes).forEach((node) => {
        insertAfter(anchor, node);
        if (isElement(node)) anchor = node;
      });
      if (visibleText(restBlock) || restBlock.querySelector("br")) {
        insertAfter(anchor, restBlock);
        ensureFilled(restBlock);
      }
      if (!visibleText(block) && block.nodeName === "P") block.remove();
      const end = document.createRange();
      end.selectNodeContents(anchor);
      end.collapse(false);
      select(end);
    });
  };

  // The pressed states follow the selection as it moves.
  useEffect(() => {
    let frame = 0;
    const onChange = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", onChange);
    };
  }, [sync]);

  useImperativeHandle(
    actionsRef,
    () => ({
      focus: () => editorRef.current?.focus(),
      undo,
      redo,
      setMarkdown: (markdown) => {
        load(richTextEditorFromMarkdown(markdown));
        record("command");
        emit();
      },
      clear: () => {
        load("<p><br></p>");
        record("command");
        emit();
      },
    }),
    [emit, load, record, redo, undo],
  );

  /* The toolbar: one tab stop, arrows move between buttons, Escape returns to the text. */
  const onToolbarKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (face !== "format") return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    let to = -1;
    if (event.key === "ArrowRight") to = (at + 1) % buttons.length;
    else if (event.key === "ArrowLeft") to = (at - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") to = 0;
    else if (event.key === "End") to = buttons.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      reclaim();
      return;
    }
    if (to < 0) return;
    event.preventDefault();
    setRoving(to);
    buttons[to]?.focus();
  };

  const pressedOf = (tool: RichTextEditorTool) =>
    tool === "link" ? !!formats.link : tool === "bold" || tool === "italic" || tool === "strike" || tool === "code" ? formats[tool] : formats.block === tool;
  const slide = reduce ? { opacity: 0 } : { opacity: 0, x: 8 };
  const faceTransition = reduce ? { duration: 0 } : { duration: durations.fast, ease: easings.out };
  const described = [hint ? hintId : null, describedBy].filter(Boolean).join(" ") || undefined;
  const shown = tools.filter((tool) => TOOLS[tool]);
  const toolbar = !readOnly && shown.length > 0;

  // Buttons that don't fit (a phone) stay on one row that scrolls sideways. data-scrolled and data-more fade the edges
  // that hide buttons. The faces swap inside the toolbar, so it watches its children as well as its own size.
  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar) return;
    const update = () => {
      const start = Math.abs(bar.scrollLeft);
      bar.toggleAttribute("data-scrolled", start > 1);
      bar.toggleAttribute("data-more", start + bar.clientWidth < bar.scrollWidth - 1);
    };
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    const watch = () => {
      sizes?.disconnect();
      sizes?.observe(bar);
      for (const face of Array.from(bar.children)) sizes?.observe(face);
      update();
    };
    watch();
    const faces = new MutationObserver(watch);
    faces.observe(bar, { childList: true });
    bar.addEventListener("scroll", update, { passive: true });
    return () => {
      bar.removeEventListener("scroll", update);
      sizes?.disconnect();
      faces.disconnect();
    };
  }, [toolbar]);

  return (
    <div {...rest} className={`relative flex w-full min-w-0 flex-col ${className}`}>
      {label && (
        <span id={labelId} className="mb-1.5 w-fit text-body font-medium leading-5 text-ink">
          {label}
        </span>
      )}
      <div {...fieldSkin?.host} className="rounded-control bg-panel shadow-control transition-shadow has-[[data-editor]:focus-visible]:ring-2 has-[[data-editor]:focus-visible]:ring-signal has-[[data-editor]:focus-visible]:ring-offset-2 has-[[data-editor]:focus-visible]:ring-offset-page">
        {fieldSkin?.layer}
        {toolbar && (
          <div className="border-b border-line-soft">
            <div
              ref={toolbarRef}
              role="toolbar"
              aria-label={text.formatting}
              aria-controls={editorId}
              onKeyDown={onToolbarKey}
              className="flex min-h-10 items-center gap-0.5 overflow-x-auto overscroll-x-contain scroll-px-6 px-1.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [--fade-end:0px] [--fade-start:0px] data-more:[--fade-end:1.5rem] data-scrolled:[--fade-start:1.5rem] [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-start),#000_calc(100%_-_var(--fade-end)),transparent)]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {face === "format" ? (
                  <motion.div
                    key="format"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: faceTransition }}
                    transition={faceTransition}
                    className="flex shrink-0 items-center gap-0.5"
                  >
                    {shown.map((tool, index) => {
                      const spec = TOOLS[tool];
                      const divider = index > 0 && TOOLS[shown[index - 1]!].group !== spec.group;
                      const pressed = pressedOf(tool);
                      return (
                        <span key={tool} className="flex items-center gap-0.5">
                          {divider && <span aria-hidden className="mx-1 h-5 w-px bg-line-soft" />}
                          <Tooltip content={tool === "link" && formats.link ? text.editLink : text[tool]} shortcut={spec.keys.map((k) => keyLabel(k, mac, text))} side="top">
                            <button
                              type="button"
                              aria-label={tool === "link" && formats.link ? text.editLink : text[tool]}
                              aria-pressed={pressed}
                              aria-keyshortcuts={spec.aria}
                              tabIndex={index === Math.min(roving, shown.length - 1) ? 0 : -1}
                              onMouseDown={keepSelection}
                              onFocus={() => setRoving(index)}
                              onClick={(event) => {
                                press(tool);
                                // A key press keeps focus on the button, so the toolbar stays where the keyboard left it.
                                if (event.detail === 0 && tool !== "link") requestAnimationFrame(() => toolbarRef.current?.querySelectorAll<HTMLButtonElement>("button")[index]?.focus());
                              }}
                              className={toolButton}
                            >
                              {spec.icon}
                            </button>
                          </Tooltip>
                        </span>
                      );
                    })}
                  </motion.div>
                ) : (
                  <motion.form
                    key="link"
                    initial={slide}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, transition: faceTransition }}
                    transition={faceTransition}
                    onSubmit={(event) => {
                      event.preventDefault();
                      applyLink();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-1"
                  >
                    <button type="button" aria-label={text.backToFormatting} onClick={() => closeLink()} className={toolButton}>
                      <ArrowLeft strokeWidth={1.75} />
                    </button>
                    <input
                      ref={linkInputRef}
                      value={linkDraft}
                      onChange={(event) => setLinkDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault();
                          event.stopPropagation();
                          closeLink();
                        }
                      }}
                      placeholder={text.linkPlaceholder}
                      aria-label={text.linkAddress}
                      inputMode="url"
                      autoComplete="off"
                      spellCheck={false}
                      className="h-7 min-w-0 flex-1 rounded-control-xs bg-inset px-2 text-label leading-5 text-ink outline-none placeholder:text-ink-faint focus-visible:ring-2 focus-visible:ring-signal"
                    />
                    {formats.link && (
                      <button type="button" aria-label={text.removeLink} onClick={() => applyLink(true)} className={toolButton}>
                        <Unlink strokeWidth={1.75} />
                      </button>
                    )}
                    <button type="submit" aria-label={text.applyLink} className={`${toolButton} text-ink`}>
                      <Check strokeWidth={2} />
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
        <div
          ref={editorRef}
          id={editorId}
          data-editor=""
          contentEditable={!readOnly}
          suppressContentEditableWarning
          tabIndex={0}
          role="textbox"
          aria-multiline="true"
          aria-label={label ? undefined : (ariaLabel ?? text.editor)}
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={described}
          aria-readonly={readOnly || undefined}
          aria-required={required || undefined}
          data-empty={empty || undefined}
          data-placeholder={placeholder}
          spellCheck
          onInput={onInput}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onDrop={(event) => event.preventDefault()}
          onBlur={() => sync()}
          onCompositionEnd={() => {
            record("type", true);
            emit();
          }}
          style={{ minHeight: minRows * 24 + 20 }}
          className="relative cursor-text [overflow-wrap:anywhere] px-3 py-2.5 text-body leading-6 text-ink outline-none data-empty:before:pointer-events-none data-empty:before:absolute data-empty:before:text-ink-faint data-empty:before:content-[attr(data-placeholder)] [&_a]:text-signal-ink [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-s-2 [&_blockquote]:border-line [&_blockquote]:ps-3 [&_blockquote]:text-ink-muted [&_code]:rounded-mini [&_code]:bg-tint [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-label [&_h1]:text-title [&_h1]:font-semibold [&_h1]:leading-7 [&_h2]:text-title-sm [&_h2]:font-semibold [&_h2]:leading-7 [&_h3]:text-body-lg [&_h3]:font-semibold [&_hr]:my-3 [&_hr]:border-line-soft [&_li]:ps-1 [&_ol]:list-decimal [&_ol]:ps-5 [&_pre]:overflow-x-auto [&_pre]:rounded-control-sm [&_pre]:bg-inset [&_pre]:px-3 [&_pre]:py-2 [&_pre]:font-mono [&_pre]:text-label [&_pre]:whitespace-pre [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul]:list-disc [&_ul]:ps-5 [&>*+*]:mt-2"
        />
      </div>
      {hint && (
        <p id={hintId} className="pt-1.5 text-label leading-5 text-ink-muted">
          {hint}
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
      <FormValue name={name} form={form} value={posted} required={required} onMissing={() => editorRef.current?.focus()} />
    </div>
  );
}

