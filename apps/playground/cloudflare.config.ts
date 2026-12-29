// One origin. Static pages are served directly. Only the private Studio API and MCP use the Worker.
import { bindings, exports as workerExports, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "kiln",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "../studio/server/worker.ts",
    exports: { Studio: workerExports.durableObject({ storage: "sqlite" }) },
    env: {
      ASSETS: bindings.assets(),
      AI: bindings.ai(),
      STUDIO_INVITE_HASH: bindings.secret(),
    },
    // Only the custom domain: no workers.dev address, and no preview addresses for versions.
    workersDev: false,
    previewUrls: false,
    assets: {
      // /charts serves dist/charts.html; /charts/ and /charts.html redirect to /charts.
      runWorkerFirst: ["/studio/api/*", "/studio/mcp"],
      htmlHandling: "auto-trailing-slash",
      // An address that names nothing gets the site's own 404.html, with status 404.
      notFoundHandling: "404-page",
    },
    domains: ["kiln.sidemaxx.ing"],
  },
});
