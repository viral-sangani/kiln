# Swipe actions

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A list whose rows slide sideways to reveal actions such as archive and delete, with a menu for keyboards.

```tsx
import { SwipeActions, SwipeActionsRow } from "@kiln/ui/glass";
```

Search words: swipeable list, swipe to delete, swipe row, inbox actions, leading trailing actions, mail list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Avatar, Button } from "@kiln/ui/glass";
import { SwipeActions, SwipeActionsRow, type SwipeActionsAction } from "@kiln/ui/glass";
import { Archive, Mail, MailOpen, Trash2 } from "lucide-react";

/* Swipe actions: the nursery's inbox. Swipe a row left to archive or delete it, right to mark it read; keys use its menu. */
const INBOX = [
  { id: "msg-1", from: "Beatriz Nogueira", subject: "Is the ‘Rozanne’ geranium back in stock?", preview: "I’d like six for a shady bank, and can collect on Saturday.", time: "9:41" },
  { id: "msg-2", from: "Seed library", subject: "3 packets due back this week", preview: "Tongues of Fire and Ojo de Cabra beans, lent in February.", time: "8:15" },
  { id: "msg-3", from: "Callum Fraser", subject: "Re: hedging for the school garden", preview: "Forty hornbeam is perfect. Can you deliver before half term?", time: "Tue" },
  { id: "msg-4", from: "Anouk de Vries", subject: "Photos of the foxgloves you sold me", preview: "Two metres tall and the bees won’t leave them alone.", time: "Mon" },
];

export default function SwipeActionsDemo() {
  const [messages, setMessages] = useState(INBOX);
  const [unread, setUnread] = useState<string[]>(["msg-1", "msg-3"]);
  const [last, setLast] = useState<{ verb: string; message: (typeof INBOX)[number]; at: number } | null>(null);

  const remove = (message: (typeof INBOX)[number], verb: string) => {
    setLast({ verb, message, at: messages.indexOf(message) });
    setMessages((list) => list.filter((m) => m.id !== message.id));
  };
  const undo = () => {
    if (!last) return;
    setMessages((list) => [...list.slice(0, last.at), last.message, ...list.slice(last.at)]);
    setLast(null);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SwipeActions aria-label="Nursery inbox">
        {messages.map((message) => {
          const isUnread = unread.includes(message.id);
          const leading: SwipeActionsAction[] = [
            {
              id: "read",
              label: isUnread ? "Mark read" : "Mark unread",
              icon: isUnread ? <MailOpen /> : <Mail />,
              tone: "accent",
              keepRow: true,
              onSelect: () => setUnread((ids) => (isUnread ? ids.filter((id) => id !== message.id) : [...ids, message.id])),
            },
          ];
          const trailing: SwipeActionsAction[] = [
            { id: "archive", label: "Archive", icon: <Archive />, tone: "success", onSelect: () => remove(message, "Archived") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => remove(message, "Deleted") },
          ];
          return (
            <SwipeActionsRow key={message.id} value={message.id} label={message.subject} leading={leading} trailing={trailing}>
              <div className="flex items-start gap-3 px-4 py-3">
                <Avatar name={message.from} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className={`min-w-0 flex-1 truncate text-body ${isUnread ? "font-semibold text-ink" : "text-ink-muted"}`}>{message.from}</p>
                    <span className="shrink-0 text-caption text-ink-faint">{message.time}</span>
                  </div>
                  <p className={`truncate text-body ${isUnread ? "font-medium text-ink" : "text-ink-muted"}`}>{message.subject}</p>
                  <p className="truncate text-label text-ink-muted">{message.preview}</p>
                </div>
              </div>
            </SwipeActionsRow>
          );
        })}
      </SwipeActions>
      <div className="flex min-h-8 items-center justify-between gap-3 px-1" aria-live="polite">
        {last ? (
          <>
            <span className="truncate text-label text-ink-muted">
              {last.verb} “{last.message.subject}”
            </span>
            <Button size="xs" variant="ghost" onClick={undo}>
              Undo
            </Button>
          </>
        ) : messages.length === 0 ? (
          <span className="text-label text-ink-muted">You're all caught up.</span>
        ) : null}
      </div>
    </div>
  );
}
```

## API

### SwipeActions

A list whose rows reveal actions on a sideways swipe, as a mail inbox does. Only one row stays open; a press
elsewhere or Escape puts it away. Every row also has a More actions menu with the same actions, so keyboard and
screen reader users never need the gesture.

`SwipeActions(props: SwipeActionsProps)`. Defaults: `defaultValue = null`, `className = ""`.

```ts
export interface SwipeActionsProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** Names the list for screen readers, e.g. "Inbox". */
  "aria-label": string;
  /** The rows: `<SwipeActionsRow>` elements, each with a stable `key` so a removed row can animate out. */
  children: ReactNode;
  /** The open row, or null when every row is closed, when you control it. */
  value?: SwipeActionsValue | null;
  /** The row open at first when uncontrolled. Default: none. */
  defaultValue?: SwipeActionsValue | null;
  /** Called when a row opens (with its value and side) or closes (with null). */
  onValueChange?: (value: SwipeActionsValue | null) => void;
}
```

### SwipeActionsRow

One row. `leading` actions hide under the left edge and `trailing` under the right.

`SwipeActionsRow(props: SwipeActionsRowProps)`. Defaults: `leading = []`, `trailing = []`, `fullSwipe = true`, `disabled = false`, `className = ""`.

```ts
export interface SwipeActionsRowProps extends NativeRow {
  /** Identifies the row in the list's `value`, e.g. the message id "msg-12". Defaults to a generated id. */
  value?: string;
  /** Names the row in its menu button, e.g. the message subject "Invoice #1042". */
  label: string;
  /** Actions under the left edge, revealed by swiping right. The first one commits on a full swipe. */
  leading?: SwipeActionsAction[];
  /** Actions under the right edge, revealed by swiping left. The last one commits on a full swipe. */
  trailing?: SwipeActionsAction[];
  /** A long swipe commits the outermost action without a tap. On by default. */
  fullSwipe?: boolean;
  /** Turns off the swipe and the menu, and dims the row. */
  disabled?: boolean;
  /** The row's content: an avatar, a subject line and a preview, say. */
  children: ReactNode;
  /** The menu's words; `{label}` is the row's label. */
  labels?: Partial<typeof swipeActionsLabels>;
}
```

### Also exported

```ts
/** The row menu's own words, in English. */
const swipeActionsLabels = {
  menu: "Actions for {label}",
  more: "More actions for {label}",
}
```

### Types

```ts
export type SwipeActionsTone = "neutral" | "accent" | "success" | "warning" | "danger";

export type SwipeActionsSide = "leading" | "trailing";

export interface SwipeActionsAction {
  /** Unique within its row, e.g. "archive". */
  id: string;
  /** Names the action under its icon and in the More actions menu, e.g. "Archive". Name a destructive result plainly. */
  label: string;
  /** A 20 px glyph, e.g. `<Archive />`. */
  icon: ReactNode;
  /** The fill behind it while revealed: neutral grey, accent, success, warning or danger. */
  tone?: SwipeActionsTone;
  /** Runs on a full swipe, a tap on the revealed action, or a pick from the menu. Remove the item here unless `keepRow`. */
  onSelect: () => void;
  /** The row springs home after the action instead of sliding away, for actions such as Mark as unread. */
  keepRow?: boolean;
  /** Greys the action out in the menu and ignores taps on it. */
  disabled?: boolean;
}

/** The open row and the side whose actions show. */
export interface SwipeActionsValue {
  /** The open row's `value`, e.g. "msg-12". */
  row: string;
  /** Leading actions sit under the left edge, trailing under the right. */
  side: SwipeActionsSide;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/swipe-actions. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/swipe-actions.tsx`.
