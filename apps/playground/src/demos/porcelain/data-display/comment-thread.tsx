"use client";

import { CommentThread, type CommentThreadAuthor, type CommentThreadComment } from "@kiln/ui/porcelain";
import { useState } from "react";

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

export default function CommentThreadDemo() {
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
