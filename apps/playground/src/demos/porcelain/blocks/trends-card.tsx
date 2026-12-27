"use client";

import { TrendsCard, type TrendsCardSeries } from "@kilnui/react/porcelain/blocks";

/* Trends card: three store metrics, each as a change against the same day a year earlier. */
const TREND_DAYS = Array.from({ length: 96 }, (_, i) => new Date(Date.UTC(2026, 8, 8 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));

const round1 = (v: number) => Math.round(v * 10) / 10;

const TRENDS: TrendsCardSeries[] = [
  { name: "Conversion rate", values: TREND_DAYS.map((_, i) => round1(3 * Math.sin(i / 8) + i * 0.05 - 1 + ((i * 13) % 5) * 0.3)) },
  { name: "Average order", values: TREND_DAYS.map((_, i) => round1(4 * Math.cos(i / 11) - 0.5 + ((i * 7) % 3) * 0.4)) },
  { name: "Refunds", values: TREND_DAYS.map((_, i) => round1(-2.5 * Math.sin(i / 6 + 1) - i * 0.03 + ((i * 11) % 4) * 0.3)) },
];

export default function TrendsCardExample() {
  return <TrendsCard headingLevel={3} description="Change vs a year earlier" categories={TREND_DAYS} series={TRENDS} dateLabel={(day) => `${day}, 2026`} />;
}
