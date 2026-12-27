"use client";

import { Bookshelf, type BookshelfBook } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Bookshelf: a reading list. Pick a spine to pull the book out and see its cover. */
const BOOKS: BookshelfBook[] = [
  { id: "harbour", title: "The Quiet Harbour", author: "Mara Ellison", tone: "night" },
  { id: "cedar", title: "Salt and Cedar", author: "Tomas Rydell", tone: "signal", thickness: 36 },
  { id: "fog", title: "A Field Guide to Fog", author: "Ines Okafor", tone: "paper", thickness: 44 },
  { id: "machines", title: "Small Machines", author: "June Halvorsen", tone: "clay", thickness: 32 },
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
