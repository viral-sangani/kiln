# Citations

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

Numbered source markers for an AI answer that preview their source, with the list of sources underneath.

```tsx
import { CitationsFavicon, CitationsMarker, CitationsStack, Citations } from "@kiln/ui/glass";
```

Search words: sources, references, footnotes, inline citation, grounding, attribution, link preview, RAG.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Citations, CitationsMarker, type CitationsSource } from "@kiln/ui/glass";
import { useId } from "react";

/* Citations: an answer with numbered sources. Hover or focus a marker to preview its source; following one opens the
   list below and lights up that source. */
const HEAT_PUMP_SOURCES: CitationsSource[] = [
  {
    id: "cold",
    title: "How heat pumps cope with cold winters",
    url: "https://homeenergy.example/heat-pumps/cold-climates",
    excerpt: "Cold-climate models keep most of their output down to −15 °C, though they draw more power as the air gets colder.",
  },
  {
    id: "backup",
    title: "Backup heat: when it switches on and why",
    url: "https://northbuild.example/guides/backup-heat",
    excerpt: "Most systems bring in a resistance heater below about −25 °C, or when the house falls behind its set point.",
  },
  {
    id: "sealing",
    title: "Seal the drafts before you change the heating",
    url: "https://retrofit-notes.example/air-sealing",
    excerpt: "Sealing gaps around windows and the attic hatch cut backup heating hours by a third in our test homes.",
  },
];

export default function CitationsDemo() {
  // The markers link to rows in the list, so the two share an id prefix.
  const prefix = useId();
  const [cold, backup, sealing] = HEAT_PUMP_SOURCES;
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <p className="text-body leading-6 text-ink">
        Yes. A heat pump keeps a home warm at −15 °C, though it uses more power as the air gets colder.
        <CitationsMarker index={1} source={cold} idPrefix={prefix} /> Most models switch on a backup heater below about −25 °C,
        <CitationsMarker index={2} source={backup} idPrefix={prefix} /> and sealing drafts first means that happens less often.
        <CitationsMarker index={3} source={sealing} idPrefix={prefix} />
      </p>
      <Citations sources={HEAT_PUMP_SOURCES} idPrefix={prefix} />
    </div>
  );
}
```

## API

### CitationsFavicon

The source's mark: its icon, its favicon, or (when that is missing or broken) a tile with its first letter.

`CitationsFavicon(props: { source: CitationsSource; size?: 16 | 20 | 24; className?: string })`. Defaults: `size = 20`, `className = ""`.

### CitationsMarker

An inline, numbered citation. Hover or focus shows the source; pressing it jumps to the source's row (or opens the source).

`CitationsMarker(props: CitationsMarkerProps)`. Defaults: `placement = "top"`, `delay = 150`, `newTabLabel = "opens in a new tab"`, `className = ""`.

```ts
export interface CitationsMarkerProps extends Omit<ComponentProps<"a">, "children" | "href"> {
  /** The number shown, e.g. 2. */
  index: number;
  /** The source it points at; its title, site and excerpt fill the preview. */
  source: CitationsSource;
  /** The `idPrefix` of the `Citations` list below the answer: the marker then jumps to its row. Without it the marker links to the source. */
  idPrefix?: string;
  /** Names the marker, e.g. "Source 2". Keep the number in it, so voice control users can say what they see. */
  label?: string;
  /** Which side the preview prefers; it flips when there is no room. */
  placement?: "top" | "bottom";
  /** Milliseconds of hover before the preview shows. */
  delay?: number;
  /** Read after a marker that opens a new tab. */
  newTabLabel?: string;
}
```

### CitationsStack

The favicons of the first few sources, overlapping: a hint of where an answer comes from.

`CitationsStack(props: { sources: CitationsSource[]; limit?: number; className?: string })`. Defaults: `limit = 3`, `className = ""`.

### Citations

The numbered sources under an answer, folded behind a "Sources" toggle. Markers with the same `idPrefix` open it at their row.

`Citations(props: CitationsProps)`. Defaults: `title = "Sources"`, `defaultOpen = false`, `newTabLabel = "opens in a new tab"`, `className = ""`.

```ts
export interface CitationsProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The sources in order; they are numbered from 1. */
  sources: CitationsSource[];
  /** The toggle's text, e.g. "Sources" or "References". */
  title?: string;
  /** Whether the list is open (controlled). */
  open?: boolean;
  /** Whether the list starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the list opens or closes, also when a marker opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Ties markers to this list: pass the same value to each `CitationsMarker`, e.g. "answer-12". */
  idPrefix?: string;
  /** Read after a link that opens a new tab. */
  newTabLabel?: string;
}
```

### Types

```ts
export interface CitationsSource {
  /** A stable key; markers find their row by it. */
  id: string;
  /** The page or document title, e.g. "Refund policy · Help center". */
  title: string;
  /** Where it lives. Rows link there, in a new tab. */
  url?: string;
  /** The site, e.g. "help.example.com". Default: the url's host. */
  domain?: string;
  /** A favicon image URL. Without one, or if it fails to load, a letter tile stands in. */
  favicon?: string;
  /** A sentence from the source, shown in the marker's preview. */
  excerpt?: string;
  /** A 16 px icon in place of the favicon, e.g. `<FileText />` for an uploaded document. */
  icon?: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/citations.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-chat/citations` in the playground.
