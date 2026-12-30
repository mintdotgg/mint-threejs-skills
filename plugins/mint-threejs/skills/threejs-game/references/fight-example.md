# Fight Example (`main.js` for a figure that fights, seen from above)

Complete `src/main.js` replacement for the starter: a knight strikes zombies, who rise from the ground, walk around the stones, strike and fall. It shows `createFigure` for the player and for a crowd, a blow that counts in the middle of its motion, and a field with a fence.

```js
// Night Watch: a third complete game, seen from above. A knight fights zombies who rise, walk, strike and fall. To try it, copy it over
// src/main.js and put these files of the list of everyday objects from our GitHub repository mintdotgg/free-low-poly-models into public/models:
// knight, zombie, crypt, gravestone (stone), dead-tree (tree), iron-fence (fence), old-street-lamp (lamp), gold-coin (coin).
import * as THREE from "three";
import { highCamera } from "./kit/cameras.js";
import { createBursts, createShake, createSound } from "./kit/feel.js";
import { createFigure } from "./kit/figure.js";
import { createHud } from "./kit/hud.js";
import { createInput } from "./kit/input.js";
import { loadModel, preload, scatter, spread } from "./kit/models.js";
import { createStage } from "./kit/stage.js";
import { createWalker, createWorld } from "./kit/walker.js";

const NIGHT = 60, HEARTS = 3, FIELD = 16, REACH = 2.1, MOST = 14;
const file = name => "models/" + (name) + ".glb";
const stage = createStage({ sky: "#26304a", sun: "#c4d3ff", sunPower: 1.9, sunFrom: [-8, 12, 6], ambient: 0.55, fog: [40, 90] });
const input = createInput(stage.canvas, { buttons: ["action"] }), sound = createSound(), bursts = createBursts(stage.scene), shake = createShake(stage.camera);
const hud = createHud({ hearts: "Hearts", coins: "Coins", time: "Dawn in" }, { onSound: () => (sound.mute(), sound.muted) });
const world = createWorld(), view = highCamera(stage.camera, { distance: 17, tilt: 0.85, angle: 0.5 });
const game = { ready: false, phase: "loading", hearts: HEARTS, coins: 0, left: NIGHT };
window.__game = game;

async function graveyard() {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#5d7a4a", roughness: 1 }));
  ground.receiveShadow = true;
  stage.scene.add(ground);
  world.box({ x: 0, y: -1, z: 0, width: 60, length: 60, height: 1 });
  // The fence is what the player sees, four long boxes are what stops them.
  for (const [x, z, width, length] of [[0, FIELD, 2 * FIELD, 0.6], [0, -FIELD, 2 * FIELD, 0.6], [FIELD, 0, 0.6, 2 * FIELD], [-FIELD, 0, 0.6, 2 * FIELD]]) world.box({ x, z, width, length, height: 4 });
  const fence = [], along = Array.from({ length: FIELD }, (_, index) => index * 2 - FIELD + 1);
  for (const at of along) fence.push({ x: at, z: FIELD }, { x: at, z: -FIELD }, { x: FIELD, z: at, turn: Math.PI / 2 }, { x: -FIELD, z: at, turn: Math.PI / 2 });
  const stones = spread(22, { radius: 14, inner: 4, gap: 3.4, seed: 7, free: (x, z) => z > -8 || Math.abs(x) > 4 }).map(place => ({ ...place, turn: place.x * 0.05 }));
  const trees = spread(26, { radius: 32, inner: 23, gap: 4, seed: 3 }), lamps = [[-6, -6], [6, -6], [-7, 8], [7, 8]];
  const crypt = await loadModel(file("crypt"), { height: 4.2 });
  crypt.position.set(0, 0, -12);
  stage.scene.add(crypt);
  world.box({ x: 0, z: -12, width: crypt.userData.size.x, length: crypt.userData.size.z, height: 4 });
  for (const all of await Promise.all([scatter(file("fence"), fence, { width: 2 }), scatter(file("stone"), stones, { height: 1 }), scatter(file("tree"), trees, { height: 6 }),
    scatter(file("lamp"), lamps.map(([x, z]) => ({ x, z })), { height: 3.4 })])) stage.scene.add(all);
  for (const { x, z } of stones) world.post({ x, z, radius: 0.45, height: 2 });
  for (const [x, z] of lamps) {
    world.post({ x, z, radius: 0.2 });
    const light = new THREE.PointLight("#ffc46b", 40, 13);
    light.position.set(x, 3, z);
    stage.scene.add(light);
  }
  world.build();
  return stones;
}

async function main() {
  await preload(["knight", "zombie", "crypt", "stone", "tree", "fence", "lamp", "coin"].map(file), share => hud.loading(share));
  const stones = await graveyard(), object = await loadModel(file("knight"), { height: 1.8 });
  const walker = createWalker({ world, object, z: 3, speed: 4.2, run: 6 }), knight = createFigure(object), toKnight = new THREE.Vector3();
  stage.scene.add(object);
  game.player = walker.position;
  const zombies = await Promise.all(Array.from({ length: MOST }, async () => {
    const body = await loadModel(file("zombie"), { height: 1.75 }), coin = await loadModel(file("coin"), { height: 0.6 });
    stage.scene.add(body, coin);
    return { object: body, coin, figure: createFigure(body), velocity: new THREE.Vector3(), phase: "away", time: 0 };
  }));
  game.zombies = zombies;
  let blow = 0, next = 0;

  function rise() {
    const zombie = zombies.find(one => one.phase === "away" && !one.coin.visible), far = stones.filter(({ x, z }) => Math.hypot(x - walker.position.x, z - walker.position.z) > 5);
    if (!zombie) return;
    const { x, z } = far[Math.floor(Math.random() * far.length)];
    zombie.object.position.set(x, -1.8, z + 0.9);
    zombie.object.visible = true;
    Object.assign(zombie, { phase: "rise", time: 0, speed: 1.4 + Math.random() * 1.2 });
    zombie.figure.reset();
    bursts.burst(zombie.object.position.clone().setY(0.1), { count: 12, colors: ["#6b4a32", "#4c3524"], speed: 3 });
  }

  function hurt() {
    game.hearts -= 1;
    shake.add(0.6);
    sound.play("hit");
    hud.set("hearts", game.hearts);
    if (game.hearts === 0) end(false);
  }

  function step(zombie, dt) {
    const { object: body, figure, velocity } = zombie, at = body.position;
    zombie.time += dt;
    velocity.set(0, 0, 0);
    toKnight.copy(walker.position).sub(at).setY(0);
    const far = toKnight.length();
    if (zombie.phase === "rise") {
      at.y = Math.min(0, zombie.time * 1.8 - 1.8);
      if (at.y === 0) zombie.phase = "walk";
    } else if (zombie.phase === "walk") {
      velocity.copy(toKnight).multiplyScalar(zombie.speed / Math.max(far, 0.1));
      // Around the stones, and not into each other.
      const push = ({ x, z }, gap) => { const dx = at.x - x, dz = at.z - z, way = Math.hypot(dx, dz); if (way > 0.01 && way < gap) { velocity.x += (dx / way) * 1.6; velocity.z += (dz / way) * 1.6; } };
      for (const stone of stones) push(stone, 0.9);
      for (const other of zombies) if (other !== zombie && other.phase === "walk") push(other.object.position, 0.9);
      at.addScaledVector(velocity, dt);
      body.rotation.y = Math.atan2(toKnight.x, toKnight.z);
      if (far < 1.25) Object.assign(zombie, { phase: "strike", time: 0, struck: false, length: figure.play("attack", { once: true, speed: 0.6 }) });
    } else if (zombie.phase === "strike") {
      if (!zombie.struck && zombie.time > zombie.length / 2) {
        zombie.struck = true;
        if (far < 1.6 && game.phase === "play") hurt();
      }
      if (zombie.time > zombie.length + 0.7) zombie.phase = "walk";
    } else if (zombie.phase === "fallen" && zombie.time > 1.5) {
      zombie.phase = "away";
      body.visible = false;
      zombie.coin.visible = true;
      zombie.coin.position.copy(at).setY(0.3);
    }
    if (zombie.phase === "fallen") figure.step(dt);
    else if (zombie.phase !== "away") figure.follow({ velocity }, dt);
  }

  function strike() {
    const facing = walker.facing;
    for (const zombie of zombies) {
      if (zombie.phase === "away" || zombie.phase === "fallen") continue;
      const dx = zombie.object.position.x - walker.position.x, dz = zombie.object.position.z - walker.position.z, turn = Math.atan2(dx, dz) - facing;
      // Everybody within reach and in the half in front.
      if (Math.hypot(dx, dz) > REACH || Math.cos(turn) < 0.1) continue;
      Object.assign(zombie, { phase: "fallen", time: 0 });
      zombie.figure.play("die", { stay: true });
      bursts.burst(zombie.object.position.clone().setY(1.1), { colors: ["#8fd14f", "#d9f2b4"] });
      sound.play("hit", { pitch: 1.6 });
      shake.add(0.25);
    }
  }

  function begin() {
    walker.moveTo(new THREE.Vector3(0, 0, 3), 0);
    knight.play("idle", { fade: 0 });
    for (const zombie of zombies) { zombie.phase = "away"; zombie.object.visible = zombie.coin.visible = false; }
    Object.assign(game, { phase: "play", hearts: HEARTS, coins: 0, left: NIGHT });
    blow = next = 0;
    hud.set("hearts", HEARTS);
    hud.set("coins", 0);
  }

  function end(won) {
    game.phase = "end";
    knight.play(won ? "cheer" : "die", { stay: !won });
    sound.play(won ? "win" : "lose");
    setTimeout(() => void hud.card({ title: won ? "The sun is up!" : "They got you", text: "You held out " + (Math.round(NIGHT - game.left)) + " seconds and found " + (game.coins) + " coins.", button: "Play again" }).then(begin), 900);
  }
  game.end = end;

  stage.onStep(dt => {
    input.update();
    for (const zombie of zombies) step(zombie, dt);
    if (game.phase !== "play") return knight.step(dt);
    walker.step(dt, input, view.angle);
    if (input.pressed("action") && blow <= 0) blow = knight.play("attack", { once: true }) / 2;
    if (blow > 0 && (blow -= dt) <= 0) strike();
    knight.follow(walker, dt);
    for (const { coin } of zombies) {
      if (!coin.visible || coin.position.distanceTo(walker.position) > 1.3) continue;
      coin.visible = false;
      hud.set("coins", game.coins += 1);
      sound.play("pickup", { pitch: 1 + game.coins * 0.04 });
    }
    game.left -= dt;
    hud.set("time", Math.max(0, Math.ceil(game.left)));
    if ((next -= dt) < 0) { next = 0.9 + 1.6 * (game.left / NIGHT); rise(); }
    if (game.left <= 0) end(true);
  });
  stage.onFrame(dt => {
    for (const { coin } of zombies) coin.rotation.y += dt * 3;
    view.update(dt, walker.position);
    shake.apply(dt);
    stage.focus(walker.position);
    bursts.update(dt);
  });

  begin();
  game.phase = "start";
  walker.step(0, input, view.angle);
  stage.start();
  game.ready = true;
  await hud.card({
    title: "Night Watch", button: "Play",
    text: "Hold out until the sun comes up.\n" + (input.touch ? "Left thumb to walk, the round button to strike." : "WASD to walk, E to strike, Shift to run.") + "\nThose who fall leave a coin.",
  });
  sound.wake();
  begin();
}

main().catch(error => { console.error(error); hud.fail(error); });
```
