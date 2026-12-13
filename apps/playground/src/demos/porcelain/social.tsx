import {
  Button,
  CommentThread,
  MessageStatus,
  NotificationCenter,
  NotificationStack,
  Poll,
  ReactionPicker,
  Reactions,
  TaskCheck,
  UserMenu,
  type CommentThreadAuthor,
  type CommentThreadComment,
  type MessageStatusValue,
  type NotificationCenterItem,
  type NotificationStackItem,
  type PollOption,
  type ReactionsEntry,
  type UserMenuItem,
} from "@kiln/ui/porcelain";
import { CalendarClock, CreditCard, GitPullRequest, Keyboard, MessageSquare, Settings, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import type { Demo } from "../types";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Reactions ──────────────────────────────────────────────────────────────────────────────────

const LAUNCH_REACTIONS: ReactionsEntry[] = [
  { id: "party", count: 12, reacted: false },
  { id: "love", count: 5, reacted: true },
  { id: "fire", count: 3, reacted: false },
];

function ReactionsDemo() {
  const [reactions, setReactions] = useState(LAUNCH_REACTIONS);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Release 4.2 is live</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">Offline drafts, faster search and a new export dialog. Thanks to everyone who tested the beta.</p>
      </div>
      <Reactions value={reactions} onValueChange={setReactions} aria-label="Reactions to Release 4.2" />
    </article>
  );
}

// ─── Reaction picker ────────────────────────────────────────────────────────────────────────────

function ReactionPickerDemo() {
  const [reaction, setReaction] = useState<string | null>(null);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">Our studio moves to the riverside building on Monday. Coffee is on us all week.</p>
      <div className="flex items-center justify-between gap-3">
        {/* `count` is everyone else's reactions; the viewer's own is added on top. */}
        <ReactionPicker value={reaction} onValueChange={setReaction} count={86} describeCount={(n) => `${n} reactions`} />
        <span className="text-caption leading-4 text-ink-muted">14 comments</span>
      </div>
    </article>
  );
}

// ─── Poll ───────────────────────────────────────────────────────────────────────────────────────

const OFFSITE_OPTIONS: PollOption[] = [
  { id: "lisbon", label: "Lisbon", votes: 18 },
  { id: "kyoto", label: "Kyoto", votes: 11 },
  { id: "oaxaca", label: "Oaxaca", votes: 7 },
  { id: "tromso", label: "Tromsø", votes: 4 },
];

function PollDemo() {
  const [vote, setVote] = useState<string | null>(null);
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <Poll question="Where should the spring offsite be?" caption="Closes Friday" options={OFFSITE_OPTIONS} value={vote} onValueChange={setVote} />
    </div>
  );
}

// ─── Task check ─────────────────────────────────────────────────────────────────────────────────

const LAUNCH_TASKS = [
  { id: "t1", label: "Write the release notes", detail: "Due today", done: true },
  { id: "t2", label: "Record the walkthrough video", detail: "Ana is editing the second cut" },
  { id: "t3", label: "Schedule the announcement email", detail: "Tuesday, 9:00" },
];

function TaskCheckDemo() {
  const [done, setDone] = useState<Record<string, boolean>>(Object.fromEntries(LAUNCH_TASKS.map((task) => [task.id, Boolean(task.done)])));
  const left = LAUNCH_TASKS.filter((task) => !done[task.id]).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-body font-medium leading-5 text-ink">Launch checklist</p>
        <span className="text-caption leading-4 tabular-nums text-ink-muted">{left === 0 ? "All done" : `${left} left`}</span>
      </div>
      <div className="flex flex-col gap-1">
        {LAUNCH_TASKS.map((task) => (
          <TaskCheck key={task.id} checked={done[task.id] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [task.id]: next }))} description={task.detail}>
            {task.label}
          </TaskCheck>
        ))}
      </div>
    </div>
  );
}

// ─── Message status ─────────────────────────────────────────────────────────────────────────────

const STEPS: MessageStatusValue[] = ["sending", "sent", "delivered", "read"];

function MessageStatusDemo() {
  const [step, setStep] = useState(0);
  // The message moves along on its own, as it would with a real chat backend.
  useEffect(() => {
    if (step >= STEPS.length - 1) return;
    const id = setTimeout(() => setStep((current) => current + 1), 1200);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex flex-col items-end gap-1">
        <p className="max-w-[85%] rounded-panel bg-inset px-3.5 py-2 text-body leading-5 text-ink">Running ten minutes late, save me a seat by the window?</p>
        <div className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          <span>9:41</span>
          <MessageStatus status={STEPS[step]!} showLabel />
        </div>
      </div>
      <Button size="sm" variant="ghost" className="self-start" onClick={() => setStep(0)}>
        Send again
      </Button>
    </div>
  );
}

// ─── Notification stack ─────────────────────────────────────────────────────────────────────────

const STACK_ITEMS: NotificationStackItem[] = [
  { id: "n1", title: "Priya approved your pull request", description: "Checkout: keep the cart when signing in", trailing: "2m", icon: <GitPullRequest /> },
  { id: "n2", title: "Design review moved to 3:30", description: "Room 4B, with the onboarding team", trailing: "18m", icon: <CalendarClock /> },
  { id: "n3", title: "Tomás replied in #launch", description: "Copy for the pricing page is ready", trailing: "1h", icon: <MessageSquare /> },
  { id: "n4", title: "Invoice INV-2042 was paid", description: "Fernhill Bakery, $480.00", trailing: "3h", icon: <CreditCard /> },
];

function NotificationStackDemo() {
  return (
    // The stack fans upward from where it sits, so it rests at the bottom with room above for the open list.
    <div className="flex min-h-76 w-full max-w-sm items-end justify-center py-2">
      <NotificationStack items={STACK_ITEMS} className="w-full" />
    </div>
  );
}

// ─── Notification center ────────────────────────────────────────────────────────────────────────

const INBOX: NotificationCenterItem[] = [
  { id: "i1", title: "Maya Chen mentioned you", description: "Can you check the empty state copy before Friday?", time: "4m", actor: { name: "Maya Chen" } },
  { id: "i2", title: "Export finished", description: "contacts-december.csv is ready to download.", time: "22m", tone: "success" },
  { id: "i3", title: "Card expires soon", description: "Update the card ending 4242 to keep your plan.", time: "1h", tone: "warning" },
  { id: "i4", title: "Jon Park shared a doc", description: "Q1 hiring plan, design team", time: "Yesterday", actor: { name: "Jon Park" }, read: true },
];

function NotificationCenterDemo() {
  const [items, setItems] = useState(INBOX);
  return (
    <div className="flex w-full items-center justify-between rounded-panel bg-panel px-4 py-3 shadow-resting">
      <span className="text-body font-medium leading-5 text-ink">Acme workspace</span>
      <NotificationCenter notifications={items} onNotificationsChange={setItems} />
    </div>
  );
}

// ─── Comment thread ─────────────────────────────────────────────────────────────────────────────

const ME: CommentThreadAuthor = { id: "u-ana", name: "Ana Ruiz" };
const PEOPLE: CommentThreadAuthor[] = [ME, { id: "u-sam", name: "Sam Ortiz" }, { id: "u-lee", name: "Lee Moreau" }];
const THREAD: CommentThreadComment[] = [
  {
    id: "c1",
    author: PEOPLE[1]!,
    body: "Should the headline promise “minutes” or keep it vague? @Ana Ruiz you ran the last test.",
    createdAt: "2h",
    reactions: [{ id: "like", users: ["u-lee"] }],
    replies: [
      { id: "c2", author: ME, body: "Minutes tested better, but only with the number in it: “Set up in 5 minutes”.", createdAt: "1h", reactions: [{ id: "love", users: ["u-sam", "u-lee"] }] },
      { id: "c3", author: PEOPLE[2]!, body: "Agreed. I can swap it in the hero today.", createdAt: "45m" },
    ],
  },
];

function CommentThreadDemo() {
  const [comments, setComments] = useState(THREAD);
  const [resolved, setResolved] = useState(false);
  return (
    <CommentThread
      title="Hero headline"
      currentUser={ME}
      people={PEOPLE}
      comments={comments}
      onCommentsChange={setComments}
      resolved={resolved}
      onResolvedChange={setResolved}
      className="max-w-lg"
    />
  );
}

// ─── User menu ──────────────────────────────────────────────────────────────────────────────────

const ACCOUNT_ITEMS: UserMenuItem[] = [
  { label: "Profile", icon: <UserRound />, keys: ["⌘", "P"] },
  { label: "Settings", icon: <Settings />, keys: ["⌘", ","] },
  { label: "Keyboard shortcuts", icon: <Keyboard />, keys: ["?"] },
];

function UserMenuDemo() {
  const [status, setStatus] = useState<"available" | "busy" | "away">("available");
  return (
    <div className="flex w-full items-center justify-between rounded-panel bg-panel py-2 pl-4 pr-2 shadow-resting">
      <span className="text-body font-medium leading-5 text-ink">Northwind</span>
      <UserMenu
        user={{ name: "Ana Ruiz", email: "ana@northwind.app", plan: "Team" }}
        status={status}
        onStatusChange={setStatus}
        items={ACCOUNT_ITEMS}
        onSignOut={() => wait(1200)}
        signOutKeys={["⇧", "⌘", "Q"]}
        showName
      />
    </div>
  );
}

export const socialDemos: Demo[] = [
  {
    slug: "reactions",
    name: "Reactions",
    category: "feedback",
    origin: "ported",
    summary: "A row of reaction pills with counts under a post or comment, plus a button that opens a picker to add one.",
    keywords: ["emoji reactions", "reaction bar", "slack reactions", "github reactions", "likes", "react to message", "social"],
    render: () => <ReactionsDemo />,
  },
  {
    slug: "reaction-picker",
    name: "Reaction picker",
    category: "feedback",
    origin: "ported",
    summary: "One reaction button that opens a tray of choices and flies the picked one back into the button, Facebook style.",
    keywords: ["like button", "react", "emoji picker", "facebook reactions", "reaction tray", "love haha", "social"],
    render: () => <ReactionPickerDemo />,
  },
  {
    slug: "poll",
    name: "Poll",
    category: "choice",
    origin: "ported",
    summary: "A question with options to vote on that turns into result bars with percentages once you vote.",
    keywords: ["vote", "survey", "poll results", "quick poll", "voting", "twitter poll", "social"],
    render: () => <PollDemo />,
  },
  {
    slug: "task-check",
    name: "Task check",
    category: "choice",
    origin: "ported",
    summary: "A round to-do checkbox whose label is struck through with a drawn line when the task is done.",
    keywords: ["todo", "to-do item", "checklist", "task list", "strikethrough", "complete task", "checkbox"],
    render: () => <TaskCheckDemo />,
  },
  {
    slug: "message-status",
    name: "Message status",
    category: "ai-chat",
    origin: "ported",
    summary: "The ticks under a chat message that go from sending to sent, delivered and read, with an optional word.",
    keywords: ["read receipt", "delivery status", "double tick", "seen", "message ticks", "whatsapp ticks", "chat"],
    render: () => <MessageStatusDemo />,
  },
  {
    slug: "notification-stack",
    name: "Notification stack",
    category: "feedback",
    origin: "ported",
    summary: "Recent notifications stacked like cards that fan out into a list on hover or tap, with an optional View all link.",
    keywords: ["stacked notifications", "notification cards", "ios notifications", "activity stack", "alerts", "inbox preview"],
    span: "wide",
    render: () => <NotificationStackDemo />,
  },
  {
    slug: "notification-center",
    name: "Notification center",
    category: "feedback",
    origin: "ported",
    summary: "A bell with an unread count that opens an inbox of updates with All and Unread views, mark read and dismiss.",
    keywords: ["inbox", "notifications panel", "bell menu", "activity feed", "unread", "mark all read", "alerts"],
    span: "wide",
    render: () => <NotificationCenterDemo />,
  },
  {
    slug: "comment-thread",
    name: "Comment thread",
    category: "data-display",
    origin: "ported",
    summary: "A threaded discussion with nested replies, reactions, mentions, edit and delete, that folds away when resolved.",
    keywords: ["comments", "discussion", "replies", "review thread", "figma comments", "mentions", "conversation", "social"],
    span: "wide",
    render: () => <CommentThreadDemo />,
  },
  {
    slug: "user-menu",
    name: "User menu",
    category: "navigation",
    origin: "ported",
    summary: "The account menu behind a person's photo, with their status, theme switch, shortcuts and sign out.",
    keywords: ["account menu", "profile menu", "avatar dropdown", "user dropdown", "sign out", "presence status", "top bar"],
    span: "wide",
    render: () => <UserMenuDemo />,
  },
];
