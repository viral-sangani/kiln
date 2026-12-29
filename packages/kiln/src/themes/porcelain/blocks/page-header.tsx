/*!
 * Kiln · Porcelain · Page header
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/page-header/page-header.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a reusable header that takes your breadcrumbs, title, status, actions, tabs and body, without the
 * sample project, its panels and toasts; Kiln's Breadcrumbs, Tabs, Button, Icon button and Dropdown menu in place of
 * Radix; value / defaultValue / onValueChange for the tab; the body labelled by its tab; token utilities and container
 * queries instead of the CSS module; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ElementType, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition, type Variants } from "motion/react";
import { Ellipsis } from "lucide-react";
import { durations, easings, springs } from "../../../core/motion.js";
import { useScrolledPast } from "../../../core/site-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Breadcrumbs, type BreadcrumbItem, type BreadcrumbsLabels, type BreadcrumbsProps } from "../components/navigation/breadcrumbs.js";
import { fillLabel } from "../../../core/controls.js";
import { Tabs } from "../components/navigation/tabs.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";

export interface PageHeaderAction {
  /** Stable key, e.g. "follow". */
  id: string;
  /** e.g. "Follow". Also the name of an icon-only primary action on a narrow header. */
  label: string;
  /** A 16 px glyph, e.g. `<Bell />`. */
  icon?: ReactNode;
  /** e.g. `() => setFollowing(true)`. */
  onSelect?: () => void;
  disabled?: boolean;
  /** Shows a spinner on the button (not in the menu). */
  loading?: boolean;
  /** "danger" for an action that deletes or cannot be undone, in the menu. */
  tone?: "neutral" | "danger";
}

export interface PageHeaderTab {
  /** Stable id, also what `value` matches, e.g. "issues". */
  value: string;
  /** e.g. "Issues". */
  label: string;
  /** A count after the label, e.g. 12. */
  count?: number | string;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
}

export interface PageHeaderProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Root first; the last one is the current page, e.g. Acme › Projects › Checkout redesign. */
  breadcrumbs?: BreadcrumbItem[];
  /** Called when a crumb is chosen. Call `event.preventDefault()` to route in your app. */
  onBreadcrumbNavigate?: BreadcrumbsProps["onNavigate"];
  /** e.g. "Checkout redesign". Also names the section and the compact "back to top" button. */
  title: string;
  /** Beside the title, and in the condensed bar, e.g. `<Badge tone="success" dot>On track</Badge>`. */
  status?: ReactNode;
  /** One or two lines under the title. */
  description?: ReactNode;
  /** A row of small facts under the description, e.g. members, owner and a due date. */
  meta?: ReactNode;
  /** Secondary actions as buttons. When the header is too narrow for them, they fold into the overflow menu. */
  actions?: PageHeaderAction[];
  /** Rows that always live in the overflow menu, e.g. Copy link and Archive. */
  menu?: DropdownMenuEntry[];
  /** The one primary action at the end, e.g. "New issue". On a very narrow header only its icon shows. */
  primaryAction?: PageHeaderAction | null;
  /** Sections under the title, e.g. Overview, Issues, Updates. */
  tabs?: PageHeaderTab[];
  /** The current tab (controlled), e.g. "issues". */
  value?: string;
  /** The first tab shown when uncontrolled. Defaults to the first tab. */
  defaultValue?: string;
  /** Called with the tab's value when another tab is chosen. */
  onValueChange?: (value: string) => void;
  /** Names the tab row (default "Sections"). */
  tabsLabel?: string;
  /** The page body under the header. A function gets the current tab, e.g. `(tab) => <IssueList filter={tab} />`. */
  children?: ReactNode | ((value: string | undefined) => ReactNode);
  /** Scrolling the body condenses the header to one row with the title (default true). Give the header a height so the body scrolls. */
  condense?: boolean;
  /** Level of the title (default 1). */
  headingLevel?: 1 | 2 | 3 | 4;
  /** Replaces the words the header writes itself, e.g. `{ moreActions: "Weitere Aktionen" }`. */
  labels?: Partial<PageHeaderLabels>;
  /** Replaces the breadcrumbs' own words, e.g. `{ more: (n) => `${n} weitere` }`. */
  breadcrumbsLabels?: Partial<BreadcrumbsLabels>;
}

/** Every word the header writes itself, for translation. */
export interface PageHeaderLabels {
  /** Names the condensed bar's title, which scrolls back up: "{title}, back to top". */
  backToTop: string;
  /** Names the overflow menu's button: "More actions". */
  moreActions: string;
  /** Names the body when there are no tabs: "{title} content". */
  content: string;
}

const DEFAULT_LABELS: PageHeaderLabels = {
  backToTop: "{title}, back to top",
  moreActions: "More actions",
  content: "{title} content",
};

/** The header condenses past 16 px of scroll and opens again only near the top, so it never flickers at the edge. */
const CONDENSE_AT = 16;
const EXPAND_AT = 4;
/** Secondary actions fold into the menu when the breadcrumbs would get less room than this, and return with some slack. */
const LEAD_MIN = 240;
const LEAD_RETURN = 272;
const still: Transition = { duration: 0 };

/** The body slides a few pixels toward the tab that was chosen. */
const panelSlide: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 12 }),
  center: { opacity: 1, x: 0, transition: { x: springs.glide, opacity: { duration: durations.base, ease: easings.out } } },
  exit: (direction: number) => ({ opacity: 0, x: direction * -8, transition: { duration: durations.instant } }),
};
const panelFade: Variants = { enter: { opacity: 0 }, center: { opacity: 1, transition: { duration: durations.instant } }, exit: { opacity: 0, transition: { duration: 0 } } };

/**
 * The top of an app page: breadcrumbs, a title with its status, a description and facts, actions, and section tabs
 * over a scrolling body. Scrolling condenses it to one row where the title takes the breadcrumbs' place and leads back
 * to the top; when the header narrows, secondary actions fold into the overflow menu and the primary one keeps its icon.
 */
export function PageHeader({
  breadcrumbs,
  onBreadcrumbNavigate,
  title,
  status,
  description,
  meta,
  actions = [],
  menu = [],
  primaryAction,
  tabs,
  value,
  defaultValue,
  onValueChange,
  tabsLabel = "Sections",
  children,
  condense = true,
  headingLevel = 1,
  labels,
  breadcrumbsLabels,
  className = "",
  ...rest
}: PageHeaderProps) {
  const id = useId();
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as ElementType;
  const [tab, setTab] = useControllableState<string | null>(value, defaultValue ?? tabs?.[0]?.value ?? null, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  const current = tab ?? undefined;
  const [direction, setDirection] = useState(1);
  const bar = useRef<HTMLDivElement>(null);
  const folding = useRef<HTMLDivElement>(null);
  const trailing = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const condensed = useScrolledPast(CONDENSE_AT, body, { enabled: condense, release: EXPAND_AT });
  const [layout, setLayout] = useState({ measured: false, collapsed: false, animate: false });

  // Only the bar's width is watched, so a label that grows (Follow to Following) never folds the button just pressed.
  // The first measurement applies at once; later changes fold the actions with a spring.
  useEffect(() => {
    const row = bar.current;
    const folded = folding.current;
    const fixed = trailing.current;
    if (!row || !folded || !fixed) return;
    const measure = () => {
      if (!row.clientWidth) return;
      const room = row.clientWidth - folded.offsetWidth - fixed.offsetWidth - 16;
      setLayout((was) => {
        const collapsed = was.measured && was.collapsed ? room < LEAD_RETURN : room < LEAD_MIN;
        return was.measured && was.collapsed === collapsed ? was : { measured: true, collapsed, animate: was.measured };
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [actions.length]);

  const chooseTab = (next: string) => {
    if (!tabs) return;
    const from = tabs.findIndex((item) => item.value === current);
    const to = tabs.findIndex((item) => item.value === next);
    setDirection(to >= from ? 1 : -1);
    setTab(next);
    // Switching while condensed shows the top of the new body and keeps the compact bar.
    const node = body.current;
    if (node && node.scrollTop > CONDENSE_AT + 1) node.scrollTop = CONDENSE_AT + 1;
  };

  const backToTop = () => {
    body.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    titleRef.current?.focus({ preventScroll: true });
  };

  const folded = layout.collapsed ? actions : [];
  const menuItems: DropdownMenuEntry[] = [
    ...folded.map((action) => ({ id: action.id, label: action.label, icon: action.icon, disabled: action.disabled, tone: action.tone, onSelect: action.onSelect })),
    ...(folded.length && menu.length ? [{ type: "separator" as const, id: `${id}-fold` }] : []),
    ...menu,
  ];

  /** Leaving text fades fast; arriving text settles on the spring with a short blur. */
  const swap = (entering: boolean): Transition =>
    reduce
      ? still
      : { ...springs.glide, opacity: { duration: entering ? durations.base : durations.fast, ease: easings.out, delay: entering ? 0.05 : 0 }, filter: { duration: entering ? durations.base : durations.fast } };
  const shown = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
  const activeTab = tabs?.find((item) => item.value === current);
  const content = typeof children === "function" ? children(current) : children;

  return (
    <section
      {...rest}
      aria-labelledby={`${id}-title`}
      data-measured={layout.measured || undefined}
      className={`@container group/page relative flex min-w-0 flex-col overflow-hidden bg-panel kiln-glass-panel text-ink dark:bg-float ${className}`}
    >
      <header className="kiln-glass-bar relative z-[1] flex-none px-7 pt-4 shadow-[inset_0_-1px_0_var(--kiln-line)] @max-[559px]:px-[18px]">
        <div ref={bar} className="grid min-h-8 grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          {/* The breadcrumbs and the compact title share one cell and trade places when the header condenses. */}
          <div className="grid min-w-0 items-center [&>*]:col-start-1 [&>*]:row-start-1 [&>*]:min-w-0">
            {breadcrumbs && breadcrumbs.length > 0 ? (
              <motion.div inert={condensed} initial={false} animate={condensed ? { opacity: 0, y: -8, filter: "blur(4px)" } : shown} transition={swap(!condensed)}>
                <Breadcrumbs
                  items={breadcrumbs}
                  onNavigate={onBreadcrumbNavigate}
                  size="sm"
                  maxItems={4}
                  labels={breadcrumbsLabels}
                  className={breadcrumbs.length > 1 && breadcrumbs.at(-1)?.label === title ? "@max-[459px]:[&_li:has(>[aria-current=page])]:sr-only" : ""}
                />
              </motion.div>
            ) : (
              <span aria-hidden />
            )}
            <motion.button
              type="button"
              inert={!condensed}
              aria-label={fillLabel(t.backToTop, { title })}
              onClick={backToTop}
              initial={false}
              animate={condensed ? shown : { opacity: 0, y: 14, filter: "blur(6px)" }}
              transition={swap(condensed)}
              className="-ms-2 inline-flex max-w-[calc(100%+8px)] items-center gap-2.5 justify-self-start rounded-control-sm px-2 py-[5px] text-start transition-colors hover:bg-ink/[0.05] outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              <span className="min-w-0 truncate text-lead font-medium leading-6 text-ink">{title}</span>
              {status && <span className="flex shrink-0 @max-[559px]:hidden">{status}</span>}
            </motion.button>
          </div>

          <div className="flex items-center justify-end">
            {actions.length > 0 && (
              // Secondary actions fold to the right, under the overflow button, as their slot narrows. Only the right edge clips.
              <motion.div
                inert={layout.collapsed}
                initial={false}
                animate={layout.collapsed ? { width: 0, opacity: 0 } : { width: "auto", opacity: 1 }}
                transition={
                  layout.animate && !reduce
                    ? { width: springs.glide, opacity: { duration: layout.collapsed ? durations.fast : durations.base, delay: layout.collapsed ? 0.04 : 0.08 } }
                    : still
                }
                className="flex flex-none [clip-path:inset(-8px_0_-8px_-8px)] @max-[719px]:group-not-data-measured/page:!w-0 @max-[719px]:group-not-data-measured/page:!opacity-0"
              >
                <div ref={folding} className="flex flex-none gap-2 pe-2">
                  {actions.map((action) => (
                    <Button key={action.id} variant="secondary" size="sm" leadingIcon={action.icon} loading={action.loading} disabled={action.disabled} onClick={action.onSelect}>
                      {action.label}
                    </Button>
                  ))}
                </div>
              </motion.div>
            )}
            <div ref={trailing} className="flex flex-none items-center gap-2">
              {menuItems.length > 0 && (
                <DropdownMenu
                  align="end"
                  items={menuItems}
                  trigger={
                    <IconButton aria-label={t.moreActions} variant="outline" size="sm">
                      <Ellipsis strokeWidth={1.75} />
                    </IconButton>
                  }
                />
              )}
              {primaryAction && (
                <Button
                  size="sm"
                  leadingIcon={primaryAction.icon}
                  loading={primaryAction.loading}
                  disabled={primaryAction.disabled}
                  onClick={primaryAction.onSelect}
                  className={primaryAction.icon ? "@max-[459px]:w-8 @max-[459px]:gap-0 @max-[459px]:px-0" : ""}
                >
                  <span className={primaryAction.icon ? "@max-[459px]:sr-only" : ""}>{primaryAction.label}</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        <motion.div initial={false} animate={{ height: condensed ? 0 : "auto" }} transition={reduce ? still : springs.glide} inert={condensed} className="overflow-clip">
          <div className="grid justify-items-start gap-2.5 pb-5 pt-[18px] @max-[559px]:pt-4">
            <motion.div initial={false} animate={condensed ? { opacity: 0, y: -10, scale: 0.62, filter: "blur(4px)" } : shown} transition={swap(!condensed)} className="flex origin-top-left flex-wrap rtl:origin-top-right items-center gap-x-3.5 gap-y-2">
              <Heading ref={titleRef} id={`${id}-title`} tabIndex={-1} className="m-0 text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink outline-none @max-[559px]:text-heading @max-[559px]:leading-8">
                {title}
              </Heading>
              {status}
            </motion.div>
            {(description || meta) && (
              <motion.div initial={false} animate={condensed ? { opacity: 0, y: -6 } : { opacity: 1, y: 0 }} transition={swap(!condensed)} className="grid justify-items-start gap-3.5">
                {description && <p className="m-0 max-w-[60ch] text-pretty text-body leading-[22px] text-ink-muted">{description}</p>}
                {meta && <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2 text-caption leading-4 text-ink-muted">{meta}</div>}
              </motion.div>
            )}
          </div>
        </motion.div>

        {tabs && tabs.length > 0 && (
          // The tab row bleeds to the header's edges, so its baseline spans the page; the first label lines up with the title.
          <div className="-mx-7 px-[18px] @max-[559px]:-mx-[18px] @max-[559px]:px-2">
            <Tabs items={tabs} value={current} onValueChange={chooseTab} label={tabsLabel} className="[&_[role=tablist]]:h-11 [&_[role=tablist]]:items-center" />
          </div>
        )}
      </header>

      <div
        ref={body}
        role={activeTab ? "tabpanel" : "region"}
        aria-label={activeTab ? activeTab.label : fillLabel(t.content, { title })}
        tabIndex={0}
        className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-7 pb-20 pt-7 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal @max-[559px]:px-[18px]"
      >
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <motion.div key={tabs ? (current ?? "") : "body"} custom={direction} variants={reduce ? panelFade : panelSlide} initial="enter" animate="center" exit="exit">
            {content}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
