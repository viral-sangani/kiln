import {
  AddToCart,
  Avatar,
  BackToTop,
  BookmarkButton,
  Checkbox,
  ClapButton,
  ClickBurst,
  DownloadButton,
  FollowButton,
  LikeButton,
  LockToggle,
  MuteToggle,
  PinButton,
  RefreshButton,
  ResendButton,
  SendButton,
  ShareButton,
  Textarea,
  UpvoteButton,
  type ShareButtonAction,
} from "@kiln/ui/porcelain";
import { AtSign, Link, Mail } from "lucide-react";
import { useRef, useState } from "react";
import type { Demo } from "../types";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Like button ────────────────────────────────────────────────────────────────────────────────

function LikeButtonDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">Shipped the new invoice editor today. Drafts now save as you type.</p>
      <div className="flex items-center justify-between">
        <span className="text-caption text-ink-muted">{liked ? "You and 41 others" : "41 people like this"}</span>
        <div className="flex items-center gap-1">
          {/* `count` is everyone else's likes; the viewer's own is added on top. */}
          <LikeButton liked={liked} onLikedChange={setLiked} count={41} describeCount={(n) => `${n} likes`} />
          <LikeButton variant="outline" size="sm" aria-label="Like comment" />
        </div>
      </div>
    </div>
  );
}

// ─── Bookmark button ────────────────────────────────────────────────────────────────────────────

const READS = [
  { id: "r1", title: "Pricing pages that convert", meta: "8 min read" },
  { id: "r2", title: "Writing release notes people read", meta: "5 min read" },
];

function BookmarkButtonDemo() {
  const [saved, setSaved] = useState<Record<string, boolean>>({ r2: true });
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <BookmarkButton className="self-center" />
      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {READS.map((read) => (
          <li key={read.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-body font-medium leading-5 text-ink">{read.title}</p>
              <p className="text-caption text-ink-muted">{read.meta}</p>
            </div>
            <BookmarkButton
              showLabel={false}
              variant="ghost"
              size="sm"
              aria-label={`Save ${read.title}`}
              saved={saved[read.id] ?? false}
              onSavedChange={(next) => setSaved((current) => ({ ...current, [read.id]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Upvote button ──────────────────────────────────────────────────────────────────────────────

const LAUNCHES = [
  { id: "l1", name: "Tidewater", tagline: "Shared inboxes for small support teams", votes: 412 },
  { id: "l2", name: "Quillpad", tagline: "A notes app that drafts your standup", votes: 287 },
];

function UpvoteButtonDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {LAUNCHES.map((launch) => (
          <li key={launch.id} className="flex items-center gap-3 rounded-panel bg-panel p-3 shadow-resting">
            <div className="min-w-0 flex-1">
              <p className="text-body font-medium leading-5 text-ink">{launch.name}</p>
              <p className="truncate text-caption text-ink-muted">{launch.tagline}</p>
            </div>
            <UpvoteButton count={launch.votes} aria-label={`Upvote ${launch.name}`} describeCount={(n) => `${n} votes`} />
          </li>
        ))}
      </ul>
      <UpvoteButton orientation="horizontal" count={18} defaultVoted aria-label="Upvote comment" className="self-start" />
    </div>
  );
}

// ─── Follow button ──────────────────────────────────────────────────────────────────────────────

const PEOPLE = [
  { id: "p1", name: "Maya Okafor", role: "Design lead at Fernway" },
  { id: "p2", name: "Tomás Reyes", role: "Writes about pricing" },
];

function FollowButtonDemo() {
  const [following, setFollowing] = useState<Record<string, boolean>>({ p2: true });
  return (
    <ul className="flex w-full max-w-sm flex-col gap-3">
      {PEOPLE.map((person) => (
        <li key={person.id} className="flex items-center gap-3">
          <Avatar name={person.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium leading-5 text-ink">{person.name}</p>
            <p className="truncate text-caption text-ink-muted">{person.role}</p>
          </div>
          <FollowButton
            size="sm"
            aria-label={`Follow ${person.name}`}
            following={following[person.id] ?? false}
            onFollowingChange={(next) => setFollowing((current) => ({ ...current, [person.id]: next }))}
          />
        </li>
      ))}
    </ul>
  );
}

// ─── Clap button ────────────────────────────────────────────────────────────────────────────────

function ClapButtonDemo() {
  const [claps, setClaps] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      {/* Press for one clap, or hold for a stream of them. */}
      <ClapButton
        defaultCount={1204}
        claps={claps}
        onClapsChange={setClaps}
        maxClaps={50}
        describeCount={(count, mine) => `${count} claps, ${mine} from you`}
        aria-label="Clap for this story"
      />
      <p className="text-caption text-ink-muted">{claps === 0 ? "Press, or hold to keep clapping" : `You clapped ${claps} of 50 times`}</p>
    </div>
  );
}

// ─── Share button ───────────────────────────────────────────────────────────────────────────────

const SHARE_ACTIONS: ShareButtonAction[] = [
  { id: "copy", label: "Copy link", doneLabel: "Link copied", icon: <Link /> },
  { id: "email", label: "Email", doneLabel: "Email draft opened", icon: <Mail /> },
  { id: "post", label: "Post", doneLabel: "Post drafted", icon: <AtSign /> },
];

function ShareButtonDemo() {
  return (
    // Leaves room above for the fan of options.
    <div className="flex min-h-44 w-full items-end justify-center pb-2">
      <ShareButton
        actions={SHARE_ACTIONS}
        label="Share report"
        onAction={async (id) => {
          if (id === "copy") await navigator.clipboard.writeText("https://example.com/reports/q3-revenue");
          else await wait(400);
        }}
      />
    </div>
  );
}

// ─── Send button ────────────────────────────────────────────────────────────────────────────────

function SendButtonDemo() {
  const [message, setMessage] = useState("Thanks, the new invoice layout looks great. Shipping it Friday.");
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Textarea label="Reply to Juniper Labs" value={message} onValueChange={setMessage} minRows={2} />
      {/* Return a promise from onSend to show the flight until it settles. */}
      <SendButton
        className="self-end"
        disabled={message.trim() === ""}
        onSend={async () => {
          await wait(900);
          setMessage("");
        }}
      />
    </div>
  );
}

// ─── Download button ────────────────────────────────────────────────────────────────────────────

function DownloadButtonDemo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-body leading-5 text-ink-muted">Q3 statements · 4.2 MB</p>
      {/* Call `report` with 0 to 1 as the file comes in; the fill follows it. */}
      <DownloadButton
        label="Download PDF"
        onDownload={async (report) => {
          for (let step = 1; step <= 10; step += 1) {
            await wait(180);
            report(step / 10);
          }
        }}
      />
    </div>
  );
}

// ─── Refresh button ─────────────────────────────────────────────────────────────────────────────

function RefreshButtonDemo() {
  const [updated, setUpdated] = useState("Updated 12 minutes ago");
  return (
    <div className="flex w-full max-w-xs items-center justify-between gap-3 rounded-panel bg-panel px-4 py-3 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Open invoices</p>
        <p className="text-caption text-ink-muted">{updated}</p>
      </div>
      <RefreshButton
        variant="ghost"
        size="sm"
        onRefresh={async () => {
          await wait(1200);
          setUpdated("Updated just now");
        }}
      />
    </div>
  );
}

// ─── Pin button ─────────────────────────────────────────────────────────────────────────────────

const NOTES = [
  { id: "n1", title: "Launch checklist" },
  { id: "n2", title: "Interview questions" },
];

function PinButtonDemo() {
  const [pinned, setPinned] = useState<Record<string, boolean>>({ n1: true });
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <PinButton className="self-center" label="Pin to top" pinnedLabel="Pinned to top" />
      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {NOTES.map((note) => (
          <li key={note.id} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
            <span className="text-body leading-5 text-ink">{note.title}</span>
            <PinButton
              showLabel={false}
              variant="ghost"
              size="sm"
              aria-label={`Pin ${note.title}`}
              pinned={pinned[note.id] ?? false}
              onPinnedChange={(next) => setPinned((current) => ({ ...current, [note.id]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Add to cart ────────────────────────────────────────────────────────────────────────────────

function AddToCartDemo() {
  const [quantity, setQuantity] = useState(0);
  return (
    <div className="flex w-full max-w-60 flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Stoneware mug, sand</p>
        <p className="text-caption text-ink-muted">$24.00 · {quantity === 0 ? "In stock" : `${quantity} in your cart`}</p>
      </div>
      {/* Adding turns the button into a quantity stepper; taking the last one out turns it back. */}
      <AddToCart quantity={quantity} onQuantityChange={setQuantity} max={12} quantityLabel="Mugs in cart" />
    </div>
  );
}

// ─── Lock toggle ────────────────────────────────────────────────────────────────────────────────

function LockToggleDemo() {
  const [locked, setLocked] = useState(true);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2">
        <LockToggle locked={locked} onLockedChange={setLocked} label="Lock budget" lockedLabel="Budget locked" unlockedLabel="Budget unlocked" />
        <LockToggle showLabel={false} variant="ghost" defaultLocked={false} label="Lock aspect ratio" />
      </div>
      <p className="text-caption text-ink-muted">{locked ? "Only owners can edit the budget" : "Everyone on the team can edit"}</p>
    </div>
  );
}

// ─── Mute toggle ────────────────────────────────────────────────────────────────────────────────

function MuteToggleDemo() {
  const [muted, setMuted] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-full bg-panel py-1.5 pr-4 pl-1.5 shadow-resting">
      <MuteToggle muted={muted} onMutedChange={setMuted} aria-label="Mute preview" />
      <span className="text-body leading-5 text-ink">{muted ? "Preview muted" : "Preview sound on"}</span>
    </div>
  );
}

// ─── Resend button ──────────────────────────────────────────────────────────────────────────────

function ResendButtonDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Check your email</p>
        <p className="text-caption text-ink-muted">We sent a 6-digit code to maya@example.com.</p>
      </div>
      {/* Starts in its cooldown, as right after the first code went out. */}
      <ResendButton seconds={20} onResend={() => wait(800)} />
    </div>
  );
}

// ─── Back to top ────────────────────────────────────────────────────────────────────────────────

const CHANGELOG = [
  { version: "4.2", text: "Invoices can now be split into instalments, each with its own due date and reminder." },
  { version: "4.1", text: "The customer list loads twice as fast, and search now matches email addresses and notes." },
  { version: "4.0", text: "A new editor for quotes, with line-item templates, tax presets and a live preview." },
  { version: "3.9", text: "Payment links can be shared by QR code, and paid links close themselves automatically." },
  { version: "3.8", text: "Reports gained a cash-flow view, with exports to CSV and a weekly email digest." },
  { version: "3.7", text: "Two-factor sign-in, recovery codes and a list of active sessions you can sign out of." },
];

function BackToTopDemo() {
  const log = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-sm">
      {/* A scroll box needs a name and a tab stop so keyboard users can scroll it. */}
      <div ref={log} tabIndex={0} role="region" aria-label="Changelog" className="h-64 overflow-y-auto rounded-panel bg-panel p-4 pb-12 shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal">
        <p className="mb-3 text-caption text-ink-muted">Scroll down the changelog</p>
        {CHANGELOG.map((entry) => (
          <section key={entry.version} className="mb-6">
            <h3 className="text-body font-medium leading-5 text-ink">Version {entry.version}</h3>
            <p className="mt-1 text-body leading-6 text-ink-muted">{entry.text}</p>
          </section>
        ))}
      </div>
      {/* Not fixed: place it over its scroll box, or with `fixed right-6 bottom-6` for the page. */}
      <BackToTop target={log} threshold={120} className="absolute right-3 bottom-3" />
    </div>
  );
}

// ─── Click burst ────────────────────────────────────────────────────────────────────────────────

const TASKS = [
  { id: "t1", label: "Send the Q3 invoices" },
  { id: "t2", label: "Reply to Juniper Labs" },
  { id: "t3", label: "Book the team offsite" },
];

function ClickBurstDemo() {
  const [done, setDone] = useState<Record<string, boolean>>({ t2: true });
  return (
    <ul className="flex flex-col gap-3">
      {TASKS.map((task) => (
        <li key={task.id}>
          {/* Bursts when a task is checked, not when it is unchecked. */}
          <ClickBurst enabled={!done[task.id]}>
            <Checkbox label={task.label} checked={done[task.id] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [task.id]: next }))} />
          </ClickBurst>
        </li>
      ))}
    </ul>
  );
}

export const microActionsDemos: Demo[] = [
  {
    slug: "like-button",
    name: "Like button",
    category: "actions",
    origin: "ported",
    summary: "A heart toggle with an optional count that blooms its fill and throws sparks when liked.",
    keywords: ["heart button", "favorite", "favourite", "reaction", "like toggle", "love button", "social action"],
    render: () => <LikeButtonDemo />,
  },
  {
    slug: "bookmark-button",
    name: "Bookmark button",
    category: "actions",
    origin: "ported",
    summary: "A save toggle whose ribbon fills and stamps a check, with or without its Save and Saved words.",
    keywords: ["save button", "bookmark toggle", "read later", "save for later", "ribbon", "saved items"],
    render: () => <BookmarkButtonDemo />,
  },
  {
    slug: "upvote-button",
    name: "Upvote button",
    category: "actions",
    origin: "ported",
    summary: "A vote toggle with a count, stacked for launch lists or as a pill, that floats a +1 when pressed.",
    keywords: ["vote button", "upvote", "like count", "launch list", "product hunt style", "voting", "score"],
    render: () => <UpvoteButtonDemo />,
  },
  {
    slug: "follow-button",
    name: "Follow button",
    category: "actions",
    origin: "ported",
    summary: "A follow toggle that confirms with a check, reads Following, and offers Unfollow on hover.",
    keywords: ["subscribe button", "follow toggle", "connect", "add friend", "unfollow", "social profile"],
    render: () => <FollowButtonDemo />,
  },
  {
    slug: "clap-button",
    name: "Clap button",
    category: "actions",
    origin: "ported",
    summary: "Applause you can press or hold, with a running total, a bubble of your own claps and a per-person cap.",
    keywords: ["applause", "clap", "kudos", "medium style claps", "reaction counter", "hold to repeat"],
    render: () => <ClapButtonDemo />,
  },
  {
    slug: "share-button",
    name: "Share button",
    category: "actions",
    origin: "ported",
    summary: "A share button that fans out a few round options, like copy link or email, and confirms the one you pick.",
    keywords: ["share menu", "share sheet", "copy link", "radial menu", "fan menu", "speed dial", "social share"],
    render: () => <ShareButtonDemo />,
  },
  {
    slug: "send-button",
    name: "Send button",
    category: "actions",
    origin: "ported",
    summary: "A send button whose paper plane flies off while the message sends, then lands a check with Sent.",
    keywords: ["submit button", "send message", "paper plane", "async button", "loading button", "chat send"],
    render: () => <SendButtonDemo />,
  },
  {
    slug: "download-button",
    name: "Download button",
    category: "actions",
    origin: "ported",
    summary: "A download button that fills with real progress and its percentage, then settles on Downloaded.",
    keywords: ["progress button", "file download", "export button", "loading button", "percentage", "save file"],
    render: () => <DownloadButtonDemo />,
  },
  {
    slug: "refresh-button",
    name: "Refresh button",
    category: "actions",
    origin: "ported",
    summary: "A refresh button whose arrows wind up, spin while the reload runs and coast to a stop on Updated.",
    keywords: ["reload button", "sync button", "refetch", "spinner button", "update data", "retry"],
    render: () => <RefreshButtonDemo />,
  },
  {
    slug: "pin-button",
    name: "Pin button",
    category: "actions",
    origin: "ported",
    summary: "A pin toggle whose pin lifts and drops into place, for keeping a note, chat or item at the top.",
    keywords: ["pin to top", "sticky", "keep on top", "favourite", "pushpin", "pin toggle"],
    render: () => <PinButtonDemo />,
  },
  {
    slug: "add-to-cart",
    name: "Add to cart",
    category: "actions",
    origin: "ported",
    summary: "An add-to-cart button that morphs into a quantity stepper once the item is in the cart.",
    keywords: ["buy button", "shopping cart", "add to bag", "quantity stepper", "basket", "ecommerce"],
    render: () => <AddToCartDemo />,
  },
  {
    slug: "lock-toggle",
    name: "Lock toggle",
    category: "actions",
    origin: "ported",
    summary: "A lock toggle whose shackle lifts and swings open, for locking a record, layer or setting.",
    keywords: ["padlock", "lock button", "unlock", "read only", "protect", "freeze", "aspect ratio lock"],
    render: () => <LockToggleDemo />,
  },
  {
    slug: "mute-toggle",
    name: "Mute toggle",
    category: "actions",
    origin: "ported",
    summary: "A round speaker toggle whose sound waves fold away under a slash when muted.",
    keywords: ["sound toggle", "volume button", "mute button", "audio on off", "speaker", "unmute"],
    render: () => <MuteToggleDemo />,
  },
  {
    slug: "resend-button",
    name: "Resend button",
    category: "actions",
    origin: "ported",
    summary: "A resend-code button with its own countdown that charges up, then sends and starts over.",
    keywords: ["resend code", "resend email", "cooldown button", "countdown", "verification code", "otp resend", "rate limit"],
    render: () => <ResendButtonDemo />,
  },
  {
    slug: "back-to-top",
    name: "Back to top",
    category: "actions",
    origin: "ported",
    summary: "A round scroll-to-top button with a progress ring that shows once the reader is partway down.",
    keywords: ["scroll to top", "go to top", "scroll progress", "reading progress", "jump to top", "floating button"],
    span: "wide",
    render: () => <BackToTopDemo />,
  },
  {
    slug: "click-burst",
    name: "Click burst",
    category: "effects",
    origin: "ported",
    summary: "Wraps any control and throws a small burst of stars and dots from where it was clicked.",
    keywords: ["sparkle", "particle burst", "celebration", "delight", "pop effect", "click effect", "confetti pop"],
    render: () => <ClickBurstDemo />,
  },
];
