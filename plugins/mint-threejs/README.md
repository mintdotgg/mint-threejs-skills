# Three.js Games and 3D Sites by Mint

Ask Claude for a three.js game and you often get cubes on a gray plane. With this plugin it builds with real models in their real size, good light, tested controls and sound, on a computer and on a phone.

![A delivery truck full of parcels drives through a small low-poly town, with a map and a glowing circle where the next parcel goes](images/parcel-dash.jpg)

Claude wrote this game with the plugin from these words: "Make me a browser game where I drive a delivery van through a small town and bring parcels to houses before the time runs out. It should look nice and work on my phone too." [Play it, and three more, in your browser](https://mintdotgg.github.io/mint-threejs-skills/).

## What you can ask for

- "Make a browser game where I drive a delivery van through a small town."
- "Build a 3D platformer with a knight and hidden treasure chests."
- "Put this GLB on my product page, with three colors to choose from."
- "My three.js models are black and the wrong size. Fix it."
- "Find free low-poly trees and a barn for my scene."

![A tractor drives towards a flock of sheep, with a barn, a windmill and trees behind](images/sheep-rush.jpg)

*Sheep Rush, the starter kit included in the plugin.*

## What is inside

| Skill | What it does |
| --- | --- |
| `threejs-game` | Builds a playable game on a small starter kit: light and shadows, models in meters, walking, driving, cameras, keys, gamepad and touch, sounds without files, start and end screens. Includes recipes for racing, platforms, shooting, runners, tower defense, and first person |
| `threejs-website` | Puts a model on a web page: loads only when nearby, frames itself, leaves the page free to scroll, works with keyboard navigation, and supports material recoloring. Includes notes for React Three Fiber |
| `free-3d-models` | Finds models in the free library and explains how to use them in three.js, Babylon.js, Unity, Unreal, Godot, or Blender |

The included connector `mint-free-models` searches more than 700 CC0 models by Poly Haven, Kenney, and Quaternius, plus museum scans from the Smithsonian Institution, and shows them in 3D in the conversation. People made or scanned all of them. None is AI-generated. CC0 means you may use them in commercial work without attribution.

No account, no API key, and no payment are needed.

To install from GitHub in Claude Code:

```text
/plugin install mint-threejs --marketplace mintdotgg/mint-threejs-skills
```

## What it sends, downloads, and runs

- **Sent:** the words Claude searches for and the slug of a model it opens go to `https://mcp.mint.gg/mcp/library`. Call counts are tracked without storing search queries. Your code and conversation are not sent.
- **Downloaded:** only the GLB models you choose to fetch from `mint.gg` into your project.
- **Run:** nothing by itself. There are no hooks and no background processes. The starter kit uses `three` and `vite` in your project when you choose to run it. `single.mjs` bundles a built page into one HTML file. The optional `check.mjs` opens your built page locally in Playwright if installed.

## Good to know

- The library has no ordinary houses or roads; the kit builds them from simple shapes.
- The library's figures do not have skeletal rigs; the kit animates them with hops and sway, or you can supply any animated GLB of your own in `public/models`.
- Any GLB file works, not only models from the free library.
- The kit needs a browser with WebGL 2, which every current browser supports.
- Something wrong or missing? [Open an issue](https://github.com/mintdotgg/mint-threejs-skills/issues) or write to hello@mint.gg.

Made by FKR Inc ([Mint](https://mint.gg)). The kit code is MIT-licensed and the models are CC0. [Privacy](https://docs.mint.gg/privacy)
