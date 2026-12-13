/*!
 * Kiln · Porcelain · Dynamic island
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/dynamic-island.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the inverse contrast tokens and the panel radius (so the roundness dial reaches it); props
 * extend the native div; the live region can be turned off; the shared measuring hook, which keeps the natural size
 * where nothing can be measured; Kiln's reduced-motion hook, with instant exits.
 */
"use client";

import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useElementSize } from "../../../../core/gestures.js";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface DynamicIslandProps extends NativeDiv {
  /** The view that shows, by its `id`, e.g. "call". Null or left out shows the compact pill. */
  view?: string | null;
  /** The compact pill's content while no view shows, e.g. `<><Mic /> 0:42</>`. */
  compact?: ReactNode;
  /** The views: `<DynamicIslandView id="call">…</DynamicIslandView>` elements. */
  children?: ReactNode;
  /** Announces what the island shows to screen readers as it changes. On by default; turn it off for a view that holds a form. */
  live?: boolean;
}

export interface DynamicIslandViewProps {
  /** Shows while the island's `view` matches it, e.g. "timer". */
  id: string;
  /** The view's content: a call, a timer, a download. Give it a fixed width that fits the screen, e.g. `w-60`. */
  children: ReactNode;
  /** Classes for the view's wrapper. Default padding is px-5 py-4. */
  className?: string;
}

const IslandView = createContext<string | null | undefined>(undefined);

// One long glide with barely any bounce, the same both ways. The shell animates real width and height (not scale),
// so nothing inside is ever distorted.
const SHELL = { type: "spring", duration: 0.7, bounce: 0.18 } as const;
// The content gets a little more life than the shell.
const CONTENT = { type: "spring", duration: 0.7, bounce: 0.3 } as const;

function Slot({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  const reduce = useReduceMotion();
  return (
    <motion.div
      key={id}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -8, filter: "blur(5px)" }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      // Sucked up into the pill: fast and blur-free, before the shrinking shell can clip it.
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.9, y: -6, transition: { duration: 0.08, ease: easings.out } }}
      transition={reduce ? { duration: 0.15 } : CONTENT}
      style={{ transformOrigin: "top center" }}
      className={`flex items-center justify-center ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * A black pill that springs open into a larger card for live activity (a call, a timer, a download) and folds back
 * when it ends, like the island at the top of a phone. Top-align it in its parent so it unfurls downward.
 */
export function DynamicIsland({ view = null, compact, children, live = true, className = "", ...rest }: DynamicIslandProps) {
  const reduce = useReduceMotion();
  const [sizer, size] = useElementSize();
  const expanded = view !== null;
  const context = useMemo(() => view, [view]);

  return (
    <IslandView.Provider value={context}>
      <motion.div
        {...rest}
        role={live ? "status" : rest.role}
        aria-live={live ? "polite" : rest["aria-live"]}
        initial={false}
        animate={size ? { width: size.width, height: size.height } : { width: "auto", height: "auto" }}
        transition={reduce ? { duration: 0 } : SHELL}
        data-state={expanded ? "expanded" : "compact"}
        // items-start pins the content to the top edge while the shell springs, so opening reads as unfurling
        // downward out of the pill. The radius never animates: the browser clamps it to half the height.
        className={`relative inline-flex max-w-full items-start justify-center overflow-hidden rounded-panel-lg bg-contrast text-on-contrast shadow-floating ${className}`}
      >
        {/* w-max keeps this at the active content's natural size; the shell springs toward it. Its size must not depend
            on the shell (as max-w-full or flex shrinking would make it): one narrow reading would then hold the island
            at that width for good. */}
        <div ref={sizer} className="w-max max-w-[calc(100vw-2rem)] shrink-0">
          <AnimatePresence mode="popLayout" initial={false}>
            {!expanded && compact ? (
              <Slot id="compact" className="min-h-9 min-w-32 gap-2 px-4 py-1.5 text-label font-medium">
                {compact}
              </Slot>
            ) : null}
          </AnimatePresence>
          {children}
        </div>
      </motion.div>
    </IslandView.Provider>
  );
}

/** One view of a Dynamic island, shown while the island's `view` matches its `id`. */
export function DynamicIslandView({ id, children, className = "px-5 py-4" }: DynamicIslandViewProps) {
  const view = useContext(IslandView);
  if (view === undefined) throw new Error("DynamicIslandView must be used inside <DynamicIsland>.");
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {view === id ? (
        <Slot id={id} className={className}>
          {children}
        </Slot>
      ) : null}
    </AnimatePresence>
  );
}
