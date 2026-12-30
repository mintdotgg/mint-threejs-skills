# Unity

Unity reads GLB files through its own package **glTFast** (`com.unity.cloud.gltfast` in `Packages/manifest.json`). It works with URP, HDRP and the built-in pipeline. If it is missing, the script below installs it when it runs for the first time; tell the user that it then has to be run once more. By hand: **Window**, **Package Management** (Unity 6.1 and later; before that directly under **Window**), **Package Manager**, **+**, **Install package by name**, `com.unity.cloud.gltfast`.

Save the copies under `Assets/Models/`. One unit is one meter, and they look along +Z like everything in Unity.

## Place them with an editor script

It is quicker and safer than editing a `.unity` file by hand. Save this as `Assets/Editor/PlaceModels.cs`, with your own list. The user opens the scene and runs **Tools**, **Place Models**. It can run again: it rebuilds the object "Mint models" and leaves the rest alone; what was changed by hand inside it is lost then. It does not save: the user looks at the result and then saves the scene.

```csharp
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class PlaceModels
{
    const string Level = "Assets/Scenes/Main.unity"; // the scene to fill
    const string Group = "Mint models";
    static readonly string[] SwitchOff = { };        // names of the grey boxes that these models replace

    enum Solid
    {
        Hull,  // one closed shape around each part: cars, furniture, animals
        Walls, // the exact shape, for what people walk into or under: barns, arches, bridges. Not for things that move
        Trunk, // a pillar in the middle, for trees (the twisted-tree leans: take Hull)
        None,
    }

    // file in Assets/Models, x and z in meters, turn in degrees (0 looks along +Z), size (1 as it is), collision
    static readonly (string file, float x, float z, float turn, float size, Solid solid)[] Things =
    {
        ("low-poly-red-barn", 0, 12, 180, 1, Solid.Walls),
        ("front-loader-tractor", 7, 4, 250, 1, Solid.Hull),
        ("low-poly-game-oak-tree", -8, 10, 20, 1, Solid.Trunk),
        ("low-poly-game-oak-tree", -13, 12, 140, 0.9f, Solid.Trunk),
    };

    [MenuItem("Tools/Place Models")]
    public static void Run()
    {
        var missing = Things.Select(thing => thing.file).Distinct().Where(file => Load(file) == null).ToArray();
        if (missing.Length > 0)
        {
            var absent = missing.Where(file => !System.IO.File.Exists($"Assets/Models/{file}.glb")).ToArray();
            if (absent.Length > 0) throw new System.IO.FileNotFoundException("Not in Assets/Models: " + string.Join(", ", absent));
            if (UnityEditor.PackageManager.PackageInfo.FindForAssetPath("Packages/com.unity.cloud.gltfast") != null)
                throw new System.InvalidOperationException("glTFast is installed but did not import: " + string.Join(", ", missing));
            var request = UnityEditor.PackageManager.Client.Add("com.unity.cloud.gltfast");
            while (Application.isBatchMode && !request.IsCompleted) System.Threading.Thread.Sleep(100);
            Debug.LogWarning("Unity installs glTFast, its reader for GLB files. When it has finished, run Tools, Place Models again.");
            return;
        }
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.path != Level)
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            scene = EditorSceneManager.OpenScene(Level);
        }
        foreach (var root in scene.GetRootGameObjects().Where(root => root.name == Group)) Undo.DestroyObjectImmediate(root);
        foreach (var name in SwitchOff)
        {
            var boxes = scene.GetRootGameObjects().SelectMany(root => root.GetComponentsInChildren<Transform>(true)).Where(thing => thing.name == name).ToArray();
            if (boxes.Length != 1)
            {
                Debug.LogWarning($"\"{name}\" was not switched off: the scene has {boxes.Length} objects of that name.");
                continue;
            }
            Undo.RecordObject(boxes[0].gameObject, "Place models");
            boxes[0].gameObject.SetActive(false);
        }
        var group = new GameObject(Group);
        foreach (var (file, x, z, turn, size, solid) in Things)
        {
            var model = (GameObject)PrefabUtility.InstantiatePrefab(Load(file), group.transform);
            model.transform.localPosition = new Vector3(x, 0, z);
            model.transform.localRotation = Quaternion.Euler(0, turn, 0);
            model.transform.localScale = Vector3.one * size;
            if (solid == Solid.Trunk)
            {
                var trunk = model.AddComponent<CapsuleCollider>();
                (trunk.radius, trunk.height, trunk.center) = (0.35f, 3, new Vector3(0, 1.5f, 0));
            }
            else if (solid != Solid.None)
            {
                foreach (var part in model.GetComponentsInChildren<MeshFilter>())
                {
                    var shape = part.gameObject.AddComponent<MeshCollider>();
                    shape.sharedMesh = part.sharedMesh;
                    shape.convex = solid == Solid.Hull;
                }
            }
            var seen = model.GetComponentsInChildren<Renderer>();
            var bounds = seen[0].bounds;
            foreach (var part in seen) bounds.Encapsulate(part.bounds);
            Debug.Log($"{file}: {bounds.size.y:0.00} m high, lowest point {bounds.min.y:0.00}", model);
        }
        Undo.RegisterCreatedObjectUndo(group, "Place models");
        EditorSceneManager.MarkSceneDirty(scene);
        if (Application.isBatchMode) EditorSceneManager.SaveScene(scene);
        Debug.Log($"{Things.Length} models placed. Look at the scene, then save it.");
    }

    static GameObject Load(string file) => AssetDatabase.LoadAssetAtPath<GameObject>($"Assets/Models/{file}.glb");
}
```

If the ground is not flat, put a `Physics.Raycast` downward into the loop and take the height from it.

With the editor closed you can run it yourself: `-batchmode -projectPath . -executeMethod PlaceModels.Run -quit -logFile -`. The program lies in `/Applications/Unity/Hub/Editor/<version>/Unity.app/Contents/MacOS/Unity` or `C:\Program Files\Unity\Hub\Editor\<version>\Editor\Unity.exe`; the version stands in `ProjectSettings/ProjectVersion.txt`.

## Characters and animals with motions

A copy with `motions` in its `.json` brings them along as animation clips. glTFast plays them with Unity's older **Animation** component: select the `.glb`, choose **Legacy** as the animation method in the **Inspector**, **Apply**. Then the object has an `Animation` component: `GetComponent<Animation>().Play("walk")`, and `animation["walk"].wrapMode = WrapMode.Loop` for one that repeats. For an **Animator** (Mecanim) the clips can be imported as well, but you have to build the controller yourself. Give a character that moves a `CharacterController` or a capsule, not `Hull`.

## When it looks wrong

- **Pink:** the render pipeline changed after the import. Right-click the `.glb` files, **Reimport**.
- **It does not import, or has no textures:** it is the file from `glbUrl`, with WebP. Take the engine-ready copy.
- **Things that move** need a `Rigidbody` on the root and `Hull`, or a simple `BoxCollider`.
- **Hundreds of one model:** URP's SRP Batcher copes with that. For thousands turn on the **GPU Resident Drawer** in the URP asset.
