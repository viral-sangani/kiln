// The AI agent and AI chat pieces ported from beUI: what they announce, what opens and folds, and axe on the states
// the mount test never reaches (expanded calls, opened previews, decided diffs).
import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, type ComponentType, type ReactNode, type RefObject } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AgentActivity,
  AiSidebar,
  ApprovalRequest,
  GenerationProgress,
  ImageGeneration,
  Message,
  MessageList,
  MessageStatus,
  PromptInput,
  PromptInputModelPicker,
  Reasoning,
  StreamingResponse,
  VoiceNote,
  Citations,
  CitationsMarker,
  ContextMeter,
  FileDiff,
  TodoList,
  ToolCall,
  VoiceOrb,
  type AgentActivityStep,
  type CitationsSource,
  type ContextMeterSegment,
  type TodoListItem,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;
/** Lets queued timers, effects and promises settle. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));
/** The text of the polite live region inside `scope`. */
const announced = (scope: HTMLElement) =>
  Array.from(scope.querySelectorAll('[role="status"]'))
    .map((n) => n.textContent ?? "")
    .join(" | ");

describe("Tool call", () => {
  const props = {
    name: "orders.lookup",
    title: "Look up order ORD-48213",
    duration: 640,
    args: { orderId: "ORD-48213" },
    result: { status: "shipped", items: 3 },
  };

  it("expands, copies the result and collapses", async () => {
    const { container } = render(still(<ToolCall {...props} />));
    const header = screen.getByRole("button", { name: /Look up order ORD-48213/ });
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("region")).toBeNull();

    await act(async () => {
      fireEvent.click(header);
    });
    expect(header.getAttribute("aria-expanded")).toBe("true");
    const body = screen.getByRole("region");
    expect(header.getAttribute("aria-controls")).toBe(body.id);
    expect(within(body).getByText("Arguments")).toBeTruthy();
    expect(within(body).getByText("Result")).toBeTruthy();
    expect(body.textContent).toContain('"shipped"');
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(within(body).getByRole("button", { name: "Copy result" }));
    });
    await settle();
    expect(announced(container)).toContain("Copied");

    await act(async () => {
      fireEvent.click(header);
    });
    expect(header.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens while running, folds when done, stays open on failure, and announces the end", async () => {
    const { container, rerender } = render(still(<ToolCall name="shell" title="Run the tests" kind="terminal" status="pending" />));
    const header = screen.getByRole("button", { name: /Run the tests/ });
    expect(header.getAttribute("aria-expanded")).toBe("false");

    rerender(still(<ToolCall name="shell" title="Run the tests" kind="terminal" status="running" result="$ pnpm test" resultFormat="terminal" />));
    await settle();
    expect(header.getAttribute("aria-expanded")).toBe("true");
    expect(container.firstElementChild?.getAttribute("aria-busy")).toBe("true");

    rerender(still(<ToolCall name="shell" title="Run the tests" kind="terminal" status="done" duration={3150} result="$ pnpm test" resultFormat="terminal" />));
    await settle();
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(announced(container)).toContain("shell: Done, 3.1s");

    const retry = vi.fn();
    rerender(still(<ToolCall name="shell" title="Run the tests" kind="terminal" status="running" />));
    await settle();
    rerender(still(<ToolCall name="shell" title="Run the tests" kind="terminal" status="failed" error="The request timed out after 5s." onRetry={retry} />));
    await settle();
    expect(header.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("The request timed out after 5s.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Run again" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(await violations(container)).toEqual([]);
  });
});

const DIFF = `--- a/src/lib/pricing.ts
+++ b/src/lib/pricing.ts
@@ -1,16 +1,17 @@
 import { roundCents } from "./money";

-const FREE_SHIPPING_OVER = 50;
+const FREE_SHIPPING_OVER = 75;
+const SHIPPING_FLAT = 6.5;

 export function subtotal(cart) {
   return cart.items.reduce((sum, item) => sum + item.price, 0);
 }

 export function tax(cart) {
   return roundCents(subtotal(cart) * 0.08);
 }

 export function shipping(cart) {
-  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : 5;
+  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
 }`;

describe("File diff", () => {
  it("is a table of numbered lines with marked changes, folded context and counts", async () => {
    const { container } = render(still(<FileDiff file="src/lib/pricing.ts" diff={DIFF} />));
    const table = screen.getByRole("table");
    expect(table.querySelector("caption")?.textContent).toContain("src/lib/pricing.ts");
    // Header: three added, two removed, said in words as well as signs.
    const header = screen.getByRole("button", { name: /pricing\.ts/ });
    expect(header.textContent).toContain("3 added");
    expect(header.textContent).toContain("2 removed");
    expect(within(table).getAllByText("Added")).toHaveLength(3);
    expect(within(table).getAllByText("Removed")).toHaveLength(2);

    // The unchanged lines between the two edits fold, keeping three lines of context on each side.
    const fold = within(table).getByRole("button", { name: "Show 4 unchanged lines" });
    expect(fold.getAttribute("aria-expanded")).toBe("false");
    const before = within(table).getAllByRole("row").length;
    await act(async () => {
      fireEvent.click(fold);
    });
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    expect(fold.textContent).toBe("Hide 4 unchanged lines");
    expect(within(table).getAllByRole("row").length).toBe(before + 4);

    // Line numbers count on from the hunk header: the old 50 is line 3, the new 75 is line 3 too, then 4.
    const first = within(table).getAllByText("Added")[0].closest("tr");
    expect(first?.textContent).toContain("3");
    expect(screen.getByRole("region", { name: "Changes to src/lib/pricing.ts" }).tabIndex).toBe(0);
    expect(await violations(container)).toEqual([]);
  });

  it("accepts or rejects, then moves focus to the result and announces it", async () => {
    const accept = vi.fn();
    const reject = vi.fn();
    const { container, unmount } = render(still(<FileDiff file="src/lib/pricing.ts" diff={DIFF} onAccept={accept} onReject={reject} />));
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    });
    await settle();
    expect(accept).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(document.activeElement?.textContent).toContain("Accepted");
    expect(announced(container)).toContain("Accepted: src/lib/pricing.ts");
    expect(await violations(container)).toEqual([]);
    unmount();

    render(still(<FileDiff file="src/lib/pricing.ts" diff={DIFF} defaultDecision="pending" onReject={reject} />));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    });
    expect(reject).toHaveBeenCalledOnce();
    expect(screen.getByText("Rejected")).toBeTruthy();
  });

  it("holds the decision while the diff is still streaming", () => {
    render(still(<FileDiff file="src/lib/pricing.ts" diff={DIFF} status="streaming" onAccept={() => {}} />));
    expect((screen.getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("button", { name: /writing/ })).toBeTruthy();
  });
});

describe("Agent activity", () => {
  const STEPS: AgentActivityStep[] = [
    { id: "plan", kind: "thinking", label: "Planned the change", duration: 1800, detail: "Free shipping starts at $75." },
    { id: "search", kind: "searching", label: "Searched the code", target: "FREE_SHIPPING_OVER", duration: 900 },
    { id: "test", kind: "running", label: "Ran the tests", target: "pnpm test", duration: 2600 },
  ];
  const at = (finished: number) =>
    STEPS.slice(0, finished + 1).map((s, i): AgentActivityStep => (i < finished ? { ...s, status: "done" } : { ...s, status: "running", duration: undefined }));

  it("announces each finished step and the end of the run, then folds into its summary", async () => {
    const { container, rerender } = render(still(<AgentActivity steps={at(1)} />));
    expect(container.firstElementChild?.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Searching FREE_SHIPPING_OVER…")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);

    rerender(still(<AgentActivity steps={at(2)} />));
    await settle();
    expect(announced(container)).toContain("Done: Searched the code");

    rerender(still(<AgentActivity steps={STEPS.map((s) => ({ ...s, status: "done" }))} duration={5300} />));
    await settle();
    expect(announced(container)).toContain("Done: Ran the tests. Worked for 5.3s · 3 steps");
    const summary = screen.getByRole("button", { name: /Worked for 5\.3s · 3 steps/ });
    expect(summary.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      fireEvent.click(summary);
    });
    expect(summary.getAttribute("aria-expanded")).toBe("true");
    const step = screen.getByRole("button", { name: /Planned the change/ });
    await act(async () => {
      fireEvent.click(step);
    });
    expect(step.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Free shipping starts at $75.")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("counts failed steps in the summary", async () => {
    render(still(<AgentActivity steps={[STEPS[0], { ...STEPS[1], status: "failed" }]} duration={2700} defaultOpen />));
    expect(screen.getByRole("button", { name: /Worked for 2\.7s · 2 steps · 1 failed/ })).toBeTruthy();
  });
});

describe("Todo list", () => {
  const ITEMS: TodoListItem[] = [
    { id: "tokens", title: "Add dark colour tokens", status: "done" },
    { id: "toggle", title: "Build the theme toggle", status: "in-progress" },
    { id: "persist", title: "Remember the choice", status: "pending" },
    { id: "screens", title: "Update the screenshots", status: "skipped" },
  ];

  it("names each state, counts what is done, announces progress and folds when complete", async () => {
    const { container, rerender } = render(still(<TodoList title="Dark mode" items={ITEMS} />));
    const header = screen.getByRole("button", { name: /Dark mode/ });
    expect(header.textContent).toContain("1 of 4 done");
    expect(header.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("list", { name: "Dark mode" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows.map((r) => r.textContent)).toEqual([
      "Add dark colour tokens, Done",
      "Build the theme toggle, In progress",
      "Remember the choice, To do",
      expect.stringContaining("Update the screenshots, Skipped"),
    ]);
    expect(await violations(container)).toEqual([]);

    rerender(still(<TodoList title="Dark mode" items={ITEMS.map((i) => (i.id === "toggle" ? { ...i, status: "done" } : i))} />));
    await settle();
    expect(announced(container)).toContain("Done: Build the theme toggle. 2 of 4 done.");

    rerender(still(<TodoList title="Dark mode" items={ITEMS.map((i) => (i.status === "skipped" ? i : { ...i, status: "done" }))} />));
    await settle();
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(header.textContent).toContain("3 of 4 done");
    expect(await violations(container)).toEqual([]);
  });

  it("says when there is nothing to do yet", () => {
    render(still(<TodoList items={[]} />));
    expect(screen.getByText("No tasks yet")).toBeTruthy();
  });
});

describe("Citations", () => {
  const SOURCES: CitationsSource[] = [
    { id: "cold", title: "How heat pumps cope with cold winters", url: "https://homeenergy.example/cold", excerpt: "They keep most of their output down to −15 °C." },
    { id: "backup", title: "Backup heat: when it switches on", url: "https://northbuild.example/backup" },
  ];

  it("previews a source when its marker takes focus, and Escape closes it", async () => {
    render(
      still(
        <p>
          Heat pumps work in the cold
          <CitationsMarker index={1} source={SOURCES[0]} />.
        </p>,
      ),
    );
    const marker = screen.getByRole("link", { name: "Source 1, opens in a new tab" });
    expect(marker.getAttribute("href")).toBe("https://homeenergy.example/cold");
    expect(marker.getAttribute("target")).toBe("_blank");

    await act(async () => {
      marker.focus();
    });
    await settle();
    const preview = screen.getByRole("tooltip");
    expect(preview.textContent).toContain("How heat pumps cope with cold winters");
    expect(preview.textContent).toContain("homeenergy.example");
    expect(marker.getAttribute("aria-describedby")).toBe(preview.id);
    expect(await violations(document.body)).toEqual([]);

    await act(async () => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    await settle();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("jumps from a marker to its row in the list, opening the list first", async () => {
    const { container } = render(
      still(
        <div>
          <p>
            Most models switch on a backup heater below −25 °C
            <CitationsMarker index={2} source={SOURCES[1]} idPrefix="answer-7" />.
          </p>
          <Citations sources={SOURCES} idPrefix="answer-7" />
        </div>,
      ),
    );
    const toggle = screen.getByRole("button", { name: /Sources/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    const marker = screen.getByRole("link", { name: "Source 2" });
    expect(marker.getAttribute("href")).toBe("#answer-7-backup");

    await act(async () => {
      fireEvent.click(marker);
    });
    await settle();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.id).toBe("answer-7-backup");
    expect(document.activeElement?.textContent).toContain("Backup heat: when it switches on");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Context meter", () => {
  const FIXED: ContextMeterSegment[] = [
    { key: "system", label: "System prompt", tokens: 3_200 },
    { key: "files", label: "Attached files", tokens: 58_300 },
  ];
  const withMessages = (tokens: number) => [...FIXED, { key: "messages", label: "Messages", tokens }];

  it("names its value, shows the breakdown on focus, and warns near the limit", async () => {
    const compact = vi.fn();
    const { container, rerender } = render(still(<ContextMeter segments={withMessages(62_400)} limit={200_000} onCompact={compact} />));
    const meter = screen.getByRole("button", { name: "Context window: 62% used, 123.9k of 200k tokens" });
    expect(meter.getAttribute("data-level")).toBe("normal");
    expect(screen.queryByRole("button", { name: "Compact" })).toBeNull();

    await act(async () => {
      meter.focus();
    });
    await settle();
    const breakdown = screen.getByRole("tooltip");
    for (const label of ["System prompt", "Attached files", "Messages", "Free"]) expect(within(breakdown).getByText(label)).toBeTruthy();
    expect(breakdown.textContent).toContain("123.9k of 200k tokens");
    expect(await violations(document.body)).toEqual([]);

    rerender(still(<ContextMeter segments={withMessages(110_400)} limit={200_000} onCompact={compact} />));
    await settle();
    expect(meter.getAttribute("aria-label")).toBe("Context window: 86% used, 171.9k of 200k tokens. Nearing the limit");
    expect(meter.getAttribute("data-level")).toBe("warning");
    expect(announced(container)).toContain("Context window 86% full. Nearing the limit.");

    rerender(still(<ContextMeter segments={withMessages(134_400)} limit={200_000} onCompact={compact} />));
    await settle();
    expect(meter.getAttribute("aria-label")).toMatch(/98% used.*Almost full$/);
    expect(announced(container)).toContain("Almost full.");
    fireEvent.click(screen.getByRole("button", { name: "Compact" }));
    expect(compact).toHaveBeenCalledOnce();
    expect(await violations(document.body)).toEqual([]);
  });
});

describe("Voice orb", () => {
  it("gives its state as text, and keeps the picture out of the accessibility tree", async () => {
    const { container, rerender } = render(still(<VoiceOrb state="listening" level={0.4} />));
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Voice assistant: Listening");
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.firstElementChild?.getAttribute("data-state")).toBe("listening");

    rerender(still(<VoiceOrb state="thinking" stateLabels={{ thinking: "Working on it" }} label="Aria" showLabel />));
    expect(screen.getByRole("status").textContent).toBe("Aria: Working on it");
    expect(await violations(container)).toEqual([]);
  });

  it("runs with motion on without throwing, for every state", async () => {
    const { container, rerender } = render(<VoiceOrb state="idle" />);
    for (const state of ["listening", "thinking", "speaking", "idle"] as const) {
      rerender(<VoiceOrb state={state} level={0.6} />);
      await settle();
      expect(container.querySelector('[data-part="body"]')?.getAttribute("d")).toMatch(/^M[\d.]+ [\d.]+C/);
    }
  });
});

describe("Words in another language", () => {
  it("Tool call: every word comes from labels, and a finished call is announced once", async () => {
    const { container, rerender } = render(
      still(<ToolCall name="catalogue.search" status="running" args={{ q: "isbn:9780141439518" }} labels={{ running: "Läuft", done: "Fertig", arguments: "Eingabe" }} />),
    );
    expect(container.textContent).toContain("Läuft");
    expect(container.textContent).toContain("Eingabe");
    rerender(still(<ToolCall name="catalogue.search" status="done" args={{ q: "isbn:9780141439518" }} result="1 record" labels={{ running: "Läuft", done: "Fertig", arguments: "Eingabe" }} />));
    await settle();
    rerender(still(<ToolCall name="catalogue.search" status="done" args={{ q: "isbn:9780141439518" }} result="1 record" labels={{ running: "Läuft", done: "Fertig", arguments: "Eingabe" }} />));
    await settle();
    expect(announced(container)).toContain("catalogue.search: Fertig");
    expect(announced(container).match(/Fertig/g)).toHaveLength(1);
  });

  it("File diff: table headings, line marks and fold buttons come from labels", () => {
    render(still(<FileDiff file="src/lib/pricing.ts" diff={DIFF} labels={{ oldLine: "Alte Zeile", added: "Hinzugefügt", show: "{count} unveränderte Zeilen zeigen" }} />));
    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Alte Zeile" })).toBeTruthy();
    expect(within(table).getAllByText("Hinzugefügt")).toHaveLength(3);
    expect(within(table).getByRole("button", { name: "4 unveränderte Zeilen zeigen" })).toBeTruthy();
  });

  it("Approval request: buttons, pill and outcome come from labels, and the decision is reported", () => {
    const onStatusChange = vi.fn();
    render(still(<ApprovalRequest title="Merge 'fix-hold-queue' into main" labels={{ deny: "Ablehnen", allowOnce: "Einmal erlauben", lowRisk: "Geringes Risiko", approved: "Einmal erlaubt" }} onStatusChange={onStatusChange} />));
    expect(screen.getAllByText("Geringes Risiko").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Ablehnen" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Einmal erlauben" }));
    expect(onStatusChange).toHaveBeenCalledWith("approved");
    expect(screen.getAllByText("Einmal erlaubt").length).toBeGreaterThan(0);
  });

  it("Citations: rows and markers are named from labels", () => {
    const source: CitationsSource = { id: "s1", title: "Honey bee colony losses", url: "https://example.org/losses" };
    render(
      still(
        <>
          <CitationsMarker index={1} source={source} labels={{ source: "Quelle {index}", newTab: "neuer Tab" }} />
          <Citations sources={[source]} defaultOpen labels={{ source: "Quelle {index}" }} />
        </>,
      ),
    );
    expect(screen.getByRole("link", { name: "Quelle 1, neuer Tab" })).toBeTruthy();
    expect(screen.getAllByText("Quelle 1").length).toBeGreaterThan(0);
  });
});

describe("Server rendering", () => {
  // Node and browsers disagree in the last digits of computed numbers, so every number in the HTML is rounded.
  it.each(["idle", "listening", "thinking", "speaking"] as const)("Voice orb (%s) writes no number with more than three decimals", (state) => {
    const html = renderToString(<VoiceOrb state={state} />);
    expect(html.match(/\d+\.\d{4,}/g) ?? []).toEqual([]);
  });

  const DEMOS = import.meta.glob<{ default: ComponentType }>("../src/demos/porcelain/{actions,ai-agents,ai-chat}/*.tsx", { eager: true });
  it.each(Object.keys(DEMOS))("%s writes no number with more than three decimals", (path) => {
    const Demo = DEMOS[path]!.default;
    const html = renderToString(<Demo />);
    expect(html.match(/\d+\.\d{4,}/g) ?? []).toEqual([]);
  });
});

describe("Every AI piece hands a caller's ref its element", () => {
  // A ref the component replaced or dropped leaves `current` empty; VoiceNote used to swap its own for the caller's.
  const cases: [string, (ref: RefObject<never>) => ReactNode][] = [
    ["AgentActivity", (ref) => <AgentActivity ref={ref} steps={[{ id: "a", label: "Read catalogue.ts", status: "done" }]} />],
    ["AiSidebar", (ref) => <AiSidebar ref={ref} />],
    ["ApprovalRequest", (ref) => <ApprovalRequest ref={ref} title="Run the migration?" />],
    ["FileDiff", (ref) => <FileDiff ref={ref} file="src/loans.ts" diff={"@@ -1,1 +1,1 @@\n-a\n+b"} />],
    ["TodoList", (ref) => <TodoList ref={ref} items={[{ id: "a", title: "Add overdue fines" }]} />],
    ["ToolCall", (ref) => <ToolCall ref={ref} name="search_catalogue" />],
    ["Citations", (ref) => <Citations ref={ref} sources={[{ id: "a", title: "Honey bee navigation" }]} />],
    ["ContextMeter", (ref) => <ContextMeter ref={ref} segments={[{ key: "chat", label: "Chat", tokens: 1200 }]} limit={200000} />],
    ["GenerationProgress", (ref) => <GenerationProgress ref={ref} title="Drafting the summary" status="generating" />],
    ["ImageGeneration", (ref) => <ImageGeneration ref={ref} />],
    ["Message", (ref) => <Message ref={ref} from="assistant">Bees see ultraviolet light.</Message>],
    ["MessageList", (ref) => <MessageList ref={ref} />],
    ["MessageStatus", (ref) => <MessageStatus ref={ref} status="sent" />],
    ["PromptInput", (ref) => <PromptInput ref={ref} />],
    ["PromptInputModelPicker", (ref) => <PromptInputModelPicker ref={ref} models={[{ value: "a", label: "Fast" }]} />],
    ["Reasoning", (ref) => <Reasoning ref={ref} />],
    ["StreamingResponse", (ref) => <StreamingResponse ref={ref} text="Worker bees" />],
    ["VoiceNote", (ref) => <VoiceNote ref={ref} />],
    ["VoiceOrb", (ref) => <VoiceOrb ref={ref} />],
  ];
  it.each(cases)("%s", (_, ui) => {
    const ref = createRef<HTMLElement>();
    const { container } = render(still(ui(ref as RefObject<never>)));
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(container.contains(ref.current)).toBe(true);
  });
});

describe("Agent parts' own words come from labels", () => {
  it("Agent activity: the headers, the step marks, durations and announcements", async () => {
    const labels = {
      workedFor: (duration: string, steps: number, failed: number) => `${steps} Schritte in ${duration}${failed ? `, ${failed} fehlgeschlagen` : ""}`,
      doing: (action: string, target?: string) => `${action}: ${target ?? ""}`,
      working: "Arbeitet…",
      stepFinished: "{step} – {status}",
      added: "{count} hinzugefügt",
      removed: "{count} entfernt",
      duration: (ms: number) => `${Math.round(ms / 1000)} s`,
    };
    const steps: AgentActivityStep[] = [
      { id: "edit", kind: "editing", label: "Preise geändert", target: "pricing.ts", additions: 4, deletions: 2, duration: 3000, status: "done" },
      { id: "test", kind: "running", label: "Tests ausgeführt", target: "pnpm test", status: "running" },
    ];
    const { container, rerender } = render(still(<AgentActivity steps={steps} kindLabels={{ running: "Führt aus" }} statusLabels={{ done: "Fertig" }} labels={labels} />));
    expect(screen.getByText("Führt aus: pnpm test")).toBeTruthy();
    const edit = screen.getAllByRole("listitem")[0]!;
    expect(edit.textContent).toContain("4 hinzugefügt");
    expect(edit.textContent).toContain("2 entfernt");
    expect(edit.textContent).toContain("3 s");

    rerender(still(<AgentActivity steps={[steps[0]!]} status="working" labels={labels} />));
    expect(screen.getByText("Arbeitet…")).toBeTruthy();

    rerender(still(<AgentActivity steps={steps.map((s) => ({ ...s, status: "done" as const }))} duration={6000} statusLabels={{ done: "Fertig" }} labels={labels} />));
    await settle();
    expect(announced(container)).toContain("Tests ausgeführt – Fertig");
    expect(screen.getByRole("button", { name: "2 Schritte in 6 s" })).toBeTruthy();
  });

  it("File diff: the header's counts, writing, the caption and the copy button", () => {
    render(
      still(
        <FileDiff
          file="src/lib/pricing.ts"
          diff={DIFF}
          status="streaming"
          labels={{ addedCount: "{count} neu", removedCount: "{count} weg", writing: "schreibt", caption: "{file}: {added} neu, {removed} weg", copy: "Diff kopieren" }}
        />,
      ),
    );
    const header = screen.getByRole("button", { name: /src\/lib\/pricing\.ts/ });
    expect(header.textContent).toContain("3 neu");
    expect(header.textContent).toContain("weg");
    expect(header.textContent).toContain("schreibt");
    expect(screen.getByRole("table").querySelector("caption")?.textContent).toMatch(/^src\/lib\/pricing\.ts: 3 neu, \d+ weg$/);
    expect(screen.getByRole("button", { name: "Diff kopieren" })).toBeTruthy();
  });

  it("Todo list: a finished item's announcement", async () => {
    const items: TodoListItem[] = [
      { id: "a", title: "Farben anlegen", status: "in-progress" },
      { id: "b", title: "Schalter bauen", status: "pending" },
    ];
    const props = { statusLabels: { done: "Erledigt" }, progressLabel: (done: number, total: number) => `${done} von ${total}`, labels: { itemFinished: "{item}: {status}" } };
    const { container, rerender } = render(still(<TodoList items={items} {...props} />));
    rerender(still(<TodoList items={items.map((i) => (i.id === "a" ? { ...i, status: "done" as const } : i))} {...props} />));
    await settle();
    expect(announced(container)).toContain("Farben anlegen: Erledigt. 1 von 2.");
  });

  it("Context meter: its name, the usage line, the percent in its locale and the announcement", async () => {
    const segments = (tokens: number): ContextMeterSegment[] => [{ key: "messages", label: "Nachrichten", tokens }];
    const labels = {
      name: "{title}: {percent} belegt, {used} von {limit} Tokens",
      nameWarning: "{title}: {percent} belegt, fast voll",
      usage: "{used} von {limit} Tokens",
      crossed: "{title} zu {percent} voll. {message}",
    };
    const props = { limit: 200_000, title: "Kontext", locale: "de-DE", warningLabel: "Bald voll.", labels };
    const { container, rerender } = render(still(<ContextMeter segments={segments(62_400)} {...props} />));
    const meter = screen.getByRole("button", { name: /^Kontext: 31\s%\sbelegt, 62\.400 von 200\.000 Tokens$/ });
    await act(async () => meter.focus());
    await settle();
    expect(screen.getByRole("tooltip").textContent).toContain("62.400 von 200.000 Tokens");
    rerender(still(<ContextMeter segments={segments(170_000)} {...props} />));
    await settle();
    expect(meter.getAttribute("aria-label")).toMatch(/^Kontext: 85\s%\sbelegt, fast voll$/);
    expect(announced(container)).toMatch(/Kontext zu 85\s%\svoll\. Bald voll\./);
  });
});
