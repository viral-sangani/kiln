"use client";

import { useEffect, useRef, useState } from "react";
import { SearchInput } from "@kilnui/react/porcelain";
import { MessageCircle, Layers } from "lucide-react";
import { canvasDesign, displayName, namesOf, openThreads, type Project } from "./data";
import { arrange } from "./ExplainGeometry";
import { ExplainGraphic } from "./ExplainGraphic";
import { Thumb } from "./stage";
import { age, useNow } from "./time";

// Don't mount entire dashboards below the fold. Their controls stay inert
// inside the cropped cover, leaving the card itself as the single link.
function Cover({ project, count }: { project: Project; count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, set] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => set(entry.isIntersecting), { rootMargin: "240px" });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  if (project.explanation) {
    const doc = project.explanation;
    const layout = visible
      ? arrange(doc, project.sketch ?? { vertical: false, offsets: {}, strokes: [] })
      : undefined;
    const box = layout?.bbox;
    return (
      <div
        className="canvas grid aspect-[1.14] place-items-center overflow-hidden rounded-nested p-3 shadow-hairline"
        aria-hidden="true"
        ref={ref}
      >
        {layout && box && (
          <svg
            viewBox={[box.left, box.top, box.right - box.left, box.bottom - box.top].join(" ")}
            className="size-full"
          >
            <ExplainGraphic doc={doc} layout={layout} strokes={project.sketch?.strokes} />
          </svg>
        )}
      </div>
    );
  }
  const countShown = Math.min(count, 3);
  const lead = project.design.primary;
  const indices = Array.from(new Set([lead, ...project.kept, 0, 1, 2]))
    .filter((i) => i < count)
    .slice(0, countShown);
  if (indices.length === 3) [indices[1], indices[0]] = [indices[0], indices[1]];
  return (
    <div
      ref={ref}
      className="gallery-cover relative isolate aspect-[1.14] overflow-hidden rounded-nested"
      aria-hidden="true"
    >
      {!count && (
        <div className="absolute inset-0 grid place-items-center text-ink-muted">
          <Layers size={36} strokeWidth={1.4} />
        </div>
      )}
      {!!count && visible && (
        <div className="gallery-fan absolute inset-0" data-count={countShown}>
          {indices.map((i) => (
            <div key={i} className="gallery-art absolute aspect-[1/2] overflow-hidden bg-panel shadow-floating">
              <Thumb project={project} design={canvasDesign(project, i)} device="mobile" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export function Projects({ projects, updated }: { projects: Project[]; updated: Record<string, number> }) {
  const [query, set] = useState("");
  const now = useNow();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key !== "/" ||
        e.defaultPrevented ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,[contenteditable],dialog,[role=menu]")) ||
        document.querySelector("dialog[open]")
      )
        return;
      e.preventDefault();
      field.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const filter = query.trim().toLowerCase();
  const shown = projects.filter((p) => (p.name + " " + p.screen).toLowerCase().includes(filter));
  return (
    <main className="scroll min-h-0 flex-1 overflow-auto bg-panel">
      <div className="gallery mx-auto">
        <div className="gallery-heading flex items-center justify-between gap-4">
          <h1 className="font-semibold tracking-[-0.052em]">Projects</h1>
          <div className="relative w-[min(46%,14.25rem)]">
            <SearchInput
              ref={field}
              aria-label="Search projects"
              aria-keyshortcuts="/"
              placeholder="Search projects"
              value={query}
              onValueChange={set}
              shortcut={false}
              className="gallery-search"
            />
            {!query && (
              <kbd
                aria-hidden
                className="pointer-events-none absolute end-3 top-1/2 grid h-5 w-5 -translate-y-1/2 place-content-center rounded-key border border-line font-sans text-caption text-ink-muted max-sm:hidden"
              >
                /
              </kbd>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
          {shown.map((p) => {
            const designs = namesOf(p).length;
            const notes = openThreads(p).length;
            const title = displayName(p);
            const time = updated[p.key];
            return (
              <article
                key={p.key}
                data-project={p.key}
                data-cover={projects.indexOf(p) % 3}
                className="relative min-w-0"
              >
                <Cover project={p} count={designs} />
                <div className="mt-3 flex items-start justify-between gap-2 px-0.5 sm:mt-5">
                  <h2 className="gallery-title min-w-0 font-semibold tracking-[-0.03em]">
                    <a
                      href={"#" + p.key}
                      className="block truncate after:absolute after:inset-0 after:rounded-nested focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-signal focus-visible:after:ring-offset-4 focus-visible:after:ring-offset-panel"
                      title={title}
                    >
                      {title}
                    </a>
                  </h2>
                  {!!notes && (
                    <span
                      className="flex shrink-0 items-center gap-1.5 text-label text-ink-muted sm:text-body-lg"
                      title="Open comments"
                    >
                      <MessageCircle className="size-4 sm:size-5" strokeWidth={1.65} />
                      {notes}
                      <span className="sr-only"> open comment threads</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 px-0.5 text-caption text-ink-muted sm:mt-2 sm:text-body-lg">
                  {p.explanation
                    ? "Explain board"
                    : designs
                      ? designs + (designs === 1 ? " design" : " designs")
                      : "Waiting for designs"}
                  {time && (
                    <>
                      {" "}
                      · <time dateTime={new Date(time).toISOString()}>{age(time, now)}</time>
                    </>
                  )}
                </p>
              </article>
            );
          })}
        </div>
        {!shown.length && (
          <p role="status" className="mt-12 text-center text-body text-ink-muted">
            No matching projects
          </p>
        )}
      </div>
    </main>
  );
}
