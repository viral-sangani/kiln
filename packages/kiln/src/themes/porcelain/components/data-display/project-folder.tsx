/*!
 * Kiln · Porcelain · ProjectFolder
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/project-folder.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the overlay is a native <dialog> opened with showModal() (src/core/modal.ts) that mounts where
 * useLayerHost says, instead of a fixed portal with its own focus trap and scroll lock; opaque Porcelain surfaces in
 * place of frosted glass; Kiln's Icon button, controllable state, motion tokens and reduced-motion hook; the overlay
 * names its count as its description; English copy without the message catalogue.
 */
"use client";

import { useCallback, useId, useRef, type ComponentProps, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, motion, useIsPresent, type Transition } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useLayerHost } from "../../../../core/layer.js";
import { useModal } from "../../../../core/modal.js";
import { useHoverCapable } from "../../../../core/media.js";
import { fillLabel } from "../../../../core/controls.js";
import { IconButton } from "../actions/icon-button.js";

export interface ProjectFolderPreview {
  /** Unique key; it carries the card from the folder to the overlay. */
  id: string;
  /** What the card shows, e.g. an <img> with alt text, or a file thumbnail. */
  content: ReactNode;
}

type NativeButton = Omit<ComponentProps<"button">, "children" | "title" | "type" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ProjectFolderProps extends NativeButton {
  /** The folder's name, on its front and as the overlay's heading, e.g. "Brand refresh". */
  title: string;
  /** Text beside the count, e.g. "Edited 2 days ago". */
  description?: ReactNode;
  /** Cards that fan out of the folder and fill the overlay. The first five show. */
  previews?: ProjectFolderPreview[];
  /** The number in the count, e.g. 24 when the folder holds more files than it previews. Defaults to the previews. */
  count?: number;
  /** The singular noun counted, e.g. "image". */
  itemLabel?: string;
  /** Its plural, e.g. "images". Defaults to `itemLabel` with an s. */
  itemLabelPlural?: string;
  /** Whether the lid is tipped and the cards fanned out. Controlled. */
  open?: boolean;
  /** Whether the lid starts tipped, uncontrolled. */
  defaultOpen?: boolean;
  /** Called as hover, focus or the overlay tip the lid open or shut. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the overlay with every card is showing. Controlled. */
  expanded?: boolean;
  /** Whether the overlay shows at first, uncontrolled. */
  defaultExpanded?: boolean;
  /** Called when the overlay opens or closes, e.g. to load full-size files. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Names the overlay's close button, e.g. "Close Brand refresh". Defaults to `labels.close`. */
  closeLabel?: string;
  /** Every word the folder writes itself, e.g. `{ close: "Fermer {title}", count: "{count} {noun}" }`. */
  labels?: Partial<ProjectFolderLabels>;
  /** The folder's <button>. */
  ref?: Ref<HTMLButtonElement>;
}

/** Every word ProjectFolder writes itself. `{name}` slots are filled in. */
export interface ProjectFolderLabels {
  /** "Close {title}": the overlay's close button. */
  close: string;
  /** "{count} {noun}": the count under the folder, with `itemLabel` or its plural. */
  count: string;
}

const DEFAULT_LABELS: ProjectFolderLabels = {
  close: "Close {title}",
  count: "{count} {noun}",
};

const MAX_PREVIEWS = 5;

/** Where card `index` of `count` rests in the folder: fanned around the middle, the centre card on top. */
function fan(index: number, count: number) {
  const offset = index - (count - 1) / 2;
  const distance = Math.abs(offset);
  return {
    x: offset * 44,
    y: 8 - Math.max(0, 2 - distance) * 8,
    rotate: offset * 6,
    scale: distance === 0 ? 1.04 : distance === 1 ? 0.95 : 0.88,
    opacity: distance === 0 ? 1 : distance === 1 ? 0.78 : 0.58,
    zIndex: 10 - distance,
  };
}

/**
 * A folder of files. Hover or focus it and the lid tips forward as the cards inside fan out; press it and the cards
 * fly into an overlay that shows them all, and fly back in when it closes.
 */
export function ProjectFolder({
  title,
  description,
  previews = [],
  count = previews.length,
  itemLabel = "file",
  itemLabelPlural,
  open,
  defaultOpen = false,
  onOpenChange,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  closeLabel,
  labels,
  disabled = false,
  onClick,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  className = "",
  ref,
  ...rest
}: ProjectFolderProps) {
  const reduce = useReduceMotion();
  const canHover = useHoverCapable();
  const groupId = useId();
  const dialogId = useId();
  const [lid, setLid] = useControllableState(open, defaultOpen, onOpenChange);
  const [shown, setShown] = useControllableState(expanded, defaultExpanded, onExpandedChange);
  const items = previews.slice(0, MAX_PREVIEWS);
  const isExpanded = shown && items.length > 0;
  const isOpen = lid || isExpanded;
  const text = { ...DEFAULT_LABELS, ...labels };
  const countText = fillLabel(text.count, { count, noun: count === 1 ? itemLabel : (itemLabelPlural ?? `${itemLabel}s`) });
  const transition: Transition = reduce ? { duration: 0 } : springs.glide;

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const hovered = useRef(false);
  const focused = useRef(false);
  // Focus coming back from the overlay mustn't tip the lid open again.
  const restoring = useRef(false);
  const host = useLayerHost(buttonRef, isExpanded);

  const setButton = useCallback(
    (node: HTMLButtonElement | null) => {
      buttonRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const setOpen = (next: boolean) => {
    if (!disabled && next !== lid) setLid(next);
  };
  const close = () => {
    restoring.current = true;
    setShown(false);
    setOpen(false);
  };

  return (
    <LayoutGroup id={groupId}>
      <motion.button
        {...rest}
        ref={setButton}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? dialogId : undefined}
        data-open={isOpen ? "" : undefined}
        onPointerEnter={(e: PointerEvent<HTMLButtonElement>) => {
          onPointerEnter?.(e);
          if (!canHover || e.pointerType !== "mouse") return;
          hovered.current = true;
          setOpen(true);
        }}
        onPointerLeave={(e: PointerEvent<HTMLButtonElement>) => {
          onPointerLeave?.(e);
          hovered.current = false;
          if (!isExpanded) setOpen(focused.current);
        }}
        onFocus={(e) => {
          onFocus?.(e);
          if (restoring.current) {
            restoring.current = false;
            return;
          }
          focused.current = true;
          setOpen(true);
        }}
        onBlur={(e) => {
          onBlur?.(e);
          focused.current = false;
          if (!isExpanded) setOpen(hovered.current);
        }}
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          onClick?.(e);
          if (e.defaultPrevented || items.length === 0) return;
          setOpen(true);
          setShown(true);
        }}
        whileTap={reduce || disabled ? undefined : { scale: 0.98 }}
        transition={springs.snap}
        className={`relative block h-56 w-72 max-w-full shrink-0 select-none rounded-panel-lg text-start outline-none [perspective:1200px] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
      >
        {/* The back of the folder, tipping away a little as the lid opens. */}
        <motion.span
          aria-hidden
          initial={false}
          animate={{ rotateX: isOpen && !reduce ? 15 : 0 }}
          transition={transition}
          className="absolute inset-0 rounded-panel-lg border border-line-soft bg-inset [transform-origin:center_bottom]"
        />
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute left-1/2 top-0 block size-0">
            <AnimatePresence initial={false}>
              {!isExpanded &&
                items.map((preview, index) => {
                  const rest = fan(index, items.length);
                  const pose =
                    isOpen && !reduce
                      ? { x: rest.x * 1.4, y: rest.y - 8, rotate: rest.rotate * 1.3, scale: rest.scale * 1.02, opacity: Math.min(1, rest.opacity + 0.18) }
                      : { x: rest.x, y: rest.y, rotate: rest.rotate, scale: rest.scale, opacity: rest.opacity };
                  return (
                    <motion.span
                      key={preview.id}
                      layoutId={reduce ? undefined : `${groupId}-${preview.id}`}
                      initial={false}
                      animate={pose}
                      transition={transition}
                      className="absolute left-0 top-0 -ml-12 block h-40 w-24 overflow-hidden rounded-nested border border-line-soft bg-panel shadow-resting dark:bg-float"
                      style={{ zIndex: rest.zIndex }}
                    >
                      {preview.content}
                    </motion.span>
                  );
                })}
            </AnimatePresence>
          </span>
        </span>
        {/* The front: tips toward the reader, from its bottom edge, to show the cards. */}
        <motion.span
          initial={false}
          animate={{ rotateX: isOpen && !reduce ? -25 : 0 }}
          transition={transition}
          className="absolute inset-x-0 bottom-0 z-20 block overflow-hidden rounded-panel-lg border border-line-soft bg-panel shadow-resting [backface-visibility:hidden] [transform-origin:center_bottom] dark:bg-float"
        >
          <span className="flex h-16 items-center px-4">
            <span className="line-clamp-2 text-title font-medium leading-tight text-ink">{title}</span>
          </span>
          <span className="flex h-12 items-center justify-between gap-3 border-t border-line-soft px-4">
            <span className="shrink-0 text-body font-medium text-ink">{countText}</span>
            {description && <span className="truncate text-body text-ink-muted">{description}</span>}
          </span>
        </motion.span>
      </motion.button>
      {host.root &&
        createPortal(
          <AnimatePresence>
            {isExpanded && (
              <ProjectFolderOverlay
                key="overlay"
                id={dialogId}
                title={title}
                countText={countText}
                closeLabel={closeLabel ?? fillLabel(text.close, { title })}
                items={items}
                groupId={groupId}
                reduce={reduce}
                close={close}
                returnFocus={() => buttonRef.current}
              />
            )}
          </AnimatePresence>,
          host.root,
        )}
    </LayoutGroup>
  );
}

interface OverlayProps {
  id: string;
  title: string;
  countText: string;
  closeLabel: string;
  items: ProjectFolderPreview[];
  groupId: string;
  reduce: boolean;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}

function ProjectFolderOverlay({ id, title, countText, closeLabel, items, groupId, reduce, close, returnFocus }: OverlayProps) {
  const present = useIsPresent();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const countId = useId();
  const pressedGutter = useRef(false);
  const modal = useModal(dialog, { active: present, onEscape: close, initialFocus: () => closeButton.current, returnFocus });
  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  // A press that starts and ends on the space around the heading and cards closes the overlay.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    pressedGutter.current = !(e.target as Element).closest("[data-folder-content]");
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedGutter.current && !(e.target as Element).closest("[data-folder-content]")) close();
    pressedGutter.current = false;
  };

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-labelledby={titleId}
      aria-describedby={countId}
      aria-modal="true"
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={modal.onKeyDown}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none"
    >
      <motion.div aria-hidden className="absolute inset-0 bg-page/90 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: fadeOut }} transition={fadeIn} />
      <div className="@container absolute inset-0 flex items-start justify-center overflow-y-auto px-6 py-8 sm:items-center" onPointerDown={down} onClick={click}>
        <div className="w-full max-w-[61rem]">
          <motion.div
            data-folder-content=""
            initial={{ opacity: 0, y: reduce ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -8, transition: fadeOut }}
            transition={fadeIn}
            className="mb-6 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <h2 id={titleId} className="text-title font-medium leading-tight text-ink">
                {title}
              </h2>
              <p id={countId} className="mt-1 text-body text-ink-muted">
                {countText}
              </p>
            </div>
            <IconButton ref={closeButton} aria-label={closeLabel} variant="outline" shape="circle" size="lg" onClick={close}>
              <X strokeWidth={1.75} />
            </IconButton>
          </motion.div>
          <ul className="grid grid-cols-2 place-items-center gap-3 @lg:grid-cols-3 @4xl:grid-cols-5">
            {items.map((preview) => (
              <li key={preview.id} data-folder-content="" className="w-full max-w-40">
                <motion.div
                  layoutId={reduce ? undefined : `${groupId}-${preview.id}`}
                  initial={reduce ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : undefined}
                  transition={reduce ? fadeIn : springs.glide}
                  className="aspect-[3/4] w-full overflow-hidden rounded-panel border border-line-soft bg-panel shadow-resting dark:bg-float"
                >
                  {preview.content}
                </motion.div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
