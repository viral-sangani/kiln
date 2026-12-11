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
import { DropdownMenu, type DropdownMenuEntry } from "@kiln/ui/porcelain";
import { ContextMenu } from "@kiln/ui/porcelain";
import { HoverCard, HoverCardProfile } from "@kiln/ui/porcelain";
import { ArrowDownUp, FileText, Folder, Link2, Mail, MapPin, MoreHorizontal, Pencil, Share2, Star, Trash2 } from "lucide-react";
import { Apple, Mountain, Sailboat } from "lucide-react";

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
          padding="sm"
          portal
        >
          {({ close }) => (
            <ul className="flex flex-col gap-0.5">
              {SNOOZE_TIMES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSnoozed(t);
                      close();
                    }}
                    className="flex h-9 w-full items-center justify-between gap-3 rounded-control-sm px-2.5 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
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
            <Popover portal align="end" width={220} padding="sm" title="Link expiry" trigger={<Button size="xs" variant="ghost">Change</Button>}>
              {({ close }) => (
                <ul className="flex flex-col gap-0.5">
                  {INVITE_EXPIRY.map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        aria-current={option.id === expiry.id || undefined}
                        onClick={() => {
                          setExpiry(option);
                          close();
                        }}
                        className="flex h-9 w-full items-center rounded-control-sm px-2.5 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal aria-[current]:font-medium"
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

// Stand-ins for photos: a wash of colour and a glyph for each scene.
const PHOTOS = [
  { id: "harbour", title: "Harbour at dusk", scene: <Sailboat />, look: "from-ai-wash to-signal-wash text-signal-ink" },
  { id: "market", title: "Morning market", scene: <Apple />, look: "from-caution-wash to-positive-wash text-caution-ink" },
  { id: "ridge", title: "Ridge trail", scene: <Mountain />, look: "from-positive-wash to-signal-wash text-positive-ink" },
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
              className="flex w-full flex-col gap-1.5 rounded-control text-left outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              onClick={() => setLast(`open · ${photo.title}`)}
            >
              <span aria-hidden className={`grid aspect-[4/3] w-full place-items-center rounded-control bg-linear-to-br shadow-hairline [&_svg]:size-7 ${photo.look}`}>
                {photo.scene}
              </span>
              <span className="truncate px-0.5 text-label text-ink">{photo.title}</span>
            </button>
            {/* The same actions, in plain sight: a context menu alone is hard to discover. */}
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label={`More actions for ${photo.title}`} size="xs" variant="soft" className="absolute right-1.5 top-1.5">
                  <MoreHorizontal />
                </IconButton>
              }
              items={PHOTO_ACTIONS}
              onAction={(id) => setLast(`${id} · ${photo.title}`)}
            />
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
