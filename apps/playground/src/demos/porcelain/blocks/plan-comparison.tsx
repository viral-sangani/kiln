import {
  PlanComparison,
  type PlanComparisonFeature,
  type PlanComparisonPlan,
} from "@kiln/ui/porcelain/blocks";

const PC_PLANS: PlanComparisonPlan[] = [
  { id: "team", name: "Team", description: "For a team sharing one workspace", prices: { monthly: 12, yearly: 10 } },
  { id: "studio", name: "Studio", description: "For a studio with clients", prices: { monthly: 24, yearly: 20 } },
];

const PC_FEATURES: PlanComparisonFeature[] = [
  { label: "Projects", values: { team: "Unlimited", studio: "Unlimited" } },
  { label: "Workspaces", values: { team: "1", studio: "3 workspaces" } },
  { label: "Client portals", values: { team: false, studio: true } },
  { label: "Invoices from tracked time", values: { team: true, studio: true } },
  { label: "Approvals", values: { team: "One reviewer", studio: "Multi-step" } },
  { label: "Audit log", values: { team: "30 days", studio: "1 year" } },
  { label: "Single sign-on", values: { team: false, studio: true } },
  { label: "Support", values: { team: "Email", studio: "Priority, with a named contact" } },
];

const PC_BILLING = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", note: "Two months free when you pay for a year" },
];

export default function PlanComparisonExample() {
  return (
    <PlanComparison
      plans={PC_PLANS}
      features={PC_FEATURES}
      billingOptions={PC_BILLING}
      description="Every plan includes unlimited projects and tracked hours."
      footnote="Prices are per person and exclude VAT."
    />
  );
}
