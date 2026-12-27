import { DonutChart } from "@kiln/ui/porcelain";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export default function DonutChartExample() {
  return (
    <DonutChart
      title="Revenue by channel"
      description="Fernhill Goods · November 2026"
      format={usd}
      slices={[
        { label: "Online store", value: 57780 },
        { label: "Retail", value: 35952 },
        { label: "Wholesale", value: 21828 },
        { label: "Marketplaces", value: 12840 },
      ]}
    />
  );
}
