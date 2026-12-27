/*!
 * Kiln · Porcelain · Citations
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/citations.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and utilities; plain English props instead of the translation helpers; a source
 * preview on hover and focus (Floating UI, mounted where useLayerHost says); a letter tile in place of a missing or
 * broken favicon, which is never fetched from a guessed /favicon.ico; a marker moves focus to its source row; links
 * that open a new tab say so.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { useMergeRefs } from "@floating-ui/react";
import { BookOpenText, ChevronDown, ExternalLink } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { AgentDisclosure, AgentPreview, useAgentPreview } from "../../../../core/ai-agents.js";
import { fillLabel } from "../../../../core/controls.js";
import { useControllableState } from "../../../../core/state.js";

export interface CitationsSource {
  /** A stable key; markers find their row by it. */
  id: string;
  /** The page or document title, e.g. "Refund policy · Help center". */
  title: string;
  /** Where it lives. Rows link there, in a new tab. */
  url?: string;
  /** The site, e.g. "help.example.com". Default: the url's host. */
  domain?: string;
  /** A favicon image URL. Without one, or if it fails to load, a letter tile stands in. */
  favicon?: string;
  /** A sentence from the source, shown in the marker's preview. */
  excerpt?: string;
  /** A 16 px icon in place of the favicon, e.g. `<FileText />` for an uploaded document. */
  icon?: ReactNode;
}

export interface CitationsProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The sources in order; they are numbered from 1. */
  sources: CitationsSource[];
  /** The toggle's text, e.g. "Sources" or "References". */
  title?: string;
  /** Whether the list is open (controlled). */
  open?: boolean;
  /** Whether the list starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the list opens or closes, also when a marker opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Ties markers to this list: pass the same value to each `CitationsMarker`, e.g. "answer-12". */
  idPrefix?: string;
  /** Replaces the words it says itself, e.g. `{ newTab: "öffnet in einem neuen Tab" }`. */
  labels?: Partial<CitationsLabels>;
}

export interface CitationsMarkerProps extends Omit<ComponentProps<"a">, "children" | "href"> {
  /** The number shown, e.g. 2. */
  index: number;
  /** The source it points at; its title, site and excerpt fill the preview. */
  source: CitationsSource;
  /** The `idPrefix` of the `Citations` list below the answer: the marker then jumps to its row. Without it the marker links to the source. */
  idPrefix?: string;
  /** Names the marker, e.g. "Source 2". Keep the number in it, so voice control users can say what they see. */
  label?: string;
  /** Which side the preview prefers; it flips when there is no room. */
  side?: "top" | "bottom";
  /** Milliseconds of hover before the preview shows. */
  delay?: number;
  /** Replaces the words it says itself, e.g. `{ source: "Quelle {index}" }`. */
  labels?: Partial<CitationsLabels>;
}

/** Words the sources list and its markers say themselves. `{index}` is filled in. */
export const citationsLabels = {
  /** Names a source with no `label`, and a row with no site. */
  source: "Source {index}",
  /** Read after a link that opens a new tab. */
  newTab: "opens in a new tab",
};

export type CitationsLabels = typeof citationsLabels;

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const spring = springs.glide;

// Safe as an id and a URL fragment, whatever the prefix (React's useId has punctuation in it) and the source id.
const rowId = (prefix: string, id: string) => `${prefix}-${id}`.replace(/[^\w-]/g, "-");
const hostOf = (url?: string) => {
  if (!url) return undefined;
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

/** The source's mark: its icon, its favicon, or (when that is missing or broken) a tile with its first letter. */
export function CitationsFavicon({ source, size = 20, className = "" }: { source: CitationsSource; size?: 16 | 20 | 24; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = source.favicon && source.favicon !== failed ? source.favicon : null;
  // decode() settles on the image's final state, even when it failed before React attached an error handler.
  const watch = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !src || typeof img.decode !== "function") return;
      let live = true;
      img.decode().catch(() => live && setFailed(src));
      return () => {
        live = false;
      };
    },
    [src],
  );
  const letter = (source.domain ?? hostOf(source.url) ?? source.title).trim().charAt(0).toUpperCase() || "?";
  const box = size === 16 ? "size-4" : size === 24 ? "size-6" : "size-5";
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center overflow-hidden rounded-mini ${box} ${className}`}>
      {source.icon ? (
        <span className="grid size-full place-items-center bg-tint text-ink-muted [&_svg]:size-3.5 [&_svg]:stroke-[1.75]">{source.icon}</span>
      ) : src ? (
        <img ref={watch} src={src} alt="" width={16} height={16} referrerPolicy="no-referrer" onError={() => setFailed(src)} className="size-4 object-contain" />
      ) : (
        <span className="grid size-full place-items-center bg-tint text-caption font-semibold leading-none text-ink-muted">{letter}</span>
      )}
    </span>
  );
}

/** An inline, numbered citation. Hover or focus shows the source; pressing it jumps to the source's row (or opens the source). */
export function CitationsMarker({
  index,
  source,
  idPrefix,
  label,
  side = "top",
  delay = 150,
  labels,
  className = "",
  ref,
  ...rest
}: CitationsMarkerProps) {
  const reduce = useReduceMotion();
  const words = { ...citationsLabels, ...labels };
  const preview = useAgentPreview({ placement: side, delay });
  const merged = useMergeRefs([preview.refs.setReference, ref]);
  const domain = source.domain ?? hostOf(source.url);
  const toRow = Boolean(idPrefix);
  const href = idPrefix ? `#${rowId(idPrefix, source.id)}` : source.url;
  return (
    <>
      <a
        {...preview.getReferenceProps(rest)}
        ref={merged}
        href={href}
        target={!toRow && source.url ? "_blank" : undefined}
        rel={!toRow && source.url ? "noreferrer noopener" : undefined}
        aria-label={`${label ?? fillLabel(words.source, { index })}${!toRow && source.url ? `, ${words.newTab}` : ""}`}
        className={`relative mx-0.5 inline-grid h-5 min-w-5 -translate-y-px place-items-center after:absolute after:-inset-0.5 after:content-[""] rounded-full bg-tint px-1.5 align-middle text-caption font-medium leading-none tabular-nums text-ink-muted no-underline transition-colors hover:bg-ink/10 hover:text-ink ${preview.open ? "bg-ink/10 text-ink" : ""} ${ring} ${className}`}
      >
        {index}
      </a>
      <AgentPreview preview={preview} reduce={reduce} className="w-[300px] max-w-[calc(100vw-16px)] rounded-menu bg-float p-3 text-start shadow-floating">
        <span className="flex items-center gap-2">
          <CitationsFavicon source={source} />
          <span className="min-w-0 flex-1 truncate text-caption leading-4 text-ink-muted">{domain ?? fillLabel(words.source, { index })}</span>
          <span className="shrink-0 text-caption font-medium leading-4 tabular-nums text-ink-muted">{index}</span>
        </span>
        <span className="mt-2 line-clamp-2 block text-label font-medium leading-5 text-ink">{source.title}</span>
        {source.excerpt && <span className="mt-1 line-clamp-3 block text-caption leading-[18px] text-ink-muted">{source.excerpt}</span>}
      </AgentPreview>
    </>
  );
}

/** The favicons of the first few sources, overlapping: a hint of where an answer comes from. */
export function CitationsStack({ sources, limit = 3, className = "" }: { sources: CitationsSource[]; limit?: number; className?: string }) {
  return (
    <span aria-hidden className={`flex -space-x-1.5 ${className}`}>
      {sources.slice(0, limit).map((s) => (
        <span key={s.id} className="grid size-6 place-items-center rounded-full bg-panel ring-2 ring-panel">
          <CitationsFavicon source={s} size={16} />
        </span>
      ))}
    </span>
  );
}

/** The numbered sources under an answer, folded behind a "Sources" toggle. Markers with the same `idPrefix` open it at their row. */
export function Citations({
  sources,
  title = "Sources",
  open,
  defaultOpen = false,
  onOpenChange,
  idPrefix,
  labels,
  className = "",
  ...rest
}: CitationsProps) {
  const words = { ...citationsLabels, ...labels };
  const reduce = useReduceMotion();
  const uid = useId();
  const prefix = idPrefix ?? `citations-${uid.replace(/[^\w-]/g, "")}`;
  const listId = `${prefix}-list`;
  const [isOpen, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const [lit, setLit] = useState<string>();

  // A marker links to its row. While the list is folded that row is hidden, so the jump would land on nothing: open
  // the list, light the row, and move focus there (which also scrolls it into view).
  const latest = useRef({ isOpen, setOpen, sources });
  useLayoutEffect(() => {
    latest.current = { isOpen, setOpen, sources };
  });
  useEffect(() => {
    const reveal = (hash: string) => {
      const now = latest.current;
      const source = now.sources.find((s) => rowId(prefix, s.id) === hash);
      if (!source) return false;
      if (!now.isOpen) now.setOpen(true);
      setLit(source.id);
      window.setTimeout(() => document.getElementById(hash)?.focus({ preventScroll: false }), 0);
      return true;
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#']");
      if (link && reveal(decodeURIComponent(link.getAttribute("href")?.slice(1) ?? ""))) event.preventDefault();
    };
    const onHash = () => reveal(decodeURIComponent(window.location.hash.slice(1)));
    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHash);
    };
  }, [prefix]);

  return (
    <div {...rest} className={`w-full ${className}`}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setOpen(!isOpen)}
        className={`-ms-1.5 flex min-h-8 items-center gap-2 rounded-full py-1 ps-1.5 pe-2 text-start text-label font-medium leading-5 text-ink-muted transition-colors hover:text-ink ${ring}`}
      >
        <BookOpenText aria-hidden size={16} strokeWidth={1.5} className="shrink-0" />
        <span>{title}</span>
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-tint px-1.5 text-caption leading-none tabular-nums">
          <span aria-hidden>{sources.length}</span>
          <span className="sr-only">, {sources.length}</span>
        </span>
        {!isOpen && <CitationsStack sources={sources} className="ms-0.5" />}
        <motion.span aria-hidden className="flex shrink-0" animate={{ rotate: isOpen ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
          <ChevronDown size={16} strokeWidth={1.5} />
        </motion.span>
      </button>

      <AgentDisclosure id={listId} open={isOpen} reduce={reduce}>
        <ol className="mt-1 flex flex-col gap-0.5 pb-1">
          {sources.map((s, i) => {
            const domain = s.domain ?? hostOf(s.url);
            const here = s.id === lit;
            const body = (
              <>
                <CitationsFavicon source={s} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="line-clamp-2 text-label font-medium leading-5 text-ink">{s.title}</span>
                  {domain && <span className="truncate text-caption leading-4 text-ink-muted">{domain}</span>}
                </span>
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-tint px-1.5 text-caption font-medium leading-none tabular-nums text-ink-muted">
                  <span aria-hidden>{i + 1}</span>
                  <span className="sr-only">{fillLabel(words.source, { index: i + 1 })}</span>
                </span>
                {s.url && (
                  <>
                    <ExternalLink aria-hidden size={14} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
                    <span className="sr-only">, {words.newTab}</span>
                  </>
                )}
              </>
            );
            const cls = `flex min-h-9 items-center gap-2.5 rounded-control-sm px-2 py-1 transition-colors duration-200 ${here ? "bg-signal-wash" : "hover:bg-ink/[0.04]"} ${ring}`;
            return (
              <li key={s.id}>
                {s.url ? (
                  <a id={rowId(prefix, s.id)} href={s.url} target="_blank" rel="noreferrer noopener" className={cls}>
                    {body}
                  </a>
                ) : (
                  <div id={rowId(prefix, s.id)} tabIndex={-1} className={cls}>
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </AgentDisclosure>
    </div>
  );
}
