// Headless Chrome over the DevTools protocol, for the scripts that open the built site (check-pages.mjs, share-images.mjs).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].find((path) => path && existsSync(path));

/** Starts Chrome: `send(method, params, sessionId)`, `on(listener)` for events, `close()`. */
export async function chrome() {
  if (!CHROME) throw new Error("No Chrome found. Set CHROME_PATH.");
  const profile = mkdtempSync(join(tmpdir(), "kiln-check-pages-"));
  const child = spawn(
    CHROME,
    // The page sweep opens several isolated tabs. Keep its scroll and first-paint timers running in background tabs.
    ["--headless=new", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", `--user-data-dir=${profile}`, "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const url = await new Promise((done, fail) => {
    const timer = setTimeout(() => fail(new Error("Chrome did not start")), 30_000);
    child.stderr.on("data", (data) => {
      const match = /listening on (ws:\S+)/.exec(String(data));
      if (match) {
        clearTimeout(timer);
        done(match[1]);
      }
    });
  });
  const socket = new WebSocket(url);
  await new Promise((done) => (socket.onopen = done));
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const [done, fail] = pending.get(message.id) ?? [];
      pending.delete(message.id);
      if (message.error) fail?.(new Error(message.error.message));
      else done?.(message.result);
    } else listeners.forEach((listener) => listener(message));
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((done, fail) => {
      pending.set(++id, [done, fail]);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  return {
    send,
    on: (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    close() {
      child.kill("SIGKILL");
      // Crash reporters and the browser updater can inherit this pipe and outlive the test browser.
      child.stderr.destroy();
      setTimeout(() => rmSync(profile, { recursive: true, force: true }), 300);
    },
  };
}
