---
name: threejs-game
description: 3D browser game development with three.js and WebGL - builds, extends and repairs playable JavaScript games with real 3D models, tested controls, cameras, touch input and sound. Use when someone wants a 3D game or game-like scene in the browser (driving, walking, platforms, collecting, racing, shooting, herding, tower defense, runners), also as an artifact to play in the chat, or when their three.js game shows black or wrongly sized models, jitter, falling through the floor, poor phone controls or low frame rates.
---

# Three.js game

`references/kit.md` beside this file contains a complete small starter game (Sheep Rush) built on a kit of small, tested browser modules (`stage.js`, `models.js`, `shapes.js`, `input.js`, `walker.js`, `car.js`, `cameras.js`, `feel.js`, `hud.js`). **Start from this kit, even when the game looks quite different**, so lighting, real-world sizes, controls, touch, sound, start, pause, and end states work cleanly on desktop and mobile.

**Use real CC0 3D models for what the player looks at.** They save modelling time and look cohesive. Use the `mint-free-models` connector (`search_free_3d_models`) to search over 700 human-made and museum-scanned CC0 models, inspect `previewImageUrl` or `show_free_3d_model`, and place the chosen GLB files in `public/models/`. Examples of ready low-poly slugs:

| Theme | Names, a selection |
| --- | --- |
| Pirates, sea | pirate-rowboat, survival-wooden-raft, shipwreck, pirate-gold-chest, pirate-deck-cannon, pirate-flag, shark-pirate, pirate-skeleton-character, kraken-tentacle, low-poly-curved-palm-tree |
| Medieval, fantasy | low-poly-knight-character, low-poly-medieval-king, low-poly-orc-raider, low-poly-skeleton-warrior, low-poly-fantasy-dragon, low-poly-fantasy-slime, medieval-castle-fortress, medieval-castle-gate, medieval-fantasy-inn, medieval-blacksmith-shop, medieval-market-stand, medieval-siege-catapult, fantasy-treasure-chest, survival-flaming-torch, spike-trap |
| Farm | front-loader-tractor, low-poly-red-barn, low-poly-farm-silo, low-poly-farm-windmill, low-poly-farmer-character, low-poly-woolly-sheep, low-poly-dairy-cow, low-poly-farm-pig, low-poly-white-horse |
| Vehicles | spoiler-sport-sedan, sport-hatchback, luxury-suv, open-wheel-race-car, futuristic-track-car, driver-go-kart, flatbed-delivery-van, refuse-collection-truck, steam-locomotive-train, classic-streetcar-tram, checkered-flag |
| Space | low-poly-space-astronaut, low-poly-humanoid-robot, space-racer-craft, space-speeder-craft, space-cargo-craft, spaceport-hangar, geodesic-dome, alien-tree |
| Animals, dinosaurs | low-poly-red-fox, low-poly-gray-wolf, low-poly-deer-doe, low-poly-shiba-inu, low-poly-cartoon-bumblebee, low-poly-t-rex-dinosaur, low-poly-triceratops-dinosaur, low-poly-velociraptor-dinosaur |
| Spooky | low-poly-zombie-character, low-poly-vampire-character, low-poly-ghost-character, mausoleum, wooden-graveyard-coffin, twisted-tree |
| Winter | snowman-with-top-hat, snowy-decorated-christmas-tree, christmas-reindeer-figure, gingerbread-woman-cookie, wooden-winter-sled, yeti |
| Town, food | street-traffic-light, wooden-signpost, hot-dog-stand, arcade-cabinet, burger-patty, taco, baguette, low-poly-hoodie-character, low-poly-businessman-character |
| Trees | low-poly-game-oak-tree, low-poly-round-pine-tree, low-poly-game-pine-tree, low-poly-autumn-oak-tree, low-poly-tall-palm-tree, low-poly-savanna-acacia-tree |

There is no sailing ship, ordinary house, road, rock, coin, or cloud: `shapes.js` builds houses and roads, and simple meshes in matching colors handle the rest.

## In the chat: building a single-file artifact

Artifacts run in a sandboxed iframe that can load Three.js from jsDelivr via an import map, but cannot fetch external GLB files at runtime. To build a playable artifact from `references/kit.md`:
- Keep your game code and the needed `src/kit/` modules readable inside a single HTML file with a pinned Three.js import map.
- If the user has uploaded GLB files, embed them inline as base64 entries on `globalThis.__files` (`models.js` reads them automatically without fetching). Keep embedded models under roughly 1 to 4 MB total.
- If no local GLB files are available in the chat environment, tell the user and build cleanly with `shapes.js` and matching procedural meshes while sharing direct `mint-free-models` links for local use.

## Done means

- A stranger reads one card and knows what to do.
- There is something to decide every few seconds, and a way to win, to lose and to start again without reloading.
- It plays with keys and with a thumb.
- You verify layout, visibility, controls, and both win/lose states before handoff (and say clearly what you could not check in a live browser).

## The way there

1. **Decide, in five lines, and tell the user:** what the player does all the time, the goal, what presses them (time, enemies, falling), how it ends, the camera. Ask only when you cannot choose sensibly. A small game that is finished beats a large one that is not.
2. **Set up.** For a new project, scaffold the modules from `references/kit.md` (`index.html`, `src/kit/`, `src/main.js`) with Three.js and the user's preferred bundler. Give it its own name (`title` and background color in `index.html`, `sky` in `main.js`). For an existing project, keep its structure and copy only the `src/kit/` modules you need—they depend on Three.js and nothing else. In React Three Fiber use its own canvas, loop, and loader, and reuse `walker.js`, `car.js`, `input.js`, `shapes.js`, and `feel.js`.
3. **Find the models** before you write the world, because they decide how it looks. Search with `free-3d-models` (`search_free_3d_models`), inspect `previewImageUrl` or `show_free_3d_model` (a name can promise more than the model), and save the chosen GLB files into `public/models/`.
4. **Make it playable with few things:** ground, player, goal, end. Replace what is in `src/main.js` and keep its order: world, rules, picture, flow. Give each kind of actor a file of its own, as `src/flock.js` does.
5. **Then the world, then the feel** (below).
6. **Verify and repair** visual alignment, sizes, grounding, camera sightlines, and win/lose/restart flow on desktop and narrow mobile viewports.
7. **Hand over:** how to run it, the controls, which constants at the top of `main.js` change difficulty, and who made each CC0 model.

## Kit

| File | What it gives |
| --- | --- |
| `stage.js` | `createStage({ sky, look, shadowRadius, fog })`: renderer, environment light, sun with shadows, fixed-timestep loop. Rules go in `onStep` (always 1/60 s), camera and effects in `onFrame`. `focus(point)` moves the shadows along |
| `models.js` | `loadModel(url, { height })` puts a model in its real size on the floor. `scatter(url, places, { height })` draws hundreds of copies cheaply. `spread(...)` makes places, `preload(...)` a progress bar, `seeded(n)` repeatable random numbers |
| `shapes.js` | `createShapes()` for what the library lacks: `house`, `road`, `box`, `post`, `patch`. A whole town becomes one mesh, and its `solids` fit `createCar` and `world.box` |
| `input.js` | Keys, mouse, gamepad and touch as `input.x`, `input.y`, `held("jump")`, `pressed("action")`, `takeLook()`. Pass `buttons: ["jump"]` for round buttons on phones, `stick: "anywhere"` when the camera turns by itself |
| `walker.js` | `createWorld()` holds solid boxes, posts, ramps. `createWalker({ world, object })` walks, runs, jumps, climbs ramps, slides along walls, rides moving `floors`, and recovers after a fall with coyote time |
| `car.js` | `createCar({ object, solids, limit })`: driving with slight drift. Stops at circles and turned boxes, stays in a round or square field, turns parts named "wheel" |
| `cameras.js` | `followCamera` (behind a figure, turned by dragging), `chaseCamera` (behind a car), `highCamera` (from above). The first two stay clear of walls |
| `feel.js` | `createSound()` synthesized audio without files, `createBursts(scene)`, `createShake(camera)` |
| `hud.js` | `createHud({ score: "Score" })`: values, short notes, and one card for start, pause and end. `createRecord(name)` keeps the best result |

`references/walk-example.md` is a second complete game for a figure on foot. `references/recipes.md` covers racing, delivery errands, platforms, top-down shooting, runners, tower defense, first person, physics puzzles, solvability checks, and embedding a game inside a web page.

## Rules that keep a game right

- **Sizes in meters, one real measure for each model.** Files come in any size. Person 1.7 m high, door 2.1 m, car 4.2 m long, tree 6 to 12 m high, house 6 to 9 m high.
- **Models face +z.** If one faces another way, pass `turn` to `loadModel`, not to the actor.
- **Rules in `onStep`, never in `onFrame`.** Frame-rate-dependent movement breaks across displays.
- **Solid shapes are simple.** Boxes, posts, and ramps slightly smaller than the visual mesh, never the high-poly model.
- **One style.** Low-poly models with low-poly ones, realistic with realistic. Use `look: "film"` for realistic models.
- **Repeating static objects go through `scatter`.** Ten thousand triangles in one draw call beat a hundred in fifty.
- **No allocations inside `onStep`.** Reuse vectors to avoid garbage-collection stutter.
- **Reset, do not reload.** A `begin()` function resets state cleanly.
- **Start audio on the Play click** (`sound.wake()`). Browsers block audio before user gesture.
- Credit the CC0 maker on the start card where space allows.

## Feel, cheapest first

A synthesized sound for every player action, rising in pitch on streaks. Particle bursts on collect or hit. Camera FOV widening with speed. Small camera shake on impact. Gentle hop or squash on movement for unrigged models. Brief center notes at start and in the final ten seconds. Ground landmarks (grass, stones, lines) for sense of speed. Keep the first ten seconds welcoming.

## Common visual fixes

| What you see | Why, and what to do |
| --- | --- |
| Models are black or dull | No environment lighting. `createStage` sets `scene.environment`; keep it |
| A house as small as a shoe | Missing real-world measure in `loadModel` |
| Something floats or sinks | Placed manually with raw origin. `loadModel` sets lowest point at y = 0 |
| Shadows stop a few meters away | Call `stage.focus(player.position)` in `onFrame`, or raise `shadowRadius` |
| Shadows crawl or stripe | Raise `sunlight.shadow.normalBias` slightly |
| Figure falls through the floor | Ground missing from `world.add`, or `world.build()` called too early |
| Wrong movement direction when view turns | `walker.step(dt, input, view.angle)` is missing `view.angle` |
| Works locally, 404 when hosted | Path starts with `/`. Use relative `models/barn.glb` |
| Slow on mobile | Check `stage.renderer.info.render`: stay under ~150 draw calls and ~300,000 triangles |
| Unresponsive on mobile | An overlay intercepts touches, or `touch-action` is not `none` |

## If a model does not exist

Try another common word, then a close substitute. Otherwise build it with `shapes.js` in matching colors, or ask the user for a GLB of their own. Figures in the library are static; for skeletal animation, `loadModel` preserves animation clips in `userData.animations` for an `AnimationMixer`.
