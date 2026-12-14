# Bookshelf

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A row of book spines where picking one slides it off the shelf and turns it to show its cover.

```tsx
import { Bookshelf } from "@kiln/ui/glass";
```

Search words: books, reading list, library, spines, 3d, covers.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Bookshelf, type BookshelfBook } from "@kiln/ui/glass";
import { useState } from "react";

/* Bookshelf: a reading list. Pick a spine to pull the book out and see its cover. */
const BOOKS: BookshelfBook[] = [
  { id: "harbour", title: "The Quiet Harbour", author: "Mara Ellison", tone: "night" },
  { id: "cedar", title: "Salt and Cedar", author: "Tomas Rydell", tone: "signal", thickness: 36 },
  { id: "fog", title: "A Field Guide to Fog", author: "Ines Okafor", tone: "paper", thickness: 44 },
  { id: "machines", title: "Small Machines", author: "June Halvorsen", tone: "ai", thickness: 32 },
  { id: "lighthouse", title: "Notes from the Lighthouse", author: "Arlo Benn", tone: "ink", thickness: 46 },
  { id: "round", title: "The Long Way Round", author: "Priya Castell", tone: "stone" },
  { id: "orchard", title: "Winter Orchard", author: "Hana Moreau", tone: "night", thickness: 34 },
];

export default function BookshelfDemo() {
  const [open, setOpen] = useState<string | null>(null);
  const book = BOOKS.find((b) => b.id === open);
  return (
    <div className="flex w-full flex-col gap-2">
      <Bookshelf label="Reading list" books={BOOKS} value={open} onValueChange={setOpen} height={260} />
      <p className="text-center text-label text-ink-muted">{book ? `Reading: ${book.title}` : "Pick a book from the shelf."}</p>
    </div>
  );
}
```

## API

### Bookshelf

A row of book spines. Pick one and it slides off the shelf and turns to show its cover while its neighbours make
room; pick it again, press Escape or pick another to put it back. Arrow keys move along the shelf, and with a book
open they pull out the next one. A shelf wider than its column can be swiped sideways.

`Bookshelf(props: BookshelfProps)`. Defaults: `defaultValue = null`, `height = 300`, `coverRatio = 0.68`, `gap = 3`, `openGap = 16`, `tilt = true`, `label = "Bookshelf"`, `className = ""`.

```ts
export interface BookshelfProps extends NativeDiv {
  /** The books, left to right. */
  books: BookshelfBook[];
  /** The open book's id, or null. Controlled. */
  value?: string | null;
  /** The book open at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with a book's id when it comes out, and with null when it goes back. */
  onValueChange?: (id: string | null) => void;
  /** Book height in px; the shelf scales down to fit a narrow column. */
  height?: number;
  /** Cover width as a share of the height, e.g. 0.68. */
  coverRatio?: number;
  /** Room between closed books, in px. */
  gap?: number;
  /** Extra room either side of the open book, in px. */
  openGap?: number;
  /** Leans the open cover toward the mouse. Mouse only, and off with reduced motion. */
  tilt?: boolean;
  /** Names the shelf for screen readers, e.g. "Reading list". */
  label?: string;
}
```

### Types

```ts
export type BookshelfTone = "paper" | "stone" | "ink" | "night" | "signal" | "ai";

export interface BookshelfBook {
  /** Unique key, also the open `value`. */
  id: string;
  /** Printed on the spine and the cover, and the book's accessible name, e.g. "The Quiet Harbour". */
  title: string;
  /** Printed on the spine and the cover and added to the accessible name. */
  author?: string;
  /** The cloth: a pair of Liquid Glass tokens whose text contrast is checked in Light and Dark. */
  tone?: BookshelfTone;
  /** A cloth colour of your own instead of `tone`, any CSS colour. Pair it with `textColor`; you own its contrast. */
  color?: string;
  /** The text colour on `color`. */
  textColor?: string;
  /** A front cover image. Without one the cover is typeset from the title and author. */
  coverImage?: string;
  /** Spine width in px. */
  thickness?: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/bookshelf.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/bookshelf` in the playground.
