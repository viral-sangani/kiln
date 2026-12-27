"use client";

import { useState } from "react";
import { Avatar, Button } from "@kiln/ui/porcelain";
import { SwipeActions, SwipeActionsRow, type SwipeActionsAction } from "@kiln/ui/porcelain";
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
