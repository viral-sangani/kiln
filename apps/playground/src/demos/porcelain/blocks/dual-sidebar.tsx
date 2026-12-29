"use client";

import { Avatar, IconButton } from "@kilnui/react/porcelain";
import { DualSidebar, type DualSidebarRailItem, type DualSidebarSection } from "@kilnui/react/porcelain/blocks";
import { BookOpen, Bookmark, Camera, FileText, Image, Layers, Link2, Map, Pin, Tent } from "lucide-react";
import { useState } from "react";

const SPACES: DualSidebarRailItem[] = [
  { id: "studio", label: "Studio", icon: <Camera /> },
  { id: "trail", label: "Field trips", icon: <Tent /> },
];

const FILES = [
  { name: "Lookbook selects", type: "images", folder: "ideas", space: "studio", icon: <Image /> },
  { name: "Camera hire", type: "links", folder: "reading", space: "studio", icon: <Link2 /> },
  { name: "Location shortlist", type: "notes", folder: "ideas", space: "studio", icon: <Map /> },
  { name: "Lighting diagrams", type: "images", folder: "reading", space: "studio", icon: <Image /> },
  { name: "Shoot schedule", type: "notes", folder: "reading", space: "studio", icon: <FileText /> },
  { name: "Ridge walk", type: "images", folder: "ideas", space: "trail", icon: <Image /> },
  { name: "Route map", type: "links", folder: "reading", space: "trail", icon: <Map /> },
  { name: "Packing list", type: "notes", folder: "reading", space: "trail", icon: <FileText /> },
];

const SECTIONS: DualSidebarSection[] = [
  {
    id: "collections",
    label: "Collections",
    items: [
      { id: "reading", label: "Reading list", icon: <BookOpen /> },
      { id: "ideas", label: "Inspiration", icon: <Bookmark /> },
    ],
  },
];

const FORMATS = [
  { id: "images", label: "Images", icon: <Image /> },
  { id: "links", label: "Links", icon: <Link2 /> },
  { id: "notes", label: "Notes", icon: <FileText /> },
];

export default function DualSidebarDemo() {
  const [space, setSpace] = useState("studio");
  const [active, setActive] = useState("all");
  const [pinned, setPinned] = useState(["Location shortlist", "Shoot schedule", "Route map"]);
  const files = FILES.filter((file) => file.space === space);
  const nav = [
    { id: "all", label: "Everything", icon: <Layers />, count: files.length },
    { id: "pinned", label: "Pinned", icon: <Pin />, count: files.filter((file) => pinned.includes(file.name)).length },
  ];
  const title = [...nav, ...FORMATS, ...SECTIONS.flatMap((section) => section.items)].find((item) => item.id === active)?.label;
  const visible = files.filter((file) => active === "all" || active === file.type || active === file.folder || (active === "pinned" && pinned.includes(file.name)));

  return (
    <div className="kiln-glass-canvas flex h-[560px] gap-2 rounded-panel-lg bg-page p-2">
      <DualSidebar
        headingLevel={3}
        className="shrink-0"
        title={SPACES.find((item) => item.id === space)?.label}
        rail={[SPACES]}
        space={space}
        onSpaceChange={setSpace}
        brand={<span aria-hidden className="size-3.5 rounded-full border-[2.5px] border-ink" />}
        account={<Avatar name="Tomás Ibarra" size="sm" />}
        nav={nav}
        more={[FORMATS]}
        sections={SECTIONS}
        active={active}
        onActiveChange={setActive}
        resizable
        shortcut="["
      />
      <div className="kiln-glass-panel min-w-0 flex-1 overflow-y-auto rounded-panel bg-panel p-3 shadow-resting @md:p-4">
        <h3 className="mb-3 truncate text-title font-medium leading-7 text-ink">{title}</h3>
        <ul className="divide-y divide-line-soft">
          {visible.map((file) => {
            const selected = pinned.includes(file.name);
            return (
              <li key={file.name} className="flex items-center gap-2 py-3 text-body text-ink">
                <span aria-hidden className="shrink-0 text-ink-muted [&_svg]:size-4">{file.icon}</span>
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <IconButton
                  size="sm"
                  variant={selected ? "soft" : "ghost"}
                  aria-label={`Pin ${file.name}`}
                  aria-pressed={selected}
                  onClick={() => setPinned(selected ? pinned.filter((name) => name !== file.name) : [...pinned, file.name])}
                >
                  <Pin />
                </IconButton>
              </li>
            );
          })}
        </ul>
        {!visible.length && <p className="text-body text-ink-muted">No pinned files</p>}
      </div>
    </div>
  );
}
