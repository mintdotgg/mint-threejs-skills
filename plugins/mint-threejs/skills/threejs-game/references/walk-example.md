# Walk Example (`main.js` for a figure on foot)

Complete `src/main.js` replacement for the `starters/threejs-game/` starter, demonstrating `createWorld`, `createWalker`, `createFigure`, and `followCamera`: a knight who walks, runs and jumps, and chests that open.

```js
// Chest Hunt: a second complete game, for a figure on foot instead of a car. To try it, copy it over src/main.js and put these
// files from our GitHub repository mintdotgg/free-low-poly-models into public/models: knight, who walks, runs and jumps, and
// low-poly-treasure-chest (chest), which opens, from the list of everyday objects; medieval-fantasy-inn (inn),
// medieval-blacksmith-shop (smithy), medieval-bell-tower (tower) and low-poly-round-pine-tree (pine) from the connector.
import * as THREE from "three";
import { followCamera } from "./kit/cameras.js";
import { createBursts, createSound } from "./kit/feel.js";
import { createFigure } from "./kit/figure.js";
import { createHud } from "./kit/hud.js";
import { createInput } from "./kit/input.js";
import { loadModel, preload, scatter, spread } from "./kit/models.js";
import { createStage } from "./kit/stage.js";
import { createWalker, createWorld } from "./kit/walker.js";

const file = name => "models/" + (name) + ".glb";
const stage = createStage({ sky: "#ffd9b0", sun: "#ffd9a0", sunFrom: [10, 9, 4], ambient: 0.5, fog: [50, 140] });
const input = createInput(stage.canvas, { buttons: ["jump"] }), sound = createSound(), bursts = createBursts(stage.scene);
const hud = createHud({ found: "Chests", time: "Time" }, { onSound: () => (sound.mute(), sound.muted) });
const world = createWorld(), view = followCamera(stage.camera, { world });
const game = { ready: false, phase: "loading", found: 0, seconds: 0 };
window.__game = game;

const block = (width, height, length, color, x, y, z, tilt = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, length), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  mesh.position.set(x, y, z);
  mesh.rotation.x = tilt;
  mesh.castShadow = mesh.receiveShadow = true;
  stage.scene.add(mesh);
  world.add(mesh);
};

async function house(name, height, x, z, turn) {
  const model = await loadModel(file(name), { height }), { size } = model.userData;
  model.position.set(x, 0, z);
  model.rotation.y = turn;
  stage.scene.add(model);
  // One box a little smaller than the house. Its detailed walls would cost a hundred times more to test against.
  world.box({ x, z, turn, width: size.x * 0.86, height: size.y * 0.8, length: size.z * 0.86 });
}

async function main() {
  await preload(["knight", "inn", "smithy", "tower", "chest", "pine"].map(file), share => hud.loading(share));
  block(140, 1, 140, "#9cc069", 0, -0.5, 0);
  block(4, 0.4, 9, "#b08a5b", 9, 1.05, -2, -0.28);
  block(8, 2.4, 7, "#a9a193", 9, 1.2, -9.4);
  const trees = spread(60, { radius: 48, inner: 24, gap: 4, seed: 4 });
  await Promise.all([house("inn", 8, -11, -8, 0.7), house("smithy", 6, -9, 9, 2.2), house("tower", 13, 2, -20, 0), scatter(file("pine"), trees, { height: 6 }).then(all => stage.scene.add(all))]);
  trees.forEach(({ x, z }) => world.post({ x, z, radius: 0.35 }));
  world.build();

  const spots = [[9, 2.4, -10], [-16, 0, -14], [-13, 0, 14], [7, 0, -20], [14, 0, 12]];
  const chests = await Promise.all(spots.map(async ([x, y, z]) => {
    const object = await loadModel(file("chest"), { width: 1.1 });
    object.position.set(x, y, z);
    object.rotation.y = Math.atan2(-x, 8 - z);
    stage.scene.add(object);
    return { object, lid: createFigure(object), found: false };
  }));
  const object = await loadModel(file("knight"), { height: 1.7 }), walker = createWalker({ world, object, z: 8 }), knight = createFigure(object);
  stage.scene.add(object);
  game.player = walker.position;

  function begin() {
    walker.moveTo(new THREE.Vector3(0, 0, 8), Math.PI);
    view.behind(walker.facing);
    for (const chest of chests) { chest.found = false; chest.lid.reset(); }
    Object.assign(game, { phase: "play", found: 0, seconds: 0 });
    hud.set("found", "0 of " + (chests.length));
  }

  stage.onStep(dt => {
    input.update();
    for (const chest of chests) chest.lid.step(dt);
    if (game.phase !== "play") return knight.step(dt);
    walker.step(dt, input, view.angle);
    knight.follow(walker, dt);
    game.seconds += dt;
    hud.set("time", Math.floor(game.seconds));
    for (const chest of chests) {
      if (chest.found || chest.object.position.distanceTo(walker.position) > 1.4) continue;
      chest.found = true;
      chest.lid.play("open", { stay: true });
      game.found += 1;
      hud.set("found", (game.found) + " of " + (chests.length));
      sound.play("pickup", { pitch: 1 + game.found * 0.08 });
      bursts.burst(chest.object.position, { count: 24, colors: ["#ffd23f", "#fff1a8"] });
    }
    if (game.found < chests.length) return;
    game.phase = "end";
    sound.play("win");
    knight.play("cheer");
    void hud.card({ title: "All found!", text: "It took you " + (Math.ceil(game.seconds)) + " seconds.", button: "Play again" }).then(begin);
  });
  stage.onFrame(dt => {
    view.update(dt, walker.position, input);
    stage.focus(walker.position);
    bursts.update(dt);
  });

  walker.step(0, input);
  knight.play("idle");
  stage.start();
  Object.assign(game, { ready: true, phase: "start" });
  await hud.card({
    title: "Chest Hunt", button: "Play",
    text: "Find " + (chests.length) + " chests in the village.\n" + (input.touch ? "Left thumb to walk, right thumb to look around." : "WASD to walk, drag the mouse to look around, Space to jump, Shift to run."),
  });
  sound.wake();
  begin();
}

main().catch(error => { console.error(error); hud.fail(error); });
```