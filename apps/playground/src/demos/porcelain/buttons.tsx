import {
  ActionButton,
  ActionSwap,
  ArrowButton,
  Button,
  ButtonGroup,
  ConfirmButton,
  ExpandableControl,
  ExpandableControlChip,
  ExpandingButtonGroup,
  FloatingButtonGroup,
  HoldToConfirm,
  IconButton,
  IconMorph,
  Magnetic,
  MetallicButton,
  SlideToConfirm,
  type ActionSwapState,
  type ButtonGroupItem,
  type ExpandingButtonGroupItem,
  type FloatingButtonGroupItem,
  type IconMorphName,
} from "@kiln/ui/porcelain";
import {
  Archive,
  ArrowRight,
  Bell,
  Check,
  Clock,
  Copy,
  Download,
  Link,
  Minus,
  Play,
  Plus,
  Redo2,
  Reply,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Demo } from "../types";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* Action button ---------------------------------------------------------------------------------------------- */

function ActionButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ActionButton label="Publish post" pendingLabel="Publishing" successLabel="Published" icon={<ArrowRight />} onAction={() => wait(1200)} />
      <ActionButton
        variant="secondary"
        label="Sync calendar"
        pendingLabel="Syncing"
        successLabel="Synced"
        errorLabel="Couldn’t sync"
        effect="cascade"
        onAction={() => wait(1000).then(() => Promise.reject(new Error("Offline")))}
      />
    </div>
  );
}

/* Action swap ------------------------------------------------------------------------------------------------ */

const FOLLOW: ActionSwapState[] = [
  { id: "follow", label: "Follow", icon: <UserPlus /> },
  { id: "following", label: "Following", icon: <UserCheck />, tone: "accent" },
];

const SEND: ActionSwapState[] = [
  { id: "send", label: "Send report", icon: <Send /> },
  { id: "sent", label: "Sent", icon: <Check />, tone: "success", pendingLabel: "Sending", holdFor: 1600 },
];

const COPY: ActionSwapState[] = [
  { id: "copy", label: "Copy link", icon: <Link /> },
  { id: "copied", label: "Copied", icon: <Check />, tone: "success", holdFor: 1400 },
];

function ActionSwapDemo() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ActionSwap variant="secondary" states={FOLLOW} value={following ? "following" : "follow"} onValueChange={(id) => setFollowing(id === "following")} />
        <ActionSwap states={SEND} effect="roll" onAction={() => wait(900)} />
        <ActionSwap variant="secondary" states={COPY} effect="blur" />
      </div>
      <p className="text-caption text-ink-muted">{following ? "You’ll see Maple Studio’s posts in your feed." : "Not following Maple Studio yet."}</p>
    </div>
  );
}

/* Arrow button ----------------------------------------------------------------------------------------------- */

function ArrowButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ArrowButton>Start building</ArrowButton>
      <ArrowButton variant="secondary" size="md">
        Book a demo
      </ArrowButton>
    </div>
  );
}

/* Button group ----------------------------------------------------------------------------------------------- */

function ButtonGroupDemo() {
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [note, setNote] = useState("Quarterly plan.pdf");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const items: ButtonGroupItem[] = [
    { id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], icon: copied ? <Check /> : <Link />, onSelect: () => setCopied(true) },
    { id: "duplicate", label: "Duplicate", icon: <Copy />, onSelect: () => setNote("Quarterly plan (copy).pdf") },
    { id: "download", label: "Download", icon: <Download />, onSelect: () => setNote("Downloading Quarterly plan.pdf") },
  ];
  const zoomItems: ButtonGroupItem[] = [
    { id: "out", label: "Zoom out", icon: <Minus />, iconOnly: true, disabled: zoom <= 50, onSelect: () => setZoom((z) => Math.max(50, z - 25)) },
    { id: "level", label: `Zoom ${zoom}%`, content: `${zoom}%`, onSelect: () => setZoom(100) },
    { id: "in", label: "Zoom in", icon: <Plus />, iconOnly: true, disabled: zoom >= 200, onSelect: () => setZoom((z) => Math.min(200, z + 25)) },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <ButtonGroup
        aria-label="Document actions"
        items={items}
        menu={{
          label: "More actions",
          items: [
            { id: "rename", label: "Rename", onSelect: () => setNote("Renaming Quarterly plan.pdf") },
            { id: "archive", label: "Archive", icon: <Archive />, onSelect: () => setNote("Archived Quarterly plan.pdf") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setNote("Deleted Quarterly plan.pdf") },
          ],
        }}
      />
      <ButtonGroup aria-label="Zoom" variant="solid" size="sm" items={zoomItems} />
      <p className="text-caption text-ink-muted">{note}</p>
    </div>
  );
}

/* Confirm button --------------------------------------------------------------------------------------------- */

function ConfirmButtonDemo() {
  const [files, setFiles] = useState(["Brand guide.fig", "Launch notes.md"]);
  return (
    <div className="flex flex-col items-center gap-4">
      <ConfirmButton label="Delete project" icon={<Trash2 />} prompt="Delete Northwind?" onConfirm={() => wait(1200)} onUndo={() => wait(600)} />
      <ConfirmButton label="Revoke access" prompt="Revoke Ada’s access?" confirmLabel="Revoke" pendingLabel="Revoking" doneLabel="Revoked" confirmMode="hold" tone="neutral" />
      <ul className="flex w-64 flex-col gap-1">
        {files.map((file) => (
          <li key={file} className="flex h-11 items-center justify-between rounded-control bg-panel ps-3 pe-1 text-body text-ink shadow-control">
            {file}
            <ConfirmButton compact label={`Delete ${file}`} prompt={`Delete ${file}?`} onConfirm={() => wait(700).then(() => setFiles((all) => all.filter((f) => f !== file)))} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Expandable control ----------------------------------------------------------------------------------------- */

const TAGS = ["Design", "Research", "Q3 launch"];

function ExpandableControlDemo() {
  const [tags, setTags] = useState(TAGS);
  return (
    <div className="flex flex-col items-center gap-4">
      <ExpandableControl icon={<Bell />} label="Notifications" defaultPressed />
      <div className="flex flex-wrap items-center justify-center gap-2">
        {tags.map((tag) => (
          <ExpandableControlChip key={tag} label={tag} actionIcon={<X />} actionLabel={`Remove ${tag}`} onAction={() => setTags((all) => all.filter((t) => t !== tag))} />
        ))}
        {tags.length === 0 && (
          <Button size="sm" variant="ghost" onClick={() => setTags(TAGS)}>
            Restore tags
          </Button>
        )}
      </div>
    </div>
  );
}

/* Expanding button group ------------------------------------------------------------------------------------- */

const MESSAGE_ACTIONS: ExpandingButtonGroupItem[] = [
  { id: "reply", label: "Reply", icon: <Reply /> },
  { id: "archive", label: "Archive", icon: <Archive />, doneLabel: "Archived", onSelect: () => wait(500) },
  { id: "snooze", label: "Snooze", icon: <Clock />, doneLabel: "Snoozed" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", doneLabel: "Deleted" },
];

function ExpandingButtonGroupDemo() {
  return <ExpandingButtonGroup aria-label="Message actions" items={MESSAGE_ACTIONS} />;
}

/* Floating button group -------------------------------------------------------------------------------------- */

function FloatingButtonGroupDemo() {
  const [presenting, setPresenting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [last, setLast] = useState("Nothing yet");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const items: FloatingButtonGroupItem[] = [
    { id: "undo", label: "Undo", icon: <Undo2 />, iconOnly: true, shortcut: ["⌘", "Z"] },
    { id: "redo", label: "Redo", icon: <Redo2 />, iconOnly: true, shortcut: ["⇧", "⌘", "Z"] },
    { type: "separator" },
    { id: "present", label: "Present", icon: <Play />, pressed: presenting, onSelect: () => setPresenting((p) => !p) },
    { id: "share", label: copied ? "Copied" : "Share", icon: copied ? <Check /> : <Link />, reserveLabels: ["Copied"], onSelect: () => setCopied(true) },
  ];

  return (
    <div className="flex flex-col items-center gap-3">
      <FloatingButtonGroup aria-label="Board actions" variant="floating" items={items} onAction={(id) => setLast(id)} />
      <p className="text-caption text-ink-muted">Last action: {last}</p>
    </div>
  );
}

/* Hold to confirm -------------------------------------------------------------------------------------------- */

function HoldToConfirmDemo() {
  const [deleted, setDeleted] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <HoldToConfirm label="Hold to delete project" holdingLabel="Keep holding" confirmedLabel="Project deleted" tone="danger" confirmed={deleted} onConfirmedChange={setDeleted} />
      <HoldToConfirm label="Hold to publish" confirmedLabel="Published" icon={<Send />} direction="vertical" duration={900} />
      <Button size="sm" variant="ghost" disabled={!deleted} onClick={() => setDeleted(false)}>
        Reset
      </Button>
    </div>
  );
}

/* Metallic button -------------------------------------------------------------------------------------------- */

function MetallicButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <MetallicButton size="lg" leadingIcon={<Sparkles />}>
        Upgrade to Pro
      </MetallicButton>
      <MetallicButton shape="rounded">Request access</MetallicButton>
    </div>
  );
}

/* Slide to confirm ------------------------------------------------------------------------------------------- */

function SlideToConfirmDemo() {
  const [paid, setPaid] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      <SlideToConfirm label="Slide to pay $48.00" completeLabel="Paid" onComplete={() => setPaid((n) => n + 1)} />
      <p className="text-caption text-ink-muted">{paid === 0 ? "No payments yet" : `${paid} payment${paid === 1 ? "" : "s"} sent`}</p>
    </div>
  );
}

/* Icon morph ------------------------------------------------------------------------------------------------- */

const MORPHS: { name: IconMorphName; off: string; on: string }[] = [
  { name: "menu", off: "Open menu", on: "Close menu" },
  { name: "play", off: "Play", on: "Pause" },
  { name: "plus", off: "Add to list", on: "Added to list" },
  { name: "copy", off: "Copy code", on: "Code copied" },
  { name: "theme", off: "Dark theme", on: "Light theme" },
  { name: "chevron", off: "Show details", on: "Hide details" },
  { name: "bell", off: "Turn on alerts", on: "Turn off alerts" },
  { name: "heart", off: "Like", on: "Unlike" },
];

function IconMorphDemo() {
  const [on, setOn] = useState<Record<string, boolean>>({ bell: true });
  return (
    <div className="grid grid-cols-4 gap-2">
      {MORPHS.map(({ name, off, on: onLabel }) => (
        <IconButton key={name} variant="outline" aria-label={on[name] ? onLabel : off} onClick={() => setOn((s) => ({ ...s, [name]: !s[name] }))}>
          <IconMorph name={name} state={!!on[name]} />
        </IconButton>
      ))}
    </div>
  );
}

/* Magnetic --------------------------------------------------------------------------------------------------- */

function MagneticDemo() {
  const [clicks, setClicks] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3 py-4">
      <Magnetic strength={0.25}>
        <Button size="lg" trailingIcon={<ArrowRight />} onClick={() => setClicks((n) => n + 1)}>
          Get started
        </Button>
      </Magnetic>
      <p className="text-caption text-ink-muted">{clicks === 0 ? "Move the pointer near the button" : `Started ${clicks} time${clicks === 1 ? "" : "s"}`}</p>
    </div>
  );
}

export const buttonsDemos: Demo[] = [
  {
    slug: "action-button",
    name: "Action button",
    category: "actions",
    origin: "ported",
    summary: "A button that runs an async action and shows its progress in place: pending, then success or an error, then back to rest.",
    keywords: ["async button", "stateful button", "submit button", "save button", "loading state", "success state", "status button", "mutation button"],
    render: () => <ActionButtonDemo />,
  },
  {
    slug: "action-swap",
    name: "Action swap",
    category: "actions",
    origin: "ported",
    summary: "A button that steps through states such as Follow and Following, swapping its label with a morph, blur, roll or letter cascade.",
    keywords: ["toggle button", "follow button", "label morph", "text swap", "stateful button", "subscribe button", "copy button", "animated label"],
    span: "wide",
    render: () => <ActionSwapDemo />,
  },
  {
    slug: "arrow-button",
    name: "Arrow button",
    category: "actions",
    origin: "ported",
    summary: "A large pill call to action whose knob of chevrons stretches across it on hover or focus.",
    keywords: ["CTA", "hero button", "get started", "expanding arrow", "animated button", "landing page button"],
    render: () => <ArrowButtonDemo />,
  },
  {
    slug: "button-group",
    name: "Button group",
    category: "actions",
    origin: "ported",
    summary: "Related actions joined into one surface with a gliding highlight, labels that swap to confirm, and a chevron for more actions.",
    keywords: ["segmented buttons", "joined buttons", "toolbar", "attached buttons", "button bar", "split actions", "zoom controls"],
    span: "wide",
    render: () => <ButtonGroupDemo />,
  },
  {
    slug: "confirm-button",
    name: "Confirm button",
    category: "actions",
    origin: "ported",
    summary: "A destructive action that asks in place: the pill morphs into a question, then a spinner, then a result with Undo.",
    keywords: ["delete button", "inline confirmation", "are you sure", "confirm morph", "undo", "destructive action", "two-step delete"],
    span: "wide",
    render: () => <ConfirmButtonDemo />,
  },
  {
    slug: "expandable-control",
    name: "Expandable control",
    category: "actions",
    origin: "ported",
    summary: "An icon toggle that grows to show its label while on, and a chip that reveals an action such as remove.",
    keywords: ["expanding button", "removable chip", "tag chip", "icon toggle", "reveal label", "dismissible tag"],
    render: () => <ExpandableControlDemo />,
  },
  {
    slug: "expanding-button-group",
    name: "Expanding button group",
    category: "actions",
    origin: "ported",
    summary: "A compact pill of icon actions where the one you point at shows its label and can confirm in place.",
    keywords: ["message actions", "hover toolbar", "icon toolbar", "expanding labels", "row actions", "quick actions"],
    render: () => <ExpandingButtonGroupDemo />,
  },
  {
    slug: "floating-button-group",
    name: "Floating button group",
    category: "actions",
    origin: "ported",
    summary: "Soft buttons in a tray with one shared highlight that morphs between them, for a canvas or selection toolbar.",
    keywords: ["toolbar", "floating toolbar", "selection toolbar", "action bar", "canvas controls", "dock"],
    render: () => <FloatingButtonGroupDemo />,
  },
  {
    slug: "hold-to-confirm",
    name: "Hold to confirm",
    category: "actions",
    origin: "ported",
    summary: "A button that commits only after it is held, with a fill that tracks the hold and rewinds if let go early.",
    keywords: ["press and hold", "long press", "hold button", "destructive confirm", "hold to delete", "safety button"],
    render: () => <HoldToConfirmDemo />,
  },
  {
    slug: "metallic-button",
    name: "Metallic button",
    category: "actions",
    origin: "ported",
    summary: "A button with a polished chrome rim that drifts and catches a sweep of light on hover, for a premium call to action.",
    keywords: ["chrome button", "shiny button", "premium CTA", "upgrade button", "shimmer", "glossy"],
    render: () => <MetallicButtonDemo />,
  },
  {
    slug: "slide-to-confirm",
    name: "Slide to confirm",
    category: "actions",
    origin: "ported",
    summary: "A track with a handle to drag to the end, for an action that should take a deliberate gesture, like paying.",
    keywords: ["slide to unlock", "swipe button", "swipe to confirm", "drag to pay", "slider button", "gesture confirm"],
    render: () => <SlideToConfirmDemo />,
  },
  {
    slug: "icon-morph",
    name: "Icon morph",
    category: "effects",
    origin: "ported",
    summary: "Icons that morph between two states, such as menu to close or play to pause, instead of swapping.",
    keywords: ["animated icon", "hamburger to close", "play pause", "icon transition", "like animation", "theme toggle icon"],
    render: () => <IconMorphDemo />,
  },
  {
    slug: "magnetic",
    name: "Magnetic",
    category: "effects",
    origin: "ported",
    summary: "A wrapper that draws a button a little toward the pointer and springs it back when the pointer leaves.",
    keywords: ["magnetic button", "cursor follow", "hover attraction", "playful CTA", "pointer pull"],
    render: () => <MagneticDemo />,
  },
];
