import { Button, IconButton, Popover, Tooltip } from "@kiln/ui/porcelain";
import { AlarmClock, Bold, Italic, Strikethrough, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog } from "@kiln/ui/porcelain";
import { AlertDialog } from "@kiln/ui/porcelain";
import { Drawer } from "@kiln/ui/porcelain";
import { BottomSheet } from "@kiln/ui/porcelain";
import { CommandPalette, type CommandPaletteItem } from "@kiln/ui/porcelain";
import { Badge, Checkbox, FilterChips, Input, RadioGroup } from "@kiln/ui/porcelain";
import { Archive, Copy, Keyboard, LayoutDashboard, LifeBuoy, LogOut, Monitor, Moon, Palette, Plus, Search, Settings, SlidersHorizontal, Smartphone, Sun, UserPlus } from "lucide-react";
import { useRef } from "react";
import type { Demo } from "../types";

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

/* Dialog: invite people to a workspace. The email field takes focus, a Popover inside sets the link expiry, and Send
   closes the dialog through the footer's `close`. */

const INVITE_ROLES = [
  { value: "member", label: "Member", description: "Creates and edits projects." },
  { value: "viewer", label: "Viewer", description: "Comments, but can't edit." },
  { value: "admin", label: "Admin", description: "Also manages billing and people." },
];

const INVITE_EXPIRY = [
  { id: "1d", label: "1 day" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

function DialogDemo() {
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState("member");
  const [expiry, setExpiry] = useState(INVITE_EXPIRY[1]!);
  const [sent, setSent] = useState("");
  const emailField = useRef<HTMLInputElement>(null);
  const count = emails.split(",").filter((e) => e.trim()).length;
  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog
        trigger={<Button leadingIcon={<UserPlus />}>Invite people</Button>}
        title="Invite people"
        description="They get an email with a link to join the Northwind workspace."
        initialFocus={emailField}
        footer={({ close }) => (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={count === 0}
              onClick={() => {
                setSent(`Sent ${count} ${count === 1 ? "invite" : "invites"} as ${role}, valid for ${expiry.label}.`);
                setEmails("");
                close();
              }}
            >
              Send invites
            </Button>
          </>
        )}
      >
        <div className="flex flex-col gap-5">
          <Input ref={emailField} label="Email addresses" placeholder="name@company.com" hint="Separate addresses with commas." value={emails} onValueChange={setEmails} />
          <RadioGroup label="Role" options={INVITE_ROLES} value={role} onValueChange={setRole} />
          <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-2 pl-3 pr-2">
            <p className="text-label text-ink-muted">Invite links expire after {expiry.label}.</p>
            <Popover portal align="end" width={220} title="Link expiry" trigger={<Button size="xs" variant="ghost">Change</Button>}>
              {({ close }) => (
                <ul className="-mx-2 flex flex-col gap-0.5">
                  {INVITE_EXPIRY.map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        aria-current={option.id === expiry.id || undefined}
                        onClick={() => {
                          setExpiry(option);
                          close();
                        }}
                        className="flex h-9 w-full items-center rounded-control-sm px-2 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal aria-[current]:font-medium"
                      >
                        {option.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Popover>
          </div>
        </div>
      </Dialog>
      <p aria-live="polite" className="text-center text-label text-ink-muted">
        {sent || "No invites sent yet."}
      </p>
    </div>
  );
}

/* Alert dialog: sign out of every other device. Confirming waits on the request, with a spinner on the button. */

const SESSIONS = [
  { id: "mac", device: "MacBook Pro", where: "Lisbon · This device", current: true },
  { id: "phone", device: "iPhone 16", where: "Lisbon · 2 hours ago", current: false },
  { id: "pc", device: "Windows PC", where: "Porto · 3 days ago", current: false },
];

function AlertDialogDemo() {
  const [sessions, setSessions] = useState(SESSIONS);
  const others = sessions.filter((s) => !s.current).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <ul className="flex flex-col gap-3">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-ink-muted [&_svg]:size-4">{s.id === "phone" ? <Smartphone /> : <Monitor />}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-medium text-ink">{s.device}</p>
              <p className="truncate text-label text-ink-muted">{s.where}</p>
            </div>
            {s.current && <Badge tone="success" size="sm">Active</Badge>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-4">
        <p aria-live="polite" className="text-label text-ink-muted">
          {others ? `${others} other ${others === 1 ? "device" : "devices"}` : "Signed out everywhere else."}
        </p>
        <AlertDialog
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<LogOut />}>
              Sign out others
            </Button>
          }
          tone="danger"
          title="Sign out of other devices?"
          description="You stay signed in here. Everywhere else needs your password again."
          confirmLabel="Sign out"
          cancelLabel="Stay signed in"
          onConfirm={() =>
            new Promise<void>((resolve) =>
              setTimeout(() => {
                setSessions((all) => all.filter((s) => s.current));
                resolve();
              }, 1200),
            )
          }
        />
      </div>
    </div>
  );
}

/* Drawer: an order list. One controlled drawer shows the order you pick, sliding in from the right. */

const ORDERS = [
  {
    id: "1042",
    customer: "Mara Okafor",
    placed: "today at 9:41",
    status: "Paid",
    lines: [
      { name: "Linen overshirt", qty: 1, price: 98 },
      { name: "Merino socks, 3 pack", qty: 2, price: 24 },
    ],
    shipping: 8,
    address: "Rua das Flores 12, 1200-195 Lisbon",
  },
  {
    id: "1041",
    customer: "Theo Lindqvist",
    placed: "yesterday at 18:02",
    status: "Shipped",
    lines: [{ name: "Canvas tote", qty: 1, price: 42 }],
    shipping: 0,
    address: "Kungsgatan 4, 111 43 Stockholm",
  },
  {
    id: "1040",
    customer: "Ana Ruiz",
    placed: "Mar 2 at 11:15",
    status: "Refunded",
    lines: [
      { name: "Wool beanie", qty: 1, price: 36 },
      { name: "Leather card case", qty: 1, price: 54 },
    ],
    shipping: 6,
    address: "Calle Mayor 7, 28013 Madrid",
  },
];

const money = (n: number) => `€${n.toFixed(2)}`;

function DrawerDemo() {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState(ORDERS[0]!);
  const subtotal = order.lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  return (
    <div className="w-full max-w-sm divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
      {ORDERS.map((o) => (
        <div key={o.id} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium text-ink">Order #{o.id}</p>
            <p className="truncate text-label text-ink-muted">
              {o.customer} · {money(o.lines.reduce((sum, l) => sum + l.qty * l.price, 0) + o.shipping)}
            </p>
          </div>
          <Button
            size="xs"
            variant="secondary"
            aria-label={`View order ${o.id}`}
            onClick={() => {
              setOrder(o);
              setOpen(true);
            }}
          >
            View
          </Button>
        </div>
      ))}
      {/* The order stays set while the drawer slides out, so its content never blanks mid-exit. */}
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title={`Order #${order.id}`}
        description={`${order.customer}, placed ${order.placed}`}
        footer={({ close }) => (
          <>
            <Button variant="secondary" onClick={close}>
              Close
            </Button>
            <Button onClick={close}>Print packing slip</Button>
          </>
        )}
      >
        <div className="flex flex-col gap-6">
          <Badge tone={order.status === "Refunded" ? "warning" : order.status === "Shipped" ? "success" : "accent"} className="self-start">
            {order.status}
          </Badge>
          <section>
            <h3 className="text-label font-medium text-ink-muted">Items</h3>
            <ul className="mt-2 divide-y divide-line-soft">
              {order.lines.map((l) => (
                <li key={l.name} className="flex items-baseline justify-between gap-3 py-2.5 text-body">
                  <span className="text-ink">
                    {l.name} <span className="text-ink-muted">× {l.qty}</span>
                  </span>
                  <span className="tabular-nums text-ink">{money(l.qty * l.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 flex flex-col gap-1.5 border-t border-line-soft pt-3 text-body">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Shipping</dt>
                <dd className="tabular-nums text-ink">{order.shipping ? money(order.shipping) : "Free"}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt className="text-ink">Total</dt>
                <dd className="tabular-nums text-ink">{money(subtotal + order.shipping)}</dd>
              </div>
            </dl>
          </section>
          <section>
            <h3 className="text-label font-medium text-ink-muted">Ship to</h3>
            <p className="mt-2 text-body text-ink">{order.address}</p>
          </section>
        </div>
      </Drawer>
    </div>
  );
}

/* Bottom sheet: filters for a list of stays. It opens at half height; drag it, or press the handle, to see all of
   it. Show closes it through `close`. */

const STAY_TYPES = [
  { value: "home", label: "Entire home" },
  { value: "room", label: "Private room" },
  { value: "hotel", label: "Hotel" },
];

const AMENITIES = ["Wi-Fi", "Kitchen", "Washer", "Free parking", "Air conditioning", "Workspace", "Pool", "EV charger"];

function BottomSheetDemo() {
  const [types, setTypes] = useState<string[]>(["home"]);
  const [amenities, setAmenities] = useState<string[]>(["Wi-Fi"]);
  const count = 140 - types.length * 12 - amenities.length * 9;
  return (
    <div className="flex flex-col items-center gap-3">
      <BottomSheet
        trigger={
          <Button variant="secondary" leadingIcon={<SlidersHorizontal />}>
            Filters
          </Button>
        }
        title="Filters"
        description={`${count} stays match`}
      >
        {({ close }) => (
          <div className="flex flex-col gap-6">
            <FilterChips aria-label="Type of place" options={STAY_TYPES} value={types} onValueChange={setTypes} multiple />
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-label font-medium text-ink-muted">Amenities</legend>
              {AMENITIES.map((a) => (
                <Checkbox
                  key={a}
                  label={a}
                  checked={amenities.includes(a)}
                  onCheckedChange={(on) => setAmenities(on ? [...amenities, a] : amenities.filter((x) => x !== a))}
                />
              ))}
            </fieldset>
            <Button size="lg" onClick={close}>
              Show {count} stays
            </Button>
          </div>
        )}
      </BottomSheet>
      <p aria-live="polite" className="text-label text-ink-muted">
        {types.length + amenities.length} filters on
      </p>
    </div>
  );
}

/* Command palette: ⌘K (or Ctrl K) anywhere on the page, or the button. "Change theme" opens a page of its own. */

const COMMANDS: CommandPaletteItem[] = [
  { id: "new-project", label: "New project", group: "Projects", icon: <Plus />, shortcut: ["⌘", "N"], keywords: ["create", "add"] },
  { id: "duplicate", label: "Duplicate project", description: "Copies settings and members", group: "Projects", icon: <Copy />, shortcut: ["⌘", "D"], keywords: ["copy", "clone"] },
  { id: "archive", label: "Archive project", description: "Owners only", group: "Projects", icon: <Archive />, disabled: true },
  { id: "dashboard", label: "Go to dashboard", group: "Navigation", icon: <LayoutDashboard />, shortcut: ["G", "D"], keywords: ["home"] },
  { id: "settings", label: "Open settings", group: "Navigation", icon: <Settings />, shortcut: ["⌘", ","], keywords: ["preferences"] },
  { id: "invite", label: "Invite people", group: "Navigation", icon: <UserPlus />, keywords: ["team", "members"] },
  {
    id: "theme",
    label: "Change theme",
    group: "Preferences",
    icon: <Palette />,
    keywords: ["dark mode", "appearance"],
    items: [
      { id: "theme-light", label: "Light", icon: <Sun /> },
      { id: "theme-dark", label: "Dark", icon: <Moon /> },
      { id: "theme-system", label: "Match system", icon: <Monitor /> },
    ],
  },
  { id: "shortcuts", label: "Keyboard shortcuts", group: "Help", icon: <Keyboard />, shortcut: ["?"] },
  { id: "support", label: "Contact support", group: "Help", icon: <LifeBuoy />, keywords: ["help", "chat"] },
];

function CommandPaletteDemo() {
  const [ran, setRan] = useState("");
  return (
    <div className="flex flex-col items-center gap-3">
      <CommandPalette
        items={COMMANDS}
        defaultRecent={["settings"]}
        onSelect={(item) => setRan(item.label)}
        trigger={
          <Button variant="secondary" leadingIcon={<Search />} shortcut={["⌘", "K"]}>
            Search commands
          </Button>
        }
      />
      <p aria-live="polite" className="text-label text-ink-muted">
        {ran ? `Ran “${ran}”` : "Nothing run yet"}
      </p>
    </div>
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
    slug: "dialog",
    name: "Dialog",
    category: "overlays",
    origin: "ported",
    summary: "A modal window with a title, a scrolling body and footer actions, for a focused task such as a short form.",
    keywords: ["modal", "dialog", "popup window", "lightbox", "form dialog", "radix dialog", "showModal"],
    render: () => <DialogDemo />,
  },
  {
    slug: "alert-dialog",
    name: "Alert dialog",
    category: "overlays",
    origin: "original",
    summary: "A confirmation that interrupts before a destructive or important action, with a spinner while it runs.",
    keywords: ["confirm dialog", "are you sure", "destructive confirmation", "delete confirmation", "alertdialog", "confirm modal"],
    render: () => <AlertDialogDemo />,
  },
  {
    slug: "drawer",
    name: "Drawer",
    category: "overlays",
    origin: "ported",
    summary: "A panel that slides in from an edge of the screen, for details or settings beside the page.",
    keywords: ["side sheet", "sheet", "slide-over", "side panel", "offcanvas", "flyout panel"],
    render: () => <DrawerDemo />,
  },
  {
    slug: "bottom-sheet",
    name: "Bottom sheet",
    category: "overlays",
    origin: "ported",
    summary: "A mobile sheet that rises from the bottom, rests at snap points and closes with a flick down.",
    keywords: ["action sheet", "mobile drawer", "vaul", "swipe up panel", "snap points", "detents"],
    render: () => <BottomSheetDemo />,
  },
  {
    slug: "command-palette",
    name: "Command palette",
    category: "overlays",
    origin: "ported",
    summary: "A searchable list of commands that opens with ⌘K, with groups, shortcuts, recent picks and nested pages.",
    keywords: ["cmdk", "command menu", "spotlight", "quick open", "kbar", "cmd k", "omnibar"],
    span: "wide",
    render: () => <CommandPaletteDemo />,
  },
];
