---
name: free-3d-models
description: Finds free CC0 3D models (GLB) that people made or scanned, checks how they look, downloads them and puts them into a scene in their real size. Use when someone asks for free 3D models or where to get them, for example low-poly trees, furniture, vehicles, characters, animals, dinosaur skeletons, buildings, food, props or museum scans, when a three.js, React Three Fiber, Babylon.js, Unity, Unreal, Godot or Blender project needs objects, or when a scene is still made of boxes and spheres.
---

# Free 3D models

The connector of this plugin (`mint-free-models`) searches more than 700 models by Poly Haven, Kenney and Quaternius and scans of the Smithsonian Institution. They are CC0: free for
commercial work, no credit required. None of them is AI-generated. No account is needed.

## Find

1. Write down every object the scene needs, the most visible ones first. Usually 5 to 12 are enough. Repeat them with other sizes and turns instead of loading more.
2. Call `search_free_3d_models` once for each, with one or two plain words: "pine tree", "leather sofa", "race car". Several searches can run side by side.
3. **Read `match`.** `named`: a model is called that. `related`: none is, these are only near. Then try another common word (sofa for couch, lorry for truck) before you take one.
4. **Choose one style for the whole scene** and pass it as `style`: `low-poly` (Kenney, Quaternius) or `realistic` (Poly Haven, Smithsonian). Mixed styles look like a mistake.
5. A name can promise more than the model: a "flatbed delivery van" is a small truck with an open bed. Look before you decide: open `previewImageUrl`, or let the user turn it with `show_free_3d_model`.

| What the library is good at | What it does not have |
| --- | --- |
| Low-poly: vehicles with separate wheels, farm, medieval village, castle, pirates, graveyard, arcade, trains, space, food, trees, animals, characters | Ordinary houses, roads, parcels, benches, mailboxes, coins, clouds, floating islands and platforms (build them, the skill `threejs-game` has `shapes.js`). Figures that move their limbs: all models are static |
| Realistic: furniture, lamps, tools, kitchen, garden, street, camping gear, plants, rocks | Modern houses, whole rooms, streets, people of today |
| Scans: skeletons, fossils, statues, old instruments, clothes | Brands and characters from films or games |

## Use

- Download the file of `glbUrl` into the project and load it from there. Do not link to it from a published page: the project should not depend on somebody else's server.
- Keep a list with `file`, `name`, `madeBy`, `license`, `page` and `url` (`models.json` in `starters/threejs-game/` of `mintdotgg/mint-threejs-skills`, whose `get-models.mjs` also downloads them).
- **Set the size.** `dimensionsMeters` is the file's own size (x, y, z). Many are scaled to 1.9 m on their longest side, a cookie as well as a barn. Factor = real size divided by file size.
- **Set it on the floor.** The origin is often in the middle. Raise it by half its height, or by the lowest point of its bounding box.
- **mint.gg blocked?** In Claude's chat and in Cowork commands usually reach GitHub, but not mint.gg. `git clone --depth 1 https://github.com/mintdotgg/free-low-poly-models` brings the 272
  low-poly ones, as `glb/<slug>.glb`. For a realistic one give the user the link to its page.
- Watch `triangles` and `glbBytes` when you repeat a model or build for phones. Use instancing for more than about five copies.

three.js, without the kit:

```js
const { scene: model } = await new GLTFLoader().loadAsync("models/barn.glb");
model.scale.setScalar(7 / new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y); // 7 m high
model.position.y -= new THREE.Box3().setFromObject(model).min.y;
model.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
```

Elsewhere:

- **React Three Fiber:** `const { scene } = useGLTF("/models/barn.glb")`, then `<Clone object={scene} scale={...} />` from drei for several copies.
- **Babylon.js:** `await BABYLON.ImportMeshAsync("models/barn.glb", scene)` with `@babylonjs/loaders`. It adds a root node that turns the z axis, so scale that one.
- **Unity and Unreal cannot read WebP pictures inside a GLB**, and all realistic files and a third of the low-poly ones have them. Take low-poly ones from the GitHub copy above, which has PNG. Turn a
  realistic one: `npx @gltf-transform/cli png in.glb out.glb --formats "*"`.
- **Unity:** the package `com.unity.cloud.gltfast`, then drop the file into Assets. Forward becomes +z.
- **Godot 4:** drop the file into the project, right-click, "New Inherited Scene". Set "Root Scale" in the import tab.
- **Unreal 5:** drag the file into the Content Browser (Interchange). Meters become centimeters by themselves.
- **Blender:** File, Import, glTF 2.0. Then Object, Apply, Scale after you have set the size.

## Tell the user

Which models you took and who made them, and what you did not find. Never call a `related` model by the name of the thing they asked for.
