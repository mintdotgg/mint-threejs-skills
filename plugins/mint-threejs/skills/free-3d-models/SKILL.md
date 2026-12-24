---
name: free-3d-models
description: Finds free CC0 3D models (GLB) that people made or scanned, checks how they look, and puts them into a scene in their real size. Use when someone asks for free 3D models or where to get them, for example low-poly trees, furniture, vehicles, characters, animals, dinosaur skeletons, buildings, food, props or museum scans, when a three.js, React Three Fiber, Babylon.js, Unity, Unreal, Godot or Blender project needs objects, or when a scene is still made of boxes and spheres.
---

# Free 3D models

The included `mint-free-models` connector searches more than 700 CC0 models by Poly Haven, Kenney, and Quaternius plus museum scans from the Smithsonian Institution. They are CC0: free for commercial work, no attribution required, none AI-generated, and no account is needed.

## Find

1. List every object the scene needs, most visible first. Usually 5 to 12 unique models are enough; vary scale and rotation instead of loading dozens of files.
2. Call `search_free_3d_models` for each object using one or two plain words: "pine tree", "leather sofa", "race car". Several searches can run in parallel.
3. **Check `match`.** `named` means a model matches that name; `related` means it is only nearby. Try a synonym ("sofa" for "couch", "lorry" for "truck") before settling on a related hit.
4. **Pick one style for the whole scene** and pass `style`: `low-poly` (Kenney, Quaternius) or `realistic` (Poly Haven, Smithsonian). Mixing styles breaks cohesion.
5. Inspect before choosing: check `previewImageUrl`, or open the interactive 3D viewer with `show_free_3d_model`.

| What the library is good at | What it does not have |
| --- | --- |
| Low-poly: vehicles with separate wheels, farm, medieval village, castle, pirates, graveyard, arcade, trains, space, food, trees, animals, characters | Ordinary houses, roads, parcels, benches, mailboxes, coins, clouds, floating islands and platforms (build them with `shapes.js` from `threejs-game`). Rigged characters: all models are static |
| Realistic: furniture, lamps, tools, kitchen, garden, street, camping gear, plants, rocks | Modern houses, whole rooms, streets, contemporary people |
| Scans: skeletons, fossils, statues, old instruments, historical garments | Trademarked brands or licensed characters |

## Use

- Save the GLB from `glbUrl` inside the project and load it locally rather than hotlinking from a published page.
- Keep a `models.json` manifest recording `file`, `name`, `madeBy`, `license`, `page`, and `url` alongside your project's models.
- **Set real-world size.** `dimensionsMeters` reports the file's raw size (x, y, z). Many files are normalized to 1.9 m on their longest axis, so compute `scale = desiredMeters / fileMeters`.
- **Place on the ground.** Origins are often centered; shift `position.y` by `-box.min.y` after scaling.
- **Restricted network?** Share the direct `glbUrl` and model page links with the user so they can save and supply the GLB files locally.
- Watch `triangles` and `glbBytes` for mobile budgets; use instancing when repeating a model more than ~5 times.

Three.js example (without the kit):

```js
const { scene: model } = await new GLTFLoader().loadAsync("models/barn.glb");
model.scale.setScalar(7 / new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y); // 7 m high
model.position.y -= new THREE.Box3().setFromObject(model).min.y;
model.traverse(obj => { if (obj.isMesh) obj.castShadow = obj.receiveShadow = true; });
```

Other engines:

- **React Three Fiber:** load with `useGLTF("/models/barn.glb")` and repeat with `<Clone object={scene} scale={...} />` from drei.
- **Babylon.js:** use `BABYLON.ImportMeshAsync("models/barn.glb", scene)` with Babylon's glTF loader; scale its root transform to preserve handedness.
- **WebP textures in Unity and Unreal:** realistic models and some low-poly ones embed WebP textures. Convert textures to PNG first using Blender or glTF Transform before importing into Unity or Unreal.
- **Unity:** import GLB via Unity's glTFast package into Assets (+z forward).
- **Godot 4:** drop the GLB into the project, right-click for "New Inherited Scene", and adjust Root Scale in the Import dock.
- **Unreal 5:** drag the GLB into the Content Browser (Interchange automatically converts meters to centimeters).
- **Blender:** File -> Import -> glTF 2.0, then Object -> Apply -> Scale after sizing.

## Tell the user

List which models were selected, who created each one, and any items not found. Never describe a `related` fallback as if it were an exact match.
