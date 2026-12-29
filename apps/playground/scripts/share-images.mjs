#!/usr/bin/env node
/*
 * Draws the share images, public/share/<theme>.png (1200 by 630), that a link to the site shows in a chat or a post:
 * Kiln's name and line on the left, and on the right a real preview from the built site, in that theme. Run it after a
 * build when the look changes, and commit the images. Porcelain's preview is in Light; another theme's is in Dark, so
 * the two cards can be told apart at a glance. The card itself is always the site's Light.
 *
 *   node scripts/share-images.mjs [--page /blocks/kpi-row] [--missing]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chrome } from "./chrome.mjs";
import { serve } from "./serve.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const at = process.argv.indexOf("--page");
const PAGE = at > 0 ? process.argv[at + 1] : "/blocks/analytics-dashboard";
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const themes = readdirSync(join(ROOT, "../../packages/kiln/src/themes"));
const names = Object.fromEntries(themes.map((id) => [id, JSON.parse(readFileSync(join(ROOT, `../../packages/kiln/src/themes/${id}/theme.json`), "utf8")).name]));
const base = "porcelain";
const mark = readFileSync(join(ROOT, "public/kiln-mark.svg"), "utf8").replace(/<title[^>]*>.*?<\/title>/, "").replace(/<!--[\s\S]*?-->/g, "");

const server = await serve({ dir: DIST });
const origin = `http://localhost:${server.port}`;
const browser = await chrome();
mkdirSync(join(ROOT, "public/share"), { recursive: true });

for (const theme of themes) {
  if (process.argv.includes("--missing") && existsSync(join(ROOT, `public/share/${theme}.png`))) continue;
  const { browserContextId } = await browser.send("Target.createBrowserContext");
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme === base ? "light" : "dark" }, { name: "prefers-reduced-motion", value: "reduce" }] });

  // 1. The preview, as the site shows it.
  await send("Page.navigate", { url: `${origin}${theme === base ? "" : `/${theme}`}${PAGE}` });
  await sleep(4000);
  // The stage, cropped to what the preview draws and a margin of its own backdrop.
  const box = await evaluate(`(() => {
    const stage = document.querySelector('[data-testid="preview-stage"]');
    const s = stage.getBoundingClientRect();
    const c = stage.firstElementChild.getBoundingClientRect();
    const top = Math.max(s.top, c.top - 24), bottom = Math.min(s.bottom, c.bottom + 24);
    return { x: s.x, y: top + scrollY, width: s.width, height: bottom - top };
  })()`);
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { ...box, scale: 1 }, captureBeyondViewport: true });

  // 2. The card, in the site's own stylesheet, so its colours and type are the site's.
  const css = [...readFileSync(join(DIST, "index.html"), "utf8").matchAll(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await send("Page.navigate", { url: `${origin}/robots.txt` });
  await sleep(300);
  await evaluate(`(() => {
    document.documentElement.innerHTML = ${JSON.stringify(`<head>${css.map((href) => `<link rel="stylesheet" href="${origin}${href}">`).join("")}</head>
      <body class="m-0 bg-page text-ink" style="width:1200px;height:630px;overflow:hidden;font-family:var(--font-sans, system-ui)">
        <div style="display:flex;height:100%;align-items:center;gap:56px;padding:0 0 0 72px;box-sizing:border-box">
          <div style="flex:0 0 430px">
            <div style="width:72px;height:72px;border-radius:18px;background:#9a4430;display:grid;place-items:center">
              <div style="width:44px">${mark}</div>
            </div>
            <div class="text-ink" style="margin-top:40px;font-size:76px;line-height:1;font-weight:600;letter-spacing:-0.03em">Kiln</div>
            <div class="text-ink" style="margin-top:20px;font-size:34px;line-height:1.2;font-weight:500;letter-spacing:-0.015em">UI your coding agent can find</div>
            <div class="text-ink-muted" style="margin-top:28px;font-size:22px;line-height:1.4">React 19 · Tailwind CSS 4<br>${names[theme]} theme</div>
          </div>
          <div style="flex:1;max-height:500px;overflow:hidden;border-radius:28px 0 0 28px;box-shadow:0 1px 2px rgb(0 0 0 / .06), 0 12px 40px rgb(0 0 0 / .12)">
            <img src="data:image/png;base64,${shot.data}" style="width:720px;max-width:none;height:auto;display:block">
          </div>
        </div>
      </body>`)};
    return new Promise((r) => setTimeout(r, 600));
  })()`);
  const card = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
  writeFileSync(join(ROOT, `public/share/${theme}.png`), Buffer.from(card.data, "base64"));
  console.log(`share-images: public/share/${theme}.png`);
  await browser.send("Target.disposeBrowserContext", { browserContextId });
}
browser.close();
server.close();
