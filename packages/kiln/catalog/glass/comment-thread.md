# Comment thread

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A threaded discussion with nested replies, reactions, mentions, edit and delete, that folds away when resolved.

```tsx
import { CommentThread } from "@kilnui/react/glass";
```

Search words: comments, discussion, replies, review thread, figma comments, mentions, conversation, social.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { CommentThread, type CommentThreadAuthor, type CommentThreadComment } from "@kilnui/react/glass";
import { useState } from "react";

// ─── Comment thread: notes on a plant label before it goes to print ────────────────────────────
const ME: CommentThreadAuthor = { id: "u-odile", name: "Odile Marchetti" };

const PEOPLE: CommentThreadAuthor[] = [ME, { id: "u-jun", name: "Jun Matsuda" }, { id: "u-saoirse", name: "Saoirse Byrne" }];

const THREAD: CommentThreadComment[] = [
  {
    id: "c1",
    author: PEOPLE[1]!,
    body: "The label says “full sun”, but ours flowered best on the north bed. @Odile Marchetti should it say sun or part shade?",
    createdAt: "2h",
    reactions: [{ id: "like", users: ["u-saoirse"] }],
    replies: [
      { id: "c2", author: ME, body: "Sun or part shade. It sulks in deep shade, but afternoon shade is fine.", createdAt: "1h", reactions: [{ id: "love", users: ["u-jun", "u-saoirse"] }] },
      { id: "c3", author: PEOPLE[2]!, body: "Changed. I’ll print the 9 cm labels this afternoon.", createdAt: "45m" },
    ],
  },
];

export default function CommentThreadDemo() {
  const [comments, setComments] = useState(THREAD);
  const [resolved, setResolved] = useState(false);
  return (
    <CommentThread
      title="Label: Geranium ‘Rozanne’"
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
```

## API

### CommentThread

A threaded discussion: replies nest under their comment on a rail and collapse to a row of faces, each comment takes
reactions, authors edit and delete their own comments in place, the composer completes @mentions, and resolving folds
the thread into one summary row that reopens it.

`CommentThread(props: CommentThreadProps)`. Defaults: `defaultComments = []`, `defaultResolved = false`, `headingLevel = 3`, `reactions = REACTION_PICKER_OPTIONS`, `placeholder = "Reply, or @mention someone"`, `maxDepth = 2`, `nowLabel = "Just now"`, `className = ""`.

```ts
export interface CommentThreadProps extends Omit<ComponentProps<"section">, "children" | "title" | "defaultValue" | "onChange"> {
  /** The comments, oldest first, for controlled use. */
  comments?: CommentThreadComment[];
  /** The starting comments when uncontrolled. */
  defaultComments?: CommentThreadComment[];
  /** Called with the whole next tree and what changed, e.g. `(next, event) => sync(event)`. */
  onCommentsChange?: (next: CommentThreadComment[], event: CommentThreadEvent) => void;
  /** The person writing; they can edit and delete their own comments. */
  currentUser: CommentThreadAuthor;
  /** People offered after "@". Defaults to everyone in the thread. */
  people?: CommentThreadAuthor[];
  /** Controlled resolved state: the thread folds into one summary row. */
  resolved?: boolean;
  /** Starts resolved, uncontrolled. */
  defaultResolved?: boolean;
  /** Called when the thread is resolved or reopened. */
  onResolvedChange?: (resolved: boolean) => void;
  /** What the thread is about, shown as its heading, e.g. "Hero headline". */
  title?: ReactNode;
  /** The heading's level, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
  /** Reactions the picker offers. Defaults to Reaction picker's like, love, haha, fire and party. */
  reactions?: ReactionPickerOption[];
  /** The composer's placeholder, which also names it. */
  placeholder?: string;
  /** Replies deeper than this attach to the deepest allowed parent. */
  maxDepth?: number;
  /** The time shown on comments written now, e.g. "Just now". */
  nowLabel?: string;
  /** Words for other languages; leave out a key to keep its English default. */
  labels?: CommentThreadLabels;
}
```

### Types

```ts
export interface CommentThreadAuthor {
  /** Unique key, e.g. "u-maya". */
  id: string;
  /** Full name, shown and used for @mentions, e.g. "Maya Chen". */
  name: string;
  /** Square photo URL; initials show without one. */
  avatar?: string;
}

export interface CommentThreadReaction {
  /** The reaction option's id, e.g. "love". */
  id: string;
  /** Ids of everyone who chose it, e.g. ["u-maya", "u-sam"]. */
  users: string[];
}

export interface CommentThreadComment {
  /** Unique key, e.g. "c-12". */
  id: string;
  /** Who wrote it. */
  author: CommentThreadAuthor;
  /** Plain text; "@Full Name" mentions of known people are highlighted, e.g. "Looks good, @Sam Ortiz". */
  body: string;
  /** When, as people read it, e.g. "2h" or "Sep 18". */
  createdAt: string;
  /** Shows "edited" after the time. */
  edited?: boolean;
  /** A deleted comment that still has replies keeps its place as a quiet placeholder. */
  deleted?: boolean;
  /** Reactions so far, in the order they were first added. */
  reactions?: CommentThreadReaction[];
  /** Replies, nested under this comment. */
  replies?: CommentThreadComment[];
}

/** What changed, for syncing to a server; `onCommentsChange` also gets the whole next tree. */
export type CommentThreadEvent =
  | { type: "reply"; comment: CommentThreadComment; parentId: string | null }
  | { type: "edit"; id: string; body: string }
  | { type: "delete"; id: string }
  | { type: "react"; id: string; reaction: string; added: boolean };

/** Every word the thread shows or announces; words with a count or a name are functions, for other plural rules. */
export interface CommentThreadLabels {
  /** Names the whole thread. */
  thread?: string;
  /** e.g. "3 comments". */
  commentCount?: (count: number) => string;
  /** e.g. "2 people". */
  peopleCount?: (count: number) => string;
  resolve?: string;
  /** The title of the resolved summary. */
  resolved?: string;
  reopen?: string;
  /** Shown when there are no comments. */
  empty?: string;
  reply?: string;
  edit?: string;
  delete?: string;
  cancel?: string;
  send?: string;
  /** Saves an edit. */
  save?: string;
  /** Names the edit field. */
  editComment?: string;
  /** After the time of an edited comment. */
  edited?: string;
  deleteConfirm?: string;
  /** The text of a deleted comment that still has replies. */
  deletedText?: string;
  /** e.g. "Replying to Maya Chen"; the name inside it is highlighted. */
  replyingTo?: (name: string) => string;
  cancelReply?: string;
  showReplies?: (count: number) => string;
  hideReplies?: string;
  addReaction?: string;
  /** Names a comment's reaction bar, e.g. "Reactions to Maya Chen's comment". */
  reactionsTo?: (name: string) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/comment-thread. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/comment-thread.tsx`.
