"use client";

import { ChangelogFeed, type ChangelogFeedEntry } from "@kilnui/react/porcelain/blocks";
import { ArrowUpRight } from "lucide-react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Tidewater is a tide and wind forecast app for people who sail and paddle. Everything here is made up, and the
// block takes all of it through props.
const CF_ENTRIES: ChangelogFeedEntry[] = [
  {
    id: "saved-spots",
    date: "2026-12-09",
    version: "4.2.0",
    kind: "new",
    title: "Saved spots",
    summary: "Pin the harbours and beaches you go to, and open their forecast in one click.",
    details: ["Drag pinned spots to reorder them.", "Each spot remembers the boat or board you last checked it for.", "Share a spot with your club, or keep it to yourself."],
  },
  {
    id: "offline-charts",
    date: "2026-12-02",
    version: "4.1.2",
    kind: "improved",
    title: "Forecasts load without signal",
    summary: "The next three days of your saved spots download overnight, so they open at sea.",
    details: ["Downloads wait for Wi-Fi unless you turn that off in Settings."],
  },
  {
    id: "dst-shift",
    date: "2026-12-02",
    version: "4.1.2",
    kind: "fixed",
    title: "Tide times no longer jump an hour when the clocks change",
    summary: "On the night the clocks went back in October, high water showed an hour late.",
  },
  {
    id: "forecast-cli",
    date: "2026-11-18",
    version: "4.1.0",
    kind: "new",
    title: "Forecasts from the command line",
    summary: "Pull a spot's tides and wind into a spreadsheet or a club newsletter from your terminal.",
    details: ["Authenticate with a personal token.", "CSV and JSON, in your units."],
    media: {
      type: "code",
      title: "weekend.sh",
      language: "bash",
      code: 'tidewater forecast \\\n  --spot "Falmouth" \\\n  --days 3 \\\n  --format csv',
    },
  },
  {
    id: "calm-days",
    date: "2026-11-04",
    version: "4.0.0",
    kind: "improved",
    title: "A calmer week view",
    summary: "Days under 5 knots fold away, and each day's best window sits beside its date.",
  },
  {
    id: "southern-arrows",
    date: "2026-10-27",
    version: "3.9.3",
    kind: "fixed",
    title: "Wind arrows point the right way south of the equator",
    summary: "Arrows showed where the wind blew to instead of where it came from in the southern hemisphere.",
  },
  {
    id: "spot-notes",
    date: "2026-10-14",
    version: "3.9.0",
    kind: "new",
    title: "Notes on spots",
    summary: "Write down where to launch, where the rocks are, and when the car park fills up.",
    details: ["Notes sync to everyone you share the spot with.", "A note can pin itself to a tide height, such as 'only above 2 m'."],
  },
  {
    id: "keyboard-hours",
    date: "2026-09-30",
    version: "3.8.1",
    kind: "improved",
    title: "Step through the hours with the keyboard",
    summary: "Left and right move an hour, Shift moves a day, and the readout follows.",
  },
  {
    id: "midnight-tide",
    date: "2026-09-16",
    version: "3.8.0",
    kind: "fixed",
    title: "High tides near midnight stay on the right day",
    summary: "A high tide at 23:50 in another time zone could appear under the next day.",
  },
];

export default function ChangelogFeedExample() {
  return (
    <ChangelogFeed
      entries={CF_ENTRIES}
      description="Version 4.2 shipped on December 9, 2026."
      onSubscribe={() => wait(900)}
      endNote={
        <>
          That's everything since 3.8 in September.{" "}
          <a href="#archive" className="inline-flex items-center gap-0.5 font-medium text-ink underline underline-offset-2">
            Older releases
            <ArrowUpRight aria-hidden size={14} strokeWidth={1.75} />
          </a>
        </>
      }
    />
  );
}
