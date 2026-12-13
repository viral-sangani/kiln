// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/text-morph.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { TextMorph } from "../../motion/text-morph";
import { useAutoplay } from "./autoplay";

// Pairs that share letters, so the morph has something to keep.
const WORDS = ["Plan", "Planning", "Planned", "Ship", "Shipping", "Shipped"];

export function TextMorphPreview() {
  const [index, setIndex] = useState(0);
  const stage = useAutoplay(() => setIndex((value) => (value + 1) % WORDS.length), 1600);

  return (
    <div {...stage}>
      <p className="text-3xl font-medium tracking-tight text-foreground">
        <TextMorph>{WORDS[index]}</TextMorph>
      </p>
    </div>
  );
}
