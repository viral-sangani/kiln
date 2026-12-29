import { ArrowUpRight } from "lucide-react";
import type { Demo, ThemeDemos } from "../demos";
import { Live } from "./Live";
import { layerOf } from "./layers";
import { roomFor } from "./play";
import { hrefOf } from "./route";
import { stageProps } from "./stage";

/**
 * One live demo on a tile, as on the category pages and the hidden /all page: its name, which links to its own page,
 * what it does in a sentence, and the demo. Its id, "<category>-<slug>", is what `pnpm shoot --demos` looks for. The
 * tile is the shell's (Porcelain); the box the demo renders in is a stage in the page's theme (gallery/stage.ts).
 * `span` is the tile's width at two and three columns, from `packTiles`.
 */
export function DemoTile({ theme, demo, headingLevel = 3, span = "" }: { theme: ThemeDemos; demo: Demo; headingLevel?: 2 | 3; span?: string }) {
  const block = demo.category === "blocks";
  // A demo that opens a layer fills the stage, padding and all: see Live's `inset`.
  const fills = roomFor(demo.category, demo.slug, "tile") > 0;
  const titleId = `${demo.category}-${demo.slug}-title`;
  const Heading = `h${headingLevel}` as const;
  return (
    <article id={`${demo.category}-${demo.slug}`} aria-labelledby={titleId} className={`flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting ${span}`}>
      <div className="px-2.5 pt-1.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <Heading id={titleId} className="text-body font-medium leading-5 text-ink">
            <a
              href={hrefOf({ page: "component", category: demo.category, slug: demo.slug }, theme)}
              className="group/title inline-flex min-h-6 items-center gap-1 rounded-chip outline-none hover:underline hover:decoration-ink-faint hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-signal"
            >
              {demo.name}
              <ArrowUpRight aria-hidden strokeWidth={1.75} className="size-3.5 shrink-0 text-ink-faint transition-colors group-hover/title:text-ink" />
            </a>
          </Heading>
          <span className="rounded-chip bg-tint px-2 py-0.5 text-caption leading-4 text-ink-muted">{layerOf(demo).label}</span>
        </div>
        <p className="text-label leading-5 text-pretty text-ink-muted">{demo.summary}</p>
      </div>
      <div
        {...stageProps(theme)}
        className={`@container relative flex min-h-48 flex-1 rounded-nested bg-backdrop ${block ? "p-2 sm:p-4" : fills ? "" : "items-center justify-center p-4 sm:p-8"}`}
      >
        <div className={`w-full min-w-0 ${block ? "" : "flex justify-center"}`}>
          <Live theme={theme} demo={demo} place="tile" inset="p-4 sm:p-8" />
        </div>
      </div>
    </article>
  );
}

const WANTS = { normal: 1, wide: 2, full: 3 } as const;

/**
 * How many columns each tile takes in a grid of `columns`, in order, so that every row is full: a tile that would leave
 * a gap (a wide one that doesn't fit beside the tiles before it, or the last one) has the tile before it grow into the
 * gap instead. The order never changes.
 */
export function packRows(wants: readonly number[], columns: number): number[] {
  const spans: number[] = [];
  let used = 0;
  wants.forEach((want) => {
    const span = Math.min(want, columns);
    if (used > 0 && used + span > columns) {
      spans[spans.length - 1]! += columns - used;
      used = 0;
    }
    spans.push(span);
    used = (used + span) % columns;
  });
  if (used > 0) spans[spans.length - 1]! += columns - used;
  return spans;
}

// Literal class names, so Tailwind finds them. The grid is one column, two from md, three from 2xl.
const MD = ["", "md:col-span-1", "md:col-span-2"];
const XXL = ["", "2xl:col-span-1", "2xl:col-span-2", "2xl:col-span-3"];

/** The span classes of each demo's tile in the category grid (one column, two from md, three from 2xl): no holes. */
export function packTiles(demos: readonly Demo[]): string[] {
  const wants = demos.map((demo) => WANTS[demo.span ?? "normal"]);
  const two = packRows(wants, 2);
  const three = packRows(wants, 3);
  return demos.map((_, i) => `${MD[two[i]!]} ${XXL[three[i]!]}`);
}

/** A category's demos on tiles, in a grid with no holes. */
export function TileGrid({ theme, demos, headingLevel }: { theme: ThemeDemos; demos: readonly Demo[]; headingLevel?: 2 | 3 }) {
  const spans = packTiles(demos);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {demos.map((demo, i) => (
        <DemoTile key={demo.slug} theme={theme} demo={demo} headingLevel={headingLevel} span={spans[i]} />
      ))}
    </div>
  );
}
