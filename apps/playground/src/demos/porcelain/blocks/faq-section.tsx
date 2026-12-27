"use client";

import { SegmentedControl } from "@kilnui/react/porcelain";
import { FaqSection, type FaqSectionItem, type FaqSectionVariant } from "@kilnui/react/porcelain/blocks";
import { useState } from "react";

const FAQ_ITEMS: FaqSectionItem[] = [
  { category: "Billing", question: "Is there a free plan?", answer: "Yes. Solo is free for one person with up to three active projects, and it never expires." },
  { category: "Billing", question: "Can I change plans later?", answer: "Any time. Upgrades apply at once and are prorated; downgrades take effect at the end of the billing period." },
  { category: "Billing", question: "Do you offer discounts for nonprofits?", answer: "Registered nonprofits and schools get 50% off Team. Write to us from your organisation's address to apply." },
  { category: "Tracking", question: "Can I log time without a timer?", answer: "Yes. Type a duration such as 1h 30m into any day, or drag across the week view to fill a block." },
  { category: "Tracking", question: "What happens if I forget to stop the timer?", answer: "After ten idle minutes Hourglass asks whether to keep, trim or discard the time, so a lunch break never ends up on an invoice." },
  { category: "Tracking", question: "Does it work offline?", answer: "The desktop and phone apps record offline and sync when you reconnect. Edits made on two devices are merged entry by entry." },
  { category: "Teams", question: "How do approvals work?", answer: "A lead reviews each person's week, adds notes and approves it. Approved weeks are locked, so invoices always match." },
  { category: "Teams", question: "Can clients see our time?", answer: "Only if you share a project report. Each report is a read-only link you can revoke whenever you like." },
  { category: "Security", question: "Where is our data stored?", answer: "In the EU (Frankfurt) or the US (Oregon), chosen when you create the workspace. Backups stay in the same region." },
  { category: "Security", question: "Do you support single sign-on?", answer: "Team and Studio support SAML and OpenID Connect, with automatic provisioning through SCIM." },
];

const FAQ_LAYOUTS = [
  { value: "accordion", label: "Accordion" },
  { value: "columns", label: "Topics" },
  { value: "search", label: "Search" },
];

export default function FaqSectionDemo() {
  const [variant, setVariant] = useState<FaqSectionVariant>("accordion");
  return (
    <div className="grid w-full gap-4">
      <SegmentedControl aria-label="FAQ layout" size="sm" options={FAQ_LAYOUTS} value={variant} onValueChange={(next) => setVariant(next as FaqSectionVariant)} className="justify-self-center" />
      <FaqSection
        variant={variant}
        items={FAQ_ITEMS}
        description="Everything about plans, tracking and keeping your team's hours safe."
        contact={{ label: "Can't find your answer?", description: "Write to support and a person replies by the next working day.", href: "#support" }}
      />
    </div>
  );
}
