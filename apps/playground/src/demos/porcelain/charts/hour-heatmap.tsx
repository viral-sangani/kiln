import { HourHeatmap, type HourHeatmapPoint } from "@kilnui/react/porcelain";

/* Hour heatmap: passengers through the ticket gates at Leeds station each hour. Weekdays peak before nine and after
   five; Saturdays fill up at midday. The hours after 3:40 pm on December 12, 2026 are the station's forecast. */
const GATES_NOW = "2026-12-12T15:40";
const GATES: HourHeatmapPoint[] = Array.from({ length: 36 * 24 }, (_, i) => {
  const at = new Date(Date.UTC(2026, 10, 7) + i * 3_600_000);
  const hour = at.getUTCHours();
  const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
  const peak = (h: number, width: number) => Math.exp(-((hour - h) ** 2) / width);
  const flow = weekend ? 2600 * peak(13, 10) : 4800 * peak(8, 1.4) + 4100 * peak(17.5, 1.8) + 1400 * peak(12.5, 6);
  const night = hour < 5 ? 0.05 : 1;
  return { time: at.toISOString().slice(0, 16), value: Math.round((flow + 180 + ((i * 37) % 11) * 20) * night) };
});

export default function StationGates() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <HourHeatmap
        title="Through the gates"
        description="Leeds station · each hour"
        points={GATES}
        now={GATES_NOW}
        hours={[5, 23]}
        unit={{ one: "passenger", other: "passengers" }}
      />
    </div>
  );
}
