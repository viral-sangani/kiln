/* The same scene as Kiln's grouped-bar demo, built from the UI Stacks original. */
import { GroupedBar } from "../components/charts/grouped-bar";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

export default function GroupedBarExample() {
  return (
    <GroupedBar
      label="Revenue by channel, June to November 2026"
      categories={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]}
      series={[
        { name: "Online", values: [18400, 21250, 19800, 24600, 27300, 31900] },
        { name: "In store", values: [12900, 13400, 15100, 14250, 16800, 21400] },
        { name: "Wholesale", values: [8200, 7600, 9400, 10100, 9850, 11300] },
      ]}
      max={40000}
      ticks={4}
      format={usd}
      formatAxis={(v) => usdShort.format(v)}
      groupLabel={(month) => `${month} 2026`}
    />
  );
}
