# Mint Three.js Skills

[![Featured in Awesome AI Agents](https://img.shields.io/badge/Featured_in-Awesome_AI_Agents-2ea44f)](https://github.com/NipunaRanasinghe/awesome-ai-agents#-creative-agents)


Mint Three.js Skills helps coding agents build 3D apps and games faster. It is
designed as a companion to [Mint MCP](https://mcp.mint.gg/).

For placeholder or prototype assets that need no generation, the
[free CC0 model library](https://mint.gg/free-3d-models?ref=github-mint-threejs-skills)
has GLB files with direct download URLs listed in
[catalog.json](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/catalog.json). The same library also publishes 5,999+ CC0 [transparent 3D PNG cutouts](https://mint.gg/free-3d-models/png?ref=github-mint-threejs-skills) for UI icons and sprites, plus [free browser 3D tools](https://mint.gg/tools?ref=github-mint-threejs-skills) (GLB viewer, compressor, validator, and embed generator).

<p>
  <a href="https://play.mint.gg/vanguard-protocol"><img src="https://play.mint.gg/experience-assets/vanguard-protocol/social-card.webp" alt="Vanguard Protocol animated character roster" width="24%"></a>
  <a href="https://play.mint.gg/helios-form"><img src="https://play.mint.gg/experience-assets/helios-form/social-card.webp" alt="Helios Form orbital vehicle showroom" width="24%"></a>
  <a href="https://play.mint.gg/neon-relic"><img src="https://play.mint.gg/experience-assets/neon-relic/social-card.webp" alt="Neon Relic interactive science-fiction poster gallery" width="24%"></a>
  <a href="https://play.mint.gg/impossible-places"><img src="https://play.mint.gg/experience-assets/impossible-places/social-card.webp" alt="Impossible Places interactive Gaussian-splat travel magazine" width="24%"></a>
</p>

## Get Started

### 1. Install the skills and connect Mint MCP

From your project root, run one command. It installs Mint Three.js Skills,
adds Mint MCP for 3D asset generation, and sets up Codex, Claude Code, and
Cursor together. Requires Node.js 22.20 or later.

```bash
npx https://github.com/mintdotgg/mint-agent-skills/releases/download/v0.2.0/mintgg-setup-0.2.0.tgz
```

To set up one coding agent, add `--agent codex`, `--agent claude-code`, or
`--agent cursor`.

To install only the skills, for any coding agent:

```bash
npx skills add mintdotgg/mint-threejs-skills
```

Then connect Mint MCP from [mcp.mint.gg](https://mcp.mint.gg/).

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
- [Online 3D Modeler](https://mint.gg/online-3d-modeler) — generate and revise PBR GLB assets directly in your browser
- [GLB Viewer & Optimizer](https://mint.gg/glb-viewer) — inspect glTF/GLB textures, Draco/Meshopt compression, and animations locally
- [Text to 3D API](https://mint.gg/text-to-3d-api) & [Image to 3D API](https://mint.gg/image-to-3d-api) — programmatic GLB generation via REST
- [Free Three.js CC0 3D Models](https://mint.gg/free-3d-models/for/three-js) — 8,500+ public-domain 3D models (`GLB` on every model page; direct `FBX`, `OBJ+MTL`, `STL` & `USDZ` on eligible Mint originals)
- [Mint MCP Setup Guides](https://docs.mint.gg/integrations/mcp) — connect `https://mcp.mint.gg/mcp` or `https://mcp.mint.gg/mcp/3d` from Claude Code, Codex, Cursor, Factory Droid, Perplexity, VS Code, or Gemini/Antigravity
- [Try Mint Chat](https://mint.gg/chat) (start a first Low-tier GLB free; sign in free to download) & [No-Subscription Credit Packs from $5](https://mint.gg/packs) (never expire)
- [Three.js 3D Prompt Templates](https://mint.gg/prompts/threejs-web-hero-3d-prompts) & [AI 3D Prompt Library (1,800 Prompts)](https://mint.gg/prompts) — free Basic prompt templates, 600 Premium PBR blueprints, and Mint's [Text-to-3D Prompt Guide](https://mint.gg/guides/3d-model-prompt-guide)
