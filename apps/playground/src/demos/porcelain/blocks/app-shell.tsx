"use client";

import { Button, IconButton } from "@kilnui/react/porcelain";
import { AppShell, type AppShellNavSection } from "@kilnui/react/porcelain/blocks";
import { ChartColumn, Ellipsis, FolderKanban, House, Inbox, Settings, Share2, Users } from "lucide-react";
import { useState } from "react";

const NAV: AppShellNavSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 3 },
      { id: "reports", label: "Reports", icon: <ChartColumn strokeWidth={1.5} />, href: "#reports" },
      { id: "customers", label: "Customers", icon: <Users strokeWidth={1.5} />, href: "#customers" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "spring-launch", label: "Spring launch", icon: <FolderKanban strokeWidth={1.5} />, href: "#spring-launch" },
      { id: "pricing-page", label: "Pricing page", icon: <FolderKanban strokeWidth={1.5} />, href: "#pricing-page" },
    ],
  },
];

const LABELS: Record<string, string> = { home: "Home", inbox: "Inbox", reports: "Reports", customers: "Customers", "spring-launch": "Spring launch", "pricing-page": "Pricing page" };

export default function AppShellDemo() {
  const [active, setActive] = useState("reports");
  return (
    <div className="h-[540px] overflow-hidden rounded-nested ring-1 ring-line-soft">
      <AppShell
        embedded
        brand={
          <>
            <span aria-hidden className="grid size-6 place-items-center rounded-chip bg-contrast text-caption font-semibold text-on-contrast">
              K
            </span>
            Kiln
          </>
        }
        nav={NAV}
        activeId={active}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
        }}
        search={{ placeholder: "Search" }}
        user={{ name: "Ada Okafor", detail: "ada@example.com" }}
        userAction={
          <IconButton aria-label="Settings" size="xs" variant="ghost">
            <Settings strokeWidth={1.5} />
          </IconButton>
        }
        breadcrumbs={[{ label: "Workspace", href: "#workspace" }, { label: LABELS[active] }]}
        actions={
          <>
            <Button size="sm" variant="secondary" leadingIcon={<Share2 strokeWidth={1.5} />}>
              Share
            </Button>
            <IconButton aria-label="More actions" size="sm" variant="ghost">
              <Ellipsis strokeWidth={1.5} />
            </IconButton>
          </>
        }
      >
        <h3 className="text-title font-medium leading-7 text-ink">{LABELS[active]}</h3>
        <p className="mt-1 max-w-prose text-body leading-6 text-ink-muted">
          The content area scrolls on its own while the header and sidebar stay put. Narrow the window below 768 px of shell width and
          the sidebar moves into a drawer behind the menu button.
        </p>
        <div className="mt-5 grid gap-3 @xl/shell:grid-cols-3">
          {["Revenue", "Orders", "Refunds"].map((name) => (
            <div key={name} className="h-28 rounded-nested bg-inset p-4 text-label text-ink-muted">
              {name}
            </div>
          ))}
        </div>
        <div className="mt-3 h-64 rounded-nested bg-inset" />
      </AppShell>
    </div>
  );
}
