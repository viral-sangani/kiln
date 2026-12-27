import { HourHeatmap, type HourHeatmapPoint } from "@kiln/ui/porcelain";

/* Hour heatmap: visits to a shop's website each hour; the hours after 3:40 pm on December 12, 2026 are its forecast. */
const VISITS_NOW = "2026-12-12T15:40";

const VISITS: HourHeatmapPoint[] = Array.from({ length: 36 * 24 }, (_, i) => {
  const at = new Date(Date.UTC(2026, 10, 7) + i * 3_600_000);
  const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
  const daytime = Math.exp(-((at.getUTCHours() - 14) ** 2) / 18);
  const busy = 0.6 + ((Math.floor(i / 24) * 7) % 9) / 10; // some days are busier than others
  return { time: at.toISOString().slice(0, 16), value: Math.round(((weekend ? 34 : 72) * daytime + 3 + ((i * 37) % 11)) * busy) };
});

export default function HourHeatmapExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <HourHeatmap title="Store visits" description="Each hour, local time" points={VISITS} now={VISITS_NOW} hours={[6, 23]} />
    </div>
  );
}
