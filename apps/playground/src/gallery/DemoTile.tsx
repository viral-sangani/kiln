import { Badge } from "@kiln/ui/porcelain";
import { ArrowUpRight } from "lucide-react";
import type { Demo } from "../demos";
import { hrefOf } from "./route";

/**
 * One live demo on a card, as on the category pages and the everything page. Its id, "<category>-<slug>", is what
 * `pnpm shoot --demos` looks for; the title links to the component's own page.
 */
export function DemoTile({ demo, portLabel, headingLevel = 3 }: { demo: Demo; portLabel: string; headingLevel?: 2 | 3 }) {
  const span = demo.span === "full" ? "md:col-span-2 2xl:col-span-3" : demo.span === "wide" ? "md:col-span-2" : "";
  const block = demo.category === "blocks";
  const titleId = `${demo.category}-${demo.slug}-title`;
  const Heading = `h${headingLevel}` as const;
  return (
    <article id={`${demo.category}-${demo.slug}`} aria-labelledby={titleId} className={`flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting ${span}`}>
      <header className="flex items-start justify-between gap-3 px-3.5 pt-3 pb-3.5">
        <div className="min-w-0">
          <Heading id={titleId} className="text-body font-medium leading-5 text-ink">
            <a
              href={hrefOf({ page: "component", category: demo.category, slug: demo.slug })}
              className="group/title inline-flex items-center gap-1 rounded-chip outline-none hover:underline hover:decoration-ink-faint hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-signal"
            >
              {demo.name}
              <ArrowUpRight aria-hidden strokeWidth={1.75} className="size-3.5 text-ink-faint transition-colors group-hover/title:text-ink" />
            </a>
          </Heading>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">{demo.summary}</p>
        </div>
        <Badge size="sm" tone={demo.origin === "original" ? "accent" : "neutral"} className="shrink-0">
          {demo.origin === "original" ? "Original" : portLabel}
        </Badge>
      </header>
      <div className={`@container relative flex min-h-48 flex-1 rounded-nested bg-backdrop ${block ? "p-2 sm:p-4" : "items-center justify-center p-4 sm:p-8"}`}>
        <div className={`w-full min-w-0 ${block ? "" : "flex justify-center"}`}>{demo.render()}</div>
      </div>
    </article>
  );
}
