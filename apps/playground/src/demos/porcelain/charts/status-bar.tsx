import { StatusBar, type StatusBarDatum } from "@kiln/ui/porcelain";

/* Status bar: the public API's last 90 days, one bar a day, ending Dec 11 2026. */
const INCIDENTS: Record<number, Omit<StatusBarDatum, "label">> = {
  9: { status: "degraded", description: "Slow responses from the EU region for 40 minutes" },
  31: { status: "maintenance", description: "Database upgrade, 02:00 to 02:30 UTC" },
  47: { status: "outage", description: "Webhook delivery stopped for 18 minutes" },
  48: { status: "degraded", description: "Webhook backlog cleared by 09:10 UTC" },
  70: { status: "unknown", description: "Monitoring gap; no checks recorded" },
  83: { status: "degraded", description: "Elevated error rate on file uploads" },
};

const API_DAYS: StatusBarDatum[] = Array.from({ length: 90 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 8, 13 + i));
  const label = day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { label, ...(INCIDENTS[i] ?? { status: "operational" }) };
});

export default function StatusBarExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <StatusBar title="Public API" description="99.96% uptime over the last 90 days" label="Public API status, Sep 13 to Dec 11, 2026" data={API_DAYS} counts />
    </div>
  );
}
