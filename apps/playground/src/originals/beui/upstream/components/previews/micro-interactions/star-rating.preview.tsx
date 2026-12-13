// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/star-rating.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { StarRating } from "../../motion/star-rating";
import { useAutoplay } from "./autoplay";

// Up and down the row, so both the fill wave and the drain show.
const SEQUENCE = [4, 2, 5, 3, 1];

export function StarRatingPreview() {
  const [rating, setRating] = useState(0);
  const stage = useAutoplay(
    () => setRating((value) => SEQUENCE[(SEQUENCE.indexOf(value) + 1) % SEQUENCE.length]),
    1800,
  );

  return (
    <div {...stage}>
      <StarRating sound value={rating} onValueChange={setRating} size={28} />
    </div>
  );
}
