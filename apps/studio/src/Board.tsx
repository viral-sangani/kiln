import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Columns2,
  Eye,
  GitMerge,
  LayoutGrid,
  Lock,
  Maximize2,
  Minus,
  Plus,
} from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  EmptyState,
  IconButton,
  IconToggle,
  Input,
  SegmentedControl,
  Toolbar,
  toast,
} from "@kilnui/react/porcelain";
import { alternative, namesOf, themeFor, direction, type Changes, letter, type Device, type Project } from "./data";
import { Element, labels, pieces, type Piece, type Design } from "./Pieces";
import { Devices, Live, Skin, ThemeChooser, Thumb } from "./stage";

export type Editor = {
  p: Project;
  update: (next: Changes) => void;
  device: Device;
  setDevice: (v: Device) => void;
  review: (value: Design) => void;
};

export function Board({ p, update, device, setDevice, review, planned }: Editor & { planned: string[] }) {
  const [view, viewAs] = useState("all");
  const [size, zoom] = useState(1);
  const [blending, blend] = useState(false);
  const [allThemes, all] = useState(true);
  const [mix, setMix] = useState<Design["mix"]>();
  const [first, lead] = useState(0);
  const compare = view === "compare";
  const names = namesOf(p);
  const showing = compare ? p.pick : names.map((_, i) => i).filter((i) => view === "all" || p.kept.includes(i));
  const focus = p.pick[p.pick.length - 1];
  const toggle = (i: number) => {
    const chosen = p.pick.includes(i);
    if (chosen && p.pick.length === 1) return;
    if (chosen && compare) viewAs("all");
    update({ pick: chosen ? p.pick.filter((v) => v !== i) : [...p.pick.slice(-1), i] });
  };
  function combine(from: number) {
    lead(from);
    const a = p.pick[from],
      b = p.pick[1 - from];
    const header = direction(p, a)?.placements[0];
    setMix(
      header
        ? [
            { id: header.id, from: a },
            ...(direction(p, b)?.placements ?? [])
              .filter((x) => x.id !== header.id)
              .map(({ id }) => ({ id, from: b })),
          ].slice(0, 16)
        : undefined,
    );
  }
  const merged: Design = {
    ...alternative(p, p.pick[first]),
    combined: true,
    mix,
    theme: themeFor(p, p.pick[first]),
    primary: p.pick[first],
    secondary: p.pick[1 - first],
  };
  const pair = p.pick.length === 2;
  const active = focus ?? 0;
  const gridClass = (device === "mobile" ? "phones " : "") + "zoom-" + size;
  function action(id: string) {
    if (id === "compare") viewAs(compare ? "all" : "compare");
    if (id === "combine") {
      combine(0);
      blend(true);
    }
    if (id === "review") review(p.design);
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="toolrow flex min-h-13 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-page px-4 py-2.5">
        <SegmentedControl
          size="sm"
          aria-label="Show designs"
          value={view}
          onValueChange={viewAs}
          options={[
            { value: "all", label: "All " + names.length, icon: <LayoutGrid /> },
            { value: "kept", label: "Kept " + p.kept.length, icon: <Bookmark /> },
            ...(compare ? [{ value: "compare", label: "Compare" }] : []),
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Checkbox size="sm" label="All layouts" checked={allThemes} onCheckedChange={all} />
          <ThemeChooser
            value={allThemes ? p.defaultTheme : themeFor(p, active)}
            change={(theme) =>
              update(allThemes ? { defaultTheme: theme } : { design: { ...alternative(p, active), theme } })
            }
          />
          <Devices value={device} change={setDevice} />
          {!compare && (
            <div className="wide-tools flex items-center gap-1 border-l border-line pl-2">
              <IconButton
                size="xs"
                variant="ghost"
                disabled={size === 0}
                aria-label="Smaller frames"
                onClick={() => zoom(size - 1)}
              >
                <Minus />
              </IconButton>
              <span className="w-9 text-center text-caption tabular-nums text-ink-muted">
                {["Small", "Fit", "Large"][size]}
              </span>
              <IconButton
                size="xs"
                variant="ghost"
                disabled={size === 2}
                aria-label="Larger frames"
                onClick={() => zoom(size + 1)}
              >
                <Plus />
              </IconButton>
            </div>
          )}
        </div>
      </div>
      <div className="canvas relative flex min-h-0 flex-1 flex-col">
        <div key={view + device} className="boardview scroll min-h-0 flex-1 overflow-auto px-4 pt-5 pb-5 sm:px-6">
          {showing.length === 0 ? (
            <div className="grid min-h-80 place-items-center">
              <EmptyState title="Nothing kept yet" description="Use the bookmark beside a layout to keep it here.">
                <Button size="sm" onClick={() => viewAs("all")}>
                  See all layouts
                </Button>
              </EmptyState>
            </div>
          ) : (
            <div className={compare ? "comparison grid gap-5 sm:grid-cols-2" : "frames " + gridClass}>
              {showing.map((i) => {
                const selected = p.pick.includes(i);
                const saved = p.kept.includes(i);
                const name = names[i];
                const sample = alternative(p, i);
                return (
                  <section data-frame={letter(i)} className="flex min-w-0 flex-col gap-1.5" key={i}>
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <h2 className="flex min-w-0 items-center gap-2 text-label font-medium">
                        <span
                          className={`flex size-5 shrink-0 items-center justify-center rounded-key font-mono text-caption font-medium ${selected ? "bg-signal-ink text-on-contrast" : "bg-panel text-ink-muted shadow-hairline"}`}
                        >
                          {letter(i)}
                        </span>
                        <span className="truncate">{name}</span>
                      </h2>
                      <div className="flex shrink-0 gap-0.5">
                        <IconButton
                          size="xs"
                          variant="ghost"
                          aria-label={(saved ? "Unkeep " : "Keep ") + name}
                          aria-pressed={saved}
                          onClick={() => update({ kept: saved ? p.kept.filter((n) => n !== i) : [...p.kept, i] })}
                        >
                          <Bookmark
                            strokeWidth={1.7}
                            className={saved ? "text-ink" : "text-ink-muted"}
                            fill={saved ? "currentColor" : "none"}
                          />
                        </IconButton>
                        <IconButton
                          size="xs"
                          variant="ghost"
                          aria-label={"Open " + name}
                          onClick={() => review(sample)}
                        >
                          <Maximize2 className="text-ink-muted" strokeWidth={1.65} />
                        </IconButton>
                      </div>
                    </div>
                    {compare ? (
                      <Live project={p} design={sample} device={device} className="min-h-[405px] flex-1" />
                    ) : (
                      <div
                        className={`relative isolate overflow-hidden rounded-control bg-page shadow-resting ${selected ? "outline-2 outline-signal outline-offset-2" : ""} ${device === "mobile" ? "aspect-[360/600]" : "aspect-[672/465]"}`}
                      >
                        <Thumb project={p} design={sample} device={device} />
                        <button
                          type="button"
                          className="hit absolute inset-0 w-full cursor-pointer rounded-[inherit]"
                          aria-label={"Select " + name}
                          aria-pressed={selected}
                          onClick={() => toggle(i)}
                          onDoubleClick={() => review(sample)}
                        >
                          <span
                            className={`corner absolute right-2 bottom-2 grid size-5 place-items-center rounded-full border-2 border-panel shadow-resting ${selected ? "bg-signal-ink text-on-contrast" : "bg-panel text-ink-muted"}`}
                          >
                            {selected ? <Check size={12} strokeWidth={3} /> : <Circle size={15} />}
                          </span>
                        </button>
                      </div>
                    )}
                  </section>
                );
              })}
              {view === "all" &&
                planned.map((name) => (
                  <div key={name} className="flex flex-col gap-2">
                    <h2 className="truncate text-label font-medium">{name}</h2>
                    <div className="grid aspect-[672/465] place-items-center rounded-control border border-dashed border-rail-strong text-label text-ink-muted">
                      Pending
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
        <div className="resultbar relative flex shrink-0 flex-col items-center gap-1.5 px-2 pb-4 pt-2">
          {!pair && (
            <span className="rounded-control bg-backdrop px-2 text-caption text-ink-muted">
              Select a second layout to compare or combine.
            </span>
          )}
          <div className="floatbar flex items-center gap-2 rounded-full bg-float py-1.5 pr-1.5 pl-3 shadow-floating">
            <span className="inline-flex gap-1.5" aria-label="Selected layouts">
              {p.pick.map((i) => (
                <span
                  key={i}
                  className="flex size-6 items-center justify-center rounded-chip bg-signal-wash text-label font-semibold text-signal-ink"
                >
                  {letter(i)}
                </span>
              ))}
            </span>
            <span className="h-5 border-l border-line" />
            <Toolbar
              aria-label="Layout actions"
              size="sm"
              variant="outline"
              className="bg-transparent! p-0! shadow-none! ring-0!"
              onAction={action}
              items={[
                { id: "compare", label: compare ? "All layouts" : "Compare", icon: <Columns2 />, disabled: !pair },
                {
                  id: "combine",
                  label: "Combine",
                  icon: <GitMerge />,
                  disabled: !pair || !!direction(p, p.pick[0]) !== !!direction(p, p.pick[1]),
                },
              ]}
            />
            <Button size="sm" onClick={() => action("review")} trailingIcon={<ArrowRight />}>
              Review {p.design.combined ? "draft" : letter(active)}
            </Button>
          </div>
        </div>
      </div>
      <Dialog
        open={blending}
        onOpenChange={blend}
        title="Combine two layouts"
        description={
          mix
            ? "Choose which sections to keep from each layout. The selected lead comes first."
            : "Choose the lead section. The other follows it in a new draft. Your original designs stay on the board."
        }
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => blend(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={mix !== undefined && (!mix.length || mix.length > 16)}
              onClick={() => {
                blend(false);
                review(merged);
                toast.success("Combined draft ready");
              }}
            >
              Open combined draft
            </Button>
          </>
        }
      >
        {pair && (
          <div className="grid gap-3">
            <SegmentedControl
              fullWidth
              size="sm"
              aria-label="Lead section"
              options={p.pick.map((i, n) => ({ value: String(n), label: "Lead with " + letter(i) }))}
              value={String(first)}
              onValueChange={(s) => combine(Number(s))}
            />
            <div className="grid gap-2">
              {mix
                ? [merged.primary, merged.secondary].map((i) => (
                    <div key={i} className="grid gap-2 rounded-control bg-inset p-3">
                      <strong className="text-label">
                        {letter(i)} · {names[i]}
                      </strong>
                      {direction(p, i)?.placements.map(({ id }) => (
                        <Checkbox
                          key={id}
                          label={p.sections.find((s) => s.id === id)!.title}
                          size="sm"
                          checked={mix.some((x) => x.from === i && x.id === id)}
                          onCheckedChange={(checked) => {
                            const next = mix.filter((x) => x.id !== id);
                            if (checked) next.push({ id, from: i });
                            setMix(
                              [merged.primary, merged.secondary].flatMap((j) =>
                                direction(p, j)!.placements.flatMap((s) =>
                                  next.filter((x) => x.from === j && x.id === s.id),
                                ),
                              ),
                            );
                          }}
                        />
                      ))}
                    </div>
                  ))
                : [merged.primary, merged.secondary].map((i, k) => (
                    <div key={i} className="flex items-center gap-3 rounded-control bg-inset p-3">
                      <Badge>{letter(i)}</Badge>
                      <span className="text-body font-medium">{names[i]}</span>
                      <span className="ml-auto text-caption text-ink-muted">{k === 0 ? "First" : "Second"}</span>
                    </div>
                  ))}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

export function ElementsPanel({ p, update, device, setDevice, review }: Editor) {
  const [kind, choose] = useState<Piece>("Button");
  const [pending, setPending] = useState(p.design.elements);
  const lock = p.locks.includes(kind);
  const active = pending[kind];
  const modify = (change: Partial<typeof active>) => setPending({ ...pending, [kind]: { ...active, ...change } });
  const options = labels(kind);
  const effective = {
    ...pending,
    [kind]: { ...active, label: active.label.trim() || p.design.elements[kind].label },
  };
  const design = { ...p.design, elements: effective };
  const [context, setContext] = useState(false);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="toolrow flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-page px-4 py-2.5">
        <SegmentedControl
          size="sm"
          aria-label="Element"
          value={kind}
          onValueChange={(s) => choose(s as Piece)}
          options={pieces.map((s) => ({ label: s, value: s }))}
        />
        <div className="flex items-center gap-2">
          <ThemeChooser value={p.design.theme} change={(theme) => update({ design: { ...p.design, theme } })} />
          <IconButton
            size="sm"
            variant="outline"
            aria-label={context ? "Show variations" : "Preview in context"}
            aria-pressed={context}
            onClick={() => setContext(!context)}
          >
            <Eye />
          </IconButton>
        </div>
      </div>
      <div className="canvas scroll grid min-h-0 flex-1 overflow-auto p-4 sm:p-6">
        <div className="mx-auto my-auto flex min-w-0 w-full max-w-[1250px] flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-title-sm font-semibold tracking-tight">
                {context ? p.screen : kind + " variations"}
              </h2>
              <p className="mt-1 text-label text-ink-muted">
                {context ? "Preview the current draft." : "Eight treatments in the same theme."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {context ? (
                <Devices value={device} change={setDevice} />
              ) : (
                <>
                  <Input
                    size="sm"
                    aria-label="Element text"
                    value={active.label}
                    onValueChange={(label) => modify({ label })}
                    maxLength={32}
                    disabled={lock}
                    onBlur={() => modify({ label: effective[kind].label })}
                    className="w-48"
                  />
                  <IconToggle
                    icon="lock"
                    label="Lock element"
                    pressedLabel="Unlock element"
                    pressed={lock}
                    onPressedChange={(on) => {
                      if (on) update({ design, locks: [...p.locks, kind] });
                      else update({ locks: p.locks.filter((k) => k !== kind) });
                    }}
                  />
                </>
              )}
            </div>
          </div>
          {context ? (
            <Live project={p} design={design} device={device} className="h-[430px]" />
          ) : (
            <div
              role="radiogroup"
              aria-label="Treatments"
              className={`elementsgrid grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5 ${kind === "Input" ? "fields" : ""}`}
            >
              {options.map((name, i) => {
                const picked = active.choice === i;
                return (
                  <div
                    key={name}
                    className={`relative isolate overflow-hidden rounded-nested shadow-resting ${picked ? "outline-2 outline-signal outline-offset-2" : ""}`}
                  >
                    <Skin
                      theme={design.theme}
                      className="flex min-h-32 items-center justify-center bg-panel px-3 pt-4 lg:min-h-44"
                    >
                      <div inert className="flex w-full min-w-0 justify-center [&>*]:max-w-full">
                        <Element kind={kind} elements={{ ...effective, [kind]: { ...effective[kind], choice: i } }} />
                      </div>
                    </Skin>
                    <span className="absolute top-2.5 left-3 flex items-center gap-2 rounded-chip bg-panel/95 px-1 py-0.5 text-caption font-medium text-ink-muted">
                      {name}
                    </span>
                    {picked && <CheckCircle2 className="absolute top-3 right-3 text-signal-ink" size={16} />}
                    <input
                      className="absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-nested focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
                      type="radio"
                      name="treatment"
                      aria-label={name}
                      checked={picked}
                      onChange={() => modify({ choice: i })}
                      disabled={lock}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-label font-medium">
              {lock && <Lock size={14} />}
              {kind} / {options[active.choice]}
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setContext(!context)}>
                {context ? "Back to options" : "In context"}
              </Button>
              <Button
                disabled={!active.label.trim()}
                size="sm"
                trailingIcon={<ArrowRight />}
                onClick={() => review(design)}
              >
                Apply to draft
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
