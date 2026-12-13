// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/pin-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { PinButton } from "../../motion/pin-button";
import { SPRING_LAYOUT } from "../../../lib/ease";
import { useAutoplay } from "./autoplay";

const NOTES = [
  { id: "roadmap", title: "Q3 roadmap" },
  { id: "launch", title: "Launch checklist" },
  { id: "ideas", title: "Ideas backlog" },
];

// The demo pins a row, unpins it, then moves on to the next one.
const SCRIPT = ["ideas", "ideas", "launch", "launch"];

export function PinButtonPreview() {
  const reduce = useReducedMotion();
  const [pinned, setPinned] = useState<string[]>([]);
  const step = useRef(0);

  const toggle = (id: string, next: boolean) =>
    setPinned((current) =>
      next ? [...current.filter((value) => value !== id), id] : current.filter((value) => value !== id),
    );

  const stage = useAutoplay(() => {
    const id = SCRIPT[step.current % SCRIPT.length];
    step.current += 1;
    setPinned((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }, 1600);

  // Pinned rows first, newest pin on top; the rest keep their order.
  const rows = [
    ...[...pinned].reverse().flatMap((id) => NOTES.filter((note) => note.id === id)),
    ...NOTES.filter((note) => !pinned.includes(note.id)),
  ];

  return (
    <div {...stage} className="w-full max-w-64">
      <ul className="flex flex-col gap-1.5">
        {rows.map((note) => (
          <motion.li
            key={note.id}
            layout={!reduce}
            transition={SPRING_LAYOUT}
            className="flex items-center justify-between gap-2 rounded-xl border border-border py-1.5 pr-1.5 pl-3 text-sm"
          >
            <span className="truncate">{note.title}</span>
            <PinButton
              sound
              showLabel={false}
              name={note.title}
              pinned={pinned.includes(note.id)}
              onPinnedChange={(next) => toggle(note.id, next)}
            />
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
