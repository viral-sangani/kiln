// Kiln · Liquid Glass · the files Tailwind scans for this theme's classes: only the components a project uses, in a
// production build; the whole theme otherwise. Glass's modules re-export Porcelain's, so those count too. styles.css
// loads this with @config; core/tailwind-sources.mjs explains.
import { themeSources } from "../../core/tailwind-sources.mjs";

export default themeSources(import.meta.url, ["themes/glass", "themes/porcelain/components", "themes/porcelain/blocks"]);
