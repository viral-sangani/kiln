"use client";

import { TaskCheck } from "@kilnui/react/porcelain";
import { CircleDot, Code, FolderKanban, GitPullRequest, House, Inbox, Palette, Receipt, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  WorkspaceSidebar,
  type WorkspaceSidebarSection,
  type WorkspaceSidebarWorkspace,
} from "@kilnui/react/porcelain/blocks";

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
          { id: "website-backlog", label: "Backlog", href: "#website-backlog", badge: 1 },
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

const TASKS = [
  { id: "site", title: "Map the new navigation", owner: "Lucía", views: ["website-roadmap", "my-issues", "design-system", "reviews"] },
  { id: "search", title: "Test mobile search", owner: "Kai", views: ["website-roadmap", "inbox", "engineering"] },
  { id: "cta", title: "Review the checkout flow", owner: "Tara", views: ["website-roadmap", "inbox", "billing", "design-critiques"] },
  { id: "copy", title: "Sign off on launch copy", owner: "Lucía", views: ["website-roadmap", "my-issues", "website-specs"] },
  { id: "push", title: "Fix duplicate push alerts", owner: "Kai", views: ["mobile-releases", "mobile-board", "inbox", "engineering"] },
  { id: "beta", title: "Send the beta to testers", owner: "Tara", views: ["mobile-releases", "mobile-board", "inbox"] },
  { id: "redirect", title: "Redirect the old landing page", owner: "Lucía", views: ["website-backlog", "my-issues", "engineering"] },
];

export default function WorkspaceSidebarDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.contentRect.width < 540;
      if (next !== compact) {
        setCompact(next);
        setCollapsed(next);
      }
    });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, [compact]);
  const [sections, setSections] = useState(WORKSPACE_SECTIONS);
  const [active, setActive] = useState({ id: "website-roadmap", label: "Roadmap" });
  const [workspace, setWorkspace] = useState("copperline");
  const [done, setDone] = useState<Record<string, boolean>>({ "copperline/site": true });
  const tasks = TASKS.filter((task) => active.id === "home" || task.views.includes(active.id));
  return (
    <div ref={frame} className="kiln-glass-canvas flex h-[620px] gap-2 rounded-panel-lg bg-page p-2">
      <WorkspaceSidebar
        headingLevel={3}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        className={`rounded-[max(0px,calc(var(--kiln-radius-panel-lg)-0.5rem))]! ${compact && !collapsed ? "min-w-full max-w-full" : ""}`}
        workspaces={WORKSPACES}
        workspaceId={workspace}
        onWorkspaceChange={setWorkspace}
        sections={sections}
        activeId={active.id}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive({ id: item.id, label: item.label });
          if (compact) setCollapsed(true);
        }}
        onItemCreate={(sectionId, label) =>
          setSections((list) =>
            list.map((section) =>
              section.id === sectionId
                ? { ...section, items: [...section.items, { id: `${sectionId}-${section.items.length + 1}`, label, icon: <FolderKanban strokeWidth={1.5} />, href: "#new" }] }
                : section,
            ),
          )
        }
        user={{ name: "Lucía Ferrer", detail: "lucia@copperline.studio" }}
      />
      <div hidden={compact && !collapsed} className="kiln-glass-panel min-w-0 flex-1 overflow-y-auto rounded-[max(0px,calc(var(--kiln-radius-panel-lg)-0.5rem))] bg-panel p-3 shadow-resting @md:p-4">
        <p className="truncate text-caption text-ink-muted">{WORKSPACES.find((item) => item.id === workspace)?.name}</p>
        <h3 className="mb-4 truncate text-title font-medium leading-7 text-ink">{active.label}</h3>
        <div className="flex flex-col gap-2">
          {tasks.map((task) => {
            const key = workspace + "/" + task.id;
            return (
              <TaskCheck key={key} description={task.owner} checked={done[key] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [key]: next }))}>
                {task.title}
              </TaskCheck>
            );
          })}
          {!tasks.length && <p className="text-body text-ink-muted">No tasks yet</p>}
        </div>
      </div>
    </div>
  );
}
