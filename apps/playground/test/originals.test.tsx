// The registry of original libraries, and the originals themselves: which sources a component offers, that every
// preview is filed under a component Kiln has, and that each one loads and mounts in both modes. The registry is tested
// with stand-ins for two sources; the rest of the checks import the real modules.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "../src/demos";

// Stand-ins for the registry test. The slugs are ones no real source could have, except "button", which shows a stand-in
// on Button's page. A `load` entry's loads are counted, and it fails while `lazy.fail` is set.
const lazy = vi.hoisted(() => ({ loads: 0, fail: false }));
vi.mock("../src/originals/uistacks.tsx", () => ({
  previews: { "fixture-both": () => null, "fixture-one": () => null, button: ({ dark }: { dark: boolean }) => <p>UI Stacks stand-in, {dark ? "dark" : "light"}</p> },
}));
vi.mock("../src/originals/panelo.tsx", () => ({
  previews: {
    "fixture-both": () => null,
    "fixture-lazy": {
      load: async () => {
        lazy.loads++;
        if (lazy.fail) throw new Error("offline");
        return { default: ({ dark }: { dark: boolean }) => <p>Lazy stand-in, {dark ? "dark" : "light"}</p> };
      },
    },
  },
}));

// jsdom has no image decoding, which beUI's favicons call. Every browser Kiln supports has it.
HTMLImageElement.prototype.decode ??= () => Promise.resolve();

afterEach(() => vi.restoreAllMocks());

describe("the registry", () => {
  it("offers only the sources that have the component, in a fixed order, and follows a change of slug", async () => {
    const { useOriginals } = await import("../src/originals");
    const { result, rerender } = renderHook(({ slug }) => useOriginals(slug), { initialProps: { slug: "fixture-both" } });
    await waitFor(() => expect(result.current.map((o) => [o.id, o.label])).toEqual([["uistacks", "UI Stacks"], ["panelo", "Panelo"]]));

    rerender({ slug: "fixture-one" });
    await waitFor(() => expect(result.current.map((o) => o.id)).toEqual(["uistacks"]));

    rerender({ slug: "fixture-none" });
    await act(async () => {});
    expect(result.current).toEqual([]);
  });

  it("offers a `load` entry without loading it, loads it once when shown, and lets a failed load be tried again", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { useOriginals } = await import("../src/originals");
    const { result } = renderHook(() => useOriginals("fixture-lazy"));
    await waitFor(() => expect(result.current.map((o) => o.id)).toEqual(["panelo"]));
    expect(lazy.loads).toBe(0);

    const { Preview } = result.current[0]!;
    lazy.fail = true;
    const view = render(<Preview dark={false} />);
    expect(screen.getByRole("status").textContent).toContain("Loading");
    await screen.findByRole("alert");
    expect(lazy.loads).toBe(1);

    lazy.fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect((await screen.findByText(/Lazy stand-in/)).textContent).toBe("Lazy stand-in, light");
    view.rerender(<Preview dark />);
    expect(screen.getByText(/Lazy stand-in/).textContent).toBe("Lazy stand-in, dark");
    view.unmount();

    // Shown again, it is already there: no second load and no loading state.
    render(<Preview dark={false} />);
    expect(screen.getByText(/Lazy stand-in/)).toBeTruthy();
    expect(lazy.loads).toBe(2);
  });

  it("shows an original apart from Kiln's themes, labelled as the original, with Kiln's code under it", async () => {
    history.replaceState(null, "", "/actions/button");
    const { App } = await import("../src/App");
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "Compare with UI Stacks’s original" }));
    expect((await screen.findByText(/UI Stacks stand-in/)).textContent).toBe("UI Stacks stand-in, light");
    expect(screen.getByText("UI Stacks’s original")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show code" }));
    await waitFor(() => expect(document.getElementById("example-code")!.textContent).toContain('from "@kilnui/react/porcelain"'));
    fireEvent.click(screen.getByRole("button", { name: `Back to ${THEMES[0]!.meta.name}` }));
    expect(screen.queryByText(/UI Stacks stand-in/)).toBeNull();
    history.replaceState(null, "", "/");
  });
});

type Preview = ComponentType<{ dark: boolean }>;
/** As in the registry: the preview itself, or a `load` that resolves to it or to a module whose default it is. */
type Entry = Preview | { load: () => Promise<Preview | { default: Preview }> };
type Source = "uistacks" | "arc" | "beui" | "panelo";

async function resolve(entry: Entry): Promise<Preview> {
  if (!("load" in entry)) return entry;
  const value = await entry.load();
  return "default" in value ? value.default : value;
}

/** Waits until a preview shows its source's own stage, in the asked mode, with something on it. */
const SHOWS: Record<Source, (view: HTMLElement, slug: string, dark: boolean) => void | Promise<void>> = {
  uistacks(view, _slug, dark) {
    const stage = view.querySelector(".uistacks-original");
    expect(stage?.classList.contains("dark")).toBe(dark);
    expect(stage?.childElementCount).toBeGreaterThan(0);
  },
  arc(view, _slug, dark) {
    const stage = view.querySelector(".arc-scope.arc-preview");
    expect(stage?.getAttribute("data-arc-theme")).toBe(dark ? "dark" : "light");
    expect(stage?.childElementCount).toBeGreaterThan(0);
  },
  beui(view, _slug, dark) {
    const stage = view.querySelector(".beui-stage");
    expect(stage?.classList.contains("beui-dark")).toBe(dark);
    expect(stage?.childElementCount).toBeGreaterThan(0);
  },
  // jsdom runs no scripts in the frame, so this sees the document handed to it, not what the bundle draws there.
  async panelo(view, slug, dark) {
    const frame = await waitFor(() => {
      const found = view.querySelector("iframe");
      expect(found).not.toBeNull();
      return found!;
    });
    const html = /<html [^>]*>/.exec(frame.getAttribute("srcdoc") ?? "")?.[0];
    expect(html).toContain(`data-slug="${bundleSlug(slug)}"`);
    // A mounted frame keeps its first document and is told of a mode change by message.
    if (!frame.dataset.seen) expect(/class="[^"]*\bdark\b/.test(html!)).toBe(dark);
    frame.dataset.seen = "true";
  },
};

const modules = import.meta.glob<{ previews: Record<string, Entry> }>("../src/originals/{uistacks,arc,beui,panelo}{.ts,.tsx,/index.ts,/index.tsx}");
// The real modules, past the stand-ins above, read up front so that every preview is a test of its own.
const sources = await Promise.all(
  Object.keys(modules).map(async (path) => ({
    name: /originals\/(\w+)/.exec(path)![1] as Source,
    previews: (await vi.importActual<{ previews: Record<string, Entry> }>(path)).previews,
  })),
);
const previewsOf = (name: Source) => sources.find((s) => s.name === name)!.previews;
// Blocks renamed since the Panelo bundle was built keep the bundle's name for their page.
const { BUNDLE_SLUGS } = await vi.importActual<{ BUNDLE_SLUGS: Record<string, string> }>("../src/originals/panelo.tsx");
const bundleSlug = (slug: string) => BUNDLE_SLUGS[slug] ?? slug;

describe("the original sources", () => {
  it("are all there", () => {
    expect(sources.map((s) => s.name).sort()).toEqual(["arc", "beui", "panelo", "uistacks"]);
  });

  it("list every Arc preview that was written, each once", async () => {
    const groups = import.meta.glob<{ previews: Record<string, unknown> }>("../src/originals/arc/previews/*.tsx");
    const written = (await Promise.all(Object.values(groups).map(async (load) => Object.keys((await load()).previews)))).flat();
    expect(written.sort()).toEqual(Object.keys(previewsOf("arc")).sort());
  }, 180_000);

  it("have a page in the Panelo bundle for every Panelo slug", () => {
    const bundle = readFileSync(join(import.meta.dirname, "../src/originals/panelo/bundle/app.js"), "utf8");
    const missing = Object.keys(previewsOf("panelo")).map(bundleSlug).filter((slug) => !new RegExp(`(["'\`]${slug}["'\`]|[{,]${slug}):`).test(bundle));
    expect(missing).toEqual([]);
  });
});

describe.each(sources)("the originals in $name", ({ name, previews }) => {
  it("are each filed under a component Kiln has", () => {
    const slugs = new Set(THEMES.flatMap((t) => t.demos.map((d) => d.slug)));
    const keys = Object.keys(previews);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.filter((key) => !slugs.has(key))).toEqual([]);
  });

  it.each(Object.keys(previews))(
    "%s loads, mounts in Light and Dark and switches between them without errors",
    async (slug) => {
      const errors: string[] = [];
      vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
        errors.push(args.map(String).join(" "));
      });
      const Preview = await resolve(previews[slug]!);
      for (const modes of [[false, true], [true]]) {
        const view = render(<Preview dark={modes[0]!} />);
        for (const dark of modes) {
          view.rerender(<Preview dark={dark} />);
          await act(async () => {});
          await SHOWS[name](view.container, slug, dark);
        }
        view.unmount();
      }
      expect(errors).toEqual([]);
    },
    180_000,
  );
});
