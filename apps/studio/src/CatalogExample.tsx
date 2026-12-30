"use client";

import { Component, lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { LayerContainer } from "@kilnui/react";

// Vite enumerates the local catalog at build time. A board can select a slug,
// never specify an import path, URL, or executable module.
const paths = import.meta.glob<{ default: ComponentType }>("../../playground/src/demos/porcelain/*/*.tsx");
const demos = new Map(
  Object.entries(paths).map(([path, load]) => [path.split("/").pop()!.slice(0, -4), lazy(load)]),
);

class ExampleBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p role="alert">Example unavailable. Reload to retry.</p> : this.props.children;
  }
}

export function CatalogExample({ slug }: { slug: string }) {
  const Example = demos.get(slug);
  if (!Example) return <p role="alert">Example unavailable.</p>;
  return (
    <ExampleBoundary key={slug}>
      <Suspense
        fallback={
          <div
            className="h-24 motion-safe:animate-pulse rounded-panel bg-tint"
            role="status"
            aria-label="Loading example"
          />
        }
      >
        <LayerContainer className="@container relative isolate flex min-h-32 min-w-0 w-full items-center justify-center [contain:layout]">
          <Example />
        </LayerContainer>
      </Suspense>
    </ExampleBoundary>
  );
}
