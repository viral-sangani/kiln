"use client";

import { Button, ImageGeneration, type ImageGenerationStatus } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */
function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  // Rounded, so the page built ahead of time and the browser write the same numbers.
  const n = (v: number) => +v.toFixed(2);
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${n(y)} C ${n(width * (0.2 + shift))} ${n(y - rise)} ${n(width * (0.4 + shift))} ${n(y + rise * 0.6)} ${n(width * 0.6)} ${n(y - rise * 0.3)} S ${n(width * 0.9)} ${n(y - rise)} ${width} ${n(y)} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${n(width * 0.7)}" cy="${n(height * 0.32)}" r="${n(Math.min(width, height) * 0.08)}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Image generation: a model making an image, from the queue to the finished picture. */
const STEPS: [ImageGenerationStatus, number][] = [
  ["queued", 900],
  ["generating", 2600],
  ["refining", 1600],
  ["complete", 0],
];

export default function ImageGenerationDemo() {
  const [status, setStatus] = useState<ImageGenerationStatus>("queued");
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    for (const [step, length] of STEPS) {
      timers.push(setTimeout(() => setStatus(step), at));
      at += length;
    }
    return () => timers.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <ImageGeneration status={status} prompt="Layered sea at sunset, flat colours" resolution="1024 × 1024">
        <img src={landscape(20, 220, 1024, 1024)} alt="Layers of teal and navy waves under a pale sun in a pink sky" />
      </ImageGeneration>
      <Button size="sm" variant="secondary" disabled={status !== "complete"} onClick={() => setRun((n) => n + 1)}>
        Generate again
      </Button>
    </div>
  );
}
