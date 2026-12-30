# 3D Models for Roblox, Unity, Unreal and Godot by Mint

Tell Claude what your game needs, and it finds real 3D models for it, prepares your project so that they stand in it in their real size with colliders, and tells you what is left to click. For Roblox Studio, Unity, Godot 4, Unreal Engine 5 and Blender. No account, no API key and no payment.

In the Claude apps open **Plugins** and search for "Mint". If the plugin's page does not say **Connected** under **Connectors** after you have added it, press **Connect** there once. In Claude Code:

```
/plugin install mint-game-models --marketplace mintdotgg/mint-threejs-skills
```

## Ask for it

- "Fill my Roblox forest with trees, foxes, deer and a tent."
- "Replace the grey boxes in this Unity scene with furniture for a living room."
- "I need a tractor, a barn and some animals for my Godot farm game, low-poly."
- "The model I imported is white and the size of a skyscraper. Can you fix that?"

## What is inside

| Part | What it does |
| --- | --- |
| Skill `3d-models-for-games` | Recognizes the engine, chooses models that fit together, imports and places them, checks size, ground and collision. In a chat without your project it gives you the links, the filled-in script and the clicks |
| Connector `mint-free-models` | Searches more than 700 models and shows one in 3D |
| List `models.md` | Nearly 1,300 more low-poly objects from the makers' own packs, with size, maker and source: from a fridge to a pirate ship, and 39 characters that walk |

The models come from Poly Haven, Kenney, Quaternius, Kay Lousberg (KayKit) and the Smithsonian. They are CC0: use them in games that you sell, without naming anybody. None of them is AI-generated.

For each model there is a copy for game engines: PNG or JPEG textures in place of WebP, which Unity's importer and Roblox do not read, the object's size in meters, and its root on the ground. In 21 of Kenney's older models we also repaired the colors, and his ten trees are green and brown instead of turquoise. In 48 models by Poly Haven, lamps, lanterns, clocks and torches among them, we put the maker's own transparency back: their glass was black. For the realistic ones the size is mostly the maker's. For the others it is ours, for what such an object usually measures, so it can be off by a fifth; the small `.json` beside each file says which.

## What it cannot do

- Move everything: 39 characters, 15 cube animals and a few chests and levers have motions, the rest stands still.
- Brands, or figures from films and games.
- Upload to Roblox for you: you import the files in Studio yourself, and what you import belongs to your account for good.

## What it sends, fetches and runs

- **Sent:** the words that Claude searches for and the name of a model it opens go to `https://mcp.mint.gg/mcp/library`, with the name and version of the app. Your project, your code and your conversation are not sent.
- **Fetched:** the model files that Claude chooses, from `https://mint.gg`.
- **Counted:** which tool was used, whether it found something and which model was opened, under a random session number, for up to seven years. Never the words you search for. [Privacy](https://docs.mint.gg/privacy)
- **Run:** nothing by itself. There are no hooks and no background processes. The skill shows Claude short scripts for your engine, which run in your project when you allow it.

## What we checked

Every copy of the connector's models was compared with its original in a picture, and of the objects in the list we looked at a picture of each. The scripts for Godot 4.8 and Blender 5.3 were run with these files, and in Godot the characters walk. We could not run Roblox Studio, Unity or Unreal: the script for Roblox went through Luau's compiler, and those for Unity and Unreal use only what their makers' own references describe (December 2026). Tell us if something is off.

Not affiliated with Roblox, Unity, the Godot Foundation, Epic Games or the Blender Foundation. Something wrong or missing? [Open an issue](https://github.com/mintdotgg/mint-threejs-skills/issues) or write to hello@mint.gg.
