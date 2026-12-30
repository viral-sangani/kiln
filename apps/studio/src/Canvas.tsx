"use client";

import { memo, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Circle,
  CopyPlus,
  Ellipsis,
  Group,
  Hand,
  LayoutGrid,
  Maximize,
  Maximize2,
  MessageCircle,
  Minus,
  Move,
  Plus,
  Scan,
  Ungroup,
} from "lucide-react";
import {
  Button,
  CommentThread,
  Dialog,
  DropdownMenu,
  IconButton,
  Input,
  Select,
  toast,
  type DropdownMenuEntry,
} from "@kilnui/react/porcelain";
import { alternative, direction, keyOf, letter, namesOf, templateDesign, type Device, type Project } from "./data";
import { Thumb } from "./stage";
import {
  desktop,
  fit,
  move,
  phone,
  positions,
  regroup,
  zoomAt,
  type Camera,
  type Point,
  type Positions,
} from "./CanvasGeometry";
import type { Editor } from "./Board";

export type BoardActions = {
  person?: { id: string; name: string };
  onBranch?: (index: number) => void;
  onExplore?: (index: number) => void;
};

type CanvasProps = Editor &
  BoardActions & {
    showing: number[];
    toggle: (index: number) => void;
    planned: string[];
    tools: ReactNode;
  };

type Gesture = {
  start: Point;
  camera: Camera;
  distance: number;
  moving: boolean;
  base: Positions;
  index?: number;
};

const Thumbnail = memo(function Thumbnail({
  project,
  index,
  device,
}: {
  project: Project;
  index: number;
  device: Device;
}) {
  return <Thumb project={project} design={alternative(project, index)} device={device} />;
});

function centerOf(pointers: Map<number, Point>) {
  const [a, b] = pointers.values();
  return b
    ? { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) }
    : { center: a, distance: 0 };
}

function threads(p: Project, i: number) {
  const id = keyOf(alternative(p, i));
  return id === keyOf(p.design) ? p.draftThreads : (p.notes[id] ?? {});
}

function Notes({
  p,
  update,
  device,
  index,
  person,
}: Pick<CanvasProps, "p" | "update" | "device"> & {
  index: number;
  person: NonNullable<BoardActions["person"]>;
}) {
  const from = direction(p, index);
  const d = templateDesign(p, alternative(p, index));
  const areas = from
    ? from.placements.map(({ id }) => ({ value: id, label: p.sections.find((s) => s.id === id)?.title ?? id }))
    : [
        "Header",
        "Lead section",
        "Second section",
        ...(p.kind === "folio" && d.primary !== 1 && d.secondary !== 1 ? ["Holdings"] : []),
      ].map((value) => ({ value, label: value }));
  const notes = threads(p, index);
  const [area, select] = useState(
    () => areas.find(({ value }) => notes[value]?.comments.length)?.value ?? areas[0].value,
  );
  const thread = notes[area] ?? { at: device, comments: [], resolved: false };
  const edit = (changes: Partial<typeof thread>) =>
    update({
      pick: [index],
      draftThreads: { ...notes, [area]: { ...thread, ...changes } },
    });
  return (
    <div className="grid min-w-0 gap-4">
      <Select label="Comment location" value={area} options={areas} onValueChange={select} />
      <CommentThread
        key={area}
        headingLevel={3}
        title={thread.at === "mobile" ? "Phone" : "Desktop"}
        comments={thread.comments}
        currentUser={person}
        resolved={thread.resolved}
        onCommentsChange={(comments) => edit({ comments })}
        onResolvedChange={(resolved) => edit({ resolved })}
        placeholder="Add a note"
        labels={{ empty: "No comments yet." }}
        className="min-w-0 w-full"
      />
    </div>
  );
}

export function Canvas({
  p,
  update,
  toggle,
  review,
  person,
  onExplore,
  onBranch,
  showing,
  device,
  planned,
  tools,
}: CanvasProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 0, height: 0 });
  const [custom, setCamera] = useState<Camera>();
  const [drag, setDrag] = useState<Positions>();
  const [hand, panMode] = useState(false);
  const [dialog, openDialog] = useState<{ index: number; mode: "move" | "comment" }>();
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const suppressClick = useRef(false);
  const [raised, raise] = useState<number>();
  const names = namesOf(p);
  const frame = device === "desktop" ? desktop : phone;
  const columns = Math.max(
    size.width < 660 ? 2 : size.width < 1000 ? 3 : 4,
    Math.ceil(Math.sqrt(names.length + planned.length)),
  );
  const all = positions(names.length, columns, p.canvas);
  const future = positions(names.length + planned.length, columns, all);
  const visible = [...showing.map((i) => all[i]), ...planned.map((_, k) => future[names.length + k])];
  const fitted = fit(visible, frame, size);
  // On a phone open the selected layout at a readable width. The full-board
  // fit stays available separately, including after grouping on desktop.
  const active = p.pick.findLast((i) => showing.includes(i)) ?? showing[0];
  const initial = size.width < 660 ? fit([all[active]], frame, size) : fitted;
  const camera = custom ?? initial;
  const center = { x: size.width / 2, y: size.height / 2 };
  const zoom = (scale: number) => setCamera(zoomAt(camera, scale, center));
  const focusFrame = (index: number) => setCamera(fit([all[index]], frame, size, 1.25));
  const { x, y, zoom: z } = camera;
  const scaleX = (frame.width / desktop.width) * z;
  const scaleY = (frame.height / desktop.height) * z;
  const cardWidth = frame.width * z;
  const cardHeight = frame.height * z;
  const toScreen = (point: Point) => ({
    width: cardWidth,
    height: cardHeight,
    transform: "translate(" + (x + point.x * scaleX) + "px," + (y + point.y * scaleY) + "px)",
  });

  useLayoutEffect(() => {
    const el = viewport.current!;
    const measure = () => {
      resize({ width: el.clientWidth, height: el.clientHeight });
      setCamera(undefined);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, []);

  const lastCount = useRef(names.length);
  useLayoutEffect(() => {
    // If a duplicate lands outside a manually zoomed-in viewport, reveal it.
    if (custom && names.length > lastCount.current && p.pick.some((i) => i >= lastCount.current)) {
      setCamera(undefined);
    }
    lastCount.current = names.length;
  }, [names.length, p.pick, custom]);

  // Non-passive only on this surface, leaving browser zoom available elsewhere.
  useLayoutEffect(() => {
    const el = viewport.current!;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (gesture.current) return;
      const box = el.getBoundingClientRect();
      const anchor = { x: event.clientX - box.left, y: event.clientY - box.top };
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.height : 1;
      setCamera((old) => {
        const c = old ?? initial;
        if (event.metaKey || event.ctrlKey) {
          return zoomAt(c, c.zoom * Math.exp(-event.deltaY * unit * 0.009), anchor);
        }
        const horizontal = event.shiftKey && !event.deltaX;
        return {
          ...c,
          x: c.x - (horizontal ? event.deltaY : event.deltaX) * unit,
          y: c.y - (horizontal ? 0 : event.deltaY) * unit,
        };
      });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [initial.x, initial.y, initial.zoom]);

  function point(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button > 1 || !(e.target instanceof Element) || !e.currentTarget.contains(e.target)) return;
    if (!pointers.current.size) suppressClick.current = false;
    if (e.target.closest("[data-tools]") || pointers.current.size >= 2) return;
    const target = e.target.closest<HTMLElement>("[data-index]");
    // A touch on the preview itself pans. Drag the title to reposition it.
    const pan = hand || (e.pointerType === "touch" && e.target.closest(".hit"));
    const index = !pan && target && e.button === 0 ? Number(target.dataset.index) : undefined;
    if (e.button === 1) e.preventDefault();
    pointers.current.set(e.pointerId, point(e));
    // Capture on the original control to retain click and double-click behaviour.
    (e.target.closest("button") ?? e.currentTarget).setPointerCapture(e.pointerId);
    const { center: start, distance } = centerOf(pointers.current);
    if (pointers.current.size === 2) {
      suppressClick.current = true;
      setDrag(undefined);
    }
    const movingIndex = pointers.current.size === 1 ? index : undefined;
    if (movingIndex !== undefined) raise(movingIndex);
    gesture.current = { start, camera, distance, moving: false, base: all, index: movingIndex };
  }

  function slide(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, point(e));
    const { center: pointer, distance } = centerOf(pointers.current);
    const dx = pointer.x - g.start.x;
    const dy = pointer.y - g.start.y;
    if (!g.moving && Math.hypot(dx, dy) < 4 && Math.abs(distance - g.distance) < 4) return;
    suppressClick.current = g.moving = true;
    if (g.index === undefined) {
      setCamera(zoomAt(g.camera, g.camera.zoom * (g.distance ? distance / g.distance : 1), g.start, pointer));
    } else {
      // Keep the same camera while dragging a frame past the current bounds.
      setCamera(g.camera);
      setDrag(move(g.base, g.index, { x: dx / scaleX, y: dy / scaleY }));
    }
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (g?.moving && g.index !== undefined && e.type === "pointerup") {
      const end = point(e);
      const result = move(g.base, g.index, { x: (end.x - g.start.x) / scaleX, y: (end.y - g.start.y) / scaleY });
      update({ canvas: result });
    }
    setDrag(undefined);
    const [start] = pointers.current.values();
    // The remaining finger after a pinch can only pan, never move a frame.
    gesture.current = start ? { camera, start, distance: 0, base: all, moving: false } : null;
  }

  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (
      e.defaultPrevented ||
      !e.currentTarget.contains(e.target as Node) ||
      (e.target as HTMLElement).closest("[data-tools]")
    )
      return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const step = e.shiftKey ? 64 : 8;
    const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
    if (dx || dy) {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
      if (el && !hand) {
        const i = Number(el.dataset.index);
        const next = move(all, i, { x: dx, y: dy });
        update({ canvas: next });
        const left = x + next[i].x * scaleX;
        const top = y + next[i].y * scaleY;
        const offscreen =
          left + cardWidth < 28 || left > size.width - 28 || top + cardHeight < 28 || top > size.height - 28;
        setCamera(offscreen ? fit([next[i]], frame, size, z) : camera);
      } else {
        setCamera({ ...camera, x: x - dx * 5, y: y - dy * 5 });
      }
    } else if (e.key === "=" || e.key === "+") zoom(z * 1.25);
    else if (e.key === "-") zoom(z / 1.25);
    else if (e.key === "0") setCamera(fitted);
    else if (e.key === "1") zoom(1);
    else if (e.key === "Escape") {
      if (gesture.current) {
        setCamera(gesture.current.camera);
        pointers.current.clear();
        gesture.current = null;
        setDrag(undefined);
      }
      panMode(false);
    } else return;
    e.preventDefault();
  }

  function arrange() {
    const grid = positions(names.length, columns);
    names.forEach((_, i) => {
      grid[i].group = all[i].group;
    });
    update({ canvas: grid });
    setCamera(undefined);
  }

  function actions(i: number): DropdownMenuEntry[] {
    const group = all[i].group;
    const canGroup =
      p.pick.length === 2 && p.pick.includes(i) && (!group || !p.pick.every((n) => all[n].group === group));
    return [
      {
        id: "comment",
        label: "Comment on layout",
        icon: <MessageCircle />,
        onSelect: () => (person ? openDialog({ mode: "comment", index: i }) : review(alternative(p, i))),
      },
      { id: "zoom", label: "Zoom to layout", icon: <Scan />, onSelect: () => focusFrame(i) },
      {
        id: "duplicate",
        label: "Duplicate layout",
        icon: <CopyPlus />,
        disabled: !onBranch || names.length >= 96,
        onSelect: () => onBranch?.(i),
      },
      {
        id: "variations",
        label: "Explore 8 variations",
        icon: <ArrowUpRight />,
        disabled: !onExplore || p.task?.status === "waiting" || p.task?.status === "acknowledged",
        onSelect: () => onExplore?.(i),
      },
      { type: "separator" },
      { id: "move", label: "Move to…", icon: <Move />, onSelect: () => openDialog({ index: i, mode: "move" }) },
      {
        id: "group",
        label: "Group selected",
        icon: <Group />,
        disabled: !canGroup,
        onSelect: () => {
          update({ canvas: regroup(all, p.pick) });
          toast.success("Layouts grouped");
        },
      },
      ...(group
        ? [
            {
              id: "ungroup",
              label: "Ungroup",
              icon: <Ungroup />,
              onSelect: () => update({ canvas: regroup(all, [i], true) }),
            },
          ]
        : []),
    ];
  }

  // Keep title bars readable without covering the top of the design or
  // the artboard in the previous row when the entire board is zoomed out.
  const compact = cardWidth < 160;
  const tiny = cardWidth < 72 || cardHeight < 56;
  const inset = tiny ? 0 : Math.max(0, 42 - scaleY * 135);
  const gridSize = 32 * z * 2 ** Math.round(Math.log2(0.5 / z));
  return (
    <>
      <div className="toolrow flex min-h-13 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-page px-4 py-2.5">
        {tools}
        <div role="group" aria-label="Canvas tools" className="flex items-center gap-0.5 max-sm:gap-0">
          <IconButton
            size="xs"
            variant={hand ? "soft" : "ghost"}
            aria-pressed={hand}
            title="Pan over layouts"
            aria-label="Pan over layouts"
            onClick={() => panMode(!hand)}
          >
            <Hand />
          </IconButton>
          <IconButton size="xs" variant="ghost" title="Arrange layouts" aria-label="Arrange layouts" onClick={arrange}>
            <LayoutGrid />
          </IconButton>
          <span aria-hidden className="mx-1 h-4 border-l border-line max-sm:hidden" />
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Zoom out"
            title="Zoom out (−)"
            disabled={z <= 0.05}
            onClick={() => zoom(z / 1.25)}
          >
            <Minus />
          </IconButton>
          <Button
            size="xs"
            variant="ghost"
            className="w-13 tabular-nums max-sm:w-11 max-sm:px-0!"
            aria-label={Math.round(z * 100) + "% · Reset to 100%"}
            title="Reset to 100% (1)"
            onClick={() => zoom(1)}
          >
            {Math.round(z * 100)}%
          </Button>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Zoom in"
            title="Zoom in (+)"
            disabled={z >= 2.5}
            onClick={() => zoom(z * 1.25)}
          >
            <Plus />
          </IconButton>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Fit to screen"
            title="Fit to screen (0)"
            onClick={() => setCamera(fitted)}
          >
            <Maximize />
          </IconButton>
        </div>
      </div>
      <div
        ref={viewport}
        className="canvas relative isolate min-h-0 flex-1 cursor-grab touch-none overflow-clip select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal active:cursor-grabbing"
        style={{ backgroundPosition: x + "px " + y + "px", backgroundSize: gridSize + "px " + gridSize + "px" }}
        tabIndex={0}
        role="region"
        aria-label="Canvas"
        aria-describedby="canvas-keys"
        data-zoom={z}
        onPointerDown={down}
        onPointerMove={slide}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={key}
        onFocusCapture={(event) => {
          // Overflow is clipped, so virtual panning owns keyboard focus reveal.
          const target = event.target;
          if (!target.matches(":focus-visible") || !event.currentTarget.contains(target)) return;
          const parent = target.closest<HTMLElement>("[data-index]");
          if (!parent) return;
          const box = target.getBoundingClientRect();
          const pane = event.currentTarget.getBoundingClientRect();
          if (box.left < pane.left || box.right > pane.right || box.top < pane.top || box.bottom > pane.bottom) {
            focusFrame(Number(parent.dataset.index));
          }
        }}
      >
        <span className="sr-only" id="canvas-keys">
          Use arrow keys to pan or move a focused layout. Shift moves further. Plus and minus zoom, 0 fits, 1 resets.
        </span>
        {size.width > 0 &&
          showing.map((i) => {
            const placed = (drag ?? all)[i];
            const selected = p.pick.includes(i);
            const saved = p.kept.includes(i);
            const name = names[i];
            const comments = Object.values(threads(p, i)).filter((t) => !t.resolved && t.comments.length).length;
            const open = () => review(alternative(p, i));
            const edit = () => (person ? openDialog({ index: i, mode: "comment" }) : open());
            const keep = () => update({ kept: saved ? p.kept.filter((n) => n !== i) : [...p.kept, i] });
            const entries = actions(i);
            if (compact) {
              entries.unshift({
                id: "keep",
                label: saved ? "Remove bookmark" : "Bookmark",
                icon: <Bookmark />,
                onSelect: keep,
              });
              entries.unshift({ id: "open", label: "Open " + name, icon: <Maximize2 />, onSelect: open });
            }
            return (
              <section
                key={i}
                data-frame={letter(i)}
                data-index={i}
                data-group={placed.group}
                className="absolute top-0 left-0 focus-within:z-40!"
                style={{ ...toScreen(placed), zIndex: i === raised ? 3 : selected ? 2 : 1 }}
              >
                {!tiny && (
                  <div
                    className="absolute inset-x-0 z-10 flex min-w-0 items-center justify-between gap-1"
                    style={{ top: inset - 36 }}
                  >
                    <h2 title={name} className="flex min-w-0 flex-1 items-center gap-1.5 text-label font-medium">
                      <span
                        className={`grid h-5 min-w-5 shrink-0 place-items-center rounded-key px-1 font-mono text-caption ${selected ? "bg-signal-ink text-on-contrast" : "bg-panel text-ink-muted shadow-hairline"}`}
                      >
                        {letter(i)}
                      </span>
                      {cardWidth >= 116 && <span className="truncate">{name}</span>}
                      {placed.group && cardWidth >= 195 && (
                        <span
                          title={placed.group}
                          className="inline-flex min-w-0 items-center gap-1 text-caption text-signal-ink"
                        >
                          <Group size={13} className="shrink-0" />
                          <span className="truncate">{placed.group}</span>
                        </span>
                      )}
                    </h2>
                    <div className="flex shrink-0" data-tools="">
                      {!compact && (
                        <>
                          {(comments > 0 || cardWidth > 245) && (
                            <IconButton
                              size="xs"
                              variant="ghost"
                              aria-label={"Comment on " + name}
                              title={comments ? comments + " open threads" : "Comment on layout"}
                              className={comments ? "text-signal-ink" : "text-ink-muted"}
                              onClick={edit}
                              indicator={comments > 0}
                            >
                              <MessageCircle />
                            </IconButton>
                          )}
                          <IconButton
                            size="xs"
                            variant="ghost"
                            aria-label={(saved ? "Unkeep " : "Keep ") + name}
                            aria-pressed={saved}
                            title={saved ? "Remove bookmark" : "Bookmark"}
                            onClick={keep}
                          >
                            <Bookmark
                              className={saved ? "text-ink" : "text-ink-muted"}
                              fill={saved ? "currentColor" : "none"}
                            />
                          </IconButton>
                          <IconButton
                            size="xs"
                            variant="ghost"
                            aria-label={"Open " + name}
                            title="Open layout"
                            onClick={open}
                          >
                            <Maximize2 className="text-ink-muted" />
                          </IconButton>
                        </>
                      )}
                      <DropdownMenu
                        align="end"
                        width={218}
                        items={entries}
                        trigger={
                          <IconButton
                            size="xs"
                            variant="ghost"
                            aria-label={"Actions for " + name}
                            title="Layout actions"
                          >
                            <Ellipsis className="text-ink-muted" />
                          </IconButton>
                        }
                      />
                    </div>
                  </div>
                )}
                <div
                  style={{ top: inset, height: cardHeight - inset }}
                  className={`relative isolate w-full overflow-hidden rounded-control bg-page shadow-resting ${selected ? "outline-2 outline-signal outline-offset-2" : ""}`}
                >
                  <div
                    className="pointer-events-none absolute top-0 left-0 origin-top-left"
                    style={{ ...frame, transform: "scale(" + z + ")" }}
                  >
                    <Thumbnail project={p} index={i} device={device} />
                  </div>
                  <button
                    type="button"
                    aria-label={"Select " + name}
                    aria-pressed={selected}
                    className={`hit absolute inset-0 size-full rounded-[inherit] active:cursor-grabbing! ${hand ? "cursor-grab!" : ""}`}
                    onClick={(e) => {
                      if (e.detail && (hand || suppressClick.current)) return;
                      if (tiny) focusFrame(i);
                      toggle(i);
                    }}
                    onDoubleClick={() => {
                      if (!hand && !suppressClick.current) open();
                    }}
                  >
                    {!tiny && (
                      <span
                        className={`corner absolute right-2 bottom-2 grid size-5 place-items-center rounded-full border-2 border-panel shadow-resting ${selected ? "bg-signal-ink text-on-contrast" : "bg-panel text-ink-muted"}`}
                      >
                        {selected ? <Check size={12} strokeWidth={3} /> : <Circle size={15} />}
                      </span>
                    )}
                  </button>
                </div>
              </section>
            );
          })}
        {planned.map((name, k) => (
          <div
            key={name}
            style={toScreen(future[names.length + k])}
            className="absolute top-0 left-0 grid place-items-center overflow-hidden rounded-control border border-dashed border-rail-strong text-label text-ink-muted"
          >
            <span className="max-w-full truncate">{name} · Pending</span>
          </div>
        ))}
      </div>
      {dialog && (
        <Dialog
          open
          title={(dialog.mode === "move" ? "Move " : "Comments on ") + names[dialog.index]}
          onOpenChange={(v) => !v && openDialog(undefined)}
        >
          {dialog.mode === "comment" && person ? (
            <Notes p={p} update={update} device={device} index={dialog.index} person={person} />
          ) : (
            <form
              className="grid grid-cols-2 gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const at = all[dialog.index];
                const next = move(all, dialog.index, {
                  x: Number(data.get("x")) - at.x,
                  y: Number(data.get("y")) - at.y,
                });
                update({ canvas: next });
                setCamera(undefined);
                openDialog(undefined);
              }}
            >
              {(["x", "y"] as const).map((axis) => (
                <Input
                  key={axis}
                  required
                  label={axis.toUpperCase()}
                  name={axis}
                  type="number"
                  min={-100000}
                  max={100000}
                  defaultValue={all[dialog.index][axis]}
                />
              ))}
              <div className="col-span-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => openDialog(undefined)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  {all[dialog.index].group ? "Move group" : "Move layout"}
                </Button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
