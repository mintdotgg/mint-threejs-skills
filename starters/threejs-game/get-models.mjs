// node get-models.mjs [--from folder]: puts the files named in models.json into public/models. Files that are already there stay.
// The name in the library is enough: { "file": "chest.glb", "slug": "pirate-gold-chest" }
// They come from mint.gg, or from the low-poly half of the library on GitHub where mint.gg cannot be reached, as in Claude's chat.
import { access, mkdir, readFile, writeFile } from "node:fs/promises";

const COPY = "mintdotgg/free-low-poly-models", at = process.argv.indexOf("--from"), from = at > 0 ? process.argv[at + 1] : null;
const folder = new URL("./public/models/", import.meta.url);
await mkdir(folder, { recursive: true });
const models = JSON.parse(await readFile(new URL("./models.json", import.meta.url), "utf8"));
// Every GLB begins with these four letters. An error page does not.
const isModel = bytes => bytes?.subarray(0, 4).toString() === "glTF";
const download = address => fetch(address).then(async answer => (answer.ok ? Buffer.from(await answer.arrayBuffer()) : null)).catch(() => null);

let failed = 0;
await Promise.all(models.map(async ({ file, slug, page, url }) => {
  if (!/^[\w-]+\.glb$/.test(file)) throw new Error(`"${file}" is no plain .glb file name.`);
  const target = new URL(file, folder);
  slug ??= (page ?? url).split("/").pop().replace(/\.glb$/, "");
  url ??= `https://mint.gg/free-3d-models/download/${slug}.glb`;
  if (await access(target).then(() => true, () => false)) return;
  let bytes = from ? await readFile(`${from}/glb/${slug}.glb`).catch(() => null) : null;
  if (!isModel(bytes)) bytes = await download(url);
  // The everyday objects of the plugin's list have an address of their own.
  if (!isModel(bytes)) bytes = await download(`https://mint.gg/paper-files/dec3512/${slug}.glb`);
  if (!isModel(bytes)) bytes = await download(`https://raw.githubusercontent.com/${COPY}/main/glb/${slug}.glb`);
  if (!isModel(bytes)) {
    failed += 1;
    console.error(`${file}: no GLB at ${url}`);
    return;
  }
  await writeFile(target, bytes);
  console.log(`${file}  ${Math.round(bytes.length / 1024)} KB`);
}));
if (failed) {
  console.error(`\nIf mint.gg cannot be reached from here, take the low-poly models from GitHub:
  git clone --depth 1 https://github.com/${COPY} ../low-poly
  npm run models -- --from ../low-poly`);
  process.exitCode = 1;
}
