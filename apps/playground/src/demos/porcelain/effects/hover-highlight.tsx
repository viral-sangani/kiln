"use client";

import { HoverHighlight } from "@kiln/ui/porcelain";
import { Bell, CreditCard, Plug, User, Users } from "lucide-react";
import { useState } from "react";

/* Hover highlight: a settings menu whose pill glides to the pointed or focused item. */
const SETTINGS = [
  { id: "profile", label: "Profile", icon: <User /> },
  { id: "notifications", label: "Notifications", icon: <Bell /> },
  { id: "billing", label: "Billing", icon: <CreditCard /> },
  { id: "team", label: "Team members", icon: <Users /> },
  { id: "integrations", label: "Integrations", icon: <Plug /> },
];

export default function HoverHighlightDemo() {
  const [current, setCurrent] = useState("profile");
  return (
    <nav aria-label="Settings" className="w-full max-w-60 rounded-panel bg-panel p-1.5 shadow-resting">
      <HoverHighlight as="ul" insetX={0} className="flex flex-col gap-0.5">
        {SETTINGS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={current === item.id ? "page" : undefined}
              onClick={() => setCurrent(item.id)}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-3 text-left text-body text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-signal aria-[current=page]:font-medium aria-[current=page]:text-ink [&_svg]:size-4"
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
