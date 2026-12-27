"use client";

import { IconButton } from "@kiln/ui/porcelain";
import { useRef, useState } from "react";
import {
  MentionInput,
  mentionInputSerialize,
  type MentionInputActions,
  type MentionInputChannel,
  type MentionInputPerson,
  type MentionInputValue,
} from "@kiln/ui/porcelain";
import { AtSign } from "lucide-react";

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

export default function MentionInputDemo() {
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
