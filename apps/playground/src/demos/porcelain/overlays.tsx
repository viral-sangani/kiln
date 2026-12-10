import { Button, IconButton, Popover, Tooltip } from "@kiln/ui/porcelain";
import { AlarmClock, Bold, Italic, Strikethrough, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Demo } from "../types";
import { DropdownMenu, type DropdownMenuEntry } from "@kiln/ui/porcelain";
import { ContextMenu } from "@kiln/ui/porcelain";
import { HoverCard, HoverCardProfile } from "@kiln/ui/porcelain";
import { ArrowDownUp, Copy, FileText, Folder, Link2, Mail, MapPin, MoreHorizontal, Pencil, Share2, Star, Trash2 } from "lucide-react";

/* Popover: snooze an inbox thread. Picking a time closes the panel through its `close` API. */

const SNOOZE_TIMES = [
  { id: "later", label: "Later today", when: "6:00 PM" },
  { id: "tomorrow", label: "Tomorrow", when: "9:00 AM" },
  { id: "weekend", label: "This weekend", when: "Sat 9:00 AM" },
  { id: "next-week", label: "Next week", when: "Mon 9:00 AM" },
];

function PopoverDemo() {
  const [snoozed, setSnoozed] = useState<(typeof SNOOZE_TIMES)[number] | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <div className="flex items-center gap-3 rounded-control bg-inset p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-medium text-ink">Contract renewal for Q1</p>
          <p className="truncate text-label text-ink-muted">Priya Raman · 3 messages</p>
        </div>
        {/* In the body, so a tile that clips its overflow can't cut the panel off. */}
        <Popover
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<AlarmClock />}>
              Snooze
            </Button>
          }
          title="Snooze this thread"
          description="It leaves your inbox and comes back at the time you pick."
          showClose
          align="end"
          width={300}
          portal
        >
          {({ close }) => (
            <ul className="-mx-2 flex flex-col gap-0.5">
              {SNOOZE_TIMES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSnoozed(t);
                      close();
                    }}
                    className="flex h-9 w-full items-center justify-between gap-3 rounded-control-sm px-2 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
                  >
                    <span>{t.label}</span>
                    <span className="text-label tabular-nums text-ink-muted">{t.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      </div>
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p aria-live="polite" className="text-label text-ink-muted">
          {snoozed ? `Snoozed until ${snoozed.label.toLowerCase()}, ${snoozed.when}.` : "In your inbox"}
        </p>
        {snoozed && (
          <Button size="xs" variant="ghost" onClick={() => setSnoozed(null)}>
            Undo
          </Button>
        )}
      </div>
    </div>
  );
}

/* Tooltip: a formatting toolbar. One-line tips name each button and its shortcut; Undo gets the larger card. */

type Mark = "bold" | "italic" | "strike";

const MARKS: { id: Mark; label: string; keys: string[]; icon: ReactNode }[] = [
  { id: "bold", label: "Bold", keys: ["⌘", "B"], icon: <Bold /> },
  { id: "italic", label: "Italic", keys: ["⌘", "I"], icon: <Italic /> },
  { id: "strike", label: "Strikethrough", keys: ["⌘", "⇧", "X"], icon: <Strikethrough /> },
];

function TooltipDemo() {
  const [marks, setMarks] = useState<Mark[]>(["italic"]);
  const [history, setHistory] = useState<Mark[][]>([]);
  const toggle = (m: Mark) => {
    setHistory([...history, marks]);
    setMarks(marks.includes(m) ? marks.filter((x) => x !== m) : [...marks, m]);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setMarks(last);
    setHistory(history.slice(0, -1));
  };
  const style = `${marks.includes("bold") ? "font-semibold" : ""} ${marks.includes("italic") ? "italic" : ""} ${marks.includes("strike") ? "line-through" : ""}`;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5">
      <div role="group" aria-label="Text formatting" className="flex items-center gap-1 rounded-control bg-panel p-1 shadow-resting">
        {MARKS.map((m) => (
          <Tooltip key={m.id} content={m.label} shortcut={m.keys}>
            <IconButton
              aria-label={m.label}
              aria-pressed={marks.includes(m.id)}
              variant={marks.includes(m.id) ? "soft" : "ghost"}
              shape="square"
              size="sm"
              onClick={() => toggle(m.id)}
            >
              {m.icon}
            </IconButton>
          </Tooltip>
        ))}
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <Tooltip size="md" placement="bottom" title="Undo" content="Puts back your last formatting change." shortcut={["⌘", "Z"]}>
          <IconButton aria-label="Undo" shape="square" size="sm" disabled={history.length === 0} onClick={undo}>
            <Undo2 />
          </IconButton>
        </Tooltip>
      </div>
      <p className={`text-center text-lead text-ink ${style}`}>Ship the pricing page before the March review.</p>
    </div>
  );
}

/* Dropdown menu: a file's actions behind a "⋯" button, and a View menu with checkbox and radio rows. */

const FOLDERS = ["Roadmaps", "Board updates", "Archive 2025"];

const FILE_ACTIONS: DropdownMenuEntry[] = [
  { id: "rename", label: "Rename", icon: <Pencil />, shortcut: ["⌘", "R"] },
  { id: "duplicate", label: "Duplicate", icon: <Copy />, shortcut: ["⌘", "D"] },
  {
    type: "sub",
    id: "move",
    label: "Move to",
    icon: <Folder />,
    items: FOLDERS.map((name) => ({ id: `move:${name}`, label: name })),
  },
  {
    type: "sub",
    id: "share",
    label: "Share",
    icon: <Share2 />,
    items: [
      { id: "copy-link", label: "Copy link", icon: <Link2 />, description: "Anyone in the workspace can view" },
      { id: "email", label: "Send by email", icon: <Mail /> },
    ],
  },
  { type: "separator" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", description: "Moves it to the trash for 30 days" },
];

const SORTS = [
  { value: "name", label: "Name" },
  { value: "edited", label: "Last edited" },
  { value: "size", label: "Size" },
];

const FILES = [
  { name: "Q3 planning", edited: "2 hours ago", size: "48 KB" },
  { name: "Hiring plan", edited: "Yesterday", size: "112 KB" },
  { name: "Launch checklist", edited: "Mon", size: "16 KB" },
];

function DropdownMenuDemo() {
  const [sort, setSort] = useState("edited");
  const [showSizes, setShowSizes] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [last, setLast] = useState("");
  const view: DropdownMenuEntry[] = [
    { type: "radio", id: "sort", label: "Sort by", value: sort, onValueChange: setSort, options: SORTS },
    { type: "separator" },
    { type: "checkbox", id: "sizes", label: "Show file sizes", checked: showSizes, onCheckedChange: setShowSizes },
    { type: "checkbox", id: "pinned", label: "Pinned first", checked: pinned, onCheckedChange: setPinned },
  ];
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-body font-medium text-ink">Documents</p>
        <DropdownMenu
          align="end"
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<ArrowDownUp />}>
              View
            </Button>
          }
          items={view}
        />
      </div>
      <ul className="flex flex-col rounded-panel bg-panel p-1 shadow-hairline">
        {FILES.map((file) => (
          <li key={file.name} className="flex items-center gap-3 rounded-control px-2.5 py-2">
            <FileText aria-hidden size={18} className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body text-ink">{file.name}</span>
              <span className="block text-label text-ink-muted">
                {file.edited}
                {showSizes && ` · ${file.size}`}
              </span>
            </span>
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label={`Actions for ${file.name}`} size="sm">
                  <MoreHorizontal />
                </IconButton>
              }
              items={FILE_ACTIONS}
              onAction={(id) => setLast(`${id.replace(/^move:/, "Move to ")} · ${file.name}`)}
            />
          </li>
        ))}
      </ul>
      <p className="text-label text-ink-muted" aria-live="polite">
        {last ? `Picked: ${last}` : `Sorted by ${SORTS.find((s) => s.value === sort)?.label.toLowerCase()}`}
      </p>
    </div>
  );
}

/* Context menu: right-click, long-press, or Shift+F10 on a photo. The same actions sit behind its "⋯" button. */

const PHOTOS = [
  { id: "harbour", title: "Harbour at dusk" },
  { id: "market", title: "Morning market" },
  { id: "ridge", title: "Ridge trail" },
];

const PHOTO_ACTIONS: DropdownMenuEntry[] = [
  { id: "open", label: "Open" },
  { id: "favourite", label: "Add to favourites", icon: <Star /> },
  { id: "copy-link", label: "Copy link", icon: <Link2 />, shortcut: ["⌘", "L"] },
  { type: "separator" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger" },
];

function ContextMenuDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-label text-ink-muted">Right-click a photo, long-press it, or focus it and press Shift+F10.</p>
      <div className="grid grid-cols-3 gap-2">
        {PHOTOS.map((photo) => (
          <ContextMenu
            key={photo.id}
            items={PHOTO_ACTIONS}
            menuLabel={`Actions for ${photo.title}`}
            onAction={(id) => setLast(`${id} · ${photo.title}`)}
            className="relative"
          >
            <button
              type="button"
              className="flex aspect-[4/3] w-full items-end rounded-control bg-panel p-2 shadow-hairline text-left text-label text-ink outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              onClick={() => setLast(`open · ${photo.title}`)}
            >
              {photo.title}
            </button>
            {/* The same actions, in plain sight: a context menu alone is hard to discover. */}
            <span className="absolute right-1 top-1">
              <DropdownMenu
                align="end"
                trigger={
                  <IconButton aria-label={`More actions for ${photo.title}`} size="xs">
                    <MoreHorizontal />
                  </IconButton>
                }
                items={PHOTO_ACTIONS}
                onAction={(id) => setLast(`${id} · ${photo.title}`)}
              />
            </span>
          </ContextMenu>
        ))}
      </div>
      <p className="text-label text-ink-muted" aria-live="polite">
        {last ? `Picked: ${last}` : "Nothing picked yet"}
      </p>
    </div>
  );
}

/* Hover card: previews of a person and of a repository, from links that still go to the full pages. */

function HoverCardDemo() {
  return (
    <p className="max-w-md text-body leading-6 text-ink">
      Approved by{" "}
      <HoverCard
        content={
          <HoverCardProfile
            name="Ines Okafor"
            role="Product designer, Payments"
            bio="Leads the checkout redesign. Ask her about the refund flows."
            stats={[
              { label: "Reviews", value: 128 },
              { label: "Projects", value: 9 },
            ]}
            meta={
              <>
                <MapPin aria-hidden /> Lisbon · 14:20 local time
              </>
            }
          />
        }
      >
        <a href="#people/ines-okafor" className="font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal">
          @ines.okafor
        </a>
      </HoverCard>{" "}
      after the tests in{" "}
      <HoverCard
        side="top"
        content={
          <div className="grid gap-2">
            <p className="text-body font-medium text-ink">northwind/ledger</p>
            <p className="text-label leading-5 text-ink-muted">Double-entry accounting for small teams, with bank sync and monthly closes.</p>
            <p className="flex items-center gap-3 text-caption text-ink-muted">
              <span>TypeScript</span>
              <span className="flex items-center gap-1">
                <Star aria-hidden size={12} /> 2.4k
              </span>
              <span>Updated 3 days ago</span>
            </p>
          </div>
        }
      >
        <a href="#repos/northwind-ledger" className="font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal">
          northwind/ledger
        </a>
      </HoverCard>{" "}
      passed.
    </p>
  );
}

export const overlaysDemos: Demo[] = [
  {
    slug: "popover",
    name: "Popover",
    category: "overlays",
    origin: "ported",
    summary: "A small panel anchored to a button, for a quick choice or a short form, that hands focus back when it closes.",
    keywords: ["popover", "dropdown panel", "floating panel", "menu", "quick form", "flyout"],
    render: () => <PopoverDemo />,
  },
  {
    slug: "tooltip",
    name: "Tooltip",
    category: "overlays",
    origin: "ported",
    summary: "A short hint with an optional shortcut that appears on hover or keyboard focus.",
    keywords: ["tooltip", "hint", "hover text", "help text", "shortcut hint"],
    render: () => <TooltipDemo />,
  },
  {
    slug: "dropdown-menu",
    name: "Dropdown menu",
    category: "overlays",
    origin: "ported",
    summary: "A menu of actions behind a button, with icons, shortcuts, checkbox and radio rows, submenus and a danger row.",
    keywords: ["dropdown", "menu button", "actions menu", "kebab menu", "overflow menu", "more menu", "submenu", "radix dropdown menu"],
    span: "wide",
    render: () => <DropdownMenuDemo />,
  },
  {
    slug: "context-menu",
    name: "Context menu",
    category: "overlays",
    origin: "ported",
    summary: "A menu that opens where you right-click or long-press an item, or on Shift+F10, with the same rows as Dropdown menu.",
    keywords: ["context menu", "right-click menu", "long press menu", "secondary click", "shortcut menu", "radix context menu"],
    span: "wide",
    render: () => <ContextMenuDemo />,
  },
  {
    slug: "hover-card",
    name: "Hover card",
    category: "overlays",
    origin: "ported",
    summary: "A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus.",
    keywords: ["hover card", "profile preview", "link preview", "user card", "mention preview", "peek", "rich tooltip"],
    render: () => <HoverCardDemo />,
  },
];
