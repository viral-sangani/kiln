import {
  AiSidebar,
  AttachmentUpload,
  Avatar,
  Badge,
  Button,
  DataGrid,
  IconButton,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  VoiceNote,
  type AiSidebarItem,
  type AttachmentUploadItem,
  type DataGridColumn,
  type DataGridInsertPosition,
} from "@kiln/ui/porcelain";
import {
  ResourceSidebar,
  TaskTable,
  type ResourceSidebarRailItem,
  type ResourceSidebarSection,
  type TaskTableLabel,
  type TaskTablePerson,
  type TaskTableProject,
  type TaskTableRow,
  type TaskTableTask,
} from "@kiln/ui/porcelain/blocks";
import {
  Archive,
  BookOpen,
  Bookmark,
  CalendarDays,
  ChartColumn,
  ChevronsUpDown,
  FileText,
  FolderKanban,
  House,
  Image,
  Inbox,
  Layers,
  LifeBuoy,
  Link2,
  Pin,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Demo } from "../types";

// Sample data is invented for the playground. Every component and block takes its data through props.

/* Sidebar --------------------------------------------------------------------------------------- */

const SIDEBAR_PROJECTS = [
  { id: "spring-launch", label: "Spring launch" },
  { id: "pricing-page", label: "Pricing page" },
  { id: "help-center", label: "Help center" },
];

function SidebarDemo() {
  const [page, setPage] = useState("Overview");
  const go = (label: string) => () => setPage(label);
  return (
    <div className="h-[540px] w-full overflow-hidden rounded-nested ring-1 ring-line-soft">
      <SidebarProvider className="h-full" mobileBelow={640}>
        <Sidebar variant="inset" label="Workspace">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<span className="grid size-5 place-items-center rounded-mini bg-contrast text-micro font-semibold text-on-contrast">N</span>} tooltip="Northwind">
                  <span className="flex items-center justify-between gap-2">
                    Northwind
                    <ChevronsUpDown aria-hidden size={14} className="text-ink-faint" />
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<House />} active={page === "Overview"} onClick={go("Overview")}>
                    Overview
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Inbox />} badge={4} active={page === "Inbox"} onClick={go("Inbox")}>
                    Inbox
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<ChartColumn />} active={page === "Reports"} onClick={go("Reports")}>
                    Reports
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
            <SidebarGroup
              label="Projects"
              action={
                <IconButton aria-label="New project" size="xs" variant="ghost">
                  <Plus />
                </IconButton>
              }
            >
              <SidebarMenu>
                <SidebarMenuItem defaultOpen>
                  <SidebarMenuButton icon={<FolderKanban />}>Active</SidebarMenuButton>
                  <SidebarMenuSub>
                    {SIDEBAR_PROJECTS.map((project) => (
                      <SidebarMenuSubItem key={project.id}>
                        <SidebarMenuSubButton active={page === project.label} onClick={go(project.label)}>
                          {project.label}
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Users />} active={page === "Team"} onClick={go("Team")}>
                    Team
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="border-t-0">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<LifeBuoy />} active={page === "Help"} onClick={go("Help")}>
                  Help
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<Avatar name="Mira Chen" size="xs" />} tooltip="Mira Chen" active={page === "Account"} onClick={go("Account")}>
                  Mira Chen
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset as="div">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line-soft px-3">
            <SidebarTrigger />
            <span aria-hidden className="h-4 w-px bg-line" />
            <p className="text-body font-medium text-ink">{page}</p>
          </header>
          <div className="grid flex-1 content-start gap-3 p-4 sm:grid-cols-3">
            {["Open tasks", "Due this week", "Shipped"].map((label, i) => (
              <div key={label} className="rounded-nested bg-inset p-4">
                <p className="text-label text-ink-muted">{label}</p>
                <p className="mt-1 text-title-sm font-semibold tabular-nums text-ink">{[24, 7, 112][i]}</p>
              </div>
            ))}
            <div className="h-40 rounded-nested bg-inset sm:col-span-3" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

/* AI sidebar ------------------------------------------------------------------------------------ */

const AI_TREE: AiSidebarItem[] = [
  {
    id: "proj-launch",
    label: "Launch plan",
    kind: "project",
    children: [
      { id: "doc-brief", label: "Campaign brief", kind: "file" },
      { id: "doc-timeline", label: "Timeline and owners for the spring launch", kind: "file" },
      { id: "bm-competitors", label: "Competitor pricing", kind: "bookmark" },
    ],
  },
  {
    id: "folder-research",
    label: "Research",
    kind: "folder",
    children: [
      { id: "doc-interviews", label: "Interview notes", kind: "file" },
      { id: "doc-survey", label: "Survey results", kind: "file" },
    ],
  },
  { id: "folder-archive", label: "Archive", kind: "folder", children: [], disabled: true },
  { id: "doc-scratch", label: "Scratchpad", kind: "file" },
];

function withoutItem(items: AiSidebarItem[], id: string): AiSidebarItem[] {
  return items.filter((item) => item.id !== id).map((item) => (item.children ? { ...item, children: withoutItem(item.children, id) } : item));
}

function AiSidebarDemo() {
  const [items, setItems] = useState(AI_TREE);
  const [active, setActive] = useState("doc-brief");
  return (
    <div className="flex w-full max-w-72 flex-col gap-2 rounded-panel bg-panel p-2 shadow-resting">
      <p className="px-2.5 pt-1 text-caption font-medium text-ink-muted">Workspace</p>
      <AiSidebar
        items={items}
        onItemsChange={setItems}
        activeId={active}
        onActiveChange={setActive}
        defaultExpandedIds={["proj-launch"]}
        onMove={() => new Promise((resolve) => setTimeout(resolve, 300))}
        menuItems={(item, entries) => [...entries, { type: "separator", id: "delete-sep" }, { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setItems((now) => withoutItem(now, item.id)) }]}
      />
    </div>
  );
}

/* Resource sidebar ------------------------------------------------------------------------------ */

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

function ResourceSidebarDemo() {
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

/* Voice note ------------------------------------------------------------------------------------ */

function VoiceNoteDemo() {
  const [sent, setSent] = useState<number[]>([]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul aria-label="Sent voice notes" className="flex min-h-10 flex-col items-end gap-1.5">
        {sent.map((ms, i) => (
          <li key={i} className="flex items-center gap-2 rounded-full bg-tint px-3 py-1.5 text-label text-ink">
            <Sparkles aria-hidden size={14} className="text-ink-muted" />
            Voice note · {Math.floor(ms / 60000)}:{String(Math.floor(ms / 1000) % 60).padStart(2, "0")}
          </li>
        ))}
      </ul>
      <VoiceNote maxDuration={60} onSend={(ms) => setSent((list) => [...list.slice(-2), ms])} />
    </div>
  );
}

/* Attachment upload ----------------------------------------------------------------------------- */

const PREVIEW = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 100'><rect width='160' height='100' fill='oklch(0.86 0.06 230)'/><circle cx='118' cy='30' r='14' fill='oklch(0.95 0.05 90)'/><path d='M0 100 L52 46 L92 82 L118 62 L160 100 Z' fill='oklch(0.62 0.09 160)'/></svg>",
)}`;

const ATTACHMENTS: AttachmentUploadItem[] = [
  { id: "a-brief", name: "launch-brief.pdf", kind: "file", size: 482_000, status: "complete" },
  { id: "a-shot", name: "hero-sketch.svg", kind: "image", size: 24_600, preview: PREVIEW },
  { id: "a-link", name: "Research board", kind: "link", href: "https://example.com/research" },
  { id: "a-memo", name: "Standup memo", kind: "audio", duration: 48 },
  { id: "a-sheet", name: "budget-q3.xlsx", kind: "file", size: 1_250_000, status: "failed", error: "The connection dropped" },
];

function AttachmentUploadDemo() {
  const [items, setItems] = useState(ATTACHMENTS);
  const timers = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearInterval);
  }, []);
  // A stand-in upload: progress climbs, then the row turns complete.
  const upload = (ids: string[]) => {
    setItems((list) => list.map((item) => (ids.includes(item.id) ? { ...item, status: "uploading", progress: 0, error: undefined } : item)));
    const timer = setInterval(() => {
      setItems((list) => {
        const next = list.map((item): AttachmentUploadItem => {
          if (!ids.includes(item.id) || item.status !== "uploading") return item;
          const progress = Math.min(1, (item.progress ?? 0) + 0.2);
          return progress >= 1 ? { ...item, status: "complete", progress: undefined } : { ...item, progress };
        });
        if (!next.some((item) => ids.includes(item.id) && item.status === "uploading")) {
          clearInterval(timer);
          timers.current.delete(timer);
        }
        return next;
      });
    }, 300);
    timers.current.add(timer);
  };
  return (
    <AttachmentUpload
      className="max-w-xl"
      value={items}
      onValueChange={setItems}
      onFilesAdd={(added) => upload(added.map((item) => item.id))}
      onRetry={(item) => upload([item.id])}
      accept="image/*,audio/*,.pdf,.docx,.xlsx,.csv"
      maxSize={25 * 1024 * 1024}
      maxFiles={8}
    />
  );
}

/* Data grid ------------------------------------------------------------------------------------- */

interface Account {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: "Free" | "Team" | "Business";
  seats: number;
  [extra: string]: string | number;
}

const FIRST = ["Ada", "Bram", "Cleo", "Dev", "Esme", "Femi", "Gus", "Hana", "Ivo", "Juno", "Kai", "Lena", "Milo", "Nia", "Oren", "Pia"];
const LAST = ["Brennan", "Castillo", "Dahl", "Eze", "Fontaine", "Grieg", "Hale", "Iqbal", "Jansen", "Kowal", "Lund", "Moreau"];
const COMPANIES = ["Northwind", "Bluebird Labs", "Cobalt & Co", "Driftwood", "Elm Street Studio", "Fernhill", "Granite Works", "Harbor Mill"];
const PLANS: Account["plan"][] = ["Free", "Team", "Business"];
const PAGE = 40;
const MAX_ROWS = 400;

/** A small seeded generator, so every load makes the same rows. */
function makeAccounts(from: number, count: number): Account[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k;
    const seed = (i * 9301 + 49297) % 233280;
    const first = FIRST[seed % FIRST.length]!;
    const last = LAST[(seed >> 3) % LAST.length]!;
    return {
      id: `acc-${i + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      company: COMPANIES[(seed >> 5) % COMPANIES.length]!,
      plan: PLANS[seed % 3]!,
      seats: 1 + (seed % 48),
    };
  });
}

const GRID_COLUMNS: DataGridColumn<Account>[] = [
  { key: "name", header: "Name", editable: true, sortable: true, width: 170 },
  { key: "email", header: "Email", editable: true, sortable: true, width: 210 },
  { key: "company", header: "Company", editable: true, sortable: true, width: 150 },
  { key: "plan", header: "Plan", sortable: true, width: 110, cell: (row) => <Badge size="sm" tone={row.plan === "Business" ? "accent" : row.plan === "Team" ? "success" : "neutral"}>{row.plan}</Badge> },
  { key: "seats", header: "Seats", sortable: true, align: "end", width: 120 },
];

function DataGridDemo() {
  const [rows, setRows] = useState(() => makeAccounts(0, 60));
  const [columns, setColumns] = useState(GRID_COLUMNS);
  const [loading, setLoading] = useState(false);
  const next = useRef(60);
  const added = useRef(0);
  const loadMore = () => {
    if (next.current >= MAX_ROWS) return;
    setLoading(true);
    setTimeout(() => {
      setRows((list) => [...list, ...makeAccounts(next.current, PAGE)]);
      next.current += PAGE;
      setLoading(false);
    }, 700);
  };
  const insertRow = (key: string, position: DataGridInsertPosition) =>
    setRows((list) => {
      const at = list.findIndex((row) => row.id === key) + (position === "after" ? 1 : 0);
      const fresh: Account = { id: `new-${++added.current}`, name: "", email: "", company: "", plan: "Free", seats: 1 };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  const insertColumn = (key: string, position: DataGridInsertPosition) =>
    setColumns((list) => {
      const at = list.findIndex((column) => column.key === key) + (position === "after" ? 1 : 0);
      const fresh: DataGridColumn<Account> = { key: `notes-${++added.current}`, header: "Notes", editable: true };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  return (
    <DataGrid
      label="Accounts"
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      selectable
      resizable
      reorderable
      height={420}
      loading={loading}
      onEndReached={loadMore}
      onCellEdit={(rowKey, columnKey, value) => setRows((list) => list.map((row) => (row.id === rowKey ? { ...row, [columnKey]: value } : row)))}
      onColumnRename={(key, header) => setColumns((list) => list.map((column) => (column.key === key ? { ...column, header } : column)))}
      onInsertColumn={insertColumn}
      onDeleteColumn={(key) => setColumns((list) => list.filter((column) => column.key !== key))}
      onInsertRow={insertRow}
      onDeleteRow={(key) => setRows((list) => list.filter((row) => row.id !== key))}
    />
  );
}

/* Task table ------------------------------------------------------------------------------------ */

const TASK_PEOPLE: TaskTablePerson[] = [
  { id: "u-ada", name: "Ada Brennan" },
  { id: "u-femi", name: "Femi Okoro" },
  { id: "u-hana", name: "Hana Iqbal" },
  { id: "u-milo", name: "Milo Lund" },
];

const TASK_LABELS: TaskTableLabel[] = [
  { id: "research", name: "Research", tone: "accent" },
  { id: "design", name: "Design", tone: "pro" },
  { id: "build", name: "Build", tone: "success" },
  { id: "content", name: "Content", tone: "warning" },
];

const VERBS = ["Draft", "Audit", "Map", "Prototype", "Refine", "Test", "Document", "Polish"];
const SUBJECTS = ["onboarding checklist", "pricing page copy", "search results", "billing emails", "empty states", "mobile navigation", "export flow", "team permissions", "usage dashboard", "release notes"];
const STATUS_CYCLE: TaskTableTask["status"][] = ["todo", "in-progress", "in-review", "done", "backlog", "todo", "blocked"];
const PRIORITY_CYCLE: TaskTableTask["priority"][] = ["high", "medium", "urgent", "low", "none", "medium"];

function makeTasks(prefix: string, count: number, offset: number): TaskTableTask[] {
  return Array.from({ length: count }, (_, k) => {
    const i = k + offset;
    return {
      id: `${prefix}-${k + 1}`,
      title: `${VERBS[i % VERBS.length]} ${SUBJECTS[(i * 3) % SUBJECTS.length]}`,
      status: STATUS_CYCLE[i % STATUS_CYCLE.length]!,
      priority: PRIORITY_CYCLE[i % PRIORITY_CYCLE.length]!,
      label: TASK_LABELS[i % TASK_LABELS.length]!.id,
      due: `2026-${String(1 + (i % 3)).padStart(2, "0")}-${String(3 + ((i * 7) % 25)).padStart(2, "0")}`,
      assignee: TASK_PEOPLE[(i * 5) % TASK_PEOPLE.length]!.id,
      subtasks: i % 4 === 0 ? 0 : i % 5,
      parent: i % 3 === 0 ? "Spring launch" : i % 3 === 1 ? "Self-serve billing" : undefined,
    };
  });
}

const TASK_PROJECTS: TaskTableProject[] = [
  { id: "p-web", name: "Website refresh", visibility: "public", tasks: makeTasks("web", 14, 0) },
  { id: "p-app", name: "Mobile app", visibility: "private", tasks: makeTasks("app", 12, 5) },
];

function TaskTableDemo() {
  const [projects, setProjects] = useState(TASK_PROJECTS);
  const [opened, setOpened] = useState<TaskTableRow | null>(null);
  const addTask = () =>
    setProjects((list) =>
      list.map((project, i) =>
        i === 0 ? { ...project, tasks: [{ id: `web-new-${project.tasks.length + 1}`, title: "Untitled task", status: "todo", priority: "none", due: "2026-03-28", assignee: "u-ada" }, ...project.tasks] } : project,
      ),
    );
  return (
    <div className="flex flex-col gap-2">
      <TaskTable
        className="h-[680px]"
        headingLevel={3}
        projects={projects}
        people={TASK_PEOPLE}
        labels={TASK_LABELS}
        currentUserId="u-ada"
        activeTaskId={opened?.id ?? null}
        onTaskOpen={setOpened}
        onTaskAdd={addTask}
        searchShortcut
        action={
          <Button variant="outline" size="sm" leadingIcon={<Share2 />}>
            Share
          </Button>
        }
      />
      <p className="px-1 text-label text-ink-muted" aria-live="polite">
        {opened ? `Opened “${opened.title}”` : "Choose a task to open it."}
      </p>
    </div>
  );
}

export const sidebarsDataDemos: Demo[] = [
  {
    slug: "sidebar",
    name: "Sidebar",
    category: "navigation",
    origin: "ported",
    summary: "A composable app sidebar that folds to an icon rail with tooltips (⌘B), has folding groups and a gliding highlight, and becomes a slide-over sheet on phones.",
    keywords: ["sidebar", "side nav", "app navigation", "collapsible sidebar", "nav drawer", "shadcn sidebar", "icon rail", "off-canvas menu"],
    span: "full",
    render: () => <SidebarDemo />,
  },
  {
    slug: "ai-sidebar",
    name: "AI sidebar",
    category: "ai-agents",
    origin: "ported",
    summary: "A tree of an agent's projects, folders, files and bookmarks that you can drag into place, move with the keyboard, rename in place and act on from a row menu.",
    keywords: ["file tree", "resource tree", "drag and drop tree", "project explorer", "chat history sidebar", "folders", "sortable tree", "workspace files"],
    span: "normal",
    render: () => <AiSidebarDemo />,
  },
  {
    slug: "voice-note",
    name: "Voice note",
    category: "ai-chat",
    origin: "ported",
    summary: "A mic button that springs open into a recording bar with a timer, a live waveform, discard and send, and folds back into the mic when you finish.",
    keywords: ["voice recorder", "audio message", "record button", "voice input", "dictation", "push to talk", "waveform recorder", "whatsapp voice note"],
    span: "normal",
    render: () => <VoiceNoteDemo />,
  },
  {
    slug: "attachment-upload",
    name: "Attachment upload",
    category: "text-entry",
    origin: "ported",
    summary: "A dropzone over a list of mixed attachments, with files, image previews, links and voice clips that play, and upload progress, retry and remove on each row.",
    keywords: ["file upload", "attachments", "dropzone", "drag and drop upload", "image upload", "upload list", "media attachments", "uploader"],
    span: "wide",
    render: () => <AttachmentUploadDemo />,
  },
  {
    slug: "data-grid",
    name: "Data grid",
    category: "data-display",
    origin: "ported",
    summary: "A spreadsheet-like table that draws only the rows in view and loads more as you scroll, with editable cells, renamable, resizable and reorderable columns, and row and column menus; Data table is lighter for a page of records.",
    keywords: ["virtualized table", "spreadsheet", "editable table", "infinite scroll table", "virtual list", "ag grid", "tanstack table", "inline edit grid", "resize columns", "reorder columns"],
    span: "full",
    render: () => <DataGridDemo />,
  },
  {
    slug: "resource-sidebar",
    name: "Resource sidebar",
    category: "blocks",
    origin: "ported",
    summary: "An icon rail of spaces beside a resizable panel of pages, a More menu and collections, which hides with [ and floats over the page on a narrow screen.",
    keywords: ["sidebar", "dual sidebar", "icon rail", "navigation rail", "collections sidebar", "library sidebar", "resizable sidebar", "side panel"],
    span: "full",
    render: () => <ResourceSidebarDemo />,
  },
  {
    slug: "task-table",
    name: "Task table",
    category: "blocks",
    origin: "ported",
    summary: "A project tracker section with search (⌘K), filters, sort and Overview, List and Table views of tasks grouped by label, assignee, status, parent or priority, each group paged.",
    keywords: ["task list", "project tracker", "issue tracker", "todo table", "linear issues", "asana list", "kanban list view", "work items"],
    span: "full",
    render: () => <TaskTableDemo />,
  },
];
