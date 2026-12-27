"use client";

import { AnnouncementPill } from "@kilnui/react/porcelain";
import { useState } from "react";

// Press the first pill to roll to the next notice.
const NOTICES = [
  { tag: "New", line: "Weekly orders: your loaf, baked every Saturday" },
  { tag: "Back", line: "Hot cross buns until Easter Monday" },
  { tag: "Closed", line: "Summer break from 11 to 18 August" },
];

export default function AnnouncementPillDemo() {
  const [index, setIndex] = useState(0);
  const current = NOTICES[index];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <AnnouncementPill tag={current.tag} onClick={() => setIndex((i) => (i + 1) % NOTICES.length)}>
        {current.line}
      </AnnouncementPill>
      <AnnouncementPill tag={false} arrow={false}>
        Free collection from the shop on Mill Lane
      </AnnouncementPill>
    </div>
  );
}
