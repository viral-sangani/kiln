// @vitest-environment jsdom
// Where layers mount: inside the open dialog that holds their trigger, else in the body, keeping a nested dark scope.
import { describe, expect, it } from "vitest";
import { layerHost } from "../src/core/layer.js";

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
