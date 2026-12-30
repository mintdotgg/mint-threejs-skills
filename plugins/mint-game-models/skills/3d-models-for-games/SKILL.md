---
name: "3d-models-for-games"
description: Finds free 3D models for Roblox, Unity, Godot, Unreal and Blender games - trees, cars, furniture, animals, characters and NPCs, castles, weapons, food, props, low-poly or realistic - and puts them into the open project in their real size, standing on the ground, with colliders. The models are CC0 and made or scanned by people. Use when someone needs 3D models or game assets, wants to fill a map, level or scene, replace grey boxes and placeholder parts, or when an imported model is white, huge, tiny, lies on its side or lets the player fall through.
---

# 3D models for games

There are nearly 2,000 models, and two places to look. The connector `mint-free-models` searches more than 700 by Poly Haven, Kenney and Quaternius and museum scans from the Smithsonian, and shows them. The list `references/models.md` has nearly 1,300 more: everyday low-poly objects from the makers' own packs, among them characters and animals with motions. All are CC0: free for commercial games, no credit required, no account. None is AI-generated.

**`search_free_3d_models` is not there?** Look for it by name first, tools can load late. If you do not find it, the plugin's connector is still off: in the Claude apps somebody has to connect it once. Say so in one line: "To search all models and see them here, open [your plugins](https://claude.ai/customize/plugins/yours), choose 3D Models for Roblox, Unity, Unreal and Godot, and press **Connect** under **Connectors**. It needs no account." In a company's organization an owner adds it. Do not wait for it: `references/models.md` has the copies of the connector's models, too.

**Take the engine-ready copy of a model, not its `glbUrl`.** Three of four files behind `glbUrl` carry WebP textures, which Unity's importer and Roblox do not read, and many are scaled to 1.9 m, whatever they show. The copy has the same name:

`https://mint.gg/paper-files/dec3512/<slug>.glb`

It has PNG or JPEG textures, its size in meters, and it stands on the ground with its root at the middle of its feet: place 0, turn 0, scale 1. So it is enough to move, turn or scale the root. It looks along +Z. (`sizeNote` in a search result speaks of the other file. The copy needs no scaling.)

The same address with `.json` tells about one copy: `meters` (width, height, depth), `sizeFrom` (the maker's or the museum's measure, or our estimate for such an object), `triangles`, `rootName`, and `parts` with the color, size and middle of each. `references/models.md` lists size and triangles of all copies, so you can choose by size without a download; search in it, do not read it whole.

## The way there

1. **See what project it is,** then read the reference for it before you import anything.

   | What you find | Engine | Reference |
   | --- | --- | --- |
   | A Roblox Studio connector, `default.project.json`, `.rbxl`, `.rbxlx`, `.luau` | Roblox | `references/roblox.md` |
   | `Assets/` and `ProjectSettings/ProjectVersion.txt` | Unity | `references/unity.md` |
   | `project.godot` | Godot 4 | `references/godot.md` |
   | `*.uproject` | Unreal 5 | `references/unreal.md` |
   | `*.blend`, or a Blender connector | Blender | `references/blender.md` |

   For three.js and other web engines the copies work as they are: one unit is one meter.
2. **List what the scene needs,** the largest and most visible first. Five to twelve different models are enough for most scenes. Turn, scale and repeat them instead of loading thirty.
3. **Search the connector for each with one or two plain words:** "pine tree", "race car", "leather sofa", and for the theme itself ("space", "pirate", "medieval"), which finds things whose names you would not guess. Several searches can run side by side. **What it does not have by name, look up in `references/models.md`,** with two or three neighbors in one go: `fridge|refrigerator|freezer`. For low-poly scenes look there in any case, most of it is only in that list. `match: "named"` means that the word is in the name, so read the name: "log" also finds a log flume boat. `related` is only near it: try another word (couch, sofa; lorry, truck) before you take it.
4. **Keep to one style.** Pass `style: "low-poly"` (Kenney, Quaternius) or `"realistic"` (Poly Haven, Smithsonian). Mixed styles look like a mistake.
5. **Look at `previewImageUrl` before you choose.** A name can promise more than the model. For the objects of the list the picture is `https://mint.gg/paper-files/dec3512/<name>.webp`. All pictures are `.webp` files that can be opened as they are. Two things are better in the copies than in the pictures: Kenney's ten low-poly trees have the colors of real trees instead of turquoise and pink, and glass and flames of lamps, lanterns and clocks are clear instead of black.
6. **Save the copies into the project** under their own names. Write every address out in one plain download command: a command with a loop or a variable cannot be checked, so Claude Code asks about it or refuses it. Note in one file (`MODELS.md` beside them) the name, the maker, "CC0 1.0" and the `pageUrl` of each.
7. **Place them.** Give each its own turn, and trees a slightly different size (0.85 to 1.15), so that copies do not show. Leave paths and doors free. If something stood there as a grey box, take the box out of the way without deleting it (switch it off, or in Roblox move it to `ServerStorage`). The scripts can run again: they rebuild their own group (`MintModels`) and touch nothing else, but what the user changed by hand inside it is lost. Say so before a second run.
8. **Check.** Does everything stand on the ground, and is the size right next to a person (1.8 m), a door (2 m), a car (4.5 m)? Then look at the scene, or ask for a picture of it, before you say that it is done.

## In a chat, without the project's folder

There you cannot save anything into the project, and your sandbox may not reach mint.gg. The user's browser does.

1. If nothing says which engine it is, ask that one question.
2. Choose as above. The connector shows a model in 3D when the user wants to see it first.
3. Give a table: what it is for, the model's name and maker, its size, the link to its copy (a click downloads it) and the link to its picture: `pageUrl` for the connector's models, the `.webp` for the others.
4. Fill the script of the engine's reference with this list and give it as a file. The sizes are in `references/models.md`; `rootName` is the model's name without spaces and signs, every word with a capital letter (Low-Poly Red Fox: `LowPolyRedFox`, for the objects of the list: `police-car` is `PoliceCar`, or what stands behind `root=`).
5. Then the clicks from the reference: into which folder the downloaded files go, and how the script is run.

## How much a game takes

| | One model | All that is in view |
| --- | --- | --- |
| Roblox | 20,000 triangles in one mesh is its limit; every model here stays below it | Fewer is better on phones, where most players are |
| Phones | up to about 5,000 | about 100,000, each copy counted |
| Computers, consoles | up to 20,000 | a million and more |

Most low-poly models have fewer than 1,000 triangles, nearly all fewer than 8,000. Realistic ones have 2,000 to 20,000, usually about 12,000. `max_triangles` in a search leaves out what is too heavy.

**Never upload anything to somebody's account before they have said yes.** In Roblox every import is an upload for good; its page says how to ask.

## What the library does not have

- **Motions** beyond the 67 objects in the list that say `moves`: 39 characters that idle, walk, run, jump and fight, 15 cube animals that walk and run, chests that open. All other models stand still. Parts such as wheels are separate in some, see `parts`.
- Helicopters, motorcycles, excavators and forklifts, playgrounds, sports gear, most musical instruments, modern weapons. Whole rooms, floating platforms and terrain: build those from the engine's own blocks.
- Brands, and characters from films or games.
- One log cabin is no prop: `historic-timber-log-cabin` of the connector is the cabin of enslaved people from Point of Pines Plantation, scanned in the museum. Build another one, unless the game is about that history.

Say what is missing and offer the nearest thing. Never call a `related` model by the name that was asked for.

## Tell the user

Which models you chose and who made them, where the files are, what you could not find, what you changed (a size, a color), and what you could not check yourself.
