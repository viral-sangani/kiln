import { StatsBand } from "@kiln/ui/porcelain";

// ─── Stats band ─────────────────────────────────────────────────────────────────────────────────
/** Where the teams are, as [longitude, latitude]. */
const BAND_CITIES: [number, number][] = [
  [-123.1, 49.3], [-122.7, 45.5], [-104.9, 39.7], [-93.3, 44.9], [-71.1, 42.4], [-73.6, 45.5], [-90.1, 29.9], [-58.4, -34.6],
  [-43.2, -22.9], [-9.1, 38.7], [-2.2, 53.5], [10.8, 59.9], [13.4, 52.5], [14.4, 50.1], [24.9, 60.2], [30.5, 50.4],
  [31.2, 30], [18.4, -33.9], [77.6, 13], [100.5, 13.8], [121.5, 25], [135.5, 34.7], [144.9, -37.8], [174.8, -41.3],
];

/** 90 days of uptime, oldest first, with two short incidents. */
const BAND_UPTIME = Array.from({ length: 90 }, (_, day) => (day === 58 ? 99.2 : day === 66 ? 99.9 : 100));

export default function StatsBandExample() {
  return (
    <StatsBand
      eyebrow="Kiln in production"
      title="Built for teams that ship every week"
      description="Figures from the last 90 days across every workspace."
      stats={[
        { value: 3200, suffix: "+", label: "Teams", detail: "In 41 countries, from two-person studios up", visual: { kind: "map", points: BAND_CITIES } },
        {
          value: 1.8,
          decimals: 1,
          suffix: "M",
          label: "Weekly installs",
          detail: "Up from 1.1M in June",
          visual: { kind: "trend", values: [1.1, 1.15, 1.12, 1.24, 1.31, 1.29, 1.42, 1.5, 1.58, 1.63, 1.71, 1.8] },
        },
        { value: 99.98, decimals: 2, suffix: "%", label: "Docs uptime", detail: "Two short incidents, both in October", visual: { kind: "uptime", days: BAND_UPTIME } },
        {
          value: 3.1,
          decimals: 1,
          suffix: " KB",
          label: "Median component size",
          detail: "Gzipped, with its styles",
          visual: { kind: "distribution", bins: [3, 9, 14, 11, 8, 6, 4, 3, 2, 2, 1, 1], max: 12, marker: 3.1 },
        },
      ]}
    />
  );
}
