import { SparklineChart } from "@kilnui/react/porcelain";

// Sparkline chart: three gauges on the upper Severn as they sit in a flood dashboard, each over the last 14 days.
// The Teme is still rising after the weekend's rain, so its line is drawn in the warning colour.
const LAST_14_DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

const metres = (v: number) => `${v.toFixed(2)} m`;

const GAUGES = [
  { name: "Severn at Bewdley", value: "2.86 m", change: "falling", values: [1.92, 1.88, 1.95, 2.41, 3.12, 3.48, 3.39, 3.21, 3.05, 2.98, 3.02, 2.97, 2.91, 2.86], variant: "area", tone: "accent", format: metres },
  { name: "Rain at Shrewsbury", value: "41 mm", change: "this fortnight", values: [0, 1.2, 8.6, 14.1, 3.2, 0.4, 0, 0, 0.8, 2.6, 6.9, 2.4, 0.6, 0], variant: "bars", tone: "neutral", format: (v: number) => `${v.toFixed(1)} mm` },
  { name: "Teme at Tenbury", value: "2.34 m", change: "rising", values: [0.81, 0.79, 0.84, 1.12, 1.46, 1.38, 1.27, 1.19, 1.24, 1.48, 1.86, 2.07, 2.21, 2.34], variant: "line", tone: "danger", format: metres },
] as const;

export default function GaugeTable() {
  return (
    <div className="w-full max-w-md rounded-panel bg-panel px-5 py-2 shadow-resting">
      <ul className="divide-y divide-line">
        {GAUGES.map((row) => (
          <li key={row.name} className="grid grid-cols-[minmax(0,1fr)_96px] items-center gap-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-label leading-5 text-ink-muted">{row.name}</p>
              <p className="text-body-lg font-medium leading-6 text-ink tabular-nums">
                {row.value} <span className="text-caption font-normal text-ink-muted">{row.change}</span>
              </p>
            </div>
            <SparklineChart
              label={`${row.name}, last 14 days`}
              values={[...row.values]}
              categories={LAST_14_DAYS}
              variant={row.variant}
              tone={row.tone}
              format={row.format}
              width={96}
              height={36}
              extremes={row.variant === "line"}
              interactive
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
