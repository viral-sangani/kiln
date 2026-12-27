import { FunnelChart } from "@kiln/ui/porcelain";

// Funnel chart: the online store's checkout, November 2026.
const FUNNEL_STAGES = [
  { label: "Visited the store", value: 48210 },
  { label: "Viewed a product", value: 21940 },
  { label: "Added to cart", value: 6830 },
  { label: "Started checkout", value: 3410 },
  { label: "Paid", value: 1920 },
];

export default function FunnelChartExample() {
  return <FunnelChart title="Checkout funnel" description="Online store · November 2026" stages={FUNNEL_STAGES} unit="visitors" />;
}
