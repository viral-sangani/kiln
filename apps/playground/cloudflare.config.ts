// The public site, https://kiln.sidemaxx.ing: a Cloudflare Worker named "kiln" with only static assets, no code of its own.
// `pnpm build` writes everything it serves into dist/: a finished HTML file per page, 404.html, _headers (caching and
// security headers, written with the content security policy's hashes) and _redirects (renamed components).
// scripts/serve.mjs serves dist/ the same way for checks.
//
// Deploy with Cloudflare's CLI, from apps/playground after the build: pnpm exec cf deploy ./dist (add --dry-run to rehearse).
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "kiln",
    compatibilityDate: "2026-12-01",
    // Only the custom domain: no workers.dev address, and no preview addresses for versions.
    workersDev: false,
    previewUrls: false,
    assets: {
      // /charts serves dist/charts.html; /charts/ and /charts.html redirect to /charts.
      htmlHandling: "auto-trailing-slash",
      // An address that names nothing gets the site's own 404.html, with status 404.
      notFoundHandling: "404-page",
    },
    domains: ["kiln.sidemaxx.ing"],
  },
});
