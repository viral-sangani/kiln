/*!
 * Kiln · Porcelain · File diff
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/file-diff.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens (positive and critical washes) and Kiln's code colours instead of shiki; plain
 * English props instead of the translation helpers; a real table with an Added or Removed word on every changed line,
 * so the change never rests on colour; unified diff text as input; unchanged runs fold behind a button; gaps between
 * hunks are marked; optional Accept and Reject actions; Kiln's Copy button.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, ChevronsUpDown, FileCode2, LoaderCircle, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { AgentCodeTokens, AgentDisclosure, followEnd, useAnnouncer } from "../../../../core/ai-agents.js";
import { fillLabel } from "../../../../core/controls.js";
import { useControllableState } from "../../../../core/state.js";
import { tokenize, type CodeLanguage } from "../data-display/code-block.js";
import { CopyButton } from "../actions/copy-button.js";
import { Button } from "../actions/button.js";

export type FileDiffLineType = "added" | "removed" | "context";
export type FileDiffStatus = "streaming" | "complete";
export type FileDiffDecision = "pending" | "accepted" | "rejected";

export interface FileDiffLine {
  /** A stable key, so streamed lines keep their place. Defaults to the line's position. */
  id?: string;
  /** Added (+), removed (−) or unchanged. */
  type?: FileDiffLineType;
  /** The line's number in the old file. Counted on from the line before when left out. */
  oldLine?: number;
  /** The line's number in the new file. Counted on from the line before when left out. */
  newLine?: number;
  /** The code, without the + or − marker, e.g. "  return total;". */
  content: string;
}

export interface FileDiffProps extends Omit<ComponentProps<"div">, "children"> {
  /** The file's path, e.g. "src/lib/billing.ts". */
  file: string;
  /** The diff line by line. Leave it out and pass `diff` instead. */
  lines?: FileDiffLine[];
  /** A unified diff, e.g. the output of `git diff`; its hunk headers set the line numbers. Used when `lines` is not set. */
  diff?: string;
  /** Colours the code. Default: worked out from the file's extension, e.g. "ts" for billing.ts. */
  language?: CodeLanguage;
  /** "streaming" while the agent is still writing the edit: new lines fade in and the view follows them. */
  status?: FileDiffStatus;
  /** Unchanged lines kept around each change; longer unchanged runs fold behind a button. */
  context?: number;
  /** Whether the diff is open (controlled). */
  open?: boolean;
  /** Whether the diff starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the header opens or closes the diff. */
  onOpenChange?: (open: boolean) => void;
  /** The review decision (controlled). Setting it, or any decision handler, shows the Accept and Reject buttons. */
  decision?: FileDiffDecision;
  /** The starting review decision (uncontrolled), e.g. "pending". */
  defaultDecision?: FileDiffDecision;
  /** Called with "accepted" or "rejected" when someone decides. */
  onDecisionChange?: (decision: FileDiffDecision) => void;
  /** Called when Accept is pressed. */
  onAccept?: () => void;
  /** Called when Reject is pressed. */
  onReject?: () => void;
  /** Show a Copy button for the diff, as unified diff text. */
  copyable?: boolean;
  /** Scroll the lines past this height, in px, e.g. 360. */
  maxHeight?: number;
  /** Replaces the words it writes itself, e.g. `{ accept: "Apply", rejected: "Discarded" }`. `{count}` and `{file}` are filled in. */
  labels?: Partial<FileDiffLabels>;
  /** Extra content under the header, e.g. the agent's note on the change. */
  note?: ReactNode;
}

type Numbered = Required<Pick<FileDiffLine, "type" | "content">> & { id: string; oldLine?: number; newLine?: number };
type Row =
  | { kind: "line"; line: Numbered }
  | { kind: "fold"; id: string; lines: Numbered[] }
  | { kind: "gap"; id: string; hidden: number };


/** Every word a FileDiff shows or announces. `{count}` and `{file}` are filled in. */
export const fileDiffLabels = {
  copy: "Copy diff",
  accept: "Accept",
  reject: "Reject",
  accepted: "Accepted",
  rejected: "Rejected",
  show: "Show {count} unchanged lines",
  showOne: "Show 1 unchanged line",
  hide: "Hide {count} unchanged lines",
  hideOne: "Hide 1 unchanged line",
  gap: "{count} unchanged lines not shown",
  gapOne: "1 unchanged line not shown",
  region: "Changes to {file}",
  oldLine: "Old line",
  newLine: "New line",
  change: "Change",
  code: "Code",
  added: "Added",
  removed: "Removed",
  /** Read after the header's added count. */
  addedCount: "{count} added",
  /** Read after the header's removed count. */
  removedCount: "{count} removed",
  /** Read in the header while the diff streams in. */
  writing: "writing",
  /** The table's caption; `{added}` and `{removed}` are the counts. */
  caption: "{file}: {added} added, {removed} removed",
  /** The copy button's hint when the clipboard refused, on a Mac. */
  copyPressMac: "Press ⌘C",
  /** The same hint elsewhere. */
  copyPressOther: "Press Ctrl+C",
  /** Spoken when the clipboard refused, on a Mac. */
  copyFailedMac: "Couldn’t copy. The text is selected, press Command C.",
  /** The same elsewhere. */
  copyFailedOther: "Couldn’t copy. The text is selected, press Control C.",
};

export type FileDiffLabels = typeof fileDiffLabels;
const EXT: Record<string, CodeLanguage> = { ts: "ts", mts: "ts", cts: "ts", tsx: "tsx", js: "js", mjs: "js", cjs: "js", jsx: "jsx", json: "json", py: "python", go: "go", sh: "bash", bash: "bash", zsh: "bash" };
const spring = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const insetRing = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal";

/**
 * Lines from a unified diff (`git diff`, `diff -u`): file headers are skipped, each `@@ -a,b +c,d @@` header sets the
 * line numbers, and `\ No newline at end of file` is dropped. Text with no hunk header is read from line 1.
 */
export function fileDiffLines(diff: string): FileDiffLine[] {
  const out: FileDiffLine[] = [];
  const raw = diff.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  const hasHunks = raw.some((l) => l.startsWith("@@"));
  let inHunk = !hasHunks;
  let oldNo = 1;
  let newNo = 1;
  for (const text of raw) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (hunk) {
      inHunk = true;
      oldNo = Number(hunk[1]);
      newNo = Number(hunk[2]);
      continue;
    }
    if (!inHunk || text.startsWith("\\")) continue;
    const mark = text[0];
    if (mark === "+") out.push({ id: `${out.length}`, type: "added", newLine: newNo++, content: text.slice(1) });
    else if (mark === "-") out.push({ id: `${out.length}`, type: "removed", oldLine: oldNo++, content: text.slice(1) });
    else out.push({ id: `${out.length}`, type: "context", oldLine: oldNo++, newLine: newNo++, content: mark === " " ? text.slice(1) : text });
  }
  return out;
}

/** Fills in missing line numbers by counting on from the line before. */
function numbered(lines: FileDiffLine[]): Numbered[] {
  let oldNo = 1;
  let newNo = 1;
  return lines.map((l, i) => {
    const type = l.type ?? "context";
    const oldLine = type === "added" ? undefined : (l.oldLine ?? oldNo);
    const newLine = type === "removed" ? undefined : (l.newLine ?? newNo);
    if (oldLine !== undefined) oldNo = oldLine + 1;
    if (newLine !== undefined) newNo = newLine + 1;
    return { id: l.id ?? `${i}`, type, content: l.content, oldLine, newLine };
  });
}

/** The rows to draw: lines, folds of long unchanged runs, and gaps where the diff skips lines between hunks. */
function toRows(lines: Numbered[], context: number): Row[] {
  const rows: Row[] = [];
  const changed = lines.map((l) => l.type !== "context");
  const anyChange = changed.some(Boolean);
  let expectOld: number | undefined;
  let expectNew: number | undefined;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    // A jump in numbering: the diff leaves those lines out (between hunks, or before the first one).
    const jump = line.oldLine !== undefined ? line.oldLine - (expectOld ?? 1) : line.newLine !== undefined ? line.newLine - (expectNew ?? 1) : 0;
    if (jump > 0) rows.push({ kind: "gap", id: `gap-${line.id}`, hidden: jump });
    if (line.type !== "context") {
      rows.push({ kind: "line", line });
      if (line.oldLine !== undefined) expectOld = line.oldLine + 1;
      if (line.newLine !== undefined) expectNew = line.newLine + 1;
      i++;
      continue;
    }
    // An unchanged run that stays inside one hunk (no numbering jump): keep `context` lines next to each change.
    let end = i + 1;
    while (end < lines.length && !changed[end] && lines[end].oldLine === (lines[end - 1].oldLine ?? 0) + 1) end++;
    const run = lines.slice(i, end);
    const before = anyChange && changed.slice(0, i).some(Boolean);
    const after = anyChange && changed.slice(end).some(Boolean);
    // With no change at all, the top of the file stays and the rest folds.
    const head = before || !anyChange ? context : 0;
    const tail = after ? context : 0;
    const hidden = run.length - head - tail;
    if (hidden >= 2) {
      run.slice(0, head).forEach((l) => rows.push({ kind: "line", line: l }));
      const folded = run.slice(head, run.length - tail);
      rows.push({ kind: "fold", id: `fold-${folded[0].id}`, lines: folded });
      run.slice(run.length - tail).forEach((l) => rows.push({ kind: "line", line: l }));
    } else run.forEach((l) => rows.push({ kind: "line", line: l }));
    const last = run[run.length - 1];
    expectOld = (last.oldLine ?? 0) + 1;
    expectNew = (last.newLine ?? 0) + 1;
    i = end;
  }
  return rows;
}

// Changed rows number their lines in ink-muted: ink-faint drops under 4.5:1 on the washes.
const MARK: Record<FileDiffLineType, { sign: string; row: string; edge: string; tone: string; number: string }> = {
  added: { sign: "+", row: "bg-positive-wash", edge: "shadow-[inset_2px_0_0_var(--kiln-positive)]", tone: "text-positive-ink", number: "text-ink-muted" },
  removed: { sign: "−", row: "bg-critical-wash", edge: "shadow-[inset_2px_0_0_var(--kiln-critical)]", tone: "text-critical-ink", number: "text-ink-muted" },
  context: { sign: "", row: "", edge: "", tone: "", number: "text-ink-faint" },
};

/** Five blocks split between additions and deletions, so the shape of the change reads at a glance. */
function DiffStat({ added, removed }: { added: number; removed: number }) {
  const total = added + removed;
  if (!total) return null;
  const green = Math.round((added / total) * 5);
  return (
    <span aria-hidden className="hidden shrink-0 gap-0.5 @[26rem]:flex">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`size-2 rounded-micro ${i < green ? "bg-positive" : "bg-critical"}`} />
      ))}
    </span>
  );
}

function LineRow({ line, language, fresh, reduce, words }: { line: Numbered; language: CodeLanguage; fresh: boolean; reduce: boolean; words: FileDiffLabels }) {
  const m = MARK[line.type];
  const word = line.type === "context" ? "" : words[line.type];
  const tokens = useMemo(() => tokenize(line.content, language)[0] ?? [], [line.content, language]);
  return (
    <motion.tr className={m.row} initial={fresh && !reduce ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
      <td className={`w-px select-none whitespace-nowrap ps-3 pe-2 text-end tabular-nums ${m.number} ${m.edge}`}>{line.oldLine}</td>
      <td className={`w-px select-none whitespace-nowrap pe-2 text-end tabular-nums ${m.number}`}>{line.newLine}</td>
      <td className={`w-5 select-none text-center ${m.tone}`}>
        <span aria-hidden>{m.sign}</span>
        {word && <span className="sr-only">{word}</span>}
      </td>
      <td className="whitespace-pre pe-4 text-ink">
        {line.content ? <AgentCodeTokens tokens={tokens} /> : "​"}
      </td>
    </motion.tr>
  );
}

export function FileDiff({
  file,
  lines: linesProp,
  diff,
  language,
  status = "complete",
  context = 3,
  open,
  defaultOpen = true,
  onOpenChange,
  decision: decisionProp,
  defaultDecision,
  onDecisionChange,
  onAccept,
  onReject,
  copyable = true,
  maxHeight = 360,
  labels,
  note,
  className = "",
  ...rest
}: FileDiffProps) {
  const cardSkin = useSkin("card", "raised");
  const reduce = useReduceMotion();
  const words = { ...fileDiffLabels, ...labels };
  const id = useId();
  const contentId = `${id}-content`;
  const [isOpen, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const [decision, setDecision] = useControllableState<FileDiffDecision>(decisionProp, defaultDecision ?? "pending", onDecisionChange);
  const decidable = decisionProp !== undefined || defaultDecision !== undefined || Boolean(onDecisionChange || onAccept || onReject);
  const streaming = status === "streaming";

  const lines = useMemo(() => numbered(linesProp ?? (diff ? fileDiffLines(diff) : [])), [linesProp, diff]);
  const rows = useMemo(() => toRows(lines, Math.max(0, context)), [lines, context]);
  const lang = language ?? EXT[file.split(".").pop()?.toLowerCase() ?? ""] ?? "text";
  const added = lines.filter((l) => l.type === "added").length;
  const removed = lines.filter((l) => l.type === "removed").length;
  const unified = lines.map((l) => `${l.type === "added" ? "+" : l.type === "removed" ? "-" : " "}${l.content}`).join("\n");
  const slash = file.lastIndexOf("/");
  const dir = slash >= 0 ? file.slice(0, slash + 1) : "";
  const base = file.slice(slash + 1);

  const [unfolded, setUnfolded] = useState<Set<string>>(() => new Set());
  const toggleFold = (foldId: string) =>
    setUnfolded((prev) => {
      const next = new Set(prev);
      if (next.has(foldId)) next.delete(foldId);
      else next.add(foldId);
      return next;
    });

  // Lines that arrive while streaming fade in; the ones there at mount are simply shown.
  const mounted = useRef(new Set<string>());
  useEffect(() => {
    for (const l of lines) mounted.current.add(l.id);
  }, [lines]);

  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => (isOpen && streaming ? followEnd(viewport.current, reduce) : undefined), [isOpen, streaming, lines.length, reduce]);

  // The pressed button leaves with the pending row: focus moves to the result line.
  const [said, say] = useAnnouncer();
  const decided = useRef(false);
  const resultRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!decided.current || decision === "pending") return;
    decided.current = false;
    resultRef.current?.focus({ preventScroll: true });
  }, [decision]);
  const decide = (next: "accepted" | "rejected") => {
    decided.current = true;
    setDecision(next);
    say(`${next === "accepted" ? words.accepted : words.rejected}: ${file}`);
    if (next === "accepted") onAccept?.();
    else onReject?.();
  };

  return (
    <div
      {...cardSkin?.host}
      {...rest}
      data-status={status}
      data-decision={decidable ? decision : undefined}
      aria-busy={streaming || undefined}
      className={`@container w-full max-w-[640px] overflow-hidden rounded-panel bg-panel shadow-resting ${className}`}
    >
      {cardSkin?.layer}
      <div className="flex items-center gap-1.5 p-1.5">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setOpen(!isOpen)}
          className={`flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-control px-2.5 text-start transition-colors hover:bg-ink/[0.03] ${ring}`}
        >
          <FileCode2 aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
          <span className="min-w-0 flex-1 truncate font-mono text-label leading-5" title={file}>
            <span className="text-ink-muted">{dir}</span>
            <span className="font-medium text-ink">{base}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2 font-mono text-caption leading-4 tabular-nums">
            {added > 0 && (
              <span className="text-positive-ink">
                <span aria-hidden dir="ltr">+{added}</span>
                <span className="sr-only">, {fillLabel(words.addedCount, { count: added })}</span>
              </span>
            )}
            {removed > 0 && (
              <span className="text-critical-ink">
                <span aria-hidden dir="ltr">−{removed}</span>
                <span className="sr-only">, {fillLabel(words.removedCount, { count: removed })}</span>
              </span>
            )}
          </span>
          <DiffStat added={added} removed={removed} />
          {streaming && (
            <span className="flex shrink-0 text-ai-ink">
              <LoaderCircle aria-hidden size={16} strokeWidth={1.5} className={reduce ? "" : "animate-spin"} />
              <span className="sr-only">, {words.writing}</span>
            </span>
          )}
          <motion.span aria-hidden className="flex shrink-0 text-ink-muted" animate={{ rotate: isOpen ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
            <ChevronDown size={16} strokeWidth={1.5} />
          </motion.span>
        </button>
        {copyable && <CopyButton
            value={unified}
            aria-label={words.copy}
            labels={{ copy: words.copy, pressMac: words.copyPressMac, pressOther: words.copyPressOther, failedMac: words.copyFailedMac, failedOther: words.copyFailedOther }}
            size="sm"
            className="me-0.5"
          />}
      </div>

      {note && <div className="px-4 pb-3 text-label leading-5 text-ink-muted">{note}</div>}

      <AgentDisclosure id={contentId} open={isOpen} reduce={reduce}>
        <div className="px-1.5 pb-1.5">
          <div ref={viewport} dir="ltr" tabIndex={0} role="region" aria-label={fillLabel(words.region, { file })} style={{ maxHeight }} className={`overflow-auto rounded-control bg-inset py-1.5 ${insetRing}`}>
            <table className="min-w-full border-collapse font-mono text-caption leading-5">
              <caption className="sr-only">
                {fillLabel(words.caption, { file, added, removed })}
              </caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">{words.oldLine}</th>
                  <th scope="col">{words.newLine}</th>
                  <th scope="col">{words.change}</th>
                  <th scope="col">{words.code}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  if (row.kind === "line") return <LineRow key={row.line.id} line={row.line} language={lang} fresh={streaming && !mounted.current.has(row.line.id)} reduce={reduce} words={words} />;
                  if (row.kind === "gap")
                    return (
                      <tr key={row.id}>
                        <td colSpan={4} className="px-3 py-1 font-sans text-caption leading-5 text-ink-muted">
                          <span aria-hidden className="me-2 tracking-widest">⋯</span>
                          {row.hidden === 1 ? words.gapOne : fillLabel(words.gap, { count: row.hidden })}
                        </td>
                      </tr>
                    );
                  const shown = unfolded.has(row.id);
                  return [
                    <tr key={row.id}>
                      <td colSpan={4} className="px-1.5 py-0.5">
                        <button
                          type="button"
                          aria-expanded={shown}
                          onClick={() => toggleFold(row.id)}
                          className={`flex h-7 w-full items-center gap-2 rounded-control-xs bg-tint px-2 font-sans text-caption font-medium leading-4 text-ink-muted transition-colors hover:text-ink ${insetRing}`}
                        >
                          <ChevronsUpDown aria-hidden size={14} strokeWidth={1.5} />
                          {row.lines.length === 1 ? (shown ? words.hideOne : words.showOne) : fillLabel(shown ? words.hide : words.show, { count: row.lines.length })}
                        </button>
                      </td>
                    </tr>,
                    ...(shown ? row.lines.map((l) => <LineRow key={l.id} line={l} language={lang} fresh={false} reduce={reduce} words={words} />) : []),
                  ];
                })}
              </tbody>
            </table>
          </div>
        </div>
      </AgentDisclosure>

      {decidable && (
        <div className="flex min-h-14 items-center gap-2 border-t border-line px-3 py-2.5">
          <AnimatePresence mode="popLayout" initial={false}>
            {decision === "pending" ? (
              <motion.div
                key="pending"
                className="flex w-full items-center justify-end gap-2"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4 }}
                transition={spring}
              >
                <Button size="sm" variant="secondary" leadingIcon={<X />} disabled={streaming} onClick={() => decide("rejected")}>
                  {words.reject}
                </Button>
                <Button size="sm" variant="primary" leadingIcon={<Check />} disabled={streaming} onClick={() => decide("accepted")}>
                  {words.accept}
                </Button>
              </motion.div>
            ) : (
              <motion.p
                key={decision}
                ref={resultRef}
                tabIndex={-1}
                className={`flex items-center gap-2 rounded-full text-label font-medium leading-5 outline-none ${decision === "accepted" ? "text-positive-ink" : "text-ink-muted"}`}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4 }}
                transition={spring}
              >
                <span aria-hidden className={`grid size-6 place-items-center rounded-full ${decision === "accepted" ? "bg-positive-wash" : "bg-tint"}`}>
                  {decision === "accepted" ? <Check size={14} strokeWidth={2} /> : <X size={14} strokeWidth={2} />}
                </span>
                {decision === "accepted" ? words.accepted : words.rejected}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
