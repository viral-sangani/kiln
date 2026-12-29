/*!
 * Kiln · Porcelain · Bloom menu
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/bloom-menu.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: items carry an id, their own onSelect and a disabled flag; the trigger's text, icon and the
 * number of columns are props; the open state is a pair; Escape is claimed, so a dialog around the menu stays open;
 * the corners follow the roundness dial; Porcelain surfaces, the shared press-outside helper and Kiln's motion
 * tokens; with reduced motion the button and the menu swap without the morph.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { roundnessOf, usePressOutside } from "../../../../core/gestures.js";
import { inLayerScope } from "../../../../core/layer.js";
import { isRtl, logicalKey } from "../../../../core/controls.js";

export interface BloomMenuItem {
  /** Unique key, e.g. "doc". */
  id: string;
  /** Text under the icon, e.g. "Doc". */
  label: string;
  /** A 20 px glyph above the label, e.g. `<FileText />`. */
  icon: ReactNode;
  /** Shows the item but stops it being picked. */
  disabled?: boolean;
  /** Runs when this item is picked, before the menu's `onSelect`. */
  onSelect?: () => void;
}

export interface BloomMenuProps extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  /** The cells of the grid, in reading order. */
  items: BloomMenuItem[];
  /** Called with the picked item; the menu then closes and focus returns to the trigger. */
  onSelect?: (item: BloomMenuItem) => void;
  /** The trigger's text and the menu's heading. Default "Create". */
  label?: string;
  /** The trigger's glyph after its text. Default a plus. */
  icon?: ReactNode;
  /** Cells per row. Default 3. */
  columns?: number;
  /** Whether the menu is open, when you control it. */
  open?: boolean;
  /** Whether the menu is open at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the menu opens and false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /** The words it writes itself, e.g. { close: "Fermer le menu" }. */
  labels?: Partial<BloomMenuLabels>;
}

/** The words Bloom menu writes itself. */
export interface BloomMenuLabels {
  /** Names the button that folds the menu back. */
  close: string;
}

const LABELS: BloomMenuLabels = { close: "Close menu" };

/** Porcelain's pill and large panel radii at roundness 1. */
const PILL = 22;
const PANEL = 22;
const TRIGGER = { width: 144, height: 44 };
const CELL = 92;
const HEADER = 48;
// Folder-open feel: a touch of overshoot as the panel grows, kept subtle.
const MORPH = { type: "spring", stiffness: 300, damping: 32, mass: 0.9 } as const;

/**
 * A button that blooms into a grid of actions, growing from its own centre, and folds back into the button when
 * an action is picked.
 */
export function BloomMenu({
  items,
  onSelect,
  label = "Create",
  icon = <Plus />,
  columns = 3,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  className = "",
  ref,
  ...rest
}: BloomMenuProps) {
  const menuSkin = useSkin("menu", "float");
  const fieldSkin = useSkin("field", "control");
  const reduce = useReduceMotion();
  const uid = useId();
  const menuId = `${uid}-menu`;
  const headingId = `${uid}-heading`;
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [active, setActive] = useState(0);
  const [roundness, setRoundness] = useState(1);
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const trigger = useRef<HTMLButtonElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  // The trigger is gone while the menu is open, so focus can only go back to it once it has mounted again.
  const restore = useRef(false);
  const cols = Math.max(1, Math.min(columns, items.length || 1));
  const rows = Math.ceil(items.length / cols);
  const at = Math.min(active, Math.max(items.length - 1, 0));

  const close = (returnFocus: boolean) => {
    if (returnFocus && root.current?.contains(document.activeElement)) restore.current = true;
    setOpen(false);
  };

  // Opening starts on the first cell.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) setActive(0);
  }

  useEffect(() => {
    if (root.current) setRoundness(roundnessOf(root.current));
  }, [open]);

  useEffect(() => {
    if (open) {
      cells.current[at]?.focus({ preventScroll: true });
      return;
    }
    if (!restore.current) return;
    restore.current = false;
    trigger.current?.focus();
  }, [open, at]);

  usePressOutside(open, root, () => close(false));

  const pick = (item: BloomMenuItem) => {
    if (item.disabled) return;
    item.onSelect?.();
    onSelect?.(item);
    close(true);
  };

  const onGridKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = items.length - 1;
    const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    let next: number | null = null;
    // Left and right follow the writing direction.
    const key = logicalKey(event.key, isRtl(event.currentTarget));
    if (key in steps) {
      const target = at + steps[key]!;
      next = target < 0 || target > last ? at : target;
    } else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
  };

  const morph = reduce ? { duration: 0 } : MORPH;
  const width = `min(86vw, ${Math.max(cols * 132, 300)}px)`;
  const height = HEADER + rows * CELL + 2;

  return (
    <div {...rest} ref={rootRef} className={`relative inline-flex ${className}`}>
      {/* Holds the trigger's place, so the page does not move when the menu opens over it. */}
      <div aria-hidden style={TRIGGER} />

      {/* A box the size of the open panel, centred on the trigger: both shapes share its centre, so the morph grows
          from the middle out in every direction. Its size is fixed while it animates, so the centring never drifts. */}
      <div
        style={{ width, height }}
        className="pointer-events-none absolute left-1/2 top-1/2 z-30 grid -translate-x-1/2 -translate-y-1/2 place-items-center [&>*]:pointer-events-auto"
      >
        {/* popLayout takes the leaving shape out of the grid at once, so the box never holds both. */}
        <AnimatePresence initial={false} mode="popLayout">
          {open ? (
            <motion.div
              {...menuSkin?.host}
              key="panel"
              layoutId={reduce ? undefined : uid}
              transition={morph}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                // Claimed, so a dialog around the menu stays open.
                event.preventDefault();
                event.stopPropagation();
                close(true);
              }}
              // Focus leaving the open menu closes it, as a press outside does.
              onBlur={(event) => {
                const next = event.relatedTarget;
                if (next instanceof Node && !root.current?.contains(next) && inLayerScope(root.current, next)) close(false);
              }}
              style={{ width, borderRadius: PANEL * roundness }}
              className="overflow-hidden bg-float shadow-floating"
            >
              {menuSkin?.layer}
              {/* `layout` undoes the box's scaling while it morphs, so the content stays crisp. */}
              <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.12, duration: reduce ? 0 : 0.2 }}>
                <div className="flex h-12 items-center justify-between border-b border-line-soft ps-4 pe-2">
                  <span id={headingId} className="text-label font-medium text-ink-muted">
                    {label}
                  </span>
                  <button
                    type="button"
                    onClick={() => close(true)}
                    aria-label={labels?.close ?? LABELS.close}
                    className="grid size-8 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </div>

                <motion.div
                  // An iris: the grid opens from a small box at its centre out to the corners.
                  initial={reduce ? false : { clipPath: "inset(45% 34% 45% 34%)" }}
                  animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  transition={{ delay: reduce ? 0 : 0.08, duration: reduce ? 0 : 0.45, ease: easings.out }}
                  id={menuId}
                  role="menu"
                  aria-labelledby={headingId}
                  onKeyDown={onGridKey}
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                  className="grid"
                >
                  {items.map((item, index) => {
                    const col = index % cols;
                    const row = Math.floor(index / cols);
                    // Each cell waits by its distance from the centre, so the corners arrive together.
                    const distance = Math.hypot(col - (cols - 1) / 2, row - (rows - 1) / 2);
                    return (
                      <button
                        key={item.id}
                        ref={(node) => {
                          cells.current[index] = node;
                        }}
                        type="button"
                        role="menuitem"
                        tabIndex={index === at ? 0 : -1}
                        aria-disabled={item.disabled || undefined}
                        onFocus={() => setActive(index)}
                        onClick={() => pick(item)}
                        style={{ height: CELL }}
                        // Still cells with hairlines, so the grid lines never flicker as the content staggers in.
                        className={`flex items-center justify-center px-3 text-ink-muted outline-none transition-colors focus-visible:bg-tint focus-visible:text-ink ${
                          item.disabled ? "cursor-not-allowed opacity-50" : "hover:bg-tint hover:text-ink"
                        } ${col !== cols - 1 ? "border-e border-line-soft" : ""} ${row < rows - 1 ? "border-b border-line-soft" : ""}`}
                      >
                        <motion.span
                          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85, filter: "blur(6px)" }}
                          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                          transition={reduce ? { duration: 0 } : { ...springs.snap, delay: 0.1 + distance * 0.07 }}
                          className="flex flex-col items-center gap-2 [&_svg]:size-5"
                        >
                          {item.icon}
                          <span className="text-body font-medium">{item.label}</span>
                        </motion.span>
                      </button>
                    );
                  })}
                </motion.div>
              </motion.div>
            </motion.div>
          ) : (
            <motion.button
              {...fieldSkin?.host}
              key="trigger"
              ref={trigger}
              type="button"
              layoutId={reduce ? undefined : uid}
              transition={morph}
              aria-haspopup="menu"
              aria-expanded={false}
              onClick={() => setOpen(true)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                event.preventDefault();
                setOpen(true);
              }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              style={{ ...TRIGGER, borderRadius: PILL * roundness }}
              className="inline-flex items-center justify-center bg-panel text-body font-medium text-ink shadow-control outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              {fieldSkin?.layer}
              {/* Its own `layout` keeps the label crisp while the box morphs. */}
              <motion.span layout className="inline-flex items-center gap-2 whitespace-nowrap [&_svg]:size-4">
                {label}
                <span aria-hidden className="contents">
                  {icon}
                </span>
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
