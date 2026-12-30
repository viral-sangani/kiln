import { useState } from "react";
import { ArrowRight, Bookmark, CheckCircle2, Columns2, Eye, GitMerge, LayoutGrid, Lock, Maximize2 } from "lucide-react";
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
import { Devices, Live, Skin, ThemeChooser } from "./stage";
import { Canvas, type BoardActions } from "./Canvas";

export type Editor = {
  p: Project;
  update: (next: Changes) => void;
  device: Device;
  setDevice: (v: Device) => void;
  review: (value: Design) => void;
};

export function Board({
  p,
  update,
  device,
  setDevice,
  review,
  planned,
  ...actions
}: Editor & BoardActions & { planned: string[] }) {
  const [view, viewAs] = useState("all");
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
  // A group takes its descendants with it. Individual children can also be
  // selected independently, in which case the renderer treats orphans as roots.
  function family(index: number, id: string) {
    const members = new Set([id]);
    for (const item of direction(p, index)?.placements ?? []) {
      if (item.parent && members.has(item.parent)) members.add(item.id);
    }
    return [...members].map((id) => ({ from: index, id }));
  }
  function combine(from: number) {
    lead(from);
    const a = p.pick[from],
      b = p.pick[1 - from];
    const header = direction(p, a)?.placements[0];
    const leadSections = header ? family(a, header.id) : [];
    setMix(
      header
        ? [
            ...leadSections,
            ...(direction(p, b)?.placements ?? [])
              .filter((x) => !leadSections.some((s) => s.id === x.id))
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
  function action(id: string) {
    if (id === "compare") viewAs(compare ? "all" : "compare");
    if (id === "combine") {
      combine(0);
      blend(true);
    }
    if (id === "review") review(p.design);
  }
  const tools = (
    <>
      <SegmentedControl
        size="sm"
        aria-label="Show designs"
        className="max-[405px]:[&_svg]:hidden max-[360px]:[&_button]:px-1.5!"
        value={view}
        onValueChange={viewAs}
        options={[
          { value: "all", label: "All " + names.length, icon: <LayoutGrid /> },
          { value: "kept", label: "Kept " + p.kept.length, icon: <Bookmark /> },
          ...(compare ? [{ value: "compare", label: "Compare" }] : []),
        ]}
      />
      <div className="flex flex-wrap items-center gap-2 max-sm:order-last max-sm:mx-auto max-[380px]:gap-1">
        <Checkbox size="sm" label="All layouts" checked={allThemes} onCheckedChange={all} />
        <ThemeChooser
          value={allThemes ? p.defaultTheme : themeFor(p, active)}
          change={(theme) =>
            update(allThemes ? { defaultTheme: theme } : { design: { ...alternative(p, active), theme } })
          }
        />
        <Devices value={device} change={setDevice} />
      </div>
    </>
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-backdrop">
      {!compare && showing.length ? (
        <Canvas
          key={view + device}
          {...actions}
          onBranch={
            actions.onBranch &&
            ((index) => {
              viewAs("all");
              actions.onBranch?.(index);
            })
          }
          {...{ p, update, review, device, setDevice, showing, toggle, tools }}
          planned={view === "all" ? planned : []}
        />
      ) : (
        <>
          <div className="toolrow flex min-h-13 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-page px-4 py-2.5">
            {tools}
          </div>
          <div className="canvas scroll min-h-0 flex-1 overflow-auto p-4 sm:px-6">
            {!showing.length ? (
              <div className="grid min-h-80 place-items-center">
                <EmptyState title="No saved layouts" description="Bookmark a layout to keep it here.">
                  <Button size="sm" onClick={() => viewAs("all")}>
                    See all layouts
                  </Button>
                </EmptyState>
              </div>
            ) : (
              <div className="comparison grid gap-5 sm:grid-cols-2">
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
                      <Live project={p} design={sample} device={device} className="min-h-[405px] flex-1" />
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
      <div className="resultbar relative flex shrink-0 justify-center px-2 pt-2 pb-4">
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
      <Dialog
        open={blending}
        onOpenChange={blend}
        title="Combine two layouts"
        description={
          mix
            ? "Choose the sections and which layout comes first."
            : "Choose which layout comes first. Both originals stay on the board."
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
                            const picked = family(i, id);
                            const next = mix.filter(
                              (x) => (!checked && x.from !== i) || !picked.some((s) => s.id === x.id),
                            );
                            if (checked) next.push(...picked);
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
            <h2 className="text-title-sm font-semibold tracking-tight">{context ? p.screen : kind + " variations"}</h2>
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
                    className={`relative isolate flex min-w-0 flex-col overflow-hidden rounded-nested bg-panel shadow-resting ${picked ? "outline-2 outline-signal outline-offset-2" : ""}`}
                  >
                    <span className="flex items-center justify-between gap-2 px-3 pt-2.5 text-caption font-medium text-ink-muted">
                      {name}
                      {picked && <CheckCircle2 aria-hidden className="shrink-0 text-signal-ink" size={16} />}
                    </span>
                    <Skin
                      theme={design.theme}
                      className="flex min-h-24 flex-1 items-center justify-center bg-panel px-3 pb-3 lg:min-h-36"
                    >
                      <div inert className="flex w-full min-w-0 justify-center [&>*]:max-w-full">
                        <Element kind={kind} elements={{ ...effective, [kind]: { ...effective[kind], choice: i } }} />
                      </div>
                    </Skin>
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
