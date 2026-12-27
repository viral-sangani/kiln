"use client";

import { ChangelogFeed, type ChangelogFeedEntry } from "@kiln/ui/porcelain/blocks";
import { ArrowUpRight } from "lucide-react";

// Sample data is invented for the playground. The blocks take everything through props.
/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const CF_ENTRIES: ChangelogFeedEntry[] = [
  {
    id: "saved-views",
    date: "2026-12-09",
    version: "3.9.0",
    kind: "new",
    title: "Saved views",
    summary: "Pin a filtered list to the sidebar and come back to it in one click.",
    details: ["Save any combination of filters, sort and grouping.", "Drag pinned views to reorder them.", "Share a view with your team, or keep it to yourself."],
  },
  {
    id: "csv-export",
    date: "2026-12-02",
    version: "3.8.2",
    kind: "improved",
    title: "Faster CSV exports",
    summary: "Exports of a year of entries now finish in seconds instead of minutes.",
    details: ["Large exports stream as they are built, so the download starts at once."],
  },
  {
    id: "timer-drift",
    date: "2026-12-02",
    version: "3.8.2",
    kind: "fixed",
    title: "Timers no longer drift after sleep",
    summary: "A laptop waking from sleep could add a few seconds to a running timer.",
  },
  {
    id: "invoice-cli",
    date: "2026-11-18",
    version: "3.8.0",
    kind: "new",
    title: "Invoices from the command line",
    summary: "Export approved time as an invoice draft from your terminal or a CI job.",
    details: ["Authenticate with a workspace token.", "Drafts land in Invoices for a final check before sending."],
    media: {
      type: "code",
      title: "export-invoices.sh",
      language: "bash",
      code: "hourglass invoices draft \\\n  --client northwind \\\n  --period 2026-11 \\\n  --approved-only",
    },
  },
  {
    id: "week-view",
    date: "2026-11-04",
    version: "3.7.0",
    kind: "improved",
    title: "A calmer week view",
    summary: "Days with no entries fold away, and totals sit beside each day instead of below.",
  },
  {
    id: "rounding",
    date: "2026-10-27",
    version: "3.6.3",
    kind: "fixed",
    title: "Rounding on invoices matches the report",
    summary: "Invoices rounded each entry while reports rounded the total; both now round the total.",
  },
  {
    id: "approvals-notes",
    date: "2026-10-14",
    version: "3.6.0",
    kind: "new",
    title: "Notes on approvals",
    summary: "Leave a note when you approve or send back a week.",
    details: ["Notes appear beside the week for the person who logged it.", "Sent-back weeks show what to change at the top."],
  },
  {
    id: "keyboard-entry",
    date: "2026-09-30",
    version: "3.5.1",
    kind: "improved",
    title: "Keyboard entry everywhere",
    summary: "Type durations like 1h 30m in any cell, and move between days with the arrow keys.",
  },
  {
    id: "timezone-fix",
    date: "2026-09-16",
    version: "3.5.0",
    kind: "fixed",
    title: "Entries near midnight stay on the right day",
    summary: "Entries logged across midnight in another time zone could move to the next day.",
  },
];

export default function ChangelogFeedExample() {
  return (
    <ChangelogFeed
      entries={CF_ENTRIES}
      description="Version 3.9 shipped on December 9, 2026."
      onSubscribe={() => wait(900)}
      endNote={
        <>
          That's everything since 3.5 in September.{" "}
          <a href="#archive" className="inline-flex items-center gap-0.5 font-medium text-ink underline underline-offset-2">
            Older releases
            <ArrowUpRight aria-hidden size={14} strokeWidth={1.75} />
          </a>
        </>
      }
    />
  );
}
