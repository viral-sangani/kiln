import { BellButton, Button, CopyButton, IconButton, SplitButton, type SplitButtonAction } from "@kiln/ui/porcelain";
import {
  Archive,
  ArrowRight,
  Bold,
  CalendarClock,
  Check,
  Download,
  Ellipsis,
  FileDown,
  FileText,
  Inbox,
  Italic,
  Mail,
  Plus,
  Reply,
  Send,
  Share2,
  Star,
  Trash,
  Underline,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Demo } from "../types";

function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" leadingIcon={<Plus />}>
          New invoice
        </Button>
        <Button variant="secondary">Export</Button>
        <Button variant="outline" trailingIcon={<ArrowRight />}>
          Continue
        </Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="destructive">Delete</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="xs">Extra small</Button>
        <Button size="sm" shape="rounded">
          Small
        </Button>
        <Button
          size="lg"
          loading={saving}
          onClick={() => {
            setSaving(true);
            setTimeout(() => setSaving(false), 1600);
          }}
        >
          {saving ? "Saving" : "Save changes"}
        </Button>
        <Button size="lg" variant="secondary" shortcut={["⌘", "K"]}>
          Search
        </Button>
        <Button size="lg" variant="outline" ripple>
          Add to cart
        </Button>
      </div>
    </div>
  );
}

// ---- Icon button ----

type Mark = "bold" | "italic" | "underline";
const MARKS: { id: Mark; label: string; icon: ReactNode }[] = [
  { id: "bold", label: "Bold", icon: <Bold /> },
  { id: "italic", label: "Italic", icon: <Italic /> },
  { id: "underline", label: "Underline", icon: <Underline /> },
];

function IconButtonDemo() {
  const [note, setNote] = useState("Invoice INV-2041 from Juniper Labs");
  const [starred, setStarred] = useState(false);
  const [unread, setUnread] = useState(3);
  const [marks, setMarks] = useState<Record<Mark, boolean>>({ bold: true, italic: false, underline: false });

  return (
    <div className="flex flex-col items-center gap-5">
      {/* A mail toolbar: quiet ghost buttons, a pressed toggle and an unread dot. */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-control bg-panel p-1 shadow-resting">
          <IconButton aria-label="Reply" onClick={() => setNote("Replying to Juniper Labs")}>
            <Reply />
          </IconButton>
          <IconButton aria-label="Archive" onClick={() => setNote("Archived. You’ll find it in All mail.")}>
            <Archive />
          </IconButton>
          <IconButton
            aria-label="Star"
            aria-pressed={starred}
            onClick={() => {
              setStarred(!starred);
              setNote(starred ? "Star removed" : "Starred");
            }}
          >
            <Star className={starred ? "fill-current" : undefined} />
          </IconButton>
          <span aria-hidden className="mx-1 h-5 w-px bg-line" />
          <IconButton
            aria-label={unread > 0 ? `Inbox, ${unread} unread` : "Inbox"}
            indicator={unread > 0}
            onClick={() => {
              setUnread(0);
              setNote("Inbox opened. You’re all caught up.");
            }}
          >
            <Inbox />
          </IconButton>
        </div>
        <p role="status" className="text-caption text-ink-muted">
          {note}
        </p>
      </div>

      {/* The four styles side by side. */}
      <div className="flex items-center gap-3">
        <IconButton variant="solid" aria-label="New invoice" onClick={() => setNote("New invoice started")}>
          <Plus />
        </IconButton>
        <IconButton variant="outline" aria-label="Share" onClick={() => setNote("Share link ready")}>
          <Share2 />
        </IconButton>
        <IconButton variant="soft" aria-label="Download PDF" onClick={() => setNote("INV-2041.pdf downloaded")}>
          <Download />
        </IconButton>
        <IconButton variant="ghost" aria-label="More actions" onClick={() => setNote("More actions")}>
          <Ellipsis />
        </IconButton>
      </div>

      {/* Square, small toggles for a formatting bar. */}
      <div role="group" aria-label="Text formatting" className="flex items-center gap-1">
        {MARKS.map((m) => (
          <IconButton
            key={m.id}
            shape="square"
            size="sm"
            variant={marks[m.id] ? "soft" : "ghost"}
            aria-label={m.label}
            aria-pressed={marks[m.id]}
            onClick={() => setMarks((all) => ({ ...all, [m.id]: !all[m.id] }))}
          >
            {m.icon}
          </IconButton>
        ))}
      </div>
    </div>
  );
}

// ---- Split button ----

const icon20 = { size: 20, strokeWidth: 1.5 } as const;
const icon16 = { size: 16, strokeWidth: 1.75 } as const;

const INVOICE_ACTIONS: SplitButtonAction[] = [
  { id: "schedule", label: "Schedule send", description: "Tomorrow at 9:00 AM", icon: <CalendarClock {...icon20} /> },
  { id: "pdf", label: "Download PDF", icon: <FileDown {...icon20} />, shortcut: "⌘D" },
  { id: "paid", label: "Mark as paid", icon: <Check {...icon20} /> },
  { id: "void", label: "Void invoice", icon: <Trash {...icon20} />, destructive: true },
];

const EXPORT_ACTIONS: SplitButtonAction[] = [
  { id: "pdf", label: "Export as PDF", icon: <FileText {...icon20} /> },
  { id: "json", label: "Export as JSON", icon: <FileDown {...icon20} /> },
  { id: "email", label: "Email the export", description: "To priya.raman@example.com", icon: <Mail {...icon20} /> },
];

const OUTCOMES: Record<string, string> = {
  schedule: "INV-2041 will go out tomorrow at 9:00 AM",
  "invoice:pdf": "INV-2041.pdf downloaded",
  paid: "INV-2041 marked as paid: $1,240.00",
  void: "INV-2041 voided",
  "export:pdf": "38 invoices exported as PDF",
  json: "38 invoices exported as JSON",
  email: "Export emailed to priya.raman@example.com",
};

function SplitButtonDemo() {
  const [status, setStatus] = useState("INV-2041 · $1,240.00 · Draft");
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SplitButton
          icon={<Send {...icon20} />}
          actions={INVOICE_ACTIONS}
          onClick={() => setStatus("INV-2041 sent to Juniper Labs")}
          onAction={(id) => setStatus(OUTCOMES[id === "pdf" ? "invoice:pdf" : id])}
          menuLabel="More ways to send"
          align="start"
        >
          Send invoice
        </SplitButton>
        <SplitButton
          variant="secondary"
          size="sm"
          icon={<Download {...icon16} />}
          actions={EXPORT_ACTIONS}
          onClick={() => setStatus("38 invoices exported as CSV")}
          onAction={(id) => setStatus(OUTCOMES[id === "pdf" ? "export:pdf" : id])}
          menuLabel="Other export formats"
        >
          Export CSV
        </SplitButton>
      </div>
      <p role="status" className="text-label text-ink-muted">
        {status}
      </p>
    </div>
  );
}

// ---- Bell button ----

interface Activity {
  id: number;
  who: string;
  what: string;
  when: string;
  unread: boolean;
}

const ACTIVITY: Activity[] = [
  { id: 1, who: "Dana Whitfield", what: "approved invoice INV-2041", when: "2 min ago", unread: true },
  { id: 2, who: "Marco Ruiz", what: "commented on the Q3 budget", when: "1 hr ago", unread: true },
  { id: 3, who: "Priya Raman", what: "added you to Harbor & Pine", when: "Yesterday", unread: false },
];

const ARRIVALS = [
  { who: "Lena Okafor", what: "paid invoice INV-2038 ($860.00)" },
  { who: "Tomás Berg", what: "mentioned you in Launch checklist" },
  { who: "Maya Ortiz", what: "shared Brand refresh v2 with you" },
];

function BellButtonDemo() {
  const [items, setItems] = useState(ACTIVITY);
  const [arrived, setArrived] = useState(0);
  const unread = items.filter((i) => i.unread).length;

  const arrive = () => {
    const next = ARRIVALS[arrived % ARRIVALS.length];
    setArrived(arrived + 1);
    setItems((list) => [{ id: 100 + arrived, ...next, when: "Just now", unread: true }, ...list].slice(0, 4));
  };
  // No id marks every row as read.
  const markRead = (id?: number) => setItems((list) => list.map((i) => (id === undefined || i.id === id ? { ...i, unread: false } : i)));

  return (
    <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between rounded-control bg-panel py-1.5 pl-3 pr-1.5 shadow-resting">
        <span className="text-body font-medium text-ink">Larkspur Studio</span>
        <BellButton
          count={unread}
          panelWidth={320}
          panel={({ close }) => (
            <div className="flex flex-col py-2">
              <div className="flex items-center justify-between gap-3 pb-1 pl-4 pr-2">
                <p className="text-body font-medium text-ink">Notifications</p>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={unread === 0}
                  onClick={() => {
                    markRead();
                    close();
                  }}
                >
                  Mark all as read
                </Button>
              </div>
              <ul className="flex flex-col px-1.5">
                {items.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => markRead(i.id)}
                      className="flex w-full items-start gap-2.5 rounded-control-sm px-2.5 py-2 text-left outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${i.unread ? "bg-signal" : ""}`} />
                      <span className="flex min-w-0 flex-col">
                        <span className="text-label text-ink">
                          <span className="font-medium">{i.who}</span> {i.what}
                        </span>
                        <span className="text-caption text-ink-muted">
                          {i.when}
                          {i.unread && <span className="sr-only">, unread</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        />
      </div>
      <Button variant="secondary" size="sm" onClick={arrive}>
        Simulate a new notification
      </Button>
    </div>
  );
}

// ---- Copy button ----

const TRANSFER = [
  { label: "Account name", shown: "Fernhill Design Co.", copy: "Fernhill Design Co." },
  { label: "Account number", shown: "4021 7763 9910", copy: "402177639910" },
  { label: "Routing number", shown: "110 492 817", copy: "110492817" },
  { label: "Reference", shown: "INV-2041", copy: "INV-2041" },
];
const ALL_DETAILS = TRANSFER.map((r) => `${r.label}: ${r.copy}`).join("\n");

function CopyButtonDemo() {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[340px] rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium text-ink">Pay by bank transfer</p>
      <p className="text-label text-ink-muted">$1,240.00 due by December 24</p>
      <dl className="mt-2 flex flex-col">
        {TRANSFER.map((r) => (
          <div key={r.label} className="flex h-9 items-center justify-between gap-3">
            <dt className="text-label text-ink-muted">{r.label}</dt>
            <dd className="flex items-center gap-1 text-label font-medium tabular-nums text-ink">
              {r.shown}
              <CopyButton size="sm" value={r.copy} aria-label={`Copy ${r.label.toLowerCase()}`} onCopy={() => setCopied(r.label)} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-3">
        <p role="status" className="text-caption text-ink-muted">
          {copied ? `${copied} copied` : "Add the reference so we can match your payment."}
        </p>
        <CopyButton variant="secondary" label="Copy all" value={ALL_DETAILS} onCopy={() => setCopied("All details")} />
      </div>
    </div>
  );
}

export const actionsDemos: Demo[] = [
  {
    slug: "button",
    name: "Button",
    category: "actions",
    origin: "ported",
    summary: "Five variants, five sizes, pill or rounded, with icons, a shortcut, a loading state and an optional press ripple.",
    keywords: ["button", "CTA", "primary action", "submit", "loading button", "keyboard shortcut", "variants", "ripple", "material ripple", "press feedback"],
    span: "wide",
    render: () => <ButtonDemo />,
  },
  {
    slug: "icon-button",
    name: "Icon button",
    category: "actions",
    origin: "ported",
    summary: "A glyph-only button in four styles, round or square, that can act as a toggle or carry an unread dot.",
    keywords: ["icon button", "toolbar button", "toggle button", "glyph", "unread dot", "square button", "round button"],
    render: () => <IconButtonDemo />,
  },
  {
    slug: "split-button",
    name: "Split button",
    category: "actions",
    origin: "ported",
    summary: "One main action with a chevron beside it that opens the related actions, like scheduling or voiding an invoice.",
    keywords: ["split button", "dropdown button", "menu button", "button group", "more actions", "secondary actions"],
    render: () => <SplitButtonDemo />,
  },
  {
    slug: "bell-button",
    name: "Bell button",
    category: "actions",
    origin: "ported",
    summary: "A notification bell that rings when the unread count goes up and opens a panel of recent activity.",
    keywords: ["notifications", "bell", "inbox", "unread count", "activity feed", "notification center"],
    render: () => <BellButtonDemo />,
  },
  {
    slug: "copy-button",
    name: "Copy button",
    category: "actions",
    origin: "ported",
    summary: "Puts a value on the clipboard and confirms it in place, as a bare icon in a row or as a labelled button.",
    keywords: ["copy to clipboard", "clipboard", "copy link", "copied state", "share"],
    render: () => <CopyButtonDemo />,
  },
];
