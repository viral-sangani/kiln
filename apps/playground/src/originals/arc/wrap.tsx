/* Wraps a group's previews in ArcScope, so each one gets Arc's tokens in the page's mode. */
import type { ComponentType } from "react";
import { ArcScope } from "./scope";

export type ArcPreview = ComponentType<{ dark: boolean }>;

export function scoped(map: Record<string, ComponentType>): Record<string, ArcPreview> {
  return Object.fromEntries(
    Object.entries(map).map(([slug, Demo]) => {
      function ArcOriginal({ dark }: { dark: boolean }) {
        return (
          <ArcScope dark={dark}>
            <Demo />
          </ArcScope>
        );
      }
      ArcOriginal.displayName = `ArcOriginal(${slug})`;
      return [slug, ArcOriginal];
    }),
  );
}
