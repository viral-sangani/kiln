import { CustomerSummary } from "@kiln/ui/porcelain/blocks";

export default function CustomerSummaryExample() {
  return (
    <CustomerSummary
      headingLevel={3}
      description="Last 30 days, vs the 30 before"
      customers={1_284}
      customersDelta={8.2}
      repeatRate={0.38}
      repeatRateDelta={2.4}
      averageOrder={86.4}
      averageOrderDelta={-1.8}
      top={[
        { id: "c1", name: "Harbor & Pine", orders: 42, spend: 48_210 },
        { id: "c2", name: "Okafor Studio", orders: 31, spend: 36_940 },
        { id: "c3", name: "Lumen Bakery", orders: 58, spend: 29_115 },
        { id: "c4", name: "Teodora Ilić", orders: 12, spend: 18_402 },
        { id: "c5", name: "Fieldnote Supply", orders: 19, spend: 15_770 },
        { id: "c6", name: "Marlow & Co.", orders: 9, spend: 9_880 },
      ]}
    />
  );
}
