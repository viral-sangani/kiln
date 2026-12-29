// The site as the build makes it (src/entry-server.tsx, scripts/build.mjs): each page rendered ahead of time, then taken
// over in the browser. React must find exactly what the server sent, or it throws the HTML away and the page flickers.
import { act } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { prerender } from "react-dom/static";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App";
import { pages, render } from "../src/entry-server";
import { InitialPath } from "../src/gallery/navigate";
import { loadPage } from "../src/gallery/pages";

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

/** Renders `path` as the build does, puts the HTML on the page and hydrates it as main.tsx does. */
async function hydrate(path: string, address = path) {
  const html = await render(path);
  // React's server leaves the context of the last thing it rendered in place, and here the browser's side runs in the
  // same process: without this it would take over a Liquid Glass page with glass switched on outside the previews too.
  await prerender(<i />);
  const container = document.createElement("div");
  container.id = "root";
  container.innerHTML = html;
  document.body.append(container);
  history.replaceState(null, "", address);
  const before = container.textContent;
  const mismatches: string[] = [];
  await loadPage(path);
  await act(async () => {
    root = hydrateRoot(
      container,
      <InitialPath value={path}>
        <StrictMode>
          <App />
        </StrictMode>
      </InitialPath>,
      { onRecoverableError: (error) => mismatches.push(String(error)) },
    );
    await new Promise((done) => setTimeout(done, 300));
  });
  return { container, before, mismatches };
}

describe("pages built ahead of time", () => {
  it("lists every page of every theme once, and a 404 page", () => {
    const list = pages([]);
    const paths = list.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(expect.arrayContaining(["/", "/sdk", "/charts", "/charts/line-chart", "/glass", "/glass/charts/line-chart", "/blocks", "/404"]));
    const button = list.find((page) => page.path === "/glass/actions/button")!;
    expect(button.head.canonical).toBe("https://kiln.sidemaxx.ing/glass/actions/button");
    expect(button.head.title).toContain("Liquid Glass");
    for (const id of ["stoneware", "terracotta", "raku", "celadon", "enamel"]) {
      const inherited = list.find((page) => page.path === `/${id}/actions/button`)!;
      expect(inherited.head.canonical).toBe(`https://kiln.sidemaxx.ing/${id}/actions/button`);
      expect(inherited.demos).toEqual(["porcelain/actions/button.tsx"]);
    }
    expect(list.find((page) => page.path === "/404")!.head.canonical).toBeNull();
  });

  it.each(["/", "/sdk", "/actions/button", "/glass/charts/line-chart", "/glass/blocks", "/raku/actions/button", "/tokens"])("hydrates %s without a mismatch", async (path) => {
    const { container, before, mismatches } = await hydrate(path);
    expect(mismatches).toEqual([]);
    expect(container.querySelector("#page-title")).not.toBeNull();
    // The page on show is the one that was sent, not a fresh render of something else.
    expect(container.querySelector("#page-title")!.textContent!.length).toBeGreaterThan(0);
    expect(before).toContain(container.querySelector("#page-title")!.textContent);
  });

  it("takes over the 404 page at any address, then shows that address's theme", async () => {
    const { container, mismatches } = await hydrate("/404", "/glass/nowhere");
    expect(mismatches).toEqual([]);
    await act(async () => new Promise((done) => setTimeout(done, 100)));
    expect(container.querySelector('header a[href^="/glass"]')).not.toBeNull();
  });
});
