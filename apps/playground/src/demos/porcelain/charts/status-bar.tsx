import { StatusBar, type StatusBarDatum, type StatusBarStatus } from "@kilnui/react/porcelain";

/* Status bar: how the Settle–Carlisle line ran each day for the 90 days to December 11, 2026. */
const STATUSES: StatusBarStatus[] = [
  { id: "good", label: "Good service", tone: "positive" },
  { id: "delays", label: "Minor delays", tone: "caution" },
  { id: "closed", label: "Line closed", tone: "critical" },
  { id: "works", label: "Engineering works", tone: "accent" },
];
const DAYS_OUT: Record<number, Omit<StatusBarDatum, "label">> = {
  12: { status: "delays", description: "Speed limit over Ribblehead viaduct in high winds" },
  27: { status: "works", description: "Track renewal between Appleby and Kirkby Stephen" },
  28: { status: "works", description: "Track renewal between Appleby and Kirkby Stephen" },
  51: { status: "closed", description: "Flooding at Armathwaite after Storm Bram" },
  52: { status: "closed", description: "Landslip clearance near Armathwaite" },
  53: { status: "delays", description: "Single-line working past the landslip" },
  74: { status: "delays", description: "Snow at Dent, the highest station on the line" },
  86: { status: "delays", description: "Leaf fall slowing trains through Garsdale" },
};
const LINE_DAYS: StatusBarDatum[] = Array.from({ length: 90 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 8, 13 + i));
  const label = day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { label, ...(DAYS_OUT[i] ?? { status: "good" }) };
});

export default function LineStatus() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <StatusBar
        title="Settle–Carlisle line"
        description="82 of the last 90 days with a good service"
        label="Settle to Carlisle line, service each day, Sep 13 to Dec 11, 2026"
        data={LINE_DAYS}
        statuses={STATUSES}
        counts
      />
    </div>
  );
}
