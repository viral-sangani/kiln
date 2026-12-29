// Capture live examples in the built site. See docs/visual-audit.md for the review procedure.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chrome } from "./chrome.mjs";
import { serve } from "./serve.mjs";

const catalog = JSON.parse(readFileSync(new URL("../../../packages/kiln/catalog/catalog.json", import.meta.url)));
const out = resolve(process.env.KILN_VISUAL_OUT || ".cache/visual");
const match = new RegExp(process.env.KILN_VISUAL_ONLY || ".");
const widths = (process.env.KILN_VISUAL_WIDTHS || "1440,390").split(",").map(Number);
const examples = catalog.items.filter((item) => item.theme === "porcelain").map(({category, slug}) => category + "/" + slug);
const tasks = examples.filter((key) => match.test(key)).flatMap((key) =>
  catalog.themes.flatMap(({id: theme}) => widths.map((width) => ({ key, theme, width }))));
if (!tasks.length) throw Error("No matching examples");
mkdirSync(out, { recursive: true });
const server = await serve({ dir: fileURLToPath(new URL("../dist/", import.meta.url)) });
const browser = await chrome();
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const failures = [];
let finished = 0;

// Executed in the actual preview. These observations flag candidates for review.
// A ticker, an ellipsis or an off-screen carousel slide can be intentional.
function inspect() {
  const stage = document.querySelector('[data-testid="preview-stage"]');
  const preview = stage.querySelector("[data-kiln-preview]");
  const rect = el => el.getBoundingClientRect();
  const radius = el => parseFloat(getComputedStyle(el).borderTopLeftRadius);
  const bounds = rect(stage);
  const frame = stage.closest("section");
  const inset = bounds.left - rect(frame).left;
  const round = Math.round;
  const report = { overflow: document.documentElement.scrollWidth - innerWidth,
    stageOverflow: stage.scrollWidth - stage.clientWidth,
    gutter: [inset, rect(frame).right - bounds.right].map(round),
    cornerError: round(radius(frame) - inset - radius(stage)), clipped: [], corners: [], controls: [], glass: 0, ready: 0 };
  const desc = el => (el.getAttribute("aria-label") || el.innerText || el.placeholder || el.tagName).trim().replace(/\s+/g, " ").slice(0, 44);
  for (const el of preview.querySelectorAll("*")) {
    const box = rect(el);
    if (!box.width || !box.height || box.right < bounds.left || box.left >= bounds.right || box.bottom < bounds.top || box.top >= bounds.bottom) continue;
    if (el.hasAttribute("data-kiln-glass")) {
      report.glass++;
      if (el.hasAttribute("data-glass-ready")) report.ready++;
    }
    if (!(el instanceof HTMLElement) || box.width < 5 || box.height < 5 || !el.checkVisibility({visibilityProperty:true, opacityProperty:true})) continue;
    const s = getComputedStyle(el);
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && ["hidden","clip"].includes(s.overflowX) &&
        [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) report.clipped.push([desc(el), el.scrollWidth-el.clientWidth]);
    if (el.matches("button,input,select,[role=button]") && (box.left < bounds.left-1 || box.right > bounds.right+1))
      report.controls.push([desc(el),round(box.left-bounds.left),round(bounds.right-box.right)]);
    if (parseFloat(s.borderTopLeftRadius) < 4 || s.backgroundColor === "rgba(0, 0, 0, 0)" && !el.hasAttribute("data-kiln-glass")) continue;
    const p = el.parentElement;
    const outer = rect(p);
    const x = box.left - outer.left, y = box.top - outer.top;
    if (x < 2 || x > 16 || Math.abs(x-y)>1 || radius(p)<4 || radius(p)>60 || radius(el)>60) continue;
    const delta = radius(p) - radius(el) - x;
    if (Math.abs(delta)>3) report.corners.push([desc(el), radius(p), radius(el), round(x)]);
  }
  return { report, clip: { x: Math.max(0, Math.floor(bounds.x+scrollX)), y:Math.max(0,Math.floor(bounds.y+scrollY)),
    width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale:1 } };
}

async function run() {
  // Hidden tabs can suspend requestAnimationFrame. Each worker needs a visible document.
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", newWindow: true });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params = {}) => browser.send(method, params, sessionId);
  const errors = [];
  const off = browser.on(m => {
    if(m.sessionId !== sessionId) return;
    if(m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if(m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args[0]?.value);
  });
  const evaluate = async (expression) => {
    const {result,exceptionDetails} = await send("Runtime.evaluate", { expression, awaitPromise:true, returnByValue:true });
    if(exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  async function until(condition, detail) {
    const end = Date.now()+15000;
    do {
      if (await evaluate(condition)) return;
      await wait(60);
    } while(Date.now()<end);
    throw Error(detail);
  }
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setEmulatedMedia", {features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  try {
    for (let task; (task = tasks.shift()); ) {
      const {key,theme,width} = task;
      const prefix = resolve(out, key.replace("/","--") + "-" + theme + "-" + width);
      if (process.env.KILN_VISUAL_RESUME && [".json", "-light.png", "-dark.png"].every((suffix) => existsSync(prefix + suffix))) continue;
      const results = {};
      errors.length = 0;
      try {
        const path = "/" + (theme === "porcelain" ? "" : theme + "/") + key;
        await send("Emulation.setDeviceMetricsOverride",{width,height:width < 700 ? 1320 : 1440,deviceScaleFactor:1,mobile:width<700});
        await send("Page.navigate",{url:"http://127.0.0.1:"+server.port+path+"?play=off"});
        await until(`location.pathname === "${path}" && document.readyState === "complete" &&
          document.querySelector('[data-testid="preview-stage"] [data-kiln-preview]') &&
          [...document.querySelectorAll('[aria-label="Mode"]')].some(el=>!el.className.includes("invisible"))`,"missing preview or hydration");
        for (const [index,mode] of ["light","dark"].entries()) {
          await evaluate(`document.querySelectorAll('[aria-label="Mode"] [role="radio"]')[${index}].click()`);
          await until(`document.documentElement.classList.contains("dark") === ${index===1}`,"mode switch failed");
          await evaluate(`(async()=>{
            const stage = document.querySelector('[data-testid="preview-stage"]');
            stage.scrollIntoView({block:"center",behavior:"instant"});
            await document.fonts.ready;
            await Promise.all([...stage.querySelectorAll("img")].filter(el=>el.complete).map(el=>el.decode().catch(()=>{})));
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
          })()`);
          await wait(Number(process.env.KILN_VISUAL_SETTLE_MS || 750));
          const {report,clip} = await evaluate(`(${inspect})()`);
          if (clip.width < 10 || clip.height < 10) throw Error("Empty stage");
          const {data} = await send("Page.captureScreenshot", {format:"png",captureBeyondViewport:true,clip});
          writeFileSync(prefix+"-"+mode+".png", Buffer.from(data,"base64"));
          results[mode] = {...report, w:clip.width,h:clip.height};
        }
        writeFileSync(prefix+".json",JSON.stringify({...task,...results,errors}));
        if (++finished%20===0) console.log(finished, "pairs captured",tasks.length,"pending");
      } catch(error) {
        failures.push(task);
        console.error("Failed",key,theme,width,String(error).slice(0,160));
      }
    }
  } finally {
    off();
    await browser.send("Target.closeTarget",{targetId});
  }
}

try {
  await Promise.all(Array.from({length:Number(process.env.KILN_VISUAL_JOBS||6)}, run));
  console.log("Captured",finished*2,"screens. Failed pairs",failures.length);
  if (failures.length) process.exitCode=1;
} finally {
  browser.close();
  server.close();
}
