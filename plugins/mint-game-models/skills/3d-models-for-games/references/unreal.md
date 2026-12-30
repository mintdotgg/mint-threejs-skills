# Unreal Engine 5

Unreal reads GLB files itself (Interchange) and turns meters into its centimeters. A model that looks along +Z in the file looks along **+Y** in the level.

Save the copies in a folder `ModelFiles` beside `Content`, not in it.

## Who runs the script

- **Epic's own plugin "Unreal Engine Skills" is installed and the editor is open** (tools of `unreal-mcp`): look with `list_toolsets` and `describe_toolset` for a tool that runs Python, run the script with it, and look at the level afterwards. Ask the user to save first.
- **Otherwise** write the script to a file, for instance `Tools/place_models.py`, and tell the user: open the level, turn on **Edit**, **Plugins**, **Python Editor Script Plugin** (once, then restart), then **Tools**, **Execute Python Script**. What it says stands in **Window**, **Output Log**.

It can run again: it imports each file once, rebuilds the folder "MintModels" of the Outliner and leaves the rest alone; what was changed by hand inside it is lost then. It does not save the level: the user looks at it and then saves.

```python
import os
import unreal

FILES = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), "ModelFiles")
GROUP = "MintModels"
THINGS = [
    # file, x and y in meters, turn in degrees (0 looks along +Y), size (1 as it is), what one bumps into:
    # "hull" a few closed shapes: cars, furniture, animals. "exact" trees, and what people walk into or under. "none"
    ("low-poly-red-barn", 0, 12, 180, 1, "exact"),
    ("front-loader-tractor", 7, 4, 250, 1, "hull"),
    ("low-poly-game-oak-tree", -8, 10, 20, 1, "exact"),
    ("low-poly-game-oak-tree", -13, 12, 140, 0.9, "exact"),
]

assets = unreal.EditorAssetLibrary
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
meshes = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()


def parts_of(file, solid):
    folder = "/Game/Models/" + file.replace("-", "_")
    if not assets.does_directory_have_assets(folder):
        task = unreal.AssetImportTask()
        task.filename, task.destination_path = os.path.join(FILES, file + ".glb"), folder
        task.automated, task.save = True, True
        unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    found = [assets.load_asset(path) for path in assets.list_assets(folder)]
    found = [asset for asset in found if isinstance(asset, unreal.StaticMesh)]
    if not found:
        raise RuntimeError(file + ".glb was not imported. Does it lie in " + FILES + "?")
    for mesh in found:
        if solid == "hull":
            meshes.set_convex_decomposition_collisions(mesh, 4, 16, 100000)
        elif solid == "exact":
            mesh.get_editor_property("body_setup").set_editor_property("collision_trace_flag", unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
        assets.save_loaded_asset(mesh, False)
    return found


ready = {file: parts_of(file, solid) for file, _, _, _, _, solid in THINGS}
with unreal.ScopedEditorTransaction("Place models"):
    for actor in actors.get_all_level_actors():
        if str(actor.get_folder_path()) == GROUP:
            actors.destroy_actor(actor)
    placed = []
    for file, x, y, turn, size, solid in THINGS:
        hit = unreal.SystemLibrary.line_trace_single(
            world, unreal.Vector(x * 100, y * 100, 100000), unreal.Vector(x * 100, y * 100, -100000),
            unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, placed, unreal.DrawDebugTrace.NONE)
        ground = hit.to_tuple()[5].z if hit else 0.0  # the point that was hit
        first, low, high = None, [], []
        for mesh in ready[file]:  # a model of several parts: all stand at the same place
            actor = actors.spawn_actor_from_object(mesh, unreal.Vector(x * 100, y * 100, ground), unreal.Rotator(roll=0, pitch=0, yaw=turn))
            actor.set_actor_scale3d(unreal.Vector(size, size, size))
            actor.set_actor_label(file)
            actor.set_folder_path(GROUP)
            if solid == "none":
                actor.static_mesh_component.set_collision_profile_name("NoCollision")
            middle, half = actor.get_actor_bounds(False)
            low.append(middle.z - half.z)
            high.append(middle.z + half.z)
            if first:
                actor.attach_to_actor(first, "", unreal.AttachmentRule.KEEP_WORLD, unreal.AttachmentRule.KEEP_WORLD, unreal.AttachmentRule.KEEP_WORLD, False)
            first = first or actor
            placed.append(actor)
        unreal.log("%s: %.2f m high, lowest point %.2f m above the ground" % (file, (max(high) - min(low)) / 100, (min(low) - ground) / 100))
unreal.log("%d models placed. Look at the level, then save it." % len(THINGS))
```

Compare the printed heights with the second number of `meters` in each copy's `.json` (width, **height**, depth). This script follows Epic's reference for Python but was not run by us in the editor: if a line fails, read the error and mend that line, the plan stays the same.

- **Characters with `motions` and `"skeleton": true` in their `.json`** arrive as a Skeletal Mesh with Animation Sequences, not as a Static Mesh, so this script does not place them. Import them by hand, drag the Skeletal Mesh into the level and choose the sequence under **Animation**, **Use Animation Asset**.
- **To make something look at a point:** `math.degrees(math.atan2(x - px, py - y))` as its turn.
- **Grey boxes that are replaced:** hide them instead of deleting them: `actor.set_actor_hidden_in_game(True)`, `actor.set_is_temporarily_hidden_in_editor(True)` and the profile `NoCollision` as above. What still stands at a place counts as its ground.
- **"exact" is for things that never move.** What moves or falls needs `hull`.
- **By hand:** drag the copies into the Content Browser, **Import**, then drag the meshes into the level.
- **No textures:** the file is the one from `glbUrl`, with WebP. Take the engine-ready copy.
- **Hundreds of one model:** the Foliage tool or an instanced static mesh.
