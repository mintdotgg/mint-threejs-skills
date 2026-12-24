# Three.js Game Starter Kit

Copy the files below into a new Vite + Three.js project (or only the modules you need from `src/kit/` into an existing project). Every module depends only on `three`.

## `package.json`

```json
{
  "name": "threejs-game",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "single": "node single.mjs",
    "check": "node check.mjs"
  },
  "dependencies": {
    "three": "0.187.0"
  },
  "devDependencies": {
    "vite": "8.4.6"
  }
}
```

## `vite.config.js`

```js
// "./" makes the built game run from any folder: GitHub Pages, itch.io, a subfolder of a website.
export default { base: "./", build: { chunkSizeWarningLimit: 900 } };
```

## `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Sheep Rush</title>
    <link rel="icon" href="data:," />
    <style>
      html, body { height: 100%; margin: 0; overflow: hidden; background: #a9d8f5; overscroll-behavior: none; }
    </style>
  </head>
  <body>
    <noscript>This game needs JavaScript.</noscript>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

## `src/kit/stage.js`

```js
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const STEP = 1 / 60;

/**
 * Renderer, light, sky and loop in one place.
 *
 *   const stage = createStage({ sky: "#a9d8f5" });
 *   stage.onStep(dt => { ... });   // rules and movement: always exactly 1/60 s, however fast the screen is
 *   stage.onFrame(dt => { ... });  // camera and effects: once for each picture
 *   stage.start();
 *
 * `look: "clear"` keeps the colors of low-poly models, `look: "film"` suits realistic ones.
 */
export function createStage({
  parent = document.body, sky = "#a9d8f5", look = "clear", exposure = 1,
  sun = "#fff2d8", sunPower = 2.8, sunFrom = [8, 14, 6], ambient = 0.6,
  shadowRadius = 26, fog = [60, 220],
} = {}) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
  canvas.tabIndex = 0;
  parent.append(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = look === "film" ? THREE.AgXToneMapping : THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky);
  if (fog) scene.fog = new THREE.Fog(sky, fog[0], fog[1]);
  // Light from all around. Without it, metal and shaded sides turn black.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = ambient;
  pmrem.dispose();

  const sunlight = new THREE.DirectionalLight(sun, sunPower);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunlight.shadow.camera, { left: -shadowRadius, right: shadowRadius, top: shadowRadius, bottom: -shadowRadius, near: 1, far: 160 });
  sunlight.shadow.bias = -0.0004;
  sunlight.shadow.normalBias = 0.03;
  const toSun = new THREE.Vector3(...sunFrom).normalize();
  const across = new THREE.Vector3(0, 1, 0).cross(toSun).normalize(), along = toSun.clone().cross(across);
  scene.add(sunlight, sunlight.target);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
  camera.position.set(0, 6, 12);

  /** Keeps the shadows around a point, such as the player. Moves in whole shadow pixels, or their edges would crawl. */
  function focus(point) {
    const pixel = (shadowRadius * 2) / sunlight.shadow.mapSize.x, whole = value => Math.round(value / pixel) * pixel;
    sunlight.target.position.set(0, 0, 0).addScaledVector(across, whole(point.dot(across)))
      .addScaledVector(along, whole(point.dot(along))).addScaledVector(toSun, point.dot(toSun));
    sunlight.position.copy(sunlight.target.position).addScaledVector(toSun, 70);
  }
  focus(new THREE.Vector3());

  // The picture gets coarser when the device cannot keep up, and never finer than two pixels per point.
  const finest = Math.min(window.devicePixelRatio || 1, matchMedia("(pointer: coarse)").matches ? 1.75 : 2);
  let detail = finest, stale = false;
  function resize() {
    stale = false;
    const { clientWidth: width, clientHeight: height } = parent === document.body ? document.documentElement : parent;
    if (!width || !height) return;
    renderer.setPixelRatio(detail);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  // A new size empties the canvas, so it is taken over just before the next picture. At any other time the screen would flash.
  const observer = new ResizeObserver(() => { stale = true; });
  observer.observe(parent === document.body ? document.documentElement : parent);
  resize();

  const steps = new Set(), frames = new Set();
  let last = 0, owed = 0, slow = 0, paused = false, seconds = 0;
  function tick(now) {
    // A hidden tab stops the clock. Without the limit the game would run minutes in one jump when the tab comes back.
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (dt <= 0) return;
    if (!paused) {
      owed += dt;
      while (owed >= STEP) {
        for (const step of steps) step(STEP);
        owed -= STEP;
        seconds += STEP;
      }
    }
    if (stale) resize();
    for (const frame of frames) frame(dt);
    renderer.render(scene, camera);
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 90 && detail > 0.8) {
      detail = Math.max(0.8, detail * 0.8);
      slow = 0;
      stale = true;
    }
  }

  return {
    scene, camera, renderer, canvas, sunlight, focus,
    /** Adds a function and returns one that takes it out again. */
    onStep: step => (steps.add(step), () => steps.delete(step)),
    onFrame: frame => (frames.add(frame), () => frames.delete(frame)),
    start() { last = performance.now(); renderer.setAnimationLoop(tick); },
    /** Stops the rules but keeps drawing, for a menu over the game. */
    pause(value = true) { paused = value; owed = 0; },
    get paused() { return paused; },
    get seconds() { return seconds; },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse(node => {
        node.geometry?.dispose();
        for (const material of [node.material ?? []].flat()) {
          for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
          material.dispose();
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
```

## `src/kit/models.js`

```js
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const loader = new GLTFLoader();
const files = new Map();
// single.mjs writes the models into the page, by name, as base64. Such a page may fetch nothing, not even the pictures inside a model, so they come as <img>.
const inside = globalThis.__files;
if (inside) loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: "pictures-without-fetch" }; });
const read = url => {
  const packed = inside?.[url.split("/").pop()];
  return packed ? loader.parseAsync(Uint8Array.from(atob(packed), letter => letter.charCodeAt(0)).buffer, "") : loader.loadAsync(url);
};
const HARD_TO_FIND = "Is the file in public/models, and does the address start with the page's base path?";

function open(url) {
  if (!files.has(url)) {
    files.set(url, read(url).then(({ scene, animations }) => {
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene);
      return { scene, animations, size: box.getSize(new THREE.Vector3()), middle: box.getCenter(new THREE.Vector3()), floor: box.min.y };
    }).catch(cause => {
      files.delete(url);
      throw new Error(`Could not load ${url}. ${HARD_TO_FIND}`, { cause });
    }));
  }
  return files.get(url);
}

/** Loads files side by side and tells how far it is, from 0 to 1. */
export async function preload(urls, onProgress = () => {}) {
  let done = 0;
  onProgress(0);
  await Promise.all([...new Set(urls)].map(url => open(url).then(() => onProgress(++done / new Set(urls).size))));
}

/** How much a file must grow so that ONE of these is true in meters: height, width (left to right), length (front to back), longest. */
function scaleFor(size, { height, width, length, longest, scale = 1 }) {
  if (height) return height / size.y;
  if (width) return width / size.x;
  if (length) return length / size.z;
  if (longest) return longest / Math.max(size.x, size.y, size.z);
  return scale;
}

/**
 * One copy of a model in its real size, standing on y = 0, its middle at x = z = 0.
 *
 *   const barn = await loadModel("models/barn.glb", { height: 7 });
 *   barn.position.set(10, 0, -4);
 *
 * Files from different makers have different sizes, so always give one real measure in meters. `turn` (radians) makes a model
 * face +z when its file looks another way. Copies share geometry and materials; `ownMaterials: true` gives this one its own.
 */
export async function loadModel(url, { turn = 0, shadows = true, ownMaterials = false, ...measure } = {}) {
  const file = await open(url);
  const scale = scaleFor(file.size, measure);
  const model = SkeletonUtils.clone(file.scene);
  model.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = node.receiveShadow = shadows;
    if (ownMaterials) node.material = Array.isArray(node.material) ? node.material.map(one => one.clone()) : node.material.clone();
  });
  // Two groups, so that a game may turn and move the outer one freely.
  const fitted = new THREE.Group();
  fitted.add(model);
  fitted.scale.setScalar(scale);
  fitted.rotation.y = turn;
  model.position.x -= file.middle.x;
  model.position.y -= file.floor;
  model.position.z -= file.middle.z;
  const group = new THREE.Group();
  group.add(fitted);
  group.userData.size = file.size.clone().multiplyScalar(scale);
  group.userData.animations = file.animations;
  return group;
}

/**
 * Many copies of one model with one draw call for each of its meshes: trees, rocks, grass, fences.
 * `places` is a list of { x, z, y?, turn?, scale? }.
 */
export async function scatter(url, places, { shadows = true, ...measure } = {}) {
  const file = await open(url);
  const scale = scaleFor(file.size, measure);
  const toFloor = new THREE.Matrix4().makeTranslation(-file.middle.x, -file.floor, -file.middle.z);
  const place = new THREE.Matrix4(), all = new THREE.Group(), turned = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  file.scene.traverse(node => {
    if (!node.isMesh) return;
    const copies = new THREE.InstancedMesh(node.geometry, node.material, places.length);
    copies.castShadow = copies.receiveShadow = shadows;
    places.forEach(({ x, z, y = 0, turn = 0, scale: own = 1 }, index) => {
      place.compose(new THREE.Vector3(x, y, z), turned.setFromAxisAngle(up, turn), new THREE.Vector3().setScalar(scale * own));
      copies.setMatrixAt(index, place.multiply(toFloor).multiply(node.matrixWorld));
    });
    copies.computeBoundingSphere();
    all.add(copies);
  });
  return all;
}

/** Places on a disc that keep their distance. The same `seed` gives the same places. `free(x, z)` can refuse one. */
export function spread(count, { radius, inner = 0, gap = 2, seed = 1, free = () => true }) {
  const random = seeded(seed), places = [];
  for (let tries = 0; places.length < count && tries < count * 40; tries += 1) {
    const angle = random() * Math.PI * 2, away = Math.sqrt(random() * (radius ** 2 - inner ** 2) + inner ** 2);
    const x = Math.cos(angle) * away, z = Math.sin(angle) * away;
    if (free(x, z) && places.every(other => Math.hypot(other.x - x, other.z - z) >= gap)) {
      places.push({ x, z, turn: random() * Math.PI * 2, scale: 0.85 + random() * 0.4 });
    }
  }
  return places;
}

/** Random numbers from 0 to 1 that come in the same order every time, so that a level and a test can be repeated. */
export function seeded(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
```

## `src/kit/shapes.js`

```js
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * What the library does not have, from simple shapes: houses, roads, signs, crates. Everything one builder makes becomes ONE mesh with a color
 * at each corner, so a whole town is one draw call.
 *
 *   const town = createShapes();
 *   town.road([[-40, 0], [40, 0]], { width: 8 });
 *   town.house({ x: -8, z: 9, turn: Math.PI, wall: "#ffd9a0", roof: "#d8574a" });
 *   town.box({ x: 3, z: 6, width: 0.6, height: 0.6, length: 0.6, color: "#c98d4f" });
 *   stage.scene.add(town.mesh());
 *   const car = createCar({ object, solids: town.solids });   // or world.box(solid) for a walker
 *
 * Meters, y up, `y` is the lower side. `turn` 0 looks to +z. `solid: true` also puts the shape into `solids`.
 */
export function createShapes() {
  const parts = [], solids = [], spot = new THREE.Matrix4(), tint = new THREE.Color();
  function put(geometry, color, { x = 0, y = 0, z = 0, turn = 0 }) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry, colors = new Float32Array(flat.attributes.position.count * 3);
    tint.set(color);
    for (let at = 0; at < colors.length; at += 3) tint.toArray(colors, at);
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    flat.deleteAttribute("uv");
    parts.push(flat.applyMatrix4(spot.makeRotationY(turn).setPosition(x, y, z)));
  }
  /** A place given in front of and beside another one, turned with it. */
  const beside = ({ x = 0, y = 0, z = 0, turn = 0 }, right, up, front) => ({
    x: x + right * Math.cos(turn) + front * Math.sin(turn), y: y + up, z: z - right * Math.sin(turn) + front * Math.cos(turn), turn,
  });

  const shapes = {
    solids,
    box({ width = 1, height = 1, length = 1, color = "#ccc", solid = false, ...at }) {
      put(new THREE.BoxGeometry(width, height, length).translate(0, height / 2, 0), color, at);
      if (solid) solids.push({ x: at.x ?? 0, y: at.y ?? 0, z: at.z ?? 0, turn: at.turn ?? 0, width, height, length });
    },
    post({ radius = 0.1, top = radius, height = 1, color = "#888", solid = false, ...at }) {
      put(new THREE.CylinderGeometry(top, radius, height, 12).translate(0, height / 2, 0), color, at);
      if (solid) solids.push({ x: at.x ?? 0, y: at.y ?? 0, z: at.z ?? 0, radius, height });
    },
    /** A flat rectangle on the ground: square, path, field. Give what lies on top a little more `y`, or the two flicker. */
    patch({ width = 1, length = 1, color = "#ccc", y = 0.01, ...at }) {
      put(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2), color, { ...at, y });
    },
    /** A road through points [x, z], with round corners, a sidewalk and a line in the middle. */
    road(points, { width = 8, color = "#626877", edge = "#d9d4c7", line = "#f4f1e8", walk = 1.8, y = 0.02 } = {}) {
      const strip = (wide, tone, height) => points.forEach(([x, z], index) => {
        put(new THREE.CircleGeometry(wide / 2, 24).rotateX(-Math.PI / 2), tone, { x, z, y: height + 0.001 });
        const next = points[index + 1];
        if (!next) return;
        const long = Math.hypot(next[0] - x, next[1] - z);
        put(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), tone, { x: (x + next[0]) / 2, z: (z + next[1]) / 2, y: height, turn: Math.atan2(next[0] - x, next[1] - z) });
      });
      if (walk) strip(width + 2 * walk, edge, y);
      strip(width, color, y + 0.02);
      if (!line) return;
      points.slice(1).forEach(([x, z], index) => {
        const [fromX, fromZ] = points[index], long = Math.hypot(x - fromX, z - fromZ), turn = Math.atan2(x - fromX, z - fromZ);
        for (let at = width; at < long - width; at += 4) {
          put(new THREE.PlaneGeometry(0.22, 2).rotateX(-Math.PI / 2), line, { x: fromX + Math.sin(turn) * at, z: fromZ + Math.cos(turn) * at, y: y + 0.04, turn });
        }
      });
    },
    /** An ordinary house with a pitched roof, windows, and a door that looks to +z (or where `turn` points). It is solid. */
    house({ width = 8, length = 7, floors = 1, wall = "#ffd9a0", roof = "#d8574a", trim = "#ffffff", glass = "#6fb6d9", ...at }) {
      const tall = 0.3 + floors * 3, rise = length * 0.36, slope = Math.atan2(rise, length / 2), side = Math.hypot(rise, length / 2) + 0.5;
      const part = (geometry, color, right, up, front) => put(geometry, color, beside(at, right, up, front));
      part(new THREE.BoxGeometry(width, tall, length).translate(0, tall / 2, 0), wall, 0, 0, 0);
      const gable = new THREE.Shape([new THREE.Vector2(-length / 2, 0), new THREE.Vector2(length / 2, 0), new THREE.Vector2(0, rise)]);
      part(new THREE.ExtrudeGeometry(gable, { depth: width, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-width / 2, 0, 0), wall, 0, tall, 0);
      for (const way of [-1, 1]) {
        part(new THREE.BoxGeometry(width + 0.8, 0.22, side).translate(0, 0.11, way * (side / 2 - 0.1)).rotateX(way * slope), roof, 0, tall + rise, 0);
      }
      part(new THREE.BoxGeometry(0.8, 1.7, 0.8), "#a9674f", width * 0.28, tall + rise * 0.75, -length * 0.16);
      const front = length / 2, window = (right, up, z) => {
        part(new THREE.BoxGeometry(1.5, 1.4, 0.1), trim, right, up, z);
        part(new THREE.BoxGeometry(1.24, 1.14, 0.14), glass, right, up, z);
        part(new THREE.BoxGeometry(0.08, 1.14, 0.18), trim, right, up, z);
      };
      for (let floor = 0; floor < floors; floor += 1) {
        for (const right of [-0.31, 0.31]) for (const z of [front, -front]) window(right * width, 1.95 + floor * 3, z);
        if (floor) window(0, 1.95 + floor * 3, front);
      }
      part(new THREE.BoxGeometry(1.5, 2.5, 0.1), trim, 0, 1.25, front);
      part(new THREE.BoxGeometry(1.16, 2.24, 0.14), roof, 0, 1.12, front);
      part(new THREE.BoxGeometry(2, 0.2, 1), "#c8c2b4", 0, 0.1, front + 0.5);
      solids.push({ x: at.x ?? 0, y: at.y ?? 0, z: at.z ?? 0, turn: at.turn ?? 0, width, height: tall + rise, length });
    },
    /** Everything so far as one mesh. */
    mesh({ roughness = 0.9, shadows = true } = {}) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness }));
      mesh.castShadow = mesh.receiveShadow = shadows;
      return mesh;
    },
  };
  return shapes;
}
```

## `src/kit/input.js`

```js
const KEYS = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "jump", ShiftLeft: "run", ShiftRight: "run", KeyE: "action", Enter: "action",
};

/**
 * Keyboard, mouse, gamepad and touch as one thing.
 *
 *   const input = createInput(stage.canvas);
 *   input.x, input.y            // -1 to 1: right and forward
 *   input.takeLook()            // how far the view was dragged since the last call, in radians: { x, y }
 *   input.held("jump")          // is down now
 *   input.pressed("action")     // true once for each press
 *
 * On a touch screen the left half is a joystick that appears under the thumb, the right half turns the view, and each name in
 * `buttons` gets a round button. `stick: "anywhere"` makes the whole screen the joystick, for driving games, whose camera turns by itself.
 * Call input.update() once per step, before reading it.
 */
export function createInput(canvas, { buttons = [], stick: area = "left", lookSpeed = 0.005 } = {}) {
  const down = new Set(), fresh = new Map(), look = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, pad = { x: 0, y: 0 }, padDown = new Set();
  const state = { x: 0, y: 0, touch: matchMedia("(pointer: coarse)").matches };
  const listeners = new AbortController(), { signal } = listeners;
  // A press counts for a tenth of a second, so a jump pressed just before landing still happens and an old one does not.
  const press = name => { if (!down.has(name)) fresh.set(name, 6); down.add(name); };

  addEventListener("keydown", event => {
    const name = KEYS[event.code];
    // Typing in a field, shortcuts such as Ctrl+S, and Space or Enter on a button are not for the game. Other keys are, also when the
    // sound button was pressed last and still has the focus.
    const field = event.target.closest?.("input, textarea, select"), pressing = event.target.closest?.("button") && ["Space", "Enter"].includes(event.code);
    if (!name || field || pressing || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) press(name);
  }, { signal });
  addEventListener("keyup", event => { down.delete(KEYS[event.code]); }, { signal });
  addEventListener("blur", () => down.clear(), { signal });

  const ring = document.createElement("div"), knob = document.createElement("div");
  ring.style.cssText = "position:fixed;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:#0003;border:2px solid #fff8;pointer-events:none;display:none;z-index:5";
  knob.style.cssText = "position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#fffc";
  ring.append(knob);
  document.body.append(ring);
  const fingers = new Map();
  canvas.addEventListener("pointerdown", event => {
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    const left = event.pointerType === "touch" && (area === "anywhere" || event.clientX < innerWidth / 2) && ![...fingers.values()].some(finger => finger.left);
    if (event.pointerType === "touch") state.touch = true;
    fingers.set(event.pointerId, { left, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    if (left) Object.assign(ring.style, { display: "block", left: `${event.clientX}px`, top: `${event.clientY}px` });
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    if (finger.left) {
      const dx = event.clientX - finger.startX, dy = event.clientY - finger.startY, far = Math.max(1, Math.hypot(dx, dy) / 48);
      stick.x = dx / far / 48;
      stick.y = -dy / far / 48;
      knob.style.transform = `translate(${dx / far}px, ${dy / far}px)`;
    } else {
      look.x += (event.clientX - finger.x) * lookSpeed;
      look.y += (event.clientY - finger.y) * lookSpeed;
    }
    finger.x = event.clientX;
    finger.y = event.clientY;
  }, { signal });
  const lift = event => {
    if (fingers.get(event.pointerId)?.left) {
      stick.x = stick.y = 0;
      ring.style.display = "none";
      knob.style.transform = "";
    }
    fingers.delete(event.pointerId);
  };
  for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, lift, { signal });

  const row = document.createElement("div");
  row.style.cssText = "position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom));display:none;gap:14px;z-index:6";
  for (const name of buttons) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name[0].toUpperCase() + name.slice(1);
    button.style.cssText = "width:76px;height:76px;border-radius:50%;border:2px solid #fff8;background:#0005;color:#fff;font:600 14px system-ui;touch-action:none;user-select:none;-webkit-user-select:none";
    button.addEventListener("pointerdown", event => { event.preventDefault(); button.setPointerCapture(event.pointerId); press(name); }, { signal });
    for (const end of ["pointerup", "pointercancel"]) button.addEventListener(end, () => down.delete(name), { signal });
    row.append(button);
  }
  document.body.append(row);

  return Object.assign(state, {
    update() {
      for (const [name, steps] of fresh) steps > 0 ? fresh.set(name, steps - 1) : fresh.delete(name);
      const gamepad = [...(navigator.getGamepads?.() ?? [])].find(Boolean), axis = value => (Math.abs(value ?? 0) > 0.16 ? value : 0);
      pad.x = axis(gamepad?.axes[0]);
      pad.y = -axis(gamepad?.axes[1]);
      look.x += axis(gamepad?.axes[2]) * 0.05;
      look.y += axis(gamepad?.axes[3]) * 0.03;
      for (const [index, name] of [[0, "jump"], [2, "action"], [7, "run"]]) {
        const on = Boolean(gamepad?.buttons[index]?.pressed);
        if (on && !padDown.has(name)) { padDown.add(name); press(name); }
        if (!on && padDown.delete(name)) down.delete(name);
      }
      const x = (down.has("right") ? 1 : 0) - (down.has("left") ? 1 : 0) + stick.x + pad.x;
      const y = (down.has("up") ? 1 : 0) - (down.has("down") ? 1 : 0) + stick.y + pad.y;
      // Two keys together must not be faster than one.
      const far = Math.max(1, Math.hypot(x, y));
      state.x = x / far;
      state.y = y / far;
      row.style.display = state.touch && buttons.length ? "flex" : "none";
    },
    held: name => down.has(name),
    pressed: name => fresh.delete(name),
    takeLook() { const taken = { ...look }; look.x = look.y = 0; return taken; },
    dispose() { listeners.abort(); ring.remove(); row.remove(); },
  });
}
```

## `src/kit/walker.js`

```js
import * as THREE from "three";
import { Capsule } from "three/addons/math/Capsule.js";
import { Octree } from "three/addons/math/Octree.js";

/**
 * The solid world, made from simple shapes and not from detailed models: a box for a house, a cylinder for a trunk.
 *
 *   const world = createWorld();
 *   world.add(ground);                                  // any mesh: floor, stairs, ramps
 *   world.box({ x: 4, z: 2, width: 6, height: 4, length: 5 });
 *   world.post({ x: -3, z: 1, radius: 0.4 });
 *   world.build();                                      // once, after the last one
 */
export function createWorld() {
  const shapes = new THREE.Group(), tree = new Octree();
  const put = (geometry, { x, y = 0, z, turn = 0 }, height) => {
    const shape = new THREE.Mesh(geometry);
    shape.position.set(x, y + height / 2, z);
    shape.rotation.y = turn;
    shapes.add(shape);
  };
  return {
    tree,
    add(object) { shapes.add(object.clone()); },
    box: ({ width, height = 3, length, ...at }) => put(new THREE.BoxGeometry(width, height, length), at, height),
    post: ({ radius, height = 3, ...at }) => put(new THREE.CylinderGeometry(radius, radius, height, 12), at, height),
    build() { shapes.updateMatrixWorld(true); tree.clear().fromGraphNode(shapes); },
  };
}

/**
 * A figure that walks, runs, jumps, climbs ramps and slides along walls. Call `walker.step(dt, input, view.angle)` in stage.onStep, with
 * the angle of followCamera or highCamera, so that "forward" is away from the viewer.
 *
 * - `fullJump: true` makes every jump a high one. Otherwise a tap jumps about half as high as a held key, and on a phone people tap.
 * - `floors` are things that move and carry it: { x, y, z, radius } or { x, y, z, width, length }, `y` being the upper side. Move them before
 *   walker.step and say how far in this step: `dx`, `dz`.
 * - Who falls `depth` meters below the last safe place comes back there, and `onFall` is called, to take a life.
 */
export function createWalker({
  world, object, x = 0, y = 0, z = 0, facing = Math.PI, height = 1.7, radius = 0.35, speed = 4.5, run = 7.5, jump = 6, gravity = 18,
  fullJump = false, floors = [], depth = 12, onFall = () => {},
}) {
  const body = new Capsule(new THREE.Vector3(), new THREE.Vector3(0, height - 2 * radius, 0), radius);
  const velocity = new THREE.Vector3(), feet = new THREE.Vector3(), safe = new THREE.Vector3(x, y, z), push = new THREE.Vector3();
  let onGround = false, sinceGround = 0, stride = 0, sinceSafe = 0;
  const place = point => body.set(point.clone().setY(point.y + radius), point.clone().setY(point.y + height - radius), radius);
  place(safe);

  function collide() {
    const hit = world.tree.capsuleIntersect(body);
    if (!hit) return;
    // Steeper than about 50 degrees is a wall.
    if (hit.normal.y > 0.64) onGround = true;
    velocity.addScaledVector(hit.normal, -Math.min(0, hit.normal.dot(velocity)));
    if (hit.depth > 1e-5) body.translate(push.copy(hit.normal).multiplyScalar(hit.depth));
  }

  return {
    velocity,
    get position() { return feet.copy(body.start).setY(body.start.y - radius); },
    get onGround() { return onGround; },
    get facing() { return facing; },
    /** Puts the figure somewhere at once, for a new round or a door, and turns it: 0 looks to +z, Math.PI away from a new followCamera. */
    moveTo(point, look = facing) { velocity.set(0, 0, 0); safe.copy(point); place(point); facing = look; sinceSafe = 0; },
    step(dt, input, viewAngle = 0) {
      const goal = input.held("run") ? run : speed, sin = Math.sin(viewAngle), cos = Math.cos(viewAngle);
      const wishX = (input.x * cos - input.y * sin) * goal, wishZ = (-input.x * sin - input.y * cos) * goal;
      // Quick to start and stop on the ground, less steering in the air.
      const grip = 1 - Math.exp(-(onGround ? 14 : 4) * dt);
      velocity.x += (wishX - velocity.x) * grip;
      velocity.z += (wishZ - velocity.z) * grip;
      sinceGround = onGround ? 0 : sinceGround + dt;
      // A jump still counts just after the edge, and a short press makes a small jump.
      if (sinceGround < 0.1 && velocity.y < 0.5 && input.pressed("jump")) {
        velocity.y = jump;
        sinceGround = 1;
      }
      velocity.y -= gravity * (velocity.y > 0 && !fullJump && !input.held("jump") ? 2 : 1) * dt;
      onGround = false;
      // In small moves, so that nothing is fast enough to pass through a wall.
      const moves = Math.max(1, Math.ceil((velocity.length() * dt) / (radius * 0.5)));
      for (let move = 0; move < moves; move += 1) {
        body.translate(push.copy(velocity).multiplyScalar(dt / moves));
        collide();
      }
      for (const floor of floors) {
        const at = this.position, right = Math.abs(at.x - floor.x), ahead = Math.abs(at.z - floor.z);
        const over = floor.radius ? Math.hypot(right, ahead) <= floor.radius : right <= floor.width / 2 && ahead <= floor.length / 2;
        if (!over || velocity.y > 0 || at.y > floor.y + 0.03 || at.y < floor.y - 0.45) continue;
        body.translate(push.set(floor.dx ?? 0, floor.y - at.y, floor.dz ?? 0));
        velocity.y = 0;
        onGround = true;
        // No safe place: it is somewhere else a moment later.
        sinceSafe = 0;
      }
      if (onGround && (sinceSafe += dt) > 0.6) { safe.copy(this.position); sinceSafe = 0; }
      if (body.start.y < safe.y - depth) {
        this.moveTo(safe.clone().setY(safe.y + 0.05));
        onFall();
      }

      const pace = Math.hypot(velocity.x, velocity.z);
      if (pace > 0.4) {
        const turn = Math.atan2(velocity.x, velocity.z) - facing;
        facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
      }
      if (!object) return;
      object.position.copy(this.position);
      object.rotation.y = facing;
      // Free models are mostly static files. A hop and a sway, as if a hand moved a toy, look alive without a skeleton.
      if (!object.userData.animations?.length) {
        stride = onGround && pace > 0.4 ? stride + dt * (6 + pace) : 0;
        object.position.y += Math.abs(Math.sin(stride)) * 0.09 * Math.min(1, pace / speed);
        object.rotation.z = Math.sin(stride) * 0.07;
      }
    },
  };
}
```

## `src/kit/car.js`

```js
import * as THREE from "three";

const FRONT = /wheel.*front|front.*wheel/i, WHEEL = /wheel/i;

/**
 * An arcade car, truck, kart or tractor: quick to steer, slides a little, never rolls over. The model must face +z.
 * Parts whose name holds "wheel" turn, and those with "front" also steer (Kenney's vehicles have such parts).
 *
 *   const car = createCar({ object, maxSpeed: 20 });
 *   car.step(dt, input);   // in stage.onStep
 *
 * `solids` stop it: circles { x, z, radius } and boxes { x, z, width, length, turn }, such as createShapes().solids. `limit` keeps it in a
 * round field (a radius) or in a rectangle ({ width, length } around the middle).
 */
export function createCar({ object, x = 0, z = 0, heading = 0, maxSpeed = 20, power = 14, brake = 30, reverse = 6, steering = 2.3, grip = 7, solids = [], limit = Infinity, radius }) {
  const position = new THREE.Vector3(x, 0, z), velocity = new THREE.Vector3(), front = new THREE.Vector3(), side = new THREE.Vector3();
  const wheels = [];
  object.traverse(node => { if (WHEEL.test(node.name)) { node.rotation.order = "YXZ"; wheels.push({ node, steers: FRONT.test(node.name) }); } });
  object.updateMatrixWorld(true);
  const tire = wheels.length ? new THREE.Box3().setFromObject(wheels[0].node).getSize(new THREE.Vector3()).y / 2 : 0.35;
  const wide = object.userData.size?.x ?? 1.6, long = object.userData.size?.z ?? 3, own = radius ?? Math.min(wide, long) * 0.55;
  // A long vehicle touches with a circle at its front and one at its back.
  const reach = Math.max(0, long / 2 - own), ends = reach > own * 0.4 ? [reach, -reach] : [0];
  let speed = 0, steer = 0, rolled = 0, bump = 0;

  /** Pushes the car out of what it touches: the way out (nx, nz) and how far. */
  function hit(nx, nz, depth) {
    position.x += nx * depth;
    position.z += nz * depth;
    const into = velocity.x * nx + velocity.z * nz;
    if (into >= 0) return;
    velocity.x -= nx * into * 1.3;
    velocity.z -= nz * into * 1.3;
    bump = Math.max(bump, Math.min(1, -into / maxSpeed));
  }
  function collide(end) {
    const x = () => position.x + front.x * end, z = () => position.z + front.z * end;
    for (const solid of solids) {
      // What hangs higher than a car, such as a bridge, does not stop it.
      if (solid.y > 2.2) continue;
      const dx = x() - solid.x, dz = z() - solid.z;
      if (solid.radius) {
        const apart = Math.hypot(dx, dz) || 1e-6, touch = own + solid.radius;
        if (apart < touch) hit(dx / apart, dz / apart, touch - apart);
        continue;
      }
      // In the box's own directions: the nearest point of the box, and how far it is away.
      const cos = Math.cos(solid.turn ?? 0), sin = Math.sin(solid.turn ?? 0), right = dx * cos - dz * sin, ahead = dx * sin + dz * cos;
      const halfX = solid.width / 2, halfZ = solid.length / 2;
      let nx = right - THREE.MathUtils.clamp(right, -halfX, halfX), nz = ahead - THREE.MathUtils.clamp(ahead, -halfZ, halfZ), depth;
      const apart = Math.hypot(nx, nz);
      if (apart >= own) continue;
      if (apart > 1e-6) { nx /= apart; nz /= apart; depth = own - apart; } else {
        const outX = halfX - Math.abs(right), outZ = halfZ - Math.abs(ahead);
        nx = outX < outZ ? Math.sign(right) || 1 : 0;
        nz = outX < outZ ? 0 : Math.sign(ahead) || 1;
        depth = own + Math.min(outX, outZ);
      }
      hit(nx * cos + nz * sin, -nx * sin + nz * cos, depth);
    }
    if (limit.width) {
      const overX = Math.abs(x()) + own - limit.width / 2, overZ = Math.abs(z()) + own - limit.length / 2;
      if (overX > 0) hit(-Math.sign(x()), 0, overX);
      if (overZ > 0) hit(0, -Math.sign(z()), overZ);
    } else {
      const out = Math.hypot(x(), z());
      if (out + own > limit) hit(-x() / out, -z() / out, out + own - limit);
    }
  }
  function show() {
    for (const { node, steers } of wheels) node.rotation.set(rolled, steers ? -steer * 0.45 : 0, 0);
    object.position.copy(position);
    // The body leans to the outside of the curve.
    object.rotation.set(0, heading, -steer * Math.min(1, Math.abs(speed) / maxSpeed) * 0.06);
  }
  show();

  return {
    position, velocity,
    get heading() { return heading; },
    get speed() { return speed; },
    /** How hard the last hit was, from 0 to 1. Reading it sets it back, so one hit makes one sound. */
    takeBump() { const taken = bump; bump = 0; return taken; },
    /** Puts the car somewhere at once: start, new round, back on the road. */
    moveTo(newX, newZ, newHeading = 0) {
      position.set(newX, 0, newZ);
      velocity.set(0, 0, 0);
      heading = newHeading;
      speed = steer = 0;
      show();
    },
    step(dt, input) {
      front.set(Math.sin(heading), 0, Math.cos(heading));
      side.set(front.z, 0, -front.x);
      speed = velocity.dot(front);
      const slide = velocity.dot(side), wish = input.y;
      if (wish > 0) speed += (speed < 0 ? brake : power * (1 - Math.max(0, speed) / maxSpeed)) * wish * dt;
      else if (wish < 0) speed += (speed > 0.2 ? brake : speed > -reverse ? power * 0.6 : 0) * wish * dt;
      else speed *= Math.exp(-0.9 * dt);
      steer += (input.x - steer) * (1 - Math.exp(-9 * dt));
      // A standing car cannot turn, a fast one turns wider.
      const turning = Math.min(1, Math.abs(speed) / 3) * (1 - 0.45 * Math.min(1, Math.abs(speed) / maxSpeed));
      heading -= steer * steering * turning * Math.sign(speed || 1) * dt;
      velocity.copy(front).multiplyScalar(speed).addScaledVector(side, slide * Math.exp(-grip * dt));
      position.addScaledVector(velocity, dt);

      front.set(Math.sin(heading), 0, Math.cos(heading));
      for (const end of ends) collide(end);
      rolled += (speed * dt) / tire;
      show();
    },
  };
}
```

## `src/kit/cameras.js`

```js
import * as THREE from "three";

const smooth = (rate, dt) => 1 - Math.exp(-rate * dt);
/** A phone held upright shows a narrow strip, so the camera stands farther back there. */
const back = camera => (camera.aspect < 0.8 ? 1.45 : 1);

/**
 * Behind a walking figure, turned by dragging the mouse or a finger. Call `view.update(dt, walker.position, input)` in stage.onFrame and
 * give `view.angle` to walker.step. With `world` it comes closer instead of going through a wall. It does not follow below `lowest`, so that a
 * figure that falls gets small instead of taking the camera under the floor.
 */
export function followCamera(camera, { distance = 6.5, eye = 1.5, tilt = 0.35, lowest = -Infinity, world } = {}) {
  const middle = new THREE.Vector3(), arm = new THREE.Vector3(), ray = new THREE.Ray();
  let away = distance, first = true;
  return {
    angle: 0, tilt,
    /** Turns the view behind a figure that looks to `facing`, for a start or a new life. */
    behind(facing) { this.angle = facing + Math.PI; this.tilt = tilt; first = true; },
    update(dt, target, input) {
      const { x, y } = input.takeLook();
      this.angle -= x;
      this.tilt = THREE.MathUtils.clamp(this.tilt + y, -0.2, 1.3);
      arm.set(target.x, Math.max(target.y, lowest) + eye, target.z);
      // After a door or a new life it stands at the new place at once.
      if (first || middle.distanceTo(arm) > 5) { middle.copy(arm); away = distance * back(camera); first = false; }
      middle.lerp(arm, smooth(16, dt));
      arm.set(Math.sin(this.angle) * Math.cos(this.tilt), Math.sin(this.tilt), Math.cos(this.angle) * Math.cos(this.tilt));
      const wish = distance * back(camera);
      let free = wish;
      if (world) {
        ray.set(middle, arm);
        const hit = world.tree.rayIntersect(ray);
        if (hit) free = Math.max(0.8, Math.min(wish, hit.distance - 0.3));
      }
      // In at once, out slowly.
      away = free < away ? free : away + (free - away) * smooth(3, dt);
      camera.position.copy(middle).addScaledVector(arm, away);
      camera.lookAt(middle);
    },
  };
}

/**
 * Behind a car. It swings a little in curves and opens up with speed, which makes the speed felt. With `world` (createWorld, for example one
 * box for each of the car's solids) it comes closer instead of standing in a house.
 */
export function chaseCamera(camera, { distance = 8, height = 3.6, look = 1.2, widen = 14, world } = {}) {
  const spot = new THREE.Vector3(), aim = new THREE.Vector3(), ray = new THREE.Ray(), opening = camera.fov;
  let angle = null, share = 1;
  return {
    update(dt, car, maxSpeed = 20) {
      const behind = car.heading + Math.PI;
      angle = angle === null ? behind : angle + Math.atan2(Math.sin(behind - angle), Math.cos(behind - angle)) * smooth(4.5, dt);
      const pace = Math.min(1, Math.abs(car.speed) / maxSpeed);
      spot.set(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar((distance + pace * 1.5) * back(camera)).add(car.position);
      spot.y = (height + pace * 0.4) * back(camera);
      aim.copy(car.position).setY(look);
      if (world) {
        const far = spot.distanceTo(aim), hit = world.tree.rayIntersect(ray.set(aim, spot.clone().sub(aim).normalize()));
        const free = hit && hit.distance < far ? Math.max(0.25, (hit.distance - 0.4) / far) : 1;
        share = free < share ? free : share + (free - share) * smooth(3, dt);
      }
      camera.position.lerpVectors(aim, spot, share);
      camera.lookAt(aim);
      camera.fov += (opening + pace * widen - camera.fov) * smooth(4, dt);
      camera.updateProjectionMatrix();
    },
  };
}

/** From above at an angle, for strategy, puzzles and top-down action. Follows the target without turning. */
export function highCamera(camera, { distance = 22, tilt = 0.95, angle = Math.PI / 4 } = {}) {
  const middle = new THREE.Vector3(), arm = new THREE.Vector3(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt));
  let first = true;
  return {
    angle,
    update(dt, target) {
      middle.lerp(target, first ? 1 : smooth(6, dt));
      first = false;
      camera.position.copy(middle).addScaledVector(arm, distance * back(camera));
      camera.lookAt(middle);
    },
  };
}
```

## `src/kit/feel.js`

```js
import * as THREE from "three";

// [wave, from Hz, to Hz, seconds, loudness] for each tone, played one after another.
const SOUNDS = {
  pickup: [["sine", 660, 660, 0.07, 0.25], ["sine", 990, 990, 0.14, 0.25]],
  jump: [["triangle", 260, 520, 0.16, 0.22]],
  hit: [["square", 160, 50, 0.16, 0.18]],
  step: [["triangle", 110, 70, 0.05, 0.12]],
  tick: [["sine", 880, 880, 0.05, 0.15]],
  win: [["triangle", 523, 523, 0.12, 0.25], ["triangle", 659, 659, 0.12, 0.25], ["triangle", 784, 784, 0.12, 0.25], ["triangle", 1047, 1047, 0.4, 0.25]],
  lose: [["triangle", 392, 392, 0.18, 0.22], ["triangle", 330, 330, 0.18, 0.22], ["triangle", 262, 247, 0.5, 0.22]],
};

/** Small sounds without files. Browsers allow sound only after a key or a touch, so call `sound.wake()` from the start button. */
export function createSound({ volume = 0.6 } = {}) {
  let context, output, muted = false;
  return {
    wake() {
      context ??= new AudioContext();
      if (!output) {
        output = context.createGain();
        output.gain.value = muted ? 0 : volume;
        output.connect(context.destination);
      }
      void context.resume();
    },
    get muted() { return muted; },
    mute(value = !muted) { muted = value; if (output) output.gain.value = muted ? 0 : volume; },
    /** `pitch` above 1 is higher. Raise it with every catch in a row, or vary it a little so that nothing sounds twice the same. */
    play(name, { pitch = 1, loud = 1 } = {}) {
      if (!context || muted) return;
      let at = context.currentTime;
      for (const [wave, from, to, seconds, level] of SOUNDS[name] ?? []) {
        const tone = context.createOscillator(), gain = context.createGain();
        tone.type = wave;
        tone.frequency.setValueAtTime(from * pitch, at);
        tone.frequency.exponentialRampToValueAtTime(to * pitch, at + seconds);
        gain.gain.setValueAtTime(level * loud, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
        tone.connect(gain).connect(output);
        tone.start(at);
        tone.stop(at + seconds);
        at += seconds * 0.85;
      }
    },
  };
}

/** Little cubes that fly up, fall and shrink: dust, sparks, confetti. One draw call for all of them. */
export function createBursts(scene, { most = 240, size = 0.16 } = {}) {
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshStandardMaterial({ roughness: 0.7 }), most);
  const parts = Array.from({ length: most }, () => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), left: 0, life: 1 }));
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  let next = 0;
  cubes.frustumCulled = false;
  for (let index = 0; index < most; index += 1) {
    cubes.setMatrixAt(index, matrix.makeScale(0, 0, 0));
    cubes.setColorAt(index, color.set("#fff"));
  }
  scene.add(cubes);
  return {
    burst(point, { count = 14, colors = ["#fff"], speed = 4, life = 0.7 } = {}) {
      for (let made = 0; made < count; made += 1) {
        const part = parts[next], angle = Math.random() * Math.PI * 2, wide = Math.random() * speed * 0.6;
        part.at.copy(point);
        part.way.set(Math.cos(angle) * wide, speed * (0.5 + Math.random() * 0.6), Math.sin(angle) * wide);
        part.left = part.life = life * (0.7 + Math.random() * 0.6);
        cubes.setColorAt(next, color.set(colors[made % colors.length]));
        next = (next + 1) % most;
      }
      cubes.instanceColor.needsUpdate = true;
    },
    update(dt) {
      parts.forEach((part, index) => {
        if (part.left <= 0) return;
        part.left -= dt;
        part.way.y -= 12 * dt;
        part.at.addScaledVector(part.way, dt);
        const scale = Math.max(0, part.left / part.life);
        matrix.makeRotationY(part.left * 9).scale(new THREE.Vector3(scale, scale, scale)).setPosition(part.at);
        cubes.setMatrixAt(index, matrix);
      });
      cubes.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Shakes the picture after a hit. Call `shake.apply(dt)` after the camera has been placed. Off for people who asked for less motion. */
export function createShake(camera) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let force = 0, time = 0;
  return {
    add(amount) { if (!calm) force = Math.min(1, force + amount); },
    apply(dt) {
      if (force <= 0.001) return;
      time += dt;
      const size = force * force * 0.35;
      camera.position.x += Math.sin(time * 61) * size;
      camera.position.y += Math.sin(time * 47 + 1) * size;
      force *= Math.exp(-6 * dt);
    },
  };
}
```

## `src/kit/hud.js`

```js
const STYLE = `
.hud{position:fixed;inset:0;pointer-events:none;color:#fff;font:600 17px/1.35 system-ui,sans-serif;text-shadow:0 1px 3px #0009;z-index:8}
.hud-bar{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(16px,env(safe-area-inset-left));right:max(16px,env(safe-area-inset-right));display:flex;gap:20px;align-items:center}
.hud-bar span{font-variant-numeric:tabular-nums}
.hud-bar .hud-space{flex:1}
.hud button{pointer-events:auto;cursor:pointer;border:0;border-radius:12px;padding:13px 26px;min-height:48px;font:700 18px system-ui,sans-serif;background:#ffd23f;color:#222}
.hud button:hover{background:#ffdf73}
.hud button:focus-visible{outline:3px solid #fff;outline-offset:3px}
.hud button.hud-small{padding:8px 14px;min-height:40px;font-size:15px;background:#0006;color:#fff}
.hud-note{position:absolute;top:22%;left:0;right:0;text-align:center;font-size:clamp(24px,5vw,40px);opacity:0;transition:opacity .25s}
.hud-card{position:absolute;inset:0;display:grid;place-items:safe center;overflow:auto;padding:20px;background:#0007;pointer-events:auto;text-shadow:none}
.hud-card[hidden]{display:none}
.hud-card>div{max-width:420px;background:#fff;color:#222;border-radius:20px;padding:26px 28px;text-align:center;font-weight:500}
.hud-card h1{margin:0 0 8px;font-size:30px;line-height:1.15}
.hud-card p{margin:0 0 18px;white-space:pre-line}
@media (max-height:460px){.hud-card{padding:8px}.hud-card>div{max-width:520px;padding:12px 18px;font-size:14px}.hud-card h1{font-size:22px;margin:0 0 4px}.hud-card p{margin:0 0 8px}}
`;

/**
 * Text over the game: values at the top, a short note in the middle, and a card for start, pause and end.
 *
 *   const hud = createHud({ score: "Score", time: "Time" });
 *   await hud.card({ title: "Sheep Rush", text: "Bring them home.", button: "Play" });
 *   hud.set("score", 3);
 *   hud.note("Go!");
 */
export function createHud(values, { onSound } = {}) {
  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.append(style);
  const root = document.createElement("div");
  root.className = "hud";
  root.innerHTML = '<div class="hud-bar"></div><div class="hud-note" role="status"></div><div class="hud-card" hidden><div role="dialog" aria-modal="true"><h1></h1><p></p><button type="button"></button></div></div>';
  document.body.append(root);
  const [bar, note, card] = root.children, [title, text, button] = card.firstChild.children, cells = {};
  for (const [name, label] of Object.entries(values)) {
    const cell = document.createElement("span");
    cells[name] = document.createElement("b");
    cell.append(`${label} `, cells[name]);
    bar.append(cell);
  }
  bar.append(Object.assign(document.createElement("i"), { className: "hud-space" }));
  if (onSound) {
    const sound = Object.assign(document.createElement("button"), { type: "button", className: "hud-small", textContent: "Sound on" });
    // It gives the keyboard back at once, or the next Space would press it again instead of making the player jump.
    sound.addEventListener("click", () => { sound.textContent = onSound() ? "Sound off" : "Sound on"; sound.blur(); });
    bar.append(sound);
  }
  // A key that is still held from the game must not press the button of a card that has just come.
  let pressedHere = false;
  button.addEventListener("keydown", event => { if (event.repeat) event.preventDefault(); else pressedHere = true; });
  button.addEventListener("keyup", event => { if (!pressedHere) event.preventDefault(); pressedHere = false; });
  let fading = 0;
  return {
    set(name, value) { if (cells[name].textContent !== String(value)) cells[name].textContent = value; },
    note(words, seconds = 1.4) {
      note.textContent = words;
      note.style.opacity = 1;
      clearTimeout(fading);
      fading = setTimeout(() => { note.style.opacity = 0; }, seconds * 1000);
    },
    /** Shows the card and waits until its button is pressed. */
    card(words) {
      title.textContent = words.title;
      text.textContent = words.text;
      button.textContent = words.button;
      card.hidden = button.hidden = pressedHere = false;
      button.focus({ preventScroll: true });
      return new Promise(done => button.addEventListener("click", () => { card.hidden = true; done(); }, { once: true }));
    },
    loading(share) {
      card.hidden = false;
      title.textContent = "Loading";
      text.textContent = `${Math.round(share * 100)} %`;
      button.hidden = share < 1;
    },
    fail(error) {
      card.hidden = button.hidden = false;
      title.textContent = "Something went wrong";
      text.textContent = error.message;
      button.textContent = "Reload";
      button.addEventListener("click", () => location.reload());
    },
  };
}

/** The best result, kept in the browser. Storage can be closed to a game that runs in a frame on somebody's page: then there is no record. */
export function createRecord(name, better = (now, before) => now < before) {
  const read = () => { try { return Number(localStorage.getItem(name)) || null; } catch { return null; } };
  return {
    read,
    /** Keeps a result if it is the first or a better one, and returns the best. */
    offer(result) {
      const before = read(), best = before === null || better(result, before) ? result : before;
      try { localStorage.setItem(name, best); } catch { /* no record then */ }
      return best;
    },
  };
}
```

## `src/main.js`

```js
// Sheep Rush, a complete small game: drive the tractor, push the flock into the pen before the time is up.
// Keep the parts (world, rules, picture, flow), replace what is in them. The sheep have a file of their own, flock.js.
import * as THREE from "three";
import { chaseCamera } from "./kit/cameras.js";
import { createCar } from "./kit/car.js";
import { createBursts, createShake, createSound } from "./kit/feel.js";
import { createHud, createRecord } from "./kit/hud.js";
import { createInput } from "./kit/input.js";
import { loadModel, preload, scatter, spread } from "./kit/models.js";
import { createStage } from "./kit/stage.js";
import { createFlock } from "./flock.js";

const FLOCK = 8, SECONDS = 90, FIELD = 42, SPEED = 17;
const PEN = { x: 0, z: -22, radius: 7.5, gate: 0.62 };
const inPen = (x, z, margin = 0) => Math.hypot(x - PEN.x, z - PEN.z) < PEN.radius - margin;
const file = name => `models/${name}.glb`;

const stage = createStage({ sky: "#b7e0f7", shadowRadius: 30, fog: [70, 170] });
const input = createInput(stage.canvas, { stick: "anywhere" }), sound = createSound();
const hud = createHud({ home: "In the pen", time: "Time" }, { onSound: () => (sound.mute(), sound.muted) });
const bursts = createBursts(stage.scene), shake = createShake(stage.camera), view = chaseCamera(stage.camera);
const record = createRecord("sheep-rush-best");

// ---- World -------------------------------------------------------------------------------------------------------------------
const paint = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
const flat = (radius, color, height, x = 0, z = 0) => {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), paint(color));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(x, height, z);
  disc.receiveShadow = true;
  stage.scene.add(disc);
};

function buildFence() {
  const wood = paint("#8a5a33"), posts = 34, open = PEN.gate;
  const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 1.3, 0.22), wood, posts);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 0.08), wood, (posts - 1) * 2);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), solids = [];
  // The gate looks to +z, towards the field.
  const spots = Array.from({ length: posts }, (_, index) => open + (index / (posts - 1)) * (Math.PI * 2 - 2 * open))
    .map(angle => ({ x: PEN.x + Math.sin(angle) * PEN.radius, z: PEN.z + Math.cos(angle) * PEN.radius }));
  spots.forEach(({ x, z }, index) => {
    post.setMatrixAt(index, matrix.makeTranslation(x, 0.65, z));
    solids.push({ x, z, radius: 0.45 });
    const next = spots[index + 1];
    if (!next) return;
    const long = Math.hypot(next.x - x, next.z - z);
    turn.setFromAxisAngle(up, Math.atan2(-(next.z - z), next.x - x));
    [0.5, 0.95].forEach((height, row) => rail.setMatrixAt(index * 2 + row,
      matrix.compose(new THREE.Vector3((x + next.x) / 2, height, (z + next.z) / 2), turn, new THREE.Vector3(long, 1, 1))));
  });
  for (const mesh of [post, rail]) { mesh.castShadow = mesh.receiveShadow = true; stage.scene.add(mesh); }
  return solids;
}

/** Blades of grass. On an empty lawn nobody sees how fast they drive. */
function growGrass() {
  const places = spread(420, { radius: FIELD, gap: 1, seed: 21, free: (x, z) => !inPen(x, z, -1) }), matrix = new THREE.Matrix4();
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.5, 3).translate(0, 0.25, 0), paint("#57b887"), places.length);
  places.forEach(({ x, z, turn, scale }, index) => grass.setMatrixAt(index, matrix.makeRotationY(turn).scale(new THREE.Vector3(1, scale, 1)).setPosition(x, 0, z)));
  grass.receiveShadow = true;
  stage.scene.add(grass);
}

async function buildWorld() {
  flat(190, "#6cc79a", 0);
  flat(FIELD + 1.5, "#84d8a6", 0.02);
  flat(PEN.radius + 0.4, "#d8b377", 0.04, PEN.x, PEN.z);
  growGrass();
  const solids = buildFence();
  const put = async (name, height, x, z, turn = 0, radius = 0) => {
    const model = await loadModel(file(name), { height });
    model.position.set(x, 0, z);
    model.rotation.y = turn;
    stage.scene.add(model);
    if (radius) solids.push({ x, z, radius });
  };
  const inField = spread(9, { radius: FIELD - 5, inner: 9, gap: 9, seed: 5, free: (x, z) => Math.abs(x) > 9 && Math.hypot(x - PEN.x, z - PEN.z) > 15 });
  const around = spread(170, { radius: 105, inner: FIELD + 5, gap: 4.5, seed: 9, free: (x, z) => Math.hypot(x, z + 54) > 24 });
  await Promise.all([
    put("barn", 9, -2, -56, 0), put("silo", 11, 10, -55), put("windmill", 13, -20, -54, 0.5),
    put("farmer", 1.8, PEN.x + 5.5, PEN.z + 9, -0.4, 0.6),
    scatter(file("oak"), inField, { height: 5 }).then(trees => stage.scene.add(trees)),
    scatter(file("oak"), around.filter((_, index) => index % 2), { height: 6 }).then(trees => stage.scene.add(trees)),
    scatter(file("pine"), around.filter((_, index) => index % 2 === 0), { height: 7.5 }).then(trees => stage.scene.add(trees)),
  ]);
  inField.forEach(({ x, z }) => solids.push({ x, z, radius: 0.7 }));
  return solids;
}

// ---- Rules and flow ----------------------------------------------------------------------------------------------------------
const game = { ready: false, phase: "loading", home: 0, left: SECONDS };
// check.mjs reads this to see that the game runs and that the player moves.
window.__game = game;

async function main() {
  await preload(["tractor", "sheep", "barn", "silo", "windmill", "farmer", "oak", "pine"].map(file), share => hud.loading(share));
  const solids = await buildWorld();
  const sheep = await Promise.all(Array.from({ length: FLOCK }, () => loadModel(file("sheep"), { length: 1.5 })));
  stage.scene.add(...sheep);
  const { flock, arrived, reset, step: stepFlock } = createFlock(sheep, { pen: PEN, field: FIELD, solids });
  const object = await loadModel(file("tractor"), { length: 3.4 });
  stage.scene.add(object);
  const car = createCar({ object, maxSpeed: SPEED, solids, limit: FIELD });
  Object.assign(game, { player: car.position, end: won => void end(won) });

  function begin() {
    reset();
    car.moveTo(0, 30, Math.PI);
    Object.assign(game, { phase: "play", home: 0, left: SECONDS });
    hud.set("home", `0 of ${FLOCK}`);
    hud.note("Bring them home!");
  }
  async function end(won) {
    game.phase = "end";
    sound.play(won ? "win" : "lose");
    const took = Math.ceil(SECONDS - game.left);
    await hud.card(won
      ? { title: "All home!", text: `You needed ${took} seconds.\nBest so far: ${record.offer(took)} seconds.`, button: "Play again" }
      : { title: "Time is up", text: `${game.home} of ${FLOCK} sheep are in the pen.`, button: "Try again" });
    begin();
  }

  stage.onStep(dt => {
    input.update();
    if (game.phase !== "play") { stepFlock(dt, { position: { x: 999, z: 999 } }); return; }
    car.step(dt, input);
    stepFlock(dt, car);
    const bump = car.takeBump();
    if (bump > 0.12) { sound.play("hit", { loud: bump * 2 }); shake.add(bump); }
    for (const sheep of flock) {
      if (!arrived(sheep)) continue;
      game.home += 1;
      hud.set("home", `${game.home} of ${FLOCK}`);
      sound.play("pickup", { pitch: 1 + game.home * 0.06 });
      bursts.burst({ x: sheep.x, y: 1, z: sheep.z }, { colors: ["#fff", "#ffe27a", "#ff9ec4"] });
    }
    const before = Math.ceil(game.left);
    game.left = Math.max(0, game.left - dt);
    if (Math.ceil(game.left) !== before && game.left < 10) sound.play("tick");
    hud.set("time", Math.ceil(game.left));
    if (game.home === FLOCK) void end(true);
    else if (!game.left) void end(false);
  });
  // ---- Picture ----
  stage.onFrame(dt => {
    view.update(dt, car, SPEED);
    stage.focus(car.position);
    bursts.update(dt);
    if (game.phase === "play" && Math.abs(car.speed) > 9 && Math.random() < dt * 9) {
      bursts.burst({ x: car.position.x, y: 0.2, z: car.position.z }, { count: 2, colors: ["#b98f5a", "#9ccf6c"], speed: 2, life: 0.45 });
    }
    shake.apply(dt);
  });

  reset();
  car.moveTo(0, 30, Math.PI);
  stage.start();
  game.ready = true;
  game.phase = "start";
  await hud.card({
    title: "Sheep Rush",
    text: `Drive around the flock and push all ${FLOCK} sheep into the pen. You have ${SECONDS} seconds.\n${input.touch ? "Hold your thumb down and push where you want to go." : "Arrow keys or WASD to drive."}`,
    button: "Play",
  });
  sound.wake();
  begin();
}

main().catch(error => { console.error(error); hud.fail(error); });
```

## `src/flock.js`

```js
import { seeded, spread } from "./kit/models.js";

/**
 * Sheep that graze, run from the driver, keep together and find their way in when they are near the gate. Pure rules without any drawing or
 * page, so that a test can play them a hundred times a second. `objects` are the models to move, one for each sheep.
 */
export function createFlock(objects, { pen, field, solids = [] }) {
  const inPen = (x, z, margin = 0) => Math.hypot(x - pen.x, z - pen.z) < pen.radius - margin;
  const flock = objects.map(object => ({ object, x: 0, z: 0, vx: 0, vz: 0, facing: 0, stride: 0, home: false, mood: 0, wish: null }));
  let random = seeded(3);
  return {
    flock,
    /** True for a sheep that has just come in. Call it once for each sheep and step. */
    arrived(sheep) {
      if (sheep.home || !inPen(sheep.x, sheep.z, 1.2)) return false;
      return (sheep.home = true);
    },
    reset() {
      random = seeded(3);
      const places = spread(flock.length, { radius: 15, gap: 3, seed: 12, free: (x, z) => z > -4 });
      flock.forEach((sheep, index) => Object.assign(sheep, { ...places[index], vx: 0, vz: 0, facing: places[index].turn, home: false, mood: 0, wish: null }));
    },
    step(dt, driver) {
      for (const sheep of flock) {
        // Everything that pulls or pushes a sheep adds up to the direction it wants.
        let ax = 0, az = 0, others = 0, sumX = 0, sumZ = 0, sumVx = 0, sumVz = 0;
        const dx = sheep.x - driver.position.x, dz = sheep.z - driver.position.z, near = Math.hypot(dx, dz) || 1;
        const afraid = sheep.home ? 0 : Math.max(0, 1 - near / 10);
        ax += (dx / near) * afraid * 24;
        az += (dz / near) * afraid * 24;
        for (const other of flock) {
          const ox = sheep.x - other.x, oz = sheep.z - other.z, apart = Math.hypot(ox, oz);
          if (other === sheep || other.home !== sheep.home || apart > 13 || apart < 1e-4) continue;
          if (apart < 1.7) { ax += (ox / apart) * (1.7 - apart) * 24; az += (oz / apart) * (1.7 - apart) * 24; }
          others += 1;
          sumX += other.x; sumZ += other.z; sumVx += other.vx; sumVz += other.vz;
        }
        if (others && !sheep.home) {
          // They stay together and run where the others run, the more so when they are scared. That is what makes them a flock.
          const together = 0.12 + afraid * 0.5;
          ax += (sumX / others - sheep.x) * together + (sumVx / others - sheep.vx) * 0.9;
          az += (sumZ / others - sheep.z) * together + (sumVz / others - sheep.vz) * 0.9;
        }
        if ((sheep.mood -= dt) < 0) { sheep.mood = 1 + random() * 3; sheep.wish = random() < 0.45 ? null : random() * Math.PI * 2; }
        if (sheep.wish !== null && !afraid) { ax += Math.sin(sheep.wish) * 2; az += Math.cos(sheep.wish) * 2; }
        // Near the gate they remember where home is.
        const toGate = Math.hypot(sheep.x - pen.x, sheep.z - (pen.z + pen.radius));
        if (!sheep.home && toGate < 11 && sheep.z > pen.z + 3) { ax += (pen.x - sheep.x) * 0.9; az += (pen.z - sheep.z) * 0.9; }
        if (sheep.home && !inPen(sheep.x, sheep.z, 1.5)) { ax += (pen.x - sheep.x) * 3; az += (pen.z - sheep.z) * 3; }
        const calm = Math.exp(-(afraid ? 1.5 : 2.4) * dt);
        sheep.vx = (sheep.vx + ax * dt) * calm;
        sheep.vz = (sheep.vz + az * dt) * calm;
        const pace = Math.hypot(sheep.vx, sheep.vz), most = 7.5;
        if (pace > most) { sheep.vx *= most / pace; sheep.vz *= most / pace; }
        sheep.x += sheep.vx * dt;
        sheep.z += sheep.vz * dt;
        for (const { x, z, radius } of solids) {
          const sx = sheep.x - x, sz = sheep.z - z, apart = Math.hypot(sx, sz) || 1e-6, touch = radius + 0.55;
          if (apart < touch) { sheep.x = x + (sx / apart) * touch; sheep.z = z + (sz / apart) * touch; }
        }
        const out = Math.hypot(sheep.x, sheep.z);
        if (out > field) { sheep.x *= field / out; sheep.z *= field / out; }
        if (pace > 0.25) {
          const turn = Math.atan2(sheep.vx, sheep.vz) - sheep.facing;
          sheep.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 8 * dt);
        }
        sheep.stride += dt * (3 + pace * 2.2);
        const hop = Math.min(1, pace / 3);
        sheep.object?.position.set(sheep.x, Math.abs(Math.sin(sheep.stride)) * 0.28 * hop, sheep.z);
        sheep.object?.rotation.set(Math.cos(sheep.stride) * 0.1 * hop, sheep.facing, 0);
      }
    },
  };
}
```

## `single.mjs`

```js
// node single.mjs (npm run single): writes dist/single.html, the page as ONE file, for an artifact in Claude's chat, an attachment or a double click.
// Your code and the kit stand in it as readable text, three.js comes from jsDelivr in the version of this project, and the models are inside, because an
// artifact may not fetch files. Change the source and run this again, not the file. Works for any Vite project with its models in public/models.
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { build } from "vite";

await build({ logLevel: "warn", build: { minify: false, rolldownOptions: { external: /^three(\/|$)/, output: { codeSplitting: false } } } });

const { version } = JSON.parse(await readFile(new URL("./node_modules/three/package.json", import.meta.url), "utf8")), three = `https://cdn.jsdelivr.net/npm/three@${version}/`;
const dist = new URL("./dist/", import.meta.url), text = name => readFile(new URL(name, dist), "utf8");
let page = await text("index.html");
/** Puts a file in the place of the tag that loads it. */
async function put(pattern, wrap) {
  for (const [tag, address] of [...page.matchAll(pattern)]) {
    const content = await text(address);
    page = page.replace(tag, () => wrap(content));
  }
}
await put(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/g, code => `<script type="module">\n${code.replaceAll("</script", "<\\/script").replaceAll("<!--", "<\\!--")}</script>`);
await put(/<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/g, style => `<style>\n${style}</style>`);

const names = (await readdir(dist, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile()).map(entry => entry.name);
const models = await readdir(new URL("models/", dist)).then(all => all.filter(name => name.endsWith(".glb")), () => []);
const packed = await Promise.all(models.map(async name => `"${name}": "${(await readFile(new URL(`models/${name}`, dist))).toString("base64")}"`));
const imports = JSON.stringify({ imports: { three: `${three}build/three.module.js`, "three/addons/": `${three}examples/jsm/` } });
page = page.replace(/<script/, first => `<script type="importmap">${imports}</script>\n    ${first}`);
// At the very end, so that whoever reads the page meets the code first. The program waits for it.
page = page.replace(/<\/body>/, last => `<script>\nglobalThis.__files = {\n${packed.join(",\n")}\n};\n</script>\n  ${last}`);
await writeFile(new URL("single.html", dist), page);

const { size } = await stat(new URL("single.html", dist)), missing = names.filter(name => !/\.(glb|js|css|html)$/.test(name));
console.log(`dist/single.html  ${(size / 1024 / 1024).toFixed(1)} MB, with ${models.length} models inside`);
if (names.filter(name => name.endsWith(".js")).length > 1) console.log("There is more than one script file. Update Vite to version 8, or import everything at the top instead of with import().");
if (missing.length) console.log(`Not inside, because the page loads them by itself: ${missing.join(", ")}`);
```

## `check.mjs`

```js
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
```
