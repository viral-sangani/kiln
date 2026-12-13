import {
  Button,
  ChipInput,
  CopyField,
  CurrencyInput,
  ExpandingSearch,
  IconButton,
  InlineEdit,
  Input,
  NumberInput,
  OtpInput,
  PasswordInput,
  PhoneInput,
  SearchInput,
  Textarea,
  TimeInput,
  formatTime,
  DEFAULT_PASSWORD_RULES,
  type ChipInputSuggestion,
  type PasswordRule,
  type PasswordStrength,
} from "@kiln/ui/porcelain";
import { Bold, Italic, List, Mail } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Demo } from "../types";
import { FileDropzone, type FileDropzoneFile } from "@kiln/ui/porcelain";
import { ScrubInput } from "@kiln/ui/porcelain";
import { MentionInput, mentionInputSerialize, type MentionInputActions, type MentionInputChannel, type MentionInputPerson, type MentionInputValue } from "@kiln/ui/porcelain";
import { ShortcutRecorder, type ShortcutRecorderBinding } from "@kiln/ui/porcelain";
import { SignaturePad, signaturePadIsEmpty, signaturePadToSvg, type SignaturePadValue } from "@kiln/ui/porcelain";
import { RichTextEditor } from "@kiln/ui/porcelain";
import { AtSign, Blend, RotateCw } from "lucide-react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

// ---- Chip input ----

const TEAMMATES: ChipInputSuggestion[] = [
  { value: "maya.ortiz@example.com", label: "Maya Ortiz" },
  { value: "dana.whitfield@example.com", label: "Dana Whitfield" },
  { value: "marco.ruiz@example.com", label: "Marco Ruiz" },
  { value: "priya.raman@example.com", label: "Priya Raman" },
  { value: "lena.okafor@example.com", label: "Lena Okafor" },
  { value: "tomas.berg@example.com", label: "Tomás Berg" },
];

function ChipInputDemo() {
  const [people, setPeople] = useState(["maya.ortiz@example.com", "marco.ruiz@example.com"]);
  const [sent, setSent] = useState(0);
  const bad = people.filter((p) => !EMAIL.test(p)).length;
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <ChipInput
        label="Invite to Q3 planning"
        value={people}
        onValueChange={(next) => {
          setPeople(next);
          setSent(0);
        }}
        suggestions={TEAMMATES}
        placeholder="Name or email"
        hint="Press Enter or a comma after each one, or paste a list."
        error={bad > 0 ? `Fix or remove ${bad === 1 ? "the address" : "the addresses"} in red.` : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {sent > 0 ? `Sent ${count(sent, "invite", "invites")}` : `${count(people.length, "person", "people")} will be invited`}
        </p>
        <Button
          size="sm"
          disabled={people.length === 0 || bad > 0}
          onClick={() => {
            setSent(people.length);
            setPeople([]);
          }}
        >
          Send invites
        </Button>
      </div>
    </div>
  );
}

// ---- Copy field ----

function CopyFieldDemo() {
  const linkId = useId();
  const keyId = useId();
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("The invite link stops working after 7 days.");
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={linkId} className="w-fit text-body font-medium text-ink">
          Invite link
        </label>
        <CopyField
          id={linkId}
          label="invite link"
          value="https://app.example.com/join/q3-planning-7fq2"
          display="app.example.com/join/q3-planning"
          onCopy={() => setNote("Invite link copied. Anyone with it can join as a viewer.")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={keyId} className="w-fit text-body font-medium text-ink">
          Secret key
        </label>
        <CopyField
          id={keyId}
          content="secret"
          label="secret key"
          value="lsk_live_4fT9xQ2mB7rW1nZ8a9Xq"
          revealed={revealed}
          onRevealedChange={(next) => {
            setRevealed(next);
            setNote(next ? "Secret key shown. Hide it before you share your screen." : "Secret key hidden.");
          }}
          onCopy={() => setNote("Secret key copied. Keep it on your server, never in the browser.")}
        />
      </div>
      <p role="status" className="text-label text-ink-muted">
        {note}
      </p>
    </div>
  );
}

// ---- Currency input ----

function CurrencyInputDemo() {
  const [amount, setAmount] = useState<number | null>(1240);
  const [currency, setCurrency] = useState("USD");
  const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency });
  return (
    <CurrencyInput
      label="Monthly budget"
      value={amount}
      onValueChange={setAmount}
      currency={currency}
      onCurrencyChange={setCurrency}
      error={amount === 0 ? "Enter an amount above zero." : undefined}
      hint={amount === null ? "What the team plans to spend each month." : `That’s ${money(amount * 12)} a year.`}
    />
  );
}

// ---- Expanding search ----

const CUSTOMERS = [
  { name: "Juniper Labs", plan: "Scale", mrr: 1200 },
  { name: "Fernhill Design Co.", plan: "Team", mrr: 480 },
  { name: "Copperleaf Bakery", plan: "Starter", mrr: 90 },
  { name: "Harbor & Pine", plan: "Team", mrr: 480 },
  { name: "Bluebell Dental", plan: "Starter", mrr: 90 },
  { name: "Oakridge Freight", plan: "Scale", mrr: 1200 },
];

function ExpandingSearchDemo() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = CUSTOMERS.filter((c) => !q || c.name.toLowerCase().includes(q) || c.plan.toLowerCase().includes(q));
  const total = rows.reduce((sum, c) => sum + c.mrr, 0);
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-3 shadow-resting">
      <div className="flex items-center gap-3 pl-1">
        <p className="shrink-0 text-body font-medium text-ink">Customers</p>
        <ExpandingSearch
          side="end"
          width={220}
          value={query}
          onValueChange={setQuery}
          results={rows.length}
          placeholder="Search customers"
          aria-label="Search customers"
          className="flex-1"
        />
      </div>
      <ul className="mt-2 flex flex-col">
        {rows.map((c) => (
          <li key={c.name} className="flex h-8 items-center justify-between gap-3 px-1 text-label">
            <span className="truncate text-ink">{c.name}</span>
            <span className="shrink-0 tabular-nums text-ink-muted">
              {c.plan} · {usd(c.mrr).replace(".00", "")}/mo
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="px-1 py-2 text-label text-ink-muted">No customers match “{query.trim()}”.</li>}
      </ul>
      <p className="mt-1 flex justify-between border-t border-line px-1 pt-2 text-label text-ink-muted">
        <span>{count(rows.length, "customer", "customers")}</span>
        <span className="tabular-nums">{usd(total).replace(".00", "")}/mo</span>
      </p>
    </div>
  );
}

// ---- Inline edit ----

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function InlineEditDemo() {
  const [activity, setActivity] = useState("Last edited by Priya Raman on December 3");
  // A pretend server round trip, so the row shows Saving and then Saved.
  const saveAs = (field: string) => () => pause(700).then(() => setActivity(`You changed the ${field} just now`));
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-4 shadow-resting">
      <InlineEdit
        variant="title"
        aria-label="Project name"
        defaultValue="Q3 launch plan"
        validate={(v) => (v ? null : "Give the project a name.")}
        onSave={saveAs("project name")}
      />
      <div className="mt-3 flex flex-col gap-1">
        <InlineEdit label="Owner" defaultValue="Priya Raman" onSave={saveAs("owner")} />
        <InlineEdit
          label="Contact email"
          type="email"
          defaultValue="priya.raman@example.com"
          validate={(v) => (EMAIL.test(v) ? null : "Enter an email like name@company.com.")}
          onSave={saveAs("contact email")}
        />
        <InlineEdit label="Budget code" placeholder="Add a code" maxLength={12} onSave={saveAs("budget code")} />
      </div>
      <p role="status" className="mt-3 text-caption text-ink-muted">
        {activity}
      </p>
    </div>
  );
}

// ---- Input ----

function InputDemo() {
  const [email, setEmail] = useState("dana.whitfield@example.com");
  const [left, setLeft] = useState(false);
  const [rate, setRate] = useState("85");
  const emailOk = EMAIL.test(email);
  const hourly = Number.parseFloat(rate);
  const weekly = Number.isFinite(hourly) ? hourly * 40 : 0;
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-4">
      <Input
        label="Work email"
        type="email"
        autoComplete="email"
        placeholder="name@company.com"
        leadingIcon={<Mail />}
        clearable
        value={email}
        onValueChange={setEmail}
        onBlur={() => setLeft(true)}
        validation={emailOk ? "success" : "none"}
        error={left && email.length > 0 && !emailOk ? "Enter an email like name@company.com." : undefined}
        hint="Receipts go to this address."
      />
      <Input
        label="Hourly rate"
        variant="filled"
        inputMode="decimal"
        prefix="$"
        suffix="USD"
        value={rate}
        onValueChange={(v) => setRate(v.replace(/[^\d.]/g, ""))}
        hint={`${usd(weekly)} for a 40-hour week`}
      />
    </div>
  );
}

// ---- Number input ----

const SEAT_PRICE = 18;
const GB_PRICE = 0.05;

function NumberInputDemo() {
  const [seats, setSeats] = useState(12);
  const [storage, setStorage] = useState(100);
  const total = seats * SEAT_PRICE + storage * GB_PRICE;
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <NumberInput label="Seats" value={seats} onValueChange={setSeats} min={1} max={50} hint={`${usd(SEAT_PRICE)} each`} />
        <NumberInput
          label="Extra storage"
          variant="end"
          value={storage}
          onValueChange={setStorage}
          min={0}
          max={1000}
          step={50}
          unit="GB"
          hint={`${usd(GB_PRICE)} per GB`}
        />
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <span className="text-label text-ink-muted">
          {count(seats, "seat", "seats")} and {storage} GB
        </span>
        <span className="text-body font-medium tabular-nums text-ink">{usd(total)} a month</span>
      </div>
    </div>
  );
}

// ---- OTP input ----

const DEMO_CODE = "428193";

function OtpInputDemo() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<"pending" | "wrong" | "verified">("pending");
  return (
    <div className="flex flex-col items-center gap-3">
      <OtpInput
        label="Verification code"
        split
        value={code}
        onValueChange={(v) => {
          setCode(v);
          setResult("pending");
        }}
        onComplete={(c) => setResult(c === DEMO_CODE ? "verified" : "wrong")}
        error={result === "wrong" ? "That code didn’t match. Try again." : undefined}
        hint="Sent by text to the number ending 0132."
      />
      <p role="status" className={`text-label ${result === "verified" ? "text-positive-ink" : "text-ink-muted"}`}>
        {result === "verified" ? "Verified. Signing you in…" : `Demo code: ${DEMO_CODE}`}
      </p>
    </div>
  );
}

// ---- Password input ----

/* The default rules, with a count of the characters still missing beside the length rule. */
const SIGN_UP_RULES: PasswordRule[] = [
  { label: "At least 12 characters", test: (v) => v.length >= 12, remaining: (v) => Math.max(0, 12 - v.length) },
  ...DEFAULT_PASSWORD_RULES.slice(1),
];

function PasswordInputDemo() {
  const [strength, setStrength] = useState<PasswordStrength>("empty");
  const [created, setCreated] = useState(false);
  const ready = strength === "good" || strength === "strong";
  return (
    <form
      className="flex w-full max-w-[320px] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) setCreated(true);
      }}
    >
      <PasswordInput
        label="Create a password"
        name="new-password"
        eye="lids"
        rules={SIGN_UP_RULES}
        onStrengthChange={(s) => {
          setStrength(s);
          setCreated(false);
        }}
      />
      <Button type="submit" disabled={!ready}>
        Create account
      </Button>
      <p role="status" className="text-label text-positive-ink">
        {created ? "Account created. Check your inbox to confirm your email." : ""}
      </p>
    </form>
  );
}

// ---- Phone input ----

function PhoneInputDemo() {
  const [phone, setPhone] = useState("+14155550132");
  const [valid, setValid] = useState(true);
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-3">
      <PhoneInput
        label="Mobile number"
        value={phone}
        onValueChange={(v, details) => {
          setPhone(v);
          setValid(details.valid);
          setSentTo(null);
        }}
        hint="We’ll text you when a payout lands."
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="min-w-0 text-label text-ink-muted">
          {sentTo ? `Test text sent to ${sentTo}` : valid ? `Saved as ${phone}` : "Enter the full number."}
        </p>
        <Button size="sm" variant="secondary" disabled={!valid} onClick={() => setSentTo(phone)}>
          Send test text
        </Button>
      </div>
    </div>
  );
}

// ---- Search input ----

const ARTICLES = [
  "Refund a card payment",
  "Refunds on annual plans",
  "Export invoices to CSV",
  "Change your billing email",
  "Add a teammate to your workspace",
  "Turn on two-step verification",
  "Download a past receipt",
  "Cancel or pause a subscription",
];

function SearchInputDemo() {
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Every word has to appear in the title; a trailing "s" is dropped so "invoices" finds "invoice".
  const words = searched === null ? [] : searched.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = ARTICLES.filter((a) => words.every((w) => a.toLowerCase().includes(w.replace(/s$/, ""))));

  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <SearchInput
        aria-label="Search help articles"
        placeholder="Search help articles"
        defaultRecent={["refund", "export invoices", "billing email"]}
        loading={loading}
        onSearch={(q) => {
          setLoading(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setLoading(false);
            setSearched(q);
          }, 600);
        }}
      />
      <p role="status" className="text-label text-ink-muted">
        {searched === null ? "Press Enter to search, or pick a recent search." : `${count(hits.length, "article", "articles")} for “${searched}”`}
      </p>
      {hits.length > 0 && searched !== null && (
        <ul className="flex flex-col gap-1">
          {hits.slice(0, 3).map((a) => (
            <li key={a} className="text-body text-ink">
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- Textarea ----

const REPLY =
  "Hi Dana, thanks for flagging the duplicate charge. I’ve refunded $48.00 to the card ending 4417, so it should land in 3–5 business days.";
const LIMIT = 280;

function TextareaDemo() {
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(REPLY);
  const [sent, setSent] = useState(false);

  const edit = (next: string, caret: [number, number]) => {
    const el = field.current;
    if (!el || next.length > LIMIT) return;
    setText(next);
    setSent(false);
    // Once React has written the new text, put the selection back around the same words.
    requestAnimationFrame(() => el.setSelectionRange(caret[0], caret[1]));
  };
  // Wraps the selection in a Markdown mark.
  const wrap = (mark: string) => {
    const el = field.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    edit(text.slice(0, a) + mark + text.slice(a, b) + mark + text.slice(b), [a + mark.length, b + mark.length]);
  };
  // Starts the current line with "- ".
  const bullet = () => {
    const el = field.current;
    if (!el) return;
    const at = el.selectionStart;
    const line = text.lastIndexOf("\n", at - 1) + 1;
    edit(`${text.slice(0, line)}- ${text.slice(line)}`, [at + 2, at + 2]);
  };

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <Textarea
        ref={field}
        label="Reply to Dana Whitfield"
        value={text}
        onValueChange={(v) => {
          setText(v);
          setSent(false);
        }}
        maxLength={LIMIT}
        maxRows={6}
        placeholder="Write a reply…"
        hint="Markdown works here."
        toolbar={
          <>
            {/* Pressing a tool keeps focus (and the selection) in the text. */}
            <IconButton size="xs" shape="square" aria-label="Bold" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap("**")}>
              <Bold />
            </IconButton>
            <IconButton size="xs" shape="square" aria-label="Italic" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap("_")}>
              <Italic />
            </IconButton>
            <IconButton size="xs" shape="square" aria-label="Bulleted list" onMouseDown={(e) => e.preventDefault()} onClick={bullet}>
              <List />
            </IconButton>
          </>
        }
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {sent ? "Reply sent to Dana Whitfield." : "Dana gets this by email."}
        </p>
        <Button
          size="sm"
          disabled={!text.trim()}
          onClick={() => {
            setSent(true);
            setText("");
          }}
        >
          Send reply
        </Button>
      </div>
    </div>
  );
}

// ---- Time input ----

const minutesOf = (v: string) => {
  const hit = /^(\d{2}):(\d{2})$/.exec(v);
  return hit ? Number(hit[1]) * 60 + Number(hit[2]) : null;
};
const lengthOf = (m: number) => (m % 60 === 0 ? count(m / 60, "hour", "hours") : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
const clockNow = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

function TimeInputDemo() {
  // The start counts from the real time, so its hint reads "In 3 hours" and so on.
  const [now] = useState(clockNow);
  const [start, setStart] = useState("14:00");
  const [end, setEnd] = useState("15:00");
  const a = minutesOf(start);
  const b = minutesOf(end);
  const ordered = a !== null && b !== null && b > a;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <TimeInput label="Starts" value={start} onValueChange={setStart} suggestions={30} min="08:00" max="20:00" relativeTo={now} />
        <TimeInput
          label="Ends"
          value={end}
          onValueChange={setEnd}
          suggestions={30}
          min="08:00"
          max="20:00"
          error={a !== null && b !== null && !ordered ? `Pick a time after ${formatTime(a)}.` : undefined}
        />
      </div>
      <p role="status" className="text-label text-ink-muted">
        {ordered ? `Design review, ${formatTime(a)} to ${formatTime(b)} (${lengthOf(b - a)})` : "Pick when the review starts and ends."}
      </p>
    </div>
  );
}

// ---- File dropzone ----

const MB = 1024 * 1024;

// Receipts sent earlier: one uploaded, one that failed and can be retried.
const EARLIER_RECEIPTS: FileDropzoneFile[] = [
  { id: "hotel-lisbon", name: "Hotel invoice, Lisbon.pdf", size: 248_120, type: "application/pdf", status: "uploaded", progress: 100 },
  { id: "taxi-airport", name: "Taxi to the airport.jpg", size: 1_840_300, type: "image/jpeg", status: "failed", error: "Network connection lost" },
];

function FileDropzoneDemo() {
  const [files, setFiles] = useState<FileDropzoneFile[]>(EARLIER_RECEIPTS);
  const uploads = useRef(new Map<string, number>());
  const added = useRef(0);
  useEffect(() => {
    const running = uploads.current;
    return () => running.forEach((timer) => window.clearInterval(timer));
  }, []);

  const patch = (id: string, change: Partial<FileDropzoneFile>) => setFiles((list) => list.map((f) => (f.id === id ? { ...f, ...change } : f)));
  const stop = (id: string) => {
    window.clearInterval(uploads.current.get(id));
    uploads.current.delete(id);
  };

  // A pretend upload: progress in steps. Every third new file drops its connection halfway, so Retry has work to do.
  const upload = (file: FileDropzoneFile, flaky = false) => {
    stop(file.id);
    let progress = 0;
    patch(file.id, { status: "uploading", progress: 0, error: undefined });
    const timer = window.setInterval(() => {
      progress = Math.min(100, progress + 9 + (file.size % 7) * 2);
      if (flaky && progress > 50) {
        stop(file.id);
        patch(file.id, { status: "failed", error: "Network connection lost" });
      } else if (progress >= 100) {
        stop(file.id);
        patch(file.id, { status: "uploaded", progress: 100 });
      } else patch(file.id, { progress });
    }, 280);
    uploads.current.set(file.id, timer);
  };

  return (
    <div className="w-full max-w-md">
      <FileDropzone
        label="Upload receipts"
        description="Drop receipts here or browse your device"
        accept="image/*,.pdf"
        maxSize={10 * MB}
        maxFiles={6}
        value={files}
        onValueChange={setFiles}
        onFilesAdd={(fresh) => fresh.forEach((f) => upload(f, ++added.current % 3 === 0))}
        onFileRemove={(f) => stop(f.id)}
        onFileRetry={(f) => upload(f)}
      />
    </div>
  );
}

// ---- Scrub input ----

const SIZE_UNITS = ["px", "%"] as const;

function ScrubInputDemo() {
  const [width, setWidth] = useState(320);
  const [unit, setUnit] = useState("px");
  const [radius, setRadius] = useState(12);
  const [rotation, setRotation] = useState(0);
  const [opacity, setOpacity] = useState(85);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <ScrubInput label="W" aria-label="Width" value={width} onValueChange={setWidth} unit={unit} units={SIZE_UNITS} onUnitChange={setUnit} min={0} max={unit === "%" ? 100 : 1200} resetValue={320} />
        <ScrubInput label="R" aria-label="Corner radius" value={radius} onValueChange={setRadius} unit="px" min={0} max={48} resetValue={12} />
        <ScrubInput label={<RotateCw />} aria-label="Rotation" value={rotation} onValueChange={setRotation} unit="°" min={0} max={360} wrap resetValue={0} />
        <ScrubInput label={<Blend />} aria-label="Opacity" value={opacity} onValueChange={setOpacity} unit="%" min={0} max={100} resetValue={100} />
      </div>
      <p className="text-label text-ink-muted">Drag a label, or type a sum such as 240 + 16. Shift steps by ten, Alt by a tenth.</p>
    </div>
  );
}

// ---- Mention input ----

const PEOPLE: MentionInputPerson[] = [
  { id: "u-maya", name: "Maya Ortiz", role: "Design lead" },
  { id: "u-dana", name: "Dana Whitfield", role: "Product manager" },
  { id: "u-marco", name: "Marco Ruiz", role: "Frontend engineer" },
  { id: "u-priya", name: "Priya Raman", role: "User research" },
  { id: "u-lena", name: "Lena Okafor", role: "Support lead" },
];

const CHANNELS: MentionInputChannel[] = [
  { id: "c-launch", name: "launch", description: "Release planning", members: 24 },
  { id: "c-design", name: "design-crit", description: "Weekly critique", members: 12 },
  { id: "c-support", name: "support", description: "Customer questions", members: 41 },
];

const NO_TEXT: MentionInputValue = { text: "", mentions: [] };

function MentionInputDemo() {
  const [comment, setComment] = useState<MentionInputValue>(NO_TEXT);
  const [sent, setSent] = useState<string | null>(null);
  const actions = useRef<MentionInputActions>(null);
  const names = comment.mentions.filter((m) => m.kind === "person").map((m) => m.label);
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <MentionInput
        label="Comment"
        placeholder="Reply, @mention a teammate or #channel"
        people={PEOPLE}
        channels={CHANNELS}
        value={comment}
        onValueChange={setComment}
        submitOnEnter
        onSubmit={(value) => {
          setSent(mentionInputSerialize(value));
          setComment(NO_TEXT);
        }}
        actionsRef={actions}
        hint="Enter sends, Shift+Enter adds a line."
      />
      <div className="flex items-center gap-2">
        <IconButton size="sm" aria-label="Mention a teammate" onClick={() => actions.current?.openSuggestions("person")}>
          <AtSign />
        </IconButton>
        <p role="status" className="min-w-0 truncate text-label text-ink-muted">
          {sent ? `Sent as ${sent}` : names.length ? `Notifies ${names.join(", ")}` : "No one mentioned yet"}
        </p>
      </div>
    </div>
  );
}

// ---- Shortcut recorder ----

const APP_SHORTCUTS: ShortcutRecorderBinding[] = [
  { shortcut: "mod+f", label: "Search" },
  { shortcut: "mod+shift+n", label: "New project" },
];

function ShortcutRecorderDemo() {
  const [palette, setPalette] = useState<string | null>("mod+k");
  const [focusMode, setFocusMode] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <ShortcutRecorder label="Open command menu" value={palette} onValueChange={setPalette} resetValue="mod+k" bindings={APP_SHORTCUTS} />
      <ShortcutRecorder label="Toggle focus mode" value={focusMode} onValueChange={setFocusMode} bindings={APP_SHORTCUTS} hint="Click, then press the keys. Esc cancels." />
    </div>
  );
}

// ---- Signature pad ----

function SignaturePadDemo() {
  const [signature, setSignature] = useState<SignaturePadValue>({ kind: "drawn", strokes: [] });
  const [accepted, setAccepted] = useState<string | null>(null);
  const empty = signaturePadIsEmpty(signature);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SignaturePad
        label="Tenant signature"
        signer="Jordan Avery, tenant"
        value={signature}
        onValueChange={(next) => {
          setSignature(next);
          setAccepted(null);
        }}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {accepted ?? (empty ? "Sign to accept the lease." : "Ready to accept.")}
        </p>
        <Button
          size="sm"
          disabled={empty}
          onClick={() => {
            const svg = signaturePadToSvg(signature);
            setAccepted(`Accepted. A ${(new Blob([svg]).size / 1024).toFixed(1)} KB SVG is ready to attach.`);
          }}
        >
          Accept lease
        </Button>
      </div>
    </div>
  );
}

// ---- Rich text editor ----

const RELEASE_NOTES = `## What's new

Shared views now **sync in real time**, and comments can _mention_ teammates.

- Search is twice as fast
- Every tool has a keyboard shortcut`;

function RichTextEditorDemo() {
  const [saved, setSaved] = useState<{ words: number; markdown: number } | null>(null);
  return (
    <div className="flex w-full flex-col gap-2">
      <RichTextEditor
        label="Release notes"
        defaultMarkdown={RELEASE_NOTES}
        placeholder="Write the update"
        minRows={7}
        hint="Markdown works as you type: **bold**, - list, # heading."
        onValueChange={(_, details) => setSaved({ words: details.text.split(/\s+/).filter(Boolean).length, markdown: details.markdown.length })}
      />
      <p role="status" className="text-label text-ink-muted">
        {saved ? `${count(saved.words, "word", "words")}, saved as ${saved.markdown} characters of Markdown` : "Up to date"}
      </p>
    </div>
  );
}

export const textEntryDemos: Demo[] = [
  {
    slug: "chip-input",
    name: "Chip input",
    category: "text-entry",
    origin: "ported",
    summary: "Turns typed or pasted emails into removable chips, suggests teammates as you type and marks bad addresses in red.",
    keywords: ["tags input", "multiple emails", "recipients", "token input", "invite people", "chips"],
    render: () => <ChipInputDemo />,
  },
  {
    slug: "copy-field",
    name: "Copy field",
    category: "text-entry",
    origin: "ported",
    summary: "A read-only field for a link or a secret key, with a copy button and an eye that reveals the secret.",
    keywords: ["API key", "secret", "share link", "read-only input", "copy field", "reveal"],
    render: () => <CopyFieldDemo />,
  },
  {
    slug: "currency-input",
    name: "Currency input",
    category: "text-entry",
    origin: "ported",
    summary: "An amount field that groups digits as you type, with a currency menu that switches the symbol and decimals.",
    keywords: ["money input", "price", "amount", "currency", "payments", "formatted number"],
    render: () => <CurrencyInputDemo />,
  },
  {
    slug: "expanding-search",
    name: "Expanding search",
    category: "text-entry",
    origin: "ported",
    summary: "A round search button that stretches into a field where it stands, with a live result count and a / shortcut.",
    keywords: ["search", "collapsible search", "search icon", "toolbar search", "filter list"],
    render: () => <ExpandingSearchDemo />,
  },
  {
    slug: "inline-edit",
    name: "Inline edit",
    category: "text-entry",
    origin: "ported",
    summary: "Text that becomes an input when clicked and saves on Enter or blur, with Saving and Saved feedback.",
    keywords: ["editable text", "click to edit", "rename", "in-place editing", "contenteditable"],
    render: () => <InlineEditDemo />,
  },
  {
    slug: "input",
    name: "Input",
    category: "text-entry",
    origin: "ported",
    summary: "A labelled text field with a hint, an icon, a prefix and suffix, a clear button and error or success states.",
    keywords: ["text field", "input", "form field", "textbox", "validation", "label"],
    render: () => <InputDemo />,
  },
  {
    slug: "number-input",
    name: "Number input",
    category: "text-entry",
    origin: "ported",
    summary: "A number field with steppers on both sides or at the end, limits, a unit and press-and-hold repeat.",
    keywords: ["number field", "stepper", "numeric input", "spin button", "increment", "quantity"],
    render: () => <NumberInputDemo />,
  },
  {
    slug: "otp-input",
    name: "OTP input",
    category: "text-entry",
    origin: "ported",
    summary: "One cell per character for a one-time code, with paste support, a split layout and a shake when it is wrong.",
    keywords: ["OTP", "verification code", "2FA", "PIN", "one-time password", "code input"],
    render: () => <OtpInputDemo />,
  },
  {
    slug: "password-input",
    name: "Password input",
    category: "text-entry",
    origin: "ported",
    summary: "A password field with an animated show toggle, a four-step strength meter and rules that tick off as you type.",
    keywords: ["password", "show password", "strength meter", "sign up", "password rules", "password strength", "password reveal", "eye toggle"],
    render: () => <PasswordInputDemo />,
  },
  {
    slug: "phone-input",
    name: "Phone input",
    category: "text-entry",
    origin: "ported",
    summary: "A phone field that formats the number for the chosen country and reports it in E.164 form.",
    keywords: ["phone number", "telephone", "country code", "E.164", "mobile number"],
    render: () => <PhoneInputDemo />,
  },
  {
    slug: "search-input",
    name: "Search input",
    category: "text-entry",
    origin: "ported",
    summary: "A search field with a ⌘K shortcut, a loading spinner and a list of recent searches.",
    keywords: ["search", "command K", "search bar", "recent searches", "find"],
    render: () => <SearchInputDemo />,
  },
  {
    slug: "textarea",
    name: "Textarea",
    category: "text-entry",
    origin: "ported",
    summary: "A multi-line field that grows with its text, with a character counter and room for a formatting toolbar.",
    keywords: ["textarea", "multiline", "comment box", "message", "auto-resize", "character count"],
    render: () => <TextareaDemo />,
  },
  {
    slug: "time-input",
    name: "Time input",
    category: "text-entry",
    origin: "ported",
    summary: "A time field with hour and minute segments, an AM/PM switch, suggested times and an “in 2 hours” hint.",
    keywords: ["time picker", "time field", "schedule", "hour and minute", "AM PM", "reminder time"],
    render: () => <TimeInputDemo />,
  },
  {
    slug: "file-dropzone",
    name: "File dropzone",
    category: "text-entry",
    origin: "ported",
    summary: "Drag files in or browse for them, then watch each one's upload progress, errors and thumbnails in a list you can retry or remove from.",
    keywords: ["file upload", "dropzone", "drag and drop", "attachments", "file picker", "upload progress", "image upload"],
    render: () => <FileDropzoneDemo />,
  },
  {
    slug: "scrub-input",
    name: "Scrub input",
    category: "text-entry",
    origin: "ported",
    summary: "A number field you change by dragging its label, as in design tools, that still takes typing, sums and arrow keys.",
    keywords: ["drag to change number", "scrubber", "design tool input", "number slider", "inspector field", "dial input"],
    render: () => <ScrubInputDemo />,
  },
  {
    slug: "mention-input",
    name: "Mention input",
    category: "text-entry",
    origin: "ported",
    summary: "A comment box where @ suggests people and # suggests channels, turning picks into tokens with a structured value.",
    keywords: ["@mention", "tag people", "autocomplete textarea", "comment composer", "hashtag", "user picker"],
    span: "wide",
    render: () => <MentionInputDemo />,
  },
  {
    slug: "shortcut-recorder",
    name: "Shortcut recorder",
    category: "text-entry",
    origin: "ported",
    summary: "Records a key combination for a settings page, shows it as key caps and warns about clashes and reserved keys.",
    keywords: ["hotkey input", "keyboard shortcut", "keybinding", "key combo", "accelerator", "hotkey recorder"],
    render: () => <ShortcutRecorderDemo />,
  },
  {
    slug: "signature-pad",
    name: "Signature pad",
    category: "text-entry",
    origin: "ported",
    summary: "Sign with a mouse, pen or finger in smooth ink, or type your name instead, with undo, clear and PNG or SVG export.",
    keywords: ["e-signature", "draw signature", "sign here", "canvas drawing", "autograph", "consent"],
    span: "wide",
    render: () => <SignaturePadDemo />,
  },
  {
    slug: "rich-text-editor",
    name: "Rich text editor",
    category: "text-entry",
    origin: "ported",
    summary: "A small WYSIWYG editor with a formatting toolbar, Markdown shortcuts and clean HTML or Markdown output.",
    keywords: ["WYSIWYG", "text editor", "contenteditable", "formatting toolbar", "markdown editor", "rich text"],
    span: "wide",
    render: () => <RichTextEditorDemo />,
  },
];
