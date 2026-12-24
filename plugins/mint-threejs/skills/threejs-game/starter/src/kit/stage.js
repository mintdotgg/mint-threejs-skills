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
