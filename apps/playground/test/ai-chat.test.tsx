// The AI chat pieces: Prompt input, Message, Message list, Streaming response, Reasoning and the Chat panel block.
// Keyboard paths, roles and names, controlled and uncontrolled state, and axe on states the demo mount never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  GenerationProgress,
  Message,
  MessageList,
  PromptInput,
  PromptInputModelPicker,
  Reasoning,
  StreamingResponse,
  type PromptInputAttachment,
  type PromptInputModel,
} from "@kilnui/react/porcelain";
import { ChatPanel, type ChatPanelMessage } from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;

const FILES: PromptInputAttachment[] = [
  { id: "brief", name: "launch-brief.pdf", size: 248_000, type: "application/pdf" },
  { id: "notes", name: "call-notes.txt", size: 3_200, type: "text/plain" },
];

const MODELS: PromptInputModel[] = [
  { value: "swift", label: "Swift", description: "Fast answers" },
  { value: "deep", label: "Deep", description: "Reasons through hard problems" },
  { value: "vision", label: "Vision", disabled: true },
];

describe("Prompt input", () => {
  it("sends on Enter and adds a line on Shift+Enter", async () => {
    const onSubmit = vi.fn();
    const { container } = render(still(<PromptInput onSubmit={onSubmit} />));
    const box = screen.getByRole("textbox", { name: "Message" });

    fireEvent.change(box, { target: { value: "Summarise the thread" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("Summarise the thread", []);
    expect((box as HTMLTextAreaElement).value).toBe("");
    expect(await violations(container)).toEqual([]);
  });

  it("does not send an empty message, or while an input method is composing", () => {
    const onSubmit = vi.fn();
    render(still(<PromptInput onSubmit={onSubmit} />));
    const box = screen.getByRole("textbox", { name: "Message" });
    expect(screen.getByRole("button", { name: "Send message" }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.change(box, { target: { value: "  " } });
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.change(box, { target: { value: "にほん" } });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("with sendKey mod-enter, Enter adds a line and Ctrl or Cmd+Enter sends", () => {
    const onSubmit = vi.fn();
    render(still(<PromptInput sendKey="mod-enter" onSubmit={onSubmit} />));
    const box = screen.getByRole("textbox", { name: "Message" });
    fireEvent.change(box, { target: { value: "Line one" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter", metaKey: true });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.change(box, { target: { value: "Line two" } });
    fireEvent.keyDown(box, { key: "Enter", ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("turns Send into Stop while a reply streams, and Enter doesn't send then", async () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    const { container } = render(still(<PromptInput status="streaming" defaultValue="Next question" onSubmit={onSubmit} onStop={onStop} />));
    expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Message" }), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Stop generating" }));
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });

  it("removes an attachment and moves focus to the next one", async () => {
    const onAttachmentsChange = vi.fn();
    const { container } = render(still(<PromptInput defaultAttachments={FILES} onAttachmentsChange={onAttachmentsChange} />));
    const tray = screen.getByRole("list", { name: "Attachments" });
    expect(within(tray).getAllByRole("listitem")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove launch-brief.pdf" }));
    });
    expect(onAttachmentsChange).toHaveBeenCalledWith([FILES[1]]);
    expect(screen.queryByText("launch-brief.pdf")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove call-notes.txt" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove call-notes.txt" }));
    });
    // The last chip gone, focus returns to the message box.
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Message" }));
  });

  it("sends attachments with the text, and can be controlled", async () => {
    function Controlled({ onSubmit }: { onSubmit: (text: string, files: PromptInputAttachment[]) => void }) {
      const [value, setValue] = useState("Compare these");
      const [files, setFiles] = useState(FILES);
      return <PromptInput value={value} onValueChange={setValue} attachments={files} onAttachmentsChange={setFiles} onSubmit={onSubmit} />;
    }
    const onSubmit = vi.fn();
    render(still(<Controlled onSubmit={onSubmit} />));
    const box = screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement;
    expect(box.value).toBe("Compare these");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    });
    expect(onSubmit).toHaveBeenCalledWith("Compare these", FILES);
    // The owner's state cleared through the change handlers.
    expect(box.value).toBe("");
    expect(screen.queryByRole("list", { name: "Attachments" })).toBeNull();
  });

  it("describes the box with its error and hint", async () => {
    const { container } = render(still(<PromptInput error="Messages can't be longer than 4,000 characters." hint="12 / 4,000" />));
    const box = screen.getByRole("textbox", { name: "Message" });
    expect(box.getAttribute("aria-invalid")).toBe("true");
    const described = (box.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toContain("Messages can't be longer than 4,000 characters.");
    expect(described).toContain("12 / 4,000");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Prompt input model picker", () => {
  it("opens a listbox, skips disabled models and picks with the keyboard", async () => {
    const onValueChange = vi.fn();
    const { baseElement } = render(still(<PromptInputModelPicker models={MODELS} defaultValue="swift" onValueChange={onValueChange} />));
    const trigger = screen.getByRole("combobox", { name: "Model, Swift" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      fireEvent.click(trigger);
    });
    const list = screen.getByRole("listbox", { name: "Model" });
    const options = within(list).getAllByRole("option");
    expect(options.map((o) => o.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(options[2].getAttribute("aria-disabled")).toBe("true");
    expect(await violations(baseElement as HTMLElement)).toEqual([]);

    await act(async () => {
      fireEvent.keyDown(options[1], { key: "Enter" });
    });
    expect(onValueChange).toHaveBeenCalledWith("deep");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("combobox", { name: "Model, Deep" })).toBeTruthy();

    // A disabled model can't be picked.
    await act(async () => {
      fireEvent.click(screen.getByRole("combobox", { name: "Model, Deep" }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /Vision/ }));
    });
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape", async () => {
    render(still(<PromptInputModelPicker models={MODELS} defaultOpen />));
    expect(screen.getByRole("listbox")).toBeTruthy();
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    });
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("Message", () => {
  it("gives the assistant's actions names and keyboard focus, and toggles feedback", async () => {
    const onRegenerate = vi.fn();
    const onFeedbackChange = vi.fn();
    const { container } = render(
      still(
        <Message from="assistant" name="Kiln assistant" time="10:42 AM" copyText="Starter had the most." onRegenerate={onRegenerate} onFeedbackChange={onFeedbackChange}>
          Starter had the most.
        </Message>,
      ),
    );
    expect(screen.getByRole("article", { name: "Kiln assistant, 10:42 AM" })).toBeTruthy();
    const group = screen.getByRole("group", { name: "Message actions" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual(["Copy message", "Regenerate response", "Good response", "Bad response"]);
    // Hidden until hover, but never out of the tab order: each one takes focus.
    for (const button of buttons) {
      button.focus();
      expect(document.activeElement).toBe(button);
      expect(button.tabIndex).toBe(0);
    }

    fireEvent.click(within(group).getByRole("button", { name: "Regenerate response" }));
    expect(onRegenerate).toHaveBeenCalledTimes(1);

    const good = within(group).getByRole("button", { name: "Good response" });
    fireEvent.click(good);
    expect(good.getAttribute("aria-pressed")).toBe("true");
    expect(onFeedbackChange).toHaveBeenLastCalledWith("up");
    fireEvent.click(within(group).getByRole("button", { name: "Bad response" }));
    expect(good.getAttribute("aria-pressed")).toBe("false");
    expect(onFeedbackChange).toHaveBeenLastCalledWith("down");
    fireEvent.click(within(group).getByRole("button", { name: "Bad response" }));
    expect(onFeedbackChange).toHaveBeenLastCalledWith(null);
    expect(await violations(container)).toEqual([]);
  });

  it("shows a person's message as a bubble with its files and an edit action", async () => {
    const onEdit = vi.fn();
    const { container } = render(
      still(
        <Message from="user" name="Ada" attachments={[{ name: "q3-cancellations.csv", size: 184_000, type: "text/csv" }]} onEdit={onEdit}>
          Which plans had the most cancellations?
        </Message>,
      ),
    );
    const article = screen.getByRole("article", { name: "Ada" });
    expect(article.getAttribute("data-from")).toBe("user");
    expect(within(article).getByText("q3-cancellations.csv")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit message" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });

  it("shows an error with Retry", async () => {
    const onRetry = vi.fn();
    const { container } = render(still(<Message from="assistant" error="The reply was cut off." onRetry={onRetry} />));
    expect(screen.getByText("The reply was cut off.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });
});

/* jsdom has no layout. These stand-ins give the log a height and a scroll position the component can read and set. */
function fakeScroll(el: HTMLElement, clientHeight = 300) {
  let top = 0;
  let height = clientHeight;
  Object.defineProperty(el, "clientHeight", { configurable: true, get: () => clientHeight });
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => height });
  Object.defineProperty(el, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (v: number) => {
      top = Math.max(0, Math.min(v, height - clientHeight));
    },
  });
  return {
    setHeight: (h: number) => {
      height = h;
    },
    scrollTo: (v: number) => {
      el.scrollTop = v;
      fireEvent.scroll(el);
    },
  };
}

interface Row {
  id: string;
  from: "user" | "assistant";
  text: string;
}

const ROWS: Row[] = [
  { id: "1", from: "user", text: "Where do I change the billing address?" },
  { id: "2", from: "assistant", text: "Settings, then Billing." },
  { id: "3", from: "user", text: "Can old invoices be reissued?" },
];

function Thread({ rows, onReachTop }: { rows: Row[]; onReachTop?: () => void }) {
  return still(
    <MessageList className="h-80" onReachTop={onReachTop}>
      {rows.map((r) => (
        <Message key={r.id} from={r.from} avatar={false}>
          {r.text}
        </Message>
      ))}
    </MessageList>,
  );
}

describe("Message list", () => {
  it("follows new messages, lets go when the reader scrolls up, and counts what they missed", async () => {
    const { container, rerender } = render(<Thread rows={ROWS} />);
    const log = screen.getByRole("log", { name: "Conversation" });
    const root = log.parentElement as HTMLElement;
    const scroll = fakeScroll(log);
    expect(log.getAttribute("aria-live")).toBe("polite");

    // A reply arrives: the list stays at the end.
    scroll.setHeight(1000);
    const withReply = [...ROWS, { id: "4", from: "assistant" as const, text: "Yes: open each and choose Reissue." }];
    rerender(<Thread rows={withReply} />);
    expect(log.scrollTop).toBe(700);
    expect(root.getAttribute("data-following")).toBe("true");

    // The reader scrolls up: the list stops following and offers a way back.
    await act(async () => scroll.scrollTo(100));
    expect(root.hasAttribute("data-following")).toBe(false);
    expect(screen.getByRole("button", { name: "Jump to latest" })).toBeTruthy();

    // Another reply arrives while they read: their place holds and the button counts it.
    scroll.setHeight(1300);
    await act(async () => {
      rerender(<Thread rows={[...withReply, { id: "5", from: "assistant", text: "The number stays the same." }]} />);
    });
    expect(log.scrollTop).toBe(100);
    const jump = screen.getByRole("button", { name: "Jump to latest, 1 new message" });
    expect(await violations(container)).toEqual([]);

    // Jumping goes back to following.
    await act(async () => {
      fireEvent.click(jump);
    });
    expect(root.getAttribute("data-following")).toBe("true");
  });

  it("comes back to the end when the reader sends a message", async () => {
    const rows: Row[] = [...ROWS, { id: "4", from: "assistant", text: "Yes." }];
    const { rerender } = render(<Thread rows={rows} />);
    const log = screen.getByRole("log");
    const scroll = fakeScroll(log);
    scroll.setHeight(1000);
    await act(async () => scroll.scrollTo(0));
    expect(log.parentElement?.hasAttribute("data-following")).toBe(false);

    scroll.setHeight(1100);
    await act(async () => {
      rerender(<Thread rows={[...rows, { id: "5", from: "user", text: "Thanks!" }]} />);
    });
    expect(log.parentElement?.getAttribute("data-following")).toBe("true");
    expect(log.scrollTop).toBe(800);
  });

  it("asks for older messages once when the reader reaches the top", async () => {
    const onReachTop = vi.fn();
    render(<Thread rows={ROWS} onReachTop={onReachTop} />);
    const log = screen.getByRole("log");
    const scroll = fakeScroll(log);
    scroll.setHeight(1000);
    await act(async () => scroll.scrollTo(700));
    await act(async () => scroll.scrollTo(10));
    await act(async () => scroll.scrollTo(0));
    expect(onReachTop).toHaveBeenCalledTimes(1);
    await act(async () => scroll.scrollTo(400));
    await act(async () => scroll.scrollTo(0));
    expect(onReachTop).toHaveBeenCalledTimes(2);
  });

  it("marks the log busy and shows a loading row for older messages", async () => {
    const { container } = render(
      still(
        <MessageList busy loadingOlder label="Support conversation">
          <Message from="user">Hi</Message>
        </MessageList>,
      ),
    );
    expect(screen.getByRole("log", { name: "Support conversation" }).getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Loading earlier messages").closest("[role=status]")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Streaming response", () => {
  it("is busy while streaming and draws half-written markdown safely", async () => {
    const { container, rerender } = render(still(<StreamingResponse text={"Steps:\n\n1. Create a key\n2. Deploy **it"} status="streaming" />));
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute("aria-busy")).toBe("true");
    expect(within(root).getByRole("list").tagName).toBe("OL");
    expect(within(root).getAllByRole("listitem")).toHaveLength(2);
    // The unclosed bold applies to the end instead of showing its asterisks.
    expect(root.textContent).not.toContain("**");
    expect(root.querySelector("strong")?.textContent).toBe("it");
    expect(await violations(container)).toEqual([]);

    rerender(still(<StreamingResponse text={"Steps:\n\n1. Create a key\n2. Deploy **it**"} status="stopped" />));
    expect(root.hasAttribute("aria-busy")).toBe(false);
    expect(screen.getAllByText("Response stopped").length).toBeGreaterThan(0);
  });

  it("holds back a list marker until its text arrives", () => {
    render(still(<StreamingResponse text={"Here you go:\n\n-"} status="streaming" />));
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("Streaming response tables", () => {
  it("draws a model's pipe table as a table with column headers, and waits for its rule while streaming", () => {
    const table = "| Bee | Flies from |\n|:--|--:|\n| *Bombus terrestris* | 6 °C |";
    const { rerender } = render(still(<StreamingResponse text={"Here:\n\n| Bee | Flies from |"} status="streaming" />));
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/\| Bee/)).toBeNull();
    rerender(still(<StreamingResponse text={table} status="done" />));
    const grid = screen.getByRole("table");
    expect(within(grid).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Bee", "Flies from"]);
    expect(within(grid).getByRole("cell", { name: "6 °C" }).className).toContain("text-end");
  });
});

describe("Reasoning", () => {
  it("opens and closes, and says how long it thought", async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      still(
        <Reasoning duration={12} onOpenChange={onOpenChange}>
          Team is $8 a seat, so 12 seats come to $96.
        </Reasoning>,
      ),
    );
    const button = screen.getByRole("button", { name: /Thought for 12 s/ });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(/12 seats come to \$96/)).toBeNull();

    await act(async () => {
      fireEvent.click(button);
    });
    expect(button.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(panel?.textContent).toContain("12 seats come to $96");
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(button);
    });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("says Thinking while it works and times itself when done", async () => {
    const { rerender } = render(still(<Reasoning status="thinking">Checking the plans.</Reasoning>));
    expect(screen.getByRole("button", { name: /Thinking…/ })).toBeTruthy();
    await act(async () => {
      rerender(still(<Reasoning status="done">Checking the plans.</Reasoning>));
    });
    expect(screen.getByRole("button", { name: /Thought for 1 s/ })).toBeTruthy();
  });

  it("can be controlled", async () => {
    function Controlled() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Reasoning open={open} onOpenChange={setOpen} duration={3}>
            Steps
          </Reasoning>
          <p>{open ? "shown" : "hidden"}</p>
        </>
      );
    }
    render(still(<Controlled />));
    expect(screen.getByText("shown")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Thought for 3 s/ }));
    });
    expect(screen.getByText("hidden")).toBeTruthy();
  });
});

describe("Words in another language", () => {
  it("Message: the sender's fallback name and every action come from labels", () => {
    render(still(<Message from="user" copyText="Wie lange lebt eine Arbeiterin?" onEdit={() => {}} labels={{ you: "Du", copy: "Kopieren", edit: "Bearbeiten", actions: "Aktionen" }}>Wie lange lebt eine Arbeiterin?</Message>));
    expect(screen.getByRole("article", { name: "Du" })).toBeTruthy();
    const group = screen.getByRole("group", { name: "Aktionen" });
    expect(within(group).getByRole("button", { name: "Kopieren" })).toBeTruthy();
    expect(within(group).getByRole("button", { name: "Bearbeiten" })).toBeTruthy();
  });

  it("Prompt input: the field, Send and remove buttons come from labels", () => {
    render(still(<PromptInput defaultValue="Hallo" defaultAttachments={FILES} labels={{ field: "Nachricht", send: "Senden", remove: "{name} entfernen" }} />));
    expect(screen.getByRole("textbox", { name: "Nachricht" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Senden" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "launch-brief.pdf entfernen" })).toBeTruthy();
  });

  it("Generation progress: the status line and buttons come from labels", () => {
    const { container } = render(
      still(<GenerationProgress title="Schreibe Notizen" status="generating" stages={["Lesen", "Schreiben"]} stage={1} eta={12} labels={{ working: "{stage} · noch etwa {seconds} s", cancel: "Abbrechen", stages: "Schritte" }} />),
    );
    expect(container.textContent).toContain("Schreiben · noch etwa 12 s");
    expect(screen.getByRole("button", { name: "Abbrechen" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Schritte" })).toBeTruthy();
  });
});

describe("Chat panel", () => {
  it("shows its empty state with suggested prompts that send", async () => {
    const onSend = vi.fn();
    const { container } = render(
      still(
        <ChatPanel
          messages={[]}
          onSend={onSend}
          suggestions={[{ prompt: "Summarize this week's signups" }, { prompt: "Draft a renewal email", label: "Renewal email" }]}
        />,
      ),
    );
    expect(screen.getByRole("heading", { level: 2, name: "Assistant" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "How can I help?" })).toBeTruthy();
    expect(screen.queryByRole("log")).toBeNull();
    expect((screen.getByRole("button", { name: "New chat" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /Summarize this week's signups/ }));
    expect(onSend).toHaveBeenCalledWith("Summarize this week's signups", []);
    expect(await violations(container)).toEqual([]);
  });

  it("draws the conversation, the pending reply and Stop while busy", async () => {
    const messages: ChatPanelMessage[] = [
      { id: "u1", from: "user", text: "When is the next billing run?" },
      { id: "a1", from: "assistant", text: "On **January 1**.", reasoning: { text: "First of the month.", duration: 2 } },
      { id: "u2", from: "user", text: "And what does it include?" },
    ];
    const onStop = vi.fn();
    const onNewChat = vi.fn();
    const { container } = render(still(<ChatPanel messages={messages} status="submitted" onStop={onStop} onNewChat={onNewChat} headingLevel={3} title="Billing help" />));
    expect(screen.getByRole("heading", { level: 3, name: "Billing help" })).toBeTruthy();
    const log = screen.getByRole("log");
    expect(log.getAttribute("aria-busy")).toBe("true");
    // Three messages plus the reply on its way.
    expect(within(log).getAllByRole("article")).toHaveLength(4);
    expect(within(log).getByRole("button", { name: /Thought for 2 s/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Stop generating" }));
    expect(onStop).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "New chat" }));
    expect(onNewChat).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });

  it("puts a message back in the box to edit it", () => {
    const onEdit = vi.fn();
    render(still(<ChatPanel messages={[{ id: "u1", from: "user", text: "Draft a renewal email" }]} onEdit={onEdit} />));
    fireEvent.click(screen.getByRole("button", { name: "Edit message" }));
    expect(onEdit).toHaveBeenCalledWith("u1");
    const box = screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement;
    expect(box.value).toBe("Draft a renewal email");
    expect(document.activeElement).toBe(box);
  });
});

describe("Chat panel in another language", () => {
  const labels = { newChat: "Neuer Chat", suggestions: "Vorschläge", conversationWith: "Gespräch mit {title}", conversation: "Gespräch" };

  it("names its buttons, suggestions and conversation from labels, and passes words to its messages and prompt", () => {
    const { unmount } = render(still(<ChatPanel messages={[]} suggestions={[{ prompt: "Hallo" }]} labels={labels} promptLabels={{ field: "Nachricht" }} />));
    expect(screen.getByRole("button", { name: "Neuer Chat" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Vorschläge" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Nachricht" })).toBeTruthy();
    unmount();
    const messages: ChatPanelMessage[] = [{ id: "u1", from: "user", text: "Wann?" }];
    const { unmount: unmount2 } = render(still(<ChatPanel messages={messages} title="Hilfe" labels={labels} messageLabels={{ you: "Du" }} />));
    expect(screen.getByRole("log", { name: "Gespräch mit Hilfe" })).toBeTruthy();
    expect(screen.getByRole("article", { name: "Du" })).toBeTruthy();
    unmount2();
    render(still(<ChatPanel messages={messages} title={<b>Hilfe</b>} labels={labels} />));
    expect(screen.getByRole("log", { name: "Gespräch" })).toBeTruthy();
  });
});

describe("Chat parts' own words come from labels", () => {
  it("Generation progress: the done line, the token count in its locale, and each stage's state", () => {
    const { container, rerender } = render(
      still(<GenerationProgress title="Notizen" status="generating" stages={["Lesen", "Schreiben"]} stage={1} labels={{ stageDone: "erledigt", stageRunning: "läuft" }} />),
    );
    const stages = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(stages[0]!.textContent).toContain("erledigt");
    expect(stages[1]!.textContent).toContain("läuft");
    rerender(still(<GenerationProgress title="Notizen" status="done" stages={["Lesen", "Schreiben"]} elapsed={75} tokens={1204} locale="de-DE" labels={{ doneIn: "Fertig nach {time}", tokens: "{count} Token" }} />));
    expect(container.textContent).toContain("Fertig nach 1:15");
    expect(container.textContent).toContain("1.204 Token");
  });

  it("Message list: the placeholder rows' name while older messages load", () => {
    render(
      still(
        <MessageList loadingOlder labels={{ loadingOlder: "Ältere Nachrichten werden geladen" }}>
          <p>Hallo</p>
        </MessageList>,
      ),
    );
    expect(screen.getByText("Ältere Nachrichten werden geladen").closest("[role=status]")).toBeTruthy();
  });

  it("Prompt input: the counter and the removal announcement", async () => {
    const { container } = render(
      still(<PromptInput defaultValue="Hallo" maxLength={100} defaultAttachments={FILES} labels={{ remove: "{name} entfernen", removed: "{name} entfernt.", counterSpoken: "{count} von {max} Zeichen" }} />),
    );
    expect(container.textContent).toContain("5 von 100 Zeichen");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "launch-brief.pdf entfernen" }));
    });
    expect(screen.getAllByRole("status").some((s) => s.textContent?.trim() === "launch-brief.pdf entfernt.")).toBe(true);
  });

  it("Reasoning: the label while thinking, once done, and what it announces", async () => {
    const labels = { thinking: "Denkt nach…", done: (s?: number) => `${s} s nachgedacht`, doneSaid: (s?: number) => `${s} Sekunden nachgedacht` };
    const { rerender } = render(still(<Reasoning status="thinking" labels={labels}>Prüft die Tarife.</Reasoning>));
    expect(screen.getByRole("button", { name: /Denkt nach…/ })).toBeTruthy();
    await act(async () => {
      rerender(still(<Reasoning status="done" duration={4} labels={labels}>Prüft die Tarife.</Reasoning>));
    });
    expect(screen.getByRole("button", { name: /4 s nachgedacht/ })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("4 Sekunden nachgedacht");
  });
});
