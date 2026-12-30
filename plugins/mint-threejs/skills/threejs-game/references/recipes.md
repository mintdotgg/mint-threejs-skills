# Recipes

The core of each kind, on the kit. All of it runs in `stage.onStep(dt => ...)` unless it says otherwise.

## Racing

- Track: a closed `CatmullRomCurve3` through 8 to 14 points on the ground. Draw it as a flat ribbon: for each of 300 samples take the tangent, turn it by 90 degrees, put two
  vertices at half the width. A second, wider and slightly lower ribbon in another color is the edge.
- Off the road is slow, not deadly: find the nearest sample (search only a few samples around the last one) and multiply the car's velocity by `Math.exp(-2 * dt)` when it is
  farther away than half the width.
- Laps: the sample number divided by the count is the progress. Count a lap when it goes from above 0.9 to below 0.1, and take one off for the other way round, or people
  drive backwards over the line.
- Opponents: a point that runs along the curve ahead of each car, and `input.x` is the angle to it, limited to -1 and 1. Give each its own top speed and a small sideways
  offset. Slow them a little when the player is far behind, and never let them wait.

## Driving with errands (delivery, taxi, fire engine)

- Town: `createShapes()` with one closed `road` and one or two that cross it, houses 11 m from the middle of the road with the door to it. `solids: town.solids` for the car, and the same
  boxes in a `createWorld()` for the camera. A block of 36 m by 36 m with roads of 8 m drives well at 17 m/s.
- The place to go is a ring of 4 m radius on the road with a high, half transparent pillar of the same color, which shows over the roofs. It counts when the car is inside and slower than
  8 m/s, so that people have to brake.
- An arrow above the car, or at the edge of the screen, points to it: `Math.atan2(goal.x - car.x, goal.z - car.z) - car.heading`. Without it people drive around and give up.
- Time: 45 s at the start and 8 to 10 s more for each errand keeps it tight. Offer two or three goals at once, a near one and a far one that pays more: that is the decision.
- Other cars follow the same road 2 m to the right of its middle at 6 m/s. They stop when something is within 7 m in front of them. Give each a circle in `solids` that moves along.

## Platforms

- `createWalker` with `speed: 5, jump: 8, gravity: 20, fullJump: true` reaches 1.6 m high and 4 m far. Build gaps of at most 2.5 m between edges. Without `fullJump` a tap reaches
  only half as high and 2.4 m far.
- Islands and blocks: `shapes.post({ x, y, z, radius, height, solid: true })` or `box`, and each of `shapes.solids` into the world (`solid.radius ? world.post(solid) : world.box(solid)`).
- Platforms that move: `floors: [raft]` with `raft = { x, y, z, radius }`. In each step move it, write how far into `raft.dx` and `raft.dz`, then call `walker.step`. Keep it out of `world`,
  which is built once.
- Falling: `depth: 8, onFall: () => { lives -= 1; view.behind(walker.facing); }`, and `lowest` for the camera a little under the lowest island. Checkpoints: `walker.moveTo(point, facing)`.
- A dark disc straight under the figure shows where it will land. Without it nobody hits a platform. Coins in an arc over a gap show how to jump it.

## Figures that move

`createFigure(object)` plays the motions of every model that the list of everyday objects marks with `moves`.

- **The player:** `hero.follow(walker, dt)` right after `walker.step(...)`. It stands, walks, runs, jumps and falls by itself.
- **Enemies and passers-by** have no walker. Give `follow` their own `{ velocity }`, and turn the object with `Math.atan2(velocity.x, velocity.z)`.
- **A blow:** `const seconds = orc.play("attack", { once: true })`, and let it count after about half of that time, if the other one is still in reach. After it `follow` goes on by itself.
- **Who falls:** `play("die", { stay: true })`, no more `follow`, only `step(dt)`, and take the object away after two seconds. `play("idle")` gets a player up again.
- **In a car, on a bench:** `car.add(object)`, then `play("drive")` or `play("sit")` once and `step(dt)` in every step. `names` tells all that a file has, for example `pick-up` or `emote-no`.
- **Chests, levers, mills:** `play("open", { stay: true })`, and `reset()` for a new round. For a mill `play(mill.names[0])`.
- Kenney's figures (225 KB) fit into a single file for the chat. Each has a mixer of its own and two to six draw calls, twice that with its shadow. In a crowd on a phone let the far ones step only every third time, with three times the `dt`.

## Top-down shooting

- `highCamera`. Aim with the mouse: cast a ray from the camera through the pointer onto the plane y = 0. On a phone aim at the nearest enemy.
- Shots: a fixed pool of 60 in one `InstancedMesh`, each with a position, a direction and a time left. Test the line from the last to the new position against circles, not the
  point, or fast shots pass through.
- Enemies walk towards the player and push each other apart (see the flock in `main.js`). New ones come out of sight, faster every 20 seconds. A hit: white for 0.06 s
  (`ownMaterials: true`), a burst, a sound, a push back of 1 m.

## Runner

- The figure stays near x = z = 0 and the world comes to it. Eight pieces of 20 m, and the one that is behind goes to the front with new things on it.
- Three lanes at x = -2.4, 0, 2.4. Changing takes 0.15 s. Always leave one lane free, and decide the free one first.
- Speed starts at 9 m/s and grows by 0.15 each second up to 24.

## Tower defense

- A grid of cells of 2 m and a path of cells. Things walk from cell center to cell center and turn 0.3 m before it.
- A tower takes the enemy that is farthest along the path within its reach, turns to it, shoots every so often. Show the reach as a ring while one is being placed.
- Waves as data: `[{ kind, count, gap, health, reward }]`. The next one comes with a button or after 20 seconds. Test with triple speed.

## First person

- `canvas.requestPointerLock()` from the start card. Read `event.movementX` and `movementY` on `mousemove` while it is locked, and pause when it is lost (Escape).
- `createWalker` without `object`, camera at `position.y + 1.55`. Pass the turn of the view as the angle. Limit looking up and down to 1.5 radians.
- On a phone the kit's touch works without pointer lock: left thumb walks, right thumb looks.

## Physics puzzles

- For stacks, ropes, balls and hinges use Rapier (Rapier3D WASM, `await RAPIER.init()`), not the walker. Set `world.timestep` to the `dt` of `onStep` and call
  `world.step()` once per step.
- After the step copy `body.translation()` and `body.rotation()` to the model. Never the other way round, except for a kinematic body.
- Shapes: `cuboid`, `ball`, `capsule`, `convexHull`. Heavy things on light ones shake, so keep masses within 1 to 10. `setCcdEnabled(true)` for what is small and fast.

## Can it be won?

Nobody sees that from pictures. Keep the rules free of drawing, as `src/flock.js` does, and let a small program play them: it aims at the next goal, the same `step(1 / 60, input)`
runs without a picture, and three minutes of play take a second. `input` is `{ x, y, held: name => ..., pressed: name => ... }`. Play twenty rounds with other `seeded` numbers and print how
many are won and how long they take. A simple bot should win about half of them. If it never wins, the game is broken or too hard. If it always wins early, it is too easy.

## In an existing page

Build the production bundle and upload `dist/` to the site (for example at `/game/`), and then

```html
<iframe src="/game/" title="Knight Hop, a jumping game" loading="lazy" allow="autoplay; fullscreen; gamepad" style="width: 100%; aspect-ratio: 16 / 9; border: 0"></iframe>
```

Keys reach the game after a click into it, which the start button takes care of. On phones a frame is small and the page scrolls around it: link to `/game/` with a picture and a Play button
there instead. Look at the start card in a frame of 390 by 260 pixels.

## Publish

Build the static bundle into `dist/`. itch.io: zip the content of `dist` (index.html at the top), upload it as "HTML", tick "This file will be played in the browser". GitHub Pages,
Netlify, Cloudflare Pages: publish `dist`. Configure relative base paths (`./`) in your bundler so all hosts serve assets cleanly.