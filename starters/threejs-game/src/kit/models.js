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
