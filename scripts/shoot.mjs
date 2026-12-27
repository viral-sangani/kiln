#!/usr/bin/env node
// Screenshots of playground demos, taken with headless Chrome over the DevTools protocol (no dependencies), so an
// agent can look at what it built: Light and Dark, desktop and phone widths, closed and opened.
//
//   pnpm shoot --url http://localhost:5173 --out shots --demos overlays-popover,choice-switch
//   pnpm shoot --url ... --out shots --demos overlays-popover --click "#overlays-popover button" --viewport
//
// Options:
//   --url <url>           the running playground (pnpm dev, or pnpm --filter @kiln/playground dev --port <n>), with the
//                         page to open: ".../charts" is quickest, ".../glass/charts" the same page in Liquid Glass.
//                         Without a page (or with only a theme) it opens the everything page, "/all", which holds every
//                         tile and section
//   --out <dir>           where the PNGs go; created if missing. Keep it outside the repository.
//   --demos <ids>         comma-separated element ids: a demo tile is "<category>-<slug>", a section is "<category>"
//   --widths <px,...>     viewport widths, default 1280,390
//   --modes <m,...>       light and/or dark, default light,dark
//   --motion <m>          reduce (default: steady shots) or full
//   --click <selector>    press the pointer at this element's centre before the shot (a real click)
//   --hover <selector>    move the pointer onto this element before the shot
//   --context <selector>  right-click this element before the shot
//   --keys <k,...>        then press keys: Enter, Escape, Tab, Space, Backspace, Delete, Arrow{Up,Down,Left,Right},
//                         Home, End, PageUp, PageDown, ContextMenu, F1-F12 or one character; add modifiers as Meta+k,
//                         Shift+Tab, Shift+F10, Control+Enter
//   --type <text>         then type this text into the focused element
//   --wait <ms>           pause after the actions, default 700
//   --viewport            capture the whole viewport, not just the tile (for layers that open over the page)
//   --height <px>         viewport height, default 900
//
// It prints one line per shot, any element it could not find, horizontal overflow per width, and the page's
// console errors. Read the PNGs afterwards.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const flags = new Set(["--viewport"]);
const opt = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith("--")) continue;
  if (flags.has(a)) opt[a.slice(2)] = true;
  else opt[a.slice(2)] = args[++i];
}
if (!opt.url || !opt.out || !opt.demos) {
  console.error('Usage: node scripts/shoot.mjs --url <playground url> --out <dir> --demos <id,id> [--widths 1280,390] [--modes light,dark] [--click|--hover|--context <selector>] [--keys <k,k>] [--type <text>] [--viewport]');
  process.exit(1);
}
const widths = (opt.widths ?? "1280,390").split(",").map(Number);
const modes = (opt.modes ?? "light,dark").split(",");
const demos = opt.demos.split(",").filter(Boolean);
const height = Number(opt.height ?? 900);
const wait = Number(opt.wait ?? 700);
const out = resolve(opt.out);
const acted = Boolean(opt.click || opt.hover || opt.context || opt.keys || opt.type);
mkdirSync(out, { recursive: true });

const CHROME =
  process.env.CHROME ??
  ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => existsSync(p));
if (!CHROME) {
  console.error("Chrome not found. Set CHROME to its executable.");
  process.exit(1);
}
const profile = mkdtempSync(join(tmpdir(), "kiln-shoot-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--disable-gpu", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const quit = (code) => {
  try {
    chrome.kill("SIGKILL");
  } catch {}
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
  process.exit(code);
};
process.on("SIGINT", () => quit(130));
setTimeout(() => {
  console.error("Timed out after 4 minutes.");
  quit(2);
}, 240_000).unref();

// Chrome writes the port it picked into the profile, so several agents can shoot at once without clashing.
let port;
for (let i = 0; i < 100 && !port; i++) {
  const file = join(profile, "DevToolsActivePort");
  if (existsSync(file)) port = readFileSync(file, "utf8").split("\n")[0].trim();
  else await sleep(100);
}
if (!port) {
  console.error("Chrome did not start.");
  quit(1);
}
let targets;
for (let i = 0; i < 50 && !targets?.length; i++) {
  try {
    targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter((t) => t.type === "page");
  } catch {
    await sleep(100);
  }
}
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let seq = 0;
const pending = new Map();
const waiting = new Map();
const errors = new Set();
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === "Runtime.exceptionThrown") errors.add(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.add(msg.params.args.map((a) => a.value ?? a.description).join(" "));
  else if (msg.method && waiting.has(msg.method)) {
    waiting.get(msg.method)();
    waiting.delete(msg.method);
  }
});
const send = (method, params = {}) =>
  new Promise((ok, fail) => {
    const id = ++seq;
    pending.set(id, (m) => (m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
const next = (method, ms) => Promise.race([new Promise((r) => waiting.set(method, r)), sleep(ms)]);

const target = (() => {
  const url = new URL(opt.url);
  const path = url.pathname.replace(/\/$/, "");
  // Every theme but the first has its pages under its id, so a path of one theme's id is that theme's start page.
  const themes = readdirSync(new URL("../packages/kiln/src/themes", import.meta.url));
  if (path === "" || themes.includes(path.slice(1))) url.pathname = `${path}/all`;
  return url.href;
})();

async function load() {
  const loaded = next("Page.loadEventFired", 20_000);
  await send("Page.navigate", { url: target });
  await loaded;
  // The page and its previews load their code as they show; each one still on its way carries this mark.
  await evaluate(`(async () => {
    const waiting = () => !document.getElementById("page-title") || document.querySelector("[data-loading], main[aria-busy]");
    for (let i = 0; i < 300 && waiting(); i++) await new Promise((r) => setTimeout(r, 50));
  })()`);
  await sleep(600);
}

/** The centre of the element `find` (a page expression) returns, scrolled into view; null when there is none. */
async function centre(find) {
  return evaluate(`(async () => {
    const el = ${find};
    if (!el) return null;
    el.scrollIntoView({ block: "center", inline: "center" });
    await new Promise((r) => setTimeout(r, 250));
    // A preview starts its code only once it is near the screen (apps/playground/src/gallery/near.ts): let it arrive.
    for (let i = 0; i < 100 && el.querySelector("[data-loading]"); i++) await new Promise((r) => setTimeout(r, 50));
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
}

const KEYS = { Enter: 13, Escape: 27, Tab: 9, Space: 32, Backspace: 8, Delete: 46, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, PageUp: 33, PageDown: 34, ContextMenu: 93, ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 112 + i])) };
const MODIFIERS = { Alt: 1, Control: 2, Meta: 4, Shift: 8 };
async function press(combo) {
  const parts = combo.split("+");
  const name = parts.pop();
  const modifiers = parts.reduce((m, p) => m | (MODIFIERS[p] ?? 0), 0);
  let key = name;
  let code = name;
  let keyCode = KEYS[name];
  let text;
  if (name === "Space") [key, text] = [" ", " "];
  else if (name === "Enter") text = "\r";
  else if (keyCode === undefined) {
    keyCode = name.toUpperCase().charCodeAt(0);
    code = /^[a-z]$/i.test(name) ? `Key${name.toUpperCase()}` : /^\d$/.test(name) ? `Digit${name}` : "";
    text = modifiers & (MODIFIERS.Control | MODIFIERS.Meta | MODIFIERS.Alt) ? undefined : name;
  }
  const base = { key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers };
  await send("Input.dispatchKeyEvent", { ...base, type: text ? "keyDown" : "rawKeyDown", text, unmodifiedText: text });
  await send("Input.dispatchKeyEvent", { ...base, type: "keyUp" });
  await sleep(120);
}

async function pointer(selector, kind) {
  const at = await centre(`document.querySelector(${JSON.stringify(selector)})`);
  if (!at) return false;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
  if (kind !== "hover") {
    const button = kind === "context" ? "right" : "left";
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...at, button, buttons: kind === "context" ? 2 : 1, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at, button, buttons: 0, clickCount: 1 });
  }
  return true;
}

await send("Page.enable");
await send("Runtime.enable");
let shots = 0;
for (const width of widths) {
  for (const mode of modes) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: width < 600 });
    await send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-color-scheme", value: mode },
        { name: "prefers-reduced-motion", value: opt.motion === "full" ? "no-preference" : "reduce" },
      ],
    });
    // A theme someone saved in the page would override the emulated mode, so start from a clean slate.
    await load();
    await evaluate("localStorage.clear()");
    await load();
    let sideways = 0;
    const checkSideways = async () => {
      const overflow = await evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth");
      if (overflow > sideways) console.log(`${width}px ${mode}: the page scrolls sideways by ${overflow}px`);
      sideways = Math.max(sideways, overflow);
    };
    await checkSideways();
    for (const id of demos) {
      if (acted) await load(); // each opened shot starts from a fresh page
      const found = await centre(`document.getElementById(${JSON.stringify(id)})`);
      if (!found) {
        console.log(`${id}: no element with this id (tiles are "<category>-<slug>")`);
        continue;
      }
      await sleep(500);
      for (const [kind, selector] of [["click", opt.click], ["hover", opt.hover], ["context", opt.context]]) {
        if (selector && !(await pointer(selector, kind))) console.log(`${id}: nothing matches ${selector}`);
      }
      for (const combo of opt.keys ? opt.keys.split(",") : []) await press(combo);
      if (opt.type) await send("Input.insertText", { text: opt.type });
      await sleep(acted ? wait : 300);
      await checkSideways(); // again, as content that arrives late, such as a component page's docs, can widen it
      let clip;
      let grown = false;
      if (!opt.viewport) {
        // Chrome misplaces captures that reach past the window's edge on a page as long as the everything page, so the
        // tile must be inside the window: a tall one gets a window that holds it before it is measured.
        const tall = await evaluate(`Math.ceil(document.getElementById(${JSON.stringify(id)}).getBoundingClientRect().height)`);
        if (tall + 64 > height) {
          grown = true;
          await send("Emulation.setDeviceMetricsOverride", { width, height: tall + 64, deviceScaleFactor: 2, mobile: width < 600 });
          await sleep(800);
          await centre(`document.getElementById(${JSON.stringify(id)})`);
          await sleep(400);
        }
        // A tile taller than the window would get the page's sticky bars painted across it, so hide the sticky
        // elements outside the tile that overlap it until the shot is taken. Opened layers are fixed, never sticky.
        await evaluate(`(() => {
          const target = document.getElementById(${JSON.stringify(id)});
          const t = target.getBoundingClientRect();
          window.__shootHidden = [];
          for (const el of document.body.querySelectorAll("*")) {
            if (getComputedStyle(el).position !== "sticky" || el.contains(target) || target.contains(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.bottom > t.top && r.top < t.bottom && r.right > t.left && r.left < t.right) {
              window.__shootHidden.push([el, el.style.visibility]);
              el.style.visibility = "hidden";
            }
          }
        })()`);
        clip = await evaluate(`(() => { const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect(); return { x: Math.max(0, r.left + scrollX - 8), y: Math.max(0, r.top + scrollY - 8), width: Math.min(r.width + 16, document.documentElement.scrollWidth), height: r.height + 16, scale: 1 }; })()`);
      }
      const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip, captureBeyondViewport: false } : {}) });
      if (clip) await evaluate("(window.__shootHidden ?? []).forEach(([el, was]) => { el.style.visibility = was; })");
      if (grown) await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: width < 600 });
      const file = join(out, `${id}-${width}-${mode}${acted ? "-open" : ""}.png`);
      writeFileSync(file, Buffer.from(shot.data, "base64"));
      shots++;
      console.log(file);
    }
  }
}
console.log(`${shots} shot(s).`);
console.log(errors.size ? `Console errors:\n${[...errors].join("\n")}` : "No console errors.");
ws.close();
quit(0);
