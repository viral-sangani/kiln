/*
 * beUI's own previews of its free components (MIT, https://github.com/starc007/ui-components @ 76c1804, Copyright (c)
 * 2026 Saurabh Chauhan), for comparing each Kiln component with the beUI original it was ported from or overlaps with.
 * beui/port.mjs vendors upstream's preview files and what they import into beui/upstream, compiles their Tailwind
 * classes with beUI's theme into beui/styles.generated.css, and lists them in beui/manifest.ts. Nothing is fetched
 * from beui.dev and no beUI Pro code is included.
 *
 * This module is only the list of slugs. A preview's code, and beUI's stylesheet (beui/stage.tsx), load when someone
 * picks beUI on a component page.
 *
 * shader-background and carousel draw with Paper Shaders (@paper-design/shaders-react 0.0.82, Apache-2.0, Copyright
 * 2026 Paper, "Powered by Paper Shaders: https://shaders.paper.design"), a playground dependency loaded only with
 * those two previews; where WebGL 2 is missing each shader is a labelled still gradient (beui/shims/paper-shaders.tsx).
 * Code in the agent previews is unhighlighted, because shiki is not bundled.
 */
import type { ComponentType } from "react";
import { leftOut, manifest } from "./beui/manifest";

export { leftOut };

/** Kiln component slug -> beUI's preview of the matching free component, on beUI's stage, in the page's mode. */
export const previews: Record<string, { load: () => Promise<ComponentType<{ dark: boolean }>> }> = Object.fromEntries(
  Object.entries(manifest).map(([slug, entry]) => [
    slug,
    {
      load: async () => {
        const [{ BeuiStage }, Preview] = await Promise.all([import("./beui/stage"), entry.load()]);
        const Original = ({ dark }: { dark: boolean }) => <BeuiStage Preview={Preview} previewKey={entry.key} dark={dark} />;
        Original.displayName = `BeuiOriginal(${slug})`;
        return Original;
      },
    },
  ]),
);
