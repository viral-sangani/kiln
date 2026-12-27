"use client";

import { useState } from "react";
import { Slider } from "@kilnui/react/porcelain";

/* Slider: a stay search's filters, a price range over a histogram of the listings and an elastic distance limit whose
   labelled marks are detents, beside a player's sound settings in the other looks: a fluid pill, an inset well and a
   wave. */
// 360 made-up nightly prices in euros, skewed toward the cheaper end like real listings.
const NIGHTLY_PRICES = Array.from({ length: 360 }, (_, i) => {
  const a = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
  const b = Math.abs(Math.sin(i * 12.9898) * 24634.6345) % 1;
  return Math.round(40 + 440 * Math.pow((a + b) / 2, 1.6));
});

const euro = (n: number) => `€${n}`;

const DISTANCE_MARKS = [0, 5, 10, 15, 20].map((km) => ({ value: km, label: `${km} km` }));

const SPEED_MARKS = [0.5, 1, 1.5, 2];

const decibels = (db: number) => `${db > 0 ? "+" : ""}${db} dB`;

export default function SliderDemo() {
  const [price, setPrice] = useState<[number, number]>([80, 260]);
  const [distance, setDistance] = useState(10);
  const [volume, setVolume] = useState(64);
  const matches = NIGHTLY_PRICES.filter((p, i) => p >= price[0] && p <= price[1] && i % 21 <= distance).length;
  return (
    <div className="grid w-full max-w-4xl gap-x-12 gap-y-10 @2xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-6">
        <Slider
          label="Price per night"
          min={40}
          max={480}
          step={5}
          minStepsBetweenThumbs={4}
          value={price}
          onValueChange={setPrice}
          format={euro}
          histogram={NIGHTLY_PRICES}
          histogramBins={36}
          thumbLabels={["Minimum price", "Maximum price"]}
        />
        <Slider elastic label="Distance from the centre" min={0} max={20} step={1} marks={DISTANCE_MARKS} value={distance} onValueChange={setDistance} format={(km) => `${km} km`} />
        <p aria-live="polite" className="border-t border-line pt-3 text-label text-ink-muted">
          <span className="font-medium tabular-nums text-ink">{matches}</span> stays match
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <Slider variant="fluid" label="Volume" value={volume} onValueChange={setVolume} format={(v) => `${v}%`} />
        <Slider variant="inset" label="Playback speed" min={0.5} max={2} step={0.05} defaultValue={1.25} marks={SPEED_MARKS} format={(v) => `${v.toFixed(2)}×`} />
        <Slider variant="wave" label="Bass" min={-12} max={12} defaultValue={4} format={decibels} />
      </div>
    </div>
  );
}
