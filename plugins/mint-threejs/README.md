# Three.js Games and 3D Sites by Mint

Ask Claude for a three.js game and you often get cubes on a gray plane. With this plugin it builds with real models in their real size, good light, tested controls and sound, on a computer and on a phone.

Claude wrote Parcel Dash with these skills from a two-sentence prompt. [Play four example games in your browser](https://mintdotgg.github.io/mint-threejs-skills/).

## What you can ask for

- "Make a browser game where I drive a delivery van through a small town."
- "Build a 3D platformer with a knight who runs and jumps, and hidden treasure chests."
- "Put this GLB on my product page, with three colors to choose from."
- "My three.js models are black and the wrong size. Fix it."
- "Find free low-poly trees and a barn for my scene."
- "Show me a triceratops skeleton. I want to see it from all sides."

## What is inside

| Skill | What it does |
| --- | --- |
| `threejs-game` | Builds a playable game on a small starter kit: light and shadows, models in meters, walking, driving, cameras, keys, gamepad and touch, synthesized audio, start and end screens. Includes recipes for racing, platforms, shooting, runners, tower defense, and first person |
| `threejs-website` | Puts a model on a web page: loads only when nearby, frames itself, leaves the page free to scroll, works with keyboard navigation, and supports material recoloring. Includes notes for React Three Fiber |
| `free-3d-models` | Finds models in the free library and explains how to use them in three.js, Babylon.js, Unity, Unreal, Godot, or Blender |

The included connector `mint-free-models` searches more than 700 CC0 models by Poly Haven, Kenney, and Quaternius, plus museum scans from the Smithsonian Institution, and shows them in 3D in the conversation. A list in the plugin adds nearly 1,300 everyday low-poly objects by Kenney, Quaternius and Kay Lousberg (KayKit), among them 39 figures that walk, run, jump and fight. People made or scanned all of them. None is AI-generated. CC0 means you may use them in commercial work without attribution.

No account, no API key, and no payment are needed. In the Claude apps open the plugin once after you have added it: if it does not say **Connected** under **Connectors**, press **Connect** there.

## What it sends and runs

- **Sent:** the words Claude searches for and the slug of a model it opens go to `https://mcp.mint.gg/mcp/library`. Mint counts which tool was used, whether it found something and which model was opened, under a random session number, for up to seven years. It never stores the words. Your code and conversation are not sent.
- **Fetched:** the model files that Claude picks for your project, from `https://mint.gg`, or from our public repository [free-low-poly-models](https://github.com/mintdotgg/free-low-poly-models) where mint.gg is out of reach, as in a chat. They are GLB files, data and no code.
- **Run:** nothing by itself. There are no hooks and no background processes. The skills provide browser Three.js reference modules and guidance for your project.

## Good to know

- There are no roads and no terrain in the library; the kit builds them from simple shapes.
- Only the figures of the list have motions. The others stand still, and the kit lets them hop and sway. An animated GLB of your own works, too.
- Any GLB file works, not only models from the free library.
- The kit needs a browser with WebGL 2, which every current browser supports.
- Something wrong or missing? [Open an issue](https://github.com/mintdotgg/mint-threejs-skills/issues) or write to hello@mint.gg.

Made by FKR Inc ([Mint](https://mint.gg)). The kit code is MIT-licensed and the models are CC0. [Privacy](https://docs.mint.gg/privacy)
