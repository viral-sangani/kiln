# Bounce nav

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

A short vertical list of sections whose small dot hops along an arc to the current one, for a sidebar with a handful of places.

```tsx
import { BounceNav } from "@kilnui/react/glass";
```

Search words: sidebar nav, side navigation, vertical nav, nav indicator, menu list, active dot.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { BounceNav, type BounceNavItem } from "@kilnui/react/glass";
import { Archive, FileSignature, Images, Inbox, Landmark, Wrench } from "lucide-react";

/* Bounce nav: the sections of a photo archive's back office. The dot hops along an arc to the one you pick. */
const SECTIONS: BounceNavItem[] = [
  { id: "inbox", label: "New arrivals", icon: <Inbox /> },
  { id: "collection", label: "Collection", icon: <Images /> },
  { id: "loans", label: "Loans", icon: <Landmark /> },
  { id: "conservation", label: "Conservation", icon: <Wrench /> },
  { id: "rights", label: "Rights requests", icon: <FileSignature /> },
  { id: "deaccession", label: "Deaccessions", icon: <Archive />, disabled: true },
];

const SUMMARY: Record<string, { heading: string; line: string }> = {
  inbox: { heading: "14 new arrivals", line: "The Okoro bequest: glass negatives waiting to be numbered." },
  collection: { heading: "38,412 photographs", line: "1,906 still need a caption; 212 were scanned this week." },
  loans: { heading: "3 loans out", line: "Harbour Lives returns from the Maritime Museum on 14 March." },
  conservation: { heading: "6 in treatment", line: "Plate 1912-041 is drying after its silver mirroring was cleaned." },
  rights: { heading: "9 requests", line: "A publisher asks to reproduce Mill Street in Snow on a book cover." },
};

export default function BounceNavDemo() {
  const [section, setSection] = useState("collection");
  const now = SUMMARY[section] ?? SUMMARY.collection!;
  return (
    <div className="flex w-full max-w-lg flex-col gap-4 rounded-panel bg-panel p-3 shadow-resting sm:flex-row sm:gap-5">
      <BounceNav aria-label="Archive" items={SECTIONS} value={section} onValueChange={setSection} className="shrink-0 sm:w-48" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 border-t border-line-soft px-1 pt-3 sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0">
        <p className="text-title-sm font-semibold text-ink">{now.heading}</p>
        <p className="text-body text-ink-muted">{now.line}</p>
      </div>
    </div>
  );
}
```

## API

### BounceNav

A column of links or buttons with a small dot that hops along an arc to the current one.

`BounceNav(props: BounceNavProps)`. Defaults: `"aria-label" = "Sidebar navigation"`, `className = ""`.

```ts
export interface BounceNavProps extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  /** The rows, in order. */
  items: BounceNavItem[];
  /** The current row's id, when you control it, e.g. from the router. */
  value?: string;
  /** The current row at first when uncontrolled. Default: the first item. */
  defaultValue?: string;
  /** Called with the id when a row is picked. */
  onValueChange?: (id: string) => void;
  /** Names the navigation. Default "Sidebar navigation". */
  "aria-label"?: string;
}
```

### Types

```ts
export interface BounceNavItem {
  /** Unique key, used as the value, e.g. "inbox". */
  id: string;
  /** The row's text, e.g. "Inbox". */
  label: ReactNode;
  /** Renders a link to this address instead of a button, e.g. "/inbox". */
  href?: string;
  /** A 16 px glyph before the label, e.g. `<Inbox />`. */
  icon?: ReactNode;
  /** Dims the row and stops it being picked. */
  disabled?: boolean;
  /** Where the link opens, e.g. "_blank". Only with `href`. */
  target?: "_blank" | "_self" | "_parent" | "_top";
  /** Link rel. Default "noreferrer noopener" with a "_blank" target. */
  rel?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/bounce-nav. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/bounce-nav.tsx`.
