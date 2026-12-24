// node check.mjs [address or file.html] [--press KeyW,KeyD] [--seconds 6] [--out shots]
// Opens the game in a real browser, once as a computer with keys and once as a phone with a thumb, starts it, plays a few seconds and tells
// what it saw. "moved" is the way window.__game.player went.
// Needs Playwright, in the project (npm install --save-dev playwright, then npx playwright install chromium) or for the whole computer.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2), option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const address = args[0]?.startsWith("http") ? args[0] : args[0]?.endsWith(".html") ? pathToFileURL(resolve(args[0])).href : "http://localhost:4173/";
const keys = option("press", "KeyW").split(","), seconds = Number(option("seconds", 6)), out = option("out", "shots");
const everywhere = () => import(pathToFileURL(`${execSync("npm root -g").toString().trim()}/playwright/index.mjs`).href);
const { chromium } = await import("playwright").catch(() => import("playwright-core")).catch(everywhere).catch(() => {
  console.error("Playwright is missing. Install it in this project, or open the game in a browser and look at it yourself.");
  process.exit(2);
});
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failed = false;
/** Whether the middle of a picture has hardly more than one color: the scene is not there, whatever the console says. */
const isEmpty = (page, picture) => page.evaluate(async data => {
  const image = new Image(), small = new OffscreenCanvas(48, 27).getContext("2d"), colors = new Map();
  image.src = `data:image/png;base64,${data}`;
  await image.decode();
  small.drawImage(image, image.width * 0.15, image.height * 0.25, image.width * 0.7, image.height * 0.65, 0, 0, 48, 27);
  const { data: dots } = small.getImageData(0, 0, 48, 27);
  for (let at = 0; at < dots.length; at += 4) {
    const color = `${dots[at] >> 4} ${dots[at + 1] >> 4} ${dots[at + 2] >> 4}`;
    colors.set(color, (colors.get(color) ?? 0) + 1);
  }
  return Math.max(...colors.values()) > 48 * 27 * 0.97;
}, picture.toString("base64"));
for (const [name, options] of Object.entries({
  computer: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
})) {
  const page = await browser.newPage(options), problems = [];
  page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
  page.on("pageerror", error => problems.push(String(error)));
  page.on("response", response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  // Where the CDN cannot be reached, as in Claude's chat, three.js comes from this project.
  await page.route("https://cdn.jsdelivr.net/npm/three@*/**", route => {
    const path = resolve("node_modules/three", new URL(route.request().url()).pathname.split("/").slice(3).join("/"));
    return existsSync(path) ? route.fulfill({ path, contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" } }) : route.continue();
  });
  await page.goto(address);
  const ready = await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60_000 }).then(() => true, () => false);
  if (!ready) problems.push("window.__game.ready did not become true within a minute");
  await page.waitForTimeout(800);
  const shoot = async what => {
    // Drawing without a graphics card is slow. One picture that does not come is no fault of the game.
    const picture = await page.screenshot({ path: `${out}/${name}-${what}.png`, timeout: 60_000 }).catch(() => null);
    if (!picture) console.log(`${name}-${what}.png could not be taken`);
    else if (await isEmpty(page, picture)) problems.push(`${name}-${what}.png shows no scene`);
  };
  const pressStart = async () => {
    const card = page.locator("[role=dialog] button:visible"), start = (await card.count()) ? card.last() : page.locator("button:visible").last();
    if (await start.count()) await start.click();
  };
  await shoot("start");
  await pressStart();
  await page.waitForTimeout(300);
  // The whole way counts, not how far away the player ends: whoever falls and comes back has moved, too.
  await page.evaluate(() => {
    const at = window.__game?.player, last = at && { x: at.x, y: at.y, z: at.z };
    window.__way = at ? 0 : null;
    if (at) setInterval(() => { window.__way += Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z); Object.assign(last, { x: at.x, y: at.y, z: at.z }); }, 50);
  });
  // The phone gets no keys: one thumb goes down on the left side and pushes up, the other one taps the round buttons.
  const { width, height } = options.viewport, touch = options.hasTouch ? await page.context().newCDPSession(page) : null;
  const thumb = { x: width * 0.25, y: height * 0.75 - 60, id: 1 }, hold = keys.filter(key => key !== "Space");
  const fingers = (type, points) => touch.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const buttons = touch ? await page.locator("button:visible").evaluateAll(all => all.filter(one => getComputedStyle(one).borderRadius === "50%")
    .map(one => { const box = one.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 }; })) : [];
  if (touch) {
    await fingers("touchStart", [{ ...thumb, y: thumb.y + 60 }]);
    await fingers("touchMove", [thumb]);
  } else for (const key of hold) await page.keyboard.down(key);
  for (let second = 0; second < seconds; second += 1) {
    if (second === Math.floor(seconds / 2)) await shoot("play");
    // A point that is missing from the next message is a finger that went up. "touchEnd" would lift the thumb, too.
    if (touch) for (const button of buttons) { await fingers("touchStart", [thumb, button]); await page.waitForTimeout(120); await fingers("touchMove", [thumb]); }
    else if (keys.includes("Space")) await page.keyboard.press("Space", { delay: 200 });
    await page.waitForTimeout(800);
  }
  if (touch) await fingers("touchEnd", []);
  else for (const key of hold) await page.keyboard.up(key);
  await shoot("later");
  const moved = await page.evaluate(() => window.__way);
  if (moved === null) problems.push("window.__game.player is missing, so nobody knows whether the player moves");
  else if (moved < 0.5) problems.push(`the player moved only ${moved.toFixed(2)} m in ${seconds} s with ${touch ? "a thumb" : keys.join(" and ")}`);
  // If the game offers window.__game.end(won), both ends are shown, and the button has to start a new round.
  const ends = {};
  for (const won of [false, true]) {
    if (!(await page.evaluate(() => typeof window.__game?.end === "function"))) break;
    await page.evaluate(value => window.__game.end(value), won);
    await page.waitForSelector("[role=dialog] button:visible", { timeout: 5_000 }).catch(() => {});
    await page.waitForTimeout(300);
    await shoot(won ? "won" : "lost");
    await pressStart();
    await page.waitForTimeout(300);
    const phase = await page.evaluate(() => window.__game.phase);
    ends[won ? "won" : "lost"] = `new round: ${phase}`;
    if (phase === "end") problems.push(`the button after ${won ? "winning" : "losing"} does not start a new round`);
  }
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) problems.push("the page is wider than the screen");
  if (problems.length) failed = true;
  console.log(name, JSON.stringify({ moved: moved === null ? null : `${moved.toFixed(1)} m`, ...ends, problems }, null, 1));
  await page.close();
}
await browser.close();
console.log(`${failed ? "Something is wrong, see problems." : "No error."} Pictures are in ${out}/. Look at each one: is the player visible, are sizes right, does anything float or sink, is the text readable?`);
process.exitCode = failed ? 1 : 0;
