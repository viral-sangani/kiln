/*
 * The styles a finished page needs to paint, taken out of the site's stylesheets, so the page can carry them itself:
 * on a phone the first paint then waits for one request instead of two. The full stylesheets still follow, at the end
 * of the page, for everything that appears once it is live.
 *
 * A rule stays unless it names a class the page's HTML doesn't have. What it can't tell (states, attributes, what
 * :not() or :where() hold) counts as a match, so a page may carry a rule too many but never misses one.
 */
import postcss from "postcss";

/** Classes the page's script may set before the first paint (index.html). */
const BEFORE_PAINT = ["dark"];

/** A selector without its attributes and without what its pseudo-classes hold: `.a[b=".c"]:not(.d)` becomes `.a:not`. */
function bare(selector) {
  let out = "";
  let depth = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    if (char === "\\") {
      if (!depth) out += char + (selector[i + 1] ?? "");
      i++;
    } else if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (!depth) out += char;
  }
  return out;
}

const unescapeCss = (name) => name.replace(/\\([0-9a-f]{1,6})\s?|\\(.)/gi, (_, hex, char) => (hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : char));
const classesIn = (selector) => [...bare(selector).matchAll(/\.((?:\\[0-9a-f]{1,6}\s?|\\.|[\w-]|[^\x00-\x7f])+)/gi)].map((match) => unescapeCss(match[1]));

const unescapeHtml = (text) => text.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
function classesOf(html) {
  const found = new Set(BEFORE_PAINT);
  for (const [, value] of html.matchAll(/\sclass="([^"]*)"/g)) for (const name of unescapeHtml(value).split(/\s+/)) if (name) found.add(name);
  return found;
}

/** A stylesheet, read once: `for(html)` gives the part of it that page can use. */
export function pageCss(css) {
  const read = (node) => {
    if (node.type === "rule") return { text: node.toString(), needs: node.selectors.map(classesIn) };
    if (node.type !== "atrule") return null; // Comments.
    if (node.name === "keyframes") return { text: node.toString(), keyframes: node.params };
    if (node.name === "property") return { text: node.toString(), property: node.params };
    const holdsRules = node.nodes?.some((child) => child.type === "rule" || child.type === "atrule");
    if (!holdsRules) return { text: node.nodes ? node.toString() : `${node.toString()};` };
    return { open: `@${node.name} ${node.params}{`, inside: node.nodes.map(read).filter(Boolean) };
  };
  const sheet = postcss.parse(css).nodes.map(read).filter(Boolean);

  const keep = (nodes, classes) =>
    nodes
      .map((node) => {
        if (node.inside) {
          const inside = keep(node.inside, classes);
          return inside && `${node.open}${inside}}`;
        }
        if (node.keyframes || node.property) return `\u0000${node.keyframes ?? node.property}\u0000${node.text}\u0001`;
        return !node.needs || node.needs.some((names) => names.every((name) => classes.has(name))) ? node.text : "";
      })
      .join("");

  return {
    for(html) {
      const kept = keep(sheet, classesOf(html));
      // Animations and registered properties, only those a kept rule mentions.
      const rules = kept.replace(/\u0000[^\u0000]*\u0000[^\u0001]*\u0001/g, "");
      return kept.replace(/\u0000([^\u0000]*)\u0000([^\u0001]*)\u0001/g, (_, name, text) => (rules.includes(name) ? text : ""));
    },
  };
}
