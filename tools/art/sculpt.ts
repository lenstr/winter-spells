// A small solid modeller for scenery that has no counterpart in the
// reference project. It needs neither a browser nor the reference itself.
// Shapes keep plain positions and faces. Normals are derived at the end,
// so a cut, a stretch or a bend never leaves stale shading behind.
import { join } from "node:path";

export type Vec = [number, number, number];
export type Tint = string | ((point: Vec) => string);
type Place = (at: Vec) => Vec;

export const TAU = Math.PI * 2;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function ease(a: number, b: number, v: number) {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export function dice(seed: number) {
  let state = seed >>> 0;
  return (low = 0, high = 1) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return low + (high - low) * (state / 4294967296);
  };
}

function rgb(hex: string): Vec {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function blend(a: string, b: string, t: number) {
  const x = rgb(a);
  const y = rgb(b);
  return x
    .map((v, i) =>
      Math.round(mix(v, y[i], clamp(t)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}

function turn(at: Vec, [x, y, z]: Vec): Vec {
  // Intrinsic XYZ angles, the same order as the joint poses in the game.
  let [px, py, pz] = at;
  const rotate = (a: number, b: number, angle: number) => [
    a * Math.cos(angle) - b * Math.sin(angle),
    a * Math.sin(angle) + b * Math.cos(angle),
  ];
  [px, py] = rotate(px, py, z);
  [pz, px] = rotate(pz, px, y);
  [py, pz] = rotate(py, pz, x);
  return [px, py, pz];
}

export class Shape {
  constructor(
    public points: Vec[] = [],
    public faces: Vec[] = [],
    public crease = 38,
  ) {}

  copy() {
    return new Shape(
      this.points.map((p) => [...p] as Vec),
      this.faces.map((f) => [...f] as Vec),
      this.crease,
    );
  }

  bend(place: Place) {
    this.points = this.points.map(place);
    return this;
  }

  move(x: number, y = 0, z = 0) {
    return this.bend(([a, b, c]) => [a + x, b + y, c + z]);
  }

  size(x: number, y = x, z = x) {
    this.bend(([a, b, c]) => [a * x, b * y, c * z]);
    return x * y * z < 0 ? this.flip() : this;
  }

  turn(x: number, y = 0, z = 0) {
    return this.bend((at) => turn(at, [x, y, z]));
  }

  flip() {
    this.faces = this.faces.map(([a, b, c]) => [a, c, b]);
    return this;
  }

  join(...others: Shape[]) {
    for (const other of others) {
      const first = this.points.length;
      this.points.push(...other.points);
      this.faces.push(
        ...other.faces.map((f) => f.map((i) => i + first) as Vec),
      );
    }
    return this;
  }

  /** Drop every face whose centre fails the test. */
  keep(test: (centre: Vec) => boolean) {
    this.faces = this.faces.filter((face) => {
      const corners = face.map((i) => this.points[i]);
      return test(
        [0, 1, 2].map(
          (k) => (corners[0][k] + corners[1][k] + corners[2][k]) / 3,
        ) as Vec,
      );
    });
    return this;
  }
}

/** A curved patch. The seam is welded when either direction is closed. */
export function sheet(
  at: (u: number, v: number) => Vec,
  across: number,
  along: number,
  crease = 38,
) {
  const shape = new Shape([], [], crease);
  for (let j = 0; j <= along; j++) {
    for (let i = 0; i <= across; i++) {
      shape.points.push(at(i / across, j / along));
    }
  }
  const row = across + 1;
  for (let j = 0; j < along; j++) {
    for (let i = 0; i < across; i++) {
      const a = j * row + i;
      shape.faces.push([a, a + 1, a + row + 1], [a, a + row + 1, a + row]);
    }
  }
  return shape;
}

/** Revolve a profile of [radius, height] pairs, listed from the bottom up. */
export function lathe(profile: [number, number][], sides = 24, crease = 38) {
  const last = profile.length - 1;
  return sheet(
    (u, v) => {
      const [r, y] = profile[Math.round(v * last)];
      // Sine first turns the seam away from the visitor in front.
      return [-r * Math.sin(u * TAU), y, -r * Math.cos(u * TAU)];
    },
    sides,
    last,
    crease,
  );
}

export function drum(top: number, bottom: number, height: number, sides = 20) {
  return lathe(
    [
      [0, 0],
      [bottom, 0],
      [top, height],
      [0, height],
    ],
    sides,
  );
}

export function ball(r: number, sides = 18, rows = 12) {
  const arc: [number, number][] = [];
  for (let i = 0; i <= rows; i++) {
    const a = (i / rows) * Math.PI;
    arc.push([r * Math.sin(a), -r * Math.cos(a)]);
  }
  return lathe(arc, sides, 80);
}

export function ring(
  r: number,
  thick: number,
  sides = 32,
  round = 8,
  arc = TAU,
) {
  return sheet(
    (u, v) => {
      const a = u * arc;
      const b = v * TAU;
      const d = r + thick * Math.cos(b);
      return [d * Math.cos(a), d * Math.sin(a), thick * Math.sin(b)];
    },
    sides,
    round,
    80,
  );
}

/** A box with chamfered edges, which catch light even on a small prop. */
export function block(w: number, h: number, d: number, edge = 0.03) {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const e = Math.min(edge, x * 0.9, y * 0.9, z * 0.9);
  const half: Vec = [x, y, z];
  const points: Vec[] = [];
  const faces: Vec[] = [];
  const id = new Map<string, number>();
  const corner = (s: Vec, axis: number) => {
    const key = s.join() + axis;
    if (!id.has(key)) {
      id.set(key, points.length);
      points.push(s.map((v, k) => v * (half[k] - (k === axis ? 0 : e))) as Vec);
    }
    return id.get(key)!;
  };
  function face(...loop: number[]) {
    const [a, b, c] = loop.map((i) => points[i]);
    const u = b.map((v, k) => v - a[k]);
    const v = c.map((v, k) => v - a[k]);
    const normal = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const outward = normal.reduce((sum, v, k) => sum + v * a[k], 0) > 0;
    const order = outward ? loop : [...loop].reverse();
    for (let i = 1; i + 1 < order.length; i++) {
      faces.push([order[0], order[i], order[i + 1]]);
    }
  }
  for (let axis = 0; axis < 3; axis++) {
    const b = (axis + 1) % 3;
    const c = (axis + 2) % 3;
    for (const side of [-1, 1]) {
      const at = (p: number, q: number) => {
        const s: Vec = [0, 0, 0];
        s[axis] = side;
        s[b] = p;
        s[c] = q;
        return corner(s, axis);
      };
      face(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
      for (const other of [-1, 1]) {
        const s: Vec = [0, 0, 0];
        s[axis] = side;
        s[b] = other;
        const t: Vec = [...s];
        s[c] = -1;
        t[c] = 1;
        face(corner(s, axis), corner(t, axis), corner(t, b), corner(s, b));
      }
    }
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (const c of [-1, 1]) {
        const s: Vec = [a, b, c];
        face(corner(s, 0), corner(s, 1), corner(s, 2));
      }
  return new Shape(points, faces, 20);
}

export function spline(points: Vec[], steps = 6, closed = false): Vec[] {
  const out: Vec[] = [];
  const n = points.length;
  const at = (i: number) =>
    closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      out.push(
        a.map(
          (_, k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
        ) as Vec,
      );
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A pipe through the points, with one radius or a radius along its length. */
export function tube(
  path: Vec[],
  radius: number | ((t: number) => number),
  sides = 8,
  closed = false,
) {
  const n = path.length;
  const size = (t: number) => (typeof radius === "number" ? radius : radius(t));
  const frames: [Vec, Vec, Vec][] = [];
  let up: Vec = [0, 1, 0];
  for (let i = 0; i < n; i++) {
    const before = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const after = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const forward = unit(minus(after, before));
    if (i === 0 && Math.abs(forward[1]) > 0.9) up = [1, 0, 0];
    const side = unit(cross(forward, up));
    up = unit(cross(side, forward));
    frames.push([path[i], side, up]);
  }
  if (closed) frames.push(frames[0]);
  const last = frames.length - 1;
  const shape = sheet(
    (u, v) => {
      const row = Math.round(v * last);
      const [o, s, t] = frames[row];
      const r = size(v);
      const c = Math.cos(u * TAU) * r;
      const d = Math.sin(u * TAU) * r;
      return [0, 1, 2].map((k) => o[k] + s[k] * c + t[k] * d) as Vec;
    },
    sides,
    last,
    60,
  ).flip();
  if (!closed) {
    for (const end of [0, last]) {
      const centre = shape.points.length;
      shape.points.push([...frames[end][0]]);
      for (let i = 0; i < sides; i++) {
        const a = end * (sides + 1) + i;
        shape.faces.push(end ? [a + 1, a, centre] : [a, a + 1, centre]);
      }
    }
  }
  return shape;
}

/** Extrude an outline that is star-shaped around its centre along Z.
 * The edge is the inset of the front and back as a share of the outline. */
export function slab(outline: [number, number][], depth: number, edge = 0) {
  const n = outline.length;
  const middle = outline.reduce(
    (sum, [x, y]) => [sum[0] + x / n, sum[1] + y / n],
    [0, 0],
  );
  const area = outline.reduce((sum, [x, y], i) => {
    const [a, b] = outline[(i + 1) % n];
    return sum + x * b - a * y;
  }, 0);
  const loop = area > 0 ? outline : [...outline].reverse();
  const shape = new Shape([], [], 32);
  const rows: [number, number][] = edge
    ? [
        [-depth / 2, 1 - edge],
        [-depth * 0.22, 1],
        [depth * 0.22, 1],
        [depth / 2, 1 - edge],
      ]
    : [
        [-depth / 2, 1],
        [depth / 2, 1],
      ];
  for (const [z, k] of rows) {
    for (const [x, y] of loop) {
      shape.points.push([
        middle[0] + (x - middle[0]) * k,
        middle[1] + (y - middle[1]) * k,
        z,
      ]);
    }
  }
  for (let j = 0; j + 1 < rows.length; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const b = j * n + ((i + 1) % n);
      shape.faces.push([a, b, b + n], [a, b + n, a + n]);
    }
  }
  const back = shape.points.length;
  shape.points.push([middle[0], middle[1], rows[0][0]]);
  shape.points.push([middle[0], middle[1], rows[rows.length - 1][0]]);
  const top = (rows.length - 1) * n;
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    shape.faces.push([next, i, back], [top + i, top + next, back + 1]);
  }
  return shape;
}

export function star(tips: number, outer: number, inner: number) {
  return Array.from({ length: tips * 2 }, (_, i) => {
    const a = (i / tips) * Math.PI;
    const r = i % 2 ? inner : outer;
    return [r * Math.sin(a), r * Math.cos(a)] as [number, number];
  });
}

export function disc(r: number, sides = 28) {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * TAU;
    return [r * Math.cos(a), r * Math.sin(a)] as [number, number];
  });
}

export type Finish = {
  /** Polished metal between 0 and 1. */
  gold?: number;
  /** A self-lit surface, such as a window pane. */
  light?: number;
  /** Soft emission under the ordinary shading. */
  glow?: [string, number];
  rough?: number;
  /** The number of a switchable lamp inside the pack, from one. */
  lamp?: number;
  /** Slate and coral catch the moving light, kelp also sways in it. */
  style?: "opaque" | "both" | "blend" | "add" | "slate" | "coral" | "kelp";
  opacity?: number;
};

export type Weights = (point: Vec) => [string, number][];

type Stream = {
  points: number[];
  normals: number[];
  colors: number[];
  finish: number[];
  radiance: number[];
  bones: number[];
  weights: number[];
  indices: number[];
  luminous: boolean;
};

export type Surface = {
  style: string;
  picture: string;
  arrays: Record<string, string>;
  instances?: string;
};

const tight = (v: number) => Math.round(v * 4096) / 4096;
const fine = (v: number) => Math.round(v * 511) / 511;

function linear(byte: number) {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export class Model {
  readonly names: string[] = [];
  readonly parents: number[] = [];
  readonly pivots: Vec[] = [];
  readonly fixtures = new Set<number>();
  private streams = new Map<string, Stream>();

  /** A pivot in model coordinates. Parents are declared before children. */
  joint(name: string, parent: string | null, at: Vec) {
    this.names.push(name);
    this.parents.push(parent ? this.names.indexOf(parent) : -1);
    this.pivots.push(at);
    return name;
  }

  /** Pass a joint name for a rigid part, or weights for a flexible one. */
  add(shape: Shape, tint: Tint, finish: Finish = {}, joint?: string | Weights) {
    const style = finish.style ?? "opaque";
    let stream = this.streams.get(style);
    if (!stream) {
      stream = {
        points: [],
        normals: [],
        colors: [],
        finish: [],
        radiance: [],
        bones: [],
        weights: [],
        indices: [],
        luminous: false,
      };
      this.streams.set(style, stream);
    }
    if (finish.lamp) this.fixtures.add(finish.lamp);
    const weights: Weights =
      typeof joint === "function" ? joint : () => [[joint ?? "", 1]];
    const bone = (name: string) => {
      const index = name ? this.names.indexOf(name) : 0;
      if (index < 0) throw new Error("Unknown joint " + name);
      return index;
    };
    const emission = [0, 0, 0, Math.round(127 * (finish.rough ?? 0.78))];
    if (finish.glow) {
      stream.luminous = true;
      const [hex, power] = finish.glow;
      rgb(hex).forEach((v, i) => {
        emission[i] = Math.round(
          255 * Math.sqrt(Math.min(1, linear(v) * power * 0.25)),
        );
      });
    }
    const { points, faces, crease } = shape;
    const name = (p: Vec) => p.map((v) => Math.round(v * 2048)).join();
    const sharp = Math.cos((crease * Math.PI) / 180);
    const around = new Map<string, { normal: Vec; area: number }[]>();
    const planes = faces.map((face) => {
      const [a, b, c] = face.map((i) => points[i]);
      const n = cross(minus(b, a), minus(c, a));
      const area = Math.hypot(...n);
      const entry = { normal: unit(n), area };
      if (area > 1e-9) {
        for (const p of [a, b, c]) {
          const key = name(p);
          if (!around.has(key)) around.set(key, []);
          around.get(key)!.push(entry);
        }
      }
      return entry;
    });
    const known = new Map<string, number>();
    for (const [f, face] of faces.entries()) {
      const { normal, area } = planes[f];
      if (area <= 1e-9) continue;
      const corners = face.map((i) => {
        const p = points[i];
        const sum: Vec = [0, 0, 0];
        for (const near of around.get(name(p))!) {
          const same =
            near.normal[0] * normal[0] +
            near.normal[1] * normal[1] +
            near.normal[2] * normal[2];
          if (same < sharp) continue;
          for (let k = 0; k < 3; k++) sum[k] += near.normal[k] * near.area;
        }
        const n = unit(sum);
        const hex = typeof tint === "string" ? tint : tint(p);
        const key = name(p) + "/" + n.map(fine).join() + "/" + hex;
        let index = known.get(key);
        if (index === undefined) {
          index = stream.points.length / 3;
          known.set(key, index);
          stream.points.push(...p.map(tight));
          stream.normals.push(...n.map(fine));
          stream.colors.push(
            ...rgb(hex).map((v) => v / 255),
            finish.opacity ?? 1,
          );
          stream.finish.push(finish.light || -(finish.gold ?? 0));
          stream.finish.push(finish.lamp ?? 0);
          stream.radiance.push(...emission);
          const skin = weights(p).filter(([, w]) => w > 0.001);
          const total = skin.reduce((sum, [, w]) => sum + w, 0);
          for (let k = 0; k < 4; k++) {
            stream.bones.push(skin[k] ? bone(skin[k][0]) : 0);
            stream.weights.push(skin[k] ? skin[k][1] / total : 0);
          }
        }
        return index;
      });
      // Godot faces the opposite winding.
      stream.indices.push(corners[0], corners[2], corners[1]);
    }
    return this;
  }

  get triangles() {
    let total = 0;
    for (const s of this.streams.values()) total += s.indices.length / 3;
    return total;
  }

  describe(store: (data: ArrayBufferView) => string) {
    const rigged = this.names.length > 0;
    const surfaces: Surface[] = [];
    for (const [style, s] of this.streams) {
      const arrays: Record<string, string> = {
        vertices: store(new Float32Array(s.points)),
        normals: store(new Float32Array(s.normals)),
        colors: store(new Float32Array(s.colors)),
        finish: store(new Float32Array(s.finish)),
        indices: store(new Int32Array(s.indices)),
      };
      if (rigged) {
        arrays.bones = store(new Int32Array(s.bones));
        arrays.weights = store(new Float32Array(s.weights));
      }
      if (s.luminous) arrays.radiance = store(new Uint8Array(s.radiance));
      surfaces.push({ style, picture: "", arrays });
    }
    const skeleton = rigged && {
      names: this.names,
      parents: this.parents,
      transforms: this.pivots.map((at, i) => {
        const base =
          this.parents[i] < 0 ? [0, 0, 0] : this.pivots[this.parents[i]];
        const [x, y, z] = at.map(
          (v, k) => Math.round((v - base[k]) * 1e6) / 1e6,
        );
        return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
      }),
    };
    return {
      fixtures: [...this.fixtures],
      surfaces,
      skeleton: skeleton || null,
    };
  }
}

type Header = {
  objects: Record<string, object>;
  lights: number[][];
  ranges: Record<string, [number, number]>;
};

/** The same container the importer writes, readable by ArtPack. */
export class Archive {
  private blocks = new Map<string, Buffer>();
  readonly objects: Record<string, object> = {};
  readonly lights: number[][] = [];
  triangles = 0;

  store = (data: ArrayBufferView) => {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    const id = Bun.hash(bytes).toString(36);
    if (!this.blocks.has(id)) this.blocks.set(id, Buffer.from(bytes));
    return id;
  };

  /** Numbers are shared by all copies of a lantern, each has its own mask. */
  lamp(at: Vec) {
    this.lights.push(at);
    return this.lights.length;
  }

  model(name: string, model: Model) {
    if (this.objects[name]) throw new Error("Repeated model " + name);
    this.objects[name] = model.describe(this.store);
    this.triangles += model.triangles;
    return model;
  }

  async write(name: string) {
    const ranges: Header["ranges"] = {};
    let length = 0;
    for (const [id, bytes] of this.blocks) {
      ranges[id] = [length, bytes.byteLength];
      length += bytes.byteLength;
    }
    const header: Header = {
      objects: this.objects,
      lights: this.lights,
      ranges,
    };
    const index = Buffer.from(JSON.stringify(header));
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(index.length);
    const raw = Buffer.concat([prefix, index, ...this.blocks.values()]);
    const size = Buffer.alloc(4);
    size.writeUInt32LE(raw.length);
    const packed = Bun.zstdCompressSync(raw, { level: 13 });
    await Bun.write(
      join("assets/art", name + ".wsp"),
      Buffer.concat([size, packed]),
    );
    console.log(
      `${name}: ${Object.keys(this.objects).length} models, ${Math.round(this.triangles / 1000)}k triangles, ${(raw.length / 1e6).toFixed(2)} MB → ${(packed.length / 1e6).toFixed(2)} MB`,
    );
  }
}

/** Read the live surfaces of an existing pack to derive a new character. */
export async function open(name: string) {
  const file = Buffer.from(
    await Bun.file(join("assets/art", name + ".wsp")).bytes(),
  );
  const raw = Buffer.from(Bun.zstdDecompressSync(file.subarray(4)));
  const start = raw.readUInt32LE() + 4;
  const header = JSON.parse(raw.toString("utf8", 4, start));
  function bytes(id: string) {
    const [offset, length] = header.ranges[id];
    return Uint8Array.from(
      raw.subarray(start + offset, start + offset + length),
    );
  }
  return { header, bytes };
}
