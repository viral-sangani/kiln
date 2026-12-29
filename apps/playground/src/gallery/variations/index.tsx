"use client";

import { ChevronDown, LayoutGrid } from "lucide-react";
import { Activity, lazy, Suspense, useId, useState, type ComponentType } from "react";
import type { Demo, ThemeDemos } from "../../demos";
import { PreviewBoundary } from "../Live";
import { ThemePicker } from "../ThemeControl";

// Each page gets the disclosure only. Its controls, examples and icons arrive together on first open.
const explorers: Record<string, ComponentType<{ theme: ThemeDemos }>> = {
  "actions/button": lazy(() => import("./button")),
  "feedback/badge": lazy(() => import("./badge")),
  "text-entry/input": lazy(() => import("./input")),
};

export function Variations({ theme, demo }: { theme: ThemeDemos; demo: Demo }) {
  const Explorer = explorers[`${demo.category}/${demo.slug}`];
  const [expanded, setExpanded] = useState<boolean>();
  const [preview, setPreview] = useState(theme);
  const id = useId();
  if (!Explorer) return null;

  return (
    <section aria-labelledby={id} className="@container mt-4 rounded-panel bg-panel shadow-resting">
      <h2>
        <button
          type="button"
          id={id}
          aria-expanded={!!expanded}
          aria-controls={`${id}-panel`}
          onClick={(event) => {
            if (!expanded) event.currentTarget.scrollIntoView({ block: "start" });
            setExpanded(!expanded);
          }}
          className="flex min-h-14 w-full cursor-pointer items-center gap-2.5 rounded-panel px-4 py-3 text-start text-body font-medium text-ink outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
        >
          <LayoutGrid aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-ink-muted" />
          Explore variations
          <span aria-hidden className="ms-auto text-label font-normal text-ink-muted @max-sm:sr-only">{preview.meta.name}</span>
          <ChevronDown aria-hidden strokeWidth={1.75} className={`size-4 shrink-0 text-ink-muted @max-sm:ms-auto ${expanded ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div id={`${id}-panel`}>
        {/* A closed editor keeps its draft, with its effects stopped. */}
        {expanded !== undefined && (
          <Activity mode={expanded ? "visible" : "hidden"}>
            <div className="mb-2 flex items-center gap-2 px-3 text-label font-medium text-ink @sm:px-4">
              <span>Preview theme</span>
              <ThemePicker theme={preview} label="Preview theme" onThemeChange={setPreview} demo={demo} />
            </div>
            <PreviewBoundary name={`${demo.name} variations`}>
              <Suspense fallback={<p role="status" data-loading="" className="p-4 text-label text-ink-muted">Loading variations…</p>}>
                <Explorer theme={preview} />
              </Suspense>
            </PreviewBoundary>
          </Activity>
        )}
      </div>
    </section>
  );
}
