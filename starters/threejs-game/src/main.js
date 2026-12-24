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
