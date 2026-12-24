// node single.mjs (npm run single): writes dist/single.html, the page as ONE file, for an artifact in Claude's chat, an attachment or a double click.
// Your code and the kit stand in it as readable text, three.js comes from jsDelivr in the version of this project, and the models are inside, because an
// artifact may not fetch files. Change the source and run this again, not the file. Works for any Vite project with its models in public/models.
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { build } from "vite";

await build({ logLevel: "warn", build: { minify: false, rolldownOptions: { external: /^three(\/|$)/, output: { codeSplitting: false } } } });

const { version } = JSON.parse(await readFile(new URL("./node_modules/three/package.json", import.meta.url), "utf8")), three = `https://cdn.jsdelivr.net/npm/three@${version}/`;
const dist = new URL("./dist/", import.meta.url), text = name => readFile(new URL(name, dist), "utf8");
let page = await text("index.html");
/** Puts a file in the place of the tag that loads it. */
async function put(pattern, wrap) {
  for (const [tag, address] of [...page.matchAll(pattern)]) {
    const content = await text(address);
    page = page.replace(tag, () => wrap(content));
  }
}
await put(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/g, code => `<script type="module">\n${code.replaceAll("</script", "<\\/script").replaceAll("<!--", "<\\!--")}</script>`);
await put(/<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/g, style => `<style>\n${style}</style>`);

const names = (await readdir(dist, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile()).map(entry => entry.name);
const models = await readdir(new URL("models/", dist)).then(all => all.filter(name => name.endsWith(".glb")), () => []);
const packed = await Promise.all(models.map(async name => `"${name}": "${(await readFile(new URL(`models/${name}`, dist))).toString("base64")}"`));
const imports = JSON.stringify({ imports: { three: `${three}build/three.module.js`, "three/addons/": `${three}examples/jsm/` } });
page = page.replace(/<script/, first => `<script type="importmap">${imports}</script>\n    ${first}`);
// At the very end, so that whoever reads the page meets the code first. The program waits for it.
page = page.replace(/<\/body>/, last => `<script>\nglobalThis.__files = {\n${packed.join(",\n")}\n};\n</script>\n  ${last}`);
await writeFile(new URL("single.html", dist), page);

const { size } = await stat(new URL("single.html", dist)), missing = names.filter(name => !/\.(glb|js|css|html)$/.test(name));
console.log(`dist/single.html  ${(size / 1024 / 1024).toFixed(1)} MB, with ${models.length} models inside`);
if (names.filter(name => name.endsWith(".js")).length > 1) console.log("There is more than one script file. Update Vite to version 8, or import everything at the top instead of with import().");
if (missing.length) console.log(`Not inside, because the page loads them by itself: ${missing.join(", ")}`);
