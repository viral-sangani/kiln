import { LayerContainer } from "@kilnui/react";
import { Component, memo, Suspense, type CSSProperties, type ReactNode } from "react";
import { Example, isExampleLoaded, type Demo, type ThemeDemos } from "../demos";
import { NearContent, useNearGate } from "./near";
import { hangs, roomFor } from "./play";
import { SelfPlay } from "./play/SelfPlay";
import { StageSkin } from "./StageSkin";

export interface LiveProps {
  theme: ThemeDemos;
  demo: Demo;
  /** Where it shows. "page": the one preview of the component's own page. "tile": one of many on a page, or a cover. */
  place?: "page" | "tile";
  /** Shows until the demo's code has loaded. */
  fallback?: ReactNode;
  /**
   * The space between the stage's edge and the demo, as padding classes, for a demo that opens a layer (`roomFor`). Its
   * box then has that padding, not the stage, so the box is the whole stage and a dialog's scrim reaches its edges.
   */
  inset?: string;
}

/**
 * A demo, live, wearing its stage's theme. It goes inside the element that has `stageProps(theme)`. One that throws says
 * so instead of taking the page down with it. A demo with a script in play/ acts itself out when it comes into view
 * (play/SelfPlay.tsx).
 *
 * Every preview is a LayerContainer: the menus, popovers, dialogs, sheets and toasts it opens mount inside it and stay
 * in its box, so a preview that opens one by itself never covers the page, takes focus or makes the page inert, and a
 * layer wears the stage's theme because it is inside the stage. A layer takes focus only when the visitor's focus was
 * already in the preview. The box contains layout only, so a demo's shadows and focus rings still show past its
 * edge; a demo that opens a dialog or a list gets a taller, clipped box (play/index.ts, `roomFor`).
 */
export const Live = memo(function Live({ theme, demo, place = "page", fallback = null, inset = "" }: LiveProps) {
  // A tile's code waits until it is near the screen (near.ts). The wrapper is outside the boundary, so it can watch.
  const { ref, gate } = useNearGate<HTMLDivElement>(place === "tile" && !isExampleLoaded(theme.id, demo));
  const room = roomFor(demo.category, demo.slug, place);
  // The box the preview's layers stay in (see the top of this file).
  const box: CSSProperties = {
    width: "100%",
    minWidth: 0,
    contain: "layout",
    overflow: "visible",
    ...(demo.category === "blocks" ? {} : { display: "flex", alignItems: hangs(demo.category, demo.slug) ? "flex-start" : "center", justifyContent: "center" }),
    // A preview that opens a dialog, a sheet or a list gets room for it, and clips it to its rounded box.
    ...(room ? { minHeight: room, overflow: "clip", borderRadius: "var(--preview-radius, var(--kiln-radius-nested))" } : {}),
  };
  // The mark is for tools and tests, which wait until nothing on the page has it.
  const waiting = (
    <div data-loading="" className="contents">
      {fallback}
    </div>
  );
  const example = (
    <SelfPlay category={demo.category} slug={demo.slug} place={place}>
      <Example theme={theme.id} demo={demo} />
    </SelfPlay>
  );
  return (
    // It holds the preview's room while the code is on its way, so nothing moves when it arrives.
    <div ref={ref} className={room ? "flex w-full min-w-0" : "contents"} style={room ? { minHeight: room } : undefined}>
      {/* The key: another demo in the same place starts fresh, instead of keeping the last one, hidden, until it loads. */}
      <PreviewBoundary key={`${theme.id}/${demo.category}/${demo.slug}`} name={demo.name}>
        <Suspense fallback={waiting}>
          <NearContent gate={gate}>
            <StageSkin theme={theme.id}>
              <LayerContainer data-kiln-preview="" className={room ? inset : ""} style={box}>
                {/* Inside the padding, so a demo still measures the space it has. */}
                {room && inset ? <div className="@container relative flex w-full min-w-0 justify-center">{example}</div> : example}
              </LayerContainer>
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
