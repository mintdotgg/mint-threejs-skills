---
name: threejs-website
description: Puts 3D on web pages with three.js, WebGL or React Three Fiber - product viewers, 3D configurators, landing page hero scenes, scroll scenes and model galleries that load fast, let the page scroll and work on phones and with a keyboard. Use when someone wants a 3D model on their site or shop, or when an embedded three.js scene slows the page down, catches the scroll wheel, looks dark or breaks on phones.
---

# 3D on a web page

On a page the 3D part is a guest: the page must load, scroll, and stay readable without it. `references/kit.md` beside this file contains `showcase.js` and `recolor.js` for the most common case: one model that people turn. Copy those modules into your project for product pages, galleries, and hero sections.

```html
<div id="chair" style="aspect-ratio: 4/3"><img src="chair-poster" alt="Green armchair" style="width: 100%; height: 100%; object-fit: contain" /></div>
```

```js
// Load after the page so three.js never delays first paint.
addEventListener("load", async () => {
  const { createShowcase } = await import("./showcase.js");
  const chair = createShowcase(document.querySelector("#chair"), { url: "/models/chair.glb", label: "Green armchair", onReady: () => console.log(chair.materials) });
  document.querySelector("#red").addEventListener("click", () => chair.paint("Fabric", "#8a2f2f"));
});
```

It loads the model when the container nears the viewport, keeps the poster image until the model fades in, frames any model automatically, renders on demand only, gently auto-rotates until interaction (respecting reduced motion), leaves scroll wheel and vertical swipes to the page, and rotates with arrow keys.

## The way there

1. **Ask what the 3D is for.** Product inspection, visual impression, or interaction? For a purely decorative impression, a short video or still image is often better, and it is honest to say so.
2. **Get the model.** Use the customer's own GLB, or search free CC0 placeholders with the `free-3d-models` skill. For an e-commerce store, clearly mark any placeholder that is not the exact product. For custom products without a model yet, a phone scan works for matte items, or a 3D freelancer/studio for complex items.
3. **Make it light.** Aim for 1 to 3 MB, under 100,000 triangles, and textures at most 2048 px. Optimize meshes and compress textures with glTF Transform or Blender; when using Meshopt compression, attach Three.js's `MeshoptDecoder` to `GLTFLoader`.
4. **Put a poster picture first.** `chair.snapshot()` captures the starting angle as a data URL. For a model of the free library, a picture without a background is ready (`free-3d-models`, "As a picture"), which also serves the other cards of a gallery and phones that should not load 3D. Give the container an explicit `aspect-ratio` so the poster aligns cleanly behind the canvas across viewports.
5. **Build it** with `references/kit.md` or the project's existing stack.
6. **Verify it** on desktop and narrow mobile screens: confirm page scrolling with wheel and touch drag, horizontal rotation, keyboard controls, graceful fallback when the model fails to load, and readable layout. State clearly what you could not verify (such as real iOS Safari hardware).

## React Three Fiber

If the site uses React, use React Three Fiber and drei with the same discipline:

```jsx
const Viewer = lazy(() => import("./viewer")); // keep three.js out of the initial bundle

<Canvas className="viewer" frameloop="demand" dpr={[1, 2]} camera={{ fov: 30 }}>
  <Suspense fallback={null}>
    <Stage environment={null} adjustCamera={1.2}><Model url="/models/chair.glb" /></Stage>
    <Environment><Lightformer intensity={2} position={[0, 4, 2]} scale={6} /></Environment>
  </Suspense>
  <OrbitControls makeDefault enablePan={false} enableZoom={false} minPolarAngle={0.3} maxPolarAngle={1.55} />
</Canvas>
```

```css
/* OrbitControls sets touch-action: none, which blocks vertical scrolling on phones. */
.viewer, .viewer * { touch-action: pan-y !important; }
```

In Next.js, load the viewer dynamically with SSR disabled inside a client component. Avoid remote HDR preset fetches from external CDNs; light the scene with `Lightformer` or a self-hosted HDR file.

## Color and parts

- Plain or light-textured material: `chair.paint("Fabric", "#8a2f2f")` by material name (`chair.materials` lists them).
- Dark or multi-colored texture (such as fabric and wood on one material): use `createDye` from `recolor.js` in `references/kit.md`, passing wood/trim hex values in `keep` so only the upholstery changes color. Prepare swatches lazily during idle time so clicks respond immediately.
- Code-recolored swatches are approximate; note this clearly for shops or use photographed per-color textures.
- Offer named preset color buttons rather than a freeform color picker.
- Toggle optional parts with `chair.model.getObjectByName("Armrest").visible = false` followed by `chair.redraw()`.

## Scroll scenes

- Use one fixed canvas behind content with `pointer-events: none` so the page scrolls natively.
- Drive progress from `scrollY` divided by section height and damp smoothly: `shown += (wanted - shown) * (1 - Math.exp(-8 * dt))`.
- Interpolate between two or three deliberate camera viewpoints tied to sections.
- Under `prefers-reduced-motion`, snap directly to viewpoints without animated motion.

## Limits to keep

| What | Limit |
| --- | --- |
| 3D scripts, compressed | Under 200 KB, deferred until after page load |
| WebGL canvases per page | One (browsers evict old contexts around 16). Use stills for galleries and open one viewer |
| Pixel ratio | `Math.min(devicePixelRatio, 2)` |
| Idle rendering | Zero frames when nothing moves (`frameloop="demand"`) |
| Essential text in canvas | None — keep headings and copy in HTML for accessibility and search |

## In Claude's chat

For an interactive artifact, build a single HTML file with a pinned Three.js import map from jsDelivr, inline `showcase.js` and `recolor.js` from `references/kit.md`, and embed the GLB on `globalThis.__files` as base64 with a small script, under its file name and ahead of the module (`showcase.js` reads it automatically without network fetches). Take the file that the user uploaded, or a placeholder from the folder `glb` of our public GitHub repository `mintdotgg/free-low-poly-models`, which the sandbox of a chat can usually reach.

## Before you hand over

Does the page still communicate clearly if the 3D model fails to load? Can users scroll past it with both wheel and touch? Is there a poster while loading? Did you check a narrow mobile viewport? Always state what you could not check.
