"use client";

import { AnnouncementPill } from "@kilnui/react/porcelain";
import { useState } from "react";

// Press the first pill to roll to the next notice.
const NOTICES = [
  { tag: "New", line: "Order your Saturday loaf" },
  { tag: "Back", line: "Hot cross buns are back" },
  { tag: "Closed", line: "Summer break, 11–18 August" },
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
