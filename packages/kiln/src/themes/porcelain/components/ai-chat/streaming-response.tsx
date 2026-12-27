/*!
 * Kiln · Porcelain · Streaming response
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/streaming-response.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; it takes the text itself and reads it with a small partial-safe parser
 * (paragraphs, lists, headings, code fences, inline code and bold; no Markdown library), so half-written markup never
 * flashes; new text fades in a chunk at a time behind a caret; a stopped state; aria-busy while streaming and one
 * announcement of the finished reply. The actions row moved to Message, and the sources footer was left out.
 * With reduced motion the text appears at once and the caret holds still.
 */
"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Square } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { chatPlainText, parseChatText, type ChatTextBlock, type ChatTextLine } from "../../../../core/ai-chat.js";

/** "streaming": text is still arriving. "done": it finished. "stopped": it was cut short, e.g. by the Stop button. */
export type StreamingResponseStatus = "streaming" | "done" | "stopped";

export interface StreamingResponseProps extends Omit<ComponentProps<"div">, "children"> {
  /** The reply so far, plain or Markdown-style: paragraphs, `-` and `1.` lists, `#` headings, ``` fences, `inline code` and **bold**. */
  text: string;
  /** Default "done". While "streaming", a caret follows the text and new words fade in. */
  status?: StreamingResponseStatus;
  /** Read the finished reply to screen readers once, when streaming ends. Default true. */
  announce?: boolean;
  /** Shown after a stopped reply. Default "Response stopped". */
  stoppedLabel?: string;
}

/** How long a new chunk takes to fade in, in ms. */
const FADE = 360;
const KEYFRAMES =
  "@keyframes kiln-stream-in{from{opacity:0;filter:blur(3px)}to{opacity:1;filter:blur(0)}}@keyframes kiln-stream-caret{0%,100%{opacity:1}50%{opacity:0}}";

/** A run's text, split where newer chunks begin; each chunk still fading in is its own span. */
function pieces(text: string, start: number, young: number[]): ReactNode[] {
  if (young.length === 0) return [text];
  const end = start + text.length;
  const out: ReactNode[] = [];
  let at = start;
  for (let k = 0; k < young.length; k++) {
    const from = Math.max(young[k], start);
    const to = Math.min(young[k + 1] ?? Infinity, end);
    if (to <= from) continue;
    if (from > at) out.push(text.slice(at - start, from - start));
    out.push(
      <span key={from} style={{ animation: `kiln-stream-in ${FADE}ms cubic-bezier(0.22, 1, 0.36, 1) both` }}>
        {text.slice(from - start, to - start)}
      </span>,
    );
    at = to;
  }
  if (at < end) out.push(text.slice(at - start));
  return out;
}

function Line({ line, young }: { line: ChatTextLine; young: number[] }) {
  return line.map((run) =>
    run.kind === "code" ? (
      <code key={run.start} className="rounded-mini bg-tint px-1 py-0.5 font-mono text-label text-ink">
        {pieces(run.text, run.start, young)}
      </code>
    ) : run.kind === "strong" ? (
      <strong key={run.start} className="font-semibold">
        {pieces(run.text, run.start, young)}
      </strong>
    ) : run.kind === "em" ? (
      <em key={run.start}>{pieces(run.text, run.start, young)}</em>
    ) : (
      <Fragment key={run.start}>{pieces(run.text, run.start, young)}</Fragment>
    ),
  );
}

function Lines({ lines, young, tail }: { lines: ChatTextLine[]; young: number[]; tail?: ReactNode }) {
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={line[0]?.start ?? `empty-${i}`}>
          {i > 0 && <br />}
          <Line line={line} young={young} />
        </Fragment>
      ))}
      {tail}
    </>
  );
}

function Block({ block, young, tail }: { block: ChatTextBlock; young: number[]; tail?: ReactNode }) {
  const gap = "mt-3 first:mt-0";
  switch (block.kind) {
    case "paragraph":
      return (
        <p className={gap}>
          <Lines lines={block.lines} young={young} tail={tail} />
        </p>
      );
    case "heading":
      return (
        <p className="mt-4 font-semibold text-ink first:mt-0">
          <Lines lines={block.lines} young={young} tail={tail} />
        </p>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          start={block.ordered && block.start !== 1 ? block.start : undefined}
          className={`${gap} flex flex-col gap-1 ps-5 ${block.ordered ? "list-decimal marker:text-ink-muted" : "list-disc marker:text-ink-faint"}`}
        >
          {block.items.map((item, i) => (
            <li key={item[0]?.[0]?.start ?? `item-${i}`} className="ps-1">
              <Lines lines={item} young={young} tail={i === block.items.length - 1 ? tail : undefined} />
            </li>
          ))}
        </List>
      );
    }
    case "code":
      return (
        <pre
          // Focusable, so a long line can be scrolled from the keyboard.
          tabIndex={0}
          data-lang={block.lang || undefined}
          className={`${gap} overflow-x-auto rounded-nested bg-inset p-3 font-mono text-label leading-5 text-ink outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel`}
        >
          <code>{pieces(block.text, block.start, young)}</code>
          {tail}
        </pre>
      );
    case "table": {
      const side = (i: number) => (block.align[i] === "center" ? "text-center" : block.align[i] === "end" ? "text-end" : "text-start");
      return (
        // Focusable, so a wide table can be scrolled from the keyboard.
        <div tabIndex={0} className={`${gap} overflow-x-auto rounded-nested bg-inset outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel`}>
          <table className="w-full border-collapse text-label leading-5">
            <thead>
              <tr>
                {block.head.map((cell, i) => (
                  <th key={cell[0]?.start ?? `h-${i}`} scope="col" className={`whitespace-nowrap border-b border-line px-3 py-2 font-medium text-ink ${side(i)}`}>
                    <Line line={cell} young={young} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={row[0]?.[0]?.start ?? `r-${r}`} className="border-b border-line last:border-b-0">
                  {block.head.map((_, i) => (
                    <td key={i} className={`px-3 py-2 tabular-nums text-ink ${side(i)}`}>
                      {row[i] && <Line line={row[i]} young={young} />}
                      {r === block.rows.length - 1 && i === block.head.length - 1 && tail}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
}

export function StreamingResponse({
  text,
  status = "done",
  announce = true,
  stoppedLabel = "Response stopped",
  className = "",
  ...rest
}: StreamingResponseProps) {
  const reduce = useReduceMotion();
  const streaming = status === "streaming";
  const blocks = useMemo(() => parseChatText(text, streaming), [text, streaming]);

  // Each time the text grows while streaming, the new part is a chunk that fades in. Set before paint, so new text never
  // shows solid for a frame and then blinks out to fade in.
  const [chunks, setChunks] = useState<{ start: number; at: number }[]>([]);
  const length = useRef(text.length);
  useLayoutEffect(() => {
    const was = length.current;
    length.current = text.length;
    if (reduce || text.length < was) {
      setChunks((c) => (c.length ? [] : c));
      return;
    }
    if (text.length > was && streaming) {
      const now = performance.now();
      setChunks((c) => [...c.filter((x) => now - x.at < FADE), { start: was, at: now }]);
    }
  }, [text, streaming, reduce]);
  // Once the newest chunk has faded in, every chunk is plain text again.
  useEffect(() => {
    if (chunks.length === 0) return;
    const t = window.setTimeout(() => setChunks([]), FADE + 60);
    return () => window.clearTimeout(t);
  }, [chunks]);
  const young = reduce ? [] : chunks.map((c) => c.start);

  // The finished reply is read once; a stop is said briefly.
  const [said, setSaid] = useState("");
  const was = useRef(status);
  useEffect(() => {
    const before = was.current;
    was.current = status;
    if (!announce || before !== "streaming" || status === "streaming") return;
    setSaid(status === "stopped" ? stoppedLabel : chatPlainText(blocks));
  }, [status, announce, stoppedLabel, blocks]);

  const caret = streaming ? (
    <span
      aria-hidden
      className="ms-0.5 inline-block h-[1.15em] w-0.5 translate-y-[0.2em] rounded-full bg-ai"
      style={reduce ? undefined : { animation: "kiln-stream-caret 1s steps(1, end) infinite" }}
    />
  ) : null;

  return (
    <div {...rest} data-status={status} aria-busy={streaming || undefined} className={`min-w-0 text-body leading-6 text-ink ${className}`}>
      {!reduce && <style>{KEYFRAMES}</style>}
      {blocks.length === 0 ? (
        caret && <p>{caret}</p>
      ) : (
        blocks.map((block, i) => (
          <Block
            key={block.kind === "code" || block.kind === "table" ? `${block.kind}-${block.start}` : `${block.kind}-${firstStart(block) ?? i}`}
            block={block}
            young={young}
            tail={i === blocks.length - 1 ? caret : undefined}
          />
        ))
      )}
      {status === "stopped" && (
        <p className="mt-2 flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          <Square size={10} aria-hidden className="fill-current" />
          {stoppedLabel}
        </p>
      )}
      {announce && (
        <span className="sr-only" role="status">
          {said}
        </span>
      )}
    </div>
  );
}

/** A block's first source offset: a stable key while it grows. */
function firstStart(block: ChatTextBlock): number | undefined {
  if (block.kind === "code" || block.kind === "table") return block.start;
  if (block.kind === "list") return block.items[0]?.[0]?.[0]?.start;
  return block.lines[0]?.[0]?.start;
}
