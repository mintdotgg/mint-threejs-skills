# Mint Three.js Skills

[![Featured in Awesome AI Agents](https://img.shields.io/badge/Featured_in-Awesome_AI_Agents-2ea44f)](https://github.com/NipunaRanasinghe/awesome-ai-agents#-creative-agents)


Mint Three.js Skills helps coding agents build 3D apps and games faster. It is
designed as a companion to [Mint MCP](https://mcp.mint.gg/).

For placeholder or prototype assets that need no generation, the
[free CC0 model library](https://mint.gg/free-3d-models?ref=github-mint-threejs-skills)
has GLB files with direct download URLs listed in
[catalog.json](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/catalog.json). The same library also publishes 8,542 live CC0 [transparent-background 3D PNG cutouts](https://mint.gg/free-3d-models/png?ref=github-mint-threejs-skills) for UI icons and sprites, plus [free browser 3D tools](https://mint.gg/tools?ref=github-mint-threejs-skills) (GLB viewer, compressor, validator, and embed generator).

<p>
  <a href="https://play.mint.gg/vanguard-protocol"><img src="https://play.mint.gg/experience-assets/vanguard-protocol/social-card.webp" alt="Vanguard Protocol animated character roster" width="24%"></a>
  <a href="https://play.mint.gg/helios-form"><img src="https://play.mint.gg/experience-assets/helios-form/social-card.webp" alt="Helios Form orbital vehicle showroom" width="24%"></a>
  <a href="https://play.mint.gg/neon-relic"><img src="https://play.mint.gg/experience-assets/neon-relic/social-card.webp" alt="Neon Relic interactive science-fiction poster gallery" width="24%"></a>
  <a href="https://play.mint.gg/impossible-places"><img src="https://play.mint.gg/experience-assets/impossible-places/social-card.webp" alt="Impossible Places interactive Gaussian-splat travel magazine" width="24%"></a>
</p>

For a character that moves, take one of [five CC0 characters with a skeleton and 20 motions](https://github.com/mintdotgg/free-animated-3d-characters) and its third-person controller for three.js ([demo](https://mintdotgg.github.io/free-animated-3d-characters/)).

## Claude Plugin (`plugins/mint-threejs`)

For Claude, Claude Code, and Cowork, [`plugins/mint-threejs`](plugins/mint-threejs) bundles three skills (`threejs-game`, `threejs-website`, `free-3d-models`), a tested Vite + Three.js starter kit for desktop and mobile, and the no-account `mint-free-models` connector (`https://mcp.mint.gg/mcp/library`, 700+ human-made/scanned CC0 models from Poly Haven, Kenney, Quaternius, and the Smithsonian).

- Play four small demos built with the kit: [mintdotgg.github.io/mint-threejs-skills](https://mintdotgg.github.io/mint-threejs-skills/)

### Find a free GLB in Claude Code

Run these commands one at a time in Claude Code. The first adds this repository as a plugin marketplace. The second installs the Three.js plugin, including the free library connector.

```text
/plugin marketplace add mintdotgg/mint-threejs-skills
/plugin install mint-threejs@mint-threejs-skills
```

Start a new session or run `/reload-plugins`. Try this first request.

> Search the free library for a low-poly pine tree for my Three.js scene. Show a preview and the GLB link. If the closest match is a different tree, tell me which one.

The connector uses `search_free_3d_models` to find existing assets and `show_free_3d_model` to preview a result by slug. This workflow needs no Mint account, API key, or Credits. If you only need existing models, you can stop here.

## More Plugins for Claude in This Repository

Each works alone, in Claude Code and in the Claude apps, and needs no Mint account, API key or Credits.

- [3D models for games](plugins/mint-game-models): puts free CC0 models into Unity, Unreal Engine, Godot, Roblox Studio or Blender, in their real size and standing on the ground. `/plugin install mint-game-models --marketplace mintdotgg/mint-threejs-skills`
- [Vocabulary trainer](plugins/mint-vocabulary-trainer): learn words in any language with 280 everyday objects that you can turn in the chat. `/plugin install mint-vocabulary-trainer --marketplace mintdotgg/mint-threejs-skills`
- [3D museum](plugins/mint-3d-museum): 98 fossils, statues, inventions and clothes, scanned by the Smithsonian, with their stories, tours and lesson plans. `/plugin install mint-3d-museum --marketplace mintdotgg/mint-threejs-skills`

## Get Started

### 1. Install the skills and connect Mint MCP

Mint's main MCP server (`https://mcp.mint.gg/mcp`) includes three zero-Credit tools that work immediately without signing in: `search_free_3d_models` (9,000+ free CC0 GLB models), `show_free_3d_model` (interactive 3D preview), and `make_simple_3d_model` (250 customizable game and printable GLB/STL/3MF parts such as gears, boxes, stands, and nameplates). For scripts and code without MCP, query `https://mint.gg/free-3d-models/search.json?q=pine+tree` with no API key. Sign in with OAuth on the same server only when you want custom AI-generated 3D models (`start_modeler_generation`, paid Credits; Low builds use up to 2,000 Credits; one-time [Credit Packs from $5](https://mint.gg/packs) for 5,000 non-expiring Credits, or [Explorer plans ($20/mo or less, 24,000 Credits/mo)](https://mint.gg/pricing)).

**Add in Claude (choose Continue → Sign in now / Register automatically → Add → Connect):** [Full Mint MCP](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Mint&connectorUrl=https%3A%2F%2Fmcp.mint.gg%2Fmcp) (`https://mcp.mint.gg/mcp`) · [Mint Free 3D Models](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Mint%20Free%203D%20Models&connectorUrl=https%3A%2F%2Fmcp.mint.gg%2Fmcp%2Flibrary) (`https://mcp.mint.gg/mcp/library`, no account) · [Mint 3D Print Maker](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Mint%203D%20Print%20Maker&connectorUrl=https%3A%2F%2Fmcp.mint.gg%2Fmcp%2Fprint) (`https://mcp.mint.gg/mcp/print`, 200+ parametric STL/3MF parts, no account).

To add Mint MCP directly in Claude Code:

```bash
claude mcp add --transport http mint https://mcp.mint.gg/mcp
```

Or run one command from your project root to install Mint Three.js Skills and connect Mint MCP across Codex, Claude Code, and Cursor together.

Requires Node.js 22.20 or later:

```bash
npx https://github.com/mintdotgg/mint-agent-skills/releases/download/v0.2.0/mintgg-setup-0.2.0.tgz
```

To set up one coding agent, add `--agent codex`, `--agent claude-code`, or
`--agent cursor`.

To install only the skills, for any coding agent:

```bash
npx skills add mintdotgg/mint-threejs-skills
```

Then connect Mint MCP from [mcp.mint.gg](https://mcp.mint.gg/?utm_source=github&utm_medium=referral&utm_campaign=threejs_skills#install).

### 2. Sign in to Mint

Open or restart your coding agent in the project and sign in to Mint. The
installer prints the sign-in step for each agent.

### 3. Use Mint Three.js Skills And Mint MCP

For a general 3D app:

```text
Use Mint Three.js Skills (mint-threejs-skills) and Mint MCP to build a
responsive Three.js product configurator with model variants, material
selection, annotations, and camera presets.
```

For a game:

```text
Use Mint Three.js Skills (mint-threejs-skills) and Mint MCP to build a polished
Three.js hover-racing game with a complete playable loop, responsive controls,
game UI, production assets, and release verification.
```

For an existing project:

```text
Use Mint Three.js Skills (mint-threejs-skills) and Mint MCP to inspect this
project, preserve its current stack, fix the interaction and rendering issues,
and verify the changed user journey.
```

## Acknowledgments

Mint Three.js Skills combines and adapts these open source skills. It is
generalized beyond games and designed specifically for use with Mint MCP as its
3D asset production pipeline.

- [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills)
- [GameBlocks](https://github.com/xt4d/GameBlocks/tree/main)
- [Threejs-Awesome-Graphics-Agent-Skills](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills)

## Mint Browser 3D Tools & API

- [Best AI 3D Model Generator Right Now (Dec 2026)](https://mint.gg/best-ai-3d-model-generators) & [Meshy vs Tripo vs Rodin vs Hunyuan3D Comparison](https://mint.gg/compare/meshy-vs-tripo-vs-rodin-vs-hunyuan3d) — side-by-side vendor facts, blind-vote arenas, and [measured 4-generator ISS GLB study](https://mint.gg/compare/mint-vs-meshy-tripo-rodin)
- [Image to 3D](https://mint.gg/image-to-3d) & [Text to 3D](https://mint.gg/text-to-3d) — generate and revise PBR GLB assets directly in your browser (Mint account + paid Credits; Low builds use up to 2,000 Credits; Credit Packs from $5)
- Free local browser tools (no upload, no account): [Online 3D Viewer](https://mint.gg/3d-viewer) · [GLB Editor](https://mint.gg/glb-editor) · [glTF validator](https://mint.gg/gltf-validator) · [Polygon Reducer](https://mint.gg/polygon-reducer) · [FBX Viewer](https://mint.gg/fbx-viewer) · [GLB to FBX](https://mint.gg/glb-to-fbx) · [glTF to FBX](https://mint.gg/gltf-to-fbx) · [OBJ to GLB](https://mint.gg/obj-to-glb) · [GLB to OBJ converter](https://mint.gg/glb-to-obj) · [GLB to STL converter](https://mint.gg/glb-to-stl) · [Voxelizer](https://mint.gg/voxelizer) — inspect, validate, decimate, voxelize, and convert meshes locally
- Printable, avatar & skin makers (free in your browser, no account): [3MF Viewer](https://mint.gg/3mf-viewer) · [STL Repair](https://mint.gg/stl-repair) · [free online STL editor](https://mint.gg/stl-editor) · [Gridfinity Generator](https://mint.gg/gridfinity-generator) · [Lithophane Maker](https://mint.gg/lithophane-maker) · [JPG to STL](https://mint.gg/jpg-to-stl) · [Image to Minecraft Skin](https://mint.gg/image-to-minecraft-skin) · [Roblox Avatar Maker](https://mint.gg/roblox-avatar-maker) · [Roblox Animation Maker](https://mint.gg/roblox-animation-maker) · [VTuber Model Maker](https://mint.gg/vtuber-model-maker)
- [Best 3D Tools by Task](https://mint.gg/best-3d-tools) & [Game-Ready Assets Checklist](https://mint.gg/game-ready-assets) — polycount, scale, PBR, and export budgets for Three.js, Unity, Unreal Engine, and Blender
- [Text to 3D API](https://mint.gg/text-to-3d-api) & [Image to 3D API](https://mint.gg/image-to-3d-api) — programmatic GLB generation via REST (Mint account + paid Credits; Low builds use up to 2,000 Credits; Credit Packs from $5)
- [free GLB models](https://mint.gg/free-glb-models) · [free CC0 3D models](https://mint.gg/free-cc0-3d-models) · [low poly 3D models](https://mint.gg/free-low-poly-3d-models) · [Free Three.js CC0 3D Models](https://mint.gg/free-3d-models/for/three-js) · [Blender](https://mint.gg/free-3d-models/for/blender) · [Free STL 3D Models](https://mint.gg/free-3d-models/format/stl) — 9,659 public-domain 3D models (8,938 Mint originals + 721 external CC0 GLB imports; `GLB` on every model page; direct `FBX`, `OBJ+MTL`, `STL` & `USDZ` on eligible Mint originals, no account)
- Mint [3D MCP server](https://mint.gg/3d-mcp-server?utm_source=github&utm_medium=referral&utm_campaign=threejs_skills) & [Mint MCP Setup Guides](https://docs.mint.gg/integrations/mcp) — connect `https://mcp.mint.gg/mcp` from Claude Code, Codex, Cursor, ChatGPT, VS Code, or Gemini/Antigravity (3 zero-Credit tools work without signing in: `search_free_3d_models`, `show_free_3d_model`, `make_simple_3d_model`; custom AI generation uses a Mint account + paid Credits, Low builds up to 2,000 Credits, Credit Packs from $5)
- [Generate with Mint Chat](https://mint.gg/chat) · [One-time Credit Packs from $5](https://mint.gg/packs) (5,000 Credits, never expire, no subscription) · [Compare plans](https://mint.gg/pricing) (Explorer plans $20/mo or less, 24,000 Credits/mo)
- [CC0 3D Model Packs & Asset Vaults](https://mint.gg/bundles) — one-time CC0 GLB ZIP bundles ($19–$49, no subscription)
- [Custom 3D Modeling Service](https://mint.gg/3d-modeling-service) — human-finished custom 3D models ($79 one custom model with preview before payment · $490 ten-pack · $990 25-pack · $990/mo Studio)
- [Three.js 3D Prompt Templates](https://mint.gg/prompts/threejs-web-hero-3d-prompts) & [AI 3D Prompt Library (1,800 Prompts)](https://mint.gg/prompts) — free Basic prompt templates, 600 Premium PBR blueprints, and Mint's [Text-to-3D Prompt Guide](https://mint.gg/guides/3d-model-prompt-guide)
