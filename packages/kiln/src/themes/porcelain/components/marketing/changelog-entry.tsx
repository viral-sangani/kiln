/*!
 * Kiln · Porcelain · Changelog entry
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/changelog-entry.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: native props on the root; the tags and Read more in one `labels` object.
 */
"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export type ChangeKind = "new" | "improved" | "fixed";

export interface ChangeItem {
  /** Which tag it gets: New, Improved or Fixed. */
  kind: ChangeKind;
  /** One line about the change. */
  text: ReactNode;
}

export interface ChangelogAuthor {
  /** Who wrote the notes. */
  name: string;
  /** What they do, e.g. "Head baker". */
  role?: string;
  /** A photo; without it the circle shows the first letter of the name. */
  avatar?: string;
}

/** Every word the entry writes itself. */
export const changelogEntryLabels = {
  new: "New",
  improved: "Improved",
  fixed: "Fixed",
  readMore: "Read more",
  readLess: "Show less",
};

export type ChangelogEntryLabels = typeof changelogEntryLabels;

export interface ChangelogEntryProps extends Omit<ComponentProps<"article">, "title"> {
  /** The release, e.g. "v1.16" or "Spring menu". */
  version: string;
  /** Shown as written, e.g. "Nov 12". Pass `dateTime` for the machine-readable date. */
  date: string;
  /** The machine-readable date, e.g. "2026-11-12". */
  dateTime?: string;
  /** What the release is about, in a few words. */
  title: ReactNode;
  /** The short paragraph under the title. */
  description?: ReactNode;
  /** The list of changes, each with a New, Improved or Fixed tag. */
  changes?: ChangeItem[];
  /** Longer notes behind a "Read more" toggle that opens with a smooth height animation. */
  details?: ReactNode;
  /** Controlled open state of the details. */
  open?: boolean;
  /** Details open at first, when the entry controls itself. */
  defaultOpen?: boolean;
  /** Called when Read more or Show less is pressed. */
  onOpenChange?: (open: boolean) => void;
  /** Who wrote the notes, shown at the foot. */
  author?: ChangelogAuthor;
  /** Heading level of the title, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Replace any built-in word: the tags and Read more / Show less. */
  labels?: Partial<ChangelogEntryLabels>;
}

const spring = { type: "spring", stiffness: 380, damping: 38 } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const outline = "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)]";

/**
 * One release in a product changelog: version and date, title, a short paragraph, the list of changes with a small
 * outline tag each, optional longer notes behind Read more, and an optional author.
 */
export function ChangelogEntry({
  version,
  date,
  dateTime,
  title,
  description,
  changes = [],
  details,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  author,
  headingLevel = 3,
  labels: labelsProp,
  className = "",
  ...rest
}: ChangelogEntryProps) {
  const reduce = useReduceMotion();
  const id = useId();
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const labels = { ...changelogEntryLabels, ...labelsProp };

  return (
    <article aria-labelledby={`${id}-title`} {...rest} className={`w-full max-w-[640px] ${className}`}>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-label leading-5 text-ink-muted">
        <span className={`rounded-full px-2 py-0.5 font-mono text-caption leading-4 text-ink ${outline}`}>{version}</span>
        <time dateTime={dateTime}>{date}</time>
      </p>
      <H id={`${id}-title`} className="mt-3 text-balance text-title-sm font-medium leading-6 tracking-[-0.014em] text-ink">
        {title}
      </H>
      {description && <p className="mt-2 text-pretty text-body leading-[22px] text-ink-muted">{description}</p>}

      {changes.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2.5">
          {changes.map((c, i) => (
            <li key={i} className="flex items-start gap-3 text-body leading-[22px] text-ink">
              {/* Fixed width, so the change lines start on one edge whatever the tag says. */}
              <span className={`mt-px inline-flex h-5 w-[76px] shrink-0 items-center justify-center rounded-full text-caption font-medium leading-4 text-ink-muted ${outline}`}>
                {labels[c.kind]}
              </span>
              <span className="min-w-0 text-pretty">{c.text}</span>
            </li>
          ))}
        </ul>
      )}

      {details && (
        <>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                key="details"
                id={`${id}-details`}
                role="region"
                aria-labelledby={`${id}-toggle`}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : { height: spring, opacity: { duration: 0.2 } }}
                className="overflow-hidden"
              >
                <div className="pt-4 text-pretty text-body leading-[22px] text-ink-muted [&_p+p]:mt-3">{details}</div>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            id={`${id}-toggle`}
            type="button"
            aria-expanded={open}
            aria-controls={open ? `${id}-details` : undefined}
            onClick={() => setOpen(!open)}
            className={`mt-3 -ms-1 inline-flex h-8 items-center gap-1 rounded-full px-1 text-body font-medium text-ink ${focusRing}`}
          >
            {open ? labels.readLess : labels.readMore}
            <motion.span initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="grid size-4 place-items-center text-ink-muted">
              <ChevronDown size={16} strokeWidth={1.5} aria-hidden />
            </motion.span>
          </button>
        </>
      )}

      {author && (
        <div className="mt-4 flex items-center gap-2.5">
          {author.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={author.avatar} alt="" width={28} height={28} className="size-7 shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full bg-panel text-caption font-medium text-ink ${outline}`}>
              {author.name.charAt(0).toUpperCase()}
            </span>
          )}
          <p className="min-w-0 truncate text-label leading-5">
            <span className="font-medium text-ink">{author.name}</span>
            {author.role && <span className="text-ink-muted"> · {author.role}</span>}
          </p>
        </div>
      )}
    </article>
  );
}
