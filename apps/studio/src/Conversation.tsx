import { useState } from "react";
import { Button, CopyButton, Drawer, EmptyState, IconButton, SegmentedControl } from "@kilnui/react/porcelain";
import { ChatPanel } from "@kilnui/react/porcelain/blocks";
import { MessagesSquare, ArrowRight } from "lucide-react";
import { api } from "./client";
import type { Project, Message } from "./model";

export function Conversation({
  p,
  assistant,
  connected,
  refresh,
  connect,
  openLayout,
}: {
  p: Project;
  assistant: boolean;
  connected: boolean;
  refresh: () => Promise<void>;
  connect: () => void;
  openLayout: (index: number) => void;
}) {
  const [visible, show] = useState(false);
  const [to, select] = useState(assistant ? "studio" : "agent");
  const [sending, send] = useState("");
  const [failed, fail] = useState("");
  const [reason, explain] = useState("");
  const studio = to === "studio";
  const history = p.chat ?? [];
  const messages: Message[] = sending
    ? [...history, { id: "sending", from: "user", by: "You", text: sending, when: 0 }]
    : history;
  async function ask(text: string) {
    if (sending || !text.trim()) return;
    send(text);
    fail("");
    try {
      await api("boards/" + p.key + "/chat", { seq: p.seq, to, text });
    } catch (error) {
      fail(text);
      explain(error instanceof Error ? error.message : "Could not send message.");
    } finally {
      await refresh();
      send("");
    }
  }
  return (
    <>
      <IconButton aria-label="Design chat" title="Design chat" size="sm" variant="ghost" onClick={() => show(true)}>
        <MessagesSquare strokeWidth={1.65} />
      </IconButton>
      <Drawer open={visible} onOpenChange={show} title="Design chat" size="md">
        <div className="flex h-[calc(100dvh-110px)] min-h-80 flex-col gap-3">
          {assistant && (
            <SegmentedControl
              aria-label="Send messages to"
              fullWidth
              size="sm"
              value={to}
              onValueChange={(v) => {
                if (!sending) {
                  select(v);
                  fail("");
                }
              }}
              options={[
                { value: "studio", label: "Studio AI" },
                { value: "agent", label: "Project agent" },
              ]}
            />
          )}
          {!studio && !connected ? (
            <div className="my-auto">
              <EmptyState
                title="Connect your project agent"
                description="Give your coding conversation access to this project to exchange messages and designs."
              >
                <Button
                  onClick={() => {
                    show(false);
                    connect();
                  }}
                >
                  Connect agent
                </Button>
              </EmptyState>
            </div>
          ) : (
            <>
              <ChatPanel
                className="min-h-0 flex-1"
                variant="sidebar"
                title={p.screen}
                assistantName={studio ? "Studio AI" : p.agent}
                messages={messages.map((m) => ({
                  id: m.id,
                  from: m.from,
                  name: m.by,
                  content: (
                    <div className="grid gap-2">
                      <p className="whitespace-pre-wrap wrap-anywhere">{m.text}</p>
                      {m.first !== undefined && (
                        <Button
                          size="sm"
                          variant="secondary"
                          trailingIcon={<ArrowRight />}
                          onClick={() => {
                            show(false);
                            openLayout(m.first!);
                          }}
                        >
                          Review layouts
                        </Button>
                      )}
                    </div>
                  ),
                }))}
                status={sending ? "submitted" : "ready"}
                allowAttachments={false}
                onSend={ask}
                emptyTitle="What should we explore?"
                emptyDescription="Start with a layout, a single control or a question about the current draft."
                suggestions={[
                  {
                    prompt: "Design eight layouts for " + p.screen + " with the same sample data.",
                    label: "Explore eight layouts",
                  },
                  { prompt: "Compare eight treatments of the same primary button.", label: "Try button variants" },
                ]}
                placeholder="Describe a design or ask for a change…"
                footnote={
                  studio
                    ? "Sends this conversation, board details and review notes to Cloudflare Workers AI."
                    : "Your agent can read this chat on its next MCP call."
                }
              />
              {!studio && history.at(-1)?.from === "user" && (
                <CopyButton
                  variant="secondary"
                  label="Copy resume prompt"
                  value={
                    "Call kiln_board for " +
                    p.key +
                    ". Read the last chat message and use kiln_reply with region $chat to answer it. Use kiln_publish for new designs. Leave the project files unchanged."
                  }
                />
              )}
              {failed && (
                <div role="alert" className="grid gap-2 text-label">
                  <span className="text-critical-ink">{reason}</span>
                  <p className="max-h-14 overflow-auto wrap-anywhere">{failed}</p>
                  <Button size="sm" variant="secondary" onClick={() => ask(failed)}>
                    Retry
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Drawer>
    </>
  );
}
