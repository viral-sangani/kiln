// The Blocks page (/blocks): its groups, one wide live preview at a time, the desktop, tablet and phone frames, Light
// and Dark, Code with the catalog's example, full screen and reload, and the address that keeps the choice. Each
// block's own page (/blocks/<slug>) and the /all tooling page stay as they were. The registry of original libraries
// is stubbed, as in app.test.tsx, so following a block's Details link doesn't load them.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "../src/demos";
import { BLOCK_GROUPS, blocksInGroup, blocksOf, initialSelection, selectionHref } from "../src/gallery/block-groups";
import { violations } from "./axe";
import { go, open } from "./site";

vi.mock("../src/originals", () => {
  const none: unknown[] = [];
  return { useOriginals: () => none };
});

beforeEach(() => {
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
  localStorage.clear();
  history.replaceState(null, "", "/");
});
afterEach(() => vi.restoreAllMocks());

const porcelain = THEMES.find((t) => t.id === "porcelain")!;
const blocks = blocksOf(porcelain);
/** Named by a group before its demo exists; picked up when it lands. */
const PENDING = new Set(["analytics-dashboard"]);

/** Lets effects, timers and exit animations settle. */
const settle = (ms = 60) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
async function key(name: string, init: KeyboardEventInit = {}) {
  await act(async () => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...init });
  });
}
async function press(element: Element) {
  await act(async () => {
    fireEvent.click(element);
  });
}
const groupBar = () => screen.getByRole("group", { name: "Block groups" });
const groupButton = (label: string) => within(groupBar()).getByRole("button", { name: new RegExp(`^${label}\\b`) });
const blockList = () => screen.getByRole("list", { name: /^Blocks in / });
const blockTitle = () => screen.getByRole("heading", { level: 2, name: (_, el) => el.id === "block-title" }).textContent;
const stage = () => screen.getByTestId("block-stage");
const frame = () => screen.getByTestId("block-frame");
const query = () => new URLSearchParams(location.search);
/** The block's own toolbar, apart from the header's controls. */
const toolbar = () => stage().parentElement!;

describe("block groups", () => {
  it("name only blocks that exist (or are on their way), and All holds every block", () => {
    for (const group of BLOCK_GROUPS) {
      const missing = group.slugs.filter((slug) => !PENDING.has(slug) && !blocks.some((b) => b.slug === slug));
      expect(missing, group.id).toEqual([]);
    }
    expect(blocksInGroup(blocks, "all")).toEqual(blocks);
    // Every block is in a group of its own besides All, so each filter is useful and none is forgotten.
    const grouped = new Set(BLOCK_GROUPS.filter((g) => g.id !== "all").flatMap((g) => g.slugs));
    expect(blocks.filter((b) => !grouped.has(b.slug)).map((b) => b.slug)).toEqual([]);
  });

  it("open on the featured block first, and read a shared link back", () => {
    const first = blocks.find((b) => b.slug === "analytics-dashboard") ?? blocks.find((b) => b.slug === "app-shell")!;
    expect(initialSelection(blocks, "")).toEqual({ group: "featured", slug: first.slug });
    expect(initialSelection(blocks, "?block=passkey-login")).toEqual({ group: "login", slug: "passkey-login" });
    expect(initialSelection(blocks, "?group=all&block=passkey-login")).toEqual({ group: "all", slug: "passkey-login" });
    expect(initialSelection(blocks, "?group=signup&block=passkey-login")).toEqual({ group: "all", slug: "passkey-login" });
    expect(initialSelection(blocks, "?group=nope&block=nope").group).toBe("featured");
    expect(selectionHref("login", "sign-in", "?debug=1")).toBe("?debug=1&group=login&block=sign-in");
    expect(selectionHref("featured", "app-shell", "?debug=1&group=login")).toBe("?debug=1&block=app-shell");
  });
});

describe("the Blocks page", () => {
  it("has the block in the page's HTML, as a server builds it, with no script run", async () => {
    const { prerender } = await import("react-dom/static");
    const { App } = await import("../src/App");
    const { InitialPath } = await import("../src/gallery/navigate");
    const { prelude } = await prerender(
      <InitialPath.Provider value="/blocks">
        <App />
      </InitialPath.Provider>,
    );
    const page = new DOMParser().parseFromString(await new Response(prelude).text(), "text/html");
    const frame = page.querySelector('[data-testid="block-frame"]');
    expect(frame).not.toBeNull();
    // React writes a boundary that resolved late as a placeholder plus the finished part, which its inline script swaps
    // in: the block's own markup is in the HTML either way, not left for the browser to fetch and render.
    let html = frame!.innerHTML;
    for (const template of frame!.querySelectorAll("template[id^='B:']")) html += page.getElementById(`S:${template.id.slice(2)}`)?.innerHTML ?? "";
    const block = blocksInGroup(blocks, "featured")[0]!;
    const rendered = new DOMParser().parseFromString(html, "text/html").body;
    rendered.querySelectorAll("[data-loading], template").forEach((node) => node.remove());
    expect(rendered.textContent!.trim().length, block.slug).toBeGreaterThan(40);
    expect(page.getElementById("block-title")?.textContent).toBe(blocksInGroup(blocks, "featured")[0]!.name);
  });

  it("shows the featured block, live and wide, with the groups the reference asks for", async () => {
    await open("/blocks");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Blocks");
    expect(screen.getByText(`${blocks.length} blocks · ${porcelain.meta.name}`)).toBeTruthy();
    for (const label of ["Featured", "Sidebar", "Login", "Signup", "All"]) expect(groupButton(label)).toBeTruthy();
    expect(groupButton("Featured").getAttribute("aria-pressed")).toBe("true");
    const first = blocksInGroup(blocks, "featured")[0]!;
    expect(blockTitle()).toBe(first.name);
    expect(within(blockList()).getByRole("button", { name: first.name }).getAttribute("aria-pressed")).toBe("true");
    expect(stage().hidden).toBe(false);
    // One block at a time: no tiles, and none of /all's tile ids, on this page.
    expect(document.querySelectorAll("article[id^='blocks-']")).toHaveLength(0);
    await waitFor(() => expect(query().get("block")).toBe(first.slug));
    expect(location.pathname).toBe("/blocks");
  });

  it("filters by group, browses every block, and keeps the choice in the address", async () => {
    const { unmount } = await open("/blocks?debug=1");
    await press(groupButton("Login"));
    expect(within(blockList()).getAllByRole("button").map((b) => b.textContent)).toEqual(blocksInGroup(blocks, "login").map((b) => b.name));
    expect(blockTitle()).toBe("Sign in");
    await press(within(blockList()).getByRole("button", { name: "Passkey login" }));
    expect(blockTitle()).toBe("Passkey login");
    expect(screen.getByTestId("block-status").textContent).toContain("Passkey login");
    expect(query().get("group")).toBe("login");
    expect(query().get("block")).toBe("passkey-login");
    expect(query().get("debug")).toBe("1");
    expect(location.pathname).toBe("/blocks");

    await press(screen.getByRole("button", { name: "Browse all blocks" }));
    expect(groupButton("All").getAttribute("aria-pressed")).toBe("true");
    expect(within(blockList()).getAllByRole("button")).toHaveLength(blocks.length);
    expect(blockTitle()).toBe("Passkey login");
    expect(screen.queryByRole("button", { name: "Browse all blocks" })).toBeNull();

    // A reload (or a shared link) opens the same block in the same group.
    const href = `${location.pathname}${location.search}`;
    unmount();
    await open(href);
    expect(groupButton("All").getAttribute("aria-pressed")).toBe("true");
    expect(blockTitle()).toBe("Passkey login");
  });

  it("steps through a group with Previous and Next", async () => {
    await open("/blocks?group=signup");
    const [a, b] = blocksInGroup(blocks, "signup");
    expect(blockTitle()).toBe(a!.name);
    expect((screen.getByRole("button", { name: "Previous block" }) as HTMLButtonElement).disabled).toBe(true);
    await press(screen.getByRole("button", { name: `Next block: ${b!.name}` }));
    expect(blockTitle()).toBe(b!.name);
    expect((screen.getByRole("button", { name: "Next block" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("sizes the frame for desktop, tablet and phone, and switches Light and Dark", async () => {
    await open("/blocks");
    const widths = screen.getByRole("radiogroup", { name: "Preview width" });
    expect(frame().dataset.viewport).toBe("desktop");
    await press(within(widths).getByRole("radio", { name: "Tablet, 768 px" }));
    expect(frame().dataset.viewport).toBe("tablet");
    expect(frame().className).toContain("w-[768px]");
    await press(within(widths).getByRole("radio", { name: "Mobile, 390 px" }));
    expect(frame().className).toContain("w-[390px]");
    // The block inside is a size container, so its own container queries see the frame's width.
    expect(frame().firstElementChild!.className).toContain("@container");

    const modes = within(toolbar()).getByRole("radiogroup", { name: "Mode" });
    await press(within(modes).getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    await press(within(modes).getByRole("radio", { name: "Light" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("swaps to the catalog's example code, with Copy, and keeps the preview's state for coming back", async () => {
    await open("/blocks?block=sign-in");
    const field = within(stage()).getAllByRole("textbox")[0] as HTMLInputElement;
    await act(async () => {
      fireEvent.change(field, { target: { value: "ada@example.com" } });
    });
    const view = screen.getByRole("radiogroup", { name: "View" });
    await press(within(view).getByRole("radio", { name: "Code" }));
    expect(stage().hidden).toBe(true);
    await waitFor(() => expect(screen.getByText("sign-in.tsx")).toBeTruthy());
    expect(document.body.textContent).toContain("@kiln/ui/porcelain");
    expect(screen.getByRole("button", { name: "Copy code" })).toBeTruthy();
    await press(within(view).getByRole("radio", { name: "Preview" }));
    expect((within(stage()).getAllByRole("textbox")[0] as HTMLInputElement).value).toBe("ada@example.com");
  });

  it("reloads the preview from scratch", async () => {
    await open("/blocks?block=sign-in");
    const field = within(stage()).getAllByRole("textbox")[0] as HTMLInputElement;
    await act(async () => {
      fireEvent.change(field, { target: { value: "ada@example.com" } });
    });
    await press(screen.getByRole("button", { name: "Reload the preview" }));
    expect((within(stage()).getAllByRole("textbox")[0] as HTMLInputElement).value).toBe("");
  });

  it("goes full screen in a modal dialog and back, by the button or Escape, with focus on the button", async () => {
    await open("/blocks");
    const region = () => screen.queryByRole("region", { name: blockTitle()! });
    await press(screen.getByRole("button", { name: "Full screen" }));
    const dialog = screen.getByRole("dialog", { name: blockTitle()! });
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(region()!.contains(stage())).toBe(false);
    expect(dialog.contains(stage())).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Exit full screen" }));
    expect(document.documentElement.style.overflow).toBe("hidden");
    await key("Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(region()!.contains(stage())).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Full screen" }));
    expect(document.documentElement.style.overflow).toBe("");
    await press(screen.getByRole("button", { name: "Full screen" }));
    await press(screen.getByRole("button", { name: "Exit full screen" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Full screen" }));
  });

  it("keeps the preview's state, the view and the width going into full screen and out", async () => {
    await open("/blocks?block=sign-in");
    const field = () => within(stage()).getAllByRole("textbox")[0] as HTMLInputElement;
    await act(async () => {
      fireEvent.change(field(), { target: { value: "ada@example.com" } });
    });
    await press(within(screen.getByRole("radiogroup", { name: "Preview width" })).getByRole("radio", { name: "Mobile, 390 px" }));
    await press(screen.getByRole("button", { name: "Full screen" }));
    expect(field().value).toBe("ada@example.com");
    expect(frame().dataset.viewport).toBe("mobile");
    await press(within(screen.getByRole("radiogroup", { name: "View" })).getByRole("radio", { name: "Code" }));
    await press(screen.getByRole("button", { name: "Exit full screen" }));
    expect(stage().hidden).toBe(true);
    await press(within(screen.getByRole("radiogroup", { name: "View" })).getByRole("radio", { name: "Preview" }));
    expect(field().value).toBe("ada@example.com");
    expect(frame().dataset.viewport).toBe("mobile");
  });

  it("keeps Tab inside full screen, both ways", async () => {
    await open("/blocks?block=sign-in");
    await press(screen.getByRole("button", { name: "Full screen" }));
    const dialog = screen.getByRole("dialog");
    const tabbable = Array.from(dialog.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled]), [tabindex]")).filter((el) => el.tabIndex >= 0 && !el.closest("[hidden]"));
    const first = tabbable[0]!;
    const last = tabbable[tabbable.length - 1]!;
    act(() => last.focus());
    await key("Tab");
    expect(document.activeElement).toBe(first);
    await key("Tab", { shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("mounts a block's menus and dialogs inside full screen, and leaves Escape to them first", async () => {
    await open("/blocks?block=designer-profile");
    await press(screen.getByRole("button", { name: "Full screen" }));
    const full = screen.getByRole("dialog", { name: "Designer profile" });

    const more = within(full).getByRole("button", { name: "More options" });
    await press(more);
    expect(full.contains(screen.getByRole("menu"))).toBe(true);
    await key("Escape");
    expect(more.getAttribute("aria-expanded")).toBe("false");
    expect(full.isConnected && full.hasAttribute("open")).toBe(true);

    await press(within(full).getByRole("button", { name: "Hire me" }));
    const hire = screen.getByRole("dialog", { name: /^Hire / });
    expect(full.contains(hire)).toBe(true);
    // Tab is the block dialog's to loop, not full screen's.
    const controls = Array.from(hire.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea"));
    act(() => controls[controls.length - 1]!.focus());
    await key("Tab");
    expect(hire.contains(document.activeElement)).toBe(true);
    await key("Escape");
    await settle(400);
    expect(screen.queryByRole("dialog", { name: /^Hire / })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Designer profile" })).toBe(full);

    await key("Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("links each block to its own page, and leaves /all's tiles alone", async () => {
    await open("/blocks?block=sign-in");
    const details = screen.getByRole("link", { name: "Details for Sign in" });
    expect(details.getAttribute("href")).toBe("/blocks/sign-in");
    await go("/blocks/sign-in");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sign in");
    expect(screen.queryByRole("group", { name: "Block groups" })).toBeNull();
    await go("/all");
    for (const block of blocks.slice(0, 3)) expect(document.getElementById(`blocks-${block.slug}`)).toBeTruthy();
  }, 60_000);

  it("shows another theme's blocks with that theme's imports", async () => {
    const glass = THEMES.find((t) => t.id === "glass");
    if (!glass) return;
    await open("/glass/blocks?block=sign-up");
    expect(screen.getByText(`${blocksOf(glass).length} blocks · ${glass.meta.name}`)).toBeTruthy();
    await press(within(screen.getByRole("radiogroup", { name: "View" })).getByRole("radio", { name: "Code" }));
    await waitFor(() => expect(screen.getByText("sign-up.tsx")).toBeTruthy());
    expect(document.body.textContent).toContain("@kiln/ui/glass");
    expect(document.body.textContent).not.toContain("@kiln/ui/porcelain");
  });

  it("passes axe, in Light and Dark, on a phone frame and full screen", async () => {
    const { container } = await open("/blocks");
    expect(await violations(container)).toEqual([]);
    await press(within(within(toolbar()).getByRole("radiogroup", { name: "Mode" })).getByRole("radio", { name: "Dark" }));
    await press(within(screen.getByRole("radiogroup", { name: "Preview width" })).getByRole("radio", { name: "Mobile, 390 px" }));
    await press(screen.getByRole("button", { name: "Full screen" }));
    expect(await violations(container)).toEqual([]);
  }, 60_000);
});

describe("the blocks' own breakpoints", () => {
  // A preview frame narrows the block, not the window, so a block lays itself out by its own width: container
  // queries (@sm:, @md:, ...) or a measured box. A screen breakpoint (sm:, md:, ...) is fine only inside a modal
  // layer (a dialog or drawer form), which covers the window in an app and in the preview alike.
  const IN_MODALS = new Set([
    "appointment-calendar.tsx: grid gap-3 sm:grid-cols-2",
    "company-record.tsx: -mx-5 sm:-mx-6",
    "contact-record.tsx: grid gap-4 pb-1 sm:grid-cols-2",
    "contact-record.tsx: sm:col-span-2",
    "designer-profile.tsx: grid gap-4 sm:grid-cols-2",
    "dispatch-board.tsx: grid gap-3 sm:grid-cols-2",
  ]);
  it("use container queries, not screen breakpoints, outside modal layers", () => {
    const dir = join(import.meta.dirname, "../../../packages/kiln/src/themes/porcelain/blocks");
    const found: string[] = [];
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) {
      // Every string on one line, so class lists built in ternaries and constants count too.
      for (const [, text] of readFileSync(join(dir, file), "utf8").matchAll(/["`]([^"`\n]*)["`]/g)) {
        if (/(^|\s)(max-)?(sm|md|lg|xl|2xl):[a-z-]/.test(text!.replace(/@[\w-[\]./]+:/g, ""))) found.push(`${file}: ${text!.trim()}`);
      }
    }
    expect(found.filter((line) => !IN_MODALS.has(line))).toEqual([]);
  });
});
