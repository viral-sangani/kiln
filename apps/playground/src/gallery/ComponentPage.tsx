import { Button, CodeBlock, IconButton, SegmentedControl, Skeleton } from "@kilnui/react/porcelain";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Code, Copy, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import { THEMES, themeOf, type Demo, type ThemeDemos } from "../demos";
import { useOriginals } from "../originals";
import { componentPrompt, FAILED_MESSAGE, useCopy } from "./CopyPrompt";
import { loadDoc, useDoc, type ApiEntry, type PropDoc } from "./docs";
import { Live, PreviewBoundary } from "./Live";
import { categoryOf, demosIn, neighbours, sourceUrl } from "./meta";
import { useMode } from "./mode";
import { ModeControl } from "./ModeControl";
import { navigate } from "./navigate";
import { roomFor } from "./play";
import { hrefOf } from "./route";
import { stageProps } from "./stage";

type Width = "full" | "phone";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

/**
 * One component or block, top to bottom: what it is, a live preview in one of Kiln's themes (with the original library's
 * version a click away, for those that have one), the code on request, the import line, the props, and the components
 * before and after it. The import line and the props come from the catalog, read with Suspense, so a page built ahead of
 * time has them in its HTML.
 */
export function ComponentPage({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const category = categoryOf(demo.category);
  const siblings = demosIn(theme, demo.category);
  const { previous, next } = neighbours(siblings, siblings.indexOf(demo));
  const block = demo.category === "blocks";
  const mode = useMode();
  const href = (t: ThemeDemos) => hrefOf({ page: "component", category: demo.category, slug: demo.slug }, t);

  // Kiln's themes that ship this component. Another library's version is not a theme: it sits apart, under "Compare".
  const themes = THEMES.filter((t) => t.demos.some((d) => d.category === demo.category && d.slug === demo.slug));
  const [comparing, setComparing] = useState<string>();
  const originals = useOriginals(demo.slug, comparing);
  const original = originals.find((o) => o.id === comparing);

  const [width, setWidth] = useState<Width>("full");
  // A demo that opens a layer fills its frame (the stage, or the phone on it), padding and all: see Live's `inset`.
  const fills = !original && roomFor(demo.category, demo.slug, "page") > 0;
  const [run, setRun] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const { state, copy } = useCopy();

  const copyForAgent = () =>
    copy(
      loadDoc(theme.id, demo.slug).then((doc) =>
        componentPrompt({
          theme,
          name: demo.name,
          summary: demo.summary,
          slug: demo.slug,
          importLine: doc?.importLine ?? `import { … } from "@kilnui/react/${theme.id}${block ? "/blocks" : ""}";`,
          home: hrefOf({ page: "home" }, theme),
        }),
      ),
    );

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-8 lg:pt-10">
        <div className="min-w-0 max-w-2xl">
          <a
            href={hrefOf({ page: "category", category: demo.category }, theme)}
            className={`inline-flex min-h-6 items-center rounded-chip text-label font-medium leading-5 text-ink-muted transition-colors hover:text-ink ${focusRing}`}
          >
            {category.label}
          </a>
          <h1 id="page-title" tabIndex={-1} className="mt-1 text-display font-semibold leading-10 tracking-[-0.02em] text-balance text-ink outline-none">
            {demo.name}
          </h1>
          <p className="mt-2 text-body-lg leading-6 text-pretty text-ink-muted">{demo.summary}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <a
            href={sourceUrl(theme, demo)}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex h-8 items-center gap-1.5 rounded-control-sm px-3 text-label font-medium text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`}
          >
            Source
            <ArrowUpRight aria-hidden strokeWidth={1.75} className="size-4" />
            <span className="sr-only">(GitHub, opens in a new tab)</span>
          </a>
          <Button size="sm" variant="secondary" leadingIcon={state === "copied" ? <Check strokeWidth={2} /> : <Copy strokeWidth={1.75} />} onClick={copyForAgent}>
            {state === "copied" ? "Copied" : "Copy for your agent"}
          </Button>
          <p role="status" className="sr-only">
            {state === "copied" ? "A prompt for this component is on the clipboard" : state === "failed" ? FAILED_MESSAGE : ""}
          </p>
        </div>
      </header>

      <section aria-labelledby="preview-title" className="mt-6 rounded-panel bg-panel p-1.5 shadow-resting">
        <h2 id="preview-title" className="sr-only">
          Preview
        </h2>
        <div className="flex flex-wrap items-center gap-2 px-1 pt-0.5 pb-1.5">
          {themes.length > 1 ? (
            <div className="flex min-w-0 items-center gap-2">
              <span id="theme-label" className="ps-1.5 text-label font-medium text-ink-muted max-[359px]:sr-only">
                Theme
              </span>
              <SegmentedControl
                size="sm"
                aria-labelledby="theme-label"
                value={theme.id}
                onValueChange={(id) => navigate(`${href(themeOf(id))}${location.search}`)}
                options={themes.map((t) => ({ value: t.id, label: t.meta.name }))}
              />
            </div>
          ) : (
            <span className="ps-1.5 text-label font-medium leading-5 text-ink-muted">{theme.meta.name}</span>
          )}
          <div className="ms-auto flex flex-wrap items-center gap-1">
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

        {/* Kiln's preview is a stage in the page's theme (gallery/stage.ts): the theme's look applies only inside it. An
            original's preview is not a stage: the shell's flat backdrop. */}
        <div
          data-testid="preview-stage"
          {...(original ? {} : stageProps(theme))}
          className={`relative flex min-h-96 rounded-nested bg-backdrop ${original ? "bg-none" : ""} ${
            block ? "p-2 sm:p-4" : fills && width === "full" ? "" : "items-center justify-center p-4 sm:p-10"
          }`}
        >
          {original && (
            <p className="absolute start-3 top-3 z-10 rounded-chip bg-panel px-2 py-0.5 text-caption font-medium text-ink-muted shadow-hairline">
              {original.label}&rsquo;s original
            </p>
          )}
          <div
            key={`${original?.id ?? theme.id}-${run}`}
            className={`@container min-w-0 ${
              width === "phone" ? `mx-auto w-full max-w-[390px] rounded-nested border border-dashed border-line ${fills ? "" : "p-3"}` : "w-full"
            } ${block ? "" : "flex justify-center"}`}
          >
            {original ? (
              <PreviewBoundary name={`${original.label}’s original`}>
                <original.Preview dark={mode === "dark"} />
              </PreviewBoundary>
            ) : (
              <Live theme={theme} demo={demo} place="page" inset={width === "phone" ? "p-3" : "p-4 sm:p-10"} />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1.5 pb-0.5">
          <Button
            size="sm"
            variant="ghost"
            leadingIcon={<Code strokeWidth={1.75} />}
            aria-expanded={showCode}
            aria-controls="example-code"
            onClick={() => setShowCode((open) => !open)}
          >
            {showCode ? "Hide code" : "Show code"}
          </Button>
          {originals.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {original ? (
                <Button size="sm" variant="ghost" aria-pressed onClick={() => setComparing(undefined)}>
                  Back to {theme.meta.name}
                </Button>
              ) : originals.length === 1 ? (
                <Button size="sm" variant="ghost" onClick={() => setComparing(originals[0]!.id)}>
                  Compare with {originals[0]!.label}&rsquo;s original
                </Button>
              ) : (
                <>
                  <span className="ps-2 text-label font-medium text-ink-muted">Compare with</span>
                  {originals.map((o) => (
                    <Button key={o.id} size="sm" variant="ghost" aria-label={`Compare with ${o.label}’s original`} onClick={() => setComparing(o.id)}>
                      {o.label}
                    </Button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
        {showCode && (
          <div id="example-code">
            <Suspense fallback={<CodeSkeleton label="Loading the code" />}>
              <ExampleCode theme={theme} demo={demo} />
            </Suspense>
          </div>
        )}
      </section>

      <Suspense fallback={<CodeSkeleton label="Loading the props" className="mt-10" />}>
        <Reference theme={theme} demo={demo} />
      </Suspense>

      <Pager
        label={`${category.label}: before and after`}
        previous={previous && { href: hrefOf({ page: "component", category: previous.category, slug: previous.slug }, theme), label: previous.name }}
        next={next && { href: hrefOf({ page: "component", category: next.category, slug: next.slug }, theme), label: next.name }}
      />
    </>
  );
}

function CodeSkeleton({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div role="status" data-loading="" className={`flex flex-col gap-2.5 rounded-nested bg-inset p-4 ${className}`}>
      <span className="sr-only">{label}</span>
      <Skeleton shape="line" width="40%" />
      <Skeleton shape="line" width="85%" />
      <Skeleton shape="line" width="70%" />
    </div>
  );
}

/** The usage example: the demo as one file, ready to copy. */
function ExampleCode({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const doc = useDoc(theme.id, demo.slug);
  if (!doc?.example) return <p className="rounded-nested bg-inset p-4 text-label leading-5 text-ink-muted">This one has no example yet.</p>;
  return <CodeBlock code={doc.example} language="tsx" title={`${demo.slug}.tsx`} maxHeight={640} className="max-w-none! p-0! shadow-none!" />;
}

/** "Use it" and "Props", from the component's catalog page. */
function Reference({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const doc = useDoc(theme.id, demo.slug);
  if (!doc) return null;
  const entries = doc.api.filter((entry) => entry.props.some((prop) => prop.name !== "ref"));
  return (
    <>
      {doc.importLine && (
        <section aria-labelledby="use-title" className="mt-10">
          <h2 id="use-title" className="text-title-sm font-semibold leading-7 text-ink">
            Use it
          </h2>
          <CodeBlock code={doc.importLine} language="tsx" lineNumbers={false} wrap className="mt-3 max-w-none!" />
        </section>
      )}
      {entries.length > 0 && (
        <section aria-labelledby="props-title" className="mt-10">
          <h2 id="props-title" className="text-title-sm font-semibold leading-7 text-ink">
            Props
          </h2>
          {entries.map((entry) => (
            <PropsTable key={entry.name} entry={entry} named={entries.length > 1} />
          ))}
        </section>
      )}
    </>
  );
}

/** The element whose own props a component also takes, from what its props extend: `<div>`, `<button>`. */
export function nativeOf(type: string | undefined): string | null {
  if (!type) return null;
  const quoted = /ComponentProps<"(\w+)">/.exec(type)?.[1];
  if (quoted) return quoted;
  const native = /^Native([A-Z]\w*)\b/.exec(type)?.[1];
  if (native && native !== "Element") return native.toLowerCase();
  const html = /HTMLAttributes<HTML(\w+)Element>/.exec(type)?.[1];
  if (html) return html.toLowerCase().replace(/^anchor$/, "a");
  if (/SVGProps</.test(type)) return "svg";
  return null;
}

/**
 * One component's props: a table from 640 px, and below that each prop as a short stack (name, type, default, what it
 * does), so nothing scrolls sideways on a phone. The roles keep it a table for screen readers in both.
 */
function PropsTable({ entry, named }: { entry: ApiEntry; named: boolean }) {
  const props = entry.props.filter((prop) => prop.name !== "ref");
  const native = nativeOf(entry.extends);
  const id = `props-${entry.name}`;
  return (
    <div className="mt-3 first-of-type:mt-3 [&+&]:mt-8">
      {named && (
        <h3 id={id} className="mb-2 font-mono text-label font-medium text-ink">
          {entry.name}
        </h3>
      )}
      <div className="overflow-hidden rounded-panel bg-panel shadow-resting">
        <table role="table" aria-labelledby={named ? id : "props-title"} className="w-full text-start text-label leading-5 max-sm:block">
          <thead role="rowgroup" className="text-ink-muted max-sm:sr-only">
            <tr role="row" className="border-b border-line-faint">
              {["Name", "Type", "Default", "What it does"].map((heading) => (
                <th key={heading} role="columnheader" scope="col" className="px-4 py-2.5 text-start font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="divide-y divide-line-faint max-sm:block">
            {props.map((prop) => (
              <PropRow key={prop.name} prop={prop} />
            ))}
          </tbody>
        </table>
      </div>
      {native && (
        <p className="mt-2 text-label leading-5 text-ink-muted">
          Also takes <code className="font-mono text-ink">ref</code> and the props of <code className="font-mono text-ink">&lt;{native}&gt;</code>.
        </p>
      )}
    </div>
  );
}

function PropRow({ prop }: { prop: PropDoc }) {
  return (
    <tr role="row" className="align-top max-sm:flex max-sm:flex-wrap max-sm:gap-x-4 max-sm:gap-y-1 max-sm:px-4 max-sm:py-3">
      <td role="cell" className="px-4 py-2.5 whitespace-nowrap max-sm:w-full max-sm:p-0">
        <code className="font-mono font-medium break-all text-ink">{prop.name}</code>
        {prop.required && <span className="ms-2 rounded-chip bg-tint px-1.5 py-px text-caption font-medium text-ink-muted">required</span>}
      </td>
      <Cell label="Type" className="font-mono break-words text-ink-muted sm:max-w-72">
        {prop.type}
      </Cell>
      <Cell label="Default" className="font-mono text-ink-muted">
        {prop.defaultValue ?? <span aria-label="none">–</span>}
      </Cell>
      <td role="cell" className="px-4 py-2.5 text-pretty text-ink-muted max-sm:w-full max-sm:p-0">
        {prop.doc}
      </td>
    </tr>
  );
}

/** A cell that, on a phone, says what it is: "Type", "Default". */
function Cell({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <td role="cell" className="px-4 py-2.5 max-sm:flex max-sm:min-w-0 max-sm:gap-1.5 max-sm:p-0">
      <span aria-hidden className="shrink-0 text-ink-faint sm:hidden">
        {label}
      </span>
      <span className={`block min-w-0 ${className}`}>{children}</span>
    </td>
  );
}

/** Links to the components before and after this one in its category. */
export function Pager({ label, previous, next }: { label: string; previous?: { href: string; label: string }; next?: { href: string; label: string } }) {
  if (!previous && !next) return null;
  const link = `group flex min-h-10 min-w-0 max-w-[48%] items-center gap-1.5 rounded-control-sm px-2 text-label font-medium leading-5 text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`;
  return (
    <nav aria-label={label} className="mt-10 flex items-center justify-between gap-3 border-t border-line-faint pt-4">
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
        <a href={next.href} rel="next" className={`${link} ms-auto`}>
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
