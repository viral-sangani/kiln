"use client";

import { useEffect, useRef, useState } from "react";
import { KilnLogo } from "../../playground/src/gallery/KilnLogo";
import { age, useNow } from "./time";
import { ArrowUp } from "lucide-react";
import { Button, IconButton, Textarea, CommentThread, toast } from "@kilnui/react/porcelain";
import { api, report } from "./client";
import type { Project, Thread } from "./model";

type Props = {
  project: Project;
  layout: number;
  region: string;
  thread?: Thread;
  person: { id: string; name: string };
  assistant?: string;
  focusComposer?: boolean;
  save: (patch: Partial<Thread>) => Promise<boolean>;
};

// Keep the composer mounted across workspace polls, including while a model is answering.
export function Discussion({ project, layout, region, thread, person, assistant, focusComposer, save }: Props) {
  const [state, set] = useState<{ id: string; error?: string }>();
  const [draft, type] = useState("");
  const [saving, sending] = useState(false);
  const now = useNow();
  const tip = useRef<HTMLDivElement>(null);
  const last = thread?.comments.at(-1);
  const pending = last && !last.deleted && last.author.id === person.id && !thread?.resolved;
  useEffect(() => {
    const panel =
      tip.current?.closest<HTMLElement>("[data-thread]")?.querySelector<HTMLElement>("[data-messages]") ??
      tip.current?.closest<HTMLElement>("[data-thread]");
    if (!last || !panel) return;
    const timer = setTimeout(() => {
      panel.scrollTop = panel.scrollHeight;
    }, 240);
    return () => clearTimeout(timer);
  }, [last?.id]);
  const ask = async (id: string) => {
    set({ id });
    try {
      await api("boards/" + project.key + "/answer", { layout, region, commentId: id });
    } catch (error) {
      set((prev) =>
        prev?.id === id
          ? { id, error: error instanceof Error ? error.message : "Could not request a reply." }
          : prev,
      );
    }
  };
  const resume = async () => {
    try {
      await navigator.clipboard.writeText(
        "Read kiln_board for " +
          project.key +
          ". Reply to comment " +
          last?.id +
          " in region " +
          region +
          " with kiln_reply using the matching review.questions entry and latest seq. Continue the conversation there via kiln_wait_for_review.",
      );
      toast.success("Copied a prompt for your project agent.");
    } catch (error) {
      report(error);
    }
  };
  const busy = saving || (state && state.id === last?.id && !state.error);
  async function send() {
    if (!draft.trim() || saving) return;
    sending(true);
    const comment = {
      id: crypto.randomUUID(),
      author: person,
      body: draft.trim(),
      createdAt: new Date().toISOString(),
    };
    if (await save({ comments: [...(thread?.comments ?? []), comment], resolved: false })) {
      type("");
      if (assistant) void ask(comment.id);
    }
    sending(false);
  }
  const relative = (value: string) => (Number.isFinite(Date.parse(value)) ? age(Date.parse(value), now) : value);
  return (
    <>
      {project.explanation ? (
        <>
          {last && (
            <div
              data-messages=""
              tabIndex={0}
              role="region"
              aria-label="Conversation history"
              className="scroll flex min-h-0 flex-col gap-3 overflow-auto rounded-key py-1 focus-visible:outline-2 focus-visible:outline-signal"
            >
              {thread?.comments
                .filter((c) => !c.deleted)
                .map((c) => (
                  <div key={c.id} className="flex items-start gap-2">
                    {c.author.id.startsWith("agent-") ? (
                      <KilnLogo className="size-6 shrink-0" />
                    ) : (
                      <span className="studio-avatar grid size-6! shrink-0 place-items-center rounded-full text-caption font-semibold">
                        {Array.from(c.author.name)[0]}
                      </span>
                    )}
                    <div className="min-w-0 text-body">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <b className="wrap-anywhere font-semibold">
                          {c.author.id === person.id ? "You" : c.author.name}
                        </b>
                        <span className="text-caption text-ink-muted">{relative(c.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 leading-5 whitespace-pre-wrap wrap-anywhere">{c.body}</p>
                    </div>
                  </div>
                ))}
            </div>
          )}
          {thread?.resolved ? (
            <Button variant="secondary" onClick={() => void save({ resolved: false })}>
              Reopen conversation
            </Button>
          ) : (
            <div className="flex shrink-0 items-end gap-2">
              <Textarea
                autoFocus={focusComposer}
                className="min-w-0 flex-1"
                size="sm"
                minRows={1}
                maxRows={4}
                counter={false}
                maxLength={6000}
                aria-label={last ? "Ask a follow-up" : "Ask a question"}
                placeholder={last ? "Ask a follow-up…" : "Ask a question…"}
                value={draft}
                onValueChange={type}
                readOnly={saving}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <IconButton
                aria-label="Send"
                title="Send"
                shape="square"
                disabled={saving || !draft.trim()}
                onClick={send}
              >
                <ArrowUp />
              </IconButton>
            </div>
          )}
        </>
      ) : (
        <CommentThread
          className="shadow-none!"
          currentUser={person}
          comments={thread?.comments.map((c) => ({ ...c, createdAt: relative(c.createdAt) })) ?? []}
          resolved={thread?.resolved ?? false}
          title=""
          placeholder={last ? "Reply…" : "Add a comment…"}
          labels={{ empty: "" }}
          maxDepth={0}
          onResolvedChange={(resolved) => void save({ resolved })}
          onCommentsChange={async (comments, event) => {
            const ok = await save({
              comments: comments.map((c) => ({
                ...c,
                createdAt: thread?.comments.find((old) => old.id === c.id)?.createdAt ?? new Date().toISOString(),
              })),
            });
            if (ok && assistant && event.type === "reply") void ask(event.comment.id);
          }}
        />
      )}
      <div
        ref={tip}
        role="status"
        className="flex shrink-0 flex-wrap items-center gap-1 px-1 text-caption text-ink-muted has-[.sr-only]:absolute"
      >
        {pending ? (
          assistant ? (
            busy ? (
              "Answering…"
            ) : (
              <>
                <span>{state?.id === last.id ? state.error : "Question saved"}</span>
                <Button size="xs" variant="ghost" onClick={() => void ask(last.id)}>
                  Retry reply
                </Button>
              </>
            )
          ) : (
            <>
              <span>Waiting for your project agent</span>
              <Button variant="ghost" size="xs" onClick={resume}>
                Copy prompt
              </Button>
            </>
          )
        ) : last?.author.id.startsWith("agent-") ? (
          <span className="sr-only">
            {last.author.name} replied. {last.body}
          </span>
        ) : assistant ? (
          "Replies from " + assistant + " use this thread and board."
        ) : (
          "Your project agent can reply here."
        )}
      </div>
    </>
  );
}
