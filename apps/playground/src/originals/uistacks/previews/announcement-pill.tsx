/* The same scene as Kiln's announcement-pill demo, built from the UI Stacks original. */
import { AnnouncementPill } from "../components/marketing/announcement-pill";
import { useState } from "react";

// ─── Announcement pill ──────────────────────────────────────────────────────────────────────────
const ANNOUNCEMENTS = [
  { tag: "New", line: "Kiln 2.4 brings charts that follow your theme" },
  { tag: "Beta", line: "Kiln Studio: edit your tokens visually" },
  { tag: "Guide", line: "Move from hex codes to tokens in an afternoon" },
];

export default function AnnouncementPillDemo() {
  const [index, setIndex] = useState(0);
  const current = ANNOUNCEMENTS[index];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <AnnouncementPill tag={current.tag} onClick={() => setIndex((i) => (i + 1) % ANNOUNCEMENTS.length)}>
        {current.line}
      </AnnouncementPill>
      <AnnouncementPill tag={false} arrow={false}>
        Free for teams of up to five
      </AnnouncementPill>
    </div>
  );
}
