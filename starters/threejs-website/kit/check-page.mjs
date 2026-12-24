// node check-page.mjs [address] [--on "#chair"] [--out shots]
// Opens a page with a 3D viewer as a computer and as a phone and tests what visitors do: scroll past it, turn it, use the keys, wait on a slow
// line, and see the page without the model. `--on` is the element that holds the canvas. If the page sets window.__showcase to what
// createShowcase returned, the start view is saved as poster.webp.
// Needs Playwright, in the project (npm install --save-dev playwright, then npx playwright install chromium) or for the whole computer.
import { execSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2), option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const address = args[0]?.startsWith("http") ? args[0] : "http://localhost:4173/", out = option("out", "shots");
const everywhere = () => import(pathToFileURL(`${execSync("npm root -g").toString().trim()}/playwright/index.mjs`).href);
const { chromium } = await import("playwright").catch(() => import("playwright-core")).catch(everywhere).catch(() => {
  console.error("Playwright is missing. Install it in this project, or open the page in a browser and try these things yourself.");
  process.exit(2);
});
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, COMPUTER = { viewport: { width: 1280, height: 800 } };
let failed = false;
const say = (what, value, good = true) => { if (!good) failed = true; console.log(`${good ? "ok  " : "FAIL"} ${what}: ${typeof value === "string" ? value : JSON.stringify(value)}`); };

async function open(options, before = async () => {}) {
  const context = await browser.newContext(options), page = await context.newPage(), session = await context.newCDPSession(page), problems = [];
  page.on("console", message => { if (message.type() === "error") problems.push(message.text().slice(0, 200)); });
  page.on("pageerror", error => problems.push(String(error).slice(0, 200)));
  page.on("response", response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  await before(page, session);
  await page.goto(address);
  const on = option("on", null) ?? await page.waitForSelector("canvas", { state: "attached", timeout: 20_000 }).then(() => "canvas", () => "body");
  return { context, page, session, problems, viewer: page.locator(on).first() };
}
const shown = page => page.waitForFunction(() => {
  const canvas = document.querySelector("canvas");
  return canvas && Number(getComputedStyle(canvas).opacity) === 1 && canvas.width > 1;
}, null, { timeout: 60_000 }).then(() => true, () => false);

/** A finger that moves up, or the wheel, in the middle of an element, and how many pixels the page went. */
async function scrolls(page, session, target, touch) {
  await target.scrollIntoViewIfNeeded();
  const from = await page.evaluate(() => scrollY), box = await target.boundingBox();
  const x = box.x + box.width / 2, y = Math.min(box.y + box.height / 2, page.viewportSize().height - 20);
  if (touch) {
    const finger = (type, at) => session.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: at }] });
    await finger("touchStart", y);
    for (let step = 1; step <= 10; step += 1) { await finger("touchMove", y - step * 15); await page.waitForTimeout(30); }
    await finger("touchEnd");
  } else { await page.mouse.move(x, y); await page.mouse.wheel(0, 150); }
  await page.waitForTimeout(700);
  const went = Math.round(await page.evaluate(() => scrollY) - from);
  await page.evaluate(to => scrollTo(0, to), from);
  return went;
}

for (const [name, options] of [["computer", COMPUTER], ["phone", PHONE]]) {
  const { context, page, session, problems, viewer } = await open(options);
  await viewer.scrollIntoViewIfNeeded();
  say(`${name}, model is there`, await shown(page), await shown(page));
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  say(`${name}, page is wider than the screen`, wide, !wide);
  // Room below, so that a short page can scroll at all.
  await page.addStyleTag({ content: "body::after{content:'';display:block;height:1200px}" });
  const past = await scrolls(page, session, viewer, options.hasTouch);
  say(`${name}, page scrolls from the model`, `${past} px`, past > 40);
  const look = async () => (await viewer.screenshot()).toString("base64"), box = await viewer.boundingBox(), from = await look();
  if (options.hasTouch) await session.send("Input.synthesizeScrollGesture", { x: box.x + box.width * 0.8, y: box.y + box.height / 2, xDistance: -box.width * 0.5, gestureSourceType: "touch", speed: 600 });
  else {
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
  }
  await page.waitForTimeout(1200);
  const turned = await look();
  say(`${name}, turns by dragging`, from !== turned, from !== turned);
  let still = turned, seconds = 0;
  for (let last = ""; last !== still && seconds < 12; seconds += 1) { last = still; await page.waitForTimeout(1000); still = await look(); }
  say(`${name}, comes to rest`, seconds < 12 ? `after ${seconds} s` : "never, so it draws all the time", seconds < 12);
  await viewer.screenshot({ path: `${out}/${name}-turned.png` });
  await page.locator("canvas").first().focus();
  for (let press = 0; press < 5; press += 1) await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(900);
  const keyed = await look();
  say(`${name}, turns with the arrow keys`, keyed !== still, keyed !== still);
  say(`${name}, problems`, problems, !problems.length);
  if (name === "computer") {
    const poster = await page.evaluate(() => window.__showcase?.snapshot?.() ?? null);
    if (poster) await writeFile(`${out}/poster.webp`, Buffer.from(poster.split(",")[1], "base64"));
  }
  await context.close();
}
{
  const { context, page } = await open(PHONE, page => page.route(/\.(glb|gltf)(\?|$)/, route => route.abort()));
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/phone-without-model.png` });
  say("without the model", `look at ${out}/phone-without-model.png: does the page still say everything?`);
  await context.close();
}
{
  // "Slow 4G" as Chrome's developer tools set it.
  let bytes = 0, from = 0;
  const { context, page, viewer } = await open(PHONE, async (page, session) => {
    await session.send("Network.enable");
    await session.send("Network.emulateNetworkConditions", { offline: false, latency: 562, downloadThroughput: 180_000, uploadThroughput: 84_000 });
    session.on("Network.loadingFinished", event => { bytes += event.encodedDataLength; });
    from = Date.now();
  });
  const text = Date.now() - from;
  await viewer.scrollIntoViewIfNeeded();
  await shown(page);
  say("slow 4G", { pageAfterMs: text, modelAfterMs: Date.now() - from, kilobytes: Math.round(bytes / 1024) });
  await context.close();
}
await browser.close();
console.log(`Pictures are in ${out}/. Look at them: is the model large enough, bright enough, and where it should be?`);
process.exitCode = failed ? 1 : 0;
