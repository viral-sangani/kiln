// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/clap-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ClapButton } from "../../motion/clap-button";
import { useAutoplay } from "./autoplay";

const MAX = 12;
// Claps per autoplay step and the gap between them, in ms, so the streak
// bubble counts up within one step.
const BURST = 3;
const GAP = 140;

export function ClapButtonPreview() {
  const button = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const [claps, setClaps] = useState(0);
  const [count, setCount] = useState(128);
  const clapsRef = useRef(claps);
  useEffect(() => {
    clapsRef.current = claps;
  });
  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id);
    },
    [],
  );

  const stage = useAutoplay(() => {
    if (clapsRef.current >= MAX) {
      // One press at the cap shows the shake, then the demo starts over.
      button.current?.click();
      timers.current.push(
        window.setTimeout(() => {
          setCount((value) => value - clapsRef.current);
          setClaps(0);
        }, 1200),
      );
      return;
    }
    for (let index = 0; index < BURST; index++) {
      timers.current.push(window.setTimeout(() => button.current?.click(), index * GAP));
    }
  }, 2000);

  return (
    <div {...stage} className="pt-10">
      <ClapButton
        ref={button}
        sound
        maxClaps={MAX}
        count={count}
        onCountChange={setCount}
        claps={claps}
        onClapsChange={setClaps}
      />
    </div>
  );
}
