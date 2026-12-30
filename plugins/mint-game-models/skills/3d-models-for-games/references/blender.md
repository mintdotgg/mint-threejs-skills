# Blender

```python
# blender scene.blend --background --python this.py, or in the Scripting tab, or through a Blender connector
import bpy, os
from math import radians
from mathutils import Vector
folder = "/path/to/models"
things = [("low-poly-red-barn", (0, 12, 0), 0, 1), ("front-loader-tractor", (6, 4, 0), 30, 1)]   # file, place (z is up), turn, size
for name, place, turn, size in things:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(folder, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in new if o.parent not in new)
    root.location = place
    root.rotation_mode = "XYZ"
    root.rotation_euler = (root.rotation_euler[0], root.rotation_euler[1], root.rotation_euler[2] + radians(turn))
    root.scale = [size * v for v in root.scale]
    bpy.context.view_layer.update()
    corners = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    print(name, "height", round(max(c.z for c in corners) - min(c.z for c in corners), 2), "m, lowest point", round(min(c.z for c in corners), 3))
bpy.ops.wm.save_mainfile()
```

- The script only adds: before a second run, delete what the first one placed.
- Copies with `motions` in their `.json` bring them as actions, one for each motion.
- One unit is one meter. The models look toward -Y, which is the front in Blender.
- To repeat a model, duplicate the root with its children linked (**Alt+D**): the copies share one mesh.
- To hand a model on to a game: **File**, **Export**, **glTF 2.0**. Unity and Roblox need PNG or JPEG textures; leave **Images** on **Automatic**, the copies have no WebP.
- Low-poly models without a texture have a color for each material: **Material Properties**, **Base Color**.
