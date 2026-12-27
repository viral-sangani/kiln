"use client";

import { IconButton } from "@kiln/ui/porcelain";
import { FolderKanban, House, Inbox, Settings } from "lucide-react";
import { useState } from "react";
import {
  WorkspaceSidebar,
  type WorkspaceSidebarSection,
  type WorkspaceSidebarWorkspace,
} from "@kiln/ui/porcelain/blocks";
import { CircleDot, Code, GitPullRequest, Palette, Receipt, Smartphone } from "lucide-react";

const WORKSPACES: WorkspaceSidebarWorkspace[] = [
  { id: "copperline", name: "Copperline Studio", detail: "Team plan · 12 members" },
  { id: "copperline-labs", name: "Copperline Labs", detail: "Free plan · 3 members" },
  { id: "west-dock", name: "West Dock Clients", detail: "Business plan · 41 members" },
];

const WORKSPACE_SECTIONS: WorkspaceSidebarSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 4 },
      { id: "my-issues", label: "My issues", icon: <CircleDot strokeWidth={1.5} />, href: "#my-issues" },
      { id: "reviews", label: "Reviews", icon: <GitPullRequest strokeWidth={1.5} />, href: "#reviews", badge: "New" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    addLabel: "New project",
    items: [
      {
        id: "website",
        label: "Website refresh",
        icon: <FolderKanban strokeWidth={1.5} />,
        children: [
          { id: "website-roadmap", label: "Roadmap", href: "#website-roadmap" },
          { id: "website-backlog", label: "Backlog", href: "#website-backlog", badge: 12 },
          { id: "website-specs", label: "Specs", href: "#website-specs" },
        ],
      },
      {
        id: "mobile",
        label: "Mobile app",
        icon: <Smartphone strokeWidth={1.5} />,
        children: [
          { id: "mobile-board", label: "Board", href: "#mobile-board" },
          { id: "mobile-releases", label: "Releases", href: "#mobile-releases", badge: 2 },
        ],
      },
      { id: "billing", label: "Billing v2", icon: <Receipt strokeWidth={1.5} />, href: "#billing" },
    ],
  },
  {
    id: "teams",
    label: "Teams",
    items: [
      {
        id: "design",
        label: "Design",
        icon: <Palette strokeWidth={1.5} />,
        children: [
          { id: "design-critiques", label: "Critiques", href: "#design-critiques" },
          { id: "design-system", label: "Design system", href: "#design-system" },
        ],
      },
      { id: "engineering", label: "Engineering", icon: <Code strokeWidth={1.5} />, href: "#engineering" },
    ],
  },
];

export default function WorkspaceSidebarDemo() {
  const [sections, setSections] = useState(WORKSPACE_SECTIONS);
  const [active, setActive] = useState({ id: "website-roadmap", label: "Roadmap" });
  return (
    <div className="flex h-[620px] gap-3 rounded-nested bg-page p-2 ring-1 ring-line-soft">
      <WorkspaceSidebar
        headingLevel={3}
        workspaces={WORKSPACES}
        defaultWorkspaceId="copperline"
        sections={sections}
        activeId={active.id}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive({ id: item.id, label: item.label });
        }}
        onItemCreate={(sectionId, label) =>
          setSections((list) =>
            list.map((section) =>
              section.id === sectionId
                ? { ...section, items: [...section.items, { id: `${sectionId}-${Date.now()}`, label, icon: <FolderKanban strokeWidth={1.5} />, href: "#new" }] }
                : section,
            ),
          )
        }
        user={{ name: "Lucía Ferrer", detail: "lucia@copperline.studio" }}
        userAction={
          <IconButton aria-label="Account settings" size="xs" variant="ghost">
            <Settings strokeWidth={1.5} />
          </IconButton>
        }
      />
      <div className="hidden min-w-0 flex-1 flex-col gap-3 p-4 sm:flex">
        <p className="text-title font-medium leading-7 text-ink">{active.label}</p>
        <p className="max-w-prose text-body leading-6 text-ink-muted">Press / to search the sidebar. Every item filters, groups included, and the matches open.</p>
        <div className="mt-2 h-40 rounded-nested bg-inset" />
        <div className="h-24 rounded-nested bg-inset" />
      </div>
    </div>
  );
}
