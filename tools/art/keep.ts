// Two tall halls beside the grand staircase, their moving flights and the
// clockwork that turns them. The masonry, glass and lanterns come from the
// same library as the towers and side wings.
import * as T from "three";
import { gallery, inscription } from "ref/academic/gallery";
import {
  Mason,
  circle,
  paint,
  type Point,
  type Surface,
} from "ref/castle/stonework";
import { makePaints } from "ref/castle/paints";
import { Details } from "ref/castle/details";
import { college } from "ref/castle/college";
import { spireRoof } from "ref/castle/spires";
import { northDoor } from "ref/academic/plan";
import { panel } from "ref/rooms/workshop";
import { Pack } from "./pack";
import { fitted } from "./wings";
import {
  atrium,
  benches,
  bounds,
  ceiling,
  columns,
  disc,
  dockPoint,
  docks,
  foyer,
  parlour,
  piers,
  pivot,
  rails,
  reach,
  screens,
  shoulder,
  slabs,
  southWall,
  storey,
  strip,
  wall,
  type Point2,
  type Side,
  type Slab,
} from "./keep_plan";

type Palette = ReturnType<typeof makePaints>;
const sides = [-1, 1] as const;
const quarter = Math.PI / 2;

/** Carpets tell the storeys apart. The same colours mark the signs. */
const cloth = [0x7b2338, 0x23528a, 0x2c6a55, 0x60408c];
const glass: Record<string, number> = {
  "-1": 0x7ea6ff,
  "0": 0xcaa9ff,
  "1": 0xffcf86,
};

const tints = [0x244c86, 0x7d2b46, 0x2b6957, 0x5b3d88];
const constellations: Point2[][] = [
  [
    [-1.1, 1.2],
    [-0.5, 1.9],
    [0.1, 1.6],
    [0.6, 2.3],
    [1.2, 2.0],
  ],
  [
    [-0.9, 2.3],
    [-0.3, 1.5],
    [0.3, 1.5],
    [0.9, 2.3],
    [0, 0.9],
  ],
  [
    [-1.1, 1.7],
    [-0.4, 2.2],
    [0.3, 2.0],
    [0.7, 1.3],
    [0.1, 1.0],
  ],
  [
    [0, 2.5],
    [-0.8, 1.9],
    [-0.5, 1.0],
    [0.5, 1.0],
    [0.8, 1.9],
  ],
];

export class Hall {
  readonly d: Details;
  readonly wood: Surface;
  readonly marble: Surface;
  readonly slate: Surface;
  readonly night: Surface;

  constructor(
    readonly m: Mason,
    readonly p: Palette,
  ) {
    this.d = new Details(m, p);
    this.wood = paint(p.dark.material, 0x5b3038);
    this.marble = paint(p.dark.material, 0xa98c92);
    this.slate = paint(p.dark.material, 0x635068);
    this.night = paint(p.dark.material, 0x1d2452);
  }

  rug(level: number) {
    return paint(this.p.carpet.material, cloth[level]);
  }

  tinted(side: number) {
    const { p } = this;
    return new Details(this.m, {
      ...p,
      pane: paint(p.pane.material, glass[side], 1, 1.3),
      glow: paint(p.glow.material, glass[side], 1, 0.5),
      snow: p.moulding,
    });
  }

  finish(name: string) {
    return this.m.finish(name);
  }

  // A lancet window sits behind every storey. Between the bays an engaged
  // shaft runs from the floor to the cove without a break.
  wall(
    length: number,
    options: {
      side: number;
      bays: number;
      top?: number;
      doors?: { at: number; width: number; height: number; level?: number }[];
      blank?: (bay: number, level: number) => boolean;
      levels?: number;
      shafts?: boolean;
    },
  ) {
    const { m, p, d } = this;
    const { side, bays, doors = [], levels = 4 } = options;
    const top = options.top ?? 19;
    const pane = this.tinted(side);
    const bay = length / bays;
    for (let level = 0; level < levels; level++) {
      const base = level * storey;
      const cap = level === levels - 1 ? top : base + storey;
      const gaps = doors
        .filter((door) => (door.level ?? 0) === level)
        .sort((a, b) => a.at - b.at);
      let from = -length / 2;
      const spans: [number, number][] = [];
      for (const door of gaps) {
        spans.push([from, door.at - door.width / 2]);
        from = door.at + door.width / 2;
        const lintel = base + door.height;
        m.block(
          p.wall,
          door.at,
          (lintel + cap) / 2,
          -0.15,
          door.width,
          cap - lintel,
          0.3,
          0.8,
          0.9,
        );
      }
      spans.push([from, length / 2]);
      const tone = 0.62 + level * 0.1;
      for (const [a, b] of spans) {
        if (b - a < 0.02) {
          continue;
        }
        const mid = (a + b) / 2;
        const w = b - a;
        m.block(
          p.wall,
          mid,
          (base + cap) / 2,
          -0.15,
          w,
          cap - base,
          0.3,
          tone,
          tone + 0.13,
        );
        m.block(this.wood, mid, base + 0.55, 0.05, w, 1.1, 0.1, 0.74, 1);
        m.block(p.gold, mid, base + 1.12, 0.1, w, 0.05, 0.12);
        m.block(p.gold, mid, base + 0.16, 0.08, w, 0.035, 0.1);
        const count = Math.max(1, Math.round(w / 1.1));
        for (let i = 1; i < count; i++) {
          m.block(
            p.dark,
            a + (w * i) / count,
            base + 0.6,
            0.108,
            0.05,
            0.8,
            0.02,
          );
        }
      }
      m.block(p.moulding, 0, cap - 0.62, 0.05, length, 0.2, 0.16, 0.9);
      for (let i = 0; i < bays; i++) {
        const x = (i + 0.5) * bay - length / 2;
        const beside = gaps.some(
          (door) => Math.abs(door.at - x) < door.width / 2 + 0.9,
        );
        if (beside || options.blank?.(i, level)) {
          continue;
        }
        const width = Math.min(1.56, bay * 0.46);
        m.local(x, base + 1.5, 0.02, 0, () =>
          pane.lancet(width, Math.min(2.86, cap - base - 1.9), 2),
        );
      }
    }
    if (options.shafts !== false) {
      for (let i = 0; i <= bays; i++) {
        const x = i * bay - length / 2;
        if (
          doors.some((door) => Math.abs(door.at - x) < door.width / 2 + 0.3)
        ) {
          continue;
        }
        m.local(x, 0, 0.1, 0, () => this.shaft(0.2, top, 6));
      }
    }
    m.block(p.pale, 0, top - 0.16, 0.12, length, 0.32, 0.4);
    m.block(p.gold, 0, top - 0.38, 0.2, length, 0.07, 0.34);
  }

  shaft(radius: number, height: number, faces = 8, bands = true) {
    const { m, p } = this;
    m.taper(p.moulding, 0, 0.42, radius * 1.75, radius * 1.45, faces, 0.72, 1);
    m.taper(p.gold, 0.42, 0.5, radius * 1.4, radius * 1.36, faces);
    m.taper(
      p.pale,
      0.5,
      height - 0.7,
      radius,
      radius * 0.92,
      faces,
      0.72,
      1.04,
    );
    m.taper(
      p.gold,
      height - 0.7,
      height - 0.6,
      radius * 1.24,
      radius * 1.24,
      faces,
    );
    m.taper(p.moulding, height - 0.6, height, radius, radius * 2.05, faces);
    if (bands) {
      for (let y = storey; y < height - 1; y += storey) {
        m.taper(p.gold, y - 0.3, y - 0.17, radius * 1.22, radius * 1.22, faces);
      }
    }
  }

  // Bulbs are registered with the lamp system, so every lantern in the
  // halls can be put out and lit again with a charm.
  sconce(x: number, y: number, z: number, yaw: number, scale = 0.62) {
    const { m, p, d } = this;
    m.local(x, y, z, yaw, () => {
      m.block(p.iron, 0, 0.5, 0.02, 0.2, 0.52, 0.06);
      m.beam(p.gold, [0, 0.72, 0.02], [0, 0.78, 0.36], 0.045);
      m.beam(p.gold, [0, 0.36, 0.02], [0, 0.7, 0.3], 0.03);
      m.local(0, 0.02, 0.36, 0, () => d.lantern(scale));
    });
  }

  slab(slab: Slab) {
    const { m, p } = this;
    const { x0, x1, z0, z1 } = bounds(slab);
    const y = slab.level * storey;
    const cuts = slab.drum ? 6 : 1;
    const straight = slab.drum ? Math.min(southWall(x0), southWall(x1)) : z1;
    // Follow the drum with short strips. Each keeps the same thickness.
    for (let i = 0; i < cuts; i++) {
      const a = x0 + ((x1 - x0) * i) / cuts;
      const b = x0 + ((x1 - x0) * (i + 1)) / cuts;
      const za = slab.drum ? Math.min(z1, southWall(a) + 0.12) : z1;
      const zb = slab.drum ? Math.min(z1, southWall(b) + 0.12) : z1;
      const low = y - 0.36;
      if (slab.drum) {
        m.face(
          this.marble,
          [a, y, za],
          [b, y, zb],
          [b, y, straight],
          [a, y, straight],
          b - a,
          2,
          0.94,
          1.04,
        );
      }
      m.face(
        p.dark,
        [a, low, z0],
        [b, low, z0],
        [b, low, zb],
        [a, low, za],
        b - a,
        z1 - z0,
        0.86,
      );
    }
    this.pavement(x0, x1, z0, straight, y);
    const w = x1 - x0;
    const depth =
      (slab.drum ? Math.min(z1, southWall((x0 + x1) / 2)) : z1) - z0;
    const cx = (x0 + x1) / 2;
    const cz = z0 + depth / 2;
    const wide = w >= depth;
    const rug = this.rug(slab.level);
    const band = Math.min(1.36, (wide ? depth : w) * 0.48);
    const long = (wide ? w : depth) - (slab.drum ? 1.5 : 0.04);
    m.block(
      rug,
      cx,
      y + 0.008,
      cz,
      wide ? long : band,
      0.016,
      wide ? band : long,
      0.92,
    );
    for (const s of sides) {
      const at = (s * band) / 2;
      m.block(
        p.gold,
        wide ? cx : cx + at,
        y + 0.012,
        wide ? cz + at : cz,
        wide ? long : 0.055,
        0.02,
        wide ? 0.055 : long,
      );
    }
    // Coffers are visible from the floor and from every lower gallery.
    const beams = Math.max(1, Math.round((wide ? w : depth) / 2.2));
    for (let i = 0; i <= beams; i++) {
      const t = i / beams;
      const bx = wide ? x0 + w * t : cx;
      const bz = wide ? cz : z0 + depth * t;
      m.block(
        this.wood,
        bx,
        y - 0.44,
        bz,
        wide ? 0.17 : w - 0.1,
        0.18,
        wide ? depth - 0.1 : 0.17,
        0.85,
      );
      if (i < beams) {
        const sx = wide ? x0 + (w * (i + 0.5)) / beams : cx;
        const sz = wide ? cz : z0 + (depth * (i + 0.5)) / beams;
        m.local(sx, y - 0.39, sz, 0, () => this.rosette(0.4));
      }
    }
  }

  // Two rows of stone tiles stay visible on both sides of each runner.
  pavement(x0: number, x1: number, z0: number, z1: number, y: number) {
    const nx = Math.max(1, Math.round((x1 - x0) / 0.83));
    const nz = Math.max(1, Math.round((z1 - z0) / 0.83));
    for (let i = 0; i < nx; i++) {
      for (let k = 0; k < nz; k++) {
        const a = x0 + ((x1 - x0) * i) / nx;
        const b = x0 + ((x1 - x0) * (i + 1)) / nx;
        const c = z0 + ((z1 - z0) * k) / nz;
        const e = z0 + ((z1 - z0) * (k + 1)) / nz;
        const under =
          nx > 3 && nz > 3 && i > 0 && k > 0 && i < nx - 1 && k < nz - 1;
        const surface = (i + k) % 2 ? this.slate : this.marble;
        this.m.face(
          surface,
          [a, y, e],
          [b, y, e],
          [b, y, c],
          [a, y, c],
          1,
          1,
          (under ? 0.9 : 0.97) + 0.1 * this.m.random(),
        );
      }
    }
  }

  /** A woven constellation. Its folds keep the same drawing on both sides. */
  hanging(index: number, width: number, height: number) {
    const { m, p, d } = this;
    const fabric = paint(p.carpet.material, tints[index % 4]);
    const folds = Math.round(width * 7.6);
    for (let i = 0; i < folds; i++) {
      const x = (k: number) => -width / 2 + (width * k) / folds;
      const z = (k: number) => 0.045 * Math.sin(k * 1.35);
      const tone = 0.82 + 0.22 * Math.cos(i * 1.35);
      m.face(
        fabric,
        [x(i), 0.08, z(i)],
        [x(i + 1), 0.08, z(i + 1)],
        [x(i + 1), height, z(i + 1)],
        [x(i), height, z(i)],
        1,
        1,
        tone * 0.82,
        tone * 1.1,
      );
    }
    return () => {
      const points = constellations[index % 4];
      const k = Math.min(width / 3.4, height / 3.05);
      for (const [i, [x, y]] of points.entries()) {
        d.sparkle(x * k, y * k, 0, (i === 0 ? 0.24 : 0.16) * k, true);
        if (i > 0) {
          const [a, b] = points[i - 1];
          m.beam(p.gold, [a * k, b * k, 0], [x * k, y * k, 0], 0.025);
        }
      }
      m.block(p.gold, 0, 0.32, 0.01, width - 0.12, 0.05, 0.02);
      m.block(p.gold, 0, height - 0.3, 0.01, width - 0.12, 0.05, 0.02);
    };
  }

  /** A wall hanging under a brass rail for a bay without a window. */
  tapestry(index: number, width: number, height: number) {
    const { m, p } = this;
    m.local(0, 0, 0.09, 0, () => {
      const drawing = this.hanging(index, width, height);
      m.local(0, 0, 0.075, 0, drawing);
    });
    m.block(p.gold, 0, height + 0.02, 0.12, width + 0.36, 0.09, 0.09);
    for (const s of sides) {
      m.local(s * (width / 2 + 0.2), height + 0.02, 0.12, 0, () =>
        m.block(p.gold, 0, 0, 0, 0.16, 0.16, 0.16),
      );
    }
  }

  bench(width = 2.1) {
    const { m, p } = this;
    m.block(this.wood, 0, 0.36, 0, width, 0.12, 0.56, 1.1);
    m.block(this.rug(1), 0, 0.46, 0.01, width - 0.16, 0.1, 0.5);
    m.block(p.gold, 0, 0.29, 0.29, width, 0.03, 0.02);
    for (const s of sides) {
      m.block(this.wood, s * (width / 2 - 0.1), 0.15, 0, 0.12, 0.3, 0.5, 0.8);
      m.block(this.wood, s * (width / 2 - 0.03), 0.66, 0, 0.09, 0.48, 0.52, 1);
      m.block(p.gold, s * (width / 2 - 0.03), 0.92, 0, 0.13, 0.05, 0.56);
    }
  }

  rosette(size: number) {
    const { m, p } = this;
    for (let i = 0; i < 8; i++) {
      const at = (k: number, r: number): Point => {
        const a = (circle * k) / 16;
        return [Math.cos(a) * r, 0, Math.sin(a) * r];
      };
      const k = i * 2;
      m.face(
        p.gold,
        at(k - 1, size * 0.3),
        at(k, size),
        at(k + 1, size * 0.3),
        [0, -0.05, 0],
        1,
        1,
        0.9,
      );
    }
  }

  balustrade(from: Point2, to: Point2, level: number) {
    const { m, p } = this;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const y = level * storey;
    const yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
    m.local(from[0], y, from[1], yaw, () => {
      m.block(
        p.pale,
        length / 2,
        -0.17,
        0,
        length + 0.12,
        0.34,
        0.24,
        0.78,
        1.04,
      );
      m.block(p.gold, length / 2, 0.025, 0, length + 0.1, 0.05, 0.28);
      m.block(p.gold, length / 2, -0.35, 0, length + 0.08, 0.045, 0.26);
      m.block(this.wood, length / 2, 1.0, 0, length, 0.09, 0.15, 1.1);
      m.block(p.gold, length / 2, 0.945, 0, length, 0.03, 0.1);
      m.block(p.gold, length / 2, 0.24, 0, length, 0.03, 0.05);
      const posts = Math.max(1, Math.round(length / 1.7));
      for (let i = 0; i <= posts; i++) {
        const x = Math.min(length - 0.06, Math.max(0.06, (length * i) / posts));
        m.block(this.wood, x, 0.55, 0, 0.13, 1.1, 0.13);
        m.local(x, 1.1, 0, 0, () => {
          m.taper(p.gold, 0, 0.09, 0.05, 0.1, 6);
          m.taper(p.gold, 0.09, 0.2, 0.1, 0.02, 6);
        });
        if (i === posts) {
          continue;
        }
        const next = Math.min(length - 0.06, (length * (i + 1)) / posts);
        const gap = next - x;
        const bars = Math.max(1, Math.round(gap / 0.42));
        for (let k = 1; k < bars; k++) {
          const bx = x + (gap * k) / bars;
          m.block(p.gold, bx, 0.58, 0, 0.026, 0.7, 0.026, 0.95);
        }
        const cx = x + gap / 2;
        for (const s of sides) {
          m.beam(p.gold, [cx + s * 0.2, 0.59, 0], [cx, 0.81, 0], 0.03);
          m.beam(p.gold, [cx + s * 0.2, 0.59, 0], [cx, 0.37, 0], 0.03);
        }
      }
      const brackets = Math.max(1, Math.round(length / 3));
      for (let i = 0; i < brackets; i++) {
        const x = ((i + 0.5) * length) / brackets;
        m.block(p.moulding, x, -0.5, 0, 0.2, 0.34, 0.34, 0.8);
        m.block(p.gold, x, -0.7, 0, 0.14, 0.06, 0.24);
      }
    });
  }

  // The end posts of an open side carry a star. Casting at one calls the
  // flight to that gallery, so the shape has to read from a distance.
  dockPosts(half: number) {
    const { m, p } = this;
    for (const s of sides) {
      m.local(s * half, 0, 0, 0, () => {
        m.taper(p.moulding, -0.36, 0.2, 0.22, 0.19, 8);
        m.taper(p.pale, 0.2, 1.3, 0.13, 0.11, 8, 0.8, 1);
        m.taper(p.gold, 1.3, 1.38, 0.19, 0.19, 8);
        m.taper(p.iron, 1.38, 1.44, 0.14, 0.12, 8);
        for (let i = 0; i < 4; i++) {
          m.local(0, 1.68, 0, i * quarter, () =>
            this.d.sparkle(0, 0, 0.02, i % 2 ? 0.15 : 0.25),
          );
        }
      });
    }
    m.block(p.gold, 0, 0.012, 0.14, half * 2 - 0.3, 0.028, 0.07);
    m.block(p.gold, 0, 0.012, 0.34, half * 2 - 0.3, 0.028, 0.035);
  }

  tread(
    y: number,
    z: number,
    run: number,
    rise: number,
    width: number,
    level: number,
    dir = -1,
  ) {
    const { m, p } = this;
    const rug = this.rug(level);
    m.block(p.moulding, 0, y - 0.12, z, width, 0.24, run + 0.02, 0.76, 1.03);
    m.block(
      p.pale,
      0,
      y - 0.022,
      z - (dir * run) / 2,
      width + 0.02,
      0.044,
      0.035,
    );
    m.block(
      rug,
      0,
      y - 0.1,
      z - dir * 0.01,
      width * 0.56,
      0.222,
      run + 0.028,
      0.86,
      1,
    );
    for (const s of sides) {
      m.block(
        p.gold,
        s * width * 0.285,
        y - 0.1,
        z - dir * 0.01,
        0.034,
        0.226,
        run + 0.034,
      );
    }
  }

  /** One sloping run from z0,y0 to z1,y1 with a soffit and two parapets. */
  flight(
    z0: number,
    y0: number,
    z1: number,
    y1: number,
    width: number,
    level: number,
  ) {
    const { m, p } = this;
    const steps = Math.round(Math.abs(z1 - z0) / 0.307);
    const run = Math.abs(z1 - z0) / steps;
    const rise = (y1 - y0) / steps;
    const dir = Math.sign(z1 - z0);
    for (let i = 0; i < steps; i++) {
      this.tread(
        y0 + (i + 0.5) * rise,
        z0 + dir * (i + 0.5) * run,
        run,
        rise,
        width,
        level,
        dir,
      );
    }
    const half = width / 2;
    const line = (t: number, up: number, x: number): Point => [
      x,
      y0 + (y1 - y0) * t + up,
      z0 + (z1 - z0) * t,
    ];
    m.face(
      p.dark,
      line(0, -0.44, -half),
      line(0, -0.44, half),
      line(1, -0.44, half),
      line(1, -0.44, -half),
      width,
      5,
      0.9,
    );
    for (const x of [-half * 0.5, 0, half * 0.5]) {
      m.beam(p.gold, line(0, -0.46, x), line(1, -0.46, x), 0.05, 0.03);
    }
    for (const s of sides) {
      const x = s * half;
      m.beam(p.pale, line(0, -0.2, x), line(1, -0.2, x), 0.14, 0.6);
      m.beam(p.gold, line(0, -0.52, x), line(1, -0.52, x), 0.17, 0.055);
      m.beam(p.gold, line(0, 0.12, x), line(1, 0.12, x), 0.17, 0.05);
      m.beam(this.wood, line(0, 1.02, x), line(1, 1.02, x), 0.13, 0.1);
      const posts = 4;
      for (let i = 0; i <= posts; i++) {
        const [px, py, pz] = line(i / posts, 0, x);
        m.block(this.wood, px, py + 0.55, pz, 0.12, 1.06, 0.12);
        if (i === posts) {
          continue;
        }
        for (let k = 1; k < 4; k++) {
          const [bx, by, bz] = line((i + k / 4) / posts, 0, x);
          m.block(p.gold, bx, by + 0.57, bz, 0.028, 0.86, 0.028);
        }
      }
    }
  }

  /** The two halves of a turning flight meet on a round landing. */
  hub(y: number, level: number, bridge = false) {
    const { m, p } = this;
    const faces = 24;
    m.local(0, y, 0, 0, () => {
      for (let i = 0; i < faces; i++) {
        const at = (k: number, r: number, h: number): Point => {
          const a = ((k - 0.5) * circle) / faces;
          return [Math.sin(a) * r, h, Math.cos(a) * r];
        };
        const color = i % 2 ? this.marble : this.slate;
        m.face(
          color,
          at(i, 0.5, 0),
          at(i, disc, 0),
          at(i + 1, disc, 0),
          at(i + 1, 0.5, 0),
          1,
          1,
          1,
        );
        m.face(
          p.dark,
          at(i, 0.5, -0.36),
          at(i + 1, 0.5, -0.36),
          at(i + 1, disc, -0.36),
          at(i, disc, -0.36),
          1,
          1,
          0.9,
        );
      }
      m.taper(p.pale, -0.38, 0.02, disc, disc + 0.06, faces, 0.78, 1);
      m.taper(p.gold, -0.42, -0.34, disc + 0.04, disc + 0.09, faces);
      m.taper(p.gold, -0.02, 0.05, disc + 0.085, disc + 0.085, faces);
      m.taper(this.rug(level), 0.004, 0.012, 1.52, 1.52, faces, 1, 1, true);
      m.taper(p.gold, 0.006, 0.016, 1.56, 1.52, faces);
      m.taper(p.iron, -0.9, -0.36, 0.62, 1.18, 12);
      m.taper(p.gold, -0.96, -0.88, 0.7, 0.66, 12);
      const guard = bridge ? 0.94 : 0.8;
      for (const s of sides) {
        const start = s * quarter - guard;
        const steps = 8;
        for (let i = 0; i < steps; i++) {
          const at = (k: number, h: number): Point => {
            const a = start + (2 * guard * k) / steps;
            return [Math.sin(a) * disc, h, Math.cos(a) * disc];
          };
          m.beam(this.wood, at(i, 1.02), at(i + 1, 1.02), 0.12, 0.1);
          m.beam(p.gold, at(i, 0.14), at(i + 1, 0.14), 0.07, 0.05);
          const [x, , z] = at(i, 0);
          m.block(
            i % 4 ? p.gold : this.wood,
            x,
            0.55,
            z,
            i % 4 ? 0.03 : 0.12,
            0.98,
            i % 4 ? 0.03 : 0.12,
          );
        }
        const [x, , z] = [
          Math.sin(start + guard * 2) * disc,
          0,
          Math.cos(start + guard * 2) * disc,
        ];
        m.block(this.wood, x, 0.55, z, 0.12, 1.04, 0.12);
      }
    });
  }

  // A clock hand laid flat. The openwork tip points at the gallery it
  // currently reaches, the round counterweight sits above the other end.
  hand(level: number) {
    const { m, p } = this;
    const width = 2.3;
    const half = width / 2;
    for (const s of sides) {
      const a = s * (disc - 0.12);
      const b = s * reach;
      const mid = (a + b) / 2;
      const length = Math.abs(b - a);
      m.block(p.pale, 0, -0.17, mid, width, 0.34, length, 0.78, 1.02);
      m.block(this.rug(level), 0, 0.008, mid, 1.24, 0.016, length);
      for (const q of sides) {
        m.block(p.gold, q * 0.65, 0.012, mid, 0.05, 0.02, length);
        m.block(p.gold, q * half, -0.33, mid, 0.12, 0.05, length);
        m.block(p.gold, q * half, 0.03, mid, 0.17, 0.05, length);
        m.block(this.wood, q * half, 1.0, mid, 0.13, 0.09, length);
        const posts = 4;
        for (let i = 0; i <= posts; i++) {
          const z = a + ((b - a) * i) / posts;
          m.block(this.wood, q * half, 0.52, z, 0.12, 1.02, 0.12);
          if (i < posts) {
            const next = a + ((b - a) * (i + 1)) / posts;
            m.beam(p.gold, [q * half, 0.14, z], [q * half, 0.92, next], 0.03);
            m.beam(p.gold, [q * half, 0.92, z], [q * half, 0.14, next], 0.03);
          }
        }
      }
      // The spade of a clock hand hangs under the deck.
      for (const q of sides) {
        m.beam(
          p.gold,
          [0, -0.52, s * 1.2],
          [q * 0.52, -0.52, s * 3.5],
          0.12,
          0.08,
        );
        m.beam(
          p.gold,
          [q * 0.52, -0.52, s * 3.5],
          [0, -0.52, s * 5.7],
          0.12,
          0.08,
        );
      }
    }
  }

  gear(radius: number, teeth: number, thickness: number, spokes = 6) {
    const { m, p } = this;
    const outer = radius - 0.12;
    const inner = radius * 0.76;
    const ring = (r: number, z: number, k: number, n: number): Point => {
      const a = (circle * k) / n;
      return [Math.sin(a) * r, Math.cos(a) * r, z];
    };
    const n = teeth * 2;
    const h = thickness / 2;
    for (let i = 0; i < n; i++) {
      for (const s of sides) {
        const a = ring(inner, s * h, i, n);
        const b = ring(inner, s * h, i + 1, n);
        const c = ring(outer, s * h, i + 1, n);
        const e = ring(outer, s * h, i, n);
        m.face(p.gold, a, b, c, e, 1, 1, 0.86, 1.04);
      }
      m.face(
        p.gold,
        ring(outer, h, i, n),
        ring(outer, h, i + 1, n),
        ring(outer, -h, i + 1, n),
        ring(outer, -h, i, n),
        1,
        1,
        0.8,
      );
      m.face(
        p.gold,
        ring(inner, h, i, n),
        ring(inner, h, i + 1, n),
        ring(inner, -h, i + 1, n),
        ring(inner, -h, i, n),
        1,
        1,
        0.6,
      );
      if (i % 2 === 0) {
        const mid = ring(radius, 0, i + 0.5, n);
        m.beam(
          p.gold,
          ring(outer - 0.05, 0, i + 0.5, n),
          mid,
          0.13 + radius * 0.028,
          thickness,
        );
      }
    }
    for (let i = 0; i < spokes; i++) {
      m.beam(
        p.gold,
        ring(radius * 0.14, 0, i, spokes),
        ring(inner + 0.05, 0, i, spokes),
        radius * 0.09,
        thickness * 0.7,
      );
    }
    const hub = ring(radius * 0.22, 0, 0, 1)[1];
    for (let i = 0; i < 12; i++) {
      for (const s of sides) {
        m.triangle(
          p.iron,
          ring(hub, s * (h + 0.03), i, 12),
          ring(hub, s * (h + 0.03), i + 1, 12),
          [0, 0, s * (h + 0.09)],
        );
      }
      m.face(
        p.iron,
        ring(hub, h + 0.03, i, 12),
        ring(hub, h + 0.03, i + 1, 12),
        ring(hub, -h - 0.03, i + 1, 12),
        ring(hub, -h - 0.03, i, 12),
      );
    }
    this.d.sparkle(0, 0, h + 0.1, radius * 0.16, true);
  }
}

function floors(hall: Hall, side: Side) {
  const { m, p } = hall;
  const size = 1.65;
  const inside = (x: number, z: number) => {
    const ax = Math.abs(x);
    if (z < wall.north) {
      return ax < foyer.to;
    }
    return z < southWall(x) + 0.8;
  };
  for (let i = 0; i * size < 24.2; i++) {
    for (let k = 0; k * size < 21.8; k++) {
      const a = 2.4 + i * size;
      const b = Math.min(wall.out + 0.1, a + size);
      const z0 = foyer.north + k * size;
      const z1 = Math.min(3.1, z0 + size);
      if (b - a < 0.05 || !inside((a + b) / 2, z0 + 0.02)) {
        continue;
      }
      const dark = (i + k) % 2 === 0;
      const far = Math.hypot((a + b) / 2 - pivot.x, (z0 + z1) / 2 - pivot.z);
      const tone = 0.8 + 0.16 * m.random() + 0.1 * Math.max(0, 1 - far / 9);
      const xs = side < 0 ? [-b, -a] : [a, b];
      m.face(
        dark ? hall.slate : hall.marble,
        [xs[0], 0, z1],
        [xs[1], 0, z1],
        [xs[1], 0, z0],
        [xs[0], 0, z0],
        1,
        1,
        tone,
      );
    }
  }
  m.local(side * pivot.x, 0, pivot.z, 0, () => {
    const n = 48;
    const ring = (
      r0: number,
      r1: number,
      y: number,
      surface: Surface,
      tone = 1,
    ) => {
      for (let i = 0; i < n; i++) {
        const at = (k: number, r: number): Point => [
          Math.sin((k * circle) / n) * r,
          y,
          Math.cos((k * circle) / n) * r,
        ];
        m.face(
          surface,
          at(i, r0),
          at(i, r1),
          at(i + 1, r1),
          at(i + 1, r0),
          1,
          1,
          tone,
        );
      }
    };
    ring(0, 5.5, 0.006, hall.night, 1.25);
    ring(5.5, 5.72, 0.012, p.gold);
    ring(4.62, 4.7, 0.012, p.gold);
    ring(2.36, 2.44, 0.012, p.gold);
    for (let i = 0; i < 12; i++) {
      const a = (i * circle) / 12;
      m.local(Math.sin(a) * 5.1, 0.014, Math.cos(a) * 5.1, a, () => {
        if (side > 0) {
          m.block(
            p.gold,
            0,
            0,
            0,
            i % 3 ? 0.11 : 0.24,
            0.012,
            i % 3 ? 0.52 : 0.7,
          );
        } else {
          star(hall, i % 3 ? 0.22 : 0.4);
        }
      });
      m.local(0, 0.012, 0, a, () => {
        const long = i % 3 === 0 ? 4.4 : 3.2;
        const w = i % 3 === 0 ? 0.62 : 0.34;
        m.face(
          p.gold,
          [0, 0, long],
          [w, 0, 1.1],
          [0, 0, 0.4],
          [-w, 0, 1.1],
          1,
          1,
          0.86,
        );
      });
    }
  });
}

function star(hall: Hall, size: number) {
  const { m, p } = hall;
  const at = (k: number, r: number): Point => {
    const a = (circle * k) / 16;
    return [Math.sin(a) * r, 0, Math.cos(a) * r];
  };
  for (let i = 0; i < 8; i++) {
    m.face(
      p.gold,
      [0, 0.02, 0],
      at(i * 2 - 1, size * 0.34),
      at(i * 2, size * (i % 2 ? 0.66 : 1)),
      at(i * 2 + 1, size * 0.34),
    );
  }
}

// The same constellations continue above all three bays. A shallow cove
// joins the vertical masonry to the painted sky.
export function sky(
  hall: Hall,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  seed: number,
) {
  const { m, p } = hall;
  const y = ceiling;
  m.face(
    hall.night,
    [x0, y, z0],
    [x1, y, z0],
    [x1, y, z1],
    [x0, y, z1],
    1,
    1,
    0.92,
  );
  const across = Math.round((x1 - x0) / 3.9);
  const along = Math.round((z1 - z0) / 3.9);
  for (let i = 0; i <= across; i++) {
    const x = x0 + ((x1 - x0) * i) / across;
    m.block(hall.wood, x, y - 0.12, (z0 + z1) / 2, 0.22, 0.24, z1 - z0);
    m.block(p.gold, x, y - 0.25, (z0 + z1) / 2, 0.1, 0.03, z1 - z0);
  }
  for (let i = 0; i <= along; i++) {
    const z = z0 + ((z1 - z0) * i) / along;
    m.block(hall.wood, (x0 + x1) / 2, y - 0.1, z, x1 - x0, 0.2, 0.18);
    m.block(p.gold, (x0 + x1) / 2, y - 0.21, z, x1 - x0, 0.03, 0.08);
  }
  let state = seed;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  for (let i = 0; i < (x1 - x0) * (z1 - z0) * 0.32; i++) {
    const x = x0 + (x1 - x0) * random();
    const z = z0 + (z1 - z0) * random();
    const size = 0.05 + random() ** 4 * 0.26;
    const tip = (a: number, r: number): Point => [
      x + Math.sin(a) * r,
      y - 0.03,
      z + Math.cos(a) * r,
    ];
    for (let k = 0; k < 4; k++) {
      const a = k * quarter;
      m.triangle(p.glint, tip(a, size), tip(a + quarter / 2, size * 0.24), [
        x,
        y - 0.05,
        z,
      ]);
      m.triangle(p.glint, tip(a, size), tip(a - quarter / 2, size * 0.24), [
        x,
        y - 0.05,
        z,
      ]);
    }
  }
}

export function cove(hall: Hall, a: Point2, b: Point2, inward: Point2) {
  const { m, p } = hall;
  const low = 18.98;
  const depth = 1.5;
  // The painted side always faces the hall, on both mirrored sides.
  if ((b[0] - a[0]) * inward[1] - (b[1] - a[1]) * inward[0] < 0) {
    [a, b] = [b, a];
  }
  const at = ([x, z]: Point2, t: number): Point => {
    const s = Math.sin(t * quarter);
    const c = 1 - Math.cos(t * quarter);
    return [
      x + inward[0] * depth * c,
      low + (ceiling - low) * s,
      z + inward[1] * depth * c,
    ];
  };
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const u = (i + 1) / steps;
    m.face(
      i % 2 ? hall.night : hall.wood,
      at(a, t),
      at(b, t),
      at(b, u),
      at(a, u),
      1,
      1,
      0.8 + t * 0.2,
    );
    m.beam(p.gold, at(a, u), at(b, u), 0.06, 0.04);
  }
}

function shell(p: Palette, side: Side) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  floors(hall, side);
  const { out, north, south } = wall;
  // North wall. At the bottom two storeys the masonry steps back into
  // the room below the foyer and the foyer itself.
  m.local((side * (out + foyer.to)) / 2, 0, north, 0, () =>
    hall.wall(out - foyer.to, {
      side,
      bays: 4,
      doors: [],
      blank: (bay, level) => level === 0 && (side < 0 ? bay === 3 : bay === 0),
    }),
  );
  m.local((side * (foyer.to + 3.2)) / 2, 0, north, 0, () => {
    // Only the upper part carries this wall. An arch opens below it.
    const w = foyer.to - 3.2;
    const pane = hall.tinted(side);
    m.block(p.wall, 0, 14.8, -0.15, w, 9.2, 0.3, 0.82, 1);
    m.block(hall.wood, 0, 10.55, 0.05, w, 1.1, 0.1, 0.8, 1);
    m.block(p.gold, 0, 11.12, 0.1, w, 0.05, 0.12);
    for (const s of sides) {
      m.local(s * 1.75, 11.5, 0.02, 0, () => pane.lancet(1.5, 2.86, 2));
      m.local(s * 1.75, 15.9, 0.02, 0, () => pane.lancet(1.5, 2.6, 2));
    }
    m.block(p.pale, 0, 18.84, 0.12, w, 0.32, 0.4);
    m.block(p.gold, 0, 18.62, 0.2, w, 0.07, 0.34);
    m.local(0, 0, 0.1, 0, () => {
      m.local(0, 10, 0, 0, () => hall.shaft(0.2, 9, 6, false));
    });
  });
  // The low room beneath the foyer, and the foyer.
  m.local((side * (foyer.to + 2.4)) / 2, 0, foyer.north, 0, () =>
    hall.wall(foyer.to - 2.4, {
      side,
      bays: 2,
      levels: 2,
      top: 9.62,
      shafts: true,
    }),
  );
  m.local(side * foyer.to, 0, (foyer.north + north) / 2, -side * quarter, () =>
    hall.wall(north - foyer.north, {
      side,
      bays: 1,
      levels: 2,
      top: 9.62,
      shafts: false,
    }),
  );
  const [a, b] = side < 0 ? [-foyer.to, -2.4] : [2.4, foyer.to];
  m.face(
    hall.night,
    [a, 9.62, foyer.north],
    [b, 9.62, foyer.north],
    [b, 9.62, north],
    [a, 9.62, north],
    1,
    1,
    0.95,
  );
  for (let i = 0; i <= 4; i++) {
    const x = side * (2.4 + ((foyer.to - 2.4) * i) / 4);
    m.block(p.gold, x, 9.58, (foyer.north + north) / 2, 0.07, 0.05, 3);
  }
  // The passage below the grand landing starts behind a tapestry.
  m.local(
    side * 2.42,
    0,
    (foyer.north + north) / 2 + 0.55,
    side * quarter,
    () => {
      hall.wall(4.1, {
        side,
        bays: 1,
        levels: 1,
        top: 4.6,
        shafts: false,
        doors: [{ at: side * 0.35, width: 2, height: 3 }],
      });
    },
  );
  m.local(side * out, 0, (north + south) / 2, -side * quarter, () =>
    hall.wall(south - north, { side, bays: 5 }),
  );
  m.local((side * (out + shoulder[1][0])) / 2, 0, south, Math.PI, () =>
    hall.wall(out - shoulder[1][0], {
      side,
      bays: 4,
      doors:
        side > 0
          ? [
              {
                at: (out + shoulder[1][0]) / 2 - 17.1,
                width: 3.8,
                height: 4.35,
              },
            ]
          : [],
    }),
  );
  const [near, far] = shoulder;
  const long = Math.hypot(far[0] - near[0], far[1] - near[1]);
  m.local(
    (side * (near[0] + far[0])) / 2,
    0,
    (near[1] + far[1]) / 2,
    Math.PI - (side * Math.PI) / 6,
    () => {
      hall.wall(long, { side, bays: 3, blank: (_, level) => level === 0 });
      for (let i = 0; i < 3; i++) {
        m.local(((i - 1) * long) / 3, 1.32, 0, 0, () =>
          hall.tapestry(i + (side < 0 ? 0 : 2), 2.2, 2.7),
        );
      }
    },
  );
  const dark = side < 0 ? 3 : 0;
  m.local(side * (foyer.to + (out - foyer.to) / 8), 1.32, north, 0, () =>
    hall.tapestry(dark, 2.4, 2.7),
  );
  for (const { x, z, yaw } of benches) {
    if (Math.sign(x) === side) {
      m.local(x, 0, z, yaw, () => hall.bench());
    }
  }
  sky(
    hall,
    side < 0 ? -out : 3.2,
    side < 0 ? -3.2 : out,
    north,
    south,
    4711 + side,
  );
  const s = side;
  cove(hall, [s * 3.2, north], [s * out, north], [0, 1]);
  cove(hall, [s * out, north], [s * out, south], [-s, 0]);
  cove(hall, [s * far[0], south], [s * out, south], [0, -1]);
  cove(hall, [s * near[0], near[1]], [s * far[0], far[1]], [s * 0.5, -0.866]);
  for (const [x, z] of columns.filter(([x]) => Math.sign(x) === side)) {
    m.local(x, 0, z, 0, () => hall.shaft(0.2, 19.6, 8));
  }
  // Lanterns alternate between the walls and columns, never on a window.
  const lamps: [number, number, number][] = [
    [out - 0.12, -11.88, -side * quarter],
    [out - 0.12, -4.44, -side * quarter],
    [out - 0.12, -0.72, -side * quarter],
    [14.25, north + 0.32, 0],
    [22.35, north + 0.32, 0],
    [15.48, south - 0.3, Math.PI],
    [22.76, south - 0.3, Math.PI],
  ];
  for (let level = 0; level < 4; level++) {
    for (const [i, [x, z, yaw]] of lamps.entries()) {
      if ((i + level) % 2 === 0) {
        hall.sconce(side * x, level * storey + 2.55, z, yaw);
      }
    }
  }
  hall.sconce(side * 6.3, 2.55, foyer.north + 0.3, 0);
  hall.sconce(side * 6.3, 7.2, foyer.north + 0.3, 0);
  // Banners hang through the well of the hall between the galleries.
  for (const [x, y] of [
    [side < 0 ? 12.9 : 24.4, 9.35],
    [side < 0 ? 24.4 : 18.2, 14.35],
  ]) {
    m.local(side * x, y, north + 0.34, 0, () => d.pennant(1.5, 2.6));
  }
  return hall;
}

function galleryLevel(p: Palette, side: Side | 0, level: number) {
  const hall = new Hall(new Mason(), p);
  for (const slab of slabs) {
    if (slab.side === side && slab.level === level) {
      hall.slab(slab);
    }
  }
  for (const rail of rails()) {
    const slab = slabs.find((item) => item.side === 0 && item.level === level);
    const shared =
      slab &&
      rail.level === 2 &&
      Math.max(rail.from[1], rail.to[1]) < -12.2 &&
      Math.min(rail.from[1], rail.to[1]) > -12.4;
    const owner = shared || (level === 3 && rail.side === 0) ? 0 : rail.side;
    if (rail.level === level && owner === side) {
      hall.balustrade(rail.from, rail.to, level);
    }
  }
  for (const dock of docks) {
    if (dock.side === side && dock.level === level) {
      const [x, z] = dockPoint(dock);
      const yaw = { south: 0, east: quarter, north: Math.PI, west: -quarter }[
        dock.bearing
      ];
      hall.m.local(x, level * storey, z, yaw, () => hall.dockPosts(1.36));
    }
  }
  return hall;
}

function centre(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const { door, north } = wall;
  // A deep porch joins the reading room to the tall crossing.
  for (const s of sides) {
    m.block(p.wall, s * 2.62, 2.5, door / 2, 0.44, 5, -door, 0.76, 0.94);
    m.block(hall.wood, s * 2.37, 0.55, door / 2, 0.08, 1.1, -door);
    m.block(p.gold, s * 2.34, 1.12, door / 2, 0.08, 0.05, -door);
    m.local(s * 2.7, 0, door - 0.06, 0, () => hall.shaft(0.24, 5.3, 8, false));
    m.local(s * 2.36, 0, -0.62, 0, () => hall.shaft(0.16, 4.7, 8, false));
  }
  m.block(p.dark, 0, 4.72, door / 2, 4.9, 0.2, -door);
  m.local(0, 0, door - 0.02, Math.PI, () => {
    m.block(p.wall, 0, 12.15, -0.09, 7.3, 13.7, 0.18, 0.8, 1);
    for (const s of sides) {
      m.block(p.wall, s * 3.1, 2.65, -0.09, 1.1, 5.3, 0.18, 0.74, 0.8);
    }
    d.vault(p.pale, 4.9, 1.25, 0.34, 4.28, 0.02, 0.3, 8, true);
    d.vault(p.gold, 4.86, 1.23, 0.07, 4.28, 0.04, 0.34, 8);
    m.block(p.moulding, 0, 6.02, 0.12, 7.2, 0.26, 0.4);
    m.block(p.gold, 0, 6.2, 0.16, 7.2, 0.07, 0.42);
    // The great dial repeats the moon clock above the school gate.
    m.local(0, 9.35, 0.1, 0, () => {
      const n = 40;
      const point = (k: number, r: number, z: number): Point => {
        const a = (k * circle) / n;
        return [Math.sin(a) * r, Math.cos(a) * r, z];
      };
      for (let i = 0; i < n; i++) {
        const uv = (k: number) => {
          const a = (k * circle) / n;
          return [0.5 + Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5];
        };
        dialFace(
          hall,
          point(i, 2.5, 0.05),
          point(i + 1, 2.5, 0.05),
          uv(i),
          uv(i + 1),
        );
        m.face(
          p.gold,
          point(i, 2.48, 0.05),
          point(i + 1, 2.48, 0.05),
          point(i + 1, 2.7, 0.2),
          point(i, 2.7, 0.2),
        );
        m.face(
          p.pale,
          point(i, 2.7, 0.2),
          point(i + 1, 2.7, 0.2),
          point(i + 1, 3.05, 0.02),
          point(i, 3.05, 0.02),
          0.4,
          0.4,
          0.95,
        );
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * circle) / 12;
        d.sparkle(
          Math.sin(a) * 2.87,
          Math.cos(a) * 2.87,
          0.2,
          i % 3 ? 0.1 : 0.2,
          true,
        );
      }
    });
    const pane = hall.tinted(0);
    for (const x of [-2.15, 0, 2.15]) {
      m.local(x, 16, 0.02, 0, () => pane.lancet(1.2, 2.7, 2));
    }
    m.block(p.pale, 0, 18.84, 0.12, 7.3, 0.32, 0.4);
    m.block(p.gold, 0, 18.62, 0.2, 7.3, 0.07, 0.34);
  });
  m.local(0, 0, north, 0, () => {
    m.block(p.wall, 0, 14.8, -0.15, 6.4, 9.2, 0.3, 0.82, 1);
    m.block(hall.wood, 0, 10.55, 0.05, 6.4, 1.1, 0.1);
    m.block(p.gold, 0, 11.12, 0.1, 6.4, 0.05, 0.12);
    const pane = hall.tinted(0);
    m.local(0, 11.6, 0.02, 0, () => pane.lancet(2.1, 5.9, 2));
    for (const s of sides) {
      m.local(s * 2.1, 11.6, 0.02, 0, () => pane.lancet(1.2, 4.3, 2));
    }
    m.block(p.pale, 0, 18.84, 0.12, 6.4, 0.32, 0.4);
    m.block(p.gold, 0, 18.62, 0.2, 6.4, 0.07, 0.34);
  });
  sky(hall, -3.2, 3.2, north, door, 91);
  cove(hall, [-3.2, north], [3.2, north], [0, 1]);
  cove(hall, [-3.61, door], [3.61, door], [0, -1]);
  for (const [x, z] of piers) {
    m.local(x, 0, z, 0, () => {
      hall.shaft(0.36, 19.6, 10);
      for (let i = 0; i < 4; i++) {
        const a = i * quarter + quarter / 2;
        m.local(Math.sin(a) * 0.38, 0, Math.cos(a) * 0.38, 0, () =>
          hall.shaft(0.11, 19.6, 6, false),
        );
      }
    });
  }
  for (const s of sides) {
    // Pointed arches between the crossing and each hall, just below the sky.
    for (const [a, b] of [
      [-4.75, -12.62],
      [door - 0.1, -4.75],
      [-12.62, north],
    ]) {
      m.local(s * 3.2, 0, (a + b) / 2, quarter, () =>
        d.vault(
          p.pale,
          Math.abs(b - a) - 0.5,
          Math.min(2.5, Math.abs(b - a) * 0.5),
          0.3,
          17.1,
          -0.2,
          0.4,
          7,
        ),
      );
    }
    // The flank of the grand stair, closed with blind arches.
    const x = s * 2.42;
    const top = (z: number) => Math.min(5, Math.max(0, (-4 - z) * 0.5));
    for (let i = 0; i < 10; i++) {
      const za = -4 - i;
      const zb = za - 1;
      m.face(
        p.wall,
        [x, 0, za],
        [x, 0, zb],
        [x, top(zb) - 0.1, zb],
        [x, top(za) - 0.1, za],
        1,
        2,
        0.66,
        0.9,
      );
    }
    m.face(
      p.wall,
      [x, 0, -14],
      [x, 0, -14.6],
      [x, 4.6, -14.6],
      [x, 4.6, -14],
      0.6,
      4.6,
      0.66,
      0.9,
    );
    m.beam(p.pale, [x, 0.02, -4], [x, 5, -14], 0.24, 0.3);
    m.beam(
      p.gold,
      [x + s * 0.05, -0.2, -4],
      [x + s * 0.05, 4.78, -14],
      0.2,
      0.05,
    );
    for (const z of [-8.2, -10, -11.9]) {
      const h = top(z + 0.6) - 0.7;
      m.local(x + s * 0.01, 0, z, s * quarter, () => {
        d.vault(p.moulding, 1.36, 0.62, 0.13, h - 0.62, 0, 0.1, 5);
        for (const q of sides) {
          m.block(
            p.moulding,
            q * 0.72,
            (h - 0.62) / 2,
            0.05,
            0.13,
            h - 0.62,
            0.1,
          );
        }
        m.block(p.dark, 0, (h - 0.5) / 2, 0.012, 1.3, h - 0.5, 0.01, 0.8);
      });
    }
    m.local(s * 2.5, 0, -3.9, 0, () => {
      m.block(p.moulding, 0, 0.12, 0, 0.72, 0.24, 0.72);
      m.block(p.pale, 0, 0.75, 0, 0.5, 1.1, 0.5, 0.8, 1);
      m.block(p.gold, 0, 1.33, 0, 0.62, 0.09, 0.62);
      m.local(0, 1.36, 0, 0, () => d.lantern(0.95));
    });
  }
  for (const s of sides) {
    m.beam(
      p.gold,
      [s * 3.2, 4.72, door - 0.1],
      [s * 3.2, 4.72, -4.6],
      0.12,
      0.09,
    );
  }
  // Lamps on the four piers mark the turnings into both halls.
  for (const s of sides) {
    for (const y of [2.7, 7.6, 12.6]) {
      hall.sconce(s * 3.62, y, -4.75, s * quarter, 0.6);
      if (y > 7) {
        hall.sconce(s * 3.62, y, -12.62, s * quarter, 0.6);
      }
    }
  }
  return hall;
}

// Mason has only flat texture coordinates. The clock face needs a fan.
function dialFace(hall: Hall, a: Point, b: Point, ua: number[], ub: number[]) {
  dialFan.push([a, b, ua, ub]);
}
const dialFan: [Point, Point, number[], number[]][] = [];

function secretPassage(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const z0 = -18.1;
  const z1 = -14.9;
  m.face(
    hall.slate,
    [-2.5, 0.004, z1],
    [2.5, 0.004, z1],
    [2.5, 0.004, z0],
    [-2.5, 0.004, z0],
  );
  m.face(
    p.dark,
    [-2.5, 3.5, z0],
    [2.5, 3.5, z0],
    [2.5, 3.5, z1],
    [-2.5, 3.5, z1],
    1,
    1,
    0.9,
  );
  m.local(0, 0, z0, 0, () => {
    m.block(p.wall, 0, 1.75, -0.1, 5, 3.5, 0.2, 0.6, 0.8);
    m.local(0, 1.05, 0.01, 0, () => hall.tinted(0).lancet(1.1, 1.9, 1));
  });
  m.local(0, 0, z1, Math.PI, () =>
    m.block(p.wall, 0, 1.75, -0.1, 5, 3.5, 0.2, 0.6, 0.8),
  );
  for (const s of sides) {
    m.local(s * 1.6, 0, z0 + 0.12, 0, () => hall.shaft(0.14, 3.5, 6, false));
    m.local(s * 1.6, 0, z1 - 0.12, 0, () => hall.shaft(0.14, 3.5, 6, false));
  }
  hall.sconce(1.2, 1.5, z1 - 0.05, Math.PI, 0.5);
  star(hall, 0.7);
  return hall;
}

function room(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const { from, to, north, south } = parlour;
  const w = to - from;
  const depth = south - north;
  const cx = (from + to) / 2;
  const cz = (north + south) / 2;
  const size = 1.38;
  for (let i = 0; i < Math.ceil(w / size); i++) {
    for (let k = 0; k < Math.ceil(depth / size); k++) {
      const a = from + i * size;
      const b = Math.min(to, a + size);
      const z = north + k * size;
      const zb = Math.min(south, z + size);
      m.face(
        (i + k) % 2 ? hall.night : hall.slate,
        [a, 0, zb],
        [b, 0, zb],
        [b, 0, z],
        [a, 0, z],
        1,
        1,
        1 + 0.2 * m.random(),
      );
    }
  }
  const faces: [number, number, number, number, number][] = [
    [cx, north, 0, w, 4],
    [cx, south, Math.PI, w, 4],
    [from, cz, quarter, depth, 3],
    [to, cz, -quarter, depth, 3],
  ];
  for (const [x, z, yaw, length, bays] of faces) {
    m.local(x, 0, z, yaw, () =>
      hall.wall(length, {
        side: 0,
        bays,
        levels: 2,
        top: 8.4,
        doors: z === north ? [{ at: 17.1 - cx, width: 3.8, height: 4.35 }] : [],
      }),
    );
  }
  m.local(14.05, 1.32, north, 0, () => hall.tapestry(3, 2, 2.7));
  // A coved wooden roof opens to the same painted sky.
  const y = 8.4;
  m.face(
    hall.night,
    [from, y + 1.7, north],
    [to, y + 1.7, north],
    [to, y + 1.7, south],
    [from, y + 1.7, south],
    1,
    1,
    1,
  );
  for (const [x, z, yaw, length] of faces) {
    m.local(x, y, z, yaw, () => {
      m.face(
        hall.wood,
        [-length / 2, 0, 0],
        [length / 2, 0, 0],
        [length / 2 - 1.7, 1.68, 1.7],
        [-length / 2 + 1.7, 1.68, 1.7],
        1,
        1,
        0.9,
        1.1,
      );
      m.beam(
        p.gold,
        [-length / 2 + 1.7, 1.66, 1.7],
        [length / 2 - 1.7, 1.66, 1.7],
        0.1,
      );
      for (let i = 1; i < 6; i++) {
        const k = i / 6 - 0.5;
        m.beam(
          p.gold,
          [k * length, 0.02, 0.02],
          [k * (length - 3.4), 1.66, 1.68],
          0.05,
        );
      }
    });
  }
  const random = (() => {
    let state = 7717;
    return () => (state = (state * 16807) % 2147483647) / 2147483647;
  })();
  for (let i = 0; i < 70; i++) {
    const x = from + 1.8 + (w - 3.6) * random();
    const z = north + 1.8 + (depth - 3.6) * random();
    const r = 0.06 + 0.22 * random() ** 3;
    for (let k = 0; k < 4; k++) {
      const a = k * quarter;
      const tip = (t: number, q: number): Point => [
        x + Math.sin(t) * q,
        y + 1.66,
        z + Math.cos(t) * q,
      ];
      m.triangle(p.glint, tip(a, r), tip(a + 0.7, r * 0.25), [x, y + 1.63, z]);
      m.triangle(p.glint, tip(a, r), tip(a - 0.7, r * 0.25), [x, y + 1.63, z]);
    }
  }
  for (const [x, z, yaw] of [
    [from + 0.3, cz + 1.92, quarter],
    [to - 0.3, cz - 1.92, -quarter],
    [to - 0.3, cz + 1.92, -quarter],
    [cx + 3.45, south - 0.3, Math.PI],
    [cx - 3.45, south - 0.3, Math.PI],
    [cx + 3.45, north + 0.3, 0],
  ]) {
    hall.sconce(x, 2.55, z, yaw);
  }
  return hall;
}

// Free-standing hangings turn the quiet room into a small maze. Each has
// its own cloth and constellation, so a turn can be remembered.
function screen(hall: Hall, index: number, width: number) {
  const { m, p } = hall;
  const height = 3.05;
  for (const s of sides) {
    m.local(s * (width / 2 + 0.08), 0, 0, 0, () => {
      m.taper(p.moulding, 0, 0.26, 0.26, 0.2, 8);
      m.taper(hall.wood, 0.26, height + 0.1, 0.08, 0.07, 8);
      m.taper(p.gold, height + 0.1, height + 0.2, 0.12, 0.12, 8);
      m.taper(p.gold, height + 0.2, height + 0.42, 0.1, 0.01, 8);
    });
  }
  m.block(hall.wood, 0, height, 0, width + 0.2, 0.1, 0.1);
  const drawing = hall.hanging(index, width, height);
  for (const s of sides) {
    m.local(0, 0, s * 0.075, s > 0 ? 0 : Math.PI, drawing);
  }
}

function pillar(p: Palette, side: Side) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const top = ceiling - 0.1;
  m.taper(p.moulding, 0, 0.35, 1.02, 0.94, 12, 0.8, 1);
  m.taper(p.gold, 0.35, 0.44, 0.9, 0.86, 12);
  m.taper(
    side < 0 ? p.pale : p.iron,
    0.44,
    top - 1.3,
    0.46,
    0.44,
    12,
    0.8,
    1.08,
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * circle) / 12;
    if (side < 0) {
      if (i % 2 === 0) {
        m.beam(
          p.gold,
          [Math.sin(a) * 0.47, 0.5, Math.cos(a) * 0.47],
          [Math.sin(a) * 0.45, top - 1.3, Math.cos(a) * 0.45],
          0.05,
        );
      }
    } else if (i % 3 === 0) {
      m.beam(
        p.gold,
        [Math.sin(a) * 0.44, 0.5, Math.cos(a) * 0.44],
        [Math.sin(a) * 0.44, top - 1.3, Math.cos(a) * 0.44],
        0.13,
      );
    }
  }
  m.taper(p.gold, top - 1.3, top - 1.15, 0.6, 0.6, 12);
  m.taper(p.moulding, top - 1.15, top, 0.55, 1.5, 12, 0.9, 1);
  m.taper(p.gold, top - 0.1, top, 1.55, 1.62, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i * circle) / 6;
    m.local(Math.sin(a) * 1.18, top - 1.9, Math.cos(a) * 1.18, a, () => {
      m.beam(p.gold, [0, 0.95, 0], [0, 1.5, -0.1], 0.03);
      d.lantern(0.8);
    });
  }
  return hall;
}

function pendulum(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const length = 9.7;
  m.block(p.iron, 0, 0, 0, 0.34, 0.34, 0.8);
  for (const x of [-0.11, 0.11]) {
    m.block(p.gold, x, -length / 2, 0, 0.05, length, 0.05);
  }
  for (let i = 1; i < 8; i++) {
    m.block(p.gold, 0, (-length * i) / 8, 0, 0.32, 0.05, 0.07);
  }
  m.local(0, -length, 0, 0, () => {
    const n = 32;
    const at = (k: number, r: number, z: number): Point => [
      Math.sin((k * circle) / n) * r,
      Math.cos((k * circle) / n) * r,
      z,
    ];
    for (let i = 0; i < n; i++) {
      for (const s of sides) {
        m.face(
          p.gold,
          at(i, 0.72, s * 0.16),
          at(i + 1, 0.72, s * 0.16),
          at(i + 1, 0.94, s * 0.06),
          at(i, 0.94, s * 0.06),
          1,
          1,
          0.95,
          1.1,
        );
        m.triangle(
          hall.night,
          at(i, 0.73, s * 0.15),
          at(i + 1, 0.73, s * 0.15),
          [0, 0, s * 0.24],
          1,
          1,
          1.4,
        );
      }
      m.face(
        p.gold,
        at(i, 0.94, 0.06),
        at(i + 1, 0.94, 0.06),
        at(i + 1, 0.94, -0.06),
        at(i, 0.94, -0.06),
      );
    }
    d.sparkle(0, 0, 0.24, 0.6);
    m.local(0, 0, 0, Math.PI, () => d.sparkle(0, 0, 0.24, 0.6));
    m.beam(p.gold, [0, -0.94, 0], [0, -1.35, 0], 0.09);
    m.local(0, -1.5, 0, 0, () => m.taper(p.gold, 0, 0.16, 0.01, 0.09, 8));
  });
  return hall;
}

// A runaway minute from the great clock: a small winged hand.
function minute(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const n = 20;
  const at = (k: number, r: number, z: number): Point => [
    Math.sin((k * circle) / n) * r,
    Math.cos((k * circle) / n) * r,
    z,
  ];
  for (let i = 0; i < n; i++) {
    for (const s of sides) {
      m.face(
        p.glint,
        at(i, 0.12, s * 0.035),
        at(i + 1, 0.12, s * 0.035),
        at(i + 1, 0.2, s * 0.02),
        at(i, 0.2, s * 0.02),
        1,
        1,
        0.8,
        1,
      );
      m.triangle(
        hall.night,
        at(i, 0.12, s * 0.03),
        at(i + 1, 0.12, s * 0.03),
        [0, 0, s * 0.045],
        1,
        1,
        2,
      );
    }
  }
  for (const s of sides) {
    m.block(p.glint, 0, 0.05, s * 0.055, 0.03, 0.12, 0.012);
    m.block(p.glint, 0.04, 0, s * 0.055, 0.08, 0.025, 0.012);
  }
  return hall;
}

function minuteWing(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m } = hall;
  for (let i = 0; i < 4; i++) {
    const y = 0.09 - i * 0.065;
    const l = 0.42 - i * 0.07;
    m.face(
      p.glint,
      [0, y, 0],
      [l * 0.6, y + 0.12, 0.02],
      [l, y + 0.17 - i * 0.03, 0],
      [l * 0.55, y - 0.02, -0.01],
      1,
      1,
      1 - i * 0.12,
    );
  }
  return hall;
}

// A slice of the great clock stands on the floor of its hall. The upright
// wheels are separate models, so they can turn with the bridges above.
function frameWork(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m } = hall;
  m.block(p.moulding, 0, 0.14, 0, 5.3, 0.28, 1.5, 0.8, 1);
  m.block(hall.wood, 0, 0.5, 0, 5, 0.46, 1.24, 0.9, 1.1);
  m.block(p.gold, 0, 0.75, 0, 5.1, 0.05, 1.34);
  for (const s of sides) {
    for (const [x, h] of [
      [-1.15, 3.1],
      [2.22, 2.7],
    ]) {
      m.beam(p.iron, [x - 0.6, 0.75, s * 0.42], [x, h, s * 0.42], 0.13, 0.1);
      m.beam(p.iron, [x + 0.6, 0.75, s * 0.42], [x, h, s * 0.42], 0.13, 0.1);
      m.local(x, h, s * 0.42, 0, () => {
        m.block(p.gold, 0, 0, 0, 0.34, 0.34, 0.16);
        m.local(0, 0, s * 0.09, s > 0 ? 0 : Math.PI, () =>
          hall.d.sparkle(0, 0, 0, 0.17),
        );
      });
    }
  }
  return hall;
}

// The middle of the maze: a brass stand for the slow silver sphere.
function pedestal(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m } = hall;
  m.taper(hall.rug(3), 0.005, 0.014, 1.75, 1.75, 32, 1, 1, true);
  m.taper(p.gold, 0.006, 0.02, 1.82, 1.75, 32);
  m.taper(p.moulding, 0, 0.14, 0.5, 0.46, 12, 0.8, 1);
  m.taper(hall.wood, 0.14, 0.72, 0.3, 0.22, 12);
  m.taper(p.gold, 0.72, 0.8, 0.36, 0.38, 12);
  m.taper(p.iron, 0.8, 0.96, 0.32, 0.12, 12);
  m.taper(p.gold, 0.96, 1.08, 0.07, 0.07, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * circle) / 8;
    m.local(Math.sin(a) * 1.28, 0.02, Math.cos(a) * 1.28, a, () =>
      star(hall, i % 2 ? 0.14 : 0.24),
    );
  }
  return hall;
}

function gate(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const half = 1.24;
  for (const y of [0.5, 0.92]) {
    m.block(p.gold, 0, y, 0, half * 2, 0.05, 0.05);
  }
  for (let i = -3; i <= 3; i++) {
    m.block(p.gold, i * 0.36, 0.7, 0, 0.03, 0.42, 0.03);
  }
  for (const s of sides) {
    m.local(0, 0.71, 0, s > 0 ? 0 : Math.PI, () =>
      d.sparkle(0, 0, 0.03, 0.27, true),
    );
  }
  return hall;
}

const borrowed: Record<string, Record<string, string>> = {
  1: { Globe: "globe", Armillary: "armillary" },
  3: { TeaTable: "teatable", ArmchairNorth: "armchair" },
  4: { GlassPalm: "palm", FernWest: "fern" },
  5: { RepairDesk: "repairdesk", WatchStand: "watchstand" },
};

type Clip = { min?: number; max?: number };

// Cut real triangles at a plane instead of moving their nearest vertices.
// The masonry and its texture keep their scale up to the new edge.
export function clipped(
  source: T.Object3D,
  { min = -Infinity, max = Infinity }: Clip,
) {
  source.updateWorldMatrix(true, true);
  const result = new T.Group();
  source.traverse((node) => {
    const mesh = node as T.Mesh;
    if (!mesh.isMesh) {
      return;
    }
    const { geometry } = mesh;
    const names = Object.keys(geometry.attributes);
    const out: Record<string, number[]> = Object.fromEntries(
      names.map((name) => [name, []]),
    );
    const position = geometry.attributes.position;
    const count = geometry.index?.count ?? position.count;
    const point = new T.Vector3();
    type Corner = { z: number; data: number[][] };
    const read = (i: number): Corner => {
      const index = geometry.index ? geometry.index.getX(i) : i;
      point.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
      return {
        z: point.z,
        data: names.map((name) => {
          const attribute = geometry.attributes[name];
          return Array.from({ length: attribute.itemSize }, (_, c) =>
            attribute.getComponent(index, c),
          );
        }),
      };
    };
    const cut = (
      poly: Corner[],
      inside: (z: number) => boolean,
      plane: number,
    ) => {
      const next: Corner[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        if (inside(a.z)) {
          next.push(a);
        }
        if (inside(a.z) !== inside(b.z)) {
          const t = (plane - a.z) / (b.z - a.z);
          next.push({
            z: plane,
            data: a.data.map((values, k) =>
              values.map((v, c) => v + (b.data[k][c] - v) * t),
            ),
          });
        }
      }
      return next;
    };
    for (let i = 0; i < count; i += 3) {
      let poly = [read(i), read(i + 1), read(i + 2)];
      if (Number.isFinite(min)) {
        poly = cut(poly, (z) => z >= min, min);
      }
      if (Number.isFinite(max) && poly.length) {
        poly = cut(poly, (z) => z <= max, max);
      }
      for (let k = 2; k < poly.length; k++) {
        for (const corner of [poly[0], poly[k - 1], poly[k]]) {
          corner.data.forEach((values, n) => out[names[n]].push(...values));
        }
      }
    }
    if (!out.position.length) {
      return;
    }
    const copy = new T.BufferGeometry();
    for (const name of names) {
      copy.setAttribute(
        name,
        new T.BufferAttribute(
          new Float32Array(out[name]),
          geometry.attributes[name].itemSize,
        ),
      );
    }
    const part = new T.Mesh(copy, mesh.material);
    part.applyMatrix4(mesh.matrixWorld);
    result.add(part);
  });
  return result;
}

async function outer(pack: Pack, p: Palette) {
  const m = new Mason();
  const d = new Details(m, p);
  const eaves = 20.8;
  const { out, north, south } = wall;
  const base = -4.35;
  const face = (length: number, windows: number, from: number, foot = base) => {
    m.block(
      p.wall,
      0,
      (foot + eaves) / 2,
      -0.12,
      length,
      eaves - foot,
      0.24,
      foot > 0 ? 0.8 : 0.52,
      0.98,
    );
    if (foot < 0) {
      m.block(p.moulding, 0, -0.2, 0.04, length + 0.2, 0.34, 0.36);
    }
    m.block(p.dark, 0, eaves - 0.62, 0.05, length + 0.1, 0.32, 0.26);
    m.block(p.pale, 0, eaves - 0.26, 0.06, length + 0.2, 0.36, 0.46);
    m.block(p.snow, 0, eaves - 0.04, 0.1, length + 0.2, 0.1, 0.5);
    const bay = length / windows;
    for (let i = 0; i <= windows; i++) {
      const x = i * bay - length / 2;
      m.block(
        p.pale,
        x,
        (foot + eaves) / 2,
        0.16,
        0.52,
        eaves - foot - 0.8,
        0.5,
        0.56,
        1,
      );
      m.block(p.moulding, x, eaves - 1.1, 0.2, 0.68, 0.26, 0.64);
      if (i === windows) {
        continue;
      }
      for (const y of [6.3, 11.3, 16]) {
        if (y >= from) {
          m.local(x + bay / 2, y, 0.02, 0, () =>
            d.lancet(1.5, 3, y > 11 ? 1 : 0),
          );
        }
      }
    }
  };
  for (const s of sides) {
    m.local(
      (s * (out + foyer.to)) / 2 + s * 0.3,
      0,
      north - 0.55,
      Math.PI,
      () => face(out - foyer.to + 0.6, 4, 6),
    );
    m.local((s * (foyer.to + 3.2)) / 2, 0, north - 0.55, Math.PI, () =>
      face(foyer.to - 3.2, 2, 11, 10.1),
    );
    m.local(s * (out + 0.55), 0, (north + south) / 2, s * quarter, () =>
      face(south - north + 1.1, 4, 6),
    );
    // On the east side the lower half of this wall is inside the quiet room.
    m.local((s * (out + 11.6)) / 2, 0, south + 0.55, 0, () =>
      face(out - 11, 4, s < 0 ? 6 : 11, s < 0 ? base : 9.7),
    );
    // A hipped roof stays below the cone of the reading room.
    m.local((s * (out + 3.4)) / 2, eaves, (north + south) / 2, 0, () => {
      const w = (out - 3.4) / 2 + 1.05;
      const h = (south - north) / 2 + 1.1;
      const ridge = 5.1;
      const rx = w - h * 0.72;
      const a: Point = [-rx, ridge, 0];
      const b: Point = [rx, ridge, 0];
      m.face(p.roof, [-w, 0, h], [w, 0, h], b, a, w * 2, h, 0.8, 1.06);
      m.face(p.roof, [w, 0, -h], [-w, 0, -h], a, b, w * 2, h, 0.8, 1.06);
      m.triangle(p.roof, [w, 0, h], [w, 0, -h], b, h * 2, h, 0.88);
      m.triangle(p.roof, [-w, 0, -h], [-w, 0, h], a, h * 2, h, 0.88);
      for (const q of sides) {
        for (const r of sides) {
          m.beam(p.gold, [q * w, 0.02, r * h], [q * rx, ridge, 0], 0.17);
        }
        m.beam(p.dark, [-w, 0, q * h], [w, 0, q * h], 0.28);
        m.beam(p.dark, [q * w, 0, -h], [q * w, 0, h], 0.28);
        m.beam(
          p.gold,
          [-w, 0.05, q * (h + 0.02)],
          [w, 0.05, q * (h + 0.02)],
          0.09,
        );
        m.beam(
          p.gold,
          [q * (w + 0.02), 0.05, -h],
          [q * (w + 0.02), 0.05, h],
          0.09,
        );
        m.beam(p.snow, [-w, 0.18, q * h], [w, 0.18, q * h], 0.17, 0.4);
        m.beam(p.snow, [q * w, 0.18, -h], [q * w, 0.18, h], 0.17, 0.4);
        // Dormers face both inner roofs, never the court.
        for (const x of [-w * 0.42, w * 0.42]) {
          m.local(x, ridge * 0.24, q * h * 0.79, q > 0 ? 0 : Math.PI, () => {
            m.block(p.pale, 0, 0.62, -0.4, 1.24, 1.44, 1.4);
            m.local(0, 0.18, 0.31, 0, () => d.lancet(0.72, 1.3, 1));
            for (const e of sides) {
              m.face(
                p.roof,
                [e * 0.78, 1.26, 0.42],
                [e * 0.78, 1.26, -1.6],
                [0, 1.98, -1.6],
                [0, 1.98, 0.42],
                2,
                1,
                0.9,
              );
              m.beam(p.gold, [e * 0.78, 1.26, 0.42], [0, 1.98, 0.42], 0.07);
            }
          });
        }
      }
      m.beam(p.gold, a, b, 0.2, 0.24);
      m.beam(p.snow, [-rx, ridge + 0.13, 0], [rx, ridge + 0.13, 0], 0.16, 0.34);
      m.local(0, ridge - 0.5, 0, 0, () => {
        m.taper(p.pale, 0, 1.3, 0.92, 0.86, 8);
        for (let i = 0; i < 8; i += 2) {
          m.local(0, 0.2, 0, (i * circle) / 8, () =>
            m.local(0, 0, 0.84, 0, () => d.lancet(0.44, 0.92, 0)),
          );
        }
        spireRoof(d, 1.2, 1.3, 3.2, 8, 0);
      });
    });
    // Closed flank of the annex below the foyer.
    m.local((s * (foyer.to + 2.9)) / 2, 0, foyer.north - 0.5, Math.PI, () => {
      const w = foyer.to - 2.9 + 1;
      m.block(p.wall, 0, (base + 10) / 2, -0.1, w, 10 - base, 0.2, 0.52, 0.94);
      m.block(p.pale, 0, 9.9, 0.05, w + 0.1, 0.3, 0.4);
      for (const x of [-1.9, 1.9]) {
        m.local(x, 6.3, 0.02, 0, () => d.lancet(1.4, 3, 0));
      }
    });
    m.local(
      s * (foyer.to + 0.5),
      0,
      (foyer.north + north) / 2 - 0.5,
      s * quarter,
      () => {
        m.block(
          p.wall,
          0,
          (base + 10) / 2,
          -0.1,
          3.2,
          10 - base,
          0.2,
          0.52,
          0.94,
        );
        m.block(p.pale, 0, 9.9, 0.05, 3.3, 0.3, 0.4);
      },
    );
    m.local((s * (foyer.to + 2.9)) / 2, 10.05, 0, 0, () => {
      const w = (foyer.to - 2.9) / 2 + 0.7;
      m.face(
        p.roof,
        [w, 0, foyer.north - 0.8],
        [-w, 0, foyer.north - 0.8],
        [-w, 1.3, north - 0.5],
        [w, 1.3, north - 0.5],
        w * 2,
        3.4,
        0.8,
        1.04,
      );
      m.beam(
        p.gold,
        [-w, 0.02, foyer.north - 0.82],
        [w, 0.02, foyer.north - 0.82],
        0.12,
      );
      m.beam(
        p.snow,
        [-w, 0.12, foyer.north - 0.8],
        [w, 0.12, foyer.north - 0.8],
        0.16,
        0.36,
      );
    });
  }
  // A lower cross roof covers the pendulum between the two halls.
  m.face(
    p.roof,
    [-3.4, eaves + 1.4, -1.2],
    [3.4, eaves + 1.4, -1.2],
    [3.4, eaves + 1.4, north - 0.7],
    [-3.4, eaves + 1.4, north - 0.7],
    7,
    14,
    0.9,
  );
  m.block(
    p.wall,
    0,
    (10.4 + eaves + 1.4) / 2,
    north - 0.5,
    6.8,
    eaves + 1.4 - 10.4,
    0.2,
    0.7,
    0.98,
  );
  m.block(p.wall, 0, eaves + 0.5, -1.2, 7.4, 2, 0.2, 0.8, 0.98);
  m.local(0, 12.3, north - 0.62, Math.PI, () => {
    for (const x of [-1.8, 0, 1.8]) {
      m.local(x, 0, 0, 0, () => d.lancet(1.2, x ? 3.6 : 5, 1));
    }
  });
  m.block(p.pale, 0, eaves + 1.45, north - 0.6, 7, 0.26, 0.5);
  // The quiet room south of the clock hall has a dome of its own.
  const { from, to, north: z0, south: z1 } = parlour;
  const cx = (from + to) / 2;
  const cz = (z0 + z1) / 2 + 0.3;
  for (const [x, z, yaw, length] of [
    [cx, z1 + 0.5, 0, to - from + 1],
    [from - 0.5, cz, -quarter, z1 - z0 + 0.4],
    [to + 0.5, cz, quarter, z1 - z0 + 0.4],
  ]) {
    m.local(x, 0, z, yaw, () => {
      const top = 9.6;
      m.block(
        p.wall,
        0,
        (base + top) / 2,
        -0.1,
        length,
        top - base,
        0.2,
        0.52,
        0.98,
      );
      m.block(p.pale, 0, top - 0.2, 0.05, length + 0.16, 0.36, 0.44);
      m.block(p.dark, 0, top - 0.52, 0.03, length, 0.26, 0.24);
      m.block(p.snow, 0, top, 0.08, length + 0.16, 0.1, 0.5);
      for (let i = 0; i < 3; i++) {
        const bx = ((i - 1) * length) / 3;
        m.local(bx, 5.4, 0.02, 0, () => d.lancet(1.5, 3, 1));
        m.block(
          p.pale,
          bx - length / 6,
          (base + top) / 2,
          0.14,
          0.5,
          top - base - 0.7,
          0.46,
          0.56,
          1,
        );
      }
    });
  }
  m.local(cx, 9.6, cz, 0, () => {
    const w = (to - from) / 2 + 0.7;
    const h = (z1 - z0) / 2 + 0.5;
    m.block(p.roof, 0, 0.1, 0, w * 2, 0.24, h * 2);
    m.taper(p.pale, 0.2, 1.5, 4.7, 4.55, 16);
    for (let i = 0; i < 8; i++) {
      m.local(0, 0.36, 0, (i * circle) / 8 + circle / 32, () =>
        m.local(0, 0, 4.52, 0, () => d.lancet(0.8, 1, 0)),
      );
    }
    m.taper(p.gold, 1.5, 1.68, 4.86, 4.8, 16);
    m.taper(p.snow, 1.68, 1.78, 4.88, 4.82, 16);
    const tiles = paint(p.roof.material, 0x3b5f86, 2.4);
    const steps: Point2[] = [
      [4.7, 1.68],
      [4.5, 2.7],
      [3.7, 3.9],
      [2.3, 4.8],
      [0.7, 5.3],
    ];
    for (let i = 1; i < steps.length; i++) {
      const [r0, y0] = steps[i - 1];
      const [r1, y1] = steps[i];
      m.taper(tiles, y0, y1, r0, r1, 16, 0.85, 1.05);
      for (let k = 0; k < 16; k += 2) {
        const a = ((k + 0.5) * circle) / 16;
        m.beam(
          p.gold,
          [Math.sin(a) * r0, y0, Math.cos(a) * r0],
          [Math.sin(a) * r1, y1, Math.cos(a) * r1],
          0.09,
        );
      }
    }
    spireRoof(d, 0.92, 5.2, 2.6, 8, 0);
  });
  await island(pack, "exterior", m.finish("Exterior"));
}

export async function island(pack: Pack, id: string, group: T.Object3D) {
  const winter = (mesh: T.Mesh) =>
    !!(mesh.material as T.Material).userData.snowCover;
  await pack.model(id, group, { filter: (mesh) => !winter(mesh as T.Mesh) });
  await pack.model(id + "_snow", group, {
    filter: (mesh) => winter(mesh as T.Mesh),
  });
}

/** Cut along X with the same exact split as along Z. */
export function clippedAcross(source: T.Object3D, range: Clip) {
  const turned = new T.Group();
  turned.rotation.y = -quarter;
  const parent = source.parent;
  turned.add(source);
  const cut = clipped(turned, range);
  source.removeFromParent();
  parent?.add(source);
  const back = new T.Group();
  back.rotation.y = quarter;
  back.add(cut);
  return back;
}

// The hall of the third floor replaces the corridor and both short branches.
// Keep the pavilions of the classrooms beside it. The glasshouse moves north
// to the far side of the hall.
export function rebuilt(source: T.Object3D, stairs = foyer.north - 0.2) {
  const result = new T.Group();
  result.add(clipped(source, { min: -atrium.start, max: stairs }));
  const upper = clipped(source, { max: -atrium.start });
  for (const side of sides) {
    result.add(
      clippedAcross(
        upper,
        side < 0 ? { max: -atrium.flank } : { min: atrium.flank },
      ),
    );
  }
  const middle = clippedAcross(upper, { min: -7, max: 7 });
  const garden = clipped(middle, { max: -41.1 });
  garden.position.z = -atrium.garden;
  result.add(garden);
  return result;
}

// The spine used to be a free-standing wing. The first two flights now rise
// inside the halls, so only the part beyond the foyer keeps outer walls.
async function spine(pack: Pack, p: Palette) {
  const kept = new T.Group();
  Object.assign(window, {
    cutCourt: (key: string, ...sources: unknown[]) => {
      for (const source of sources) {
        const group =
          source instanceof Mason ? source.finish(key) : (source as T.Object3D);
        if (key === "academicSpine") {
          kept.add(group);
        }
      }
    },
  });
  try {
    college(new Details(new Mason(), p));
  } finally {
    Reflect.deleteProperty(window, "cutCourt");
  }
  kept.position.set(0, -4, -northDoor);
  await island(pack, "spine", rebuilt(kept));
}

async function corridor(pack: Pack) {
  Object.assign(globalThis, { keepAcademy: true });
  const model = gallery();
  delete globalThis.keepAcademy;
  model.update(0, 0);
  const walls = model.root.children[0].children.find(
    (child) => child.name === "corridor14",
  )!;
  walls.removeFromParent();
  walls.position.set(0, 0, 0);
  for (const child of [...walls.children]) {
    const depth = -child.position.z;
    if (child.name || (depth > 0 && depth < 4.6)) {
      child.removeFromParent();
    } else if (depth > 5 && depth < 5.2) {
      // The remaining bay keeps its whole window inside the shorter wall.
      child.position.z = -5.5;
    }
  }
  await pack.model("corridor", clipped(walls, { max: -4.6 }), { merge: true });
}

// Seen from behind, the left hall is on the right. The back has its own text.
export function signboard(
  p: Palette,
  text: [string, string?, string?],
  width: number,
  post = 0,
) {
  const m = new Mason();
  const sign = new T.Group();
  const h = width * 0.175;
  for (const s of sides) {
    const face = new T.Group();
    face.rotation.y = s > 0 ? 0 : Math.PI;
    const [left, floor, right] = text;
    const words =
      s > 0 || !right ? inscription(...text) : inscription(right, floor, left);
    panel(face, words, 0, 0, 0.055, width, h);
    sign.add(face);
  }
  m.block(p.iron, 0, 0, 0, width + 0.08, h + 0.08, 0.1);
  for (const s of sides) {
    if (post) {
      m.block(p.gold, s * width * 0.36, -h / 2 - post / 2, 0, 0.06, post, 0.06);
    } else {
      m.block(p.gold, s * width * 0.36, h / 2 + 0.3, 0, 0.04, 0.6, 0.04);
    }
  }
  sign.add(m.finish("Frame"));
  return sign;
}

const signs: Record<string, [string, string?, string?]> = {
  signStairs: ["Парадная лестница"],
  signClasses: ["Учебное крыло"],
  signTwo: ["Лестницы", "II", "Маятник"],
  signThree: ["Лестницы", "III", "Маятник"],
  signFour: ["Лестницы", "IV", "Маятник"],
  signParlour: ["Зал гобеленов"],
};

export async function keep() {
  const seed = new Mason();
  const p = makePaints(() => seed.random());
  const pack = new Pack();
  for (const side of sides) {
    const name = side < 0 ? "west" : "east";
    await pack.model(name, shell(p, side).finish("Hall"));
    for (let level = 1; level <= 3; level++) {
      await pack.model(
        name + level,
        galleryLevel(p, side, level).finish("Gallery"),
      );
    }
    await pack.model(name + "Pillar", pillar(p, side).finish("Pillar"));
  }
  const middle = centre(p).finish("Crossing");
  const dial = new T.BufferGeometry();
  dial.setAttribute(
    "position",
    new T.BufferAttribute(
      new Float32Array(dialFan.flatMap(([a, b]) => [0, 0, 0.05, ...b, ...a])),
      3,
    ),
  );
  dial.setAttribute(
    "uv",
    new T.BufferAttribute(
      new Float32Array(dialFan.flatMap(([, , a, b]) => [0.5, 0.5, ...b, ...a])),
      2,
    ),
  );
  dial.setAttribute(
    "color",
    new T.BufferAttribute(new Float32Array(dialFan.length * 9).fill(1.25), 3),
  );
  dial.computeVertexNormals();
  const face = new T.Mesh(dial, p.clock.material);
  face.position.set(0, 9.35, wall.door - 0.12);
  face.rotation.y = Math.PI;
  middle.add(face);
  await pack.model("centre", middle);
  await pack.model("centre2", galleryLevel(p, 0, 2).finish("Crossing"));
  await pack.model("centre3", galleryLevel(p, 0, 3).finish("Bridge"));
  await pack.model("passage", secretPassage(p).finish("Passage"));
  await pack.model("parlour", room(p).finish("Parlour"));
  const hangings = new Hall(new Mason(), p);
  for (const [i, { x, z, turned }] of screens.entries()) {
    hangings.m.local(x, 0, z, turned ? quarter : 0, () =>
      screen(hangings, i % 4, turned ? 2.45 : 3.4),
    );
  }
  await pack.model("screens", hangings.finish("Screens"));
  // Moving parts use their own axis as the origin. The foot of a flight
  // faces local +Z, the head faces -Z.
  for (let level = 0; level < 3; level++) {
    const hall = new Hall(new Mason(), p);
    hall.flight(reach, 0, disc - 0.18, storey / 2, 2.3, level + 1);
    hall.flight(-disc + 0.18, storey / 2, -reach, storey, 2.3, level + 1);
    hall.hub(storey / 2, level + 1);
    if (level === 0) {
      // The lowest flight stands on the floor of the hall.
      const { m } = hall;
      for (const s of sides) {
        m.face(
          p.wall,
          [s * 1.1, 0, reach],
          [s * 1.1, 0, disc - 0.2],
          [s * 1.1, 2.1, disc - 0.2],
          [s * 1.1, -0.2, reach],
          4,
          2,
          0.6,
          0.9,
        );
      }
      m.face(
        p.wall,
        [-1.1, 0, disc - 0.2],
        [1.1, 0, disc - 0.2],
        [1.1, 2.1, disc - 0.2],
        [-1.1, 2.1, disc - 0.2],
        2,
        2,
        0.6,
      );
    }
    await pack.model("flight" + level, hall.finish("Flight"));
  }
  for (const level of [2, 3]) {
    const hall = new Hall(new Mason(), p);
    hall.hand(level);
    hall.hub(0, level, true);
    await pack.model("hand" + level, hall.finish("Hand"));
    const fixed = new Hall(new Mason(), p);
    const run = strip.to - strip.from;
    fixed.flight(0, 0, run, storey, 2.4, level);
    await pack.model("strip" + level, fixed.finish("Strip"));
  }
  await pack.model("gate", gate(p).finish("Gate"));
  await pack.model("keepsake", pedestal(p).finish("Stand"));
  await pack.model("machine", frameWork(p).finish("Machine"));
  // Familiar furniture from the workshops. Moving details stand still here
  // and are sealed together, a corner of a hall costs one or two draws.
  for (const [id, labels] of Object.entries(borrowed)) {
    for (const { label, bundle } of fitted(Number(id)).parts) {
      if (labels[label]) {
        await pack.model(labels[label], bundle, { merge: true });
      }
    }
  }
  await pack.model("pendulum", pendulum(p).finish("Pendulum"));
  for (const [name, radius, teeth] of [
    ["gearLarge", 2.3, 26],
    ["gearSmall", 1.15, 13],
    ["gearCrown", 1.7, 20],
  ] as const) {
    const hall = new Hall(new Mason(), p);
    hall.gear(radius, teeth, 0.24);
    await pack.model(name, hall.finish("Gear"));
  }
  for (const [name, length, width] of [
    ["dialHour", 1.3, 0.2],
    ["dialMinute", 1.95, 0.13],
  ] as const) {
    const hall = new Hall(new Mason(), p);
    const { m } = hall;
    m.face(
      p.iron,
      [-width, 0.2, 0.02],
      [width, 0.2, 0.02],
      [width * 0.5, length * 0.72, 0.02],
      [-width * 0.5, length * 0.72, 0.02],
    );
    m.face(
      p.gold,
      [-width * 1.6, length * 0.72, 0.03],
      [0, length * 0.62, 0.05],
      [width * 1.6, length * 0.72, 0.03],
      [0, length, 0.03],
    );
    m.face(
      p.gold,
      [-width * 0.9, 0, 0.04],
      [0, -0.42, 0.04],
      [width * 0.9, 0, 0.04],
      [0, 0.42, 0.06],
    );
    await pack.model(name, hall.finish("Hand"));
  }
  await pack.model("minute", minute(p).finish("Minute"));
  await pack.model("wing", minuteWing(p).finish("Wing"));
  for (const [name, text] of Object.entries(signs)) {
    const standing = name === "signThree" || name === "signFour";
    await pack.model(
      name,
      signboard(p, text, text.length > 1 ? 3.7 : 2.6, standing ? 1.5 : 0),
    );
  }
  await outer(pack, p);
  await spine(pack, p);
  await corridor(pack);
  await pack.write("keep");
}
