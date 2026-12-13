import {
  AlertBanner,
  Avatar,
  Badge,
  Button,
  Checkbox,
  DateChip,
  EmptyState,
  PRIORITIES,
  PRIORITY_LABELS,
  PriorityIcon,
  Progress,
  STATUS_LABELS,
  Skeleton,
  SkeletonLayout,
  StatusIcon,
  WORKFLOW_STATUSES,
  type BadgeTone,
  type EmptyStateProps,
  type EmptyStateVariant,
  type Priority,
  type StatusIconSyncStatus,
  type WorkflowStatus,
} from "@kiln/ui/porcelain";
import { Plus, RotateCw, Upload } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { Demo } from "../types";
import { Toaster, toast } from "@kiln/ui/porcelain";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";
const panel = `${card} p-4`;

// ─── Alert banner ───────────────────────────────────────────────────────────────────────────────

function AlertBannerDemo() {
  const [open, setOpen] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <AlertBanner variant="info" title="Maintenance on Sunday, 02:00 to 03:00 UTC">
        Exports pause during the window. Scheduled invoices still go out on time.
      </AlertBanner>
      <AlertBanner
        variant={updated ? "success" : "danger"}
        title={updated ? "Card updated" : "Payment failed"}
        action={updated ? undefined : { label: "Update card", onClick: () => setUpdated(true) }}
        dismissible
        dismissLabel="Dismiss billing alert"
        open={open}
        onOpenChange={setOpen}
      >
        {updated
          ? "The card ending 0193 will be charged $48.00 on Dec 14."
          : "The card ending 4821 was declined. Update it by Dec 14 to keep your Pro plan."}
      </AlertBanner>
      {(!open || updated) && (
        <div className="flex justify-center">
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              setUpdated(false);
              setOpen(true);
            }}
          >
            Reset billing alert
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Badge ──────────────────────────────────────────────────────────────────────────────────────

const INVOICES: { client: string; number: string; amount: string; status: string; tone: BadgeTone }[] = [
  { client: "Halden Studio", number: "INV-2041", amount: "$1,250.00", status: "Paid", tone: "success" },
  { client: "Fernhill Bakery", number: "INV-2042", amount: "$480.00", status: "Due in 3 days", tone: "warning" },
  { client: "Quill & Ink Co.", number: "INV-2038", amount: "$2,175.50", status: "Overdue", tone: "danger" },
  { client: "Brightwater Clinic", number: "INV-2043", amount: "$960.00", status: "Draft", tone: "neutral" },
];

type SyncState = "idle" | "syncing" | "synced";
const SYNC: Record<SyncState, { tone: BadgeTone; label: string }> = {
  idle: { tone: "neutral", label: "Synced 2 h ago" },
  syncing: { tone: "accent", label: "Syncing" },
  synced: { tone: "success", label: "Synced just now" },
};

function BadgeDemo() {
  const [sync, setSync] = useState<SyncState>("idle");
  useEffect(() => {
    if (sync !== "syncing") return;
    const id = setTimeout(() => setSync("synced"), 1400);
    return () => clearTimeout(id);
  }, [sync]);

  return (
    <div className={panel}>
      <div className="flex items-center gap-2">
        <p className="text-body font-medium leading-5 text-ink">Invoices</p>
        <Badge tone="accent" variant="solid" size="sm">
          2 unpaid
        </Badge>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {INVOICES.map((inv) => (
          <li key={inv.number} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-body leading-5 text-ink">{inv.client}</p>
              <p className="text-caption leading-4 tabular-nums text-ink-muted">{inv.number}</p>
            </div>
            <span className="text-body leading-5 tabular-nums text-ink">{inv.amount}</span>
            {/* A draft is not a payment state yet, so it gets the quieter outline. */}
            {/* Overdue pulses: it is the one that needs someone now. */}
            <Badge tone={inv.tone} variant={inv.tone === "neutral" ? "outline" : "soft"} dot={inv.tone !== "neutral"} pulse={inv.status === "Overdue"}>
              {inv.status}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-label leading-5 text-ink-muted">Bank feed</span>
          <Badge tone="pro" size="sm">
            Pro
          </Badge>
          {/* A dot at rest, a spinner while it works, and the tone's own check once it lands. */}
          <Badge live tone={SYNC[sync].tone} dot={sync === "idle"} loading={sync === "syncing"} statusIcon={sync === "synced"}>
            {SYNC[sync].label}
          </Badge>
        </div>
        <Button size="xs" variant="secondary" loading={sync === "syncing"} onClick={() => setSync("syncing")}>
          Sync now
        </Button>
      </div>
    </div>
  );
}

// ─── Date chip ──────────────────────────────────────────────────────────────────────────────────

/** Local midnight `n` days from today, so the chips always read the same relative to the viewer's clock. */
function daysFromToday(n: number) {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

type Task = { id: string; title: string; due: Date; doneAt: Date | null };

function DateChipDemo() {
  const [tasks, setTasks] = useState<Task[]>(() => [
    { id: "invoices", title: "Send Q4 invoices to Halden Studio", due: daysFromToday(9), doneAt: null },
    { id: "emails", title: "Review the onboarding emails", due: daysFromToday(1), doneAt: null },
    { id: "certificate", title: "Renew the payments certificate", due: daysFromToday(-3), doneAt: null },
    { id: "notes", title: "Publish the release notes", due: daysFromToday(-2), doneAt: daysFromToday(-1) },
  ]);
  const [renewal] = useState(() => daysFromToday(30));
  const setDone = (id: string, done: boolean) =>
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, doneAt: done ? new Date() : null } : t)));

  return (
    <div className={panel}>
      <p className="text-body font-medium leading-5 text-ink">Your tasks</p>
      <ul className="mt-1 divide-y divide-line">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
            <Checkbox
              size="sm"
              className="min-w-0"
              checked={t.doneAt !== null}
              onCheckedChange={(on) => setDone(t.id, on)}
              label={<span className={t.doneAt ? "text-ink-muted line-through" : undefined}>{t.title}</span>}
            />
            <DateChip date={t.due} doneAt={t.doneAt} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Contract renewal</span>
        <DateChip variant="pill" size="md" date={renewal} label="Renews" />
      </div>
    </div>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────────────────────────

const EMPTY_VIEWS: { id: EmptyStateVariant; label: string }[] = [
  { id: "first-use", label: "First use" },
  { id: "no-results", label: "No results" },
  { id: "error", label: "Error" },
];

function EmptyStateDemo() {
  const [variant, setVariant] = useState<EmptyStateVariant>("first-use");
  const [retrying, setRetrying] = useState(false);
  const [note, setNote] = useState("");

  // Retry stands in for a request that comes back fine: the list loads, and it is empty.
  useEffect(() => {
    if (!retrying) return;
    const id = setTimeout(() => {
      setRetrying(false);
      setVariant("first-use");
      setNote("Invoices loaded. This workspace has none yet.");
    }, 1400);
    return () => clearTimeout(id);
  }, [retrying]);

  const views: Record<EmptyStateVariant, Omit<EmptyStateProps, "variant">> = {
    "first-use": {
      title: "No invoices yet",
      description: "Create your first invoice, or bring last year’s in from a spreadsheet.",
      primaryAction: { label: "New invoice", icon: <Plus />, onClick: () => setNote("Draft INV-0001 created.") },
      secondaryAction: { label: "Import CSV", icon: <Upload />, onClick: () => setNote("Choose a CSV file with one invoice per row.") },
    },
    "no-results": {
      meta: "0 of 312 match",
      title: "No invoices match “fernhil”",
      description: "Check the spelling, or search by client, invoice number or amount.",
      primaryAction: { label: "Clear search", onClick: () => setNote("Search cleared. Showing all 312 invoices.") },
    },
    error: {
      meta: "Error 503",
      title: "Couldn’t load invoices",
      description: "The billing service didn’t respond. Nothing was lost.",
      primaryAction: {
        label: "Retry",
        icon: <RotateCw />,
        loading: retrying,
        onClick: () => {
          setNote("");
          setRetrying(true);
        },
      },
    },
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div role="group" aria-label="Empty state to show" className="flex flex-wrap justify-center gap-1">
        {EMPTY_VIEWS.map((v) => (
          <Button
            key={v.id}
            size="xs"
            variant={variant === v.id ? "secondary" : "ghost"}
            aria-pressed={variant === v.id}
            onClick={() => {
              setVariant(v.id);
              setRetrying(false);
              setNote("");
            }}
          >
            {v.label}
          </Button>
        ))}
      </div>
      <div className={`${card} grid min-h-[264px] place-items-center px-6 py-8`}>
        {/* Keyed by variant, so each state plays its entrance. */}
        <EmptyState key={variant} variant={variant} {...views[variant]} />
      </div>
      <p role="status" className="min-h-5 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}

// ─── Priority icon ──────────────────────────────────────────────────────────────────────────────

const OTHER_ISSUES: { key: string; title: string; priority: Priority }[] = [
  { key: "KLN-138", title: "Card payments fail at the bank verification step", priority: "urgent" },
  { key: "KLN-151", title: "Add a CSV export to the revenue report", priority: "medium" },
  { key: "KLN-157", title: "Tidy the empty state copy in Settings", priority: "low" },
];

function PriorityIconDemo() {
  const [priority, setPriority] = useState<Priority>("high");
  const captionId = useId();
  return (
    <div className={panel}>
      <ul className="flex flex-col gap-1">
        <li className="flex items-center gap-2.5 rounded-control bg-inset px-3 py-2">
          <PriorityIcon priority={priority} />
          <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">KLN-142</span>
          <span className="min-w-0 truncate text-body leading-5 text-ink">Checkout button overlaps the footer on phones</span>
        </li>
        {OTHER_ISSUES.map((issue) => (
          <li key={issue.key} className="flex items-center gap-2.5 px-3 py-2">
            <PriorityIcon priority={issue.priority} />
            <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">{issue.key}</span>
            <span className="min-w-0 truncate text-body leading-5 text-ink">{issue.title}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-line pt-3">
        <p id={captionId} className="text-caption leading-4 text-ink-muted">
          Set priority for KLN-142
        </p>
        <div role="group" aria-labelledby={captionId} className="mt-2 flex flex-wrap gap-1">
          {PRIORITIES.map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === priority ? "secondary" : "ghost"}
              aria-pressed={p === priority}
              leadingIcon={<PriorityIcon priority={p} label={null} />}
              onClick={() => setPriority(p)}
            >
              {PRIORITY_LABELS[p]}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Progress ───────────────────────────────────────────────────────────────────────────────────

const ROWS = 1240;
const count = (n: number) => n.toLocaleString("en-US");
type ImportPhase = "paused" | "reading" | "importing" | "done";

function ProgressDemo() {
  const [phase, setPhase] = useState<ImportPhase>("paused");
  const [rows, setRows] = useState(768);

  useEffect(() => {
    if (phase === "reading") {
      const id = setTimeout(() => setPhase("importing"), 900);
      return () => clearTimeout(id);
    }
    if (phase === "importing") {
      const id = setInterval(() => setRows((r) => Math.min(ROWS, r + 62)), 150);
      return () => clearInterval(id);
    }
  }, [phase]);
  useEffect(() => {
    if (phase === "importing" && rows >= ROWS) setPhase("done");
  }, [phase, rows]);

  const label =
    phase === "reading"
      ? "Reading transactions.csv"
      : phase === "done"
        ? `Imported ${count(ROWS)} transactions`
        : `${phase === "paused" ? "Paused at" : "Importing"} ${count(rows)} of ${count(ROWS)} transactions`;
  // Importing is step 4 of 5 in workspace setup.
  const steps = phase === "done" ? 4 : 3;
  const running = phase === "reading" || phase === "importing";

  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <Progress label={label} value={rows} max={ROWS} indeterminate={phase === "reading"} tone={phase === "done" ? "success" : "default"} />
      <Progress type="segments" label="Workspace setup" value={steps} max={5} segments={5} valueText={`${steps} of 5 steps`} size="sm" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Progress type="circle" size="sm" tone="accent" value={6.8} max={10} label="Storage: 6.8 of 10 GB" />
        <Button
          size="sm"
          variant={running ? "secondary" : "primary"}
          onClick={() => {
            if (running) setPhase("paused");
            else if (phase === "done") {
              setRows(0);
              setPhase("reading");
            } else setPhase("importing");
          }}
        >
          {running ? "Pause" : phase === "done" ? "Import again" : "Resume import"}
        </Button>
      </div>
    </div>
  );
}

// ─── Skeleton ───────────────────────────────────────────────────────────────────────────────────

const PAYMENTS: { name: string; detail: string; status: string; tone: BadgeTone }[] = [
  { name: "Mara Okafor", detail: "INV-2041 · $1,250.00", status: "Paid", tone: "success" },
  { name: "Tomas Lindqvist", detail: "INV-2039 · $480.00", status: "Paid", tone: "success" },
  { name: "Priya Raman", detail: "INV-2036 · $2,175.50", status: "Pending", tone: "warning" },
];

function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <div className={panel}>
        <div className="flex h-5 items-center justify-between gap-3">
          <p className="text-body font-medium leading-5 text-ink">Recent payments</p>
          {loading ? (
            <Skeleton width={112} height={10} />
          ) : (
            <span className="text-label leading-5 tabular-nums text-ink-muted">3 payments · $3,905.50</span>
          )}
        </div>
        <div className="mt-1">
          {loading ? (
            <SkeletonLayout layout="list" rows={3} label="Loading recent payments" />
          ) : (
            // Same row box as the list skeleton (40 px face, two lines, a 20 px pill), so the swap doesn't jump.
            <ul className="flex flex-col">
              {PAYMENTS.map((p, i) => (
                <li key={p.name} className={`flex items-center gap-3 py-3 ${i > 0 ? "border-t border-line/70" : ""}`}>
                  <Avatar name={p.name} size="md" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body leading-5 text-ink">{p.name}</span>
                    <span className="truncate text-caption leading-4 tabular-nums text-ink-muted">{p.detail}</span>
                  </div>
                  <Badge tone={p.tone}>{p.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Checkbox size="sm" label="Show loading state" checked={loading} onCheckedChange={setLoading} />
    </div>
  );
}

// ─── Status icon ────────────────────────────────────────────────────────────────────────────────

/** The one obvious next step from each status. */
const NEXT_STEP: Record<WorkflowStatus, { label: string; to: WorkflowStatus }> = {
  backlog: { label: "Move to Todo", to: "todo" },
  todo: { label: "Start work", to: "in-progress" },
  "in-progress": { label: "Request review", to: "in-review" },
  "in-review": { label: "Approve", to: "ready" },
  ready: { label: "Mark done", to: "done" },
  done: { label: "Reopen", to: "todo" },
  canceled: { label: "Restore", to: "backlog" },
  blocked: { label: "Unblock", to: "in-progress" },
};

const SAVE_COPY: Record<StatusIconSyncStatus, string> = {
  idle: "No changes yet",
  syncing: "Saving…",
  success: "Saved to the cloud",
  warning: "Saved, with one conflict to review",
  error: "Couldn't save; you're offline",
};

function StatusIconDemo() {
  const [status, setStatus] = useState<WorkflowStatus>("in-progress");
  // The sync states morph: the arc spins while saving, then closes into the outcome.
  const [save, setSave] = useState<StatusIconSyncStatus>("idle");
  const [outcome, setOutcome] = useState<"success" | "warning" | "error">("success");
  useEffect(() => {
    if (save !== "syncing") return;
    const id = setTimeout(() => setSave(outcome), 1600);
    return () => clearTimeout(id);
  }, [save, outcome]);
  const saveAs = (next: "success" | "warning" | "error") => {
    setOutcome(next);
    setSave("syncing");
  };
  const captionId = useId();
  const next = NEXT_STEP[status];
  return (
    <div className={panel}>
      <div className="flex items-center gap-2.5 rounded-control bg-inset px-3 py-2.5">
        <StatusIcon status={status} />
        <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">KLN-142</span>
        <span className="min-w-0 truncate text-body leading-5 text-ink">Checkout button overlaps the footer on phones</span>
      </div>
      <div className="mt-3">
        <Button size="sm" onClick={() => setStatus(next.to)}>
          {next.label}
        </Button>
      </div>
      <p id={captionId} className="mt-4 border-t border-line pt-3 text-caption leading-4 text-ink-muted">
        Move to
      </p>
      <div role="group" aria-labelledby={captionId} className="mt-2 grid grid-cols-2 justify-items-start gap-1">
        {WORKFLOW_STATUSES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === status ? "secondary" : "ghost"}
            aria-pressed={s === status}
            leadingIcon={<StatusIcon status={s} label={null} />}
            onClick={() => setStatus(s)}
          >
            {STATUS_LABELS[s]}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2.5 border-t border-line pt-3">
        <StatusIcon status={save} label={null} />
        <span className="min-w-0 truncate text-body leading-5 text-ink" role="status">
          {SAVE_COPY[save]}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        <Button size="sm" variant="secondary" onClick={() => saveAs("success")}>
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={() => saveAs("warning")}>
          Save with a conflict
        </Button>
        <Button size="sm" variant="ghost" onClick={() => saveAs("error")}>
          Save offline
        </Button>
      </div>
    </div>
  );
}

// ─── Toast ──────────────────────────────────────────────────────────────────────────────────────

const DRAFT_TITLES = ["Q3 planning notes", "Hiring plan, design team", "Offsite agenda"];

/** A pretend export that takes a couple of seconds, then hands back the file it made. */
const exportContacts = () => new Promise<string>((resolve) => window.setTimeout(() => resolve("contacts-2026-12-10.csv"), 1800));

function ToastDemo() {
  const [archived, setArchived] = useState(0);
  const archive = () => {
    const title = DRAFT_TITLES[archived % DRAFT_TITLES.length];
    setArchived((n) => n + 1);
    // Undo turns the same toast into its result instead of stacking a second one.
    toast(`“${title}” archived`, {
      description: "Find it under Archive for 30 days.",
      action: { label: "Undo", onClick: (id) => toast.success("Draft restored", { id, description: `“${title}” is back in Drafts.` }) },
    });
  };
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <p className="text-body font-medium leading-5 text-ink">Workspace actions</p>
        <p className="text-label leading-5 text-ink-muted">Each button reports back with a toast. Hover the stack to fan it out, swipe one away, or press F8.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => toast.success("Profile saved", { description: "Your new display name is live." })}>
          Save profile
        </Button>
        <Button size="sm" variant="secondary" onClick={archive}>
          Archive draft
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toast.promise(exportContacts, {
              loading: { title: "Exporting contacts", description: "1,284 rows" },
              success: (file) => ({ title: "Export ready", description: `${file} is in your downloads.` }),
              error: "Export failed",
            })
          }
        >
          Export contacts
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toast.error("Payment failed", {
              description: "The card ending 0119 was declined.",
              action: { label: "Update card", onClick: () => toast.info("Opening billing settings") },
            })
          }
        >
          Charge card
        </Button>
      </div>
      {/* Mount one Toaster near the root of the app; toast() works from anywhere after that. */}
      <Toaster position="bottom-right" />
    </div>
  );
}

export const feedbackDemos: Demo[] = [
  {
    slug: "alert-banner",
    name: "Alert banner",
    category: "feedback",
    origin: "ported",
    summary: "A full-width notice that can carry an action, switch tone as things resolve, and fold away when dismissed.",
    keywords: ["alert", "banner", "notice", "callout", "warning", "announcement bar", "system message"],
    render: () => <AlertBannerDemo />,
  },
  {
    slug: "badge",
    name: "Badge",
    category: "feedback",
    origin: "ported",
    summary: "A small label for a status, count or plan, with tone icons, a loading spinner, a live pulse and a mode that announces when its text changes.",
    keywords: ["badge", "tag", "label", "status pill", "chip", "count", "status badge", "loading badge", "live indicator", "pulse"],
    render: () => <BadgeDemo />,
  },
  {
    slug: "date-chip",
    name: "Date chip",
    category: "feedback",
    origin: "ported",
    summary: "A due date that reads as upcoming, due soon, overdue or done, worked out from today's date.",
    keywords: ["due date", "deadline", "overdue", "date badge", "relative date"],
    render: () => <DateChipDemo />,
  },
  {
    slug: "empty-state",
    name: "Empty state",
    category: "feedback",
    origin: "ported",
    summary: "Explains why a view is empty and offers the next step, for a first visit, a search with no hits or a failed load.",
    keywords: ["empty state", "no results", "zero state", "error state", "blank slate", "first run"],
    render: () => <EmptyStateDemo />,
  },
  {
    slug: "priority-icon",
    name: "Priority icon",
    category: "feedback",
    origin: "ported",
    summary: "A compact glyph for an issue's priority whose bars rise and fall as the level changes.",
    keywords: ["priority", "urgency", "issue priority", "signal bars", "triage"],
    render: () => <PriorityIconDemo />,
  },
  {
    slug: "progress",
    name: "Progress",
    category: "feedback",
    origin: "ported",
    summary: "Shows how far a task has got, as a bar, a row of steps or a ring, with an indeterminate mode for unknown lengths.",
    keywords: ["progress bar", "loader", "steps", "progress ring", "percent complete", "indeterminate", "spinner"],
    render: () => <ProgressDemo />,
  },
  {
    slug: "skeleton",
    name: "Skeleton",
    category: "feedback",
    origin: "ported",
    summary: "Placeholder shapes that hold the layout while content loads and tell screen readers it is on its way.",
    keywords: ["skeleton", "loading placeholder", "shimmer", "content loader", "ghost"],
    render: () => <SkeletonDemo />,
  },
  {
    slug: "status-icon",
    name: "Status icon",
    category: "feedback",
    origin: "ported",
    summary: "A distinct shape for each step of an issue workflow, plus sync states that morph from a spinning arc into done, warning or failed, so status reads without relying on colour.",
    keywords: ["issue status", "workflow state", "todo in progress done", "status glyph", "kanban status", "sync status", "saving indicator", "autosave"],
    render: () => <StatusIconDemo />,
  },
  {
    slug: "toast",
    name: "Toast",
    category: "feedback",
    origin: "ported",
    summary: "Short, non-blocking messages about what just happened, stacked in a corner, with an action such as Undo and a promise mode for work in progress.",
    keywords: ["toast", "snackbar", "notification", "sonner", "flash message", "growl", "undo", "toaster"],
    render: () => <ToastDemo />,
  },
];
