# Three.js Website Kit

Copy these modules into your web project to add a lazy-loaded, scroll-safe, keyboard-accessible 3D product showcase and texture recoloring.

## `showcase.js`

```js
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** A page made of one file (single.mjs of the skill threejs-game) holds its models as base64, by name. It may fetch nothing, so the pictures inside a model come as <img>. */
function read(loader, url) {
  const packed = globalThis.__files?.[url.split("/").pop()];
  if (!packed) return loader.loadAsync(url);
  loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: "pictures-without-fetch" }; });
  return loader.parseAsync(Uint8Array.from(atob(packed), letter => letter.charCodeAt(0)).buffer, "");
}

/**
 * Shows one model on a web page: loads only when it is about to be seen, frames it by itself, draws only when something changes, and leaves
 * the page free to scroll.
 *
 *   <div id="chair" style="height:420px"><img src="chair.webp" alt="Green armchair" /></div>
 *
 *   const chair = createShowcase(document.querySelector("#chair"), { url: "models/chair.glb", label: "Green armchair" });
 *   chair.paint("Fabric", "#a33");   // the color of one material, by its name in the file. Also before the model is there
 *
 * Whatever stands in the element before (a picture, a text) stays until the model is there, and stays for good when it cannot be loaded.
 * `loader` is a GLTFLoader of your own, for compressed files. `onReady` and `onError` are called once.
 */
export function createShowcase(element, {
  url, label = "3D model", background = null, spin = 0.35, angle = 0.6, tilt = 0.28, room = 1.12, exposure = 1, shadow = true,
  loader = new GLTFLoader(), onReady = () => {}, onError = console.error,
}) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, clock = new THREE.Timer();
  const materials = new Map(), wishes = new Map(), listeners = new AbortController();
  let renderer, scene, camera, controls, model, visible = false, touched = false, dirty = true, closed = false;

  async function begin() {
    const { scene: loaded } = await read(loader, url).catch(cause => { throw new Error(`Could not load ${url}`, { cause }); });
    if (closed) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: background === null });
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.shadowMap.enabled = shadow;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const { domElement: canvas } = renderer;
    canvas.style.cssText = "display:block;position:absolute;inset:0;width:100%;height:100%;cursor:grab;opacity:0;transition:opacity .4s";
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${label}. Turn it with the arrow keys.`);
    if (getComputedStyle(element).position === "static") element.style.position = "relative";
    element.append(canvas);

    scene = new THREE.Scene();
    if (background !== null) scene.background = new THREE.Color(background);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Every model becomes one unit large and stands in the middle, so that light, shadow and camera fit any file.
    model = new THREE.Group();
    const box = new THREE.Box3().setFromObject(loaded), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3());
    const scale = 1 / Math.max(size.x, size.y, size.z);
    loaded.position.sub(new THREE.Vector3(middle.x, box.min.y, middle.z));
    model.add(loaded);
    model.scale.setScalar(scale);
    model.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = shadow;
      for (const material of [node.material].flat()) materials.set(material.name, material);
    });
    for (const [name, color] of wishes) materials.get(name)?.color.set(color);
    scene.add(model);
    if (shadow) {
      const sun = new THREE.DirectionalLight("#fff", 1.4);
      sun.position.set(1.2, 3, 1.4);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 6;
      sun.shadow.normalBias = 0.01;
      Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.5, far: 6 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.22 }));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(sun, floor);
    }

    const height = size.y * scale, around = (Math.hypot(size.x, size.z) * scale) / 2;
    camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
    controls = new OrbitControls(camera, canvas);
    // One finger up or down still scrolls the page, sideways turns the model. The controls have just set this to "none".
    canvas.style.touchAction = "pan-y";
    controls.target.set(0, height / 2, 0);
    Object.assign(controls, { enablePan: false, enableDamping: true, minPolarAngle: 0.25, maxPolarAngle: Math.PI / 2 - 0.02 });
    // The wheel belongs to the page. It zooms only together with Ctrl or Cmd, which is also what a trackpad pinch sends.
    canvas.addEventListener("wheel", event => { if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation(); }, { capture: true, signal: listeners.signal });
    controls.addEventListener("start", () => { touched = true; canvas.style.cursor = "grabbing"; });
    controls.addEventListener("end", () => { canvas.style.cursor = "grab"; });
    controls.addEventListener("change", () => { dirty = true; });
    canvas.addEventListener("keydown", event => {
      const turn = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[event.key];
      if (!turn) return;
      event.preventDefault();
      touched = dirty = true;
      const at = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      at.theta += turn[0];
      at.phi = THREE.MathUtils.clamp(at.phi + turn[1], controls.minPolarAngle, controls.maxPolarAngle);
      camera.position.setFromSpherical(at).add(controls.target);
    }, { signal: listeners.signal });

    const frame = () => {
      const { clientWidth: width, clientHeight: tall } = element;
      if (!width || !tall) return;
      renderer.setSize(width, tall, false);
      camera.aspect = width / tall;
      camera.updateProjectionMatrix();
      // Just far enough for the space the model needs while it turns: a cylinder, seen from a little above.
      const up = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), high = (height / 2) * Math.cos(tilt) + around * Math.sin(tilt);
      const away = room * Math.max(high / up, around / (up * camera.aspect)) + around * 0.6, from = camera.position.clone().sub(controls.target);
      if (!touched) from.set(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt));
      camera.position.copy(from.setLength(away)).add(controls.target);
      controls.minDistance = away * 0.45;
      controls.maxDistance = away * 1.4;
      controls.update();
      // A new size empties the canvas. Drawn at once, nobody sees that.
      if (canvas.style.opacity === "1") renderer.render(scene, camera);
      dirty = true;
    };
    sizes.observe(element);
    frame();
    resize = frame;
    renderer.setAnimationLoop(() => {
      clock.update();
      if (!visible) return;
      controls.update();
      // It turns slowly until somebody takes hold of it.
      if (spin && !touched && !calm) { model.rotation.y += spin * Math.min(clock.getDelta(), 0.05); dirty = true; }
      if (!dirty) return;
      dirty = false;
      renderer.render(scene, camera);
      if (canvas.style.opacity === "1") return;
      canvas.style.opacity = "1";
      // The picture stays behind the model until that has faded in, or the element would be empty for a moment.
      setTimeout(() => { if (!closed) for (const child of element.children) if (child !== canvas) child.style.visibility = "hidden"; }, 450);
    });
  }

  let resize = () => {}, started = null;
  const start = () => (started ??= begin().then(() => { if (!closed) onReady(); }, error => { sight.disconnect(); onError(error); throw error; }));
  const sizes = new ResizeObserver(() => resize());
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
    if (visible) start().catch(() => {});
  }, { rootMargin: "300px" });
  sight.observe(element);

  return {
    /** The names of the file's materials, for color buttons. Empty until the model is there. */
    get materials() { return [...materials.keys()]; },
    /** Loads at once, even out of sight, and resolves when the model is there. Rejects when it cannot be loaded. */
    ready: start,
    paint(name, color) { wishes.set(name, color); materials.get(name)?.color.set(color); dirty = true; },
    /** The three.js material itself, the first one without a name. For recolor.js and everything else. */
    material: name => (name === undefined ? materials.values().next().value : materials.get(name)),
    /** The view at the start as a WebP picture (a data URL), to be saved and shown until the model is there. */
    snapshot(quality = 0.86) {
      const turned = model.rotation.y;
      model.rotation.y = 0;
      renderer.render(scene, camera);
      const picture = renderer.domElement.toDataURL("image/webp", quality);
      model.rotation.y = turned;
      dirty = true;
      return picture;
    },
    /** Draws once more, after a change made from outside. */
    redraw() { dirty = true; },
    get model() { return model; },
    dispose() {
      closed = true;
      listeners.abort();
      sight.disconnect();
      sizes.disconnect();
      renderer?.setAnimationLoop(null);
      controls?.dispose();
      model?.traverse(node => {
        node.geometry?.dispose();
        for (const material of [node.material ?? []].flat()) {
          for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
          material.dispose();
        }
      });
      scene?.environment?.dispose();
      renderer?.dispose();
      renderer?.domElement.remove();
      for (const child of element.children) child.style.visibility = "";
    },
  };
}
```

## `recolor.js`

```js
import { Color } from "three";

/**
 * A new color for one part of a texture, such as the leather of a sofa but not its wood. `paint` only multiplies: black stays black, and
 * everything the material covers takes the color. This goes through the texture once, gives each dot the new color with its old light and
 * shade, and leaves alone what looks like one of the colors in `keep`.
 *
 *   console.log(createDye(sofa.material()).colors);   // first: which colors the texture has, with their share. Here the wood is #411807
 *   const dye = createDye(sofa.material(), { keep: ["#411807"] });
 *   dye.use("#2f5a41"); sofa.redraw();       // green leather, the wood stays
 *   dye.use(null); sofa.redraw();            // as it came
 *   requestIdleCallback(() => dye.prepare("#8a4a22"));   // before somebody asks for it, so that the button answers at once
 *
 * Take the colors to keep from `colors`, not from a picture of the model, which light has made brighter. Raise `reach` when parts of them
 * change too, lower it when too much stays. The result looks right, but it is no measured color: say so in a shop.
 */
export function createDye(material, { keep = [], reach = 0.16, size = 1024 } = {}) {
  const original = material.map, scale = Math.min(1, size / Math.max(original.image.width, original.image.height));
  const width = Math.round(original.image.width * scale), height = Math.round(original.image.height * scale);
  const sheet = () => Object.assign(document.createElement("canvas"), { width, height });
  const pen = sheet().getContext("2d", { willReadFrequently: true });
  pen.drawImage(original.image, 0, 0, width, height);
  const { data } = pen.getImageData(0, 0, width, height), count = width * height;
  // Which hue a dot has, however dark it is. The added 3 keeps the noise of nearly black dots quiet.
  const hue = (r, g, b) => { const sum = r + g + b + 9; return [(r + 3) / sum, (g + 3) / sum, (b + 3) / sum]; };
  const bytes = color => new Color(color).convertLinearToSRGB().toArray().map(value => value * 255);
  const kept = keep.map(color => hue(...bytes(color))), stays = new Float32Array(count), light = new Float32Array(count), made = new Map();
  const found = new Map();
  let sum = 0, dots = 0;
  for (let at = 0; at < count; at += 1) {
    const r = data[at * 4], g = data[at * 4 + 1], b = data[at * 4 + 2], own = hue(r, g, b);
    const away = Math.min(Infinity, ...kept.map(other => Math.hypot(own[0] - other[0], own[1] - other[1], own[2] - other[2])));
    stays[at] = Math.min(1, Math.max(0, (reach - away) / (reach * 0.4)));
    light[at] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (!stays[at] && light[at] > 6) { sum += light[at]; dots += 1; }
    if (light[at] < 6) continue;
    const group = `${Math.round(own[0] * 9)} ${Math.round(own[1] * 9)}`, all = found.get(group) ?? [0, 0, 0, 0];
    all[0] += r; all[1] += g; all[2] += b; all[3] += 1;
    found.set(group, all);
  }
  const middle = sum / Math.max(1, dots);
  // In a nearly black texture most of the light and shade is noise, in a light one it is the material.
  const depth = Math.min(0.8, Math.max(0.28, middle / 110));
  const colors = [...found.values()].sort((a, b) => b[3] - a[3]).slice(0, 6).map(([r, g, b, dots]) => ({
    color: `#${[r, g, b].map(part => Math.round(part / dots).toString(16).padStart(2, "0")).join("")}`, share: Number((dots / count).toFixed(2)),
  }));

  function prepare(color) {
    if (made.has(color)) return made.get(color);
    const wanted = bytes(color), picture = new ImageData(new Uint8ClampedArray(data), width, height);
    for (let at = 0; at < count; at += 1) {
      const shade = Math.min(1.5, Math.max(0.6, (light[at] / middle) ** depth)), old = stays[at];
      for (let part = 0; part < 3; part += 1) picture.data[at * 4 + part] = data[at * 4 + part] * old + wanted[part] * shade * (1 - old);
    }
    const canvas = sheet(), texture = original.clone();
    canvas.getContext("2d").putImageData(picture, 0, 0);
    // The class of the old one: three.js renamed it in r188.
    texture.source = new original.source.constructor(canvas);
    texture.needsUpdate = true;
    made.set(color, texture);
    return texture;
  }
  return { colors, prepare, use(color) { material.map = color ? prepare(color) : original; } };
}
```

## `check-page.mjs`

```js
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
```
