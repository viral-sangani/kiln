import { chrome } from "../../playground/scripts/chrome.mjs";
import { readFileSync as read, writeFileSync as write, mkdirSync } from "node:fs";
import { strict as assert } from "node:assert";
import { createHash, randomUUID } from "node:crypto";
import { studio } from "../server/http.ts";
import { connect, call, controls, example } from "./helpers.mjs";
const invitation = randomUUID();
const server = studio(":memory:", undefined, true, {
  inviteDigest: createHash("sha256").update(invitation).digest("hex"),
  assistant: { run: async () => ({ response: { reply: "Focus keeps the chart first." } }) },
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = "http://127.0.0.1:" + server.address().port;
let client;
const until = async (expression) => {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression)) return;
    await wait(100);
  }
  throw Error(
    "Timed out waiting for " + expression + " given " + (await evaluate("document.body.innerText.slice(0,500)")),
  );
};
const c = await chrome();
const { targetId } = await c.send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await c.send("Target.attachToTarget", { targetId, flatten: true });
const send = (m, p = {}) => c.send(m, p, sessionId);
// Don't evaluate fields in the outgoing document while Chrome is discarding it.
async function loadPage(url) {
  const loaded = Promise.withResolvers();
  const off = c.on((event) => {
    if (event.sessionId === sessionId && event.method === "Page.loadEventFired") loaded.resolve();
  });
  const timeout = setTimeout(() => loaded.reject(Error("Page load timed out")), 15000);
  try {
    await Promise.all([url ? send("Page.navigate", { url }) : send("Page.reload"), loaded.promise]);
  } finally {
    clearTimeout(timeout);
    off();
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const logs = [];
c.on(({ method: m, params: p }) => {
  if (m === "Runtime.exceptionThrown" || (m === "Runtime.consoleAPICalled" && p.type === "error"))
    logs.push(p.exceptionDetails?.exception?.description || JSON.stringify(p).slice(0, 380));
});
const evaluate = async (expression) => {
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
};
const run = async (fn, ...args) => evaluate("(" + fn.toString() + ")(..." + JSON.stringify(args) + ")");
const width = (n) =>
  send("Emulation.setDeviceMetricsOverride", {
    width: n,
    height: n > 900 ? 900 : 855,
    mobile: n < 500,
    deviceScaleFactor: 1,
  });
const find = (s) =>
  run((name) => {
    const controls = [
      ...document.querySelectorAll("button, a, input[type=radio],[role=option],[role=menuitem]"),
    ].filter((x) => x.clientWidth && !x.closest("[inert]"));
    const x =
      controls.find(
        (x) =>
          x.getAttribute("aria-label")?.endsWith(name) ||
          x.textContent.trim() === name ||
          x.getAttribute("value") === name,
      ) ?? controls.find((x) => x.textContent.trim().startsWith(name));
    if (!x)
      throw new Error(
        "Missing " +
          name +
          " given " +
          controls.map((e) => e.getAttribute("aria-label") || e.textContent.trim().slice(0, 30)).join(","),
      );
    x.click();
    return true;
  }, s);
const click = async (s) => {
  await find(s);
  await wait(240);
};
const tab = async (x) => {
  assert.equal(await evaluate("document.querySelector('[data-studio]').dataset.studio"), x);
};
const css = async (s) =>
  run((selector) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error("No match " + selector);
    el.click();
  }, s);
// Dispatch real browser input. Setting .value and firing an event inside a script
// skips the microtask checkpoints between native and React event listeners.
const typeText = async (selector, value) => {
  await run((s) => {
    const el = document.querySelector(s);
    if (!el) throw Error("Missing field " + s);
    el.focus();
    el.select();
  }, selector);
  for (const key of value) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, text: key });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key });
  }
  const retained = await run((s, text) => document.querySelector(s)?.value === text, selector, value);
  assert.ok(retained, selector + " did not retain typed text");
};
mkdirSync(".cache/qa", { recursive: true });
const shot = async (name) => {
  await wait(370);
  const result = await send("Page.captureScreenshot", { format: "png" });
  write(".cache/qa/" + name + ".png", Buffer.from(result.data, "base64"));
  const wide = await evaluate("document.documentElement.scrollWidth-innerWidth");
  console.log(name, "width excess", wide);
  assert.equal(wide, 0);
};
const issues = [];
async function audit(name) {
  if (!(await evaluate("!!window.axe"))) await evaluate(read("node_modules/axe-core/axe.min.js", "utf8"));
  const found = await evaluate(
    'axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}).then(r=>r.violations.map(v=>[v.id,v.nodes.length,v.nodes.map(x=>x.html.slice(0,182)),v.nodes[0].failureSummary]))',
  );
  if (found.length) issues.push([name, found]);
  console.log("axe", name, JSON.stringify(found).slice(0, 720));
}
try {
  await send("Page.enable");
  await send("Runtime.enable");
  await width(1440);
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await loadPage(origin);
  await until("document.querySelector('input[name=email]')!==null");
  await shot("signin");
  await audit("Sign in");
  await click("Create an account");
  await shot("signup");
  await audit("Sign up");
  const password = randomUUID();
  await typeText("input[name=invite]", invitation);
  await typeText("input[name=name]", "Sam Rivera");
  await typeText("input[name=email]", "sam@example.com");
  await typeText("input[name=password]", password);
  await typeText("input[name=confirm-password]", password);
  await wait(150);
  await css("form button[type=submit]");
  await until("document.body.innerText.includes('New project')");
  await click("New project");
  await typeText("dialog input[type=text],dialog input:not([type])", "Cedar");
  await wait(100);
  await click("Create project");
  await until("document.body.innerText.includes('Connect agent')");
  await shot("blank");
  await click("Connect agent");
  await shot("agent");
  await audit("Connect");
  await click("Create project token");
  await until("!!document.querySelector('[data-token]')");
  const token = await evaluate("document.querySelector('[data-token]').innerText");
  await click("Hide token");
  client = await connect(origin, token);
  const { boards } = await call(client, "kiln_project");
  const board = boards[0].board;
  await click("Open board");
  await call(client, "kiln_publish", example(board));
  await until("document.querySelectorAll('[data-frame]').length===8");
  await shot("board");
  await audit("Board");
  await click("Design chat");
  await until("!!document.querySelector('dialog textarea')");
  await typeText("dialog textarea", "Which layout leads with the chart?");
  await wait(160);
  await css("dialog button[type=submit]");
  await until("document.body.innerText.includes('Focus keeps the chart first.')");
  await shot("chat");
  await audit("Design chat");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await until("!document.querySelector('dialog[open]')");
  await click("Keep Focus");
  await click("Select Focus");
  await click("Compare");
  await shot("compare");
  await click("Combine");
  await click("Open combined draft");
  await tab("review");
  await shot("review");
  await audit("Review");
  await click("Comment on intro");
  await typeText("#notes textarea", "Keep the totals on mobile.");
  await wait(120);
  await click("Send");
  await click("Request revision");
  await until("document.body.innerText.includes('Waiting for your agent')");
  const { request } = await call(client, "kiln_board", { board });
  assert.equal(request.threads.intro.comments[0].body, "Keep the totals on mobile.");
  await call(client, "kiln_request_status", { board, requestId: request.id, status: "acknowledged" });
  await call(client, "kiln_publish", {
    board,
    batch: "revision",
    sections: [],
    directions: [{ name: "Updated", parents: [0, 1], placements: [{ id: "intro" }, { id: "chart" }] }],
    requestId: request.id,
  });
  await until("document.body.innerText.includes('Review new layout')");
  await click("Review new layout");
  await click("Save revision");
  await until("document.body.innerText.includes('Compare with draft')");
  await click("Compare with draft");
  await click("Revision 1 · Close comparison");
  await click("Load as draft");
  await click("Components");
  assert.equal(await evaluate("document.querySelectorAll('.elementsgrid input[type=radio]').length"), 8);
  assert.equal(await evaluate("document.body.innerText.includes('Eight treatments in the same theme.')"), false);
  await click("Signal");
  await typeText('input[aria-label="Element text"]', "Export CSV");
  await wait(120);
  await click("In context");
  await shot("in-context");
  await click("Apply to draft");
  await tab("review");
  await click("Approve");
  await click("Approve and view code");
  await until("document.body.innerText.includes('Screen.tsx')");
  await shot("handoff");
  await tab("handoff");
  await audit("Handoff");
  const artifact = await call(client, "kiln_handoff", { board });
  assert.match(artifact.source, /Export CSV/);
  await click("Source");
  await shot("source");
  await click("Layouts");
  await click("Dark mode");
  await shot("night");
  await audit("Dark board");
  await click("Light mode");
  await click("Kiln Studio projects");
  await shot("projects");
  await audit("Projects");
  assert.equal(await evaluate("document.querySelector('main h1').innerText"), "Projects");
  assert.equal(await evaluate("document.querySelectorAll('main h2:not([inert] *)').length"), 1);
  await typeText('input[aria-label="Search projects"]', "Cedar");
  await until("document.querySelector('main h2 button')?.innerText === 'Cedar'");
  await click("Themes");
  await shot("themes");
  await audit("Themes");
  assert.deepEqual(
    await evaluate("Array.from(document.querySelectorAll('main h2 button[aria-pressed]'), b => b.innerText)"),
    ["Porcelain", "Liquid Glass"],
  );
  assert.equal(await evaluate("document.querySelectorAll('main h2 + p').length"), 0);
  await click("Open board");
  await width(390);
  await shot("phone-layouts");
  await click("Components");
  await shot("phone-components");
  await click("Review");
  await shot("phone-review");
  await audit("Phone review");
  await click("Handoff");
  await shot("phone-handoff");
  await audit("Phone handoff");
  await loadPage();
  await until("document.querySelectorAll('[data-frame]').length===9");
  await width(1340);
  const study = await call(client, "kiln_create_board", { screen: "Call to action", theme: "porcelain" });
  await call(client, "kiln_publish", controls(study.board));
  await loadPage(origin + "/?study#" + study.board);
  await until("document.querySelectorAll('[data-frame]').length===8");
  await until("document.querySelector('[data-frame]')?.innerText.includes('Start free')");
  await shot("buttons");
  await audit("Button study");
  await click("Open Outline");
  await css(".toolrow [role=combobox]");
  await wait(240);
  await click("Liquid Glass");
  await until("!!document.querySelector('.sheet [data-kiln-stage=glass]')");
  await click("Approve");
  await click("Approve and view code");
  await until("document.body.innerText.includes('Screen.tsx')");
  const picked = await call(client, "kiln_handoff", { board: study.board });
  assert.equal(picked.theme, "glass");
  assert.match(picked.source, /"label": "Start free",\s*"choice": 5/);
  await click("Project agent");
  await click("Revoke");
  await until("document.body.innerText.includes('No connection')");
  await assert.rejects(call(client, "kiln_project"));
  await click("Sign out");
  await until("!!document.querySelector('input[name=email]')");
  await typeText("input[name=email]", "sam@example.com");
  await typeText("input[name=password]", password);
  await wait(120);
  await css("form button[type=submit]");
  await until("document.body.innerText.includes('Cedar')");
  console.log("Reload, revocation and sign-in passed");
  await click("New project");
  await typeText("dialog input[type=text],dialog input:not([type])", "Trial");
  await run(() =>
    [...document.querySelectorAll("dialog [role=radio]")].find((n) => n.textContent.includes("Button study")).click(),
  );
  await wait(120);
  await click("Create project");
  await until("document.querySelectorAll('[data-frame]').length===8");
  await until("document.querySelector('[data-frame]')?.innerText.includes('Start free')");
  await click("Open Signal");
  await until("document.querySelector('.sheet')?.innerText.includes('Start free')");
  console.log("Button study starter passed");
} catch (error) {
  console.error(error);
  if (!(await evaluate("!!document.querySelector('[data-token]')"))) await shot("failure");
  process.exitCode = 1;
} finally {
  if (issues.length || logs.length) process.exitCode = 1;
  write(".cache/qa/issues.json", JSON.stringify(issues, null, 2));
  console.log("Errors", logs);
  await client?.close();
  server.close();
  c.close();
  setTimeout(() => process.exit(process.exitCode || 0), 700);
}
