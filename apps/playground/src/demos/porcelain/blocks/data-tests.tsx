import { DataTests } from "@kilnui/react/porcelain/blocks";

export default function DataTestsExample() {
  return (
    <DataTests
      headingLevel={3}
      ranAt="Last night, 2:00 AM"
      durationSeconds={1_284}
      total={312}
      visible={4}
      failing={[
        { id: "t1", name: "not_null_orders_customer_id", model: "orders", rows: 17, href: "#t1" },
        { id: "t2", name: "unique_payments_payment_id", model: "payments", rows: 4, href: "#t2" },
        { id: "t3", name: "accepted_values_orders_status", model: "orders", rows: 212, href: "#t3" },
        { id: "t4", name: "freshness_events_loaded_at", model: "raw_events", rows: 1, severity: "warn", href: "#t4" },
        { id: "t5", name: "relationships_refunds_order_id", model: "refunds", rows: 3, href: "#t5" },
        { id: "t6", name: "row_count_sessions_daily", model: "sessions_daily", rows: 1, severity: "warn", href: "#t6" },
      ]}
    />
  );
}
