import { Accordion, Breadcrumbs, Button, Pagination, SegmentedControl, Tabs, TreeView, type AccordionItem, type AccordionVariant, type BreadcrumbItem, type SegmentedControlOption, type TabItem, type TreeNode } from "@kiln/ui/porcelain";
import { Circle, CircleCheck, FileText, Folder, HardDrive } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

/* Accordion: a billing FAQ where several answers can stay open, with expand and collapse all, as one contained card
   or split, where an open answer springs out into a card of its own. */

const BILLING_FAQ: AccordionItem[] = [
  {
    value: "switch",
    title: "Can I switch plans later?",
    content: "Yes. Upgrades apply right away and we prorate the difference. Downgrades start with your next billing cycle.",
  },
  {
    value: "seats",
    title: "How are new seats billed?",
    content: "A seat added partway through a cycle is charged for the days that are left, then joins your regular invoice.",
  },
  {
    value: "trial",
    title: "What happens when my trial ends?",
    content: "Your workspace turns read-only for 30 days, so you have time to pick a plan or export everything.",
  },
  {
    value: "nonprofit",
    title: "Do you offer nonprofit pricing?",
    content: "Registered nonprofits get 40% off any yearly plan. Send your registration number to the billing team.",
  },
];

const ACCORDION_LOOKS: SegmentedControlOption[] = [
  { value: "contained", label: "Contained" },
  { value: "split", label: "Split" },
];

function AccordionDemo() {
  const [open, setOpen] = useState<string[]>(["switch"]);
  const [look, setLook] = useState<AccordionVariant>("contained");
  const allOpen = open.length === BILLING_FAQ.length;
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body font-medium text-ink">Billing questions</p>
        <div className="flex items-center gap-2">
          <SegmentedControl aria-label="Accordion style" size="sm" options={ACCORDION_LOOKS} value={look} onValueChange={(v) => setLook(v as AccordionVariant)} />
          <Button size="xs" variant="ghost" onClick={() => setOpen(allOpen ? [] : BILLING_FAQ.map((q) => q.value))}>
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </div>
      </div>
      {/* Level 4: the questions sit under the tile's own heading. */}
      <Accordion items={BILLING_FAQ} type="multiple" variant={look} value={open} onValueChange={setOpen} headingLevel={4} />
    </div>
  );
}

/* Breadcrumbs: a small file browser. Crumbs go up, folder buttons go down; a long trail folds its middle. */

interface DriveFolder {
  id: string;
  label: string;
  children?: DriveFolder[];
}

const DRIVE: DriveFolder = {
  id: "workspace",
  label: "Workspace",
  children: [
    {
      id: "marketing",
      label: "Marketing",
      children: [
        {
          id: "campaigns",
          label: "Campaigns",
          children: [
            {
              id: "spring-launch",
              label: "Spring launch",
              children: [
                { id: "assets", label: "Assets", children: [{ id: "social", label: "Social cuts" }, { id: "print", label: "Print" }, { id: "video", label: "Video" }] },
                { id: "briefs", label: "Briefs" },
                { id: "results", label: "Results" },
              ],
            },
            { id: "holiday", label: "Holiday 2026" },
          ],
        },
        { id: "brand", label: "Brand guidelines" },
      ],
    },
    { id: "finance", label: "Finance", children: [{ id: "invoices", label: "Invoices" }, { id: "payroll", label: "Payroll" }] },
    { id: "people", label: "People" },
  ],
};

/** The folders from the root down to the last id. */
const walk = (ids: string[]) =>
  ids.reduce<DriveFolder[]>((trail, id) => {
    const next = trail[trail.length - 1].children?.find((c) => c.id === id);
    return next ? [...trail, next] : trail;
  }, [DRIVE]);

function BreadcrumbsDemo() {
  const [trail, setTrail] = useState(() => walk(["marketing", "campaigns", "spring-launch", "assets"]));
  const here = trail[trail.length - 1];
  const items: BreadcrumbItem[] = trail.map((folder, i) => ({
    id: folder.id,
    label: folder.label,
    href: `/files/${trail
      .slice(1, i + 1)
      .map((f) => f.id)
      .join("/")}`,
    icon: i === 0 ? <HardDrive /> : undefined,
  }));
  return (
    <div className="flex w-full flex-col gap-4">
      <Breadcrumbs
        items={items}
        onNavigate={(_, index, event) => {
          // Route inside the demo instead of following the link.
          event.preventDefault();
          setTrail(trail.slice(0, index + 1));
        }}
      />
      <div className="flex flex-col gap-2">
        <p className="text-label text-ink-muted">{here.children?.length ? `Folders in ${here.label}` : `${here.label} has no folders yet.`}</p>
        {here.children && here.children.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {here.children.map((child) => (
              <li key={child.id}>
                <Button size="sm" variant="outline" leadingIcon={<Folder />} onClick={() => setTrail([...trail, child])}>
                  {child.label}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* Pagination: an invoice list with the compact pager in its header and the full pager in its footer, kept in step. */

function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(20);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <p className="text-body font-medium text-ink">Invoices</p>
        <Pagination variant="compact" total={312} page={page} onPageChange={setPage} pageSize={pageSize} aria-label="Invoice pages, header" />
      </div>
      <Pagination
        total={312}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizes={[10, 20, 50]}
        itemLabel="invoices"
        aria-label="Invoice pages"
      />
    </div>
  );
}

/* Tabs: the sections of a project page, each with its own panel. */

const TASKS = [
  { title: "Audit the billing pages", done: true },
  { title: "Draft the new navigation", done: true },
  { title: "Rewrite the empty states", done: false },
  { title: "Write the migration guide", done: false },
  { title: "Plan the beta rollout", done: false },
];

const FILES = [
  { name: "Portal audit.pdf", meta: "2.4 MB · Ana Souza" },
  { name: "Navigation sketches.png", meta: "860 KB · Marcus Lee" },
  { name: "Beta rollout plan.docx", meta: "48 KB · Priya Raman" },
];

const ACTIVITY = [
  { who: "Marcus Lee", what: "moved “Draft the new navigation” to done", when: "2h ago" },
  { who: "Ana Souza", what: "uploaded Portal audit.pdf", when: "Yesterday" },
  { who: "Priya Raman", what: "set the due date to March 27", when: "Monday" },
];

const PROJECT_TABS: TabItem[] = [
  {
    value: "overview",
    label: "Overview",
    content: (
      <div className="flex flex-col gap-2">
        <p className="text-body text-ink">Larkspur is the spring refresh of the customer portal: clearer billing, faster search and a calmer home page.</p>
        <p className="text-label text-ink-muted">Lead: Priya Raman · Due March 27</p>
      </div>
    ),
  },
  {
    value: "tasks",
    label: "Tasks",
    count: TASKS.length,
    content: (
      <ul className="flex flex-col gap-2">
        {TASKS.map((t) => (
          <li key={t.title} className={`flex items-center gap-2 text-body ${t.done ? "text-ink-muted line-through" : "text-ink"}`}>
            {t.done ? <CircleCheck size={16} strokeWidth={1.5} className="shrink-0 text-positive-ink" /> : <Circle size={16} strokeWidth={1.5} className="shrink-0 text-ink-faint" />}
            <span>
              {t.title}
              {t.done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    value: "files",
    label: "Files",
    count: FILES.length,
    content: (
      <ul className="flex flex-col gap-2.5">
        {FILES.map((f) => (
          <li key={f.name} className="flex items-center gap-2.5">
            <FileText size={16} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1 truncate text-body text-ink">{f.name}</span>
            <span className="shrink-0 text-label text-ink-muted">{f.meta}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    value: "activity",
    label: "Activity",
    content: (
      <ul className="flex flex-col gap-2">
        {ACTIVITY.map((a) => (
          <li key={a.what} className="text-body text-ink-muted">
            <span className="font-medium text-ink">{a.who}</span> {a.what} <span className="text-label text-ink-faint">· {a.when}</span>
          </li>
        ))}
      </ul>
    ),
  },
];

function TabsDemo() {
  return <Tabs items={PROJECT_TABS} defaultValue="overview" label="Project sections" className="w-full max-w-md" />;
}

/* Tree view: the changed files of a branch, with status badges; the row you pick shows below. */

const REPO: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "src/components",
        label: "components",
        children: [
          { id: "src/components/invoice-table.tsx", label: "invoice-table.tsx", badge: "M", badgeLabel: "Modified", badgeTone: "warning" },
          { id: "src/components/payment-form.tsx", label: "payment-form.tsx", badge: "A", badgeLabel: "Added", badgeTone: "success" },
          { id: "src/components/receipt.tsx", label: "receipt.tsx" },
        ],
      },
      {
        id: "src/lib",
        label: "lib",
        children: [
          { id: "src/lib/currency.ts", label: "currency.ts" },
          { id: "src/lib/legacy-tax.ts", label: "legacy-tax.ts", badge: "D", badgeLabel: "Deleted", badgeTone: "danger" },
        ],
      },
      { id: "src/app.tsx", label: "app.tsx", badge: "M", badgeLabel: "Modified", badgeTone: "warning" },
    ],
  },
  { id: "public", label: "public", children: [{ id: "public/favicon.svg", label: "favicon.svg" }] },
  { id: "package.json", label: "package.json", badge: "M", badgeLabel: "Modified", badgeTone: "warning" },
  { id: "README.md", label: "README.md" },
];

const flatten = (nodes: TreeNode[]): TreeNode[] => nodes.flatMap((n) => [n, ...flatten(n.children ?? [])]);
const REPO_NODES = new Map(flatten(REPO).map((n) => [n.id, n]));

function TreeViewDemo() {
  const [selected, setSelected] = useState<string | null>("src/components/invoice-table.tsx");
  const node = selected ? REPO_NODES.get(selected) : undefined;
  const status = node?.children ? "Folder" : (node?.badgeLabel ?? "Unchanged");
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <TreeView items={REPO} value={selected} onValueChange={(id) => setSelected(id)} defaultExpanded={["src", "src/components"]} aria-label="Changed files" />
      <p aria-live="polite" className="flex min-w-0 items-center gap-1.5 border-t border-line pt-3 text-label text-ink-muted">
        <span className="min-w-0 truncate font-medium text-ink">{selected ?? "Nothing selected"}</span>
        {node && <span className="shrink-0">· {status}</span>}
      </p>
    </div>
  );
}

// Paired by height for the two-column grid: the two tall tiles share a row, so the odd one out is a short one.
export const navigationDemos: Demo[] = [
  {
    slug: "accordion",
    name: "Accordion",
    category: "navigation",
    origin: "ported",
    summary: "Stacked headers that open to show their content, one at a time or several together.",
    keywords: ["accordion", "collapsible", "FAQ", "disclosure", "expand collapse", "details", "bouncy accordion", "split accordion"],
    render: () => <AccordionDemo />,
  },
  {
    slug: "tree-view",
    name: "Tree view",
    category: "navigation",
    origin: "ported",
    summary: "Nested folders and files that open, close and select by pointer or keyboard, with status badges.",
    keywords: ["tree", "file tree", "folders", "hierarchy", "nested list", "file explorer"],
    render: () => <TreeViewDemo />,
  },
  {
    slug: "breadcrumbs",
    name: "Breadcrumbs",
    category: "navigation",
    origin: "ported",
    summary: "The trail from the root to the current page, folding its middle into a menu when it runs long.",
    keywords: ["breadcrumbs", "path", "location trail", "hierarchy navigation", "back navigation"],
    render: () => <BreadcrumbsDemo />,
  },
  {
    slug: "tabs",
    name: "Tabs",
    category: "navigation",
    origin: "ported",
    summary: "Switches between sibling views in one spot, with a sliding indicator and optional counts.",
    keywords: ["tabs", "tab bar", "segmented navigation", "views", "tab list"],
    render: () => <TabsDemo />,
  },
  {
    slug: "pagination",
    name: "Pagination",
    category: "navigation",
    origin: "ported",
    summary: "Steps through a long list a page at a time, with a rows-per-page picker and the visible range.",
    keywords: ["pagination", "pager", "page numbers", "rows per page", "table footer", "next and previous"],
    render: () => <PaginationDemo />,
  },
];
