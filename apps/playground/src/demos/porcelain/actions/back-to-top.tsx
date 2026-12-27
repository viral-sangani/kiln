"use client";

import { BackToTop } from "@kiln/ui/porcelain";
import { useRef } from "react";

// ─── Back to top ────────────────────────────────────────────────────────────────────────────────
const CHANGELOG = [
  { version: "4.2", text: "Invoices can now be split into instalments, each with its own due date and reminder." },
  { version: "4.1", text: "The customer list loads twice as fast, and search now matches email addresses and notes." },
  { version: "4.0", text: "A new editor for quotes, with line-item templates, tax presets and a live preview." },
  { version: "3.9", text: "Payment links can be shared by QR code, and paid links close themselves automatically." },
  { version: "3.8", text: "Reports gained a cash-flow view, with exports to CSV and a weekly email digest." },
  { version: "3.7", text: "Two-factor sign-in, recovery codes and a list of active sessions you can sign out of." },
];

export default function BackToTopDemo() {
  const log = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-sm">
      {/* A scroll box needs a name and a tab stop so keyboard users can scroll it. */}
      <div ref={log} tabIndex={0} role="region" aria-label="Changelog" className="h-64 overflow-y-auto rounded-panel bg-panel p-4 pb-12 shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal">
        <p className="mb-3 text-caption text-ink-muted">Scroll down the changelog</p>
        {CHANGELOG.map((entry) => (
          <section key={entry.version} className="mb-6">
            <h3 className="text-body font-medium leading-5 text-ink">Version {entry.version}</h3>
            <p className="mt-1 text-body leading-6 text-ink-muted">{entry.text}</p>
          </section>
        ))}
      </div>
      {/* Not fixed: place it over its scroll box, or with `fixed right-6 bottom-6` for the page. */}
      <BackToTop target={log} threshold={120} className="absolute right-3 bottom-3" />
    </div>
  );
}
