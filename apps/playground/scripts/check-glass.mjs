// Exercise the built site with actual CSS and a GPU when Chrome provides one.
// KILN_GLASS_SHOTS=/tmp/kiln-glass pnpm --filter @kiln/playground check:glass
import { strict as assert } from "node:assert";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chrome } from "./chrome.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ dir: fileURLToPath(new URL("../dist/", import.meta.url)) });
const browser = await chrome();
const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
const send = (method, params = {}) => browser.send(method, params, sessionId);
const issues = [];
browser.on(({ sessionId: id, method, params }) => {
  if (id !== sessionId) return;
  if (method === "Runtime.exceptionThrown") issues.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
  if (method === "Runtime.consoleAPICalled" && params.type === "error") issues.push(params.args[0].value);
});

async function evaluate(expression) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
}

async function until(expression, description) {
  const end = Date.now() + 10_000;
  do {
    if (await evaluate(expression)) return;
    await new Promise((done) => setTimeout(done, 80));
  } while (Date.now() < end);
  throw Error(description);
}

const media = (mode, quiet = false) => send("Emulation.setEmulatedMedia", {
  features: [
    { name: "prefers-color-scheme", value: mode },
    { name: "prefers-reduced-motion", value: "reduce" },
    { name: "prefers-reduced-transparency", value: quiet ? "reduce" : "no-preference" },
  ],
});

async function visit(path, mode, width, theme = "glass") {
  await send("Emulation.setDeviceMetricsOverride", { width, height: 856, deviceScaleFactor: 1, mobile: width < 500 });
  await media(mode);
  const loaded = Promise.withResolvers();
  const off = browser.on((e) => {
    if (e.sessionId === sessionId && e.method === "Page.loadEventFired") loaded.resolve();
  });
  const timeout = setTimeout(() => loaded.reject(Error("Page load failed " + path)), 20_000);
  try {
    const prefix = theme === "porcelain" ? "/" : `/${theme}/`;
    await send("Page.navigate", { url: "http://127.0.0.1:" + server.port + prefix + path });
    await loaded.promise;
  } finally {
    clearTimeout(timeout);
    off();
  }
  // Charts use the theme's CSS surface. The optical tests below wait for their specific hosts.
  await until(`document.querySelector('[data-kiln-stage="${theme}"] [data-kiln-preview]') !== null`, path + " has no preview");
  assert.equal(await evaluate("document.documentElement.classList.contains('dark')"), mode === "dark", path);
  assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true, path + " overflows");
}

const cases = [
  ["blocks", "track", "segmented"],
  ["actions/button", "button", "primary"],
  ["actions/icon-button", "icon-button", "solid"],
  ["actions/toolbar", "group", "control", 390],
  ["text-entry/input", "field", "control"],
  ["navigation/tabs", "track", "tabs"],
  ["charts/hour-heatmap", "field", "picker", 390],
  ["choice/switch", "lens", "thumb", 390],
  ["blocks/sign-in", "field", "control", 390],
  ["blocks/page-header", "button", "primary", 390],
];

async function check(path, role, look, width = 1280) {
  const host = `document.querySelector('[data-kiln-glass="${role}"][data-kiln-look="${look}"]')`;
  for (const mode of ["light", "dark"]) {
    const label = path + " " + mode;
    await visit(path, mode, width);
    await until(host + " !== null", label + " missing " + role + " " + look);
    await evaluate(`${host}.scrollIntoView({block:"nearest", inline:"nearest"})`);
    const webgl = await evaluate("!!document.createElement('canvas').getContext('webgl2')");
    if (webgl) {
      // A mounted canvas can still be blank if a CSS fill hides the shader.
      await until(`(() => {
        const el = ${host};
        const canvas = el?.querySelector(':scope > canvas');
        if (!el?.hasAttribute('data-glass-ready') || !canvas?.width || !canvas.height) return false;
        return canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3] > 0;
      })()`, label + " did not draw " + role + " " + look);
    } else {
      assert.equal(await evaluate(`${host}.hasAttribute("data-glass-ready")`), false, label);
    }
    if (role === "group" && webgl) {
      await evaluate(`${host}.style.maxWidth = '140px'`);
      await until(`${host}.scrollWidth > ${host}.clientWidth`, label + " needs to overflow for this check");
      await evaluate(`${host}.scrollLeft = 75`);
      await until(`(() => {
        const tray = ${host};
        const canvas = tray.querySelector(":scope > canvas");
        return tray.scrollLeft > 0 && Math.abs(canvas.getBoundingClientRect().left - tray.getBoundingClientRect().left) < 2;
      })()`, label + " scrolled the glass out of its tray");
    }
    const out = process.env.KILN_GLASS_SHOTS;
    if (out) {
      mkdirSync(out, { recursive: true });
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(out + "/" + path.replaceAll("/", "-") + "-" + mode + ".png", Buffer.from(data, "base64"));
    }
    if (look === "primary" || look === "solid") {
      await media(mode, true);
      await until(`!document.querySelector('[data-glass-ready]') &&
        getComputedStyle(document.querySelector('[data-kiln-stage="glass"]')).backgroundImage === "none" &&
        getComputedStyle(${host}).backgroundColor !== "rgba(0, 0, 0, 0)"`, label + " lost its opaque fallback");
    }
    console.log(label, webgl ? "WebGL2" : "CSS");
  }
}

/** Runs in Chrome. Check the actual curved edges, including the shell outside the themed area. */
function measureCorners(selector) {
  const outer = document.querySelector(selector);
  const inner = outer.querySelector(".preview-stage");
  const radius = (node) => parseFloat(getComputedStyle(node).borderTopLeftRadius);
  const bounds = (node) => node.getBoundingClientRect();
  const gutter = (a, b) => bounds(b).left - bounds(a).left;
  const checks = [];
  function corners(name, a, b) {
    const inset = gutter(a, b);
    const opposite = bounds(a).right - bounds(b).right;
    if (inset < 7.5 || Math.abs(inset - opposite) > 1 || Math.abs(radius(a) - radius(b) - inset) > 1) {
      checks.push({ name, inset, opposite, outer: radius(a), inner: radius(b) });
    }
  }
  corners("preview", outer, inner);
  const metric = inner.querySelector('button[aria-pressed="true"][aria-controls]');
  if (metric) {
    const tray = metric.closest("section");
    for (const text of tray.querySelectorAll("li .truncate")) {
      if (text.scrollWidth > text.clientWidth + 1) checks.push("clipped metric " + text.textContent);
    }
    const inset = gutter(tray, metric);
    if (inset < 7.5 || Math.abs(bounds(metric).top - bounds(tray).top - inset) > 1 || Math.abs(radius(tray) - radius(metric) - inset) > 1) {
      checks.push({ name: "metric", inset, outer: radius(tray), inner: radius(metric) });
    }
    const rail = inner.querySelector('aside[data-variant="inset"] > div');
    if (innerWidth > 1000) {
      const panel = inner.querySelector(".kiln-glass-panel");
      const gap = bounds(panel).left - bounds(rail).right;
      if (gap < 7.5 || radius(rail) !== radius(panel) || bounds(rail).top !== bounds(panel).top || bounds(rail).bottom !== bounds(panel).bottom) {
        checks.push({ name: "sidebar", gap });
      }
    }
    const header = inner.querySelector("th.sticky");
    if (getComputedStyle(header).backdropFilter !== "none") checks.push("double blur on sticky header");
    const all = header.querySelector('input[type="checkbox"]');
    const first = header.closest("table").querySelector('tbody input[type="checkbox"]');
    if (Math.abs(bounds(all).left - bounds(first).left) > 1) checks.push("selection column alignment");
  } else {
    const trigger = inner.querySelector('button[aria-expanded="true"]');
    const panel = document.getElementById(trigger.getAttribute("aria-controls"));
    const dialog = panel.matches('[role="dialog"]') ? panel : null;
    const list = dialog ? dialog.querySelector('[role="listbox"]') : panel;
    const rows = list.querySelectorAll('[role="option"]');
    corners("menu", dialog ?? list, rows[0]);
    if (dialog) {
      if (bounds(rows[3]).bottom > bounds(list).bottom + 1) checks.push("Multi-select clips the fourth option");
    } else {
      const label = [...rows[0].querySelectorAll("span")].find((span) => span.firstChild?.nodeType === Node.TEXT_NODE);
      if (Math.abs(gutter(list, label) - 16) > 1) checks.push("Room label indent");
    }
  }
  return checks;
}

async function checkSpacing(theme, mode, width) {
  const name = [theme, mode, width].join(" ");
  const measure = async (selector) =>
    assert.deepEqual(await evaluate(`(${measureCorners})(${JSON.stringify(selector)})`), [], name + " " + selector);
  await visit("blocks?play=off", mode, width, theme);
  await until(`!!document.querySelector('button[aria-pressed="true"][aria-controls]') && !!document.querySelector('th.sticky')`, "dashboard missing");
  // The prerender includes the desktop sidebar. On phones it becomes a drawer after the first measurement.
  if (width < 500) await until(`!document.querySelector('aside[data-variant="inset"]')`, "sidebar did not collapse");
  await measure('section[aria-labelledby="block-title"]');
  if (width === 320) return;
  await visit("choice?play=off", mode, width, theme);
  for (const [tile, button] of [["#choice-select", 'button[role="combobox"]'], ["#choice-multi-select", 'button[aria-haspopup="dialog"]']]) {
    await evaluate(`document.querySelector("${tile}").scrollIntoView({block:"center"})`);
    await until(`(() => {
      const trigger = document.querySelectorAll('${tile} ${button}')[${tile === "#choice-select" ? 1 : 0}];
      if (trigger?.getAttribute('aria-expanded') === 'false') trigger.click();
      const panel = document.getElementById(trigger?.getAttribute('aria-controls'));
      return trigger?.getAttribute('aria-expanded') === 'true' && panel?.querySelector('[role=option]')?.getBoundingClientRect().width > 0;
    })()`, name + " did not open " + tile);
    await evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
    await measure(tile);
  }
  console.log(name, "dashboard and menu spacing");
}

async function checkDashboards(theme, mode, width) {
  const name = [theme, mode, width].join(" ");
  await visit("blocks/analytics-dashboard?play=off", mode, width, theme);
  // Chrome can hide native scrollbars. Measure the strip up to the table section, excluding the dashboard itself.
  const overflow = await evaluate(`(() => {
    const tabs = document.querySelector('[data-kiln-preview] [role="tablist"][aria-label="Filter issues"]');
    if (!tabs) throw Error("Missing issue filters");
    for (let el = tabs; el && el !== tabs.closest("section"); el = el.parentElement) {
      if (["auto", "scroll"].includes(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight)
        return el.scrollHeight - el.clientHeight;
    }
    return 0;
  })()`);
  assert.equal(overflow, 0, name + " issue filters scroll vertically");

  await visit("blocks/social-dashboard?play=off", mode, width, theme);
  const rows = await evaluate(`(() => {
    const list = document.querySelector('[data-kiln-preview] ul[aria-labelledby]');
    return Array.from(list.querySelectorAll('button[aria-pressed]'), el =>
      el.offsetWidth >= list.clientWidth && el.scrollWidth <= el.clientWidth + 1);
  })()`);
  assert.deepEqual(rows, [true, true, true], name + " platform rows must use the available width without overflowing");
}

async function checkChartEntrance(theme) {
  // Hydration starts with motion enabled even when the browser asks for reduced motion.
  // The initial hidden SVG paths and the first column of ranks must still become visible.
  await visit("charts/sankey-chart?play=off", "dark", 390, theme);
  await until(`(() => {
    const svg = document.querySelector('[data-kiln-preview] svg[role=img]');
    const flow = svg?.querySelector("path[stroke]");
    const label = svg?.querySelector("text");
    return flow && label && flow.getAttribute("stroke-dasharray") !== "0 1" && Number(getComputedStyle(label).opacity) > 0;
  })()`, theme + " Sankey flows or labels stayed hidden");
  await visit("charts/bump-chart?play=off", "light", 390, theme);
  await until(`(() => {
    const points = document.querySelectorAll('[data-kiln-preview] [role=group] button[aria-pressed]');
    return points.length && Array.from(points).every(el => Number(getComputedStyle(el).opacity) > 0);
  })()`, theme + " rank points stayed hidden");
  await visit("charts/bump-chart?play=off", "light", 1440, theme);
  await until(`[...document.querySelectorAll('[data-kiln-preview] button span')].some(el =>
    el.textContent === "Liverpool Street" && el.clientWidth > 0 && el.scrollWidth <= el.clientWidth + 1)`, theme + " rank legend clipped the station name");
}

async function checkMovingSelection() {
  const page = "charts/hour-heatmap";
  await visit(page, "dark", 390);
  const track = `document.querySelector('[data-kiln-preview] [role=radiogroup]')`;
  await until(`!!${track}?.querySelector('[data-glass-highlight]')`, "missing period highlight");
  const webgl = await evaluate("!!document.createElement('canvas').getContext('webgl2')");
  if (webgl) await until(`${track}.hasAttribute('data-glass-ready')`, "period track never drew");
  // The static highlight is already in the HTML. With the CSS fallback there
  // is no first WebGL frame to wait for, so wait for React to wire the radio.
  await until(`typeof ${track}?.querySelectorAll('[role=radio]')[1]?.onclick === "function"`, "period selector did not hydrate");
  const change = async (index) => {
    await evaluate(`${track}.querySelectorAll('[role=radio]')[${index}].click()`);
    await until(`${track}.querySelectorAll('[role=radio]')[${index}].getAttribute('aria-checked') === "true"`, "selection did not change");
  };
  // Reduced motion and the no-WebGL fallback both keep the flat marker.
  await change(1);
  assert.equal(await evaluate(`${track}.hasAttribute("data-glass-moving")`), false);
  assert.equal(await evaluate(`${track}.querySelector('[data-glass-highlight] canvas') === null`), true);
  if (!webgl) return;
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await until(`${track}.style.touchAction === "pan-y"`, "lens did not enable after leaving reduced motion");
  await change(0);
  await until(`${track}.hasAttribute("data-glass-moving")`, "lens did not lift");
  await until(`!${track}.hasAttribute("data-glass-moving")`, "lens did not settle");
  assert.equal(await evaluate(`getComputedStyle(${track}.querySelector("[data-glass-highlight]")).opacity`), "1");
  assert.equal(await evaluate(`${track}.querySelector("[data-kiln-travel]").offsetWidth`), 0);
  await change(1);
  await until(`${track}.hasAttribute("data-glass-moving")`, "lens did not lift again");
  await media("dark");
  await until(`!${track}.querySelector("[data-kiln-travel]") && !${track}.hasAttribute("data-glass-moving")`, "lens stayed active after reducing motion");
  assert.equal(await evaluate(`getComputedStyle(${track}.querySelector("[data-glass-highlight]")).opacity`), "1");
  console.log("Period highlight, travel and reduced motion");
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  for (const sample of cases) await check(...sample);
  for (const theme of ["porcelain", "glass", "bisque"]) {
    await checkDashboards(theme, "dark", 1440);
    await checkDashboards(theme, "light", 390);
    await checkDashboards(theme, "dark", 320);
  }
  for (const theme of ["porcelain", "glass"]) {
    await checkSpacing(theme, "dark", 1440);
    await checkSpacing(theme, "light", 390);
    await checkSpacing(theme, "dark", 320);
    await checkChartEntrance(theme);
  }
  await checkMovingSelection();
  assert.deepEqual(issues, []);
} finally {
  browser.close();
  server.close();
}
