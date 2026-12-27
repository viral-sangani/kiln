import { ContributionChart, type ContributionChartDay } from "@kiln/ui/porcelain";

/* Contribution chart: a year of commits to one repository, ending Saturday, December 12, 2026. */
const COMMITS: ContributionChartDay[] = Array.from({ length: 371 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 7 + i));
  const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
  const wave = Math.sin(i / 9) + Math.sin(i / 31);
  const count = Math.max(0, Math.round((weekend ? 0.6 : 3) + wave * 2.2 + ((i * 7919) % 7) - 3));
  return { date: day.toISOString().slice(0, 10), count };
});

export default function ContributionChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <ContributionChart days={COMMITS} end="2026-12-12" unit={{ one: "commit", other: "commits" }} />
    </div>
  );
}
