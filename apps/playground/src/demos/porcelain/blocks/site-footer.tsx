"use client";

import { SegmentedControl } from "@kilnui/react/porcelain";
import {
  SiteFooter,
  type SiteFooterColumn,
  type SiteFooterLink,
  type SiteFooterVariant,
} from "@kilnui/react/porcelain/blocks";
import { NotebookPen, Rss } from "lucide-react";
import { useState } from "react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Site footer ────────────────────────────────────────────────────────────────────────────────
const FOOTER_COLUMNS: SiteFooterColumn[] = [
  { title: "Product", links: [{ label: "Inbox", href: "/product/inbox" }, { label: "Planner", href: "/product/planner" }, { label: "Automations", href: "/product/automations" }, { label: "Pricing", href: "/pricing" }] },
  { title: "Resources", links: [{ label: "Guides", href: "/guides" }, { label: "Changelog", href: "/changelog" }, { label: "Help center", href: "/help" }, { label: "API docs", href: "https://docs.fieldnote.example", external: true }] },
  { title: "Company", links: [{ label: "About", href: "/about" }, { label: "Customers", href: "/customers" }, { label: "Careers", href: "/careers" }, { label: "Contact", href: "/contact" }] },
];

const FOOTER_LEGAL: SiteFooterLink[] = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookies" },
];

const FOOTER_SOCIALS: SiteFooterLink[] = [
  { label: "GitHub", href: "https://github.example/fieldnote", external: true },
  { label: "LinkedIn", href: "https://linkedin.example/fieldnote", external: true },
  { label: "RSS feed", href: "/changelog.rss", icon: <Rss /> },
];

const FOOTER_VARIANTS = [
  { value: "columns", label: "Columns" },
  { value: "minimal", label: "Minimal" },
  { value: "wordmark", label: "Wordmark" },
];

export default function SiteFooterDemo() {
  const [variant, setVariant] = useState<SiteFooterVariant>("columns");
  const [opened, setOpened] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Footer layout" size="sm" options={FOOTER_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as SiteFooterVariant)} />
      <div className="overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <SiteFooter
          variant={variant}
          brand={{ name: "Fieldnote", href: "/", mark: <NotebookPen className="size-5" /> }}
          tagline="Notes, plans and requests for teams that ship."
          columns={FOOTER_COLUMNS}
          legal={FOOTER_LEGAL}
          socials={FOOTER_SOCIALS}
          newsletter={{
            title: "Get the monthly release notes",
            description: "One email a month. Unsubscribe anytime.",
            placeholder: "you@company.com",
            onSubscribe: () => wait(900),
          }}
          status={{ label: "All systems normal", tone: "success", href: "https://status.fieldnote.example" }}
          year={2026}
          onNavigate={(link, event) => {
            event.preventDefault();
            setOpened(link.label);
          }}
          className="border-t-0"
        />
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}
