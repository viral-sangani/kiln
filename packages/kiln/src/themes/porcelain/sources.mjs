// Kiln · Porcelain · the files Tailwind scans for this theme's classes: only the components a project uses, in a
// production build; the whole theme otherwise. styles.css loads this with @config; core/tailwind-sources.mjs explains.
import { themeSources } from "../../core/tailwind-sources.mjs";

export default themeSources(import.meta.url, ["themes/porcelain"]);
