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

async function visit(path, mode, width) {
  await send("Emulation.setDeviceMetricsOverride", { width, height: 856, deviceScaleFactor: 1, mobile: width < 500 });
  await media(mode);
  const loaded = Promise.withResolvers();
  const off = browser.on((e) => {
    if (e.sessionId === sessionId && e.method === "Page.loadEventFired") loaded.resolve();
  });
  const timeout = setTimeout(() => loaded.reject(Error("Page load failed " + path)), 20_000);
  try {
    await send("Page.navigate", { url: "http://127.0.0.1:" + server.port + "/glass/" + path });
    await loaded.promise;
  } finally {
    clearTimeout(timeout);
    off();
  }
  await until(`document.querySelector('[data-kiln-stage="glass"] [data-kiln-glass]') !== null`, path + " has no glass");
  assert.equal(await evaluate("document.documentElement.classList.contains('dark')"), mode === "dark", path);
  assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true, path + " overflows");
}

const cases = [
  ["blocks", "lens", "selection"],
  ["actions/button", "button", "primary"],
  ["actions/icon-button", "icon-button", "solid"],
  ["actions/toolbar", "group", "control", 390],
  ["text-entry/input", "field", "control"],
  ["navigation/tabs", "lens", "selection"],
  ["choice/switch", "lens", "thumb", 390],
  ["blocks/sign-in", "field", "control", 390],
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

try {
  await send("Page.enable");
  await send("Runtime.enable");
  for (const sample of cases) await check(...sample);
  assert.deepEqual(issues, []);
} finally {
  browser.close();
  server.close();
}
