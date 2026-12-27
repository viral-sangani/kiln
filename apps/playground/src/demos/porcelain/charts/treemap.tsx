"use client";

import { Treemap, type TreemapItem } from "@kilnui/react/porcelain";

// Treemap: where does the Severn's water come from? Average flow from each tributary, grouped by where it rises, in
// cubic metres a second. The Welsh hills give the most, though they cover the least ground.
const TRIBUTARIES: TreemapItem[] = [
  {
    label: "Welsh hills",
    children: [
      { label: "Upper Severn", value: 21.4 },
      { label: "Vyrnwy", value: 18.6 },
      { label: "Tanat", value: 7.9 },
      { label: "Clywedog", value: 4.1 },
    ],
  },
  {
    label: "Shropshire and the Marches",
    children: [
      { label: "Teme", value: 18.2 },
      { label: "Tern", value: 6.4 },
      { label: "Perry", value: 2.3 },
      { label: "Rea Brook", value: 1.6 },
    ],
  },
  {
    label: "Midlands",
    children: [
      { label: "Warwickshire Avon", value: 15.8 },
      { label: "Stour", value: 4.7 },
      { label: "Salwarpe", value: 2.1 },
    ],
  },
  {
    label: "Cotswolds and the Vale",
    children: [
      { label: "Leadon", value: 2.6 },
      { label: "Frome", value: 1.9 },
      { label: "Cam", value: 0.8 },
    ],
  },
];

export default function SevernSources() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Treemap
        title="Where the Severn's water comes from"
        description="Average flow by tributary · m³/s"
        labels={{ root: "Whole river" }}
        items={TRIBUTARIES}
        format={(v) => `${v.toFixed(1)} m³/s`}
        height={300}
      />
    </div>
  );
}
