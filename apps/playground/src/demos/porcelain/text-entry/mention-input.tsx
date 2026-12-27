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
  { id: "u-theo", name: "Theo Marchetti", role: "Head mechanic" },
  { id: "u-amara", name: "Amara Obi", role: "Wheel builder" },
  { id: "u-yuki", name: "Yuki Sato", role: "E-bike technician" },
  { id: "u-noor", name: "Noor Haddad", role: "Front counter" },
  { id: "u-oskar", name: "Oskar Lind", role: "Parts and orders" },
];

const CHANNELS: MentionInputChannel[] = [
  { id: "c-workshop", name: "workshop", description: "Bikes on the stands", members: 6 },
  { id: "c-parts", name: "parts-orders", description: "Supplier orders and stock", members: 4 },
  { id: "c-counter", name: "front-counter", description: "Drop-offs and pickups", members: 5 },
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
