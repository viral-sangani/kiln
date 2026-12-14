import {
  Button,
  Checkbox,
  Combobox,
  FilterChips,
  QuantityStepper,
  RadioGroup,
  Rating,
  StepSlider,
  Switch,
  ThemeToggle,
  type CheckedState,
  type ComboboxGroup,
  type FilterChipOption,
  type RadioOption,
  type StepSliderLevel,
  type ThemeMode,
  type ThemeToggleTransition,
} from "@kiln/ui/porcelain";
import { Gift, Globe, Leaf, Package, Undo2 } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Select, type SelectGroup, type SelectOption } from "@kiln/ui/porcelain";
import { MultiSelect, type MultiSelectGroup } from "@kiln/ui/porcelain";
import { Cloud, Server, Zap } from "lucide-react";
import type { Demo } from "../types";
import { SegmentedControl, type SegmentedControlOption } from "@kiln/ui/porcelain";
import { ToggleGroup, ToggleGroupItem } from "@kiln/ui/porcelain";
import { Slider } from "@kiln/ui/porcelain";
import { AlignCenter, AlignLeft, AlignRight, Bold, Columns3, Italic, LayoutList, MessageSquare, PenLine, Strikethrough, Underline } from "lucide-react";
import { ColorPicker, type ColorPickerSwatch } from "@kiln/ui/porcelain";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/* Checkbox: a parent box that goes mixed when only some of its items are on. */

const ALERTS = [
  { id: "mentions", label: "Mentions and replies", description: "When someone tags you or answers your comment." },
  { id: "assigned", label: "Tasks assigned to me" },
  { id: "digest", label: "Weekly project digest", description: "A Monday recap of what moved last week." },
];

function CheckboxDemo() {
  const titleId = useId();
  const [on, setOn] = useState<Record<string, boolean>>({ mentions: true, assigned: true, digest: false });
  const count = ALERTS.filter((a) => on[a.id]).length;
  const all: CheckedState = count === ALERTS.length ? true : count === 0 ? false : "mixed";
  return (
    <div role="group" aria-labelledby={titleId} className="flex w-full max-w-sm flex-col gap-3">
      <p id={titleId} className="text-body font-medium text-ink">
        Email me about
      </p>
      <Checkbox label="All project activity" checked={all} onCheckedChange={(next) => setOn(Object.fromEntries(ALERTS.map((a) => [a.id, next])))} />
      <div className="flex flex-col gap-3 pl-6.5">
        {ALERTS.map((a) => (
          <Checkbox
            key={a.id}
            label={a.label}
            description={a.description}
            checked={on[a.id]}
            onCheckedChange={(next) => setOn((prev) => ({ ...prev, [a.id]: next }))}
          />
        ))}
      </div>
      <div className="border-t border-line pt-3">
        <Checkbox size="sm" label="Security alerts" description="Always on. Your workspace admin requires them." checked disabled />
      </div>
    </div>
  );
}

/* Combobox: a grouped time zone picker that searches cities and abbreviations too. */

const TIME_ZONES: ComboboxGroup[] = [
  {
    label: "Americas",
    options: [
      { value: "America/Los_Angeles", label: "Pacific Time", description: "Los Angeles, Vancouver", meta: "GMT-8", keywords: ["PST", "PDT", "Seattle", "San Francisco"] },
      { value: "America/Denver", label: "Mountain Time", description: "Denver, Calgary", meta: "GMT-7", keywords: ["MST", "MDT", "Salt Lake City"] },
      { value: "America/Chicago", label: "Central Time", description: "Chicago, Mexico City", meta: "GMT-6", keywords: ["CST", "CDT", "Dallas", "Houston"] },
      { value: "America/New_York", label: "Eastern Time", description: "New York, Toronto", meta: "GMT-5", keywords: ["EST", "EDT", "Boston", "Miami"] },
      { value: "America/Sao_Paulo", label: "Brasília Time", description: "São Paulo, Rio de Janeiro", meta: "GMT-3", keywords: ["BRT"] },
    ],
  },
  {
    label: "Europe and Africa",
    options: [
      { value: "Europe/London", label: "Greenwich Mean Time", description: "London, Dublin, Lisbon", meta: "GMT+0", keywords: ["UTC", "GMT", "BST"] },
      { value: "Europe/Berlin", label: "Central European Time", description: "Berlin, Paris, Madrid", meta: "GMT+1", keywords: ["CET", "CEST", "Amsterdam", "Rome"] },
      { value: "Europe/Athens", label: "Eastern European Time", description: "Athens, Helsinki, Cairo", meta: "GMT+2", keywords: ["EET", "EEST", "Bucharest"] },
      { value: "Africa/Nairobi", label: "East Africa Time", description: "Nairobi, Addis Ababa", meta: "GMT+3", keywords: ["EAT"] },
    ],
  },
  {
    label: "Asia and Pacific",
    options: [
      { value: "Asia/Dubai", label: "Gulf Standard Time", description: "Dubai, Abu Dhabi", meta: "GMT+4", keywords: ["GST", "Muscat"] },
      { value: "Asia/Kolkata", label: "India Standard Time", description: "Mumbai, Bengaluru, Delhi", meta: "GMT+5:30", keywords: ["IST", "Kolkata", "Chennai"] },
      { value: "Asia/Singapore", label: "Singapore Time", description: "Singapore", meta: "GMT+8", keywords: ["SGT"] },
      { value: "Asia/Tokyo", label: "Japan Standard Time", description: "Tokyo, Osaka", meta: "GMT+9", keywords: ["JST", "Sapporo"] },
      { value: "Australia/Sydney", label: "Australian Eastern Time", description: "Sydney, Melbourne", meta: "GMT+10", keywords: ["AEST", "AEDT", "Canberra"] },
      { value: "Pacific/Auckland", label: "New Zealand Time", description: "Auckland, Wellington", meta: "GMT+12", keywords: ["NZST", "NZDT"] },
    ],
  },
];

/** The current time, refreshed often enough for a clock that shows minutes. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function ComboboxDemo() {
  const [zone, setZone] = useState("America/New_York");
  const now = useNow();
  const time = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(now);
  return (
    <div className="w-full max-w-xs">
      <Combobox
        label="Time zone"
        icon={<Globe />}
        options={TIME_ZONES}
        value={zone}
        onValueChange={setZone}
        hint={`It's ${time} there now. Meetings and reminders follow this zone.`}
      />
    </div>
  );
}

/* Filter chips: stage chips (several at once, the last two folded behind "+2 more") and owner chips (one at a time)
   narrowing a deal pipeline. */

type Owner = "me" | "team" | "none";

const STAGES: { value: string; label: string; deals: Record<Owner, number> }[] = [
  { value: "lead", label: "Lead", deals: { me: 12, team: 23, none: 13 } },
  { value: "qualified", label: "Qualified", deals: { me: 9, team: 17, none: 5 } },
  { value: "proposal", label: "Proposal", deals: { me: 5, team: 8, none: 1 } },
  { value: "negotiation", label: "Negotiation", deals: { me: 3, team: 4, none: 0 } },
  { value: "won", label: "Won", deals: { me: 4, team: 5, none: 0 } },
];

const OWNERS: FilterChipOption[] = [
  { value: "me", label: "Me" },
  { value: "team", label: "Teammates" },
  { value: "none", label: "Unassigned" },
];

function FilterChipsDemo() {
  const [stages, setStages] = useState<string[]>(["qualified", "proposal"]);
  const [owner, setOwner] = useState<string[]>([]);
  const dealsFor = (deals: Record<Owner, number>) => (owner.length > 0 ? deals[owner[0] as Owner] : deals.me + deals.team + deals.none);
  const options: FilterChipOption[] = STAGES.map((s) => ({ value: s.value, label: s.label, count: dealsFor(s.deals) }));
  const shown = options.filter((o) => stages.length === 0 || stages.includes(o.value)).reduce((sum, o) => sum + (o.count ?? 0), 0);
  return (
    <div className="flex w-full flex-col gap-3">
      <FilterChips aria-label="Filter deals by stage" options={options} value={stages} onValueChange={setStages} maxVisible={3} />
      <FilterChips
        aria-label="Filter deals by owner"
        multiple={false}
        all="Any owner"
        clearLabel={false}
        size="sm"
        options={OWNERS}
        value={owner}
        onValueChange={setOwner}
      />
      <p aria-live="polite" className="text-label text-ink-muted">
        Showing <span className="font-medium tabular-nums text-ink">{shown}</span> {shown === 1 ? "deal" : "deals"}
      </p>
    </div>
  );
}

/* Quantity stepper: cart lines whose minus turns into remove at a quantity of one. */

const CART = [
  { id: "throw", name: "Linen throw", detail: "Oat, 130 × 170 cm", price: 68 },
  { id: "mugs", name: "Stoneware mugs, set of 2", detail: "Speckled sand", price: 34 },
  { id: "candle", name: "Beeswax candle", detail: "Unscented, 40 hour burn", price: 18 },
];

function QuantityStepperDemo() {
  const [qty, setQty] = useState<Record<string, number>>({ throw: 1, mugs: 2, candle: 3 });
  const lines = CART.filter((item) => qty[item.id] > 0);
  const removed = CART.length - lines.length;
  const subtotal = lines.reduce((sum, item) => sum + item.price * qty[item.id], 0);
  return (
    <div className="flex w-full max-w-sm flex-col">
      {lines.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line">
          {lines.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-medium text-ink">{item.name}</p>
                <p className="truncate text-label text-ink-muted">{item.detail}</p>
              </div>
              <QuantityStepper
                size="sm"
                min={1}
                max={10}
                value={qty[item.id]}
                onValueChange={(n) => setQty((q) => ({ ...q, [item.id]: n }))}
                onRemove={() => setQty((q) => ({ ...q, [item.id]: 0 }))}
                aria-label={`Quantity, ${item.name}`}
              />
              <p className="w-16 shrink-0 text-right text-body tabular-nums text-ink">{usd.format(item.price * qty[item.id])}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-body text-ink-muted">Your cart is empty.</p>
      )}
      <div className="flex min-h-11 items-center justify-between gap-3 border-t border-line pt-3">
        {removed > 0 ? (
          <Button
            size="xs"
            variant="ghost"
            leadingIcon={<Undo2 />}
            onClick={() => setQty((q) => Object.fromEntries(CART.map((item) => [item.id, q[item.id] || 1])))}
          >
            Put back {removed} {removed === 1 ? "item" : "items"}
          </Button>
        ) : (
          <span className="text-label text-ink-muted">Ships in 2 to 3 days</span>
        )}
        <p className="text-body text-ink-muted">
          Subtotal <span className="font-medium tabular-nums text-ink">{usd.format(subtotal)}</span>
        </p>
      </div>
    </div>
  );
}

/* Radio group: packaging tiles with an icon each (the ring glides between them) and shipping cards with a price
   each; the order total follows both picks. */

const ITEMS_TOTAL = 186;
const PACKAGING: (RadioOption & { cost: number })[] = [
  { value: "box", label: "Recycled box", description: "Paper filler, no plastic", icon: <Package />, cost: 0 },
  { value: "gift", label: "Gift wrap", description: "With a handwritten card", icon: <Gift />, cost: 6 },
  { value: "mailer", label: "Eco mailer", description: "Compostable pouch", disabledReason: "Too small for this order", icon: <Leaf />, cost: 2, disabled: true },
].map((o) => ({ ...o, meta: o.cost === 0 ? "Free" : usd.format(o.cost) }));

const SHIPPING: (RadioOption & { cost: number })[] = [
  { value: "standard", label: "Standard", description: "4 to 6 business days", cost: 0 },
  { value: "express", label: "Express", description: "2 business days", cost: 12 },
  { value: "overnight", label: "Overnight", description: "Next business day if you order by 2 PM", cost: 28 },
  { value: "courier", label: "Same day courier", description: "Not available for this address", cost: 45, disabled: true },
].map((o) => ({ ...o, meta: o.cost === 0 ? "Free" : usd.format(o.cost) }));

function RadioGroupDemo() {
  const [method, setMethod] = useState("express");
  const [wrap, setWrap] = useState("box");
  const shipping = SHIPPING.find((o) => o.value === method)?.cost ?? 0;
  const packaging = PACKAGING.find((o) => o.value === wrap)?.cost ?? 0;
  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <RadioGroup label="Packaging" layout="tiles" options={PACKAGING} value={wrap} onValueChange={setWrap} />
      <RadioGroup
        label="Shipping method"
        description="Every option comes with tracking."
        layout="cards"
        options={SHIPPING}
        value={method}
        onValueChange={setMethod}
      />
      <p className="flex items-center justify-between border-t border-line pt-3 text-body">
        <span className="text-ink-muted">Order total</span>
        <span className="font-medium tabular-nums text-ink">{usd.format(ITEMS_TOTAL + packaging + shipping)}</span>
      </p>
    </div>
  );
}

/* Rating: a read-only average, a compact chip, and a guest leaving their own score. */

const STAY_WORDS = ["Poor", "Fair", "Good", "Great", "Excellent"];

function RatingDemo() {
  const questionId = useId();
  const [stars, setStars] = useState(0);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate text-body font-medium text-ink">Harbor Loft, Lisbon</p>
          <Rating readOnly value={4.6} count={2184} size="sm" aria-label="Guest rating" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-label text-ink-muted">Host</span>
          <Rating variant="compact" value={4.9} count={318} aria-label="Host rating" />
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <p id={questionId} className="text-body font-medium text-ink">
          How was your stay?
        </p>
        <Rating aria-labelledby={questionId} size="lg" step={1} labels={STAY_WORDS} value={stars} onValueChange={setStars} />
        <p aria-live="polite" className="text-label text-ink-muted">
          {stars > 0 ? `Thanks! You gave Harbor Loft ${stars} out of 5.` : "Pick a star. Pick it again to clear it."}
        </p>
      </div>
    </div>
  );
}

/* Step slider: how long AI meeting summaries run, with a preview of the chosen level. */

const SUMMARY_LEVELS: StepSliderLevel[] = [
  { value: "headlines", label: "Headlines" },
  { value: "brief", label: "Brief" },
  { value: "standard", label: "Standard" },
  { value: "detailed", label: "Detailed" },
  { value: "full", label: "Full notes" },
];

const SUMMARY_PREVIEW: Record<string, string> = {
  headlines: "Three bullet points: the decisions and who owns them.",
  brief: "About 80 words: decisions, owners and due dates.",
  standard: "About 200 words: decisions, open questions and next steps.",
  detailed: "About 400 words, with the reasoning behind each decision.",
  full: "Notes on every agenda item, with quotes and timestamps.",
};

function StepSliderDemo() {
  const [length, setLength] = useState("standard");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <StepSlider
        label="Summary length"
        help="Applies to meetings recorded from now on. Earlier summaries keep their length."
        levels={SUMMARY_LEVELS}
        value={length}
        onValueChange={setLength}
        recommended="standard"
        startLabel="Shorter"
        endLabel="Longer"
      />
      <p className="rounded-control bg-inset px-3 py-2.5 text-label text-ink-muted">{SUMMARY_PREVIEW[length]}</p>
    </div>
  );
}

/* Switch: notification settings rows, one locked on by an admin. */

function SwitchDemo() {
  const [prefs, setPrefs] = useState({ email: true, push: false, digest: true });
  const set = (key: keyof typeof prefs) => (on: boolean) => setPrefs((p) => ({ ...p, [key]: on }));
  const channels = [prefs.email && "email", prefs.push && "push"].filter(Boolean).join(" and ");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Switch side="left" label="Email notifications" description="Mentions, assignments and replies." checked={prefs.email} onCheckedChange={set("email")} />
      <Switch side="left" label="Push notifications" description="On this device, outside quiet hours." checked={prefs.push} onCheckedChange={set("push")} />
      <Switch side="left" label="Weekly digest" description="A Monday recap of what moved." checked={prefs.digest} onCheckedChange={set("digest")} />
      <Switch side="left" label="Sign-in alerts" description="Required by your workspace admin." checked disabled />
      <p aria-live="polite" className="border-t border-line pt-3 text-label text-ink-muted">
        {channels ? `New activity reaches you by ${channels}.` : "You won't hear about new activity until you check in."}
      </p>
    </div>
  );
}

/* Theme toggle: the icon version in a header, the labelled version in a settings row, and the one-button version in
   a toolbar, sharing one value. Each repaints with the picked effect where the browser has view transitions. The
   value stays in this demo; the playground's own theme is left alone. */

const THEME_HINT: Record<ThemeMode, string> = {
  light: "Bright surfaces with dark text, best in daylight.",
  dark: "Dim surfaces that are easier on the eyes at night.",
};

const THEME_EFFECTS: SegmentedControlOption[] = [
  { value: "reveal", label: "Reveal" },
  { value: "eclipse", label: "Eclipse" },
  { value: "split", label: "Split" },
  { value: "rise", label: "Rise" },
];

function ThemeToggleDemo() {
  const labelId = useId();
  const hintId = useId();
  const [mode, setMode] = useState<ThemeMode>("light");
  const [effect, setEffect] = useState<ThemeToggleTransition>("reveal");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-1.5 pl-3 pr-1.5">
        <span className="truncate text-body font-medium text-ink">Workspace settings</span>
        <ThemeToggle value={mode} onValueChange={setMode} transition={effect} aria-label="Theme" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p id={labelId} className="text-body font-medium text-ink">
            Appearance
          </p>
          <p id={hintId} className="text-label text-ink-muted">
            {THEME_HINT[mode]}
          </p>
        </div>
        <ThemeToggle
          content="labels"
          value={mode}
          onValueChange={setMode}
          transition={effect}
          aria-labelledby={labelId}
          aria-describedby={hintId}
        />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <SegmentedControl
          aria-label="Repaint effect"
          size="sm"
          options={THEME_EFFECTS}
          value={effect}
          onValueChange={(next) => setEffect(next as ThemeToggleTransition)}
        />
        <ThemeToggle variant="button" value={mode} onValueChange={setMode} transition={effect} />
      </div>
    </div>
  );
}

/* Segmented control: a calendar header's view switch (Year is on a higher plan) and a layout switch, plus a
   full-width billing period with a saving tag. */

const CALENDAR_VIEWS: SegmentedControlOption[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year", disabled: true },
];

const CALENDAR_LAYOUTS: SegmentedControlOption[] = [
  { value: "list", label: "List", icon: <LayoutList />, hideLabel: true },
  { value: "board", label: "Board", icon: <Columns3 />, hideLabel: true },
];

const EVENTS_IN_VIEW: Record<string, string> = { day: "3 events today", week: "14 events this week", month: "52 events in December" };

function SegmentedControlDemo() {
  const [view, setView] = useState("week");
  const [layout, setLayout] = useState("list");
  const [billing, setBilling] = useState("yearly");
  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl aria-label="Calendar view" options={CALENDAR_VIEWS} value={view} onValueChange={setView} />
          <SegmentedControl aria-label="Layout" size="sm" shape="pill" options={CALENDAR_LAYOUTS} value={layout} onValueChange={setLayout} />
        </div>
        <p className="text-label text-ink-muted">
          {EVENTS_IN_VIEW[view]}, as a {layout}. Year view comes with the Team plan.
        </p>
      </div>
      <SegmentedControl
        aria-label="Billing period"
        fullWidth
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "yearly", label: "Yearly", accessory: <span className="rounded-full bg-positive-wash px-1.5 text-caption leading-4 text-positive-ink">−20%</span> },
        ]}
        value={billing}
        onValueChange={setBilling}
      />
    </div>
  );
}

/* Toggle group: a comment editor's toolbar, with styles that combine, one alignment at a time, and a view filter
   whose items carry icons and labels. */

type TextStyle = "bold" | "italic" | "underline" | "strike";

function ToggleGroupDemo() {
  const [styles, setStyles] = useState<string[]>(["bold"]);
  const [align, setAlign] = useState("left");
  const [show, setShow] = useState<string[]>(["comments"]);
  const on = (s: TextStyle) => styles.includes(s);
  const decoration = [on("underline") && "underline", on("strike") && "line-through"].filter(Boolean).join(" ") || "none";
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup type="multiple" aria-label="Text style" size="sm" value={styles} onValueChange={setStyles}>
          <ToggleGroupItem value="bold" label="Bold">
            <Bold />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" label="Italic">
            <Italic />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" label="Underline">
            <Underline />
          </ToggleGroupItem>
          <ToggleGroupItem value="strike" label="Strikethrough">
            <Strikethrough />
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="single" aria-label="Alignment" size="sm" deselectable={false} value={align} onValueChange={setAlign}>
          <ToggleGroupItem value="left" label="Align left">
            <AlignLeft />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" label="Align center">
            <AlignCenter />
          </ToggleGroupItem>
          <ToggleGroupItem value="right" label="Align right">
            <AlignRight />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <p
        className="rounded-control bg-inset px-3 py-2.5 text-body text-ink"
        style={{ fontWeight: on("bold") ? 600 : 400, fontStyle: on("italic") ? "italic" : "normal", textDecorationLine: decoration, textAlign: align as "left" | "center" | "right" }}
      >
        Ship the onboarding checklist on Thursday.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-label text-ink-muted">Show in margin</span>
        <ToggleGroup type="multiple" aria-label="Show in margin" value={show} onValueChange={setShow}>
          <ToggleGroupItem value="comments">
            <MessageSquare /> Comments
          </ToggleGroupItem>
          <ToggleGroupItem value="suggestions">
            <PenLine /> Suggestions
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}

/* Slider: a stay search's filters, a price range over a histogram of the listings and an elastic distance limit whose
   labelled marks are detents, beside a player's sound settings in the other looks: a fluid pill, an inset well and a
   wave. */

// 360 made-up nightly prices in euros, skewed toward the cheaper end like real listings.
const NIGHTLY_PRICES = Array.from({ length: 360 }, (_, i) => {
  const a = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
  const b = Math.abs(Math.sin(i * 12.9898) * 24634.6345) % 1;
  return Math.round(40 + 440 * Math.pow((a + b) / 2, 1.6));
});

const euro = (n: number) => `€${n}`;
const DISTANCE_MARKS = [0, 5, 10, 15, 20].map((km) => ({ value: km, label: `${km} km` }));
const SPEED_MARKS = [0.5, 1, 1.5, 2];
const decibels = (db: number) => `${db > 0 ? "+" : ""}${db} dB`;

function SliderDemo() {
  const [price, setPrice] = useState<[number, number]>([80, 260]);
  const [distance, setDistance] = useState(10);
  const [volume, setVolume] = useState(64);
  const matches = NIGHTLY_PRICES.filter((p, i) => p >= price[0] && p <= price[1] && i % 21 <= distance).length;
  return (
    <div className="grid w-full max-w-4xl gap-x-12 gap-y-10 @2xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-6">
        <Slider
          label="Price per night"
          min={40}
          max={480}
          step={5}
          minStepsBetweenThumbs={4}
          value={price}
          onValueChange={setPrice}
          format={euro}
          histogram={NIGHTLY_PRICES}
          histogramBins={36}
          thumbLabels={["Minimum price", "Maximum price"]}
        />
        <Slider elastic label="Distance from the centre" min={0} max={20} step={1} marks={DISTANCE_MARKS} value={distance} onValueChange={setDistance} format={(km) => `${km} km`} />
        <p aria-live="polite" className="border-t border-line pt-3 text-label text-ink-muted">
          <span className="font-medium tabular-nums text-ink">{matches}</span> stays match
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <Slider variant="fluid" label="Volume" value={volume} onValueChange={setVolume} format={(v) => `${v}%`} />
        <Slider variant="inset" label="Playback speed" min={0.5} max={2} step={0.05} defaultValue={1.25} marks={SPEED_MARKS} format={(v) => `${v.toFixed(2)}×`} />
        <Slider variant="wave" label="Bass" min={-12} max={12} defaultValue={4} format={decibels} />
      </div>
    </div>
  );
}

/* Select: where a new project deploys, and how long its logs are kept. */

const DEPLOY_REGIONS: (SelectOption | SelectGroup)[] = [
  { value: "auto", label: "Nearest to visitors", description: "Serves from the closest of all regions", icon: <Zap /> },
  {
    label: "Americas",
    options: [
      { value: "us-east", label: "US East", description: "Virginia", icon: <Server /> },
      { value: "us-west", label: "US West", description: "Oregon", icon: <Server /> },
      { value: "sa-east", label: "South America", description: "São Paulo · waitlist only", icon: <Server />, disabled: true },
    ],
  },
  {
    label: "Europe",
    options: [
      { value: "eu-west", label: "Europe West", description: "Ireland", icon: <Cloud /> },
      { value: "eu-central", label: "Europe Central", description: "Frankfurt", icon: <Cloud /> },
    ],
  },
];

const LOG_RETENTION: SelectOption[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
];

function SelectDemo() {
  const [region, setRegion] = useState("eu-west");
  const [retention, setRetention] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <Select label="Region" name="region" options={DEPLOY_REGIONS} value={region} onValueChange={setRegion} hint="You can move the project later." />
      <Select
        label="Keep logs for"
        name="retention"
        size="sm"
        options={LOG_RETENTION}
        value={retention}
        onValueChange={setRetention}
        placeholder="Choose a period"
        required
        error={tried && !retention ? "Choose how long to keep logs." : undefined}
      />
      <Button type="submit" size="sm" className="self-start">
        Create project
      </Button>
    </form>
  );
}

/* Multi-select: which teams can comment on a document, capped at four. */

const SHARE_TEAMS: MultiSelectGroup[] = [
  {
    label: "Product",
    options: [
      { value: "design", label: "Design", description: "12 people" },
      { value: "research", label: "Research", description: "5 people", keywords: ["ux"] },
      { value: "pm", label: "Product management", description: "8 people", keywords: ["pm"] },
    ],
  },
  {
    label: "Engineering",
    options: [
      { value: "platform", label: "Platform", description: "21 people", keywords: ["infra"] },
      { value: "mobile", label: "Mobile", description: "9 people", keywords: ["ios", "android"] },
      { value: "security", label: "Security", description: "Ask an admin to add them", disabled: true },
    ],
  },
  {
    label: "Business",
    options: [
      { value: "sales", label: "Sales", description: "14 people" },
      { value: "support", label: "Support", description: "17 people" },
    ],
  },
];

function MultiSelectDemo() {
  const [teams, setTeams] = useState(["design", "research", "platform"]);
  return (
    <div className="w-full max-w-sm">
      <MultiSelect label="Share with" name="teams" options={SHARE_TEAMS} value={teams} onValueChange={setTeams} max={4} placeholder="Choose teams" hint="Everyone on these teams can comment." />
    </div>
  );
}

// ---- Color picker ----

const LABEL_COLORS: ColorPickerSwatch[] = [
  { value: "#2F6BFF", label: "Blue" },
  { value: "#7C3AED", label: "Violet" },
  { value: "#E5484D", label: "Red" },
  { value: "#F59E0B", label: "Amber" },
  { value: "#12A594", label: "Teal" },
  { value: "#64748B", label: "Slate" },
];

function ColorPickerDemo() {
  const [label, setLabel] = useState("#12A594");
  const [accent, setAccent] = useState("#2F6BFF");
  return (
    <div className="flex w-full flex-wrap items-start gap-6">
      <div className="flex flex-col gap-2">
        <ColorPicker label="Label color" value={label} onValueChange={setLabel} swatches={LABEL_COLORS} alpha={false} />
        <p className="text-label text-ink-muted">Opens a panel; Escape closes it.</p>
      </div>
      <ColorPicker inline label="Accent" value={accent} onValueChange={setAccent} swatches={LABEL_COLORS} />
    </div>
  );
}

export const choiceDemos: Demo[] = [
  {
    slug: "checkbox",
    name: "Checkbox",
    category: "choice",
    origin: "ported",
    summary: "On or off choices, with a dash on a parent box when only some of its items are on.",
    keywords: ["checkbox", "tick box", "indeterminate", "select all", "multi-select", "options list"],
    render: () => <CheckboxDemo />,
  },
  {
    slug: "combobox",
    name: "Combobox",
    category: "choice",
    origin: "ported",
    summary: "A searchable select that filters grouped options as you type, matching details and keywords too.",
    keywords: ["select", "dropdown", "autocomplete", "typeahead", "searchable select", "picker", "listbox"],
    render: () => <ComboboxDemo />,
  },
  {
    slug: "filter-chips",
    name: "Filter chips",
    category: "choice",
    origin: "ported",
    summary: "Pill toggles with counts that narrow a list, several at a time or just one, with extras folded behind “+N more”.",
    keywords: ["filters", "chips", "tags", "toggle group", "facets", "pill filters", "chip group", "show more chips"],
    render: () => <FilterChipsDemo />,
  },
  {
    slug: "quantity-stepper",
    name: "Quantity stepper",
    category: "choice",
    origin: "ported",
    summary: "Plus and minus buttons for a count, where minus becomes remove at the lowest value.",
    keywords: ["quantity", "stepper", "cart", "plus minus", "counter", "remove item"],
    render: () => <QuantityStepperDemo />,
  },
  {
    slug: "radio-group",
    name: "Radio group",
    category: "choice",
    origin: "ported",
    summary: "Exactly one pick from a short list, as plain radios, as cards with a price, or as icon tiles with a gliding ring.",
    keywords: ["radio buttons", "single choice", "option cards", "plan picker", "shipping options", "radio cards", "radio grid", "theme picker", "radio tiles", "selectable cards"],
    render: () => <RadioGroupDemo />,
  },
  {
    slug: "rating",
    name: "Rating",
    category: "choice",
    origin: "ported",
    summary: "Stars that show an average score or let someone leave their own, with a word for each level.",
    keywords: ["star rating", "review", "stars", "feedback score", "average rating"],
    render: () => <RatingDemo />,
  },
  {
    slug: "step-slider",
    name: "Step slider",
    category: "choice",
    origin: "ported",
    summary: "A slider that snaps to a few named levels, with a recommended stop and labelled ends.",
    keywords: ["slider", "range", "discrete slider", "levels", "snap points", "setting strength"],
    render: () => <StepSliderDemo />,
  },
  {
    slug: "switch",
    name: "Switch",
    category: "choice",
    origin: "ported",
    summary: "A setting that turns on or off the moment it is flipped, with a label and a hint.",
    keywords: ["toggle", "switch", "on off", "settings toggle", "preference"],
    render: () => <SwitchDemo />,
  },
  {
    slug: "theme-toggle",
    name: "Theme toggle",
    category: "choice",
    origin: "ported",
    summary: "A Light and Dark picker with a sliding thumb or a single icon button, that can repaint the page with a reveal, eclipse, split or rise.",
    keywords: ["dark mode", "light mode", "theme switcher", "appearance", "color scheme", "segmented control", "view transition", "theme reveal", "dark mode button"],
    render: () => <ThemeToggleDemo />,
  },
  {
    slug: "segmented-control",
    name: "Segmented control",
    category: "choice",
    origin: "ported",
    summary: "One choice from a few options side by side, with a thumb that slides under the chosen one, for views, periods and modes.",
    keywords: ["segmented control", "segmented button", "button group", "view switcher", "tabs toggle", "radio buttons", "pill switch"],
    span: "wide",
    render: () => <SegmentedControlDemo />,
  },
  {
    slug: "toggle-group",
    name: "Toggle group",
    category: "choice",
    origin: "ported",
    summary: "A toolbar of toggle buttons, either several on at once (bold, italic) or one at a time (alignment), with arrow-key navigation.",
    keywords: ["toggle group", "toolbar", "toggle buttons", "formatting toolbar", "button group", "text alignment", "pressed buttons"],
    span: "wide",
    render: () => <ToggleGroupDemo />,
  },
  {
    slug: "slider",
    name: "Slider",
    category: "choice",
    origin: "ported",
    summary: "Picks a number or a range by dragging along a track, with marks, a value bubble, a histogram for range filters, an elastic feel, and inset, fluid and wave looks.",
    keywords: ["slider", "range slider", "range input", "price filter", "histogram slider", "volume", "dual thumb", "elastic slider", "rubber band", "detents", "inline slider", "fluid slider", "wave slider", "equalizer", "brightness"],
    span: "wide",
    render: () => <SliderDemo />,
  },
  {
    slug: "select",
    name: "Select",
    category: "choice",
    origin: "ported",
    summary: "A button that opens a list of options and shows the one picked, with groups, descriptions, a placeholder and form support.",
    keywords: ["select", "dropdown select", "picker", "native select", "listbox", "single select", "option list", "radix select"],
    render: () => <SelectDemo />,
  },
  {
    slug: "multi-select",
    name: "Multi-select",
    category: "choice",
    origin: "ported",
    summary: "A field for picking several options, shown as removable chips, with search, select all, clear and a maximum.",
    keywords: ["multi select", "multiselect", "tags select", "chips select", "checkbox list", "multiple choice dropdown", "token picker", "assignee picker", "people picker", "user picker", "pick multiple people"],
    render: () => <MultiSelectDemo />,
  },
  {
    slug: "color-picker",
    name: "Color picker",
    category: "choice",
    origin: "ported",
    summary: "Picks a colour on a saturation area with hue and opacity sliders, hex, RGB or HSL fields, swatches and an eyedropper.",
    keywords: ["colour picker", "color input", "hex picker", "swatches", "eyedropper", "HSL", "RGB"],
    span: "wide",
    render: () => <ColorPickerDemo />,
  },
];
