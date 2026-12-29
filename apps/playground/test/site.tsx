// Opens the site at an address, and moves around it, the way a reader does. Pages and previews load their code when they
// are shown, so both wait until everything on the page has arrived.
import { act, render, waitFor } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App";
import { loadExample } from "../src/demos";
import { loadDoc } from "../src/gallery/docs";
import { navigate } from "../src/gallery/navigate";
import { addressOf } from "../src/gallery/route";

/**
 * Loads the examples a page shows before it opens: the page with every demo would otherwise fill in one by one. A
 * component's page reads its catalog page too, with Suspense; loaded first, it is there on the first render.
 */
async function preload(href: string) {
  const { theme, route } = addressOf(new URL(href, location.href).pathname);
  const demos =
    route.page === "all"
      ? theme.demos
      : "category" in route
        ? theme.demos.filter((d) => d.category === route.category && (route.page === "category" || d.slug === route.slug))
        : [];
  await Promise.all(demos.map((demo) => loadExample(theme.id, demo)));
  if (route.page === "component") await loadDoc(theme.id, route.slug);
}

const arrived = () =>
  waitFor(
    () => {
      expect(document.querySelector("main[aria-busy], [data-loading]")).toBeNull();
      expect(document.getElementById("page-title")).not.toBeNull();
    },
    { timeout: 30_000, interval: 10 },
  );

/** Renders the site already at an address, such as "/charts" or "/glass/actions/button". */
export async function open(href: string) {
  await preload(href);
  history.replaceState(null, "", href);
  // A page whose code is already loaded can still suspend on its first preview in a new theme.
  const view = await act(async () => render(<App />));
  await arrived();
  return view;
}

/** Moves to another page, as a click on a link to it does. */
export async function go(href: string) {
  await preload(href);
  await act(async () => navigate(href));
  await arrived();
}
