"use client";

import { SegmentedControl } from "@kilnui/react/porcelain";
import { SiteHeader, type SiteHeaderItem, type SiteHeaderVariant } from "@kilnui/react/porcelain/blocks";
import {
  BookOpen,
  CalendarRange,
  Inbox,
  LifeBuoy,
  ListChecks,
  Newspaper,
  NotebookPen,
  Plug,
  Workflow,
} from "lucide-react";
import { useRef, useState } from "react";

// ─── Site header ────────────────────────────────────────────────────────────────────────────────
const HEADER_ITEMS: SiteHeaderItem[] = [
  {
    value: "product",
    label: "Product",
    links: [
      { label: "Inbox", description: "Every request in one calm list", icon: <Inbox />, href: "/product/inbox" },
      { label: "Planner", description: "Drag the week into shape", icon: <CalendarRange />, href: "/product/planner" },
      { label: "Automations", description: "Hand off the busywork", icon: <Workflow />, href: "/product/automations" },
      { label: "Integrations", description: "Connect the tools you already use", icon: <Plug />, href: "/integrations" },
    ],
    feature: { title: "What's new in 3.2", description: "Recurring tasks and a faster inbox.", href: "/changelog/3-2" },
  },
  {
    value: "resources",
    label: "Resources",
    links: [
      { label: "Guides", description: "Set up a team in an afternoon", icon: <BookOpen />, href: "/guides" },
      { label: "Changelog", description: "Shipped this month", icon: <Newspaper />, href: "/changelog" },
      { label: "Help center", description: "Answers from the support team", icon: <LifeBuoy />, href: "/help" },
      { label: "Templates", description: "Plans other teams start from", icon: <ListChecks />, href: "/templates" },
    ],
  },
  { value: "customers", label: "Customers", href: "/customers" },
  { value: "pricing", label: "Pricing", href: "/pricing" },
];

const HEADER_VARIANTS = [
  { value: "mega", label: "Mega menu" },
  { value: "simple", label: "Simple" },
  { value: "centered", label: "Centered" },
];

export default function SiteHeaderDemo() {
  const [variant, setVariant] = useState<SiteHeaderVariant>("mega");
  const [section, setSection] = useState("pricing");
  const [opened, setOpened] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Header layout" size="sm" options={HEADER_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as SiteHeaderVariant)} />
      <div ref={scroller} className="relative h-[440px] overflow-y-auto overflow-x-hidden rounded-panel bg-page kiln-glass-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <SiteHeader
          variant={variant}
          brand={{ name: "Fieldnote", href: "/", mark: <NotebookPen className="size-5" /> }}
          items={HEADER_ITEMS}
          value={section}
          onValueChange={setSection}
          onNavigate={(destination, event) => {
            event.preventDefault();
            setOpened(destination.label);
          }}
          secondaryAction={{ label: "Sign in", href: "/login" }}
          primaryAction={{ label: "Start free trial", href: "/signup" }}
          scrollContainer={scroller}
        />
        <div className="mx-auto grid max-w-[720px] gap-4 px-6 pb-16 pt-14 text-center">
          <p className="m-0 text-label font-medium text-ink-muted">Pricing</p>
          <p className="m-0 text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink">Plans that grow with your team</p>
          {[
            ["Starter", "Free for one person and three projects."],
            ["Team", "$9 per member each month for shared planners and unlimited projects."],
            ["Business", "$18 per member each month with single sign-on and audit logs."],
          ].map(([plan, description]) => (
            <div key={plan} className="rounded-panel bg-panel p-6 text-left shadow-resting dark:bg-float">
              <p className="m-0 text-title-sm font-medium text-ink">{plan}</p>
              <p className="m-0 mt-1 text-body text-ink-muted">{description}</p>
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}
