// @vitest-environment jsdom
// Where layers mount: inside the open dialog that holds their trigger, else in the body, keeping a nested dark scope.
import { describe, expect, it } from "vitest";
import { focusIsIn, inLayerScope, layerContainer, layerHost, trackPresses } from "../src/core/layer.js";

function mount(html: string) {
  document.body.innerHTML = html;
  return (id: string) => document.getElementById(id);
}

describe("layerHost", () => {
  it("mounts in the body, or nowhere before the anchor exists", () => {
    const byId = mount(`<button id="a">Open</button>`);
    expect(layerHost(byId("a"))).toEqual({ root: document.body, dark: false });
    expect(layerHost(null)).toEqual({ root: null, dark: false });
  });

  it("mounts in the open dialog that holds the anchor, so the layer stays clickable above it", () => {
    const byId = mount(`<dialog id="d" open><div><button id="a">Open</button></div></dialog><dialog id="shut"><button id="b">Open</button></dialog>`);
    expect(layerHost(byId("a")).root).toBe(byId("d"));
    expect(layerHost(byId("b")).root).toBe(document.body);
  });

  it("adds dark only when the anchor's dark scope does not reach the host", () => {
    const byId = mount(`<section class="dark"><button id="a">Open</button><dialog id="d" open><button id="b">Open</button></dialog></section>`);
    expect(layerHost(byId("a"))).toEqual({ root: document.body, dark: true });
    expect(layerHost(byId("b"))).toEqual({ root: byId("d"), dark: false });
    document.documentElement.classList.add("dark");
    expect(layerHost(byId("a")).dark).toBe(false);
    document.documentElement.classList.remove("dark");
  });
});

describe("layer containers", () => {
  it("mount a layer in the nearest of an open dialog and a container", () => {
    const byId = mount(
      `<button id="page">Open</button><div id="box" data-kiln-layer-container><button id="a">Open</button><dialog id="d" open><button id="b">Open</button></dialog></div>`,
    );
    expect(layerHost(byId("page")).root).toBe(document.body);
    expect(layerHost(byId("a")).root).toBe(byId("box"));
    expect(layerHost(byId("b")).root).toBe(byId("d"));
    expect(layerContainer(byId("b"))).toBe(byId("box"));
    expect(layerContainer(byId("page"))).toBeNull();
  });

  it("let a layer in a container hear only what happens inside it", () => {
    const byId = mount(`<input id="search"><div data-kiln-layer-container><button id="a">Open</button><p id="p">Text</p></div>`);
    expect(inLayerScope(byId("a"), byId("p"))).toBe(true);
    expect(inLayerScope(byId("a"), byId("search"))).toBe(false);
    // A layer in the page hears everything.
    expect(inLayerScope(byId("search"), byId("p"))).toBe(true);
  });

  it("know whether focus is inside, so a preview never takes it from the page", () => {
    trackPresses();
    const byId = mount(`<input id="search"><div id="box" data-kiln-layer-container><button id="a">Open</button></div>`);
    byId("search")!.focus();
    expect(focusIsIn(byId("box"))).toBe(false);
    byId("a")!.focus();
    expect(focusIsIn(byId("box"))).toBe(true);
    // Nothing focused (Safari does not focus a clicked button): the last press decides.
    (document.activeElement as HTMLElement).blur();
    byId("a")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(focusIsIn(byId("box"))).toBe(true);
    byId("search")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(focusIsIn(byId("box"))).toBe(false);
  });
});
