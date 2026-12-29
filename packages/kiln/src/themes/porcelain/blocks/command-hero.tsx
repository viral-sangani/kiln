/*!
 * Kiln · Porcelain · Command hero
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/elements/two/index.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens, Kiln's Button and Kbd; the groups, the run and the online count come in as props,
 * and a run follows the promise `onRun` returns (sending, handed over, or failed) instead of a timer; the list scrolls
 * the active row into view, Escape clears the search only when there is one, and an empty search shows its message
 * beside the list rather than inside it; the shortcut can be changed or turned off; reduced motion stops the spinner.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Check, Command, CornerDownLeft, LoaderCircle, Search, TriangleAlert } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { filterCommandGroups } from "../../../core/stats-pages.js";
import { fillLabel } from "../../../core/controls.js";
import { Button } from "../components/actions/button.js";
import { Kbd } from "../components/data-display/kbd.js";
import type { HeadingLevel } from "./parts.js";

/** A task or an agent the palette can hand work to. */
export interface CommandHeroItem {
  /** Unique across all groups, e.g. "triage". */
  id: string;
  /** e.g. "Triage new support tickets". The search matches it. */
  label: string;
  /** A muted line under the label, e.g. "12 tickets waiting in the queue". The search matches it too. */
  description?: string;
  /** A 16 px glyph, e.g. `<Inbox />`. */
  icon?: ReactNode;
  /** The agent that picks the task up, named while it runs, e.g. "Sarah". */
  agent: string;
}

/** A heading and its rows, e.g. Agents or Actions. */
export interface CommandHeroGroup {
  id: string;
  label: string;
  items: CommandHeroItem[];
}

/** Every word the hero writes itself, for translation. */
export interface CommandHeroLabels {
  /** The shortcut's modifier on keyboards other than Apple's: "Ctrl". */
  ctrl: string;
  /** Names the button that empties the search: "Clear search". */
  clearSearch: string;
  /** The key on that button: "Esc". */
  escape: string;
  /** Names the list: "Agents and actions". */
  list: string;
  /** Beside the active row: "Run". */
  run: string;
  /** When nothing matches the search: "No agents or actions match “{query}”". */
  noMatch: string;
  /** The status bar at rest: "Workforce ready". */
  ready: string;
  /** While a run is on its way: "Sending to {agent}: {task}". */
  sending: string;
  /** Once it is handed over: "Handed to {agent}: {task}". */
  handed: string;
  /** When it fails: "Couldn't reach {agent}: {task}". */
  failed: string;
  /** The online count: "3 agents online". */
  online: (count: number) => string;
}

const DEFAULT_LABELS: CommandHeroLabels = {
  ctrl: "Ctrl",
  clearSearch: "Clear search",
  escape: "Esc",
  list: "Agents and actions",
  run: "Run",
  noMatch: "No agents or actions match “{query}”",
  ready: "Workforce ready",
  sending: "Sending to {agent}: {task}",
  handed: "Handed to {agent}: {task}",
  failed: "Couldn't reach {agent}: {task}",
  online: (count) => `${count} ${count === 1 ? "agent" : "agents"} online`,
};

export interface CommandHeroProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The rows, under their headings. */
  groups: CommandHeroGroup[];
  /** Runs a row picked with Enter or a click. Return a promise to show “Sending” until it settles. */
  onRun?: (item: CommandHeroItem) => void | Promise<unknown>;
  /** Agents ready to take work, shown in the status bar, e.g. 3. */
  onlineCount?: number;
  /** The search field's hint, which also names it (default "Ask an agent or run a task…"). */
  placeholder?: string;
  /** The letter that focuses the search with ⌘ or Ctrl from anywhere on the page (default "k"). False turns it off. */
  shortcut?: string | false;
  /** The button under the text that focuses the search (default "Open command menu"). */
  openLabel?: string;
  /** The heading under the palette (default "Command your workforce"). */
  title?: ReactNode;
  /** A line or two under the heading. */
  description?: ReactNode;
  /** Another action beside the open button, e.g. a link to the docs. */
  action?: ReactNode;
  /** Level of the heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the hero writes itself, e.g. `{ ready: "Bereit" }`. */
  labels?: Partial<CommandHeroLabels>;
  className?: string;
}

type Run = { item: CommandHeroItem; status: "sending" | "done" | "failed" };

const noSubscribe = () => () => {};
const appleKeyboard = () => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);

/**
 * A section with a command palette in the page, not a dialog: search agents and tasks, move with ↑ and ↓, run with
 * Enter or a click, and watch the status bar say who has the work. ⌘K (or Ctrl+K) focuses the search from anywhere,
 * as does the button under the heading.
 */
export function CommandHero({
  groups,
  onRun,
  onlineCount,
  placeholder = "Ask an agent or run a task…",
  shortcut = "k",
  openLabel = "Open command menu",
  title = "Command your workforce",
  description,
  action,
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: CommandHeroProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const Heading = `h${headingLevel}` as const;
  const palette = useSkin("panel", "panel");
  const id = useId();
  const reduce = useReduceMotion();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const runCount = useRef(0);

  const shown = filterCommandGroups(groups, query);
  const visible = shown.flatMap((g) => g.items);
  const active = visible.find((i) => i.id === activeId) ?? visible[0];
  const optionId = (item: CommandHeroItem) => `${id}-option-${item.id}`;
  // Apple keyboards show ⌘, others Ctrl. The server renders ⌘ and the client corrects it after hydration.
  const isMac = useSyncExternalStore(noSubscribe, appleKeyboard, () => true);
  const keys = shortcut ? [isMac ? "⌘" : t.ctrl, shortcut.toUpperCase()] : undefined;

  // ⌘K / Ctrl+K jumps into the search from anywhere on the page.
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() === shortcut.toLowerCase() && (event.metaKey || event.ctrlKey) && !event.altKey && !event.defaultPrevented) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  // Keep the active row in view as the arrows move it.
  useEffect(() => {
    if (!active) return;
    list.current?.ownerDocument.getElementById(optionId(active))?.scrollIntoView?.({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  const start = (item: CommandHeroItem) => {
    const token = ++runCount.current;
    let result: void | Promise<unknown>;
    try {
      result = onRun?.(item);
    } catch {
      setRun({ item, status: "failed" });
      return;
    }
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setRun({ item, status: "sending" });
      (result as Promise<unknown>).then(
        () => token === runCount.current && setRun({ item, status: "done" }),
        () => token === runCount.current && setRun({ item, status: "failed" }),
      );
    } else setRun({ item, status: "done" });
  };

  const move = (delta: number) => {
    if (!visible.length) return;
    const at = Math.max(0, visible.indexOf(active!));
    setActiveId(visible[(at + delta + visible.length) % visible.length].id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      start(active);
    } else if (event.key === "Escape" && query) {
      // Escape clears the search when there is one; otherwise it is left to whatever is around the block.
      event.preventDefault();
      setQuery("");
    }
  };

  const statusText = run
    ? fillLabel(run.status === "sending" ? t.sending : run.status === "done" ? t.handed : t.failed, { agent: run.item.agent, task: run.item.label })
    : t.ready;

  return (
    <section aria-labelledby={`${id}-title`} className={`@container flex w-full min-w-0 flex-col items-center gap-10 px-2 py-10 text-ink @xl:py-14 ${className}`} {...rest}>
      <div {...palette?.host} className="w-full max-w-xl overflow-hidden rounded-panel-lg bg-panel shadow-floating">
        {palette?.layer}
        <div className="flex h-14 items-center gap-3 border-b border-line-soft px-4">
          <Search aria-hidden className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
          <input
            ref={input}
            role="combobox"
            aria-label={placeholder.replace(/…$/, "")}
            aria-expanded={visible.length > 0}
            aria-controls={visible.length > 0 ? `${id}-list` : undefined}
            aria-activedescendant={active ? optionId(active) : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveId(null);
            }}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent text-body leading-5 text-ink outline-none placeholder:text-ink-faint"
          />
          {query ? (
            <button type="button" aria-label={t.clearSearch} onClick={() => (setQuery(""), input.current?.focus())} className="-my-1 grid min-h-7 min-w-7 shrink-0 cursor-pointer place-items-center rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel">
              <Kbd>{t.escape}</Kbd>
            </button>
          ) : (
            keys && (
              <span aria-hidden className="flex shrink-0 gap-1">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            )
          )}
        </div>

        <div className="h-80 overflow-y-auto overscroll-contain p-2" ref={list}>
          {visible.length > 0 ? (
            <div id={`${id}-list`} role="listbox" aria-label={t.list} className="flex flex-col gap-0.5">
              {shown.map((group) => (
                <div key={group.id} role="group" aria-labelledby={`${id}-group-${group.id}`} className="flex flex-col gap-0.5">
                  <div role="presentation" id={`${id}-group-${group.id}`} className="px-2 pt-2 pb-1 text-caption font-medium leading-4 text-ink-muted">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const selected = item.id === active?.id;
                    return (
                      <div
                        key={item.id}
                        id={optionId(item)}
                        role="option"
                        aria-selected={selected}
                        onMouseMove={() => item.id !== active?.id && setActiveId(item.id)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setActiveId(item.id);
                          start(item);
                          input.current?.focus();
                        }}
                        className={`flex min-h-12 cursor-pointer select-none items-center gap-3 rounded-control-sm px-2.5 py-2 transition-colors duration-100 ${selected ? "bg-tint" : ""}`}
                      >
                        <span
                          aria-hidden
                          className={`grid size-8 shrink-0 place-items-center rounded-mini transition-colors duration-150 [&_svg]:size-4 ${
                            selected ? "bg-signal-wash text-signal-ink shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--kiln-signal)_40%,transparent)]" : "bg-panel text-ink-muted shadow-control"
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-body font-medium leading-5 text-ink">{item.label}</span>
                          {item.description && <span className="line-clamp-2 text-caption leading-4 text-ink-muted [overflow-wrap:anywhere]">{item.description}</span>}
                        </span>
                        {selected && (
                          <span aria-hidden className="hidden shrink-0 items-center gap-1.5 text-caption leading-4 text-ink-muted @sm:flex">
                            {t.run}
                            <Kbd>
                              <CornerDownLeft className="size-3" />
                            </Kbd>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <p role="status" className="grid h-full place-items-center px-4 text-center text-body leading-5 text-ink-muted">
              {fillLabel(t.noMatch, { query: query.trim() })}
            </p>
          )}
        </div>

        <div className="flex min-h-10 items-center justify-between gap-3 border-t border-line-soft bg-inset px-4 py-2 text-caption leading-4 text-ink-muted">
          <span role="status" className="flex min-w-0 items-center gap-1.5">
            {run?.status === "sending" && <LoaderCircle aria-hidden className={`size-3.5 shrink-0 ${reduce ? "" : "animate-spin"}`} />}
            {run?.status === "done" && <Check aria-hidden className="size-3.5 shrink-0 text-signal-ink" />}
            {run?.status === "failed" && <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-critical-ink" />}
            <span className={`truncate ${run?.status === "failed" ? "text-critical-ink" : ""}`}>{statusText}</span>
          </span>
          {onlineCount !== undefined && (
            <span className="flex shrink-0 items-center gap-1.5">
              <span aria-hidden className={`size-1.5 rounded-full ${onlineCount > 0 ? "bg-positive" : "bg-ink-faint"}`} />
              {t.online(onlineCount)}
            </span>
          )}
        </div>
      </div>

      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <div className="flex flex-col gap-2.5">
          <Heading id={`${id}-title`} className="text-balance text-heading font-semibold leading-8 tracking-[-0.02em] text-ink @xl:text-display-sm @xl:leading-9">
            {title}
          </Heading>
          {description && <p className="text-pretty text-body leading-6 text-ink-muted">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button variant="primary" shape="rounded" leadingIcon={<Command />} shortcut={keys} onClick={() => input.current?.focus()}>
            {openLabel}
          </Button>
          {action}
        </div>
      </div>
    </section>
  );
}
