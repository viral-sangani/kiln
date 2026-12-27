#!/usr/bin/env node
/*
 * Opens every page of the built site in Chrome and fails on what a visitor would meet: React unable to take over the
 * page's HTML (hydration errors), console errors and uncaught exceptions, requests that fail (the content security
 * policy blocking something counts), and pages that scroll sideways on a 390 px phone. Run it after the build:
 *
 *   node scripts/check-pages.mjs [--jobs 6] [--only /glass/charts] [--tz Pacific/Pago_Pago] [--locale ar-EG]
 *
 * It serves dist/ the way the host does (serve.mjs, with _headers and _redirects), and runs Chrome in a time zone and
 * language far from the build's (UTC, English), so a page that renders differently there shows up. Each page is
 * scrolled to the bottom, so the previews that wait until they are near the screen (gallery/near.ts) come to life too.
 *
 * It also checks what a page looks like in its first moment. A page paints with the styles it carries (page-css.mjs)
 * before the site's stylesheets arrive; when they do, nothing may move or change its look.
 *
 * KNOWN lists what is being fixed elsewhere, by page and a piece of the message: those are reported, not failed.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chrome } from "./chrome.mjs";
import { serve } from "./serve.mjs";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const JOBS = Number(arg("jobs", process.env.KILN_PAGE_JOBS ?? 8));
const TZ = arg("tz", "Pacific/Pago_Pago"); // UTC-11: a date at midnight UTC is still the day before here.
const LOCALE = arg("locale", "ar-EG"); // Other digits, other separators, other date order.
const ONLY = arg("only", "");
const WIDTH = 390;

/**
 * Problems their owners are fixing, so they don't fail every check meanwhile: [address pattern, message pattern, why].
 * Remove a line once its fix has landed; a line that no longer matches anything is reported.
 */
const KNOWN = [
  ["^(/glass)?(/?|/components|/choice(/combobox)?)$", "did not match", "Combobox's demo shows the time it is now"],
  ["^(/glass)?/text-entry(/time-input)?$", "did not match", "Time input's demo counts from the time it is now"],
  ["^(/glass)?(/?|/components|/date-time(/calendar|/date-range-picker)?)$", "did not match", "Calendar and Date range picker take today from the reader's clock and time zone"],
  ["^(/glass)?/charts/hour-heatmap$", "did not match", "Hour heatmap's date range: Node and Chrome put different spaces around the dash"],
  ["^(/glass)?/blocks/(week-dashboard|social-overview)$", "did not match", "Week dashboard and Social overview take today from the reader's clock and time zone"],
  ["^(/glass)?/charts(/grouped-bar|/streamgraph)?$", "scrolls sideways", "Grouped bar and Streamgraph draw at a fixed width until their code measures the box"],
];

if (!existsSync(join(DIST, "index.html")) || !existsSync(join(DIST, "sitemap.xml"))) {
  console.error("check-pages: no built site in apps/playground/dist. Run pnpm --filter @kiln/playground build first.");
  process.exit(1);
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/* One page -------------------------------------------------------------------------------------------------------- */

async function check(browser, origin, path) {
  const problems = [];
  const { browserContextId } = await browser.send("Target.createBrowserContext");
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const inflight = new Set();
  let lastNetwork = Date.now();
  let loaded = false;
  const expect404 = path.startsWith("/404") || path.includes("no-such-page");
  const off = browser.on(({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === "Network.requestWillBeSent") {
      inflight.add(params.requestId);
      lastNetwork = Date.now();
    } else if (method === "Network.loadingFinished" || method === "Network.loadingFailed") {
      inflight.delete(params.requestId);
      lastNetwork = Date.now();
      if (method === "Network.loadingFailed" && !params.canceled) problems.push(`request failed: ${params.errorText}${params.blockedReason ? ` (${params.blockedReason})` : ""}`);
    } else if (method === "Network.responseReceived") {
      const { status, url } = params.response;
      const document = params.type === "Document";
      if (status >= 400 && !(document && expect404 && status === 404)) problems.push(`${status} for ${url.replace(origin, "")}`);
    } else if (method === "Runtime.consoleAPICalled" && (params.type === "error" || params.type === "assert")) {
      problems.push(`console.${params.type}: ${params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 600)}`);
    } else if (method === "Runtime.exceptionThrown") {
      const details = params.exceptionDetails;
      problems.push(`uncaught: ${(details.exception?.description ?? details.text).split("\n")[0].slice(0, 400)}`);
    } else if (method === "Log.entryAdded" && params.entry.level === "error" && params.entry.source !== "network") {
      // Failed requests are counted from the responses above, which know which page answers 404 on purpose.
      problems.push(`${params.entry.source}: ${params.entry.text.slice(0, 400)}`);
    } else if (method === "Page.loadEventFired") loaded = true;
  });
  try {
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");
    await send("Log.enable");
    await send("Emulation.setTimezoneOverride", { timezoneId: TZ });
    await send("Emulation.setLocaleOverride", { locale: LOCALE });
    await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 844, deviceScaleFactor: 1, mobile: true });
    await send("Network.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Mobile Safari/537.36 kiln-check-pages", acceptLanguage: LOCALE });
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const idle = async (quiet = 300, most = 15_000) => {
      const until = Date.now() + most;
      while (Date.now() < until && (!loaded || inflight.size > 0 || Date.now() - lastNetwork < quiet)) await sleep(50);
    };
    await send("Page.navigate", { url: `${origin}${path}` });
    await idle();
    // Down the page a screen at a time, so every waiting preview comes near the screen, then back up.
    await evaluate(`(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.9) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
      scrollTo(0, document.documentElement.scrollHeight);
    })()`);
    await idle(500);
    await sleep(150);
    const state = await evaluate(`(() => {
      const root = document.getElementById("root");
      const live = !!root && Object.keys(root).some((key) => key.startsWith("__reactContainer"));
      const page = document.scrollingElement;
      const wide = page.scrollWidth - page.clientWidth;
      // What sticks out, to say where to look: the outermost element past the edge that nothing clips.
      let culprit = "";
      if (wide > 1)
        for (const el of document.querySelectorAll("body *")) {
          if (el.getBoundingClientRect().right <= page.clientWidth + 1) continue;
          let clipped = false;
          for (let up = el.parentElement; up && !clipped; up = up.parentElement) clipped = getComputedStyle(up).overflowX !== "visible";
          if (clipped) continue;
          const where = el.closest("[id]")?.id;
          culprit = \`<\${el.localName} class="\${String(el.className?.baseVal ?? el.className).slice(0, 80)}">\${where ? \` in #\${where}\` : ""}\`;
          break;
        }
      return { live, wide, culprit };
    })()`);
    if (!state.live) problems.push("React never took over the page");
    if (state.wide > 1) problems.push(`scrolls sideways at ${WIDTH} px, by ${state.wide} px: ${state.culprit || "nothing found to blame"}`);
  } catch (error) {
    problems.push(`check failed: ${error.message}`);
  } finally {
    off();
    await browser.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {});
  }
  return problems;
}

/* Its first paint --------------------------------------------------------------------------------------------------- */

/** What an element looks like, besides its place and size. */
const LOOK = ["display", "visibility", "opacity", "color", "background-color", "background-image", "border-top-width", "border-top-color", "border-top-left-radius", "box-shadow", "font-size", "font-weight", "line-height", "transform"];

/** Opens a page with its scripts and stylesheets blocked, then lets the stylesheets in, and compares every element. */
async function checkPaint(browser, origin, path, mode) {
  const { browserContextId } = await browser.send("Target.createBrowserContext");
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  let arrived;
  const loaded = new Promise((done) => (arrived = done));
  const off = browser.on((message) => message.sessionId === sessionId && message.method === "Page.loadEventFired" && arrived());
  try {
    await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Network.enable")]);
    await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 844, deviceScaleFactor: 1, mobile: true });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: mode }] });
    await send("Network.setBlockedURLs", { urls: ["*.js", "*.css"] });
    await send("Page.navigate", { url: `${origin}${path}` });
    await loaded;
    await send("Network.setBlockedURLs", { urls: ["*.js"] });
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const names = ${JSON.stringify(LOOK)};
        const read = () => {
          // Animations at rest and transitions at their end, or a change would hide in one.
          for (const animation of document.getAnimations()) animation instanceof CSSTransition ? animation.finish() : animation.cancel();
          return [...document.querySelectorAll("body *")].map((el) => {
            const box = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return [el, [box.x + scrollX, box.y + scrollY, box.width, box.height].map(Math.round).join(" "), ...names.map((name) => style.getPropertyValue(name))];
          });
        };
        const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
        if (!links.length) return "has no stylesheet to wait for";
        const before = read();
        await Promise.all(links.map((link) => new Promise((done, fail) => {
          const again = link.cloneNode();
          again.onload = done;
          again.onerror = () => fail(new Error("a stylesheet did not load"));
          link.replaceWith(again);
        })));
        await new Promise((done) => setTimeout(done, 50));
        const after = new Map(read().map((row) => [row[0], row]));
        for (const row of before) {
          const now = after.get(row[0]);
          const at = now ? row.findIndex((value, i) => value !== now[i]) : -1;
          if (at < 1) continue;
          const el = row[0];
          const where = el.closest("[id]")?.id;
          return \`changes once the site's stylesheets arrive (\${${JSON.stringify(mode)}}): \${at === 1 ? "place and size" : names[at - 2]} of <\${el.localName} class="\${String(el.className?.baseVal ?? el.className).slice(0, 80)}">\${where ? \` in #\${where}\` : ""} goes from \${row[at]} to \${now[at]}\`;
        }
        return "";
      })()`,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value ? [result.value] : [];
  } catch (error) {
    return [`paint check failed: ${error.message}`];
  } finally {
    off();
    await browser.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {});
  }
}

/* All of them ------------------------------------------------------------------------------------------------------ */

const started = Date.now();
const sitemap = readFileSync(join(DIST, "sitemap.xml"), "utf8");
const site = /<loc>(https?:\/\/[^/<]+)/.exec(sitemap)?.[1] ?? "";
const addresses = [
  ...[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replace(site, "") || "/"),
  "/no-such-page",
  "/glass/no-such-page",
].filter((path) => !ONLY || path === ONLY || path.startsWith(`${ONLY}/`));

/** The first paint is checked on the pages people land on: home, every category, a component, and an unknown address. */
const paints = addresses
  .filter((path) => path.replace(/^\/glass(?=\/|$)/, "").split("/").length <= 2 || path.endsWith("/actions/button"))
  .filter((path) => !path.endsWith("/all"))
  .flatMap((path) => [{ path, mode: "light" }, { path, mode: "dark" }]);

const server = await serve({ dir: DIST });
const origin = `http://localhost:${server.port}`;
const browser = await chrome();
const found = new Map();
let next = 0;
let done = 0;
await Promise.all(
  Array.from({ length: JOBS }, async () => {
    while (paints.length) {
      const { path, mode } = paints.shift();
      const problems = await checkPaint(browser, origin, path, mode);
      if (problems.length) found.set(path, [...(found.get(path) ?? []), ...problems]);
    }
    while (next < addresses.length) {
      const path = addresses[next++];
      const problems = await check(browser, origin, path);
      if (problems.length) found.set(path, [...new Set([...(found.get(path) ?? []), ...problems])]);
      if (++done % 50 === 0) console.log(`check-pages: ${done} of ${addresses.length} (${Math.round((Date.now() - started) / 1000)}s)`);
    }
  }),
);
browser.close();
server.close();

const used = new Set();
const failing = [];
const known = [];
for (const [path, problems] of found) {
  for (const problem of problems) {
    const rule = KNOWN.findIndex(([page, text]) => new RegExp(page).test(path) && new RegExp(text).test(problem));
    if (rule >= 0) {
      used.add(rule);
      known.push(`${path}: ${problem.split("\n")[0].slice(0, 120)}… [${KNOWN[rule][2]}]`);
    } else failing.push(`${path}: ${problem}`);
  }
}
const stale = KNOWN.filter((_, i) => !used.has(i)).map(([page, text]) => `${page} / ${text}`);
const took = `${Math.round((Date.now() - started) / 1000)}s`;
if (known.length) console.log(`check-pages: ${known.length} known problems, being fixed elsewhere:\n  ${known.join("\n  ")}`);
if (stale.length && !ONLY) console.log(`check-pages: these known problems no longer happen; take them out of KNOWN:\n  ${stale.join("\n  ")}`);
if (failing.length) {
  console.error(`check-pages: ${failing.length} problems on ${new Set(failing.map((line) => line.split(": ")[0])).size} of ${addresses.length} pages (${took}, ${TZ}, ${LOCALE}):\n  ${failing.join("\n  ")}`);
  process.exit(1);
}
console.log(`check-pages: all ${addresses.length} pages fine (${took}, ${TZ}, ${LOCALE}).`);
