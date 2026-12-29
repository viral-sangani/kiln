// What the site's pages hold before any script runs: each is rendered as a server builds it ahead of time
// (react-dom/static waits for everything the page loads), and the HTML is read. Apart from the other tests, as two
// renderers in one file trip over each other's context.
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { THEMES } from "../src/demos";
import { blocksInGroup, blocksOf } from "../src/gallery/block-groups";
import { InitialPath } from "../src/gallery/navigate";

vi.mock("../src/originals", () => {
  const none: unknown[] = [];
  return { useOriginals: () => none };
});

/** The page at `path`, as the HTML a server sends. */
async function built(path: string): Promise<Document> {
  const { prelude } = await prerender(
    <InitialPath.Provider value={path}>
      <App />
    </InitialPath.Provider>,
  );
  return new DOMParser().parseFromString(await new Response(prelude).text(), "text/html");
}

/**
 * The markup inside `root`, with what React finished after the first pass put back in place. React writes a boundary
 * that resolved late as a placeholder plus the finished part, which its inline script swaps in; either way the markup is
 * in the HTML, not left for the browser to fetch and render.
 */
function finished(page: Document, root: Element): HTMLElement {
  let html = root.innerHTML;
  for (const template of root.querySelectorAll("template[id^='B:']")) {
    const part = page.getElementById(`S:${template.id.slice(2)}`);
    if (part) html += finished(page, part).innerHTML;
  }
  const body = new DOMParser().parseFromString(html, "text/html").body;
  body.querySelectorAll("[data-loading], template").forEach((node) => node.remove());
  return body;
}

describe("the HTML a server builds", () => {
  it("describes the preview without a summary paragraph and includes the import line and props", async () => {
    const page = await built("/actions/button");
    const main = finished(page, page.getElementById("content")!);
    const demo = THEMES[0]!.demos.find((d) => d.slug === "button")!;
    expect(main.textContent).not.toContain(demo.summary);
    expect(main.querySelector('[aria-labelledby="preview-title"]')?.getAttribute("aria-description")).toBe(demo.summary);
    expect(main.textContent).toContain('import { Button } from "@kilnui/react/porcelain";');
    const table = main.querySelector("table")!;
    expect(table.textContent).toContain("Description");
    expect(table.querySelectorAll("tbody tr").length).toBeGreaterThan(3);
  }, 60_000);

  it("has the block on the Blocks page", async () => {
    const page = await built("/blocks");
    const frame = page.querySelector('[data-testid="block-frame"]');
    expect(frame).not.toBeNull();
    const block = blocksInGroup(blocksOf(THEMES[0]!), "featured")[0]!;
    expect(page.getElementById("block-title")?.textContent).toBe(block.name);
    expect(page.body.textContent).not.toContain(block.summary);
    // The Featured group's first block, whole: its own text is there, not a placeholder.
    expect(finished(page, frame!).textContent!.trim().length, block.slug).toBeGreaterThan(40);
  }, 60_000);
});
