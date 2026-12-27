import { ArrowUpRight } from "lucide-react";
import type { Demo, ThemeDemos } from "../demos";
import { Live } from "./Live";
import { hrefOf } from "./route";
import { stageProps } from "./stage";

/**
 * One live demo on a tile, as on the category pages and the hidden /all page. Its id, "<category>-<slug>", is what
 * `pnpm shoot --demos` looks for; the name links to the component's own page. The tile is the shell's (Porcelain);
 * the box the demo renders in is a stage in the page's theme (gallery/stage.ts).
 */
export function DemoTile({ theme, demo, headingLevel = 3 }: { theme: ThemeDemos; demo: Demo; headingLevel?: 2 | 3 }) {
  const span = demo.span === "full" ? "md:col-span-2 2xl:col-span-3" : demo.span === "wide" ? "md:col-span-2" : "";
  const block = demo.category === "blocks";
  const titleId = `${demo.category}-${demo.slug}-title`;
  const Heading = `h${headingLevel}` as const;
  return (
    <article id={`${demo.category}-${demo.slug}`} aria-labelledby={titleId} className={`flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting ${span}`}>
      <Heading id={titleId} className="px-2.5 pt-1.5 pb-2.5 text-body font-medium leading-5 text-ink">
        <a
          href={hrefOf({ page: "component", category: demo.category, slug: demo.slug }, theme)}
          className="group/title inline-flex items-center gap-1 rounded-chip outline-none hover:underline hover:decoration-ink-faint hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-signal"
        >
          {demo.name}
          <ArrowUpRight aria-hidden strokeWidth={1.75} className="size-3.5 text-ink-faint transition-colors group-hover/title:text-ink" />
        </a>
      </Heading>
      <div {...stageProps(theme)} className={`@container relative flex min-h-48 flex-1 rounded-nested bg-backdrop ${block ? "p-2 sm:p-4" : "items-center justify-center p-4 sm:p-8"}`}>
        <div className={`w-full min-w-0 ${block ? "" : "flex justify-center"}`}>
          <Live theme={theme} demo={demo} place="tile" />
        </div>
      </div>
    </article>
  );
}
