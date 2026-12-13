/*
 * Arc previews: actions and form inputs. Each one renders Arc's own vendored component (../vendor), used the way its
 * props are meant to be used, with Kiln's own sample data. Keys are Kiln slugs; a few Kiln slugs show more than one
 * Arc component when Arc splits that job in two (password input, slider, radio group, file dropzone).
 */
import { useState } from "react";
import { Bell, Bold, Check, Copy, Download, Italic, Pencil, Share2, Star, Trash2, Underline, Upload } from "lucide-react";
import { ActionButton } from "../vendor/registry/components/action-button/action-button";
import { ActionSwap } from "../vendor/registry/components/action-swap/action-swap";
import { Button } from "../vendor/registry/components/button/button";
import { ButtonGroup } from "../vendor/registry/components/button-group/button-group";
import { ConfirmMorph } from "../vendor/registry/components/confirm-morph/confirm-morph";
import { CopyButton } from "../vendor/registry/components/copy-button/copy-button";
import { ExpandingButtonGroup } from "../vendor/registry/components/expanding-button-group/expanding-button-group";
import { FloatingButtonGroup } from "../vendor/registry/components/floating-button-group/floating-button-group";
import { HoldToConfirm } from "../vendor/registry/components/hold-to-confirm/hold-to-confirm";
import { SplitButton } from "../vendor/registry/components/split-button/split-button";
import { ThemeSwitch, type Theme } from "../vendor/registry/components/theme-switch/theme-switch";
import { Checkbox } from "../vendor/registry/components/checkbox/checkbox";
import { ChipGroup } from "../vendor/registry/components/chip-group/chip-group";
import { ColorPicker } from "../vendor/registry/components/color-picker/color-picker";
import { Combobox } from "../vendor/registry/components/combobox/combobox";
import { ElasticSlider } from "../vendor/registry/components/elastic-slider/elastic-slider";
import { FileDropzone } from "../vendor/registry/components/file-dropzone/file-dropzone";
import { FileUpload } from "../vendor/registry/components/file-upload/file-upload";
import { Input } from "../vendor/registry/components/input/input";
import { InlineEdit } from "../vendor/registry/components/inline-edit/inline-edit";
import { MentionInput } from "../vendor/registry/components/mention-input/mention-input";
import { MoneyInput } from "../vendor/registry/components/money-input/money-input";
import { MorphSelect } from "../vendor/registry/components/morph-select/morph-select";
import { MultiSelect } from "../vendor/registry/components/multi-select/multi-select";
import { NumberField } from "../vendor/registry/components/number-field/number-field";
import { OtpInput } from "../vendor/registry/components/otp-input/otp-input";
import { PasswordField } from "../vendor/registry/components/password-field/password-field";
import { PasswordStrength } from "../vendor/registry/components/password-strength/password-strength";
import { PhoneInput } from "../vendor/registry/components/phone-input/phone-input";
import { RadioCards } from "../vendor/registry/components/radio-cards/radio-cards";
import { RadioGroup } from "../vendor/registry/components/radio-group/radio-group";
import { RangeHistogramSlider } from "../vendor/registry/components/range-histogram-slider/range-histogram-slider";
import { Rating } from "../vendor/registry/components/rating/rating";
import { RichTextEditor } from "../vendor/registry/components/rich-text-editor/rich-text-editor";
import { RulerSlider } from "../vendor/registry/components/ruler-slider/ruler-slider";
import { ScrubInput } from "../vendor/registry/components/scrub-input/scrub-input";
import { SearchField } from "../vendor/registry/components/search-field/search-field";
import SegmentedControl from "../vendor/registry/components/segmented-control/segmented-control";
import { Select } from "../vendor/registry/components/select/select";
import { ShortcutKbd, ShortcutKeys, ShortcutRecorder } from "../vendor/registry/components/shortcut-recorder/shortcut-recorder";
import { SignaturePad } from "../vendor/registry/components/signature-pad/signature-pad";
import { Slider } from "../vendor/registry/components/slider/slider";
import { Switch } from "../vendor/registry/components/switch/switch";
import { TagInput } from "../vendor/registry/components/tag-input/tag-input";
import { Textarea } from "../vendor/registry/components/textarea/textarea";
import { TimePicker } from "../vendor/registry/components/time-picker/time-picker";
import { ToggleGroup, ToggleGroupItem } from "../vendor/registry/components/toggle-group/toggle-group";
import { BillingPrice, BillingToggle } from "../vendor/registry/components/billing-toggle/billing-toggle";
import { DatePicker } from "../vendor/registry/components/date-picker/date-picker";
import { DateRangePicker } from "../vendor/registry/components/date-range-picker/date-range-picker";
import { Calendar } from "../vendor/registry/components/calendar/calendar";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const TEAM = [
  { id: "ines", name: "Ines Marlow", role: "Product designer" },
  { id: "tobias", name: "Tobias Renn", role: "Frontend engineer" },
  { id: "priya", name: "Priya Okafor", role: "Design lead" },
  { id: "theo", name: "Theo Banks", role: "Backend engineer" },
];

const REGIONS = [
  { value: "eu-west", label: "Europe (Dublin)" },
  { value: "us-east", label: "US East (Virginia)" },
  { value: "us-west", label: "US West (Oregon)" },
  { value: "ap-south", label: "Asia Pacific (Mumbai)" },
  { value: "ap-east", label: "Asia Pacific (Tokyo)", disabled: true },
];

/* ---------- actions ---------- */

function ButtonPreview() {
  return (
    <div className="arc-row">
      <Button>Publish</Button>
      <Button variant="secondary">Preview</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete</Button>
      <Button loading>Saving</Button>
    </div>
  );
}

function ActionButtonPreview() {
  return <ActionButton label="Save changes" successLabel="Saved" pendingLabel="Saving" onAction={() => wait(900)} />;
}

function ActionSwapPreview() {
  return (
    <ActionSwap
      defaultValue="follow"
      states={[
        { id: "follow", label: "Follow", icon: <Bell size={16} />, tone: "accent", pendingLabel: "Following" },
        { id: "following", label: "Following", icon: <Check size={16} />, tone: "neutral", pendingLabel: "Unfollowing" },
      ]}
      onAction={() => wait(600)}
    />
  );
}

function ButtonGroupPreview() {
  return (
    <ButtonGroup
      label="Document actions"
      items={[
        { id: "edit", label: "Edit", icon: <Pencil size={16} /> },
        { id: "share", label: "Share", icon: <Share2 size={16} /> },
        { id: "download", label: "Download", icon: <Download size={16} /> },
      ]}
      menu={{ label: "More actions", items: [{ id: "duplicate", label: "Duplicate" }, { id: "archive", label: "Archive" }, { id: "delete", label: "Delete", destructive: true }] }}
    />
  );
}

function SplitButtonPreview() {
  return (
    <SplitButton
      label="Deploy"
      icon={<Upload size={16} />}
      actions={[{ label: "Deploy to staging" }, { label: "Deploy with cache cleared" }, { label: "Roll back", destructive: true }]}
    />
  );
}

function CopyButtonPreview() {
  return (
    <div className="arc-row">
      <CopyButton value="pnpm add @kiln/ui" label="Copy command" />
      <CopyButton value="sk_live_4fT9xQ2mB7rW1nZ8a9Xq" label="Copy key" iconOnly />
    </div>
  );
}

function HoldToConfirmPreview() {
  return <HoldToConfirm label="Hold to delete" confirmedLabel="Deleted" tone="danger" onConfirm={() => undefined} />;
}

function ConfirmMorphPreview() {
  return <ConfirmMorph label="Delete project" icon={<Trash2 size={16} />} prompt="Delete for everyone?" confirmLabel="Delete" doneLabel="Deleted" onConfirm={() => wait(800)} />;
}

function ExpandingButtonGroupPreview() {
  return (
    <ExpandingButtonGroup
      label="Message actions"
      items={[
        { id: "copy", label: "Copy", icon: <Copy size={16} />, doneLabel: "Copied" },
        { id: "star", label: "Star", icon: <Star size={16} />, doneLabel: "Starred" },
        { id: "delete", label: "Delete", icon: <Trash2 size={16} />, tone: "danger", doneLabel: "Deleted" },
      ]}
    />
  );
}

function FloatingButtonGroupPreview() {
  return (
    <FloatingButtonGroup
      label="Text formatting"
      variant="floating"
      iconOnly
      items={[
        { id: "bold", label: "Bold", icon: <Bold size={16} />, shortcut: "⌘B" },
        { id: "italic", label: "Italic", icon: <Italic size={16} />, shortcut: "⌘I" },
        { id: "underline", label: "Underline", icon: <Underline size={16} />, shortcut: "⌘U" },
        { type: "separator" },
        { id: "copy", label: "Copy", icon: <Copy size={16} /> },
      ]}
    />
  );
}

function ThemeTogglePreview() {
  const [theme, setTheme] = useState<Theme>("light");
  return (
    <div className="arc-row">
      <ThemeSwitch theme={theme} onThemeChange={(next) => setTheme(next)} />
      <ThemeSwitch theme={theme} variant="eclipse" iconOnly onThemeChange={(next) => setTheme(next)} />
    </div>
  );
}

function BillingTogglePreview() {
  const [period, setPeriod] = useState("yearly");
  return (
    <div className="arc-stack" style={{ alignItems: "center" }}>
      <BillingToggle value={period} onValueChange={setPeriod} />
      <BillingPrice amount={period === "yearly" ? 16 : 20} was={period === "yearly" ? 20 : undefined} period="per seat / month" />
    </div>
  );
}

/* ---------- text entry ---------- */

function InputPreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 360 }}>
      <Input label="Workspace name" placeholder="Acme studio" defaultValue="Tidewell" description="Shown on invoices and invites." />
      <Input label="Email" type="email" defaultValue="ines@tidewell" error="Enter a full email address." />
    </div>
  );
}

function TextareaPreview() {
  return <div style={{ maxWidth: 420, width: "100%" }}><Textarea label="Release notes" placeholder="What changed in this version?" description="Markdown is supported." rows={4} /></div>;
}

function PasswordInputPreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 380 }}>
      <PasswordField label="Current password" defaultValue="correct horse" />
      <PasswordStrength label="New password" defaultValue="Kiln-2026" />
    </div>
  );
}

function SearchInputPreview() {
  const [query, setQuery] = useState("");
  return <div style={{ maxWidth: 360, width: "100%" }}><SearchField label="Search projects" placeholder="Search projects" value={query} onValueChange={setQuery} /></div>;
}

function OtpInputPreview() {
  const [code, setCode] = useState("");
  return <OtpInput label="Verification code" description="We sent a 6 digit code to ines@tidewell.studio." value={code} onChange={setCode} />;
}

function PhoneInputPreview() {
  return <div style={{ maxWidth: 380, width: "100%" }}><PhoneInput label="Phone number" defaultCountry="GB" description="For sign-in codes only." /></div>;
}

function CurrencyInputPreview() {
  return <div style={{ maxWidth: 380, width: "100%" }}><MoneyInput label="Amount" defaultValue={1250} defaultCurrency="USD" currencies={["USD", "EUR", "GBP", "JPY"]} quickAdd={[10, 50, 100]} /></div>;
}

function NumberInputPreview() {
  return <NumberField label="Seats" defaultValue={12} min={1} max={250} description="Billed per active seat." />;
}

function ChipInputPreview() {
  return <div style={{ maxWidth: 420, width: "100%" }}><TagInput label="Labels" defaultValue={["design", "q3-launch"]} description="Press Enter to add a label." /></div>;
}

function MentionInputPreview() {
  return (
    <div style={{ maxWidth: 440, width: "100%" }}>
      <MentionInput
        aria-label="Comment"
        placeholder="Write a comment, type @ to mention someone"
        people={TEAM.map((p) => ({ id: p.id, name: p.name, role: p.role }))}
        channels={[{ id: "design", name: "design", description: "Design reviews", members: 12 }, { id: "launch", name: "launch", description: "Launch plan", members: 28 }]}
      />
    </div>
  );
}

function RichTextEditorPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <RichTextEditor aria-label="Post body" defaultMarkdown={"## Launch notes\n\nShared views now sync **instantly** across devices.\n\n- Faster search\n- Offline drafts"} placeholder="Write something" />
    </div>
  );
}

function InlineEditPreview() {
  const [title, setTitle] = useState("Q3 planning board");
  return <InlineEdit label="Board name" value={title} onSave={(next) => setTitle(next)} as="h3" />;
}

function ScrubInputPreview() {
  return (
    <div className="arc-row">
      <ScrubInput label="W" defaultValue={320} unit="px" min={0} max={1200} />
      <ScrubInput label="Opacity" defaultValue={80} unit="%" min={0} max={100} />
    </div>
  );
}

function ShortcutRecorderPreview() {
  return <div style={{ maxWidth: 380, width: "100%" }}><ShortcutRecorder label="Open command palette" defaultValue="Mod+K" description="Click, then press the keys you want." /></div>;
}

function KbdPreview() {
  return (
    <div className="arc-row">
      <ShortcutKbd>⌘</ShortcutKbd>
      <ShortcutKbd>K</ShortcutKbd>
      <ShortcutKeys shortcut="Mod+Shift+P" />
    </div>
  );
}

function SignaturePadPreview() {
  return <div style={{ width: "100%", maxWidth: 560 }}><SignaturePad signer="Ines Marlow" /></div>;
}

function FileDropzonePreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 520 }}>
      <FileDropzone accept="image/*,.pdf" maxSize={10 * 1024 * 1024} defaultItems={[{ id: "brief", name: "brand-brief.pdf", size: 482_000, status: "uploaded" }, { id: "hero", name: "hero-shot.png", size: 2_140_000, status: "uploading", progress: 46 }]} onUpload={(_item, { onProgress }) => new Promise<void>((resolve) => { let p = 0; const t = setInterval(() => { p += 20; onProgress(Math.min(p, 100)); if (p >= 100) { clearInterval(t); resolve(); } }, 250); })} />
      <FileUpload label="Attach files" description="PDF or images, up to 10 MB" accept="image/*,.pdf" />
    </div>
  );
}

/* ---------- choice ---------- */

function CheckboxPreview() {
  const [checked, setChecked] = useState<boolean | "indeterminate">(true);
  return (
    <div className="arc-stack" style={{ maxWidth: 360 }}>
      <Checkbox label="Email me about replies" description="At most one email per hour." checked={checked} onCheckedChange={setChecked} />
      <Checkbox label="Weekly digest" defaultChecked={false} />
    </div>
  );
}

function SwitchPreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 320 }}>
      <Switch label="Auto-save drafts" defaultChecked />
      <Switch label="Show line numbers" />
    </div>
  );
}

function RadioGroupPreview() {
  const [plan, setPlan] = useState("team");
  const [speed, setSpeed] = useState<string | null>("standard");
  return (
    <div className="arc-stack" style={{ maxWidth: 520 }}>
      <RadioGroup label="Plan" value={plan} onValueChange={setPlan} options={[{ value: "solo", label: "Solo", description: "One editor" }, { value: "team", label: "Team", description: "Up to 20 editors" }, { value: "org", label: "Organization", description: "SSO and audit log" }]} />
      <RadioCards aria-label="Shipping speed" value={speed} onValueChange={setSpeed} options={[{ value: "standard", label: "Standard", description: "4 to 6 business days", meta: "Free" }, { value: "express", label: "Express", description: "1 to 2 business days", meta: "$12" }]} />
    </div>
  );
}

function SelectPreview() {
  return <div style={{ maxWidth: 320, width: "100%" }}><Select label="Region" options={REGIONS} defaultValue="eu-west" description="Where your data is stored." /></div>;
}

function ComboboxPreview() {
  return <div style={{ maxWidth: 320, width: "100%" }}><Combobox label="Assignee" placeholder="Search people" options={TEAM.map((p) => ({ value: p.id, label: p.name, keywords: [p.role] }))} /></div>;
}

function MultiSelectPreview() {
  return <div style={{ maxWidth: 360, width: "100%" }}><MultiSelect label="Notify" options={TEAM.map((p) => ({ value: p.id, label: p.name }))} defaultValue={["ines", "priya"]} /></div>;
}

function MorphSelectPreview() {
  return (
    <MorphSelect
      label="Status"
      defaultValue="progress"
      items={[
        { label: "Open", options: [{ value: "backlog", label: "Backlog" }, { value: "todo", label: "Todo" }, { value: "progress", label: "In progress" }] },
        { label: "Closed", options: [{ value: "done", label: "Done" }, { value: "cancelled", label: "Cancelled" }] },
      ]}
    />
  );
}

function SegmentedControlPreview() {
  const [view, setView] = useState("week");
  return <SegmentedControl label="Calendar view" value={view} onValueChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />;
}

function ToggleGroupPreview() {
  return (
    <ToggleGroup label="Text style" type="multiple" defaultValue={["bold"]}>
      <ToggleGroupItem value="bold" label="Bold"><Bold size={16} /></ToggleGroupItem>
      <ToggleGroupItem value="italic" label="Italic"><Italic size={16} /></ToggleGroupItem>
      <ToggleGroupItem value="underline" label="Underline"><Underline size={16} /></ToggleGroupItem>
    </ToggleGroup>
  );
}

function FilterChipsPreview() {
  const [value, setValue] = useState(["design", "remote"]);
  return <ChipGroup label="Filters" value={value} onValueChange={setValue} options={[{ value: "design", label: "Design" }, { value: "engineering", label: "Engineering" }, { value: "remote", label: "Remote" }, { value: "full-time", label: "Full time" }, { value: "contract", label: "Contract" }]} />;
}

const PRICES = Array.from({ length: 240 }, (_, i) => Math.round(40 + 260 * Math.pow(((i * 37) % 97) / 97, 1.6)));

function SliderPreview() {
  return (
    <div className="arc-stack" style={{ maxWidth: 420 }}>
      <Slider label="Volume" defaultValue={64} />
      <Slider<[number, number]> label="Budget" defaultValue={[20, 70]} format={(v) => `$${v}k`} thumbLabels={["Minimum", "Maximum"]} />
      <ElasticSlider label="Brightness" defaultValue={45} />
      <RangeHistogramSlider label="Price per night" data={PRICES} defaultValue={[80, 220]} format={(v) => `$${v}`} />
    </div>
  );
}

function StepSliderPreview() {
  return <div style={{ maxWidth: 420, width: "100%" }}><ElasticSlider label="Text size" defaultValue={2} min={0} max={4} step={1} marks={[{ value: 0, label: "XS" }, { value: 1, label: "S" }, { value: 2, label: "M" }, { value: 3, label: "L" }, { value: 4, label: "XL" }]} format={(v) => ["XS", "S", "M", "L", "XL"][v] ?? String(v)} /></div>;
}

function RulerSliderPreview() {
  return <div style={{ maxWidth: 440, width: "100%" }}><RulerSlider label="Tip" defaultValue={18} min={0} max={40} unit="%" /></div>;
}

function RatingPreview() {
  return <Rating label="Rate this template" defaultValue={4} allowHalf />;
}

function ColorPickerPreview() {
  return <ColorPicker label="Brand colour" defaultValue="#4f6bed" />;
}

/* ---------- date and time ---------- */

function CalendarPreview() {
  const [date, setDate] = useState(() => new Date());
  return <Calendar value={date} onChange={setDate} />;
}

function DatePickerPreview() {
  const [date, setDate] = useState<Date | undefined>(undefined);
  return <div style={{ maxWidth: 320, width: "100%" }}><DatePicker label="Due date" value={date} onChange={setDate} description="Tasks past due turn red." /></div>;
}

function DateRangePickerPreview() {
  return <DateRangePicker label="Report period" />;
}

function TimePickerPreview() {
  return <div style={{ maxWidth: 320, width: "100%" }}><TimePicker label="Reminder" defaultValue="09:30" /></div>;
}

export const inputPreviews = {
  button: ButtonPreview,
  "action-button": ActionButtonPreview,
  "action-swap": ActionSwapPreview,
  "button-group": ButtonGroupPreview,
  "split-button": SplitButtonPreview,
  "copy-button": CopyButtonPreview,
  "hold-to-confirm": HoldToConfirmPreview,
  "confirm-button": ConfirmMorphPreview,
  "expanding-button-group": ExpandingButtonGroupPreview,
  "floating-button-group": FloatingButtonGroupPreview,
  "theme-toggle": ThemeTogglePreview,
  "billing-toggle": BillingTogglePreview,
  input: InputPreview,
  textarea: TextareaPreview,
  "password-input": PasswordInputPreview,
  "search-input": SearchInputPreview,
  "otp-input": OtpInputPreview,
  "phone-input": PhoneInputPreview,
  "currency-input": CurrencyInputPreview,
  "number-input": NumberInputPreview,
  "chip-input": ChipInputPreview,
  "mention-input": MentionInputPreview,
  "rich-text-editor": RichTextEditorPreview,
  "inline-edit": InlineEditPreview,
  "scrub-input": ScrubInputPreview,
  "shortcut-recorder": ShortcutRecorderPreview,
  kbd: KbdPreview,
  "signature-pad": SignaturePadPreview,
  "file-dropzone": FileDropzonePreview,
  checkbox: CheckboxPreview,
  switch: SwitchPreview,
  "radio-group": RadioGroupPreview,
  select: SelectPreview,
  combobox: ComboboxPreview,
  "multi-select": MultiSelectPreview,
  "morph-select": MorphSelectPreview,
  "segmented-control": SegmentedControlPreview,
  "toggle-group": ToggleGroupPreview,
  "filter-chips": FilterChipsPreview,
  slider: SliderPreview,
  "step-slider": StepSliderPreview,
  "ruler-slider": RulerSliderPreview,
  rating: RatingPreview,
  "color-picker": ColorPickerPreview,
  calendar: CalendarPreview,
  "date-picker": DatePickerPreview,
  "date-range-picker": DateRangePickerPreview,
  "time-picker": TimePickerPreview,
};

import { scoped } from "../wrap";

/** The previews above, each in an ArcScope. arc.tsx loads this module the first time one of them is shown. */
export const previews = scoped(inputPreviews);
