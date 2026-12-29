// Soft bodies for the hero's animal forms. Muscles are rounded cones and
// eggs melted into one distance field, which is then wrapped in a single
// skin. Each vertex remembers the muscles around it, so the same field
// gives the joint weights, the coat and the direction of every lock.
import {
  type Tint,
  type Vec,
  type Weights,
  Shape,
  TAU,
  blend,
  clamp,
  dice,
  mix,
} from "./sculpt";

export const add = (a: Vec, b: Vec, k = 1): Vec => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const size = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec): Vec => {
  const l = size(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const between = (a: Vec, b: Vec, t: number) =>
  a.map((v, k) => mix(v, b[k], t)) as Vec;

/** Colours are written as they look on screen, the game reads linear ones. */
export function ink(hex: string) {
  return [0, 2, 4]
    .map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      // A little softer than sRGB. The ambient light of the school is dim.
      const v = Math.pow(c, 1.72);
      return Math.round(v * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("");
}

type Muscle = {
  bone: string;
  melt: number;
  /** A carved muscle takes flesh away, for a socket or an ear. */
  carve: boolean;
  low: Vec;
  high: Vec;
  distance: (p: Vec) => number;
};

export type Skin = { at: Vec; normal: Vec; bone: string };
export type Coat = (skin: Skin) => string;

export class Flesh {
  private muscles: Muscle[] = [];
  private known = new Map<string, Skin>();

  /** Smaller softness keeps the neighbouring joints more independent. */
  constructor(private softness = 0.016) {}

  private put(
    bone: string,
    melt: number,
    low: Vec,
    high: Vec,
    distance: Muscle["distance"],
    carve = false,
  ) {
    this.muscles.push({ bone, melt, low, high, distance, carve });
    return this;
  }

  cone(bone: string, a: Vec, b: Vec, ra: number, rb: number, melt = 0.04) {
    const axis = add(b, a, -1);
    const l2 = dot(axis, axis);
    const rr = ra - rb;
    const a2 = l2 - rr * rr;
    const reach = Math.max(ra, rb);
    return this.put(
      bone,
      melt,
      a.map((v, k) => Math.min(v, b[k]) - reach) as Vec,
      a.map((v, k) => Math.max(v, b[k]) + reach) as Vec,
      (p) => {
        const pa = add(p, a, -1);
        const y = dot(pa, axis);
        const z = y - l2;
        const side = add(
          pa.map((v) => v * l2) as Vec,
          axis.map((v) => v * y) as Vec,
          -1,
        );
        const x2 = dot(side, side);
        const y2 = y * y * l2;
        const z2 = z * z * l2;
        const k = Math.sign(rr) * rr * rr * x2;
        if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) / l2 - rb;
        if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) / l2 - ra;
        return (Math.sqrt((x2 * a2) / l2) + y * rr) / l2 - ra;
      },
    );
  }

  egg(
    bone: string,
    centre: Vec,
    radii: Vec,
    melt = 0.04,
    turn: Vec = [0, 0, 0],
    carve = false,
  ) {
    // Rows of the inverse rotation. The angles match Shape.turn.
    const axes = new Shape([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]).turn(...turn).points;
    const reach = Math.max(...radii);
    return this.put(
      bone,
      melt,
      centre.map((v) => v - reach) as Vec,
      centre.map((v) => v + reach) as Vec,
      (p) => {
        const local = add(p, centre, -1);
        const q = axes.map((axis) => dot(local, axis));
        const k0 = Math.hypot(...q.map((v, k) => v / radii[k]));
        const k1 = Math.hypot(...q.map((v, k) => v / (radii[k] * radii[k])));
        return k1 < 1e-6 ? -Math.min(...radii) : (k0 * (k0 - 1)) / k1;
      },
      carve,
    );
  }

  /** A flat egg given by its own axes: across, along and through it. */
  leaf(
    bone: string,
    centre: Vec,
    axes: [Vec, Vec, Vec],
    radii: Vec,
    melt: number,
    carve = false,
  ) {
    const reach = Math.max(...radii);
    return this.put(
      bone,
      melt,
      centre.map((v) => v - reach) as Vec,
      centre.map((v) => v + reach) as Vec,
      (p) => {
        const local = add(p, centre, -1);
        const q = axes.map((axis) => dot(local, axis));
        const k0 = Math.hypot(...q.map((v, k) => v / radii[k]));
        const k1 = Math.hypot(...q.map((v, k) => v / (radii[k] * radii[k])));
        return k1 < 1e-6 ? -Math.min(...radii) : (k0 * (k0 - 1)) / k1;
      },
      carve,
    );
  }

  /** Distance from a point inside the flesh to its skin. */
  reach(from: Vec, direction: Vec, limit: number) {
    let t = 0;
    for (let i = 0; i < 60 && t < limit; i++) {
      const d = this.field(add(from, direction, t));
      if (d > -0.0002) break;
      t += Math.max(0.0004, -d * 0.8);
    }
    return Math.min(t, limit);
  }

  /** The same muscle on both sides. The bone name receives 0 or 1. */
  pair(build: (side: number, index: number) => void) {
    for (const index of [0, 1]) build(index * 2 - 1, index);
    return this;
  }

  field(p: Vec) {
    let d = 9;
    for (const m of this.muscles) {
      const near = m.distance(p);
      const h = Math.max(m.melt - Math.abs(m.carve ? d + near : d - near), 0);
      const soft = m.melt ? (h * h) / (4 * m.melt) : 0;
      d = m.carve ? Math.max(d, -near) + soft : Math.min(d, near) - soft;
    }
    return d;
  }

  slope(p: Vec): Vec {
    const e = 0.0012;
    return unit(
      [0, 1, 2].map((k) => {
        const a: Vec = [...p];
        const b: Vec = [...p];
        a[k] += e;
        b[k] -= e;
        return this.field(a) - this.field(b);
      }) as Vec,
    );
  }

  /** Slide a point onto the skin. */
  settle(p: Vec, steps = 5): Vec {
    for (let i = 0; i < steps; i++) p = add(p, this.slope(p), -this.field(p));
    return p;
  }

  weights: Weights = (p) => {
    const sums = new Map<string, number>();
    for (const m of this.muscles) {
      if (m.carve) continue;
      const w = Math.exp(-m.distance(p) / this.softness);
      sums.set(m.bone, (sums.get(m.bone) ?? 0) + w);
    }
    const order = [...sums].sort((a, b) => b[1] - a[1]).slice(0, 4);
    return order.filter(([, w]) => w > order[0][1] * 0.02);
  };

  at(p: Vec): Skin {
    const key = p.map((v) => Math.round(v * 8192)).join();
    let skin = this.known.get(key);
    if (!skin) {
      skin = { at: p, normal: this.slope(p), bone: this.weights(p)[0][0] };
      this.known.set(key, skin);
    }
    return skin;
  }

  tint(coat: Coat): Tint {
    return (p) => coat(this.at(p));
  }

  /** Surface nets with every vertex projected back onto the field. */
  wrap(cell: number) {
    const low: Vec = [9, 9, 9];
    const high: Vec = [-9, -9, -9];
    for (const m of this.muscles) {
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], m.low[k] - cell * 2);
        high[k] = Math.max(high[k], m.high[k] + cell * 2);
      }
    }
    const [nx, ny, nz] = low.map((v, k) => Math.ceil((high[k] - v) / cell) + 1);
    const values = new Float32Array(nx * ny * nz);
    const id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++)
          values[id(x, y, z)] = this.field([
            low[0] + x * cell,
            low[1] + y * cell,
            low[2] + z * cell,
          ]);
    const skin = new Shape([], [], 180);
    const cells = new Map<number, number>();
    for (let z = 0; z + 1 < nz; z++)
      for (let y = 0; y + 1 < ny; y++)
        for (let x = 0; x + 1 < nx; x++) {
          const sum: Vec = [0, 0, 0];
          let count = 0;
          for (let axis = 0; axis < 3; axis++)
            for (const s of [0, 1])
              for (const t of [0, 1]) {
                const a: Vec = [0, 0, 0];
                a[(axis + 1) % 3] = s;
                a[(axis + 2) % 3] = t;
                const b: Vec = [...a];
                b[axis] = 1;
                const va = values[id(x + a[0], y + a[1], z + a[2])];
                const vb = values[id(x + b[0], y + b[1], z + b[2])];
                if (va < 0 === vb < 0) continue;
                const cut = between(a, b, va / (va - vb));
                for (let k = 0; k < 3; k++) sum[k] += cut[k];
                count++;
              }
          if (!count) continue;
          const p = [x, y, z].map(
            (v, k) => low[k] + (v + sum[k] / count) * cell,
          ) as Vec;
          cells.set(id(x, y, z), skin.points.length);
          skin.points.push(this.settle(p, 2));
        }
    for (let z = 1; z + 1 < nz; z++)
      for (let y = 1; y + 1 < ny; y++)
        for (let x = 1; x + 1 < nx; x++) {
          const here = values[id(x, y, z)] < 0;
          for (let axis = 0; axis < 3; axis++) {
            const step: Vec = [0, 0, 0];
            step[axis] = 1;
            const there = values[id(x + step[0], y + step[1], z + step[2])] < 0;
            if (here === there) continue;
            const u: Vec = [0, 0, 0];
            const v: Vec = [0, 0, 0];
            u[(axis + 1) % 3] = 1;
            v[(axis + 2) % 3] = 1;
            const loop = [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1],
            ].map(([i, j]) =>
              cells.get(
                id(
                  x - u[0] * i - v[0] * j,
                  y - u[1] * i - v[1] * j,
                  z - u[2] * i - v[2] * j,
                ),
              )!,
            );
            if (!here) loop.reverse();
            skin.faces.push(
              [loop[0], loop[1], loop[2]],
              [loop[0], loop[2], loop[3]],
            );
          }
        }
    return this.outward(skin);
  }

  /** Every patch of this field looks away from the flesh. */
  private outward(shape: Shape) {
    let sum = 0;
    for (const face of shape.faces.slice(0, 60)) {
      const [a, b, c] = face.map((i) => shape.points[i]);
      const n = cross(add(b, a, -1), add(c, a, -1));
      sum += dot(n, this.slope(between(a, b, 0.5)));
    }
    return sum < 0 ? shape.flip() : shape;
  }

  /** One pointed lock lying on the coat. Its root is under the skin. */
  lock(
    root: Vec,
    flow: Vec,
    long: number,
    wide: number,
    lift = 0.25,
    curl = 0,
  ) {
    const { at, normal } = this.at(this.settle(root));
    const along = unit(add(flow, normal, -dot(flow, normal)));
    const side = cross(along, normal);
    const shape = new Shape([], [], 180);
    const rows = 5;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const w = wide * Math.pow(Math.sin(Math.PI * (0.2 + 0.8 * t)), 0.8);
      const thick = w * 0.42;
      let c = add(at, along, long * t);
      c = add(
        c,
        normal,
        -wide * 0.28 + long * (lift * t - lift * 0.55 * t * t),
      );
      c = add(c, side, curl * long * t * t);
      if (j === rows) {
        shape.points.push(c);
        break;
      }
      for (const [s, n] of [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -0.6],
      ])
        shape.points.push(add(add(c, side, s * w), normal, n * thick));
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 4; i++) {
        const a = j * 4 + i;
        const b = j * 4 + ((i + 1) % 4);
        if (j === rows - 1) shape.faces.push([a, rows * 4, b]);
        else shape.faces.push([a, b + 4, b], [a, a + 4, b + 4]);
      }
    return shape;
  }
}

/** Fine strands in the paint, stretched along the body. */
export function strands(seed: number) {
  const random = dice(seed);
  const waves = Array.from({ length: 7 }, () => [
    random(60, 190),
    random(60, 190),
    random(7, 26),
    random(0, TAU),
  ]);
  return ([x, y, z]: Vec) => {
    let sum = 0;
    for (const [a, b, c, d] of waves)
      sum += Math.sin(x * a + y * b + z * c + d);
    return clamp(sum / 9, -0.6, 0.6);
  };
}

export function shade(hex: string, amount: number) {
  return amount > 0
    ? blend(hex, "ffffff", amount)
    : blend(hex, "1c1026", -amount);
}
