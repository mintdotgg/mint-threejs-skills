# Godot 4

Godot reads GLB files by itself. Save the copies under `res://models/`. The editor imports them as soon as its window is in front. One unit is one meter, so the copies are right at scale 1.

## Place many at once

Do not write mesh data into a `.tscn` by hand. An instance of the imported scene is enough. Save this script in the project; the user opens it in the **Script** workspace and chooses **File**, **Run** there:

```gdscript
# res://tools/place_models.gd: open it in the Script workspace, then File, Run
@tool
extends EditorScript

# file under res://models, place in meters, turn in degrees (0 looks along +Z), size, collision:
# "hull" one closed shape for each part, "walls" the exact shape for what people walk into, "trunk" a pillar in the middle for trees (the twisted-tree leans: take "hull"), "none"
const THINGS := [
	["low-poly-red-barn", Vector3(0, 0, -12), 0.0, 1.0, "walls"],
	["front-loader-tractor", Vector3(6, 0, -4), 30.0, 1.0, "hull"],
	["low-poly-game-oak-tree", Vector3(-8, 0, -9), 140.0, 0.9, "trunk"],
]

func _run() -> void:
	var level := Node3D.new()
	level.name = "MintModels"
	for thing in THINGS:
		var file: String = thing[0]
		var packed: PackedScene = load("res://models/%s.glb" % file)
		if packed == null:
			push_error("%s.glb is missing or not imported" % file)
			continue
		var body := StaticBody3D.new()
		body.name = file.to_pascal_case()
		level.add_child(body, true)
		body.owner = level
		var model: Node3D = packed.instantiate()
		model.scale = Vector3.ONE * float(thing[3])
		body.add_child(model)
		model.owner = level
		var size := AABB()
		for mesh: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
			var place := _place(mesh, model)
			var box := place * mesh.get_aabb()
			size = box if size.size == Vector3.ZERO else size.merge(box)
			if thing[4] == "hull" or thing[4] == "walls":
				_solid(body, level, mesh.mesh.create_convex_shape() if thing[4] == "hull" else mesh.mesh.create_trimesh_shape(), place)
		if thing[4] == "trunk":
			var trunk := CylinderShape3D.new()
			trunk.radius = 0.35
			trunk.height = 3.0
			_solid(body, level, trunk, Transform3D(Basis(), Vector3(0, 1.5, 0)))
		body.position = thing[1]
		body.rotation_degrees.y = thing[2]
		print("%s: %.2f x %.2f x %.2f m, lowest point %.2f" % [file, size.size.x, size.size.y, size.size.z, size.position.y])
	var scene := PackedScene.new()
	scene.pack(level)
	ResourceSaver.save(scene, "res://models/mint_models.tscn")
	level.free()
	EditorInterface.get_resource_filesystem().scan()

func _solid(body: StaticBody3D, level: Node3D, form: Shape3D, place: Transform3D) -> void:
	var shape := CollisionShape3D.new()
	shape.shape = form
	shape.transform = place
	body.add_child(shape, true)
	shape.owner = level

# where a mesh stands inside its model, also outside of the scene tree
func _place(node: Node3D, root: Node3D) -> Transform3D:
	var place := node.transform
	var above := node.get_parent()
	while above != root and above is Node3D:
		place = above.transform * place
		above = above.get_parent()
	return root.transform * place
```

What it says stands in **Output**. Then add `res://models/mint_models.tscn` to the main scene as an instance. The script writes this file anew each time, so nothing should be changed in it by hand.

## Characters and animals with motions

A copy with `motions` in its `.json` brings them along: the imported scene has an `AnimationPlayer`. Instance it under a `CharacterBody3D` with a capsule instead of using the script above, and play a motion with `get_node("Model/AnimationPlayer").play("walk")`. Motions that repeat need `get_animation("walk").loop_mode = Animation.LOOP_LINEAR` once.

## When it looks wrong

- **It looks away from where it goes:** Godot's forward is -Z, and the models look along +Z. Turn the model 180 degrees inside its moving parent, or call `look_at(target, Vector3.UP, true)`.
- **The player cannot get in, or falls through:** `walls` for barns, arches and bridges, `hull` for the rest. Things that move need simple shapes: a box or a capsule.
- **Hundreds of one model:** a `MultiMeshInstance3D` with the model's mesh.
- **Dark metal:** the scene has no `WorldEnvironment` with a sky to reflect.
