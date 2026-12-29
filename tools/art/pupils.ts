// School uniforms for the pupils. The wardrobe of the player characters is
// already part of this project, so the tool needs no other source: it joins
// the parts that share one cloth, thins them for a crowd and keeps only the
// robes of the four faculties. One pupil then costs a single draw call.
import { MeshoptSimplifier as simplify } from "meshoptimizer";
import { restoreDetails } from "./geometry";
import { join } from "node:path";
import assert from "node:assert/strict";

type Surface = {
  style: string;
  picture: string;
  arrays: Record<string, string>;
};
type Model = {
  surfaces: Surface[];
  skeleton: { names: string[] };
};
type Index = {
  ranges: Record<string, [number, number]>;
  objects: Record<string, Model>;
  lights: number[][];
};

// Order of the faculties in School.HOUSES: Златокрыл, Лунолесье, Звездочёт,
// Мореглас. The value is the robe in the player's wardrobe.
const robes = [4, 2, 3, 5];
const styles = [0, 1];
const seasons = ["autumn", "winter", "spring", "summer"];
// The wardrobe paints every girl fair and every boy tanned. Only the vertex
// colours of a face differ, so a class can be mixed without more geometry.
const skins = [
  [255, 188, 142],
  [195, 120, 80],
  [233, 163, 114],
];
const irises = [
  [51, 115, 99],
  [121, 66, 33],
  [58, 98, 146],
];
// A few strands are painted between the two hair colours that the shader can
// replace. Move them to the closest of the two, or a dark head keeps copper.
const strands = [
  [133, 52, 27],
  [164, 74, 40],
  [174, 86, 48],
];
const locks = [
  [157, 62, 33],
  [157, 62, 33],
  [206, 101, 50],
];
const folder = "assets/art";
const streams: Record<string, number> = {
  vertices: 3,
  normals: 3,
  colors: 4,
  uv: 2,
  finish: 2,
  bones: 4,
  weights: 4,
};

await simplify.ready;
const blocks: Buffer[] = [];
const ranges: Record<string, [number, number]> = {};
let size = 0;
function store(data: Float32Array | Int32Array) {
  const chunk = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const id = Bun.hash(chunk).toString(36);
  if (!ranges[id]) {
    ranges[id] = [size, chunk.length];
    blocks.push(chunk);
    size += chunk.length;
  }
  return id;
}

function complexion(
  colors: Float32Array,
  at: number,
  slot: number,
  tone: number,
) {
  for (const palette of [skins, irises]) {
    const before = palette[slot];
    let gap = 0;
    for (let i = 0; i < 3; i++) {
      gap = Math.max(gap, Math.abs(colors[at + i] * 255 - before[i]));
    }
    if (gap > 9) continue;
    for (let i = 0; i < 3; i++) {
      const shade = (colors[at + i] * palette[tone][i]) / before[i];
      colors[at + i] = Math.min(1, Math.round(shade * 255) / 255);
    }
    return;
  }
}

function recolour(colors: Float32Array, at: number) {
  for (const [index, strand] of strands.entries()) {
    const near = strand.every((v, i) => Math.abs(colors[at + i] * 255 - v) < 3);
    if (!near) continue;
    for (let i = 0; i < 3; i++) colors[at + i] = locks[index][i] / 255;
    return;
  }
}

const objects: Record<string, object> = {};
const thinned = new Map<string, Uint32Array>();
let triangles = 0;
let source = 0;
for (const slot of [0, 1]) {
  const file = Buffer.from(
    await Bun.file(join(folder, `hero${slot}.wsp`)).bytes(),
  );
  const raw = Buffer.from(Bun.zstdDecompressSync(file.subarray(4)));
  const start = raw.readUInt32LE() + 4;
  const index: Index = JSON.parse(raw.toString("utf8", 4, start));
  const floats = (id: string) => {
    const [offset, length] = index.ranges[id];
    return new Float32Array(
      Uint8Array.from(raw.subarray(start + offset, start + offset + length))
        .buffer,
    );
  };
  for (const [house, robe] of robes.entries()) {
    for (const style of styles) {
      for (const season of seasons) {
        const name = `${robe}_${style}_${season}`;
        const model = index.objects[name];
        assert(model, `hero${slot} has no ${name}`);
        const parts = model.surfaces.map((surface) => {
          assert.equal(surface.style, "costume");
          assert.equal(surface.picture, model.surfaces[0].picture);
          return thin(surface, model.skeleton.names, `hero${slot}/${name}`);
        });
        const tone = (house + slot + 2 * style) % 3;
        const total = parts.reduce((sum, part) => sum + part.used.length, 0);
        const count = parts.reduce((sum, part) => sum + part.lod.length, 0);
        const arrays: Record<string, string> = {};
        for (const [key, width] of Object.entries(streams)) {
          const target =
            key === "bones"
              ? new Int32Array(total * width)
              : new Float32Array(total * width);
          let vertex = 0;
          for (const { surface, used } of parts) {
            const data = floats(surface.arrays[key]);
            const values = key === "bones" ? new Int32Array(data.buffer) : data;
            if (key === "colors") {
              const joints = new Int32Array(
                floats(surface.arrays.bones).buffer,
              );
              const head = model.skeleton.names.indexOf("head");
              for (const from of used) {
                if (joints[from * 4] === head) {
                  recolour(values as Float32Array, from * 4);
                }
              }
              for (const from of used) {
                complexion(values as Float32Array, from * 4, slot, tone);
              }
            }
            for (const from of used) {
              for (let i = 0; i < width; i++) {
                const value = values[from * width + i];
                target[vertex * width + i] =
                  key === "normals" ? Math.round(value * 127) / 127 : value;
              }
              vertex++;
            }
          }
          arrays[key] = store(target);
        }
        const indices = new Int32Array(count);
        let next = 0;
        let first = 0;
        for (const { lod, place, used } of parts) {
          for (const vertex of lod) indices[next++] = first + place[vertex];
          first += used.length;
        }
        arrays.indices = store(indices);
        triangles += count / 3;
        objects[`${house}_${slot}_${style}_${season}`] = {
          fixtures: [],
          surfaces: [
            {
              style: "costume",
              picture: model.surfaces[0].picture,
              arrays,
            },
          ],
          skeleton: model.skeleton,
        };
      }
    }
  }

  function thin(surface: Surface, names: string[], label: string) {
    const { vertices: at, indices: list, bones: joints } = surface.arrays;
    const [offset, length] = index.ranges[list];
    const indices = new Uint32Array(
      Uint8Array.from(raw.subarray(start + offset, start + offset + length))
        .buffer,
    );
    source += indices.length / 3;
    const key = slot + at + list;
    let lod = thinned.get(key);
    if (!lod) {
      const vertices = floats(at);
      const bones = new Int32Array(floats(joints).buffer);
      const eyes = names.indexOf("eyes");
      // The iris is 3 mm above the white of the eye. Everything else may
      // move by a few millimetres, which a passer-by never shows.
      const lens: number[] = [];
      const body: number[] = [];
      for (let i = 0; i < indices.length; i += 3) {
        const group = bones[indices[i] * 4] === eyes ? lens : body;
        group.push(indices[i], indices[i + 1], indices[i + 2]);
      }
      const joined: number[] = [];
      for (const [group, error] of [
        [lens, 0.0006],
        [body, 0.0036],
      ] as [number[], number][]) {
        if (!group.length) continue;
        const [part] = simplify.simplify(
          new Uint32Array(group),
          vertices,
          3,
          0,
          error,
          ["Sparse", "ErrorAbsolute"],
        );
        for (const vertex of part) joined.push(vertex);
      }
      lod = restoreDetails(
        vertices,
        indices,
        new Uint32Array(joined),
        label,
        false,
      );
      thinned.set(key, lod);
    }
    const place = new Int32Array(index.ranges[at][1] / 12).fill(-1);
    const used: number[] = [];
    for (const vertex of lod) {
      if (place[vertex] < 0) {
        place[vertex] = used.length;
        used.push(vertex);
      }
    }
    return { surface, lod, place, used };
  }
}

// An open book for the reading pupils: a cover in the colour of the faculty,
// two arched blocks of pages and lines of writing. It lies in the hands with
// the spine along Z and the text facing up.
const covers = [
  [0.62, 0.16, 0.1],
  [0.07, 0.36, 0.27],
  [0.33, 0.18, 0.52],
  [0.07, 0.29, 0.5],
];
const page = [0.93, 0.87, 0.72];
const ink = [0.42, 0.33, 0.27];
for (const [house, cover] of covers.entries()) {
  const at: number[] = [];
  const facing: number[] = [];
  const paint: number[] = [];
  const surface: number[] = [];
  const list: number[] = [];
  const face = (corners: number[][], color: number[]) => {
    const [a, b, , d] = corners;
    const u = b.map((v, i) => v - a[i]);
    const w = d.map((v, i) => v - a[i]);
    const n = [
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    ];
    const l = Math.hypot(...n);
    const first = at.length / 3;
    for (const corner of corners) {
      at.push(...corner);
      facing.push(...n.map((v) => v / l));
      paint.push(...color, 1);
      // Paper and cloth neither shine nor glow.
      surface.push(0, 0);
    }
    // Godot expects clockwise front faces.
    list.push(first, first + 2, first + 1, first, first + 3, first + 2);
  };
  // The profile of one half, from the spine to the edge.
  const arch = [
    [0, 0.008],
    [0.012, 0.024],
    [0.045, 0.031],
    [0.085, 0.025],
    [0.118, 0.012],
  ];
  const long = 0.088;
  for (const side of [-1, 1]) {
    const strip = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      z0: number,
      z1: number,
      color: number[],
    ) => {
      const quad = [
        [x0 * side, y0, z1],
        [x1 * side, y1, z1],
        [x1 * side, y1, z0],
        [x0 * side, y0, z0],
      ];
      face(side > 0 ? quad : quad.reverse(), color);
    };
    for (let i = 1; i < arch.length; i++) {
      const [a, b] = [arch[i - 1], arch[i]];
      strip(a[0], a[1], b[0], b[1], -long, long, page);
      for (const end of [-1, 1]) {
        const wall = [
          [a[0] * side, 0, long * end],
          [b[0] * side, 0, long * end],
          [b[0] * side, b[1], long * end],
          [a[0] * side, a[1], long * end],
        ];
        face(side * end > 0 ? wall : wall.reverse(), page);
      }
    }
    for (let row = 0; row < 6; row++) {
      const z = -0.062 + row * 0.024;
      const wide = row === 5 ? 0.062 : 0.098;
      strip(0.018, 0.0275, 0.045, 0.0318, z, z + 0.007, ink);
      strip(
        0.045,
        0.0318,
        0.045 + (wide - 0.045) * 0.95,
        0.0232,
        z,
        z + 0.007,
        ink,
      );
    }
    const [edge, rim] = [0.128, long + 0.009];
    strip(0, 0.001, edge, 0.004, -rim, rim, cover);
    const under = [
      [0, -0.006, -rim],
      [edge * side, -0.003, -rim],
      [edge * side, -0.003, rim],
      [0, -0.006, rim],
    ];
    face(side > 0 ? under : under.reverse(), cover);
  }
  objects[`book_${house}`] = {
    fixtures: [],
    skeleton: null,
    surfaces: [
      {
        style: "opaque",
        picture: "",
        arrays: {
          vertices: store(new Float32Array(at)),
          normals: store(new Float32Array(facing)),
          colors: store(new Float32Array(paint)),
          finish: store(new Float32Array(surface)),
          indices: store(new Int32Array(list)),
        },
      },
    ],
  };
}

const header = Buffer.from(JSON.stringify({ objects, lights: [], ranges }));
const prefix = Buffer.alloc(4);
prefix.writeUInt32LE(header.length);
const packed = Buffer.concat([prefix, header, ...blocks]);
const length = Buffer.alloc(4);
length.writeUInt32LE(packed.length);
const encoded = Buffer.concat([
  length,
  Bun.zstdCompressSync(packed, { level: 19 }),
]);
await Bun.write(join(folder, "hero_school.wsp"), encoded);
console.log(
  `hero_school: ${Object.keys(objects).length} models,`,
  `${Math.round(source / Object.keys(objects).length)} ->`,
  `${Math.round(triangles / Object.keys(objects).length)} triangles each,`,
  `${encoded.length} bytes`,
);
