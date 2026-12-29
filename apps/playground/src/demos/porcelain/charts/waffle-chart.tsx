"use client";

import { WaffleChart } from "@kilnui/react/porcelain";

// Waffle chart: of every 100 drops of rain that fall on the Severn's catchment in a year, where does each one go?
const DROPS = [
  { label: "Back into the air", value: 45 },
  { label: "Down the river to the sea", value: 38 },
  { label: "Into the groundwater", value: 14 },
  { label: "Taken for taps", value: 3 },
];

export default function WhereRainGoes() {
  return (
    <div className="w-full max-w-xl rounded-panel bg-panel p-5 shadow-resting">
      <WaffleChart title="Where the rain goes" description="Severn catchment · each cell is 1 drop in 100" slices={DROPS} format={(v) => `${v} in 100 drops`} />
    </div>
  );
}
