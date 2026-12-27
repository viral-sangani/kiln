import { SparklineChart } from "@kiln/ui/porcelain";

// Bar chart: revenue by month, stacked, with refunds below zero.
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Sparkline chart: three metrics as they would sit in a dashboard table, each over the last 14 days.
const LAST_14_DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

const SPARK_ROWS = [
  { name: "Revenue", value: "$48.2k", change: "+12.4%", values: [2980, 3120, 2870, 3310, 3460, 3290, 3580, 3720, 3510, 3390, 3840, 3960, 3810, 4120], variant: "area", tone: "accent", format: (v: number) => usdWhole.format(v) },
  { name: "Orders", value: "1,284", change: "+3.1%", values: [84, 92, 78, 101, 96, 88, 94, 103, 99, 81, 90, 97, 105, 112], variant: "bars", tone: "neutral", format: (v: number) => `${v} orders` },
  { name: "Refund rate", value: "2.1%", change: "+0.6 pts", values: [1.4, 1.5, 1.3, 1.6, 1.5, 1.7, 1.6, 1.9, 1.8, 2.0, 1.9, 2.2, 2.0, 2.1], variant: "line", tone: "danger", format: (v: number) => `${v.toFixed(1)}%` },
] as const;

export default function SparklineExample() {
  return (
    <div className="w-full max-w-md rounded-panel bg-panel px-5 py-2 shadow-resting">
      <ul className="divide-y divide-line">
        {SPARK_ROWS.map((row) => (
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
