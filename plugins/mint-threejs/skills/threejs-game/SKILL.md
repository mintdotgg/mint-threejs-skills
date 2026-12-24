---
name: threejs-game
description: Builds, extends and repairs playable three.js browser games with real 3D models, tested controls, cameras, touch input and sound. Use when someone wants a 3D game or game-like scene in the browser (driving, walking, platforms, collecting, racing, shooting, herding, tower defense, runners), also as an artifact to play in the chat, or when their three.js game shows black or wrongly sized models, jitter, falling through the floor, poor phone controls or low frame rates.
---

# Three.js game

`references/kit.md` beside this file contains a complete small starter game (Sheep Rush) built on a kit of small, tested modules (`stage.js`, `models.js`, `shapes.js`, `input.js`, `walker.js`, `car.js`, `cameras.js`, `feel.js`, `hud.js`, `single.mjs`, `check.mjs`). **Start from this kit, even when the game looks quite different**, so lighting, real-world sizes, controls, touch, sound, start, pause, and end states work cleanly on desktop and mobile.

**Use real CC0 3D models for what the player looks at.** They save modelling time and look cohesive. Use the `mint-free-models` connector (`search_free_3d_models`) to search over 700 human-made and museum-scanned CC0 models, inspect `previewImageUrl` or `show_free_3d_model`, and save the selected GLB files into `public/models/`. Examples of ready low-poly slugs:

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

Create the Vite project from `references/kit.md`, place any downloaded or user-uploaded GLB files in `public/models/`, and use `single.mjs` (`npm run single`) to write `dist/single.html`. Publish `dist/single.html` as the artifact: your code and kit stay readable, Three.js loads from jsDelivr at the pinned version, and any bundled models are embedded inline so the artifact works without external fetches. Keep bundled models to roughly 1–4 MB total. If external model hosts cannot be reached in the chat sandbox and the user has not uploaded a GLB, tell the user and build cleanly with `shapes.js` and matching procedural meshes.

## Done means

- A stranger reads one card and knows what to do.
- There is something to decide every few seconds, and a way to win, to lose and to start again without reloading.
- It plays with keys and with a thumb.
- You have seen it run in a browser, without an error, and looked at the pictures.

## The way there

1. **Decide, in five lines, and tell the user:** what the player does all the time, the goal, what presses them (time, enemies, falling), how it ends, the camera. Ask only
   when you cannot choose sensibly. A small game that is finished beats a large one that is not.
2. **Set up.** New project: scaffold the files from `references/kit.md` (`package.json`, `vite.config.js`, `index.html`, `src/kit/`, `src/main.js`), install `three` and `vite`, and start the dev server. Give it its own name: `title` and the background color in
   `index.html`, `name` in `package.json`, `sky` in `main.js`. Existing project: keep its structure and copy only the files of
   `src/kit/` that you need. They depend on `three` and on nothing else. In React Three Fiber use its own ways for canvas, loop and loading, and take from the kit
   `walker.js`, `car.js`, `input.js`, `shapes.js` and `feel.js`.
3. **Find the models** before you write the world, because they decide how it looks. Search with `free-3d-models` (`search_free_3d_models`), inspect `previewImageUrl` or `show_free_3d_model` (a name can promise more than the model), and save the GLB files you pick into `public/models/`.
4. **Make it playable with few things:** ground, player, goal, end. Replace what is in `src/main.js` and keep its order: world, rules, picture, flow. Give each kind of actor a file of its own, as `src/flock.js` does.
5. **Then the world, then the feel** (below).
6. **Check it**, look at the pictures, repair, check again.
7. **Hand over:** how to start it, the controls, which constants at the top of `main.js` change the difficulty, who made the models.

## Kit

| File | What it gives |
| --- | --- |
| `stage.js` | `createStage({ sky, look, shadowRadius, fog })`: renderer, light from all sides, sun with shadows, loop. Rules go in `onStep` (always 1/60 s), camera and effects in `onFrame`. `focus(point)` moves the shadows along. Coarser picture on slow devices |
| `models.js` | `loadModel(url, { height })` puts a model in its real size on the floor. `scatter(url, places, { height })` draws hundreds of copies cheaply. `spread(...)` makes places, `preload(...)` a progress bar, `seeded(n)` repeatable random numbers |
| `shapes.js` | `createShapes()` for what the library lacks: `house`, `road`, `box`, `post`, `patch`. A whole town becomes one mesh, and its `solids` fit `createCar` and `world.box` |
| `input.js` | Keys, mouse, gamepad and touch as `input.x`, `input.y`, `held("jump")`, `pressed("action")`, `takeLook()`. Pass `buttons: ["jump"]` for round buttons on phones, `stick: "anywhere"` when the camera turns by itself |
| `walker.js` | `createWorld()` holds solid boxes, posts, ramps. `createWalker({ world, object })` walks, runs, jumps, climbs ramps, slides along walls, rides on `floors` that move, comes back after a fall. Forgives a late jump |
| `car.js` | `createCar({ object, solids, limit })`: driving with a little slide. Stops at circles and turned boxes, stays in a round or square field, turns the parts of a model that are named "wheel" |
| `cameras.js` | `followCamera` (behind a figure, turned by dragging), `chaseCamera` (behind a car), `highCamera` (from above). The first two take `world` and then stay out of walls |
| `feel.js` | `createSound()` without files, `createBursts(scene)`, `createShake(camera)` |
| `hud.js` | `createHud({ score: "Score" })`: values, short notes, and one card for start, pause and end. `createRecord(name)` keeps the best result |
| `check.mjs` | Plays the game in a real browser as computer and phone, reports errors, shows both ends, takes pictures |
| `single.mjs` | Makes the game one HTML file, for an artifact or an attachment |

`references/walk-example.md` is a second complete game, for a figure on foot. `references/recipes.md` has the core of other kinds: racing, driving with errands, platforms, top-down shooting,
runners, tower defense, first person, physics puzzles, how to find out whether a level can be won, and how to put a game into an existing page. Read what you need.

## Rules that keep a game right

- **Sizes in meters, one real measure for each model.** Files come in any size. Person 1.7 high, door 2.1, car 4.2 long, tree 6 to 12 high, house 6 to 9 high.
- **Models face +z.** If one looks another way, give `turn` to `loadModel`, not to the actor.
- **Rules in `onStep`, never in `onFrame`.** Movement that depends on the frame rate breaks on fast and on slow screens.
- **Solid shapes are simple.** Boxes, posts and ramps a little smaller than what one sees, not the detailed model.
- **One style.** Low-poly models with low-poly ones, realistic with realistic. `look: "film"` for realistic models.
- **Things that stand still and repeat go through `scatter`.** Ten thousand triangles in one draw call are cheaper than a hundred in fifty.
- **No new objects in `onStep`.** Make vectors once and reuse them, or the game stutters when the memory is cleaned.
- **Reset, do not reload.** A `begin()` function puts everything back, as in both examples.
- **Sound starts from the start button** (`sound.wake()`). Browsers block it before.
- Show the maker of a model where the user has room for it, for example on the start card. CC0 does not ask for it, but it is good manners.

## Feel, cheapest first

A sound for everything the player causes, higher with each success in a row. A burst where something is collected or hit. The camera opens up with speed. A shake on
impact, small. Things hop or squash when they move, since free models have no skeleton. A note in the middle at the start and for the last ten seconds. Something on the
ground (grass, stones, lines), or nobody sees how fast they are. Let the first ten seconds be easy.

## Check

```bash
npm run build
npm run preview            # in the background
npm run check -- http://localhost:4173/ --press KeyW,KeyD --seconds 6
```

`check.mjs` needs Playwright, in the project or for the whole computer. Ask before you install it. `main.js` has to keep `window.__game = { ready, player }`, so that the check knows when the game has
loaded and how far the player moved. With `window.__game.end = won => ...` it also shows how the game is lost and won, and that the button starts a new round. It exits with an error and says why when
something is wrong. Then **open the pictures and look**: is the player visible and not hidden behind something, are sizes right, does anything float or sink,
is the text readable, is the goal in sight? A check without errors says nothing about that. Without Playwright, say that you could not look, and ask the user to.

| What you see | Why, and what to do |
| --- | --- |
| Models are black or dull | No light from around. `createStage` sets `scene.environment`; keep it |
| A house as small as a shoe | No measure given to `loadModel` |
| Something floats or sinks | It was placed by hand with its old origin. `loadModel` puts the lowest point at y = 0 |
| Shadows stop a few meters away | Call `stage.focus(player.position)` in `onFrame`, or raise `shadowRadius` |
| Shadows crawl or look like stripes | Raise `sunlight.shadow.normalBias` a little |
| The figure falls through the floor | The ground was not given to `world.add`, or `world.build()` came too early |
| Wrong direction when the view turns | `walker.step(dt, input, view.angle)` lacks the angle |
| Works at home, 404 when published | An address begins with "/". Write `models/barn.glb`, without it |
| Slow on a phone | `stage.renderer.info.render`: stay below about 150 calls and 300,000 triangles. Use `scatter`, fewer shadows, less fog distance |
| Nothing happens on a phone | A button lies over the canvas, or `touch-action` is not `none` |

## If a model does not exist

Try another common word, then something similar that serves the game as well. Otherwise build it with `shapes.js` in the colors of the others (houses and roads are ready, crates, signs,
benches and mailboxes are three or four boxes), or ask the user for a GLB of their own. Say which way you went. Figures in the library do not move their limbs. If the game needs that, Kenney and Quaternius offer free animated packs on their own sites:
`loadModel` keeps the clips in `userData.animations` for an `AnimationMixer`.
