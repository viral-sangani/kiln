# Citations

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

Numbered source markers for an AI answer that preview their source, with the list of sources underneath.

```tsx
import { CitationsFavicon, CitationsMarker, CitationsStack, Citations } from "@kilnui/react/glass";
```

Search words: sources, references, footnotes, inline citation, grounding, attribution, link preview, RAG.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Citations, CitationsMarker, type CitationsSource } from "@kilnui/react/glass";
import { useId } from "react";

/* A research assistant's answer about bees with numbered sources. Hover or focus a marker to preview its source;
   following one opens the list below and lights up that source. */
const BEE_SOURCES: CitationsSource[] = [
  {
    id: "waggle",
    title: "Reading the waggle dance: direction and distance",
    url: "https://pollinator-notes.example/behaviour/waggle-dance",
    excerpt: "The angle of the waggle run from vertical matches the angle of the food source from the sun; each second of waggling stands for roughly a kilometre.",
  },
  {
    id: "round",
    title: "Round dances for flowers close to the hive",
    url: "https://apiary-handbook.example/communication/round-dance",
    excerpt: "For sources within about 50 metres, foragers circle without a clear waggle run, which recruits nestmates to search nearby.",
  },
  {
    id: "scent",
    title: "Scent and taste in forager recruitment",
    url: "https://bee-lab.example/papers/recruitment-odour",
    excerpt: "Recruits also learn the scent of the flowers from the dancer's body and from nectar she shares, which narrows their search.",
  },
];

export default function CitationsDemo() {
  // The markers link to rows in the list, so the two share an id prefix.
  const prefix = useId();
  const [waggle, round, scent] = BEE_SOURCES;
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <p className="text-body leading-6 text-ink">
        A forager tells her sisters where food is with a dance on the comb: the angle of her waggle run points the way
        relative to the sun, and its length gives the distance.
        <CitationsMarker index={1} source={waggle} idPrefix={prefix} /> For flowers very close to the hive she circles instead,
        <CitationsMarker index={2} source={round} idPrefix={prefix} /> and the scent she carries tells them what to look for.
        <CitationsMarker index={3} source={scent} idPrefix={prefix} />
      </p>
      <Citations sources={BEE_SOURCES} idPrefix={prefix} />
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

`CitationsMarker(props: CitationsMarkerProps)`. Defaults: `side = "top"`, `delay = 150`, `className = ""`.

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
  side?: "top" | "bottom";
  /** Milliseconds of hover before the preview shows. */
  delay?: number;
  /** Replaces the words it says itself, e.g. `{ source: "Quelle {index}" }`. */
  labels?: Partial<CitationsLabels>;
}
```

### CitationsStack

The favicons of the first few sources, overlapping: a hint of where an answer comes from.

`CitationsStack(props: { sources: CitationsSource[]; limit?: number; className?: string })`. Defaults: `limit = 3`, `className = ""`.

### Citations

The numbered sources under an answer, folded behind a "Sources" toggle. Markers with the same `idPrefix` open it at their row.

`Citations(props: CitationsProps)`. Defaults: `title = "Sources"`, `defaultOpen = false`, `className = ""`.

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
  /** Replaces the words it says itself, e.g. `{ newTab: "öffnet in einem neuen Tab" }`. */
  labels?: Partial<CitationsLabels>;
}
```

### Also exported

```ts
/** Words the sources list and its markers say themselves. `{index}` is filled in. */
const citationsLabels = {
  /** Names a source with no `label`, and a row with no site. */
  source: "Source {index}",
  /** Read after a link that opens a new tab. */
  newTab: "opens in a new tab",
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

export type CitationsLabels = typeof citationsLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/citations. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/citations.tsx`.
