/*
 * Stands in for tailwind-merge's twMerge (beUI's lib/utils.ts cn): when two classes set the same thing under the same
 * variants, the later one wins and the earlier one is dropped, so a caller's className overrides a component's
 * default as it does on beui.dev. It knows the utility groups beUI's components use, not every Tailwind utility;
 * classes it cannot place are kept, as tailwind-merge does.
 */

const SIZES = "(?:none|2xs|xs|sm|md|lg|xl|[2-9]xl|base|full)";
const isLength = (v: string) => /^\[(?:length:)?[\d.]+(?:px|r?em|%|vh|vw|svh|dvh|ch|ex)?\]$|^\((?:length):/.test(v) || /^\d+(?:\.\d+)?(?:px)?$/.test(v);
const isColorArbitrary = (v: string) => /^\[(?:color:|#|rgb|hsl|oklch|oklab|lab|lch|color-mix|var\(--color)|^\(color:/.test(v);

/* Groups a class's base utility conflicts with, beyond its own. */
const OVERRIDES: Record<string, string[]> = {
  p: ["px", "py", "pt", "pr", "pb", "pl", "ps", "pe"],
  px: ["pl", "pr", "ps", "pe"],
  py: ["pt", "pb"],
  m: ["mx", "my", "mt", "mr", "mb", "ml", "ms", "me"],
  mx: ["ml", "mr", "ms", "me"],
  my: ["mt", "mb"],
  gap: ["gap-x", "gap-y"],
  size: ["w", "h"],
  inset: ["inset-x", "inset-y", "top", "right", "bottom", "left", "start", "end"],
  "inset-x": ["left", "right", "start", "end"],
  "inset-y": ["top", "bottom"],
  rounded: ["rounded-s", "rounded-e", "rounded-t", "rounded-r", "rounded-b", "rounded-l", "rounded-ss", "rounded-se", "rounded-ee", "rounded-es", "rounded-tl", "rounded-tr", "rounded-br", "rounded-bl"],
  "rounded-t": ["rounded-tl", "rounded-tr"],
  "rounded-b": ["rounded-bl", "rounded-br"],
  "rounded-l": ["rounded-tl", "rounded-bl"],
  "rounded-r": ["rounded-tr", "rounded-br"],
  "border-w": ["border-w-x", "border-w-y", "border-w-t", "border-w-r", "border-w-b", "border-w-l", "border-w-s", "border-w-e"],
  "border-w-x": ["border-w-l", "border-w-r"],
  "border-w-y": ["border-w-t", "border-w-b"],
  "border-color": ["border-color-x", "border-color-y", "border-color-t", "border-color-r", "border-color-b", "border-color-l"],
  overflow: ["overflow-x", "overflow-y"],
  scale: ["scale-x", "scale-y"],
  "text-size": ["leading"],
};

function group(base: string): string | null {
  let m: RegExpMatchArray | null;
  if (/^\[[\w-]+:/.test(base)) return `arb-${base.slice(1, base.indexOf(":"))}`;
  if (/^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|table|table-row|table-cell|flow-root|list-item|hidden)$/.test(base)) return "display";
  if (/^(static|fixed|absolute|relative|sticky)$/.test(base)) return "position";
  if (/^(visible|invisible|collapse)$/.test(base)) return "visibility";
  if (/^(uppercase|lowercase|capitalize|normal-case)$/.test(base)) return "text-transform";
  if (/^(underline|overline|line-through|no-underline)$/.test(base)) return "decoration-line";
  if (/^(italic|not-italic)$/.test(base)) return "font-style";
  if (/^(truncate|text-ellipsis|text-clip)$/.test(base)) return "text-overflow";
  if (/^(sr-only|not-sr-only)$/.test(base)) return "sr";
  if ((m = base.match(/^(overflow(?:-[xy])?)-/))) return m[1];
  if ((m = base.match(/^(p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy]|size|min-w|min-h|max-w|max-h|w|h|inset(?:-[xy])?|top|right|bottom|left|start|end|z|order|opacity|basis|grow|shrink|grid-cols|grid-rows|col-span|col-start|col-end|row-span|row-start|row-end|leading|tracking|whitespace|cursor|pointer-events|select|duration|ease|delay|animate|origin|scale(?:-[xy])?|rotate|translate-[xy]|skew-[xy]|blur|backdrop-blur|brightness|saturate|aspect|line-clamp|will-change|mix-blend|object|inset-ring|divide-[xy]|content|items|self|justify-items|justify-self|justify|place-content|place-items|place-self|auto-cols|auto-rows|grid-flow|list|break|hyphens|touch|resize|snap|scroll-m[xytrblse]?|scroll-p[xytrblse]?|columns|isolation|transform|backface|perspective|mask|clip|fill|stroke)-/))) {
    const prefix = m[1];
    if (prefix === "object") return /^object-(contain|cover|fill|none|scale-down)$/.test(base) ? "object-fit" : "object-position";
    if (prefix === "fill") return "fill";
    if (prefix === "stroke") return /^stroke-(\d+|\[(length:)?\d)/.test(base) ? "stroke-w" : "stroke-color";
    if (prefix === "content" && !/^content-(center|start|end|between|around|evenly|baseline|stretch|normal)$/.test(base)) return "content-value";
    return prefix;
  }
  if (base === "grow" || base === "shrink") return base;
  if (/^flex-(row|col|row-reverse|col-reverse)$/.test(base)) return "flex-direction";
  if (/^flex-(wrap|nowrap|wrap-reverse)$/.test(base)) return "flex-wrap";
  if (/^flex-/.test(base)) return "flex";
  if (/^transition(-\w+)?$/.test(base)) return "transition";
  if ((m = base.match(/^rounded(?:-(s|e|t|r|b|l|ss|se|ee|es|tl|tr|br|bl))?(?:-(.+))?$/))) return m[1] ? `rounded-${m[1]}` : "rounded";
  if ((m = base.match(/^border(?:-([xytrblse]))?(?:-(.+))?$/))) {
    const [, side, value] = m;
    if (value && /^(solid|dashed|dotted|double|hidden|none)$/.test(value)) return "border-style";
    if (!value || isLength(value) || /^\d+$/.test(value)) return side ? `border-w-${side}` : "border-w";
    return side ? `border-color-${side}` : "border-color";
  }
  if ((m = base.match(/^bg-(.+)$/))) {
    const v = m[1];
    if (/^(fixed|local|scroll)$/.test(v)) return "bg-attachment";
    if (/^(clip|origin)-/.test(v)) return `bg-${v.split("-")[0]}`;
    if (/^(no-repeat|repeat.*)$/.test(v)) return "bg-repeat";
    if (/^(auto|cover|contain)$/.test(v) || /^\[(length|size):/.test(v)) return "bg-size";
    if (/^(center|top|bottom|left|right|top-left|top-right|bottom-left|bottom-right)$/.test(v) || /^\[position:/.test(v)) return "bg-position";
    if (/^(none|linear|radial|conic|gradient-to|brand-bg)/.test(v) || /^\[(image:|url\(|linear-gradient|radial-gradient|conic-gradient)/.test(v)) return "bg-image";
    return "bg-color";
  }
  if ((m = base.match(/^text-(.+)$/))) {
    const v = m[1].split("/")[0];
    if (new RegExp(`^${SIZES}$`).test(v) || isLength(v)) return "text-size";
    if (/^(left|center|right|justify|start|end)$/.test(v)) return "text-align";
    if (/^(wrap|nowrap|balance|pretty)$/.test(v)) return "text-wrap";
    return "text-color";
  }
  if ((m = base.match(/^font-(.+)$/))) return /^(thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\d+|\[\d+\])$/.test(m[1]) ? "font-weight" : "font-family";
  if ((m = base.match(/^(shadow|inset-shadow|drop-shadow|text-shadow)(?:-(.+))?$/))) {
    const v = m[2];
    if (!v || new RegExp(`^(${SIZES}|inner)$`).test(v) || (v.startsWith("[") && !isColorArbitrary(v))) return `${m[1]}-size`;
    return `${m[1]}-color`;
  }
  if ((m = base.match(/^(ring|ring-offset|outline-offset|outline)(?:-(.+))?$/))) {
    const v = m[2];
    if (m[1] === "outline" && v && /^(none|hidden|solid|dashed|dotted|double)$/.test(v)) return "outline-style";
    if (m[1] === "ring" && v === "inset") return "ring-inset";
    if (!v || /^\d+$/.test(v) || isLength(v)) return `${m[1]}-w`;
    return `${m[1]}-color`;
  }
  if ((m = base.match(/^(from|via|to)-(.+)$/))) return /%$/.test(m[2]) ? `${m[1]}-position` : `${m[1]}-color`;
  if ((m = base.match(/^(decoration|caret|accent|placeholder|divide)-(.+)$/))) return /^\d+$/.test(m[2]) ? `${m[1]}-w` : `${m[1]}-color`;
  return null;
}

/* Splits "md:hover:!-mt-2" into its variants and base, ignoring colons inside brackets and parentheses. */
function parse(cls: string) {
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < cls.length; i++) {
    const c = cls[i];
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth--;
    else if (c === ":" && depth === 0) {
      parts.push(cls.slice(start, i));
      start = i + 1;
    }
  }
  let base = cls.slice(start);
  const important = base.startsWith("!") || base.endsWith("!");
  base = base.replace(/^!|!$/g, "").replace(/^-/, "");
  return { variants: parts.sort().join(":"), important, base };
}

export function twMerge(...inputs: (string | undefined | null | false)[]): string {
  const classes = inputs.filter(Boolean).join(" ").trim().split(/\s+/).filter(Boolean);
  const claimed = new Set<string>();
  const kept: string[] = [];
  for (let i = classes.length - 1; i >= 0; i--) {
    const cls = classes[i];
    const { variants, important, base } = parse(cls);
    const g = group(base);
    const scope = `${variants}|${important ? "!" : ""}|`;
    const key = scope + (g ?? `exact:${base}`);
    if (claimed.has(key)) continue;
    claimed.add(key);
    if (g) for (const other of OVERRIDES[g] ?? []) claimed.add(scope + other);
    kept.push(cls);
  }
  return kept.reverse().join(" ");
}

export default twMerge;
