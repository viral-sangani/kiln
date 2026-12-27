import { Component, memo, Suspense, type ReactNode } from "react";
import { Example, isExampleLoaded, type Demo, type ThemeDemos } from "../demos";
import { NearContent, useNearGate } from "./near";
import { StageSkin } from "./StageSkin";

export interface LiveProps {
  theme: ThemeDemos;
  demo: Demo;
  /** Where it shows. "page": the one preview of the component's own page. "tile": one of many on a page, or a cover. */
  place?: "page" | "tile";
  /** Shows until the demo's code has loaded. */
  fallback?: ReactNode;
}

/**
 * A demo, live, wearing its stage's theme. It goes inside the element that has `stageProps(theme)`. One that throws says
 * so instead of taking the page down with it.
 */
export const Live = memo(function Live({ theme, demo, place = "page", fallback = null }: LiveProps) {
  // A tile's code waits until it is near the screen (near.ts). The wrapper is outside the boundary, so it can watch.
  const { ref, gate } = useNearGate<HTMLDivElement>(place === "tile" && !isExampleLoaded(theme.id, demo));
  // The mark is for tools and tests, which wait until nothing on the page has it.
  const waiting = (
    <div data-loading="" className="contents">
      {fallback}
    </div>
  );
  return (
    <div ref={ref} className="contents">
      <PreviewBoundary name={demo.name}>
        <Suspense fallback={waiting}>
          <NearContent gate={gate}>
            <StageSkin theme={theme.id}>
              <Example theme={theme.id} demo={demo} fallback={waiting} />
            </StageSkin>
          </NearContent>
        </Suspense>
      </PreviewBoundary>
    </div>
  );
});

/** Keeps a preview that throws from taking the page down with it. */
export class PreviewBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="p-4 text-label leading-5 text-ink-muted">{this.props.name} failed to render.</p> : this.props.children;
  }
}
