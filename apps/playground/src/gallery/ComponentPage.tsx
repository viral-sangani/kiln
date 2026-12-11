import { Badge, Breadcrumbs, CodeBlock, CopyButton, IconButton, SegmentedControl, Skeleton } from "@kiln/ui/porcelain";
import { Code, Eye, Monitor, RotateCcw, Smartphone, SquareArrowOutUpRight } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import type { Demo, ThemeDemos } from "../demos";
import { Pager } from "./CategoryPage";
import { useDoc, type ApiEntry, type PropDoc } from "./docs";
import { categoryOf, demosIn, neighbours, portLabelOf } from "./meta";
import { hrefOf } from "./route";

/** Where the source links point. */
const REPOSITORY = "https://github.com/viral-sangani/kiln/blob/main";

/** Text with `code` spans, as the catalog writes them. */
function inline(text: string): ReactNode {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 1 ? (
      <code key={i} className="rounded-micro bg-inset px-1 py-px font-mono text-[0.9em] text-ink">
        {part.slice(1, -1)}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

type View = "preview" | "code";
type Width = "full" | "phone";

/** One component: a live preview with its example code, the props of each export, its search words and its source. */
export function ComponentPage({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const doc = useDoc(theme.id, demo.slug);
  const category = categoryOf(demo.category);
  const siblings = demosIn(theme, demo.category);
  const { previous, next } = neighbours(siblings, siblings.indexOf(demo));
  const block = demo.category === "blocks";
  const [view, setView] = useState<View>("preview");
  const [width, setWidth] = useState<Width>("full");
  const [run, setRun] = useState(0);

  return (
    <>
      <header className="pt-8 lg:pt-10">
        <Breadcrumbs
          size="sm"
          items={[
            { label: "Overview", href: hrefOf({ page: "overview" }) },
            { label: category.label, href: hrefOf({ page: "category", category: demo.category }) },
            { label: demo.name },
          ]}
        />
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
            {demo.name}
          </h1>
          <div className="flex items-center gap-1.5">
            <Badge size="sm" tone={demo.origin === "original" ? "accent" : "neutral"}>
              {demo.origin === "original" ? "Original" : portLabelOf(theme)}
            </Badge>
            {block && (
              <Badge size="sm" variant="outline">
                Block
              </Badge>
            )}
          </div>
        </div>
        <p className="mt-2 max-w-3xl text-lead leading-7 text-ink-muted">{demo.summary}</p>
        <div className="mt-5 flex max-w-full items-center gap-1 rounded-control bg-panel py-1 pr-1 pl-3.5 shadow-hairline sm:inline-flex">
          {doc ? (
            <code className="min-w-0 flex-1 truncate font-mono text-label leading-5 text-ink">{doc.importLine}</code>
          ) : (
            <Skeleton shape="line" width={280} />
          )}
          <CopyButton size="sm" value={doc?.importLine ?? ""} disabled={!doc} aria-label="Copy the import" className="shrink-0" />
        </div>
      </header>

      <section id="example" aria-labelledby="example-title" className="mt-6 rounded-panel bg-panel p-1.5 shadow-resting">
        <h2 id="example-title" className="sr-only">
          Example
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-0.5 pb-1.5">
          <SegmentedControl
            size="sm"
            aria-label="Show"
            value={view}
            onValueChange={(value) => setView(value as View)}
            options={[
              { value: "preview", label: "Preview", icon: <Eye /> },
              { value: "code", label: "Code", icon: <Code /> },
            ]}
          />
          {view === "preview" && (
            <div className="flex items-center gap-1">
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
              <IconButton size="sm" variant="ghost" aria-label="Replay the demo" onClick={() => setRun((n) => n + 1)}>
                <RotateCcw strokeWidth={1.75} />
              </IconButton>
            </div>
          )}
        </div>
        {view === "preview" ? (
          <div className={`relative flex min-h-80 rounded-nested bg-backdrop ${block ? "p-2 sm:p-4" : "items-center justify-center p-4 sm:p-10"}`}>
            <div
              key={run}
              className={`@container min-w-0 ${width === "phone" ? "mx-auto w-full max-w-[390px] rounded-nested border border-dashed border-line p-3" : "w-full"} ${
                block ? "" : "flex justify-center"
              }`}
            >
              {demo.render()}
            </div>
          </div>
        ) : doc ? (
          <CodeBlock code={doc.example} language="tsx" title={`${demo.slug}-demo.tsx`} maxHeight={640} className="max-w-none! p-0! shadow-none!" />
        ) : (
          <Loading />
        )}
      </section>

      <section id="api" aria-labelledby="api-title" className="mt-12">
        <h2 id="api-title" className="text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
          API
        </h2>
        {doc === undefined ? (
          <Loading />
        ) : doc === null ? (
          <p className="mt-2 text-body text-ink-muted">This component has no catalog page yet: run pnpm catalog.</p>
        ) : (
          <div className="mt-4 flex flex-col gap-10">
            {doc.api.map((entry) => (
              <ApiSection key={entry.name} entry={entry} />
            ))}
            {doc.alsoExported && (
              <div>
                <h3 className="text-body-lg font-semibold leading-6 text-ink">Also exported</h3>
                <CodeBlock className="mt-3 max-w-none!" code={doc.alsoExported} language="ts" lineNumbers={false} wrap />
              </div>
            )}
            {doc.types && (
              <div>
                <h3 className="text-body-lg font-semibold leading-6 text-ink">Types</h3>
                <CodeBlock className="mt-3 max-w-none!" code={doc.types} language="ts" lineNumbers={false} maxHeight={520} />
              </div>
            )}
          </div>
        )}
      </section>

      <section id="more" aria-labelledby="more-title" className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
        <h2 id="more-title" className="sr-only">
          More about {demo.name}
        </h2>
        <div className="rounded-panel bg-panel p-5 shadow-resting">
          <h3 className="text-body font-medium leading-5 text-ink">Search words</h3>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">Other words that find it with kiln search and in the catalog.</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {demo.keywords.map((keyword) => (
              <li key={keyword} className="inline-flex h-6 items-center rounded-full bg-inset px-2.5 text-caption text-ink-muted">
                {keyword}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-panel bg-panel p-5 shadow-resting">
          <h3 className="text-body font-medium leading-5 text-ink">Source</h3>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">{doc?.origin ? `${doc.origin[0]!.toUpperCase()}${doc.origin.slice(1)}.` : " "}</p>
          {doc?.source ? (
            <a
              href={`${REPOSITORY}/${doc.source}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-chip font-mono text-caption leading-5 text-signal-ink underline decoration-signal-ink/30 underline-offset-4 outline-none hover:decoration-signal-ink focus-visible:ring-2 focus-visible:ring-signal"
            >
              <span className="truncate">{doc.source}</span>
              <SquareArrowOutUpRight aria-hidden strokeWidth={1.75} className="size-3.5 shrink-0" />
              <span className="sr-only">(GitHub, opens in a new tab)</span>
            </a>
          ) : (
            <Skeleton shape="line" width={240} className="mt-3" />
          )}
        </div>
      </section>

      <Pager
        label={`${category.label} components`}
        previous={previous && { href: hrefOf({ page: "component", category: previous.category, slug: previous.slug }), label: previous.name }}
        next={next && { href: hrefOf({ page: "component", category: next.category, slug: next.slug }), label: next.name }}
      />
    </>
  );
}

function Loading() {
  return (
    <div role="status" className="mt-4 flex flex-col gap-2.5 rounded-nested bg-panel p-4">
      <span className="sr-only">Loading</span>
      <Skeleton shape="line" width="40%" />
      <Skeleton shape="line" width="85%" />
      <Skeleton shape="line" width="70%" />
    </div>
  );
}

function ApiSection({ entry }: { entry: ApiEntry }) {
  return (
    <div className="min-w-0">
      <h3 className="font-mono text-body-lg font-semibold leading-6 text-ink">{entry.name}</h3>
      {entry.about && <p className="mt-1.5 max-w-3xl text-body leading-6 text-ink-muted">{inline(entry.about)}</p>}
      {entry.signature && (
        <p className="mt-2">
          <code className="rounded-chip bg-inset px-1.5 py-0.5 font-mono text-caption leading-5 text-ink-muted">{entry.signature}</code>
        </p>
      )}
      {entry.props.length > 0 && <PropsTable name={entry.name} props={entry.props} />}
      {entry.extends && (
        <p className="mt-2.5 text-label leading-5 text-ink-muted">
          Also takes every prop of <code className="rounded-micro bg-inset px-1 py-px font-mono text-[0.9em] text-ink">{entry.extends}</code>.
        </p>
      )}
      {entry.code && <CodeBlock className="mt-3 max-w-none!" code={entry.code} language="ts" lineNumbers={false} wrap />}
    </div>
  );
}

/** A table from medium widths up; below that, one block per prop, so a phone never scrolls sideways. */
function PropsTable({ name, props }: { name: string; props: PropDoc[] }) {
  const required = (prop: PropDoc) =>
    prop.required && (
      <Badge size="sm" variant="outline" className="ml-1.5">
        Required
      </Badge>
    );
  return (
    <>
      <table className="mt-3 hidden w-full table-fixed border-collapse overflow-hidden rounded-nested bg-panel text-left shadow-resting md:table">
        <caption className="sr-only">Props of {name}</caption>
        <thead>
          <tr className="border-b border-line-faint text-caption leading-4 text-ink-muted">
            <th scope="col" className="w-[22%] py-2.5 pr-3 pl-4 font-medium">
              Prop
            </th>
            <th scope="col" className="w-[26%] py-2.5 pr-3 font-medium">
              Type
            </th>
            <th scope="col" className="w-[14%] py-2.5 pr-3 font-medium">
              Default
            </th>
            <th scope="col" className="py-2.5 pr-4 font-medium">
              Description
            </th>
          </tr>
        </thead>
        <tbody>
          {props.map((prop) => (
            <tr key={prop.name} className="border-b border-line-faint align-top last:border-0">
              <th scope="row" className="py-3 pr-3 pl-4 text-left font-normal">
                <code className="font-mono text-label leading-5 break-words text-ink">{prop.name}</code>
                {required(prop)}
              </th>
              <td className="py-3 pr-3">
                <code className="font-mono text-caption leading-5 break-words text-signal-ink">{prop.type}</code>
              </td>
              <td className="py-3 pr-3">
                <code className="font-mono text-caption leading-5 break-words text-ink-muted">{prop.defaultValue ?? "–"}</code>
              </td>
              <td className="py-3 pr-4 text-label leading-5 text-ink-muted">{inline(prop.doc)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label={`Props of ${name}`} className="mt-3 divide-y divide-line-faint rounded-nested bg-panel shadow-resting md:hidden">
        {props.map((prop) => (
          <li key={prop.name} className="flex flex-col gap-1 px-4 py-3">
            <p className="flex flex-wrap items-center gap-x-1">
              <code className="font-mono text-label leading-5 font-medium text-ink">{prop.name}</code>
              {required(prop)}
            </p>
            <code className="font-mono text-caption leading-5 break-words text-signal-ink">{prop.type}</code>
            {prop.defaultValue !== undefined && (
              <p className="text-caption leading-5 text-ink-muted">
                Default <code className="font-mono">{prop.defaultValue}</code>
              </p>
            )}
            {prop.doc && <p className="text-label leading-5 text-ink-muted">{inline(prop.doc)}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
