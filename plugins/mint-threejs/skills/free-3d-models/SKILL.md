---
name: free-3d-models
description: Finds free 3D models (GLB, CC0), low-poly or realistic, for three.js, Babylon.js, Blender, Unity, Godot and Unreal - trees, furniture, vehicles, animals, characters (some walk, run and fight), buildings, food, props, dinosaur skeletons and museum scans that people made or scanned. Checks how they look and puts them into a scene in their real size. Use when someone asks for free 3D models or where to get them, when a three.js, React Three Fiber, Babylon.js, Unity, Unreal, Godot or Blender project needs objects, when a scene is still made of boxes and spheres, when a web page, slide, app screen or 2D game needs a picture or an icon of a real object without a background, or when somebody only wants to see in the chat what a thing looks like from all sides ("show me an anvil").
---

# Free 3D models

The included `mint-free-models` connector searches more than 700 CC0 models by Poly Haven, Kenney, and Quaternius plus museum scans from the Smithsonian Institution. **The list `references/everyday-objects.md` has nearly 1,300 more** that the connector does not know: everyday low-poly objects from the makers' own packs, 67 of them with motions. All are CC0: free for commercial work, no attribution required, none AI-generated, and no account is needed.

**`search_free_3d_models` is not there?** Look for it by name first, tools can load late. If you do not find it, the plugin's connector is still off: in the Claude apps somebody has to connect it once. Say so in one line: "To search all models and see them here, open **Plugins** in Claude, choose Three.js Games and 3D Sites, and press **Connect** under **Connectors**. It needs no account." In a company's organization an owner adds it. Do not wait for it: the list works without it, and so do the low-poly names in the tables of `threejs-game`.

## Only to look

"What does an anvil look like?", "Show me a triceratops skeleton." Nobody builds anything here. Search once, open the best model that is `named` for it with `show_free_3d_model`, and answer in two or three sentences beside it. No list and no links to files unless they ask. If nothing is named for the thing, say so and answer in words: a model that is only near it would show them something wrong.

## Find

1. List every object the scene needs, most visible first. Usually 5 to 12 unique models are enough; vary scale and rotation instead of loading dozens of files.
2. Call `search_free_3d_models` for each object using one or two plain words: "pine tree", "leather sofa", "race car". Several searches can run in parallel.
3. **Check `match`.** `named` means a model matches that name; `related` means it is only nearby. Try a synonym ("sofa" for "couch", "lorry" for "truck") before settling on a related hit.
4. **What is not there by name, look up in the list,** with two or three neighbors in one go: `fridge|refrigerator|freezer`. Do not read it whole. For a low-poly scene look there in any case, and for everybody who has to walk.
5. **Pick one style for the whole scene** and pass `style`: `low-poly` (Kenney, Quaternius) or `realistic` (Poly Haven, Smithsonian). Mixing styles breaks cohesion.
6. Inspect before choosing: check `previewImageUrl`, or open the interactive 3D viewer with `show_free_3d_model`. The list has its pictures in our GitHub repository (below).

| What the connector is good at | What it does not have |
| --- | --- |
| Low-poly: vehicles with separate wheels, farm, medieval village, castle, pirates, graveyard, arcade, trains, space, food, trees, animals, characters | Ordinary houses, shops, benches, street lamps, coins, clouds, rocks, sailing ships, fridges, shopping carts, and anything that moves: **all of that is in the list.** Roads, floating islands and platforms: build them with `shapes.js` from `threejs-game`. Helicopters, motorcycles, mailboxes and playgrounds are in neither |
| Realistic: furniture, lamps, tools, kitchen, garden, street, camping gear, plants, rocks | Modern houses, whole rooms, streets, contemporary people |
| Scans: skeletons, fossils, statues, old instruments, historical garments | Trademarked brands or licensed characters |

## Use

- Save the GLB from `glbUrl` inside the project and load it locally rather than hotlinking from a published page.
- **The files of the list** are in our public GitHub repository `mintdotgg/free-low-poly-models`: folder `glb`, each under its name, with a picture in `thumbs` (webp; jpg for the models of the connector). Fetch only the few you need.
- Keep a `models.json` manifest recording `file`, `name`, `madeBy`, `license`, `page`, and `url` alongside your project's models.
- **Set real-world size.** `dimensionsMeters` reports the file's raw size (x, y, z). Many files are normalized to 1.9 m on their longest axis, so compute `scale = desiredMeters / fileMeters`. The files of the list have their real size and stand on the ground already.
- **Place on the ground.** Origins are often centered; shift `position.y` by `-box.min.y` after scaling.
- **`glbUrl` out of reach?** Every low-poly model of the connector is in that repository, too, under its slug. The sandbox of a chat can usually reach GitHub. For a realistic model, share the direct `glbUrl` and the link to its page with the user so they can save and supply the file.
- Watch `triangles` and `glbBytes` for mobile budgets; use instancing when repeating a model more than ~5 times.

Three.js example (without the kit):

```js
const { scene: model } = await new GLTFLoader().loadAsync("models/barn.glb");
model.scale.setScalar(7 / new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y); // 7 m high
model.position.y -= new THREE.Box3().setFromObject(model).min.y;
model.traverse(obj => { if (obj.isMesh) obj.castShadow = obj.receiveShadow = true; });
```

**Motions** (what the list marks with `moves`): `new THREE.AnimationMixer(model)`, then `mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, "walk")).play()` and `mixer.update(dt)` in every frame. For a second copy of a figure use `SkeletonUtils.clone`. The names of all motions stand in `everyday.json` in that repository: Kenney's are `idle`, `walk`, `sprint`, `jump`, `die`, KayKit's `Idle`, `Walking_A`, `Running_A`, `Death_A`. With the kit, `createFigure` does all this.

Other engines:

- **React Three Fiber:** load with `useGLTF("/models/barn.glb")` and repeat with `<Clone object={scene} scale={...} />` from drei.
- **Babylon.js:** use `BABYLON.ImportMeshAsync("models/barn.glb", scene)` with Babylon's glTF loader; scale its root transform to preserve handedness.
- **Unity, Unreal and Roblox** do not read WebP textures, and three of four files at `glbUrl` carry them. All files in our GitHub repository have PNG or JPEG. Open a realistic model in Blender and export it again with JPEG or PNG textures.
- **Unity:** import GLB via Unity's glTFast package into Assets (+z forward).
- **Godot 4:** drop the GLB into the project, right-click for "New Inherited Scene", and adjust Root Scale in the Import dock.
- **Unreal 5:** drag the GLB into the Content Browser (Interchange automatically converts meters to centimeters).
- **Blender:** File -> Import -> glTF 2.0, then Object -> Apply -> Scale after sizing.

## As a picture

Where nobody has to turn the object, a picture does the job: cards, menus, flash cards, inventory slots, 2D sprites, slides, the poster while a 3D model loads, a page without any 3D. Nearly every model of the connector also comes as a picture without a background. Those of the list do not; their pictures stand on a light grey. Search as above, and put `-transparent` before the ending of `previewImageUrl`.

1. **Search all words first, then choose one `style` for the whole page.** The low-poly ones look like 3D icons: good for toys, games, travel and children. The realistic ones suit shops, interiors, workshops and gardens. Some everyday words have a model in one style only, or none at all. Then take a neighboring word, or leave that picture out.
2. **Check that the address answers.** About 1 model in 20 has no such picture; take the next result then. The file is 1200 x 1200 pixels and about 35 KB. For slides, documents and other programs that do not read WebP, the model's page (`pageUrl`) offers it as a PNG, too.
3. **Look at each picture before you use it.** `-front-transparent` and `-side-transparent` in the same place show two more sides; which of them is the front differs from model to model.
4. **Trim the empty edge when several pictures stand side by side,** because objects fill the square differently: `im.crop(im.getbbox())` in Pillow, `-trim` in ImageMagick. Then fit them all into the same box.
5. Save the files in the project, set `width` and `height`, and let the alt text name the object. `filter: drop-shadow(0 16px 16px rgb(0 0 0 / .22))` lets an object stand on the page.
6. It is a stand-in, not the customer's product. Say so where a shop could be misunderstood.

## Tell the user

List which models were selected, who created each one, and any items not found. Never describe a `related` fallback as if it were an exact match.
