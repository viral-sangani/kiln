// @vitest-environment jsdom
// Liquid Glass's WebGL glass reaches Kiln's components through a skin (src/core/skin.tsx, glass/liquid/surfaces.tsx).
// jsdom has no WebGL2, which is exactly the fallback: the glass layer mounts, never draws, and the CSS look stays.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Button as PorcelainButton } from "../src/themes/porcelain/components/actions/button.js";
import { Card as PorcelainCard } from "../src/themes/porcelain/components/data-display/card.js";
import { DropdownMenu as PorcelainMenu } from "../src/themes/porcelain/components/overlays/dropdown-menu.js";
import * as entry from "../src/themes/glass/index.js";
import { surfaceUnder, type Rgba } from "../src/themes/glass/liquid/engine.js";
import theme from "../src/themes/glass/theme.json" with { type: "json" };
import type { ReactNode } from "react";

const { Button, Card, Dialog, DropdownMenu, GlassSurfaces, IconButton, Popover } = entry;
const glass = (ui: ReactNode) => render(<GlassSurfaces>{ui}</GlassSurfaces>);

let quiet = false;
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: quiet && /reduced-transparency|forced-colors/.test(query),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  // jsdom's canvas has no contexts: getContext returns null, as a browser without WebGL2 would for "webgl2".
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  cleanup();
  quiet = false;
});

const host = (el: Element | null) => el?.closest("[data-glass-host]") ?? null;

describe("the glass skin", () => {
  it("is the wrapper theme.json names, so the CLI and docs ask for a real export", () => {
    expect(theme.wrapper).toBe("GlassSurfaces");
    expect(entry[theme.wrapper as "GlassSurfaces"]).toBe(GlassSurfaces);
  });

  it("leaves components alone without GlassSurfaces: no glass host, no layer", () => {
    const { getByRole, container } = render(
      <>
        <PorcelainButton variant="secondary">Export</PorcelainButton>
        <PorcelainCard>Plan</PorcelainCard>
        <Button variant="secondary">Share</Button>
      </>,
    );
    expect(host(getByRole("button", { name: "Share" }))).toBeNull();
    expect(host(getByRole("button", { name: "Export" }))).toBeNull();
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("puts the glass layer first in Button, IconButton and Card under GlassSurfaces, with the same props", () => {
    const { getByRole, getByText } = glass(
      <>
        <Button variant="secondary" leadingIcon={<svg />}>
          Export
        </Button>
        <IconButton variant="outline" aria-label="Search">
          <svg />
        </IconButton>
        <Card>Plan</Card>
      </>,
    );
    const button = getByRole("button", { name: "Export" });
    expect(button.getAttribute("data-kiln-glass")).toBe("button");
    expect(button.firstElementChild?.tagName).toBe("CANVAS");
    expect(button.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    expect(getByRole("button", { name: "Search" }).getAttribute("data-kiln-glass")).toBe("icon-button");
    const card = getByText("Plan").closest("[data-slot=card]")!;
    expect(card.getAttribute("data-kiln-glass")).toBe("card");
    expect(card.firstElementChild?.tagName).toBe("CANVAS");
  });

  it("tints primary actions and leaves ghosts and recessed wells in CSS", () => {
    const { getByRole, getByText } = glass(
      <>
        <Button>Save</Button>
        <Button variant="ghost">Cancel</Button>
        <Card variant="muted">Well</Card>
      </>,
    );
    expect(host(getByRole("button", { name: "Save" }))?.getAttribute("data-kiln-look")).toBe("primary");
    expect(host(getByRole("button", { name: "Cancel" }))).toBeNull();
    expect(getByText("Well").closest("[data-glass-host]")).toBeNull();
  });

  it("reaches Porcelain's components inside GlassSurfaces, as blocks use them", () => {
    const { getByRole } = render(
      <GlassSurfaces>
        <PorcelainButton variant="outline">Share</PorcelainButton>
      </GlassSurfaces>,
    );
    expect(getByRole("button", { name: "Share" }).getAttribute("data-kiln-glass")).toBe("button");
  });

  it("without WebGL2 never marks the glass ready, so the frosted CSS look stays", () => {
    const { getByRole } = glass(<Button variant="secondary">Export</Button>);
    const button = getByRole("button", { name: "Export" });
    expect(button.getAttribute("data-kiln-glass")).toBe("button");
    expect(button.hasAttribute("data-glass-ready")).toBe(false);
    expect(button.className).toContain("bg-panel");
    expect(button.className).toContain("focus-visible:ring-signal");
  });

  it("stays a plain, keyboard-reachable button with its label", () => {
    const onClick = vi.fn();
    const { getByRole } = glass(
      <Button variant="secondary" onClick={onClick}>
        Export
      </Button>,
    );
    const button = getByRole("button", { name: "Export" });
    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("turns the glass off under reduced transparency or forced colours", () => {
    quiet = true;
    const { getByRole } = glass(<Button variant="secondary">Export</Button>);
    // The layer is mounted disabled: it stays out of the way and the host keeps its CSS look.
    const button = getByRole("button", { name: "Export" });
    expect(button.hasAttribute("data-glass-ready")).toBe(false);
    expect(button.getAttribute("data-glass-tone")).toBeNull();
  });
});

const ITEMS = [
  { id: "rename", label: "Rename" },
  { id: "duplicate", label: "Duplicate" },
  { id: "delete", label: "Delete", tone: "danger" as const },
];

describe("the glass skin on floating surfaces", () => {
  it("draws a menu's glass on its panel, with the rows in a scroll box of their own, keys intact", async () => {
    const onAction = vi.fn();
    const { getByRole, findByRole } = glass(<DropdownMenu trigger={<Button>Options</Button>} items={ITEMS} onAction={onAction} />);
    act(() => getByRole("button", { name: "Options" }).click());
    const menu = await findByRole("menu");
    // The menu role sits on the positioned box; the panel inside it wears the glass.
    const panel = menu.querySelector("[data-glass-host]") as HTMLElement;
    expect(panel.getAttribute("data-kiln-glass")).toBe("menu");
    expect(panel.firstElementChild?.tagName).toBe("CANVAS");
    expect(panel.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    // The panel clips the glass; the rows scroll inside it, so the canvas never scrolls with them.
    expect(panel.className).toContain("overflow-hidden");
    expect(panel.className).not.toContain("overflow-y-auto");
    const rows = getByRole("menuitem", { name: "Rename" }).parentElement!;
    expect(rows.className).toContain("overflow-y-auto");
    expect(rows.parentElement).toBe(panel);
    // Its CSS look stays until a frame is drawn: jsdom never draws one.
    expect(panel.className).toContain("bg-float");
    expect(panel.className).toContain("shadow-floating");
    expect(panel.hasAttribute("data-glass-ready")).toBe(false);
    // Keyboard: the menu takes focus on its first row, arrows move, Enter picks.
    await vi.waitFor(() => expect(document.activeElement).toBe(getByRole("menuitem", { name: "Rename" })));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(getByRole("menuitem", { name: "Duplicate" }));
    fireEvent.click(document.activeElement!);
    expect(onAction).toHaveBeenCalledWith("duplicate");
  });

  it("leaves a menu as it was without GlassSurfaces: one scrolling panel, no canvas", async () => {
    const { getByRole, findByRole } = render(<PorcelainMenu trigger={<button type="button">Options</button>} items={ITEMS} />);
    act(() => getByRole("button", { name: "Options" }).click());
    const menu = await findByRole("menu");
    expect(menu.querySelector("[data-glass-host]")).toBeNull();
    expect(getByRole("menuitem", { name: "Rename" }).parentElement!.className).toContain("overflow-y-auto");
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("draws a popover's glass under its arrow and content, and keeps it a named dialog", async () => {
    const { getByRole, findByRole } = glass(
      <Popover trigger={<Button>Filters</Button>} title="Filters">
        <p>Body</p>
      </Popover>,
    );
    act(() => getByRole("button", { name: "Filters" }).click());
    const panel = await findByRole("dialog", { name: "Filters" });
    expect(panel.getAttribute("data-kiln-glass")).toBe("popover");
    expect(panel.firstElementChild?.tagName).toBe("CANVAS");
    expect(panel.querySelector("[data-popover-arrow]")).not.toBeNull();
    expect(panel.hasAttribute("data-glass-ready")).toBe(false);
  });

  it("draws a dialog's glass on its panel, not on the scrim, and Escape still closes it", async () => {
    const onOpenChange = vi.fn();
    const { findByRole } = glass(
      <Dialog defaultOpen title="Edit profile" onOpenChange={onOpenChange} footer={<Button variant="secondary">Cancel</Button>}>
        <input aria-label="Name" />
      </Dialog>,
    );
    const dialog = await findByRole("dialog", { name: "Edit profile" });
    const panel = dialog.querySelector("[data-kiln-glass=dialog]") as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel.firstElementChild?.tagName).toBe("CANVAS");
    expect(panel.className).toContain("shadow-floating");
    // The scrim is the panel's neighbour, never a glass host: the glass bends it, it does not wear it.
    expect(dialog.querySelectorAll("[data-glass-host]").length).toBe(2); // the panel and its Cancel button
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps floating surfaces in CSS under reduced transparency, where nothing follows them", async () => {
    quiet = true;
    const { getByRole, findByRole } = glass(<DropdownMenu trigger={<Button>Options</Button>} items={ITEMS} />);
    act(() => getByRole("button", { name: "Options" }).click());
    const panel = (await findByRole("menu")).querySelector("[data-glass-host]") as HTMLElement;
    expect(panel.hasAttribute("data-glass-ready")).toBe(false);
    expect(panel.getAttribute("data-glass-tone")).toBeNull();
  });
});

describe("the surface a glass control stands on, which makes its glass light or dark", () => {
  const rgba = (css: string): Rgba => {
    const [r, g, b, a = 1] = css.match(/[\d.]+/g)!.map(Number);
    return [r / 255, g / 255, b / 255, a];
  };
  const under = (...backgrounds: string[]) => {
    const { container } = render(backgrounds.reduceRight<ReactNode>((inside, background) => <div style={{ background }}>{inside}</div>, <span data-testid="here" />));
    return surfaceUnder(container.querySelector("[data-testid=here]"), rgba);
  };

  it("sees through a faint well to the page: a 6% ink well on white is light, a 10% white one on black is dark", () => {
    expect(Math.min(...under("rgb(255, 255, 255)", "rgba(20, 20, 30, 0.06)"))).toBeGreaterThan(0.9);
    expect(Math.max(...under("rgb(0, 0, 0)", "rgba(255, 255, 255, 0.1)"))).toBeCloseTo(0.1, 2);
  });

  it("stops at the first surface that covers, and ignores a background that isn't painted", () => {
    expect(under("rgb(255, 0, 0)", "rgb(0, 0, 255)", "rgba(0, 0, 0, 0)")).toEqual([0, 0, 1]);
  });

  it("stands on the page's own colour scheme when nothing is painted", () => {
    expect(under()).toEqual([1, 1, 1]);
    document.documentElement.style.colorScheme = "dark";
    expect(under("rgba(255, 255, 255, 0.5)")).toEqual([0.5, 0.5, 0.5]);
    document.documentElement.style.colorScheme = "";
  });
});
