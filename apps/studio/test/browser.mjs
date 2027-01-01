import { chrome } from "../../playground/scripts/chrome.mjs";
import { readFileSync as read, writeFileSync as write, mkdirSync } from "node:fs";
import { strict as assert } from "node:assert";
import { createHash, randomUUID } from "node:crypto";
import { studio } from "../server/http.ts";
import { approved, connect, call, example } from "./helpers.mjs";
const invitation = randomUUID();
const server = studio(":memory:", undefined, true, {
  assistant: {
    name: "Studio AI",
    async run(messages) {
      const turn = messages.at(-1).content;
      if (
        turn === "And the extra time?" &&
        messages.some((m) => m.role === "assistant" && m.content === "A miss fetches from origin.")
      )
        return "The extra trip takes 380 ms.";
      if (turn === "Why slower?" && messages[1].content.includes('"target":"slow"'))
        return "A miss fetches from origin.";
      return "I see your comment.";
    },
  },
  inviteDigest: createHash("sha256").update(invitation).digest("hex"),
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
          x.getAttribute("aria-label") === name ||
          x.textContent.trim() === name ||
          x.getAttribute("value") === name,
      ) ??
      controls.find((x) => x.getAttribute("aria-label")?.endsWith(name)) ??
      controls.find((x) => x.textContent.trim().startsWith(name));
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
  await until("document.body.innerText.includes('Waiting for your first review')");
  assert.equal(await evaluate("document.body.innerText.includes('New project')"), false);
  await shot("inbox");
  await audit("Empty inbox");
  await click("Connect agent");
  await shot("agent");
  await audit("Connect");
  await click("Create agent token");
  await until("!!document.querySelector('[data-token]')");
  const token = await evaluate("document.querySelector('[data-token]').innerText");
  await click("Hide token");
  await click("Close");
  await until("!document.querySelector('dialog[open]')");
  client = await connect(origin, token);
  const { boards } = await call(client, "kiln_project");
  assert.equal(boards.length, 0);
  const { board: _, ...initial } = example("");
  const { board, url: reviewUrl } = await call(client, "kiln_present", { ...initial, screen: "Cedar" });
  await until("location.hash === '#" + board + "'");
  assert.equal(await evaluate("location.href"), reviewUrl);
  await until("document.querySelectorAll('[data-frame]').length===8");
  await shot("board");
  await audit("Board");
  assert.equal(await evaluate("!!document.querySelector('[aria-label=\"Design chat\"]')"), false);
  const frameRect = () =>
    evaluate(`(() => {
    const r = document.querySelector('[data-frame="A"] .hit').getBoundingClientRect();
    return {x:r.x + r.width/2, y:r.y + r.height/2};
  })()`);
  const pos = await frameRect();
  await send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    ...pos,
    button: "left",
    buttons: 1,
    clickCount: 1,
  });
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pos.x + 30, y: pos.y + 24, buttons: 1 });
  await send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    x: pos.x + 30,
    y: pos.y + 24,
    button: "left",
    clickCount: 1,
  });
  await until(`document.querySelector('[data-frame="A"] .hit').getBoundingClientRect().x > 30`);

  const synced = async (condition) => {
    for (let i = 0; i < 90; i++) {
      const state = await call(client, "kiln_board", { board });
      if (condition(state)) return state;
      await wait(100);
    }
    throw Error("No board change: " + condition);
  };
  const shortcut = async (modifiers, key = "z") => {
    for (const type of ["keyDown", "keyUp"])
      await send("Input.dispatchKeyEvent", {
        type,
        modifiers,
        key,
        code: "Key" + key.toUpperCase(),
        windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0),
      });
  };
  const moved = await synced((m) => m.canvas?.[0]?.x > 0 && m.canvas[0].y > 0);
  // The MCP read can finish before the browser applies the save response.
  // Check each toolbar state as well as the persisted position.
  const historyReady = (action) => until(`!!document.querySelector('button[aria-label="${action}"]:enabled')`);
  await historyReady("Undo");
  await shortcut(2); // Ctrl+Z after a real mouse drag, no focus workaround.
  await synced((m) => !m.canvas?.[0]);
  await historyReady("Redo");
  await shortcut(2 | 8); // Ctrl+Shift+Z
  await synced((m) => m.canvas?.[0]?.x === moved.canvas[0].x);
  await historyReady("Undo");
  await click("Undo");
  await synced((m) => !m.canvas?.[0]);
  await historyReady("Redo");
  await click("Redo");
  await synced((m) => m.canvas?.[0]?.x === moved.canvas[0].x);
  await click("Actions for Overview");
  await click("Arrange all");
  await synced((m) => !m.canvas?.[0]);
  await click("Zoom in");
  await click("Fit to screen");
  await click("Kiln Studio projects");
  await until("document.querySelector('main h1')?.innerText === 'Projects'");
  await tab("projects");
  // Add two independently linked projects to the private test account.
  await run(async () => {
    for (const [kind, name, screen, theme] of [
      ["subscriptions", "Ledger", "Subscription analytics", "porcelain"],
      ["coast", "Fjord", "Fjord Travel", "glass"],
    ]) {
      const r = await fetch("/api/boards", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, name, screen, theme }),
      });
      if (!r.ok) throw Error("Unable to seed gallery");
    }
  });
  await until("document.querySelectorAll('[data-project]').length === 3");
  await until("document.querySelectorAll('.gallery-art .stage').length === 9");
  assert.equal(
    await evaluate("new Set([...document.querySelectorAll('[data-project]')].map(e=>e.offsetTop)).size"),
    1,
  );
  await shot("gallery");
  await audit("Projects gallery");
  await width(390);
  await shot("gallery-phone");
  await audit("Phone gallery");
  assert.equal(
    await evaluate("new Set([...document.querySelectorAll('[data-project]')].map(e=>e.offsetTop)).size"),
    2,
  );
  await width(1440);
  await click("Workspace menu");
  await click("Dark mode");
  await shot("gallery-dark");
  await audit("Dark gallery");
  await click("Workspace menu");
  await click("Light mode");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "/", code: "Slash" });
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), "Search projects");
  await typeText('input[aria-label="Search projects"]', "XYZ");
  await until("document.body.innerText.includes('No matching projects')");
  await typeText('input[aria-label="Search projects"]', "cedar");
  await until("document.querySelectorAll('[data-project]').length === 1");
  const cover = await evaluate(`(() => {
    const r=document.querySelector(".gallery-cover").getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  })()`);
  await send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    ...cover,
    button: "left",
    buttons: 1,
    clickCount: 1,
  });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...cover, button: "left", clickCount: 1 });
  await until("document.querySelectorAll('[data-frame]').length===8");
  await tab("canvas");
  assert.equal(await evaluate("location.href"), reviewUrl);
  assert.equal(await evaluate("document.querySelector('.editorsteps, aside') === null"), true);
  const mouse = async (from, to = from) => {
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      ...from,
      button: "left",
      buttons: 1,
      clickCount: 1,
    });
    if (to !== from) await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...to, buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...to, button: "left", clickCount: 1 });
  };
  await click("Comment (C)");
  await mouse(await frameRect());
  await until("!!document.querySelector('[data-popover-panel] textarea')");
  await typeText("[data-thread] textarea", "Keep the chart.");
  // The editor's native undo must not touch the canvas behind it.
  assert.equal(
    await evaluate(
      `document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"z", ctrlKey:true, bubbles:true,cancelable:true}))`,
    ),
    true,
  );
  await click("Send");
  const withPin = await synced((m) => m.review.notes.length === 1);
  const first = withPin.review.notes[0];
  assert.ok(Math.abs(first.anchor.x - 0.5) < 0.02 && Math.abs(first.anchor.y - 0.5) < 0.02);
  await until("document.querySelector('[data-thread]')?.innerText.includes('I see your comment.')");
  await shot("pin");
  await audit("Comment pin");
  await click("Request revision");
  const pending = await synced((m) => m.request?.status === "waiting");
  assert.equal(pending.request.target, first.anchor.region);
  await call(client, "kiln_request_status", { board, requestId: pending.request.id, status: "acknowledged" });
  await call(client, "kiln_publish", {
    board,
    batch: "update",
    requestId: pending.request.id,
    sections: [],
    directions: [{ name: "Updated", placements: [{ id: "chart" }, { id: "intro" }] }],
  });
  await until("document.querySelectorAll('[data-frame]').length===9");
  await click("Dismiss");
  await until("!document.body.innerText.includes('Designs ready')");
  const target = await evaluate(
    `(()=>{const r=document.querySelector('[data-zone="Final"]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`,
  );
  // The original centre is now the pinned comment button.
  const dragFrom = await frameRect();
  await mouse({ ...dragFrom, x: dragFrom.x - 50 }, target);
  await synced((m) => m.finals[0] === 1);
  await shortcut(4); // Command+Z
  await synced((m) => !m.finals[0]);
  await shortcut(4 | 8); // Command+Shift+Z restores the same approval
  await synced((m) => m.finals[0] === 1);
  const artifact = await approved(client, board);
  assert.equal(artifact.notes[0].comments[0].body, "Keep the chart.");
  await until(`(() => {
    const pin=document.querySelector('[data-pin]')?.getBoundingClientRect();
    const zone=document.querySelector('[data-zone=Final]').getBoundingClientRect();
    return pin && pin.x > zone.x && pin.right < zone.right;
  })()`);
  await shot("final");
  await audit("Final zone");
  await click("Actions for Overview");
  await click("Move to Review");
  await synced((m) => !m.approved);
  await click("Actions for Focus");
  await click("Open preview");
  await until("!!document.querySelector('.sheet')");
  await css("dialog [role=combobox]");
  await wait(210);
  await click("Liquid Glass");
  await until("!!document.querySelector('.sheet [data-kiln-stage=glass]')");
  await click("Move to Final");
  await synced((m) => m.finals[1] === 2);
  assert.equal((await approved(client, board)).theme, "glass");
  await click("Workspace menu");
  await click("Version history");
  await until("!!document.querySelector('.sheet')");
  await click("Close");
  await width(390);
  await until("!document.body.innerText.includes('Moved to Final')");
  await shot("phone-canvas");
  await audit("Phone canvas");
  await click("Review");
  await css(".studio-header a[href='#projects']");
  await until("document.querySelectorAll('[data-project]').length === 3");
  await shot("gallery-with-notes");
  await click("Cedar");
  await until("document.querySelectorAll('[data-frame]').length === 9");
  await width(1440);
  await loadPage();
  await until("document.querySelectorAll('[data-frame]').length===9");
  await click("Kiln Studio projects");
  await until("document.querySelector('main h1')?.innerText === 'Projects'");
  await until(`document.querySelector('[data-project="${board}"]')?.innerText.includes("open comment")`);
  await click("Cedar");
  await tab("canvas");
  const guide = await call(client, "kiln_project", { guide: true });
  const explained = await call(client, "kiln_explain", guide.explainExample);
  await run((url) => (location.href = url), explained.url);
  await until("!!document.querySelector('[data-object=slow]')");
  await shot("explain");
  await audit("Explain board");
  const objectPoint = async (id) =>
    run((id) => {
      const rect = document.querySelector('[data-object="' + id + '"]').getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    }, id);
  await click("Ask");
  await mouse(await objectPoint("slow"));
  await until("!!document.querySelector('[data-thread] textarea')");
  await until("document.activeElement.matches('[data-thread] textarea')");
  await typeText("[data-thread] textarea", "Why slower?");
  await click("Send");
  await until("document.querySelector('[data-thread]')?.innerText.includes('A miss fetches from origin.')");
  await typeText("[data-thread] textarea", "And the extra time?");
  await click("Send");
  await until("document.querySelector('[data-thread]')?.innerText.includes('The extra trip takes 380 ms.')");
  await shot("explain-conversation");
  const fitsPopup = async () =>
    assert.ok(
      await evaluate(`(() => {
    const panel = document.querySelector("[data-thread]").closest("[data-popover-panel]").getBoundingClientRect();
    return panel.left>=0 && panel.right<=innerWidth && panel.top>=0 && panel.bottom<=innerHeight;
  })()`),
      "The full conversation popup must stay on screen as replies arrive.",
    );
  await fitsPopup();
  await audit("Explain conversation");
  const updated = await call(client, "kiln_board", { board: explained.board });
  assert.equal(updated.threads.slow.comments.length, 4);
  assert.equal(updated.review.questions.length, 0);
  await click("Close comment");
  await click("Agent input");
  await until("!!document.querySelector('dialog input[type=number]')");
  await run(() => {
    const el = document.querySelector("dialog input[type=number]");
    el.focus();
    el.select();
  });
  await send("Input.insertText", { text: "95" });
  await click("Update board");
  await until(
    "document.querySelector('[data-object=hit]')?.textContent.includes('95%') && document.querySelector('[data-object=time]')?.textContent.includes('39 ms')",
  );
  assert.ok(await evaluate("!!document.querySelector('[data-pin=slow]')"));
  await click("Draw (P)");
  const ink = await objectPoint("cache");
  await mouse(ink, { x: ink.x + 45, y: ink.y + 30 });
  await until(
    "document.querySelector('.explain-scene polyline') && !document.querySelector('[aria-label=Undo]').disabled",
  );
  await click("Undo");
  await until("!document.querySelector('.explain-scene polyline')");
  await click("Select or move (V)");
  const beforeNode = await objectPoint("browser");
  await mouse(beforeNode, { x: beforeNode.x + 35, y: beforeNode.y + 12 });
  await until("!document.querySelector('[aria-label=Undo]').disabled");
  await loadPage();
  await until("!!document.querySelector('[data-object=browser]')");
  await wait(250);
  assert.ok((await objectPoint("browser")).x > beforeNode.x + 8);
  await click("Undo");
  await width(390);
  await shot("explain-phone");
  await click("Workspace menu");
  await click("Dark mode");
  await shot("explain-phone-dark");
  await css("[data-pin=slow]");
  await until("document.querySelector('[data-thread]')?.innerText.includes('The extra trip takes 380 ms.')");
  assert.equal(await evaluate("document.querySelector('[data-messages]').tabIndex"), 0);
  await shot("explain-popup-phone-dark");
  await fitsPopup();
  await audit("Phone explanation in dark mode");
  await click("Resolve comment");
  await until("!document.querySelector('[data-pin=slow]')");
  await click("Workspace menu");
  await click("Light mode");
  await width(1440);
  await run((url) => (location.href = url), reviewUrl);
  await until("document.querySelectorAll('[data-frame]').length===9");
  await click("Workspace menu");
  await click("Project agent");
  const status = "dialog [data-agent-status]";
  await until("!!document.querySelector('dialog [data-agent-status] time')");
  assert.match(
    await evaluate("document.querySelector('dialog').innerText"),
    /T3 Code[\s\S]*Last active[\s\S]*Connected/,
  );
  assert.doesNotMatch(
    await evaluate("document.querySelector('dialog').innerText"),
    /MCP client|Revoke|token|Request revision|Setup prompt/i,
  );
  await shot("project-agent");
  await audit("Connected project agent");
  await click("Close");
  await click("Workspace menu");
  await click("Dark mode");
  await click("Workspace menu");
  await click("Project agent");
  await shot("project-agent-dark");
  await width(390);
  await shot("project-agent-phone");
  await audit("Phone project agent");
  await click("Manage access");
  // A changing Dialog view must keep space below the last control even after
  // it springs to the measured body height.
  const checkInset = async () => {
    await until(`(() => {
      const view=document.querySelector('dialog [data-view]:not([inert])');
      const panel=view?.closest('dialog')?.querySelector('header')?.parentElement;
      return view && panel && panel.getBoundingClientRect().bottom-view.getBoundingClientRect().bottom >= 19;
    })()`);
  };
  await checkInset();
  await shot("project-access-phone");
  await audit("Manage access");
  await click("Add client");
  await css("dialog [role=combobox]");
  await wait(210);
  await click("Claude Code");
  await until("document.querySelector('dialog pre')?.textContent.includes('claude mcp add')");
  await shot("project-add-phone");
  await audit("Add client");
  await click("Create project token");
  await until("!!document.querySelector('[data-token]')");
  const second = await evaluate("document.querySelector('[data-token]').textContent");
  assert.ok(second && second !== token);
  assert.ok(!(await evaluate("document.querySelector('dialog pre').textContent")).includes(second));
  await click("Hide token");
  await click("Back");
  await until("document.querySelectorAll('dialog li').length===2");
  assert.ok(await evaluate("!document.querySelector('dialog [data-token]')"));
  await click("Back");
  // A pending second token does not replace the agent that has actually connected.
  assert.match(await run((sel) => document.querySelector(sel).innerText, status), /T3 Code[\s\S]*Connected/);
  await click("Manage access");
  const requestRevocation = async (clientName) => {
    await run(
      (name) =>
        Array.from(document.querySelectorAll("dialog li"))
          .find((el) => el.innerText.includes(name))
          .querySelector("button")
          .click(),
      clientName,
    );
    // ConfirmButton ignores accidental double clicks during its initial press.
    await wait(450);
  };
  await requestRevocation("T3 Code");
  await shot("project-revoke-phone");
  await click("Cancel");
  await call(client, "kiln_project");
  await requestRevocation("T3 Code");
  await click("Yes");
  await until("document.querySelectorAll('dialog li').length===1");
  await assert.rejects(call(client, "kiln_project"));
  await client.close();
  await click("Back");
  assert.match(
    await run((sel) => document.querySelector(sel).innerText, status),
    /Claude Code[\s\S]*Awaiting first call/,
  );
  await checkInset();
  await shot("project-agent-waiting");
  client = await connect(origin, second);
  assert.ok((await call(client, "kiln_project")).boards.some((b) => b.board === board));
  await until("!!document.querySelector('dialog [data-agent-status] time')");
  assert.match(await run((sel) => document.querySelector(sel).innerText, status), /Claude Code[\s\S]*Connected/);
  await width(1440);
  await click("Manage access");
  await requestRevocation("Claude Code");
  await click("Yes");
  await until("document.querySelector('dialog [data-agent-status]')?.innerText.includes('No connection')");
  await checkInset();
  await shot("project-agent-empty");
  await audit("Disconnected project agent");
  await assert.rejects(call(client, "kiln_project"));
  await click("Connect agent");
  await until("!!document.querySelector('dialog [role=combobox]')");
  await click("Back");
  await click("Close");
  await click("Workspace menu");
  await click("Sign out");
  await until("!!document.querySelector('input[name=email]')");
  await loadPage("about:blank");
  await loadPage(reviewUrl);
  await until("!!document.querySelector('input[name=email]')");
  await typeText("input[name=email]", "sam@example.com");
  await typeText("input[name=password]", password);
  await wait(120);
  await css("form button[type=submit]");
  await until("document.querySelectorAll('[data-frame]').length === 9");
  assert.equal(await evaluate("location.href"), reviewUrl);
  await tab("canvas");
  console.log("Gallery, canvas, revocation and direct sign-in passed");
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
