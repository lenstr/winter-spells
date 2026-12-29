// Precompute model-space bounds, never world positions. One small header
// lets the game load flight limits without decoding every mesh at startup.
import { readdir } from "node:fs/promises";
import { join } from "node:path";

const folder = "assets/art";
const file = "rooflines.wsp";

type Surface = {
  style: string;
  arrays: { vertices: string };
  instances?: string;
};
type Model = { skeleton?: object; surfaces: Surface[] };
type Index = {
  ranges: Record<string, [number, number]>;
  objects?: Record<string, Model>;
};
type Bounds = [number, number, number, number, number, number];

class Roof {
  readonly bands = new Map<number, Bounds>();
  constructor(private readonly landscape: boolean) {}

  add(x: number, y: number, z: number) {
    // Limit the footprint of a tall finial independently of the eaves.
    // The very large background meshes also need horizontal subdivisions.
    const level = Math.max(0, Math.floor(y / 4));
    let bin = level;
    if (this.landscape) {
      if (y < 8) {
        return;
      }
      bin += 128 * Math.floor(x / 12) + 128 * 4096 * Math.floor(z / 12);
    }
    const box = this.bands.get(bin);
    if (!box) {
      this.bands.set(bin, [x, y, z, x, y, z]);
      return;
    }
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.min(box[2], z);
    box[3] = Math.max(box[3], x);
    box[4] = Math.max(box[4], y);
    box[5] = Math.max(box[5], z);
  }

  measure(vertices: Float32Array, instances?: Float32Array) {
    if (!instances) {
      for (let i = 0; i < vertices.length; i += 3) {
        this.add(vertices[i], vertices[i + 1], vertices[i + 2]);
      }
      return;
    }
    for (let j = 0; j < instances.length; j += 16) {
      for (let i = 0; i < vertices.length; i += 3) {
        const x = vertices[i];
        const y = vertices[i + 1];
        const z = vertices[i + 2];
        const m = instances;
        this.add(
          x * m[j] + y * m[j + 1] + z * m[j + 2] + m[j + 3],
          x * m[j + 4] + y * m[j + 5] + z * m[j + 6] + m[j + 7],
          x * m[j + 8] + y * m[j + 9] + z * m[j + 10] + m[j + 11],
        );
      }
    }
  }

  boxes() {
    return [...this.bands.values()]
      .sort((a, b) => b[4] - a[4])
      .map((box) =>
        box.map((v, i) => (i < 3 ? Math.floor : Math.ceil)(v * 100) / 100),
      );
  }
}

async function measure(name: string) {
  const packed = await Bun.file(join(folder, name + ".wsp")).bytes();
  const data = Buffer.from(Bun.zstdDecompressSync(packed.subarray(4)));
  const start = 4 + data.readUInt32LE();
  const index: Index = JSON.parse(data.toString("utf8", 4, start));
  const models = new Map<string, Roof>();
  const landscape = ["roadside", "canopy"].includes(name);
  function floats(id: string) {
    const [offset, length] = index.ranges[id];
    const copy = new Uint8Array(
      data.subarray(start + offset, start + offset + length),
    );
    return new Float32Array(copy.buffer);
  }

  for (const [model, entry] of Object.entries(index.objects ?? {})) {
    if (entry.skeleton) {
      continue;
    }
    const key = model
      .replace(/_snow$/, "")
      .replace(/_(autumn|winter|spring|summer)$/, "");
    const bounds = models.get(key) ?? new Roof(landscape);
    models.set(key, bounds);
    for (const part of entry.surfaces) {
      if (!["halo", "blend", "add", "water"].includes(part.style)) {
        bounds.measure(
          floats(part.arrays.vertices),
          part.instances ? floats(part.instances) : undefined,
        );
      }
    }
  }
  return Object.fromEntries(
    [...models]
      .filter(([, m]) => m.bands.size > 0)
      .map(([id, m]) => [id, m.boxes()]),
  );
}

export async function rooflines(check = false) {
  const files = (await readdir(folder)).sort();
  const bounds: Record<string, Record<string, number[][]>> = {};
  for (const entry of files) {
    if (!entry.endsWith(".wsp") || entry === file || /^fields\d/.test(entry)) {
      continue;
    }
    const name = entry.slice(0, -4);
    // Terrain elevations, the northern mountain ridge and the distant
    // horizon belong to the continuous landscape under the flight map.
    if (["terrain", "hills", "verge", "highland"].includes(name)) {
      continue;
    }
    const models = await measure(name);
    if (Object.keys(models).length) {
      bounds[name] = models;
    }
  }
  const header = Buffer.from(JSON.stringify({ bounds, ranges: {} }));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  const bytes = Buffer.concat([length, header]);
  const path = join(folder, file);
  if (check) {
    const original = await Bun.file(path).bytes();
    const previous = Buffer.from(Bun.zstdDecompressSync(original.subarray(4)));
    if (!previous.equals(bytes)) {
      throw new Error("Stale flight geometry. Run bun tools/art/rooflines.ts");
    }
    return;
  }
  const size = Buffer.alloc(4);
  size.writeUInt32LE(bytes.length);
  const compressed = Bun.zstdCompressSync(bytes, { level: 13 });
  await Bun.write(path, Buffer.concat([size, compressed]));
  console.log("Flight geometry", header.length, "bytes →", compressed.length);
}

if (import.meta.main) {
  await rooflines(process.argv.includes("--check"));
}
