import "./styles/site.css";
import { StrictMode } from "react";
import { createRoot, hydrateRoot, type ErrorInfo } from "react-dom/client";
import { App } from "./App";
import { followLinks, InitialPath, keepScroll, reloadOnStaleFiles } from "./gallery/navigate";
import { loadPage, preparePage } from "./gallery/pages";
import { movedTo } from "./gallery/route";

/*
 * The site in the browser. Every page arrives as finished HTML, built ahead of time for one path (scripts/build.mjs
 * writes it in #root's data-path): React takes it over (hydrates) once the page's own code is there, so nothing on show
 * changes. Under `pnpm dev` there is no HTML yet, and React renders the page itself.
 */

// Links from before the site had real pages ("/?theme=glass#/charts/line-chart") go to the page's address first. The
// HTML is still the one built for "/": it is taken over as that, then the site moves to the page.
const moved = movedTo(location);
if (moved) history.replaceState(null, "", moved);

reloadOnStaleFiles();
keepScroll();
followLinks(document, preparePage);

/** A page's HTML that React could not take over as it was: in a test run, and in the console for anyone looking. */
function reportRecoverable(error: unknown, info: ErrorInfo) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Kiln: the page's HTML did not match what the browser rendered (${location.pathname}). ${message}`, info.componentStack ?? "");
}

const root = document.getElementById("root")!;
const built = root.dataset.path;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

/** Not at the top level of the module: the page's code imports this file's chunk, so each would wait for the other. */
async function takeOver(path: string) {
  await loadPage(path).catch(() => {}); // A failed load is met again, and reported, where the page renders.
  hydrateRoot(root, <InitialPath value={path}>{app}</InitialPath>, { onRecoverableError: reportRecoverable });
}

if (built === undefined) createRoot(root).render(app);
else void takeOver(built);
