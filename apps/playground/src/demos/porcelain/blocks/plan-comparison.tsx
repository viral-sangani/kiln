import {
  PlanComparison,
  type PlanComparisonFeature,
  type PlanComparisonPlan,
} from "@kilnui/react/porcelain/blocks";

// Plans for Slotted, a booking app for studios and clinics. Prices and limits are made up.
const PC_PLANS: PlanComparisonPlan[] = [
  { id: "solo", name: "Solo", description: "For one person taking bookings", prices: { monthly: 12, yearly: 10 } },
  { id: "studio", name: "Studio", description: "For a team with rooms and staff to schedule", prices: { monthly: 30, yearly: 25 } },
];

const PC_FEATURES: PlanComparisonFeature[] = [
  { label: "Booking pages", values: { solo: "1", studio: "Unlimited" } },
  { label: "Staff calendars", values: { solo: "1", studio: "Up to 15" } },
  { label: "Rooms and equipment", values: { solo: false, studio: true } },
  { label: "Text message reminders", values: { solo: "100 a month", studio: "1,000 a month" } },
  { label: "Deposits at booking", values: { solo: true, studio: true } },
  { label: "Waitlist for full classes", values: { solo: false, studio: true } },
  { label: "Booking history", values: { solo: "1 year", studio: "Unlimited" } },
  { label: "Support", values: { solo: "Email", studio: "Chat, weekdays 8–8" } },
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
      description="Both plans take unlimited bookings, with no fee per appointment."
      priceUnit="per location / month"
      footnote="Prices exclude VAT."
    />
  );
}
