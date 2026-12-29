// Alternate index streams share the original vertices, joint weights, UVs,
// lamp IDs and materials. No world placement or collisions are simplified.
import { restoreDetails } from "./geometry";
import { MeshoptSimplifier as simplify } from "meshoptimizer";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";

type Surface = {
  style: string;
  arrays: Record<string, string>;
  instances?: string;
  picture?: string;
};
type Description = {
  ranges: Record<string, [number, number]>;
  objects?: Record<string, { surfaces: Surface[]; skeleton?: Skeleton }>;
};

type Skeleton = {
  names: string[];
  parents: number[];
};

type Detail = {
  ratio: number;
  error: number;
  flags: Parameters<typeof simplify.simplify>[5];
};

// These isolated, thin bands are seen face-on. Collapsing their inner
// and outer edges independently leaves holes between adjacent colours.
const exactContours = new Set([
  "glasshouse/rainbow",
  "magic/hoop",
  "magic/aligned",
  "roadside/circle",
  "roadside/compass",
  "stadium/ring5",
  "stadium/ring7",
  "palace/crest1",
]);

// A single merged puppet ranges from eyelashes to boots. Relative error
// over its whole height lets the iris collapse into the whites of the eye.
// In walking views keep the distant body, but budget each part of the face
// in metres. The animated mouth and other small expression joints stay exact.
function nearbyActor(
  skeleton: Skeleton,
  bones: Uint32Array,
  vertices: Float32Array,
  original: Uint32Array,
  distant: Uint32Array,
  scale = 1,
): Uint32Array | undefined {
  const head = skeleton.names.indexOf("head");
  // Guards blink each eye on its own joint. Pilots, mounts and the baron
  // have eyes but no mouth. The face pass does not depend on lip animation.
  const eyes = skeleton.names.map(
    (name) => name === "eyes" || name === "eye_0" || name === "eye_1",
  );
  if (head < 0 || !eyes.includes(true)) return;
  const onFace = skeleton.names.map((_, index) => {
    for (let bone = index; bone >= 0; bone = skeleton.parents[bone]) {
      if (bone === head) return true;
    }
    return false;
  });
  const lenses: number[] = [];
  const skull: number[] = [];
  const combined: number[] = [];
  for (let i = 0; i < original.length; i += 3) {
    const bone = bones[original[i] * 4];
    if (!onFace[bone]) continue;
    const group = eyes[bone] ? lenses : bone === head ? skull : combined;
    group.push(original[i], original[i + 1], original[i + 2]);
  }
  if (!lenses.length) return;
  for (let i = 0; i < distant.length; i += 3) {
    if (!onFace[bones[distant[i] * 4]]) {
      combined.push(distant[i], distant[i + 1], distant[i + 2]);
    }
  }
  function appendPart(source: number[], tolerance: number) {
    if (!source.length) return;
    const [part] = simplify.simplify(
      new Uint32Array(source),
      vertices,
      3,
      0,
      tolerance,
      ["Sparse", "ErrorAbsolute"],
    );
    for (const index of part) combined.push(index);
    return part.length;
  }
  const eyeCount = appendPart(lenses, 0.0007 * scale);
  assert(eyeCount && eyeCount >= lenses.length * 0.35, "missing eye geometry");
  appendPart(skull, 0.0028 * scale);
  if (combined.length <= distant.length || combined.length >= original.length) {
    return;
  }
  return new Uint32Array(combined);
}

type ProtectedRegion = (x: number, y: number, z: number) => boolean;

// These ornaments share a surface with the architecture. A room-wide
// error tolerance can collapse the two sides of a narrow gold band.
function protectedRegion(
  archive: string,
  model: string,
): ProtectedRegion | undefined {
  // These four creatures fill the combat camera and have no separate
  // dialogue LOD. Protect the stacked pupils, teeth and mouth patches.
  if (archive === "grotto" && model === "shark") {
    return (_x, _y, z) => z > 1.15;
  }
  if (archive === "grotto" && model.startsWith("crab")) {
    return (x, y, z) => Math.abs(x) < 0.53 && (z > 0.235 || y > 0.19);
  }
  if (archive === "arcades" && (model === "west2" || model === "east2")) {
    return (x, y, z) =>
      x * x + (y - 4.82) ** 2 <= 1.15 ** 2 && z > -0.6 && z < 0;
  }
  if (archive === "gallery" && (model === "crossII" || model === "crossIII")) {
    return floorDisc(0, 1.32);
  }
  if (archive === "glasshouse" && model === "house") {
    return floorDisc(1.36, 3.16);
  }
  if (/^class[0-3]$/.test(archive) && model === "structure") {
    return floorDisc(-6.087, 1.4);
  }
}

function floorDisc(centerZ: number, radius: number): ProtectedRegion {
  return (x, y, z) =>
    Math.abs(y) < 0.09 && x * x + (z - centerZ) ** 2 <= radius ** 2;
}

function simplifyAround(
  indices: Uint32Array,
  vertices: Float32Array,
  targetCount: number,
  policy: Detail,
  protect: ProtectedRegion,
) {
  const locked = new Uint8Array(vertices.length / 3);
  for (let i = 0; i < locked.length; i++) {
    const offset = i * 3;
    if (protect(vertices[offset], vertices[offset + 1], vertices[offset + 2])) {
      locked[i] = 1;
    }
  }
  // Keep the original triangles as well as locking the shared boundary.
  // Meshoptimizer can otherwise prune thin disconnected strips.
  const ornament: number[] = [];
  const surroundings: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    const part = locked[a] && locked[b] && locked[c] ? ornament : surroundings;
    part.push(a, b, c);
  }
  if (!surroundings.length) return indices;
  const [lod] = simplify.simplifyWithAttributes(
    new Uint32Array(surroundings),
    vertices,
    3,
    new Float32Array(0),
    0,
    [],
    locked,
    Math.max(0, targetCount - ornament.length),
    policy.error,
    policy.flags,
  );
  const combined = new Uint32Array(ornament.length + lod.length);
  combined.set(ornament);
  combined.set(lod, ornament.length);
  return combined;
}

function detail(
  archive: string,
  model: string,
  rigged: boolean,
  repeated: boolean,
): Detail {
  // Paving is about 3 cm above the terrain. Relative error over a 314 m
  // tile can lift a triangle through the road, especially on a hillside.
  if (archive === "terrain") {
    return {
      ratio: 0.035,
      error: 0.012,
      flags: ["LockBorder", "ErrorAbsolute"],
    };
  }
  // Country tiles span 780 m, but only 8 cm separate the road and soil.
  // Keep the original thin road strips and bound the terrain error in metres.
  if (archive.startsWith("fields") && model.startsWith("soil_")) {
    return {
      ratio: 0.035,
      error: 0.035,
      flags: ["LockBorder", "ErrorAbsolute"],
    };
  }
  if (
    archive.startsWith("fields") ||
    (archive === "grove" && model.startsWith("ground_"))
  ) {
    return { ratio: 0.035, error: 0.00026, flags: ["LockBorder"] };
  }
  // Keep the seams between bones, especially the face, fingers and wand.
  if (archive.startsWith("hero"))
    return { ratio: 0.16, error: 0.006, flags: [] };
  if (archive === "grotto" && rigged) {
    return { ratio: 0.32, error: 0.003, flags: ["ErrorAbsolute"] };
  }
  // The hero's own figure stays in the middle of the screen. A feather or
  // a claw is a separate shell, so the error is bounded in metres.
  if (archive === "forms") {
    return { ratio: 0.3, error: 0.0022, flags: ["ErrorAbsolute"] };
  }
  if (rigged) return { ratio: 0.12, error: 0.009, flags: [] };
  if (archive === "thickets")
    return { ratio: 0.09, error: 0.042, flags: ["Permissive"] };
  if (repeated) return { ratio: 0.09, error: 0.032, flags: ["Permissive"] };
  if (
    (archive === "furniture" && model === "gate") ||
    (archive === "seafront" && model.startsWith("moon")) ||
    (archive === "stars" && model.startsWith("planet")) ||
    (archive === "workshop1" && model.startsWith("Globe")) ||
    model === "moon" ||
    model === "sun" ||
    model === "clock" ||
    model === "dial"
  ) {
    return { ratio: 0.25, error: 0.0015, flags: ["Permissive"] };
  }
  // The stair mesh also carries the bases and fine frames of the lamps.
  // Keep the narrow caps attached to the masonry in close-up views.
  if (archive === "stonework" && model === "stairs") {
    return { ratio: 0.24, error: 0.00042, flags: ["Permissive"] };
  }
  if (archive === "walks" || model === "stairs") {
    return {
      ratio: 0.09,
      error: model === "stairs" ? 0.003 : 0.006,
      flags: ["Permissive", "Prune"],
    };
  }
  return { ratio: 0.09, error: 0.006, flags: ["Permissive"] };
}

const folder = "assets/art";
const target = "build/phone-index";
await mkdir(target, { recursive: true });
await simplify.ready;
const version = Bun.hash(
  await Bun.file(import.meta.path).bytes(),
  Bun.hash(await Bun.file(import.meta.dir + "/geometry.ts").bytes()),
).toString(36);
const audit = process.argv.includes("--audit");
const entries = process.argv.slice(2).filter((entry) => entry !== "--audit");
let total = 0;
for (const file of (await readdir(folder)).sort()) {
  if (!file.endsWith(".wsp")) continue;
  const id = file.slice(0, -4);
  if (entries.length && !entries.includes(id)) continue;
  const src = Buffer.from(await Bun.file(join(folder, file)).bytes());
  const key = version + "-" + Bun.hash(src).toString(36);
  const out = join(target, id + ".lod");
  const stamp = Bun.file(out + ".stamp");
  if (
    !audit &&
    (await stamp.exists()) &&
    (await stamp.text()) === key &&
    (await Bun.file(out).exists())
  ) {
    total += Bun.file(out).size;
    continue;
  }
  const buf = Buffer.from(Bun.zstdDecompressSync(src.subarray(4)));
  const start = 4 + buf.readUInt32LE();
  const data: Description = JSON.parse(buf.toString("utf8", 4, start));
  if (!data.objects) continue;
  function bytes(hash: string) {
    const [offset, length] = data.ranges[hash];
    return buf.subarray(start + offset, start + offset + length);
  }
  const blocks: Buffer[] = [];
  const ranges: Record<string, [number, number]> = {};
  let size = 0;
  function append(key: string, stream: Uint32Array) {
    const chunk = Buffer.from(
      stream.buffer,
      stream.byteOffset,
      stream.byteLength,
    );
    ranges[key] = [size, chunk.length];
    blocks.push(chunk);
    size += chunk.length;
  }
  let input = 0;
  let reduced = 0;
  const known = new Map<string, number>();
  for (const [name, model] of Object.entries(data.objects)) {
    for (const s of model.surfaces) {
      const parts = s.arrays;
      const lookup = parts.vertices + "." + parts.indices;
      const amount = data.ranges[parts.indices][1] / 12;
      const count = s.instances ? data.ranges[s.instances][1] / 64 : 1;
      input += amount * count;
      if (known.has(lookup)) {
        reduced += known.get(lookup)! * count;
        continue;
      }
      const skip =
        amount < 48 ||
        (id === "hillroad" && name.startsWith("lane")) ||
        exactContours.has(id + "/" + name) ||
        ["halo", "add", "wood", "ice", "water"].includes(s.style);
      if (skip) {
        reduced += amount * count;
        continue;
      }
      const vertices = new Float32Array(
        Uint8Array.from(bytes(parts.vertices)).buffer,
      );
      const indices = new Uint32Array(
        Uint8Array.from(bytes(parts.indices)).buffer,
      );
      const policy = detail(id, name, !!model.skeleton, !!s.instances);
      const targetCount = Math.max(24, Math.floor(amount * policy.ratio)) * 3;
      const protect = protectedRegion(id, name);
      const candidate = protect
        ? simplifyAround(indices, vertices, targetCount, policy, protect)
        : simplify.simplify(
            indices,
            vertices,
            3,
            targetCount,
            policy.error,
            policy.flags,
          )[0];
      const lod = restoreDetails(
        vertices,
        indices,
        candidate,
        id + "/" + name,
        audit,
      );
      if (!lod.length || lod.length >= indices.length * 0.94) {
        reduced += amount * count;
        continue;
      }
      for (const index of lod) assert(index < vertices.length / 3);
      known.set(lookup, lod.length / 3);
      reduced += (lod.length / 3) * count;
      append(lookup, lod);
      if (
        model.skeleton &&
        parts.bones &&
        model.skeleton.names.includes("head")
      ) {
        const bones = new Uint32Array(
          Uint8Array.from(bytes(parts.bones)).buffer,
        );
        const walking = nearbyActor(
          model.skeleton,
          bones,
          vertices,
          indices,
          lod,
          // A mouse's eye is smaller than the pupil of a wizard.
          id === "forms" ? 0.25 : 1,
        );
        if (walking) {
          const face = restoreDetails(
            vertices,
            indices,
            walking,
            id + "/" + name + ".face",
            audit,
          );
          append(lookup + ".face", face);
        }
      }
    }
  }
  const header = Buffer.from(JSON.stringify({ ranges }));
  const prefix = Buffer.alloc(4);
  prefix.writeUInt32LE(header.length);
  const raw = Buffer.concat([prefix, header, ...blocks]);
  const packed = Bun.zstdCompressSync(raw, { level: 9 });
  const length = Buffer.alloc(4);
  length.writeUInt32LE(raw.length);
  await Bun.write(out, Buffer.concat([length, packed]));
  await Bun.write(out + ".stamp", key);
  total += packed.length + 4;
  console.log(
    "PHONE",
    id,
    input,
    reduced,
    Math.round((100 * reduced) / input) + "%",
    packed.length,
  );
}
console.log("Phone indices", total);
