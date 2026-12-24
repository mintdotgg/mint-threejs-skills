---
name: threejs-website
description: Puts 3D on web pages with three.js or React Three Fiber - product viewers, color configurators, hero scenes, scroll scenes and model galleries that load fast, let the page scroll and work on phones and with a keyboard. Use when someone wants a 3D model on their site or shop, or when an embedded three.js scene slows the page down, catches the scroll wheel, looks dark or breaks on phones.
---

# 3D on a web page

On a page the 3D part is a guest: the page must load, scroll and be readable without it. `starters/threejs-website/kit/showcase.js` in `https://github.com/mintdotgg/mint-threejs-skills` (`git clone --depth 1`) does that for the most common case, one model that people
turn. Copy `starters/threejs-website/kit/` into the project and use it for product pages, galleries and hero areas.

```html
<div id="chair" style="aspect-ratio: 4/3"><img src="chair.webp" alt="Green armchair" style="width: 100%; height: 100%; object-fit: contain" /></div>
```

```js
// After the page, so that three.js never delays it.
addEventListener("load", async () => {
  const { createShowcase } = await import("./showcase.js");
  const chair = createShowcase(document.querySelector("#chair"), { url: "/models/chair.glb", label: "Green armchair", onReady: () => console.log(chair.materials) });
  document.querySelector("#red").addEventListener("click", () => chair.paint("Fabric", "#8a2f2f"));
});
```

It loads the model when the element comes near the screen, keeps the picture until the model has faded in, frames any model by itself, draws only when something changes, turns slowly
until somebody takes hold of it (not for people who asked for less motion), leaves the wheel and vertical swipes to the page, and turns with the arrow keys.

## The way there

1. **Ask what the 3D is for.** Understanding a product, a first impression, or play? For a first impression alone, a short video or a picture is often better, and it is honest to say so.
2. **Get the model.** The customer's own GLB, or one from the skill `free-3d-models`. For a shop it must be the real product. A similar chair is not the chair: with a model that only
   stands in, say so to the customer and on the page. No model yet? One or two simple products: a phone scan (good for matte things, poor for glass and chrome) or a freelancer. Many every
   month: a studio, or a service by the month such as [Mint's](https://mint.gg/3d-modeling-service), which is paid. Let the user decide.
3. **Make it light.** Aim at 1 to 3 MB and 100,000 triangles for a product, textures of 2048 pixels at most. `npx @gltf-transform/cli optimize in.glb out.glb --texture-compress webp` does most
   of it. That command adds Meshopt compression: then pass `loader: new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)` (`three/addons/libs/meshopt_decoder.module.js`), or add
   `--compress false`.
4. **Put a picture first.** `chair.snapshot()` gives the start view as a WebP data URL (`starters/threejs-website/kit/check-page.mjs` saves it as `poster.webp` when the page sets `window.__showcase = chair`). It
   lies exactly behind the model only if the element has the same shape on every screen, so give it an `aspect-ratio`.
5. **Build it** with the kit, or with the project's own stack.
6. **Check it.** `node check-page.mjs http://localhost:4173/ --on "#chair"` opens the built page as a computer and as a phone, scrolls past the model with the wheel and with a finger, turns
   it, uses the keys, blocks the model, and measures a slow line. It needs Playwright; ask before you install it. Then look at its pictures. It cannot test Safari or a real phone: say so.

## React Three Fiber

If the site is React, use `@react-three/fiber` and `@react-three/drei` instead of the kit, with the same manners:

```jsx
const Viewer = lazy(() => import("./viewer"));               // three.js stays out of the first load

<Canvas className="viewer" frameloop="demand" dpr={[1, 2]} camera={{ fov: 30 }}>
  <Suspense fallback={null}>
    <Stage environment={null} adjustCamera={1.2}><Model url="/models/chair.glb" /></Stage>
    <Environment><Lightformer intensity={2} position={[0, 4, 2]} scale={6} /></Environment>
  </Suspense>
  <OrbitControls makeDefault enablePan={false} enableZoom={false} minPolarAngle={0.3} maxPolarAngle={1.55} />
</Canvas>
```

```css
/* OrbitControls writes touch-action: none onto its element, and then nobody can scroll past the model with a finger. */
.viewer, .viewer * { touch-action: pan-y !important; }
```

In Next.js load the viewer with `dynamic(() => import("./viewer"), { ssr: false })` inside a client component. The presets of drei's `<Environment>` come from somebody else's server: draw the
light with `Lightformer`, as above, or keep an HDR file in the project.

## Color and parts

- One plain material for the part: `chair.paint("Fabric", "#8a2f2f")` by its name in the file (`chair.materials` lists them). It multiplies, so it suits light or gray textures.
- A dark or colored texture, or one material for fabric and wood together: `starters/threejs-website/kit/recolor.js`. `createDye(chair.material("Fabric"), { keep: ["#411807"] })` gives the texture a new color with
  its old light and shade and leaves alone what looks like the colors in `keep`. Print `createDye(...).colors` first: it lists what is in the texture, and the wood is one of them. Prepare the colors in `requestIdleCallback`, so that a press answers at once. Look at every color.
- A color made by code is close, not exact. For a shop say so, or use textures photographed or made for each color.
- Offer real choices only, as buttons with a name, not as a free color field.
- Parts that come and go: `chair.model.getObjectByName("Armrest").visible = false`, then `chair.redraw()`.

## Scroll scenes

- One fixed canvas behind the text, `pointer-events: none`. The page keeps its normal height and scrolls by itself. Never take the wheel away.
- Progress is `scrollY` divided by the height of the section. Follow it smoothly: `shown += (wanted - shown) * (1 - Math.exp(-8 * dt))`.
- Move the camera along two or three fixed views instead of a free path. Each view belongs to one paragraph.
- With `prefers-reduced-motion`, show the views without moving between them.

## Limits to keep

| What | Limit |
| --- | --- |
| Scripts for the 3D part, compressed | 200 KB, loaded after the page |
| Canvases on one page | One. Browsers drop the oldest after about 16. For a gallery show pictures and open one viewer |
| Pixels | `Math.min(devicePixelRatio, 2)` |
| Drawing while nothing moves | None |
| Text inside the canvas | None that matters. Search engines and screen readers cannot read it |

## In Claude's chat

The page becomes an artifact, one HTML file that may not fetch files. Make a Vite project (`package.json`, `vite.config.js`, and `single.mjs` from `starters/threejs-game/` in `https://github.com/mintdotgg/mint-threejs-skills` will do), put the model into
`public/models` and run `node single.mjs`. It writes `dist/single.html`: your code as readable text, three.js from cdn.jsdelivr.net, the model inside, and
`showcase.js` finds it there by its file name. The user's own GLB is among the uploads. Pictures: small ones as data URLs in the HTML. Publish that file, and for a change edit the source and run it again.

## Before you hand over

Does the page still say everything when the model does not load? Can you scroll past it with a finger and with a wheel? Is there something to see while it loads? Did you look at it on a
narrow screen? Say what you could not check.
