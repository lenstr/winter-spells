import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { rooflines } from "./rooflines";

const folder = "assets/art";
const names = await readdir(folder);
const images = new Set<string>();
let models = 0;
let bytes = 0;
for (const name of names.filter((file) => file.endsWith(".wsp"))) {
  const path = join(folder, name);
  const buffer = Buffer.from(await Bun.file(path).bytes());
  const raw = Buffer.from(Bun.zstdDecompressSync(buffer.subarray(4)));
  if (raw.byteLength !== buffer.readUInt32LE()) {
    throw new Error("Broken size " + path);
  }
  bytes += buffer.length;
  const start = raw.readUInt32LE() + 4;
  const index = JSON.parse(raw.toString("utf8", 4, start));
  for (const [hash, span] of Object.entries(index.ranges) as [
    string,
    number[],
  ][]) {
    const [offset, length] = span;
    const block = raw.subarray(start + offset, start + offset + length);
    if (block.length !== length || Bun.hash(block).toString(36) !== hash) {
      throw new Error("Broken stream " + path);
    }
  }
  for (const object of Object.values(index.objects ?? {}) as {
    surfaces: {
      style: string;
      picture: string;
      mask?: string;
      arrays: Record<string, string>;
    }[];
  }[]) {
    models++;
    for (const surface of object.surfaces) {
      if (surface.arrays.weights) {
        const [offset, length] = index.ranges[surface.arrays.weights];
        for (let i = 0; i < length; i += 16) {
          let total = 0;
          for (let j = 0; j < 4; j++) {
            const w = raw.readFloatLE(start + offset + i + j * 4);
            if (!(w >= 0 && w <= 1))
              throw new Error("Invalid bone weight " + path);
            total += w;
          }
          if (Math.abs(total - 1) > 0.0001) {
            throw new Error(
              "Unnormalized skin " + path + " at vertex " + i / 16,
            );
          }
        }
      }
      for (const image of [surface.picture, surface.mask]) {
        if (!image) {
          continue;
        }
        const texture = image + ".webp";
        images.add(texture);
        await stat(join(folder, texture));
      }
      const { vertices, billboard, radiance, uv } = surface.arrays;
      const count = index.ranges[vertices][1] / 12;
      if (radiance && index.ranges[radiance][1] !== count * 4) {
        throw new Error("Invalid radiance stream " + path);
      }
      if (surface.mask && (!radiance || !uv)) {
        throw new Error("Missing emissive coordinates " + path);
      }
      if (
        surface.style === "halo" &&
        (!billboard || radiance || index.ranges[billboard][1] !== count * 16)
      ) {
        throw new Error("Invalid billboard frame " + path);
      }
      for (const id of Object.values(surface.arrays)) {
        if (!index.ranges[id]) {
          throw new Error("Missing geometry " + path);
        }
      }
    }
  }
}
const unused = names.filter(
  (file) => file.endsWith(".webp") && !images.has(file),
);
console.log({ models, bytes, images: images.size, unused });
if (unused.length) {
  process.exitCode = 1;
}

await rooflines(true);
