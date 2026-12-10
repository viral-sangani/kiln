import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// By default the playground runs on the package source for instant reloads. KILN_FROM=dist builds it
// against the compiled package instead, the way an app installs it.
const fromDist = process.env.KILN_FROM === "dist";
const src = (path: string) => fileURLToPath(new URL(`../../packages/kiln/src/${path}`, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The playground puts every component on one page, so its single chunk is large on purpose. Apps that import
  // a few components get only those: the package is one ES module per component.
  build: { chunkSizeWarningLimit: 1600 },
  resolve: {
    alias: fromDist
      ? []
      : [
          { find: /^@kiln\/ui$/, replacement: src("index.ts") },
          { find: /^@kiln\/ui\/blocks$/, replacement: src("blocks/index.ts") },
          { find: /^@kiln\/ui\/tokens$/, replacement: src("tokens/index.ts") },
          { find: /^@kiln\/ui\/components\/(.+)$/, replacement: src("components/$1.tsx") },
          { find: /^@kiln\/ui\/styles\.css$/, replacement: src("styles/kiln.css") },
        ],
  },
});
