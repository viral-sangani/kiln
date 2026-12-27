"use client";

import { AvatarGroup, Badge } from "@kilnui/react/porcelain";
import { PageHeader, type PageHeaderTab } from "@kilnui/react/porcelain/blocks";
import { Archive, Bell, BellRing, CalendarDays, FileText, Link2, Megaphone, Plus } from "lucide-react";
import { useState } from "react";

// ─── Page header ────────────────────────────────────────────────────────────────────────────────
const PROJECT_MEMBERS = [{ name: "Maya Ortiz" }, { name: "Sam Okafor" }, { name: "Priya Nair" }, { name: "Leo Brandt" }, { name: "Ines Duarte" }];

const PROJECT_ISSUES = [
  { id: "ONB-214", title: "Welcome email links to the old help center" },
  { id: "ONB-211", title: "Skip button on step two has no focus style" },
  { id: "ONB-209", title: "Invite teammates step loses typed addresses on back" },
  { id: "ONB-207", title: "Workspace name field accepts only 24 characters" },
  { id: "ONB-205", title: "Show progress across the five setup steps" },
  { id: "ONB-203", title: "Import from spreadsheet times out above 2,000 rows" },
  { id: "ONB-198", title: "Copy for the empty planner is out of date" },
  { id: "ONB-196", title: "Calendar connect fails silently on a revoked token" },
];

const PROJECT_UPDATES = [
  { who: "Maya Ortiz", date: "Mar 14", text: "Step two is live for 20% of new workspaces. Completion is up 6 points so far." },
  { who: "Sam Okafor", date: "Mar 7", text: "The import step now streams rows, so large spreadsheets no longer block the flow." },
  { who: "Priya Nair", date: "Feb 28", text: "Interviews done. People want to see how many steps are left before they start." },
];

const PROJECT_FILES = ["Onboarding flow v4", "Interview notes, round two", "Activation baseline", "Welcome email copy", "Rollout plan"];

export default function PageHeaderDemo() {
  const [tab, setTab] = useState("issues");
  const [following, setFollowing] = useState(false);
  const [issues, setIssues] = useState(PROJECT_ISSUES);
  const [note, setNote] = useState("");
  const tabs: PageHeaderTab[] = [
    { value: "overview", label: "Overview" },
    { value: "issues", label: "Issues", count: issues.length },
    { value: "updates", label: "Updates", count: PROJECT_UPDATES.length },
    { value: "files", label: "Files", count: PROJECT_FILES.length },
  ];
  return (
    <div className="flex w-full flex-col gap-3">
      <PageHeader
        className="h-[560px] rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]"
        breadcrumbs={[
          { label: "Quarry", href: "/" },
          { label: "Projects", href: "/projects" },
          { label: "Mobile onboarding" },
        ]}
        onBreadcrumbNavigate={(item, _index, event) => {
          event.preventDefault();
          setNote(`Opened ${item.label}`);
        }}
        title="Mobile onboarding"
        status={
          <Badge tone="success" dot>
            On track
          </Badge>
        }
        description="Shortening the first-run flow to three steps and rolling it out to new workspaces from April 2."
        meta={
          <>
            <AvatarGroup people={PROJECT_MEMBERS} size="xs" max={4} aria-label="Project members" />
            <span>
              Led by <span className="font-medium text-ink">Maya Ortiz</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden size={14} strokeWidth={1.75} />
              Target Apr 2
            </span>
          </>
        }
        actions={[
          { id: "follow", label: following ? "Following" : "Follow", icon: following ? <BellRing /> : <Bell />, onSelect: () => setFollowing((on) => !on) },
          { id: "share", label: "Share update", icon: <Megaphone />, onSelect: () => setNote("Update shared with the project team") },
        ]}
        menu={[
          { id: "copy", label: "Copy link", icon: <Link2 />, onSelect: () => setNote("Link copied") },
          { id: "archive", label: "Archive project", icon: <Archive />, tone: "danger", onSelect: () => setNote("Project archived") },
        ]}
        primaryAction={{
          id: "new",
          label: "New issue",
          icon: <Plus />,
          onSelect: () => {
            setIssues((list) => [{ id: `ONB-${215 + list.length - PROJECT_ISSUES.length}`, title: "Untitled issue" }, ...list]);
            setTab("issues");
            setNote("Issue created");
          },
        }}
        tabs={tabs}
        value={tab}
        onValueChange={setTab}
        tabsLabel="Project sections"
      >
        {(current) =>
          current === "issues" ? (
            <ul className="m-0 list-none p-0">
              {issues.map((issue) => (
                <li key={issue.id} className="flex min-h-[52px] items-center gap-3 border-b border-line-soft text-body last:border-b-0">
                  <span className="w-[72px] shrink-0 text-label tabular-nums text-ink-faint">{issue.id}</span>
                  <span className="min-w-0 flex-1 truncate text-ink">{issue.title}</span>
                </li>
              ))}
            </ul>
          ) : current === "updates" ? (
            <ol className="m-0 grid list-none gap-6 p-0">
              {PROJECT_UPDATES.map((update) => (
                <li key={update.date} className="grid gap-1">
                  <span className="text-label text-ink-muted">
                    <span className="font-medium text-ink">{update.who}</span> · {update.date}
                  </span>
                  <p className="m-0 max-w-[60ch] text-body leading-[22px] text-ink-muted">{update.text}</p>
                </li>
              ))}
            </ol>
          ) : current === "files" ? (
            <ul className="m-0 list-none p-0">
              {PROJECT_FILES.map((file) => (
                <li key={file} className="flex min-h-12 items-center gap-3 border-b border-line-soft text-body text-ink last:border-b-0">
                  <FileText aria-hidden size={16} className="text-ink-muted" />
                  {file}
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid min-h-[600px] content-start gap-4 text-body leading-[22px] text-ink-muted">
              <p className="m-0 max-w-[60ch]">Three of five milestones are done. Scroll this body: the header condenses to one row, and its title leads back to the top.</p>
              <p className="m-0 max-w-[60ch]">Narrow the window: Follow and Share update fold into the More actions menu, and New issue keeps its icon.</p>
            </div>
          )
        }
      </PageHeader>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}
