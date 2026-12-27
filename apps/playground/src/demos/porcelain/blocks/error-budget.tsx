import { ErrorBudget } from "@kilnui/react/porcelain/blocks";

export default function ErrorBudgetExample() {
  return (
    <ErrorBudget
      headingLevel={3}
      service="Checkout API · availability"
      objective={0.999}
      usedBeforeToday={0.36}
      usedToday={0.06}
      burnRates={[
        { window: "1 hour", rate: 0.8, threshold: 14.4 },
        { window: "6 hours", rate: 2.1, threshold: 6 },
        { window: "3 days", rate: 1.2, threshold: 1 },
      ]}
    />
  );
}
