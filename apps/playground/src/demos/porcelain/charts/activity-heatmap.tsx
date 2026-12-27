import { ActivityHeatmap } from "@kiln/ui/porcelain";

// Activity heatmap: a year of commits up to today, Thu Dec 10 2026, quieter at weekends, with a break in early August.
const COMMITS = Array.from({ length: 371 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11, 10 - 370 + i));
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
  const busy = Math.round((weekend ? 1 : 5) + 3 * Math.sin(i / 11) + 2 * Math.cos(i / 29) + ((i * 7919) % 9) - 4);
  const away = date.getUTCMonth() === 7 && date.getUTCDate() <= 14;
  return { date: date.toISOString().slice(0, 10), count: away ? 0 : Math.max(0, busy) };
});

export default function ActivityHeatmapExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <ActivityHeatmap title="Commits" description="kiln · all branches" label="Commits per day, December 2025 to December 2026" days={COMMITS} weeks={53} end="2026-12-10" unit={{ one: "commit", other: "commits" }} period="in the last year" />
    </div>
  );
}
