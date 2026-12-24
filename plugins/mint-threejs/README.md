# Three.js Games and 3D Sites by Mint

Ask Claude for a three.js game and you often get cubes on a gray plane. With this plugin it builds with real models in their real size, good light, tested controls and
sound, on a computer and on a phone.

![A delivery truck full of parcels drives through a small low-poly town, with a map and a glowing circle where the next parcel goes](images/parcel-dash.jpg)

Claude (Sonnet 5.6) wrote this game with the plugin, in one go, from these words: "Make me a browser game where I drive a delivery van through a small town and bring parcels to houses
before the time runs out. It should look nice and work on my phone too." [Play it, and three more, in your browser](https://mintdotgg.github.io/mint-threejs-skills/).

## What you can ask for

- "Make a browser game where I drive a delivery van through a small town."
- "Build a 3D platformer with a knight and hidden treasure chests."
- "Put this GLB on my product page, with three colors to choose from."
- "My three.js models are black and the wrong size. Fix it."
- "Find free low-poly trees and a barn for my scene."

![A tractor drives towards a flock of sheep, with a barn, a windmill and trees behind](images/sheep-rush.jpg)

*Sheep Rush, the starter that comes with the plugin.*

## What is inside

| Skill | What it does |
| --- | --- |
| `threejs-game` | Builds a playable game on a small starter kit: light and shadows, models in meters, walking, driving, cameras, keys, gamepad and touch, sounds without files, start and end screens. With recipes for racing, platforms, shooting, runners, tower defense and first person |
| `threejs-website` | Puts a model on a web page: loads only when it is near, frames itself, leaves the page free to scroll, works with the keyboard, takes new colors. With notes for React Three Fiber |
| `free-3d-models` | Finds models in the free library and uses them in three.js, Babylon.js, Unity, Unreal, Godot or Blender |

The connector `mint-free-models` searches more than 700 CC0 models by Poly Haven, Kenney and Quaternius and scans of the Smithsonian Institution, and shows them in 3D in the
conversation. People made or scanned all of them. None is AI-generated. CC0 means that you may use them in commercial work without naming anybody.

No account, no key and no payment are needed.

To install it from GitHub, in Claude Code:

```
/plugin install mint-threejs --marketplace mintdotgg/mint-threejs-skills
```

## What it sends, downloads and runs

- **Sent:** the words Claude searches for and the name of a model it opens go to `https://mcp.mint.gg/mcp/library`. Mint counts the calls and does not store the words. Your code
  and your conversation are not sent.
- **Downloaded:** the models you use, from `mint.gg` into your project. The starter's `get-models.mjs` does it when Claude runs `npm run models`, and takes only the files that are named in
  `models.json`.
  Where mint.gg cannot be reached, as in Claude's chat, the low-poly models come from their copy on GitHub, [free-low-poly-models](https://github.com/mintdotgg/free-low-poly-models).
- **Run:** nothing by itself. There are no hooks and no background processes. The starter uses `three` and `vite` in your project, in the versions its `package.json` names. `single.mjs`
  writes your built game into one HTML file. The optional `check.mjs` opens your game in a local browser with Playwright, if you have it, and saves pictures.

## Good to know

- The library has no ordinary houses or roads. The kit builds them from simple shapes.
- The library's figures do not move their limbs. The kit lets them hop and sway like toys. For walking figures Claude can use an animated GLB of your own.
- Any GLB file works, not only those of the library: put it into `public/models`. If you need an object nobody has made yet, Mint can make it from a sentence. That is a paid service with
  an account of its own and not part of this plugin: [how to connect it](https://docs.mint.gg/integrations/claude-code).
- The kit needs a browser with WebGL 2, which is every current one.
- Something wrong or missing? [Open an issue](https://github.com/mintdotgg/mint-threejs-skills/issues) or write to hello@mint.gg.

Made by [Mint](https://mint.gg), a 3D tool. The code is under the MIT license, the models are CC0. [Privacy](https://docs.mint.gg/privacy)
