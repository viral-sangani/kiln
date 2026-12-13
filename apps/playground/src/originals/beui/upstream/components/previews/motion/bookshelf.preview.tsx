// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/motion/bookshelf.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { Bookshelf, type BookshelfBook } from "../../motion/bookshelf";
import { Switch } from "../../motion/switch";

const BOOKS: BookshelfBook[] = [
  { id: "walden", title: "Walden", author: "Henry David Thoreau", color: "#5b6248", thickness: 38 },
  { id: "meditations", title: "Meditations", author: "Marcus Aurelius", color: "#2f3a4a", thickness: 34 },
  { id: "art-of-war", title: "The Art of War", author: "Sun Tzu", color: "#b5452f", thickness: 28 },
  { id: "middlemarch", title: "Middlemarch", author: "George Eliot", color: "#e3d7b8", thickness: 52 },
  { id: "moby-dick", title: "Moby-Dick", author: "Herman Melville", color: "#1f4e79", thickness: 48 },
  { id: "frankenstein", title: "Frankenstein", author: "Mary Shelley", color: "#3b3b3b", thickness: 36 },
  { id: "the-prince", title: "The Prince", author: "Niccolò Machiavelli", color: "#d9a93f", thickness: 30 },
  { id: "leaves-of-grass", title: "Leaves of Grass", author: "Walt Whitman", color: "#3f6b4f", thickness: 42 },
  { id: "on-liberty", title: "On Liberty", author: "John Stuart Mill", color: "#8a8174", thickness: 32 },
  { id: "the-odyssey", title: "The Odyssey", author: "Homer", color: "#7a3b2e", thickness: 46 },
];

export function BookshelfPreview() {
  const [sound, setSound] = useState(true);

  return (
    <div className="flex w-full flex-col items-center gap-3 p-6">
      <Bookshelf
        books={BOOKS}
        defaultValue="middlemarch"
        sound={sound}
        className="w-full"
      />
      <p className="text-xs text-muted-foreground">
        Click a book to pull it out. Arrow keys browse the shelf.
      </p>
      <Switch
        checked={sound}
        onCheckedChange={setSound}
        label="Sound"
        className="origin-center scale-[0.85] [&_label]:text-sm"
      />
    </div>
  );
}
