"use client";

import { Avatar, IconButton } from "@kiln/ui/porcelain";
import {
  ResourceSidebar,
  type ResourceSidebarRailItem,
  type ResourceSidebarSection,
} from "@kiln/ui/porcelain/blocks";
import {
  Archive,
  BookOpen,
  Bookmark,
  CalendarDays,
  FileText,
  House,
  Image,
  Inbox,
  Layers,
  Link2,
  Pin,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { useState } from "react";

const RESOURCE_RAIL: ResourceSidebarRailItem[][] = [
  [
    { id: "home", label: "Home", icon: <House /> },
    { id: "inbox", label: "Inbox", icon: <Inbox />, dot: true },
    { id: "resources", label: "Resources", icon: <Layers /> },
    { id: "calendar", label: "Calendar", icon: <CalendarDays /> },
  ],
  [{ id: "new", label: "New", icon: <Plus />, action: true }],
];

const RESOURCE_SECTIONS: ResourceSidebarSection[] = [
  {
    id: "collections",
    label: "Collections",
    addLabel: "New collection",
    items: [
      { id: "col-reading", label: "Reading list", emoji: "📚", count: 18 },
      { id: "col-moodboard", label: "Moodboard", emoji: "🎨", count: 42 },
      { id: "col-recipes", label: "Weeknight recipes", emoji: "🥘", count: 9 },
    ],
  },
  {
    id: "shared",
    label: "Shared with me",
    items: [
      { id: "sh-handbook", label: "Team handbook", icon: <BookOpen /> },
      { id: "sh-roadmap", label: "Q3 roadmap", icon: <FileText /> },
    ],
  },
];

export default function ResourceSidebarDemo() {
  const [sections, setSections] = useState(RESOURCE_SECTIONS);
  const [active, setActive] = useState("everything");
  return (
    <div className="flex h-[560px] gap-3 rounded-nested bg-page p-2 ring-1 ring-line-soft">
      <ResourceSidebar
        headingLevel={3}
        rail={RESOURCE_RAIL}
        railFooter={[{ id: "settings", label: "Settings", icon: <Settings /> }]}
        defaultSpace="resources"
        brand={<span aria-hidden className="size-3.5 rounded-full border-[2.5px] border-ink" />}
        account={<Avatar name="Mira Chen" size="sm" />}
        action={
          <IconButton aria-label="Search resources" size="xs" variant="ghost">
            <Search />
          </IconButton>
        }
        nav={[
          { id: "everything", label: "Everything", icon: <Layers />, count: 214 },
          { id: "pinned", label: "Pinned", icon: <Pin />, count: 6 },
          { id: "bookmarks", label: "Bookmarks", icon: <Bookmark /> },
        ]}
        more={[
          [
            { id: "images", label: "Images", icon: <Image /> },
            { id: "links", label: "Links", icon: <Link2 /> },
          ],
          [
            { id: "archive", label: "Archive", icon: <Archive /> },
            { id: "trash", label: "Trash", icon: <Trash2 /> },
          ],
        ]}
        sections={sections}
        onSectionAdd={(sectionId) =>
          setSections((list) =>
            list.map((section) => (section.id === sectionId ? { ...section, items: [...section.items, { id: `${sectionId}-${section.items.length + 1}`, label: `Untitled ${section.items.length + 1}`, emoji: "📁" }] } : section)),
          )
        }
        footer={{ id: "import", label: "Import", icon: <Upload /> }}
        active={active}
        onActiveChange={setActive}
        resizable
        shortcut="["
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-panel bg-panel p-5 shadow-resting">
        <p className="text-body font-medium text-ink">Showing: {active}</p>
        <div className="grid flex-1 grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-nested bg-inset" />
          ))}
        </div>
      </div>
    </div>
  );
}
