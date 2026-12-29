"use client";

import { ResizablePanel, ResizablePanels } from "@kilnui/react/porcelain";
import { Archive, Inbox, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* Resizable panels: a mail layout with folders, a list and a reading pane that can collapse. */
const FOLDERS = [
  { name: "Inbox", icon: <Inbox />, count: 12 },
  { name: "Sent", icon: <Send /> },
  { name: "Archive", icon: <Archive /> },
];

const MESSAGES = [
  { from: "Maya Okafor", subject: "Venue shortlist for the offsite", time: "9:41" },
  { from: "Build bot", subject: "Nightly build passed on main", time: "8:02" },
  { from: "Jonas Pereira", subject: "Notes from the pricing review", time: "Yesterday" },
];

export default function ResizablePanelsDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (!frame.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCompact(entry.contentRect.width < 565);
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} className="h-72 w-full overflow-hidden rounded-panel bg-panel shadow-resting">
      <ResizablePanels key={compact ? "compact" : "full"} label="Mail layout">
        <ResizablePanel id="folders" label="Folders" defaultSize={22} minSize={compact ? 48 : 140} collapsible className="@container/folders bg-inset">
          <ul className="flex flex-col gap-0.5 p-2">
            {FOLDERS.map((f) => (
              <li key={f.name} className="flex items-center justify-center gap-2 rounded-control px-2 py-2 text-body text-ink [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-muted">
                {f.icon}
                <span className="flex-1 @max-[128px]/folders:sr-only">{f.name}</span>
                {f.count ? <span className="text-label tabular-nums text-ink-muted @max-[128px]/folders:sr-only">{f.count}</span> : null}
              </li>
            ))}
          </ul>
        </ResizablePanel>
        <ResizablePanel id="list" label="Messages" defaultSize={compact ? 78 : 38} minSize={200}>
          <ul className="flex flex-col divide-y divide-line-soft overflow-y-auto">
            {MESSAGES.map((m) => (
              <li key={m.subject} className="flex flex-col gap-0.5 px-3 py-2.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-body font-medium text-ink">{m.from}</span>
                  <span className="shrink-0 text-caption text-ink-muted">{m.time}</span>
                </span>
                <span className="text-label leading-5 text-ink-muted">{m.subject}</span>
              </li>
            ))}
          </ul>
        </ResizablePanel>
        {!compact && (
          <ResizablePanel id="reader" label="Reading pane" defaultSize={40} minSize={220} collapsible>
            <article className="flex flex-col gap-2 overflow-y-auto p-4">
              <h3 className="text-title-sm font-medium text-ink">Venue shortlist for the offsite</h3>
              <p className="text-body leading-5 text-ink-muted">
                Three places can take all of us in March. The lake house has the best rooms; the city loft is easiest to reach.
              </p>
            </article>
          </ResizablePanel>
        )}
      </ResizablePanels>
    </div>
  );
}
