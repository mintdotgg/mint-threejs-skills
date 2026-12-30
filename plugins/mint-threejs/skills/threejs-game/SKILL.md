---
name: threejs-game
description: 3D browser game development with three.js and WebGL - builds, extends and repairs JavaScript games (racing, driving, platformer, tower defense, runner, shooter, walking, collecting, herding, minigames) with real 3D models, tested controls, cameras, touch input and sound. Use when someone wants a game with a world to move around in (zombies, racing, jumping, shooting, exploring, a simulator), to play in the browser or right here in the chat, also when they do not say 3D, but not for 2D, card, board or text games; and when their three.js game shows black or wrongly sized models, jitter, falling through the floor, poor phone controls or low frame rates.
---

# Three.js game

`references/kit.md` beside this file contains a complete small starter game (Sheep Rush) built on a kit of small, tested browser modules (`stage.js`, `models.js`, `shapes.js`, `input.js`, `walker.js`, `figure.js`, `car.js`, `cameras.js`, `feel.js`, `hud.js`). **Start from this kit, even when the game looks quite different**, so lighting, real-world sizes, controls, touch, sound, start, pause, and end states work cleanly on desktop and mobile.

**Use real CC0 3D models for what the player looks at.** They save modelling time and look cohesive. There are two places, and most games need both:

- **The connector** `mint-free-models` (`search_free_3d_models`) searches over 700 human-made and museum-scanned CC0 models. Inspect `previewImageUrl` or `show_free_3d_model`.
- **The list** `../free-3d-models/references/everyday-objects.md` (it belongs to the skill `free-3d-models`) has nearly 1,300 more low-poly ones that the connector does not know: houses, street furniture, food, things to collect, and **39 people, monsters and robots that stand, walk, run, jump and fight**. Search in it for two or three words at once, do not read it whole. The files, in their real size, are in our public GitHub repository `mintdotgg/free-low-poly-models`: folder `glb`, each under its name, with a picture in `thumbs` (webp). The low-poly models of the connector are there as well, with a picture as jpg.

**`search_free_3d_models` is not there?** Look for it by name first, tools can load late. If you do not find it, the plugin's connector is still off: in the Claude apps somebody has to connect it once. Say so in one line: "To search all models and see them here, open **Plugins** in Claude, choose Three.js Games and 3D Sites, and press **Connect** under **Connectors**. It needs no account." In a company's organization an owner adds it. Do not wait for it: the list and the names in the two tables below work without it.

Place the chosen GLB files in `public/models/`. Low-poly names from the list:

| Theme | Names, a selection |
| --- | --- |
| **Figures that move** | knight, adventurer, archer, mage-light, barbarian-light, hooded-rogue-light, knight-in-armor-light, orc, old-pirate, soldier, police-officer, farmer, construction-worker, scientist, man-in-a-suit, woman-in-grey, skater-girl, zombie, vampire, skeleton, skeleton-warrior-light, ghost, purple-alien, small-robot |
| Animals that walk | cube-dog, cube-cat, cube-bunny, cube-chick, cube-pig, cube-cow, cube-lion, cube-monkey, cube-elephant (each a cube with a face and feet) |
| To collect | coin, heart, golden-star, green-crystal, jewel, iron-key, potion-bottle, closed-chest (it opens) |
| Town | house, house-with-a-garage, cottage, apartment-building, corner-shop-building, hospital, glass-skyscraper, city-bus, fire-truck, ambulance, city-taxi, bench, fire-hydrant, old-street-lamp, stop-sign, construction-cone |
| Shop, kitchen | fridge, shelf-with-cans, shopping-cart, cash-register, cheeseburger, donut, birthday-cake, milk-carton |
| Sea, sky, space | large-sailing-ship, large-pirate-ship, rowing-boat, cloud, rock, rocket-ship, flying-saucer, astronaut, moon-rover, meteor |

Low-poly slugs of the connector:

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

Roads, ground and platforms come from `shapes.js`, and so does a whole town of plain houses in one draw call.

## In the chat: building a single-file artifact

Artifacts run in a sandboxed iframe that can load Three.js from jsDelivr via an import map, but cannot fetch external GLB files at runtime, so the models have to be inside the file. To build a playable artifact from `references/kit.md`:
- Keep your game code and the needed `src/kit/` modules readable inside a single HTML file with a pinned Three.js import map.
- **Show the main thing at once.** Open the model that the game is about with `show_free_3d_model`, if the connector has it, and say in one sentence what you are going to build. The user sees it turn after a few seconds and can still say "rather the red one". Everything else comes with the game.
- **Then get the GLB files:** those that the user uploaded, or the low-poly ones from our public GitHub repository `mintdotgg/free-low-poly-models`. Its folder `glb` has the 272 low-poly models of the connector and all of the list, each under its slug. Every model in the two tables above is there, and most files are under 256 KB. Fetch only the few you need, each by its raw address, not the whole repository. The sandbox of a chat can usually reach GitHub, even where it cannot reach our website.
- **Put them into the page with a small script,** never by hand: one base64 entry for each model on `globalThis.__files`, under its file name, in a plain script tag that stands before the game's module. `models.js` looks there once, when it loads, and then fetches nothing. Take only what the game uses, roughly 1 to 4 MB in total.
- If GitHub is out of reach as well, tell the user and build cleanly with `shapes.js` and matching procedural meshes while sharing direct `mint-free-models` links for local use.

## Done means

- A stranger reads one card and knows what to do.
- There is something to decide every few seconds, and a way to win, to lose and to start again without reloading.
- It plays with keys and with a thumb.
- You verify layout, visibility, controls, and both win/lose states before handoff (and say clearly what you could not check in a live browser).

## The way there

1. **Decide, in five lines, and tell the user:** what the player does all the time, the goal, what presses them (time, enemies, falling), how it ends, the camera. Ask only when you cannot choose sensibly. A small game that is finished beats a large one that is not.
2. **Set up.** For a new project, scaffold the modules from `references/kit.md` (`index.html`, `src/kit/`, `src/main.js`) with Three.js and the user's preferred bundler. Give it its own name (`title` and background color in `index.html`, `sky` in `main.js`). For an existing project, keep its structure and copy only the `src/kit/` modules you need—they depend on Three.js and nothing else. In React Three Fiber use its own canvas, loop, and loader, and reuse `walker.js`, `figure.js`, `car.js`, `input.js`, `shapes.js`, and `feel.js`.
3. **Find the models** before you write the world, because they decide how it looks. Search with `search_free_3d_models` and in the list, inspect `previewImageUrl` or `show_free_3d_model` (a name can promise more than the model), and save the chosen GLB files into `public/models/`.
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
| `figure.js` | `createFigure(object)` plays the motions of a model that has some. `follow(walker, dt)` stands, walks, runs, jumps and falls by itself; `play("attack", { once: true })`, `play("die", { stay: true })` |
| `car.js` | `createCar({ object, solids, limit })`: driving with slight drift. Stops at circles and turned boxes, stays in a round or square field, turns parts named "wheel" |
| `cameras.js` | `followCamera` (behind a figure, turned by dragging), `chaseCamera` (behind a car), `highCamera` (from above). The first two stay clear of walls |
| `feel.js` | `createSound()` synthesized audio without files, `createBursts(scene)`, `createShake(camera)` |
| `hud.js` | `createHud({ score: "Score" })`: values, short notes, and one card for start, pause and end. `createRecord(name)` keeps the best result |

`references/walk-example.md` is a second complete game, with a knight who walks, runs and jumps. **For a game with somebody on foot start from it.** `references/fight-example.md` is a third one, from above: a knight against zombies who walk, strike and fall. `references/recipes.md` covers figures that move, racing, delivery errands, platforms, top-down shooting, runners, tower defense, first person, physics puzzles, solvability checks, and embedding a game inside a web page.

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

A synthesized sound for every player action, rising in pitch on streaks. Particle bursts on collect or hit. Camera FOV widening with speed. Small camera shake on impact. Gentle hop or squash on movement for models without motions. Brief center notes at start and in the final ten seconds. Ground landmarks (grass, stones, lines) for sense of speed. Keep the first ten seconds welcoming.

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

Try another common word in both places, then a close substitute. Otherwise build it with `shapes.js` in matching colors, or ask the user for a GLB of their own. The figures of the connector stand still and hop when they walk; those of the list that say `moves` have motions, and `createFigure` plays them. It also plays a GLB of the user's own, by the names in its `names`.
