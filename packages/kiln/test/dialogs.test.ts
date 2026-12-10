// @vitest-environment jsdom
// The pure parts of the modal core (src/core/modal.ts): which controls Tab reaches, and the counted scroll lock.
import { afterEach, describe, expect, it } from "vitest";
import { lockScroll, tabbables } from "../src/core/modal.js";

const html = document.documentElement;

afterEach(() => {
  document.body.innerHTML = "";
  html.removeAttribute("style");
});

describe("tabbables", () => {
  it("lists the controls Tab reaches, in document order", () => {
    document.body.innerHTML = `
      <div id="root">
        <a href="#a" id="link">Link</a>
        <a id="no-href">Not a link</a>
        <button id="ok">OK</button>
        <button id="off" disabled>Off</button>
        <input id="field" />
        <input type="hidden" />
        <div tabindex="0" id="custom">Custom</div>
        <div tabindex="-1" id="programmatic">Only by script</div>
        <div hidden><button>Hidden</button></div>
        <div inert><button>Inert</button></div>
        <textarea id="notes"></textarea>
      </div>`;
    const ids = tabbables(document.getElementById("root")!).map((el) => el.id);
    expect(ids).toEqual(["link", "ok", "field", "custom", "notes"]);
  });

  it("is empty when nothing inside can take focus", () => {
    document.body.innerHTML = `<div id="root"><p>Text only</p></div>`;
    expect(tabbables(document.getElementById("root")!)).toEqual([]);
  });
});

describe("lockScroll", () => {
  it("hides page overflow until the last of nested locks is released, then restores the page's own style", () => {
    html.style.overflow = "scroll";
    const outer = lockScroll();
    const inner = lockScroll();
    expect(html.style.overflow).toBe("hidden");
    inner();
    expect(html.style.overflow).toBe("hidden");
    // Releasing twice counts once.
    inner();
    expect(html.style.overflow).toBe("hidden");
    outer();
    expect(html.style.overflow).toBe("scroll");
  });

  it("pads the page by the scrollbar's width, so it does not shift when the scrollbar goes", () => {
    Object.defineProperty(html, "clientWidth", { configurable: true, get: () => 1009 });
    const innerWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    try {
      const release = lockScroll();
      expect(html.style.paddingRight).toMatch(/^calc\(.*15px\)$/);
      release();
      expect(html.style.paddingRight).toBe("");
    } finally {
      delete (html as { clientWidth?: number }).clientWidth;
      Object.defineProperty(window, "innerWidth", { configurable: true, value: innerWidth });
    }
  });

  it("adds no padding without layout", () => {
    const release = lockScroll();
    expect(html.style.paddingRight).toBe("");
    release();
  });
});
