import { Component, Suspense, type ReactNode } from "react";
import { Example, type Demo, type ThemeDemos } from "../demos";
import { SelfPlay } from "./play/SelfPlay";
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
 * so instead of taking the page down with it. A demo with a script in play/ acts itself out when it comes into view
 * (play/SelfPlay.tsx).
 */
export function Live({ theme, demo, place = "tile", fallback = null }: LiveProps) {
  // The mark is for tools and tests, which wait until nothing on the page has it.
  const waiting = (
    <div data-loading="" className="contents">
      {fallback}
    </div>
  );
  return (
    <PreviewBoundary name={demo.name}>
      <Suspense fallback={waiting}>
        <StageSkin theme={theme.id}>
          <SelfPlay category={demo.category} slug={demo.slug} place={place}>
            <Example theme={theme.id} demo={demo} fallback={waiting} />
          </SelfPlay>
        </StageSkin>
      </Suspense>
    </PreviewBoundary>
  );
}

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
