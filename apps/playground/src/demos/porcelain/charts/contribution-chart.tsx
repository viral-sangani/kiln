import { ContributionChart, type ContributionChartDay } from "@kilnui/react/porcelain";

/* Contribution chart: rain each day at Seathwaite, England's wettest village, in the year to December 12, 2026 (mm).
   Wet Atlantic weeks come in runs; July had a three-week dry spell. */
const RAIN: ContributionChartDay[] = Array.from({ length: 365 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 13 + i));
  const winter = 1 + Math.cos(((day.getUTCMonth() + 0.5) / 12) * 2 * Math.PI); // 0 in high summer, 2 in midwinter
  const front = Math.sin(i / 4.3) + Math.sin(i / 11.7) + 0.6 * Math.sin(i * 1.618); // fronts arrive every few days
  const dry = i >= 200 && i <= 220; // July 1 to 21
  const mm = dry ? 0 : Math.max(0, Math.round((front + 0.4) * (6 + winter * 9)));
  return { date: day.toISOString().slice(0, 10), count: mm };
});

export default function RainDays() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <ContributionChart
        days={RAIN}
        end="2026-12-12"
        unit={{ one: "mm of rain", other: "mm of rain" }}
        description="Seathwaite, Borrowdale · rain gauge, daily"
        labels={{ active: "Days with rain", busiest: "Wettest day", longest: "Longest wet spell", current: "Current wet spell" }}
      />
    </div>
  );
}
