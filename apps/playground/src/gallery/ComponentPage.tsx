import { Button, CodeBlock, IconButton, SegmentedControl, Skeleton } from "@kiln/ui/porcelain";
import { ArrowLeft, ArrowRight, Code, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { Component, useState, type ReactNode } from "react";
import { THEMES, themeHref, type Demo, type ThemeDemos } from "../demos";
import { useOriginals } from "../originals";
import { useDoc } from "./docs";
import { categoryOf, demosIn, neighbours } from "./meta";
import { useMode } from "./mode";
import { ModeControl } from "./ModeControl";
import { loadPage } from "./navigate";
import { hrefOf } from "./route";
import { stageProps } from "./stage";
import { StageSkin } from "./StageSkin";
import { store } from "./store";

type Width = "full" | "phone";

/* The look chosen for each component, remembered per component: picking Arc on Button leaves Tabs on Porcelain. */
const LOOKS_KEY = "kiln-looks";
function readLooks(): Record<string, string> {
  try {
    const saved: unknown = JSON.parse(store.get(LOOKS_KEY) ?? "{}");
    return saved && typeof saved === "object" ? (saved as Record<string, string>) : {};
  } catch {
    return {};
  }
}
function saveLook(key: string, look: string, fallback: string) {
  const looks = readLooks();
  if (look === fallback) delete looks[key];
  else looks[key] = look;
  store.set(LOOKS_KEY, Object.keys(looks).length ? JSON.stringify(looks) : null);
}

/** One component: its live preview, one look at a time, with the example code on request. */
export function ComponentPage({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const category = categoryOf(demo.category);
  const siblings = demosIn(theme, demo.category);
  const { previous, next } = neighbours(siblings, siblings.indexOf(demo));
  const block = demo.category === "blocks";
  const mode = useMode();
  const lookKey = `${demo.category}/${demo.slug}`;
  const own = `theme:${theme.id}`;
  const [chosen, setChosen] = useState(() => readLooks()[lookKey] ?? own);
  // The picked original's source loads straight away; the others load when the browser is idle.
  const originals = useOriginals(demo.slug, chosen.startsWith("original:") ? chosen.slice("original:".length) : undefined);

  // Kiln's registered themes that ship this component, then the originals that have a preview of it.
  const looks = [
    ...THEMES.filter((t) => t.demos.some((d) => d.category === demo.category && d.slug === demo.slug)).map((t) => ({ value: `theme:${t.id}`, label: t.meta.name })),
    ...originals.map((o) => ({ value: `original:${o.id}`, label: o.label })),
  ];
  // A saved look whose source isn't loaded (yet) shows Kiln's own until it is.
  const look = looks.some((l) => l.value === chosen) ? chosen : own;
  const original = originals.find((o) => `original:${o.id}` === look);

  const choose = (value: string) => {
    if (value.startsWith("theme:") && value !== own) {
      // Each Kiln theme compiles its own stylesheet, so another theme is a reload with ?theme=.
      loadPage(themeHref(value.slice("theme:".length)));
      return;
    }
    setChosen(value);
    saveLook(lookKey, value, own);
  };

  const [width, setWidth] = useState<Width>("full");
  const [run, setRun] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const lookLabel = looks.find((l) => l.value === look)?.label ?? theme.meta.name;

  return (
    <>
      <header className="pt-8 lg:pt-10">
        <a
          href={hrefOf({ page: "category", category: demo.category })}
          className="rounded-chip text-label font-medium leading-5 text-ink-muted outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
        >
          {category.label}
        </a>
        <h1 id="page-title" tabIndex={-1} className="mt-1 text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
          {demo.name}
        </h1>
      </header>

      <section aria-labelledby="preview-title" className="mt-6 rounded-panel bg-panel p-1.5 shadow-resting">
        <h2 id="preview-title" className="sr-only">
          Preview
        </h2>
        <div className="flex flex-wrap items-center gap-2 px-1 pt-0.5 pb-1.5">
          {looks.length > 1 ? (
            <div className="-my-1 max-w-full overflow-x-auto py-1">
              <SegmentedControl size="sm" aria-label="Look" value={look} onValueChange={choose} options={looks} />
            </div>
          ) : (
            <span className="px-2 text-label font-medium leading-5 text-ink-muted">{lookLabel}</span>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <ModeControl />
            <SegmentedControl
              size="sm"
              aria-label="Preview width"
              value={width}
              onValueChange={(value) => setWidth(value as Width)}
              options={[
                { value: "full", label: "Full width", icon: <Monitor />, hideLabel: true },
                { value: "phone", label: "Phone width, 390 px", icon: <Smartphone />, hideLabel: true },
              ]}
            />
            <IconButton size="sm" variant="ghost" aria-label="Replay the preview" onClick={() => setRun((n) => n + 1)}>
              <RotateCcw strokeWidth={1.75} />
            </IconButton>
          </div>
        </div>

        {/* Kiln's preview is a stage in the page's theme (gallery/stage.ts): the theme's look applies only inside it, and
            Liquid Glass paints the scene glass is seen over. An original's preview is not a stage: the shell's flat
            backdrop, without images. */}
        <div
          data-testid="preview-stage"
          {...(original ? {} : stageProps(theme))}
          className={`relative flex min-h-96 rounded-nested bg-backdrop ${original ? "bg-none" : ""} ${block ? "p-2 sm:p-4" : "items-center justify-center p-4 sm:p-10"}`}
        >
          <div
            key={`${look}-${run}`}
            className={`@container min-w-0 ${width === "phone" ? "mx-auto w-full max-w-[390px] rounded-nested border border-dashed border-line p-3" : "w-full"} ${
              block ? "" : "flex justify-center"
            }`}
          >
            <PreviewBoundary name={`${lookLabel} preview`}>{original ? <original.Preview dark={mode === "dark"} /> : <StageSkin theme={theme.id}>{demo.render()}</StageSkin>}</PreviewBoundary>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1 pt-1.5 pb-0.5">
          <Button
            size="sm"
            variant="ghost"
            leadingIcon={<Code strokeWidth={1.75} />}
            aria-expanded={showCode}
            aria-controls="example-code"
            onClick={() => setShowCode((open) => !open)}
          >
            {`${showCode ? "Hide" : "Show"} ${original ? `${theme.meta.name} ` : ""}code`}
          </Button>
        </div>
        {showCode && (
          <div id="example-code">
            {original && (
              <p className="px-2 pb-2 text-label leading-5 text-ink-muted">
                This is {theme.meta.name}&rsquo;s code for {demo.name}. The {original.label} preview above is the original library&rsquo;s, shown for
                comparison; its code is not part of Kiln.
              </p>
            )}
            <ExampleCode theme={theme} demo={demo} />
          </div>
        )}
      </section>

      <Pager
        label={`${category.label} components`}
        previous={previous && { href: hrefOf({ page: "component", category: previous.category, slug: previous.slug }), label: previous.name }}
        next={next && { href: hrefOf({ page: "component", category: next.category, slug: next.slug }), label: next.name }}
      />
    </>
  );
}

/** The usage example from the component's catalog page, which loads when the code is first shown. */
function ExampleCode({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const doc = useDoc(theme.id, demo.slug);
  if (doc === undefined)
    return (
      <div role="status" className="flex flex-col gap-2.5 rounded-nested bg-inset p-4">
        <span className="sr-only">Loading the code</span>
        <Skeleton shape="line" width="40%" />
        <Skeleton shape="line" width="85%" />
        <Skeleton shape="line" width="70%" />
      </div>
    );
  if (doc === null) return <p className="rounded-nested bg-inset p-4 text-label leading-5 text-ink-muted">No example yet: run pnpm catalog.</p>;
  return <CodeBlock code={doc.example} language="tsx" title={`${demo.slug}-demo.tsx`} maxHeight={640} className="max-w-none! p-0! shadow-none!" />;
}

/** Keeps a preview that throws (most likely a source's original) from taking the page down with it. */
class PreviewBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="text-label leading-5 text-ink-muted">The {this.props.name} failed to render.</p> : this.props.children;
  }
}

/** Links to the components before and after this one in its category. */
export function Pager({ label, previous, next }: { label: string; previous?: { href: string; label: string }; next?: { href: string; label: string } }) {
  if (!previous && !next) return null;
  const link =
    "group flex min-w-0 max-w-[48%] items-center gap-1.5 rounded-control-sm px-2 py-1.5 text-label font-medium leading-5 text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal";
  return (
    <nav aria-label={label} className="mt-6 flex items-center justify-between gap-3">
      {previous ? (
        <a href={previous.href} rel="prev" className={link}>
          <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
          <span className="truncate">
            <span className="sr-only">Previous: </span>
            {previous.label}
          </span>
        </a>
      ) : (
        <span />
      )}
      {next && (
        <a href={next.href} rel="next" className={link}>
          <span className="truncate">
            <span className="sr-only">Next: </span>
            {next.label}
          </span>
          <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
        </a>
      )}
    </nav>
  );
}
