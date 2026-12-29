// The first appearance of these surfaces can otherwise block the main
// thread on a full WebP decode. Select by model, not by the changing image
// IDs. Small textures and sharp UI lettering keep their normal import.
import { readdir } from "node:fs/promises";
import { join } from "node:path";

const streaming: Record<string, string[]> = {
  highland: ["ground"],
  seafront: ["ground"],
  waterfront: ["ground"],
  festival: ["booth0"],
  lawns: ["lawn"],
  stadium: ["turf"],
  stars: ["floor", "planet0"],
  bells: ["floor", "bell0"],
  countryside: ["grass"],
  lodges: ["rug"],
  railway: ["platform"],
  grove: ["ground"],
  hall: ["floor"],
  gallery: ["corridor4"],
  class0: ["window"],
  class1: ["window"],
  class2: ["window"],
  glasshouse: ["house"],
  hillroad: ["lane0"],
  farmplants: ["hay"],
};

type Model = { surfaces: Array<{ picture?: string }> };

async function compressedOnGpu() {
  const selected = new Set<string>();
  for (const [archive, prefixes] of Object.entries(streaming)) {
    const file = Bun.file("assets/art/" + archive + ".wsp");
    const bytes = Buffer.from(
      Bun.zstdDecompressSync((await file.bytes()).subarray(4)),
    );
    const header = JSON.parse(
      bytes.toString("utf8", 4, 4 + bytes.readUInt32LE()),
    );
    const objects: Record<string, Model> = header.objects;
    for (const [name, model] of Object.entries(objects)) {
      if (!prefixes.some((prefix) => name.startsWith(prefix))) continue;
      for (const surface of model.surfaces) {
        if (!surface.picture) continue;
        const path = "assets/art/" + surface.picture + ".webp";
        // The large, mostly clear glasshouse pane is cheap on disk but
        // still needs a 1536 by 768 image decoded at the doorway.
        const minimum = archive === "glasshouse" ? 16_000 : 30_000;
        if (Bun.file(path).size >= minimum) {
          selected.add(path + ".import");
        }
      }
    }
  }
  return selected;
}

const check = process.argv.includes("--check");
const selected = await compressedOnGpu();
const settings = ["assets/sky.png.import"];
for (const folder of ["assets/art", "assets/atlas", "assets/effects"]) {
  for (const name of await readdir(folder)) {
    if (name.endsWith(".webp.import")) settings.push(join(folder, name));
  }
}
let changed = 0;
for (const path of settings) {
  const data = await Bun.file(path).text();
  const mode = selected.has(path) ? 2 : 1;
  const clean = data
    .replace("detect_3d/compress_to=1", "detect_3d/compress_to=0")
    .replace("mipmaps/generate=false", "mipmaps/generate=true")
    .replace(/^compress\/mode=\d+$/m, "compress/mode=" + mode)
    .replace("compress/lossy_quality=0.7", "compress/lossy_quality=0.92");
  if (clean !== data) {
    changed++;
    if (check) {
      console.error("Out of date texture settings", path);
    } else {
      await Bun.write(path, clean);
    }
  }
}
for (const path of selected) {
  if (!settings.includes(path))
    throw new Error("Missing texture import " + path);
}
console.log(
  "Texture imports",
  settings.length,
  "GPU-compressed",
  selected.size,
  "changed",
  changed,
);
if (check && changed) {
  throw new Error("Run tools/textures after importing new artwork");
}
