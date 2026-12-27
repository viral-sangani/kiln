"use client";

import { CommentThread, type CommentThreadAuthor, type CommentThreadComment } from "@kilnui/react/porcelain";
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
