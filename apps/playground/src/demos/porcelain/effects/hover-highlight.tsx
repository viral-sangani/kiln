"use client";

import { HoverHighlight } from "@kilnui/react/porcelain";
import { Accessibility, CalendarDays, MapPin, Telescope, Ticket } from "lucide-react";
import { useState } from "react";

/* Hover highlight: a visitor guide's menu, whose pill glides to the item under the pointer or keyboard focus. */
const SECTIONS = [
  { id: "tonight", label: "Tonight's sky", icon: <Telescope /> },
  { id: "tickets", label: "Tickets", icon: <Ticket /> },
  { id: "events", label: "Events", icon: <CalendarDays /> },
  { id: "getting-here", label: "Getting here", icon: <MapPin /> },
  { id: "access", label: "Accessibility", icon: <Accessibility /> },
];

export default function HoverHighlightDemo() {
  const [current, setCurrent] = useState("tonight");
  return (
    <nav aria-label="Visitor guide" className="w-full max-w-60 rounded-panel bg-panel p-1.5 shadow-resting">
      <HoverHighlight as="ul" insetX={0} className="flex flex-col gap-0.5">
        {SECTIONS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={current === item.id ? "page" : undefined}
              onClick={() => setCurrent(item.id)}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-3 text-start text-body text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-signal aria-[current=page]:font-medium aria-[current=page]:text-ink [&_svg]:size-4"
            >
              {item.icon}
              {item.label}
            </button>
          </li>
        ))}
      </HoverHighlight>
    </nav>
  );
}
