import { Color } from "three";

/**
 * A new color for one part of a texture, such as the leather of a sofa but not its wood. `paint` only multiplies: black stays black, and
 * everything the material covers takes the color. This goes through the texture once, gives each dot the new color with its old light and
 * shade, and leaves alone what looks like one of the colors in `keep`.
 *
 *   console.log(createDye(sofa.material()).colors);   // first: which colors the texture has, with their share. Here the wood is #411807
 *   const dye = createDye(sofa.material(), { keep: ["#411807"] });
 *   dye.use("#2f5a41"); sofa.redraw();       // green leather, the wood stays
 *   dye.use(null); sofa.redraw();            // as it came
 *   requestIdleCallback(() => dye.prepare("#8a4a22"));   // before somebody asks for it, so that the button answers at once
 *
 * Take the colors to keep from `colors`, not from a picture of the model, which light has made brighter. Raise `reach` when parts of them
 * change too, lower it when too much stays. The result looks right, but it is no measured color: say so in a shop.
 */
export function createDye(material, { keep = [], reach = 0.16, size = 1024 } = {}) {
  const original = material.map, scale = Math.min(1, size / Math.max(original.image.width, original.image.height));
  const width = Math.round(original.image.width * scale), height = Math.round(original.image.height * scale);
  const sheet = () => Object.assign(document.createElement("canvas"), { width, height });
  const pen = sheet().getContext("2d", { willReadFrequently: true });
  pen.drawImage(original.image, 0, 0, width, height);
  const { data } = pen.getImageData(0, 0, width, height), count = width * height;
  // Which hue a dot has, however dark it is. The added 3 keeps the noise of nearly black dots quiet.
  const hue = (r, g, b) => { const sum = r + g + b + 9; return [(r + 3) / sum, (g + 3) / sum, (b + 3) / sum]; };
  const bytes = color => new Color(color).convertLinearToSRGB().toArray().map(value => value * 255);
  const kept = keep.map(color => hue(...bytes(color))), stays = new Float32Array(count), light = new Float32Array(count), made = new Map();
  const found = new Map();
  let sum = 0, dots = 0;
  for (let at = 0; at < count; at += 1) {
    const r = data[at * 4], g = data[at * 4 + 1], b = data[at * 4 + 2], own = hue(r, g, b);
    const away = Math.min(Infinity, ...kept.map(other => Math.hypot(own[0] - other[0], own[1] - other[1], own[2] - other[2])));
    stays[at] = Math.min(1, Math.max(0, (reach - away) / (reach * 0.4)));
    light[at] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (!stays[at] && light[at] > 6) { sum += light[at]; dots += 1; }
    if (light[at] < 6) continue;
    const group = `${Math.round(own[0] * 9)} ${Math.round(own[1] * 9)}`, all = found.get(group) ?? [0, 0, 0, 0];
    all[0] += r; all[1] += g; all[2] += b; all[3] += 1;
    found.set(group, all);
  }
  const middle = sum / Math.max(1, dots);
  // In a nearly black texture most of the light and shade is noise, in a light one it is the material.
  const depth = Math.min(0.8, Math.max(0.28, middle / 110));
  const colors = [...found.values()].sort((a, b) => b[3] - a[3]).slice(0, 6).map(([r, g, b, dots]) => ({
    color: `#${[r, g, b].map(part => Math.round(part / dots).toString(16).padStart(2, "0")).join("")}`, share: Number((dots / count).toFixed(2)),
  }));

  function prepare(color) {
    if (made.has(color)) return made.get(color);
    const wanted = bytes(color), picture = new ImageData(new Uint8ClampedArray(data), width, height);
    for (let at = 0; at < count; at += 1) {
      const shade = Math.min(1.5, Math.max(0.6, (light[at] / middle) ** depth)), old = stays[at];
      for (let part = 0; part < 3; part += 1) picture.data[at * 4 + part] = data[at * 4 + part] * old + wanted[part] * shade * (1 - old);
    }
    const canvas = sheet(), texture = original.clone();
    canvas.getContext("2d").putImageData(picture, 0, 0);
    // The class of the old one: three.js renamed it in r188.
    texture.source = new original.source.constructor(canvas);
    texture.needsUpdate = true;
    made.set(color, texture);
    return texture;
  }
  return { colors, prepare, use(color) { material.map = color ? prepare(color) : original; } };
}
