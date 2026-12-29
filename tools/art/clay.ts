// A small modelling kit for artwork made directly for this project. It has
// no dependency on the reference game. Models are written in the same
// archive format, so streaming, seasons and the phone index work as usual.
import { join } from "node:path";

export type Point = [number, number, number];
export type Flat = [number, number];
export type Paint = {
  color: string;
  metal?: number;
  light?: number;
  alpha?: number;
  style?: "opaque" | "both" | "blend" | "add";
  picture?: string;
  relief?: number;
  grain?: number;
};

type Matrix = number[];
const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

function multiply(a: Matrix, b: Matrix): Matrix {
  const m: Matrix = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      let sum = col === 3 ? a[row * 4 + 3] : 0;
      for (let k = 0; k < 3; k++) sum += a[row * 4 + k] * b[k * 4 + col];
      m.push(sum);
    }
  }
  return m;
}

export function move(x: number, y: number, z: number): Matrix {
  return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
}

export function turn(x: number, y = 0, z = 0): Matrix {
  const [a, b, c] = [Math.cos(x), Math.cos(y), Math.cos(z)];
  const [d, e, f] = [Math.sin(x), Math.sin(y), Math.sin(z)];
  const rx: Matrix = [1, 0, 0, 0, 0, a, -d, 0, 0, d, a, 0];
  const ry: Matrix = [b, 0, e, 0, 0, 1, 0, 0, -e, 0, b, 0];
  const rz: Matrix = [c, -f, 0, 0, f, c, 0, 0, 0, 0, 1, 0];
  return multiply(ry, multiply(rx, rz));
}

export function grow(x: number, y = x, z = x): Matrix {
  return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
}

class Surface {
  vertices: number[] = [];
  normals: number[] = [];
  colors: number[] = [];
  uv: number[] = [];
  finish: number[] = [];
  indices: number[] = [];
  constructor(readonly paint: Paint) {}
}

function rgb(hex: string): Point {
  const n = parseInt(hex, 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function subtract(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Point, b: Point): Point {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: Point): Point {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
}

/** Distance from a point to a closed outline. */
export function edgeGap(at: Flat, outline: Flat[]) {
  let best = Infinity;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const along = (at[0] - a[0]) * dx + (at[1] - a[1]) * dy;
    const t = Math.max(0, Math.min(1, along / (dx * dx + dy * dy || 1)));
    best = Math.min(
      best,
      Math.hypot(at[0] - a[0] - dx * t, at[1] - a[1] - dy * t),
    );
  }
  return best;
}

function area(outline: Flat[]) {
  let sum = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    sum += a[0] * b[1] - a[1] * b[0];
  }
  return sum / 2;
}

/** Ear clipping. The outline runs counterclockwise and has no holes. */
function triangles(outline: Flat[]): number[] {
  const order = outline.map((_, i) => i);
  const result: number[] = [];
  let guard = outline.length * outline.length;
  while (order.length > 3 && guard-- > 0) {
    for (let i = 0; i < order.length; i++) {
      const a = order[(i + order.length - 1) % order.length];
      const b = order[i];
      const c = order[(i + 1) % order.length];
      if (area([outline[a], outline[b], outline[c]]) <= 1e-12) continue;
      const inside = order.some((k) => {
        if (k === a || k === b || k === c) return false;
        const p = outline[k];
        return (
          area([outline[a], outline[b], p]) >= 0 &&
          area([outline[b], outline[c], p]) >= 0 &&
          area([outline[c], outline[a], p]) >= 0
        );
      });
      if (inside) continue;
      result.push(a, b, c);
      order.splice(i, 1);
      break;
    }
  }
  result.push(order[0], order[1], order[2]);
  return result;
}

export function ring(radius: number, sides: number, squash = 1): Flat[] {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i * Math.PI * 2) / sides;
    return [Math.cos(a) * radius, Math.sin(a) * radius * squash];
  });
}

export function starShape(rays: number, outer: number, inner: number): Flat[] {
  return Array.from({ length: rays * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / rays;
    const r = i % 2 ? inner : outer;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

export function heartShape(size: number, steps = 40): Flat[] {
  return Array.from({ length: steps }, (_, i) => {
    const t = (-i * Math.PI * 2) / steps;
    const x = 16 * Math.sin(t) ** 3;
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    return [(x / 17) * size, ((y + 2) / 17) * size];
  });
}

export function crescentShape(size: number, steps = 18): Flat[] {
  const points: Flat[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = 0.7 + ((Math.PI * 2 - 1.4) * i) / steps;
    points.push([Math.cos(a) * size, Math.sin(a) * size]);
  }
  for (let i = 1; i < steps; i++) {
    const a = Math.PI * 2 - 0.98 - ((Math.PI * 2 - 1.96) * i) / steps;
    points.push([
      size * 0.36 + Math.cos(a) * size * 0.73,
      Math.sin(a) * size * 0.73,
    ]);
  }
  return points;
}

/** Cut the corners of an outline, keeping its overall silhouette. */
export function soften(outline: Flat[], rounds = 2, ratio = 0.24): Flat[] {
  let points = outline;
  for (let round = 0; round < rounds; round++) {
    points = points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length];
      const mix = (t: number): Flat => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ];
      return [mix(ratio), mix(1 - ratio)];
    });
  }
  return points;
}

/** A smooth curve through the given points, for turned pottery. */
export function curve(points: Flat[], steps = 5): Flat[] {
  const result: Flat[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[i];
    const c = points[i + 1];
    const d = points[Math.min(points.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const at = (j: 0 | 1) =>
        b[j] +
        0.5 *
          t *
          (c[j] -
            a[j] +
            t *
              (2 * a[j] -
                5 * b[j] +
                4 * c[j] -
                d[j] +
                t * (3 * (b[j] - c[j]) + d[j] - a[j])));
      result.push([Math.max(0, at(0)), at(1)]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

export class Clay {
  readonly surfaces = new Map<string, Surface>();
  private frame = IDENTITY;

  /** Build inside a local frame. Matrices apply from left to right. */
  at(steps: Matrix | Matrix[], build: () => void) {
    const before = this.frame;
    const list = (typeof steps[0] === "number" ? [steps] : steps) as Matrix[];
    for (const step of list) this.frame = multiply(this.frame, step);
    build();
    this.frame = before;
  }

  private surface(paint: Paint) {
    const { style = "opaque", picture = "", relief = 0 } = paint;
    const key = [style, picture, relief].join(":");
    let surface = this.surfaces.get(key);
    if (!surface) {
      surface = new Surface(paint);
      this.surfaces.set(key, surface);
    }
    return surface;
  }

  mesh(
    paint: Paint,
    points: Point[],
    normals: Point[],
    faces: number[],
    uv?: Flat[],
  ) {
    const target = this.surface(paint);
    const m = this.frame;
    const first = target.vertices.length / 3;
    const color = rgb(paint.color);
    // Inverse transpose up to a uniform factor: cofactors of the basis.
    const c0: Point = [m[0], m[4], m[8]];
    const c1: Point = [m[1], m[5], m[9]];
    const c2: Point = [m[2], m[6], m[10]];
    const n0 = cross(c1, c2);
    const n1 = cross(c2, c0);
    const n2 = cross(c0, c1);
    const flip = c0[0] * n0[0] + c0[1] * n0[1] + c0[2] * n0[2] < 0 ? -1 : 1;
    points.forEach((p, i) => {
      for (let row = 0; row < 3; row++) {
        target.vertices.push(
          m[row * 4] * p[0] +
            m[row * 4 + 1] * p[1] +
            m[row * 4 + 2] * p[2] +
            m[row * 4 + 3],
        );
      }
      const n = normals[i];
      const world = unit([
        flip * (n0[0] * n[0] + n1[0] * n[1] + n2[0] * n[2]),
        flip * (n0[1] * n[0] + n1[1] * n[1] + n2[1] * n[2]),
        flip * (n0[2] * n[0] + n1[2] * n[1] + n2[2] * n[2]),
      ]);
      target.normals.push(...world);
      target.colors.push(...color, paint.alpha ?? 1);
      target.finish.push(paint.light || -(paint.metal ?? 0), 0);
      const scale = paint.grain ?? 1;
      const map =
        uv?.[i] ??
        (Math.abs(n[1]) > 0.7
          ? [p[0], p[2]]
          : Math.abs(n[0]) > 0.7
            ? [p[2], p[1]]
            : [p[0], p[1]]);
      target.uv.push(map[0] * scale, map[1] * scale);
    });
    // Source faces are counterclockwise. The engine culls the opposite way.
    for (let i = 0; i < faces.length; i += 3) {
      let [a, b, c] = [faces[i], faces[i + 1], faces[i + 2]];
      // The authored normals decide which side of a triangle is outside.
      const face = cross(
        subtract(points[b], points[a]),
        subtract(points[c], points[a]),
      );
      const outside = [a, b, c].reduce(
        (sum, k) =>
          sum + face.reduce((d, v, axis) => d + v * normals[k][axis], 0),
        0,
      );
      if (outside < 0) [b, c] = [c, b];
      if (flip > 0) target.indices.push(first + a, first + c, first + b);
      else target.indices.push(first + a, first + b, first + c);
    }
  }

  private smooth(paint: Paint, points: Point[], faces: number[]) {
    const normals: Point[] = points.map(() => [0, 0, 0]);
    for (let i = 0; i < faces.length; i += 3) {
      const [a, b, c] = [faces[i], faces[i + 1], faces[i + 2]];
      const n = cross(
        subtract(points[b], points[a]),
        subtract(points[c], points[a]),
      );
      for (const k of [a, b, c]) {
        for (let j = 0; j < 3; j++) normals[k][j] += n[j];
      }
    }
    this.mesh(paint, points, normals.map(unit), faces);
  }

  private polygon(paint: Paint, points: Point[]) {
    const n = unit(
      cross(subtract(points[1], points[0]), subtract(points[2], points[0])),
    );
    const faces: number[] = [];
    for (let i = 2; i < points.length; i++) faces.push(0, i - 1, i);
    this.mesh(
      paint,
      points,
      points.map(() => n),
      faces,
    );
  }

  /** A box centred on the origin with chamfered edges. */
  box(
    paint: Paint,
    width: number,
    height: number,
    depth: number,
    bevel = 0.02,
  ) {
    const half: Point = [width / 2, height / 2, depth / 2];
    const b = Math.min(bevel, ...half.map((v) => v * 0.8));
    const corner = (sign: Point, axis: number): Point =>
      sign.map((s, i) => s * (half[i] - (i === axis ? 0 : b))) as Point;
    const outward = (points: Point[], direction: Point) => {
      const n = cross(
        subtract(points[1], points[0]),
        subtract(points[2], points[0]),
      );
      const dot =
        n[0] * direction[0] + n[1] * direction[1] + n[2] * direction[2];
      this.polygon(paint, dot < 0 ? points.toReversed() : points);
    };
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      for (const side of [-1, 1]) {
        const signs = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, c]) => {
          const s: Point = [0, 0, 0];
          s[axis] = side;
          s[u] = a;
          s[v] = c;
          return s;
        });
        const direction: Point = [0, 0, 0];
        direction[axis] = side;
        outward(
          signs.map((s) => corner(s, axis)),
          direction,
        );
        for (const other of [-1, 1]) {
          const one: Point = [0, 0, 0];
          one[axis] = side;
          one[u] = other;
          one[v] = -1;
          const two = [...one] as Point;
          two[v] = 1;
          const slope: Point = [0, 0, 0];
          slope[axis] = side;
          slope[u] = other;
          outward(
            [
              corner(one, axis),
              corner(two, axis),
              corner(two, u),
              corner(one, u),
            ],
            slope,
          );
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const sign: Point = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
      outward([corner(sign, 0), corner(sign, 1), corner(sign, 2)], sign);
    }
  }

  /** Revolve [radius, height] pairs, listed from the bottom upwards. */
  lathe(paint: Paint, profile: Flat[], sides = 28) {
    const slopes = profile.slice(1).map((p, i) => {
      const dr = p[0] - profile[i][0];
      const dy = p[1] - profile[i][1];
      const length = Math.hypot(dr, dy) || 1;
      return [dy / length, -dr / length];
    });
    const blend = (a: number[], b?: number[]) => {
      if (!b || a[0] * b[0] + a[1] * b[1] < 0.72) return a;
      const length = Math.hypot(a[0] + b[0], a[1] + b[1]);
      return [(a[0] + b[0]) / length, (a[1] + b[1]) / length];
    };
    for (let s = 0; s < slopes.length; s++) {
      const low = profile[s];
      const high = profile[s + 1];
      if (low[0] < 1e-5 && high[0] < 1e-5) continue;
      const ends = [
        blend(slopes[s], slopes[s - 1]),
        blend(slopes[s], slopes[s + 1]),
      ];
      const points: Point[] = [];
      const normals: Point[] = [];
      const uv: Flat[] = [];
      const faces: number[] = [];
      for (let i = 0; i <= sides; i++) {
        const a = (i * Math.PI * 2) / sides;
        [low, high].forEach((p, k) => {
          points.push([Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]]);
          normals.push([
            Math.sin(a) * ends[k][0],
            ends[k][1],
            Math.cos(a) * ends[k][0],
          ]);
          uv.push([(i / sides) * 2.4, p[1]]);
        });
        if (i < sides) {
          const k = i * 2;
          if (low[0] > 1e-5) faces.push(k, k + 2, k + 1);
          if (high[0] > 1e-5) faces.push(k + 1, k + 2, k + 3);
        }
      }
      this.mesh(paint, points, normals, faces, uv);
    }
  }

  ball(paint: Paint, x: number, y = x, z = x, sides = 20) {
    const rows = Math.max(6, Math.round(sides * 0.6));
    const profile: Flat[] = Array.from({ length: rows + 1 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / rows;
      return [Math.max(0, Math.cos(a)), Math.sin(a)];
    });
    this.at(grow(x, y, z), () => this.lathe(paint, profile, sides));
  }

  /** A round tube through the given points. Radius may change on the way. */
  tube(
    paint: Paint,
    path: Point[],
    radius: number | ((t: number) => number),
    sides = 12,
    closed = false,
    squash = 1,
  ) {
    const size = typeof radius === "number" ? () => radius : radius;
    const points: Point[] = [];
    const normals: Point[] = [];
    const uv: Flat[] = [];
    const faces: number[] = [];
    let up: Point = [0, 0, 0];
    const count = path.length + (closed ? 1 : 0);
    const pick = (i: number) => path[(i + path.length) % path.length];
    for (let i = 0; i < count; i++) {
      const before = closed ? pick(i - 1) : path[Math.max(0, i - 1)];
      const after = closed
        ? pick(i + 1)
        : path[Math.min(path.length - 1, i + 1)];
      const forward = unit(subtract(after, before));
      if (i === 0) {
        up = Math.abs(forward[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      }
      const right = unit(cross(forward, up));
      up = unit(cross(right, forward));
      const r = size(i / (count - 1));
      const centre = pick(i);
      for (let j = 0; j <= sides; j++) {
        const a = (j * Math.PI * 2) / sides;
        const c = Math.cos(a);
        const s = Math.sin(a) * squash;
        const n = [0, 1, 2].map((k) => right[k] * c + up[k] * s) as Point;
        points.push([0, 1, 2].map((k) => centre[k] + n[k] * r) as Point);
        normals.push(unit(n));
        uv.push([j / sides, i * 0.2]);
        if (i > 0 && j > 0) {
          const k = i * (sides + 1) + j;
          const row = sides + 1;
          faces.push(k - row - 1, k - row, k, k - row - 1, k, k - 1);
        }
      }
    }
    if (!closed) {
      for (const end of [0, count - 1]) {
        const centre = points.length;
        const n = unit(
          end ? subtract(path[end], path[end - 1]) : subtract(path[0], path[1]),
        );
        points.push(path[end]);
        normals.push(n);
        uv.push([0, 0]);
        for (let j = 0; j <= sides; j++) {
          points.push(points[end * (sides + 1) + j]);
          normals.push(n);
          uv.push([0, 0]);
          if (j > 0) {
            if (end) faces.push(centre, centre + j, centre + j + 1);
            else faces.push(centre, centre + j + 1, centre + j);
          }
        }
      }
    }
    this.mesh(paint, points, normals, faces, uv);
  }

  hoop(
    paint: Paint,
    radius: number,
    thickness: number,
    sides = 40,
    round = 10,
  ) {
    const path = ring(radius, sides).map(([x, y]): Point => [x, y, 0]);
    this.tube(paint, path, thickness, round, true);
  }

  /** Raise an outline drawn in XY towards positive Z, with a soft rim. */
  plate(paint: Paint, outline: Flat[], depth: number, bevel = 0, back = false) {
    const shape = area(outline) < 0 ? outline.toReversed() : outline;
    const n = shape.length;
    const sides = shape.map((a, i) => {
      const b = shape[(i + 1) % n];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / length, (a[0] - b[0]) / length];
    });
    const inset = shape.map((p, i): Flat => {
      const a = sides[(i + n - 1) % n];
      const b = sides[i];
      const scale = bevel / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
      return [p[0] - (a[0] + b[0]) * scale, p[1] - (a[1] + b[1]) * scale];
    });
    const top = triangles(shape);
    this.mesh(
      paint,
      inset.map(([x, y]) => [x, y, depth]),
      inset.map(() => [0, 0, 1]),
      top,
    );
    if (back) {
      this.mesh(
        paint,
        shape.map(([x, y]) => [x, y, 0]),
        shape.map(() => [0, 0, -1]),
        top.toReversed(),
      );
    }
    const walls: [Flat[], number, Flat[], number, number][] = [
      [shape, 0, shape, depth - bevel, 0],
    ];
    if (bevel > 0) walls.push([shape, depth - bevel, inset, depth, 0.8]);
    for (const [low, z0, high, z1, lean] of walls) {
      const points: Point[] = [];
      const normals: Point[] = [];
      const faces: number[] = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const previous = sides[(i + n - 1) % n];
        const next = sides[j];
        const here = sides[i];
        const mix = (other: number[]) =>
          other[0] * here[0] + other[1] * here[1] > 0.75
            ? [other[0] + here[0], other[1] + here[1]]
            : here;
        const first = unit([...(mix(previous) as Flat), lean]);
        const last = unit([...(mix(next) as Flat), lean]);
        const k = points.length;
        points.push(
          [...low[i], z0],
          [...low[j], z0],
          [...high[j], z1],
          [...high[i], z1],
        );
        normals.push(first, last, last, first);
        faces.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
      this.mesh(paint, points, normals, faces);
    }
  }

  /** Puff up an outline like dough. Height follows the nearest edge. */
  pillow(
    paint: Paint,
    outline: Flat[],
    height: number,
    reach: number,
    rows = 9,
  ) {
    const shape = area(outline) < 0 ? outline.toReversed() : outline;
    const points: Point[] = [[0, height, 0]];
    const faces: number[] = [];
    const n = shape.length;
    for (let row = 1; row <= rows; row++) {
      const t = Math.sin((row / rows) * Math.PI * 0.5);
      for (const p of shape) {
        const at: Flat = [p[0] * t, p[1] * t];
        const gap = row === rows ? 0 : edgeGap(at, shape);
        const rise = 1 - Math.min(1, gap / reach);
        points.push([at[0], height * Math.sqrt(1 - rise * rise), -at[1]]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const here = 1 + (row - 1) * n;
        if (row === 1) faces.push(0, here + i, here + j);
        else {
          const inner = here - n;
          faces.push(inner + i, here + i, here + j);
          faces.push(inner + i, here + j, inner + j);
        }
      }
    }
    points[0][1] =
      height *
      Math.sqrt(1 - (1 - Math.min(1, edgeGap([0, 0], shape) / reach)) ** 2);
    this.smooth(paint, points, faces);
  }

  /** A flat card facing positive Z. */
  card(paint: Paint, width: number, height: number) {
    const x = width / 2;
    const y = height / 2;
    this.mesh(
      paint,
      [
        [-x, -y, 0],
        [x, -y, 0],
        [x, y, 0],
        [-x, y, 0],
      ],
      Array.from({ length: 4 }, (): Point => [0, 0, 1]),
      [0, 1, 2, 0, 2, 3],
      [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ].map(([u, v]): Flat => [u / (paint.grain ?? 1), v / (paint.grain ?? 1)]),
    );
  }
}

export class Library {
  private blocks = new Map<string, Uint8Array>();
  private objects: Record<string, object> = {};
  private triangles = 0;

  private save(data: Float32Array | Int32Array) {
    const bytes = new Uint8Array(data.buffer);
    const id = Bun.hash(bytes).toString(36);
    this.blocks.set(id, bytes);
    return id;
  }

  model(name: string, build: (clay: Clay) => void) {
    const clay = new Clay();
    build(clay);
    const surfaces = [];
    for (const { paint, ...data } of clay.surfaces.values()) {
      const round = (v: number) => Math.round(v * 4096) / 4096;
      const arrays: Record<string, string> = {
        vertices: this.save(new Float32Array(data.vertices.map(round))),
        normals: this.save(new Float32Array(data.normals)),
        colors: this.save(new Float32Array(data.colors)),
      };
      if (paint.picture) {
        arrays.uv = this.save(new Float32Array(data.uv.map(round)));
      }
      arrays.finish = this.save(new Float32Array(data.finish));
      arrays.indices = this.save(new Int32Array(data.indices));
      this.triangles += data.indices.length / 3;
      surfaces.push({
        style: paint.style ?? "opaque",
        picture: paint.picture ?? "",
        ...(paint.relief ? { relief: paint.relief } : {}),
        arrays,
      });
    }
    this.objects[name] = { fixtures: [], surfaces, skeleton: null };
  }

  async write(name: string, folder = "assets/art") {
    const ranges: Record<string, [number, number]> = {};
    let length = 0;
    for (const [id, bytes] of this.blocks) {
      ranges[id] = [length, bytes.byteLength];
      length += bytes.byteLength;
    }
    const index = Buffer.from(
      JSON.stringify({ objects: this.objects, lights: [], ranges }),
    );
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(index.length);
    const raw = Buffer.concat([prefix, index, ...this.blocks.values()]);
    const packed = Bun.zstdCompressSync(raw, { level: 13 });
    const size = Buffer.alloc(4);
    size.writeUInt32LE(raw.length);
    await Bun.write(join(folder, name + ".wsp"), Buffer.concat([size, packed]));
    console.log(
      `${name}: ${Object.keys(this.objects).length} models, ` +
        `${Math.round(this.triangles / 1000)}k triangles, ` +
        `${Math.round(packed.length / 1000)} kB`,
    );
  }
}
