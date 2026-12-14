import { Button, CodeBlock, IconButton, SegmentedControl, Skeleton } from "@kiln/ui/porcelain";
import { ArrowUpRight, ChevronLeft, ChevronRight, Code, Eye, Maximize2, Minimize2, Monitor, Moon, RotateCcw, Smartphone, Sun, Tablet } from "lucide-react";
import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Demo, ThemeDemos } from "../demos";
import { blocksInGroup, blocksOf, groupsWithBlocks, initialSelection, selectionHref } from "./block-groups";
import { loadDoc, type ComponentDoc } from "./docs";
import { FullScreen, trapTab, useMovable } from "./full-screen";
import { countLabel, neighbours } from "./meta";
import { setMode, useMode, type Mode } from "./mode";
import { hrefOf } from "./route";
import { stageProps } from "./stage";
import { StageSkin } from "./StageSkin";
import { ThemeControl } from "./ThemeControl";

/*
 * The Blocks page (#/blocks): one block at a time, wide and live, picked from a group (Featured, Dashboards, Sidebar,
 * Login, Signup, ...). The preview shows the block at a desktop, tablet or phone width: each frame is a size container,
 * and Kiln's blocks lay themselves out with container queries (or measure their own box), so a frame of 390 px gets
 * the block's phone layout. A modal a block opens (a dialog, a drawer, a sidebar's sheet) covers the whole window, as
 * it would in an app, so it keeps the window's width. Full screen is a modal <dialog> (full-screen.tsx). Code swaps the preview for the block's usage example from the catalog, ready to copy. The choice lives in the query
 * (?group=, ?block=), so a link, a reload or a switch of theme opens the same block; the hash stays #/blocks and each
 * block's own page (#/blocks/<slug>) is one link away.
 */

type View = "preview" | "code";
type Viewport = "desktop" | "tablet" | "mobile";

const FRAME: Record<Viewport, string> = {
  desktop: "w-full",
  tablet: "box-content w-[768px] rounded-nested border border-dashed border-line",
  mobile: "box-content w-[390px] rounded-nested border border-dashed border-line",
};

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

export function BlocksPage({ theme }: { theme: ThemeDemos }) {
  const blocks = blocksOf(theme);
  const groups = groupsWithBlocks(blocks);
  const [selection, setSelection] = useState(() => initialSelection(blocks, location.search));
  const inGroup = blocksInGroup(blocks, selection.group);
  const block = inGroup.find((b) => b.slug === selection.slug) ?? inGroup[0];
  const groupLabel = groups.find((g) => g.id === selection.group)?.label ?? "All";
  const { previous, next } = neighbours(inGroup, block ? inGroup.indexOf(block) : -1);

  const [view, setView] = useState<View>("preview");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [run, setRun] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState("");
  const { holder, attach } = useMovable();
  const dialog = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  // Keeps the choice in the address without adding history entries; the hash (the page) is untouched.
  useEffect(() => {
    const href = selectionHref(selection.group, block?.slug, location.search, location.hash);
    if (href !== `${location.search || location.pathname}${location.hash}`) history.replaceState(history.state, "", href);
  }, [selection.group, block?.slug]);

  // Back from full screen, focus returns to its button, once the preview has moved back into the page.
  const wasExpanded = useRef(false);
  useLayoutEffect(() => {
    if (wasExpanded.current && !expanded) toggle.current?.focus({ preventScroll: true });
    wasExpanded.current = expanded;
  }, [expanded]);

  const choose = (demo: Demo) => {
    setSelection((s) => ({ ...s, slug: demo.slug }));
    setStatus(`Showing ${demo.name}`);
  };
  const chooseGroup = (id: string) => {
    const list = blocksInGroup(blocks, id);
    const keep = list.find((b) => b.slug === block?.slug) ?? list[0];
    setSelection({ group: id, slug: keep?.slug });
    const label = groups.find((g) => g.id === id)?.label ?? id;
    setStatus(`${label}: ${list.length} ${list.length === 1 ? "block" : "blocks"}${keep ? `, showing ${keep.name}` : ""}`);
  };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-8 lg:pt-10">
        <div className="min-w-0">
          <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
            Blocks
          </h1>
          <p className="mt-1 text-label leading-5 text-ink-muted">
            {countLabel("blocks", blocks.length)} · {theme.meta.name}
          </p>
        </div>
        {selection.group !== "all" && (
          <Button size="sm" variant="secondary" onClick={() => chooseGroup("all")}>
            Browse all blocks
          </Button>
        )}
      </header>

      <div role="group" aria-label="Block groups" className="-mx-1 mt-5 flex gap-1 overflow-x-auto px-1 py-1">
        {groups.map((group) => {
          const current = group.id === selection.group;
          return (
            <button
              key={group.id}
              type="button"
              aria-pressed={current}
              onClick={() => chooseGroup(group.id)}
              className={`h-8 shrink-0 rounded-full px-3 text-label font-medium whitespace-nowrap transition-colors ${focusRing} ${
                current ? "bg-contrast text-on-contrast" : "text-ink-muted hover:bg-tint hover:text-ink"
              }`}
            >
              {group.label}{" "}
              <span className={`ml-0.5 tabular-nums ${current ? "opacity-70" : "text-ink-faint"}`}>{blocksInGroup(blocks, group.id).length}</span>
            </button>
          );
        })}
      </div>

      <ul aria-label={`Blocks in ${groupLabel}`} className="mt-2 flex flex-wrap gap-1.5">
        {inGroup.map((demo) => {
          const current = demo.slug === block?.slug;
          return (
            <li key={demo.slug}>
              <button
                type="button"
                aria-pressed={current}
                onClick={() => choose(demo)}
                className={`h-7 rounded-chip border px-2.5 text-caption font-medium leading-5 transition-colors ${focusRing} ${
                  current ? "border-line bg-tint text-ink" : "border-line-faint text-ink-muted hover:bg-tint/70 hover:text-ink"
                }`}
              >
                {demo.name}
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" data-testid="block-status" className="sr-only">
        {status}
      </p>

      {block ? (
        <>
          {/* One preview, two places: in the page, or in the full-screen dialog. The place renders first. */}
          {expanded ? (
            <FullScreen
              dialogRef={dialog}
              place={attach}
              labelledBy="block-title"
              onExit={() => setExpanded(false)}
              initialFocus={() => toggle.current}
              className="flex flex-col gap-1.5 bg-page p-1.5 sm:p-3"
            />
          ) : (
            <section ref={attach} aria-labelledby="block-title" className="mt-6 flex flex-col gap-1.5 rounded-panel bg-panel p-1.5 shadow-resting" />
          )}
          {createPortal(
            <div className="contents" onKeyDown={(event) => trapTab(event, expanded ? dialog.current : null)}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1 pt-0.5">
                <SegmentedControl
                  size="sm"
                  aria-label="View"
                  value={view}
                  onValueChange={(value) => setView(value as View)}
                  options={[
                    { value: "preview", label: "Preview", icon: <Eye /> },
                    { value: "code", label: "Code", icon: <Code /> },
                  ]}
                />
                <div className="min-w-0 flex-1 basis-56">
                  <h2 id="block-title" className="truncate text-body font-medium leading-5 text-ink">
                    {block.name}
                  </h2>
                  <p className="truncate text-caption leading-4 text-ink-muted" title={block.summary}>
                    {block.summary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <SegmentedControl
                    size="sm"
                    aria-label="Preview width"
                    value={viewport}
                    onValueChange={(value) => {
                      setViewport(value as Viewport);
                      setView("preview");
                    }}
                    options={[
                      { value: "desktop", label: "Desktop, full width", icon: <Monitor />, hideLabel: true },
                      { value: "tablet", label: "Tablet, 768 px", icon: <Tablet />, hideLabel: true },
                      { value: "mobile", label: "Mobile, 390 px", icon: <Smartphone />, hideLabel: true },
                    ]}
                  />
                  <ThemeControl theme={theme} />
                  <ModeToggle />
                  <IconButton size="sm" variant="ghost" aria-label="Reload the preview" onClick={() => setRun((n) => n + 1)}>
                    <RotateCcw strokeWidth={1.75} />
                  </IconButton>
                  <IconButton ref={toggle} size="sm" variant="ghost" aria-label={expanded ? "Exit full screen" : "Full screen"} onClick={() => setExpanded((on) => !on)}>
                    {expanded ? <Minimize2 strokeWidth={1.75} /> : <Maximize2 strokeWidth={1.75} />}
                  </IconButton>
                  <span aria-hidden className="mx-0.5 h-5 w-px bg-line-faint" />
                  <IconButton size="sm" variant="ghost" aria-label={previous ? `Previous block: ${previous.name}` : "Previous block"} disabled={!previous} onClick={() => previous && choose(previous)}>
                    <ChevronLeft strokeWidth={1.75} />
                  </IconButton>
                  <IconButton size="sm" variant="ghost" aria-label={next ? `Next block: ${next.name}` : "Next block"} disabled={!next} onClick={() => next && choose(next)}>
                    <ChevronRight strokeWidth={1.75} />
                  </IconButton>
                  <a
                    href={hrefOf({ page: "component", category: "blocks", slug: block.slug })}
                    aria-label={`Details for ${block.name}`}
                    className={`inline-flex h-8 items-center gap-1 rounded-control-sm px-2 text-label font-medium text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`}
                  >
                    Details
                    <ArrowUpRight aria-hidden strokeWidth={1.75} className="size-3.5" />
                  </a>
                </div>
              </div>

              {/* The preview stays mounted while the code shows, so what someone typed or opened is still there after. */}
              <div
                data-testid="block-stage"
                {...stageProps(theme)}
                hidden={view !== "preview"}
                className={`overflow-auto rounded-nested bg-backdrop p-2 sm:p-4 ${expanded ? "min-h-0 flex-1" : "min-h-[32rem]"}`}
              >
                <div data-testid="block-frame" data-viewport={viewport} className={`mx-auto min-w-0 ${FRAME[viewport]}`}>
                  <div key={`${block.slug}-${run}`} className="@container w-full min-w-0">
                    <PreviewBoundary name={block.name}>
                      <StageSkin theme={theme.id}>{block.render()}</StageSkin>
                    </PreviewBoundary>
                  </div>
                </div>
              </div>

              {view === "code" && (
                <div className={expanded ? "min-h-0 flex-1 overflow-auto" : ""}>
                  <BlockCode theme={theme} demo={block} />
                </div>
              )}
            </div>,
            holder,
          )}
        </>
      ) : (
        <p className="mt-6 rounded-panel bg-panel p-6 text-label leading-5 text-ink-muted">This theme has no blocks yet.</p>
      )}
    </>
  );
}

/** Light or Dark, as two icons. The mode lives on <html>, so it is the same switch as the one on component pages. */
function ModeToggle() {
  const mode = useMode();
  return (
    <SegmentedControl
      size="sm"
      aria-label="Mode"
      value={mode}
      onValueChange={(value) => setMode(value as Mode)}
      options={[
        { value: "light", label: "Light", icon: <Sun />, hideLabel: true },
        { value: "dark", label: "Dark", icon: <Moon />, hideLabel: true },
      ]}
    />
  );
}

/**
 * A block's catalog page for this theme. A theme that wears another's blocks may not have pages of its own yet: then
 * it reads the base theme's page with the import paths rewritten to this theme, as the catalog itself does.
 */
function useBlockDoc(theme: string, slug: string): ComponentDoc | null | undefined {
  const key = `${theme}/${slug}`;
  const [state, setState] = useState<{ key: string; doc: ComponentDoc | null }>();
  useEffect(() => {
    let live = true;
    void loadDoc(theme, slug)
      .then(async (doc) => {
        if (doc || theme === "porcelain") return doc;
        const base = await loadDoc("porcelain", slug);
        return base && { ...base, example: base.example.replaceAll("@kiln/ui/porcelain", `@kiln/ui/${theme}`) };
      })
      .then((doc) => {
        if (live) setState({ key, doc });
      });
    return () => {
      live = false;
    };
  }, [key, slug, theme]);
  return state?.key === key ? state.doc : undefined;
}

/** The block's usage example: one self-contained file, with a Copy button. */
function BlockCode({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const doc = useBlockDoc(theme.id, demo.slug);
  if (doc === undefined)
    return (
      <div role="status" className="flex min-h-[32rem] flex-col gap-2.5 rounded-nested bg-inset p-4">
        <span className="sr-only">Loading the code</span>
        <Skeleton shape="line" width="40%" />
        <Skeleton shape="line" width="85%" />
        <Skeleton shape="line" width="70%" />
      </div>
    );
  if (doc === null) return <p className="rounded-nested bg-inset p-4 text-label leading-5 text-ink-muted">No example yet: run pnpm catalog.</p>;
  return (
    <CodeBlock
      code={doc.example}
      language="tsx"
      title={`${demo.slug}.tsx`}
      maxHeight={720}
      className="max-w-none! p-0! shadow-none!"
    />
  );
}

/** Keeps a block that throws from taking the page down with it. */
class PreviewBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="p-4 text-label leading-5 text-ink-muted">{this.props.name} failed to render.</p> : this.props.children;
  }
}
