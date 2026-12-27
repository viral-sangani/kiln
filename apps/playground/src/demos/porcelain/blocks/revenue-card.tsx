"use client";

import { RevenueCard } from "@kilnui/react/porcelain/blocks";

/* Revenue card: an online shop's last 28 days against the 28 before. */
const SALES_START = Date.UTC(2026, 10, 15);

const salesDay = (i: number, options: Intl.DateTimeFormatOptions) => new Date(SALES_START + i * 86_400_000).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

const SALES_DAYS = Array.from({ length: 28 }, (_, i) => salesDay(i, { month: "short", day: "numeric" }));

const SALES_NOW = SALES_DAYS.map((_, i) => Math.round(4200 + i * 38 + Math.sin(i / 1.6) * 640 + ((i * 53) % 7) * 90));

const SALES_BEFORE = SALES_DAYS.map((_, i) => Math.round(3900 + i * 22 + Math.cos(i / 1.9) * 520 + ((i * 31) % 5) * 80));

export default function RevenueCardExample() {
  return (
    <RevenueCard
      headingLevel={3}
      description="Online store, daily"
      categories={SALES_DAYS}
      current={SALES_NOW}
      previous={SALES_BEFORE}
      currentLabel="Last 28 days"
      previousLabel="28 days before"
      dayLabel={(_, i) => salesDay(i, { weekday: "short", month: "short", day: "numeric" })}
      ranges={[7, 14, 28]}
    />
  );
}
