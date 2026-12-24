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
