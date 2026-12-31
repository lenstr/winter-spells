// The upper floors, the tower of divination and the potion cellar. Their
// walls share the masonry, windows and lanterns of the two tall halls.
import * as T from "three";
import { gallery } from "ref/academic/gallery";
import { Mason, circle, paint, type Point } from "ref/castle/stonework";
import { makePaints } from "ref/castle/paints";
import { Details } from "ref/castle/details";
import { spireRoof } from "ref/castle/spires";
import { Pack } from "./pack";
import { Hall, clipped, cove, island, signboard, sky } from "./keep";
import { atrium as joint } from "./keep_plan";
import {
  atriumHall,
  aurora,
  lanes,
  study,
  tower,
  vault,
  type Range,
} from "./summit_plan";
import { defence, divination, potions, transfiguration, treasure } from "./summit_rooms";

type Palette = ReturnType<typeof makePaints>;
type Wall = "north" | "south" | "west" | "east";
/** Position of a doorway along world X or Z, and its size. */
type Door = { at: number; width: number; height: number };
type Room = {
  x: Range;
  z: Range;
  y: number;
  tint: number;
  levels: number;
  top: number;
  bays: Record<Wall, number>;
  doors?: Partial<Record<Wall, Door[]>>;
  blank?: (wall: Wall, bay: number, level: number) => boolean;
  shafts?: boolean;
  seed: number;
};
const sides = [-1, 1] as const;
const quarter = Math.PI / 2;
const degree = Math.PI / 180;
const vaultLow = 18.98;

export function chamber(hall: Hall, room: Room) {
  const { m } = hall;
  const { x, z, y } = room;
  const w = x[1] - x[0];
  const d = z[1] - z[0];
  const cx = (x[0] + x[1]) / 2;
  const cz = (z[0] + z[1]) / 2;
  hall.pavement(x[0], x[1], z[0], z[1], y);
  // Every wall is drawn from the inside, its left end is on the left.
  const frames: [Wall, number, number, number, number, (v: number) => number][] =
    [
      ["north", cx, z[0], 0, w, (v) => v - cx],
      ["south", cx, z[1], Math.PI, w, (v) => cx - v],
      ["west", x[0], cz, quarter, d, (v) => cz - v],
      ["east", x[1], cz, -quarter, d, (v) => v - cz],
    ];
  for (const [name, fx, fz, yaw, length, along] of frames) {
    m.local(fx, y, fz, yaw, () =>
      hall.wall(length, {
        side: room.tint,
        bays: room.bays[name],
        levels: room.levels,
        top: room.top,
        shafts: room.shafts,
        doors: (room.doors?.[name] ?? []).map((door) => ({
          ...door,
          at: along(door.at),
        })),
        blank: (bay, level) => room.blank?.(name, bay, level) ?? false,
      }),
    );
  }
  m.local(0, y + room.top - vaultLow, 0, 0, () => {
    sky(hall, x[0], x[1], z[0], z[1], room.seed);
    cove(hall, [x[0], z[0]], [x[1], z[0]], [0, 1]);
    cove(hall, [x[0], z[1]], [x[1], z[1]], [0, -1]);
    cove(hall, [x[0], z[0]], [x[0], z[1]], [1, 0]);
    cove(hall, [x[1], z[0]], [x[1], z[1]], [-1, 0]);
  });
}

const around = (r: number, a: number, y = 0): Point => [
  Math.sin(a) * r,
  y,
  Math.cos(a) * r,
];

/** A compass rose in the floor, larger than any single carpet. */
export function medallion(hall: Hall, radius: number, rays = 16) {
  const { m, p } = hall;
  const n = 48;
  const ring = (r0: number, r1: number, y: number, surface: typeof p.gold) => {
    for (let i = 0; i < n; i++) {
      const a = (i * circle) / n;
      const b = ((i + 1) * circle) / n;
      m.face(
        surface,
        around(r0, a, y),
        around(r1, a, y),
        around(r1, b, y),
        around(r0, b, y),
      );
    }
  };
  ring(0, radius, 0.008, hall.night);
  ring(radius, radius * 1.05, 0.014, p.gold);
  ring(radius * 0.8, radius * 0.82, 0.014, p.gold);
  for (let i = 0; i < rays; i++) {
    m.local(0, 0.016, 0, (i * circle) / rays, () => {
      const long = radius * (i % 4 === 0 ? 0.78 : i % 2 ? 0.42 : 0.6);
      const wide = radius * (i % 4 === 0 ? 0.11 : 0.06);
      m.face(
        i % 2 ? hall.marble : p.gold,
        [0, 0, long],
        [wide, 0, radius * 0.2],
        [0, 0, 0.05],
        [-wide, 0, radius * 0.2],
        1,
        1,
        0.92,
      );
    });
  }
}

/** A brass ring of lanterns under the painted sky. */
export function chandelier(hall: Hall, radius: number, lamps: number, rod = 2) {
  const { m, p, d } = hall;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = (i * circle) / n;
    const b = ((i + 1) * circle) / n;
    m.beam(p.gold, around(radius, a), around(radius, b), 0.09, 0.12);
  }
  m.beam(p.gold, [0, 0, 0.001], [0, rod, 0], 0.06);
  m.taper(p.gold, -0.24, 0.02, 0.06, 0.2, 8);
  for (let i = 0; i < lamps; i++) {
    const a = (i * circle) / lamps;
    m.beam(p.gold, [0, 0.9, 0], around(radius, a), 0.035);
    m.beam(p.gold, [0, 0, 0], around(radius, a), 0.03);
    m.local(...around(radius, a, 0.04), a, () => d.lantern(0.66));
  }
}

function runner(hall: Hall, x: Range, z: Range, y: number, level: number) {
  const { m, p } = hall;
  const cx = (x[0] + x[1]) / 2;
  const cz = (z[0] + z[1]) / 2;
  const w = x[1] - x[0];
  const d = z[1] - z[0];
  m.block(hall.rug(level), cx, y + 0.01, cz, w, 0.018, d, 0.95);
  for (const s of sides) {
    m.block(p.gold, cx + (s * w) / 2, y + 0.013, cz, 0.05, 0.022, d);
    m.block(p.gold, cx, y + 0.013, cz + (s * d) / 2, w, 0.022, 0.05);
  }
}

/** Gilded reveal around a doorway. The passage follows local -Z. */
export function portal(
  hall: Hall,
  width: number,
  height: number,
  depth = 0.34,
  text = "",
) {
  const { m, p, d } = hall;
  for (const s of sides) {
    const x = s * (width / 2);
    m.block(p.pale, x + s * 0.12, height / 2, 0.02, 0.3, height, 0.34, 0.8, 1);
    m.block(p.gold, x, height / 2, 0.19, 0.06, height, 0.05);
    m.block(hall.wood, x, height / 2, -depth / 2, 0.04, height, depth);
    m.local(x + s * 0.12, height * 0.62, 0.22, 0, () =>
      d.sparkle(0, 0, 0, 0.17, true),
    );
  }
  m.block(p.pale, 0, height + 0.16, 0.02, width + 0.56, 0.34, 0.36, 0.9, 1);
  m.block(p.gold, 0, height, 0.19, width, 0.06, 0.05);
  m.block(hall.wood, 0, height - 0.02, -depth / 2, width, 0.04, depth);
  if (!text) {
    m.local(0, height + 0.18, 0.21, 0, () => d.sparkle(0, 0, 0, 0.26, true));
  }
}

function thirdFloor(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const { x, z, y, classes, niche } = atriumHall;
  const door = { at: classes, width: 3, height: 4.1 };
  const nook = { at: niche, width: 2.2, height: 3.2 };
  chamber(hall, {
    x,
    z,
    y,
    tint: 0,
    levels: 2,
    top: 8.4,
    bays: { north: 5, south: 5, west: 4, east: 4 },
    doors: {
      south: [{ at: 0, width: 4.24, height: 4.8 }],
      north: [
        { at: 0, width: 2.9, height: 4.2 },
        { at: -lanes.x, width: lanes.half * 2, height: 4.7 },
        { at: lanes.x, width: lanes.half * 2, height: 4.7 },
      ],
      west: [door, nook],
      east: [door, nook],
    },
    // The classrooms and the lower roofs stand behind these bays.
    blank: (wall, bay, level) =>
      wall === "south" ||
      (wall !== "north" && level === 0 && (wall === "west" ? bay : 3 - bay) > 0),
    seed: 90210,
  });
  m.local(0, y, -43.7, 0, () => medallion(hall, 3.6));
  runner(hall, [-1.4, 1.4], [-39.9, -36.2], y, 3);
  runner(hall, [-1.4, 1.4], [-51, -47.6], y, 3);
  for (const s of sides) {
    const [a, b] = [s * 3.9, s * 10.5].sort((q, r) => q - r);
    runner(hall, [a, b], [classes - 1.1, classes + 1.1], y, 3);
    m.local(x[1] * s, y, classes, -s * quarter, () =>
      portal(hall, door.width, door.height, 0.3, "sign"),
    );
    m.local(x[1] * s, y, niche, -s * quarter, () =>
      portal(hall, nook.width, nook.height),
    );
    m.local(s * lanes.x, y, z[0], 0, () =>
      portal(hall, lanes.half * 2 - 0.1, 4.7, 0.3, "sign"),
    );
    for (const pz of [-41.6, -46.2]) {
      m.local(s * 5.9, y, pz, 0, () => hall.shaft(0.3, 9.95, 8));
      m.local(s * 5.9, y, pz, 0, () =>
        hall.sconce(0, 2.9, 0.3, 0, 0.66),
      );
    }
    m.local(s * 10.02, y, -44.9, -s * quarter, () => hall.bench(2.6));
    m.local(s * 10.4, y + 1.3, -44.9, -s * quarter, () =>
      hall.tapestry(s < 0 ? 0 : 3, 2.2, 2.7),
    );
    hall.sconce(s * 10.36, y + 2.5, -42, -s * quarter);
    hall.sconce(s * 3.9, y + 2.5, z[0] + 0.14, 0);
    m.local(s * 6.3, y + 1.3, z[1] - 0.05, Math.PI, () =>
      hall.tapestry(s < 0 ? 1 : 2, 2.8, 2.7),
    );
    m.local(s * 6.3, y, z[1] - 0.5, Math.PI, () => hall.bench(2.6));
    m.local(s * 3, y + 8.1, z[0] + 0.3, 0, () => d.pennant(1.3, 2.2));
  }
  m.local(0, y, z[0], 0, () => portal(hall, 2.9, 4.2, 0.3, "sign"));
  m.local(0, y + 6.3, -43.7, 0, () => chandelier(hall, 2.5, 8, 3.5));
  for (const s of sides) {
    flightLane(hall, s);
  }
  return hall;
}

function flightLane(hall: Hall, side: number) {
  const { m, p } = hall;
  const { x, half, from, to, foot, head } = lanes;
  const low = atriumHall.y;
  const high = aurora.y;
  const cx = side * x;
  const [a, b] = [cx - half, cx + half];
  const level = (z: number) =>
    low +
    (high - low) * Math.min(1, Math.max(0, (foot - z) / (foot - head)));
  hall.pavement(a, b, foot, from + 0.02, low);
  hall.pavement(a, b, to - 0.32, head, high);
  m.local(cx, 0, 0, 0, () =>
    hall.flight(foot, low, head, high, half * 2 - 0.16, 2),
  );
  const clear = 6.1;
  const cuts = [from + 0.3, foot, -55.3, -58.3, -61.3, head, to - 0.3];
  for (let i = 1; i < cuts.length; i++) {
    const [near, far] = [cuts[i - 1], cuts[i]];
    const [g, h] = [level(near), level(far)];
    for (const s of sides) {
      const wx = s < 0 ? a : b;
      const edge = (z: number, up: number): Point => [wx, up, z];
      const face = (up: number, over: number, surface: typeof p.wall) => {
        const quad: [Point, Point, Point, Point] =
          s < 0
            ? [
                edge(near, g + up),
                edge(far, h + up),
                edge(far, h + over),
                edge(near, g + over),
              ]
            : [
                edge(far, h + up),
                edge(near, g + up),
                edge(near, g + over),
                edge(far, h + over),
              ];
        m.face(surface, ...quad, near - far, over - up, 0.76, 0.94);
      };
      face(-0.6, clear, p.wall);
      m.beam(
        p.gold,
        [wx - s * 0.05, g + 1.3, near],
        [wx - s * 0.05, h + 1.3, far],
        0.05,
        0.07,
      );
      m.beam(
        p.pale,
        [wx - s * 0.08, g + clear - 0.2, near],
        [wx - s * 0.08, h + clear - 0.2, far],
        0.2,
        0.3,
      );
      if (i > 1 && i < cuts.length - 1) {
        const mid = (near + far) / 2;
        const pane = hall.tinted(side);
        m.local(wx, level(mid) + 1.7, mid, -s * quarter, () =>
          pane.lancet(1.4, 2.9, 2),
        );
      }
    }
    m.face(
      hall.night,
      [a, g + clear, near],
      [a, h + clear, far],
      [b, h + clear, far],
      [b, g + clear, near],
      1,
      1,
      0.95,
    );
    m.beam(p.gold, [a, h + clear - 0.05, far], [b, h + clear - 0.05, far], 0.1);
  }
  for (const [z, s] of [
    [-56.8, 1],
    [-59.8, -1],
    [-62.8, 1],
    [-53.8, -1],
  ]) {
    hall.sconce(
      s < 0 ? a + 0.1 : b - 0.1,
      level(z + 1.5) + 2.6,
      z + 1.5,
      -s * quarter,
    );
  }
}

/** Curtains of light hang below the painted stars of the fourth floor. */
function northernLights(hall: Hall) {
  const { m, p } = hall;
  const tints = [0x35ffb0, 0x4ad8ff, 0x9a7bff];
  for (const [k, tint] of tints.entries()) {
    const surface = paint(p.glow.material, tint, 1, 0.62);
    const n = 26;
    const path = (i: number, up: number): Point => {
      const t = i / n;
      return [
        -12.2 + 24.4 * t,
        aurora.y + 7.6 + up + 0.35 * Math.sin(t * 9 + k),
        -76.8 + k * 3.4 + 1.25 * Math.sin(t * 7.3 + k * 1.9),
      ];
    };
    for (let i = 0; i < n; i++) {
      const fade = Math.sin((Math.PI * (i + 0.5)) / n);
      m.face(
        surface,
        path(i, 0),
        path(i + 1, 0),
        path(i + 1, 1.9),
        path(i, 1.9),
        0.02,
        1,
        0.45 + fade,
        0.25,
        0.49,
      );
    }
  }
}

function fourthFloor(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const { x, z, y, classes, niche } = aurora;
  const door = { at: classes, width: 3, height: 4.1 };
  const nook = { width: 2.2, height: 3.2 };
  chamber(hall, {
    x,
    z,
    y,
    tint: -1,
    levels: 2,
    top: 8.4,
    bays: { north: 7, south: 7, west: 4, east: 4 },
    doors: {
      south: sides.map((s) => ({
        at: s * lanes.x,
        width: lanes.half * 2,
        height: 4.7,
      })),
      north: [
        { at: 0, width: 3.2, height: 4.3 },
        ...sides.map((s) => ({ at: s * niche, ...nook })),
      ],
      west: [door],
      east: [door],
    },
    blank: (wall, bay, level) =>
      wall === "west" || wall === "east"
        ? bay === 1 || bay === 2
        : wall === "north" && level === 0 && bay !== 1 && bay !== 5,
    seed: 60413,
  });
  m.local(0, y, classes, 0, () => medallion(hall, 4.3, 24));
  runner(hall, [-1.4, 1.4], [z[0], -78.2], y, 2);
  for (const s of sides) {
    const [a, b] = [s * 4.8, s * 14].sort((q, r) => q - r);
    runner(hall, [a, b], [classes - 1.1, classes + 1.1], y, 2);
    m.local(x[1] * s, y, classes, -s * quarter, () =>
      portal(hall, door.width, door.height, 0.34, "sign"),
    );
    m.local(s * niche, y, z[0], 0, () => portal(hall, nook.width, nook.height));
    m.local(s * lanes.x, y, z[1], Math.PI, () =>
      portal(hall, lanes.half * 2 - 0.1, 4.7, 0.34),
    );
    for (const [px, pz] of [
      [6.9, -69.5],
      [6.9, -77.3],
      // The far corners stay open in front of the sealed arches.
      [11, -69.5],
    ]) {
      m.local(s * px, y, pz, 0, () => hall.shaft(0.3, 9.95, 8));
    }
    hall.sconce(s * 6.9, y + 2.5, -69.2, 0, 0.66);
    hall.sconce(s * 6.9, y + 2.5, -77.6, Math.PI, 0.66);
    hall.sconce(s * 13.86, y + 2.5, -70.6, -s * quarter);
    hall.sconce(s * 13.86, y + 2.5, -76.2, -s * quarter);
    hall.sconce(s * 2.6, y + 2.5, z[0] + 0.14, 0);
    m.local(s * 13.5, y, -67.8, -s * quarter, () => hall.bench(2.6));
    m.local(s * 13.5, y, -79.1, -s * quarter, () => hall.bench(2.6));
    m.local(s * 3.4, y, z[1] - 0.5, Math.PI, () => hall.bench(2.8));
    m.local(s * 6, y + 1.3, z[0] + 0.05, 0, () =>
      hall.tapestry(s < 0 ? 0 : 1, 2.6, 2.7),
    );
    m.local(s * 6, y, z[0] + 0.5, 0, () => hall.bench(2.4));
    m.local(s * 7.6, y + 8.1, z[0] + 0.3, 0, () => d.pennant(1.3, 2.2));
  }
  m.local(0, y, z[0], 0, () => portal(hall, 3.2, 4.3, 0.34, "sign"));
  for (const s of sides) {
    m.local(s * 6.9, y + 6.1, classes, 0, () => chandelier(hall, 1.7, 6, 3.7));
  }
  northernLights(hall);
  return hall;
}

// Small rooms behind the enchanted seals. Each has its own window glass.
function nook(
  p: Palette,
  x: Range,
  z: Range,
  y: number,
  wall: Wall,
  door: number,
  index: number,
) {
  const hall = new Hall(new Mason(), p);
  const { m } = hall;
  chamber(hall, {
    x,
    z,
    y,
    tint: index % 2 ? 1 : 0,
    levels: 1,
    top: 4.6,
    bays: { north: 1, south: 1, west: 1, east: 1 },
    doors: { [wall]: [{ at: door, width: 2.2, height: 3.2 }] },
    shafts: false,
    seed: 1200 + index * 77,
  });
  const cx = (x[0] + x[1]) / 2;
  const cz = (z[0] + z[1]) / 2;
  m.local(cx, y, cz, 0, () => medallion(hall, 1.35, 8));
  const s = Math.sign(cx);
  m.local(s * Math.max(Math.abs(x[0]), Math.abs(x[1])), y, cz, 0, () => {
    m.local(-s * 0.5, 0, 0, -s * quarter, () => hall.bench(2.2));
  });
  for (const [i, k] of sides.entries()) {
    const [dx, dz] = wall === "south" ? [k * 1.4, -2.05] : [s * 1.95, k * 1.95];
    m.local(cx + dx, y, cz + dz, Math.atan2(-dx, -dz), () =>
      treasure(hall, index, i),
    );
  }
  for (const k of sides) {
    hall.sconce(cx + k * 1.75, y + 2.3, wall === "south" ? z[0] + 0.12 : z[1] - 0.12, wall === "south" ? 0 : Math.PI, 0.56);
  }
  return hall;
}

type Arc = { from: number; to: number };

/** Curved masonry between two angles in degrees. */
function arc(
  hall: Hall,
  radius: number,
  low: number,
  high: number,
  { from, to }: Arc,
  outward: boolean,
  surface = hall.p.wall,
  shade = 0.72,
  top = 0.98,
) {
  const count = Math.max(1, Math.round((to - from) / 6));
  for (let i = 0; i < count; i++) {
    const a = (from + ((to - from) * i) / count) * degree;
    const b = (from + ((to - from) * (i + 1)) / count) * degree;
    const [l, r] = outward ? [a, b] : [b, a];
    hall.m.face(
      surface,
      around(radius, l, low),
      around(radius, r, low),
      around(radius, r, high),
      around(radius, l, high),
      radius * Math.abs(b - a),
      high - low,
      shade,
      top,
      radius * (outward ? a : -b),
      low,
    );
  }
}

function annulus(
  hall: Hall,
  inner: number,
  outer: number,
  y: number,
  { from, to }: Arc,
  down = false,
) {
  const count = Math.max(1, Math.round((to - from) / 6));
  for (let i = 0; i < count; i++) {
    const a = (from + ((to - from) * i) / count) * degree;
    const b = (from + ((to - from) * (i + 1)) / count) * degree;
    const [l, r] = down ? [b, a] : [a, b];
    const surface = down ? hall.night : i % 2 ? hall.slate : hall.marble;
    hall.m.face(
      surface,
      around(outer, l, y),
      around(outer, r, y),
      around(inner, r, y),
      around(inner, l, y),
      1,
      1,
      0.9 + 0.12 * hall.m.random(),
    );
  }
}

export function stairLevel(angle: number) {
  const t = (angle - tower.rise) / (tower.crest - tower.rise);
  return (
    tower.low + (tower.high - tower.low) * Math.min(1, Math.max(0, t))
  );
}

function spiral(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const { outer, inner, low, high, start, rise, crest, end, steps } = tower;
  const crown = 27.4;
  const gate = 10.5;
  m.local(0, 0, tower.z, 0, () => {
    annulus(hall, inner, outer, low, { from: start, to: rise });
    annulus(hall, inner, outer, high, { from: crest, to: end });
    const span = (crest - rise) / steps;
    for (let i = 0; i < steps; i++) {
      const from = rise + i * span;
      const a = from * degree;
      const b = (from + span) * degree;
      const step = (high - low) / steps;
      const y = low + (i + 0.5) * step;
      const slabs: [number, number, number, typeof p.gold][] = [
        [inner, outer, 0, i % 2 ? hall.slate : hall.marble],
        [7.3, 8.7, 0.012, hall.rug(3)],
        [7.25, 7.3, 0.018, p.gold],
        [8.7, 8.75, 0.018, p.gold],
      ];
      for (const [r0, r1, up, surface] of slabs) {
        m.face(
          surface,
          around(r1, a, y + up),
          around(r1, b, y + up),
          around(r0, b, y + up),
          around(r0, a, y + up),
        );
        m.face(
          surface,
          around(r0, a - up * 0.12, y - step - 0.05),
          around(r1, a - up * 0.12, y - step - 0.05),
          around(r1, a - up * 0.12, y + up),
          around(r0, a - up * 0.12, y + up),
          1,
          1,
          0.8,
        );
      }
      m.beam(
        p.gold,
        around(inner, a - 0.002, y - 0.01),
        around(outer, a - 0.002, y - 0.01),
        0.035,
      );
    }
    // The carpet continues to the upper door.
    annulusRug(hall, 7.3, 8.7, high + 0.012, { from: crest, to: end - 3 });
    annulusRug(hall, 7.3, 8.7, low + 0.012, { from: start + 3, to: rise });
    const opening = { from: -gate, to: gate };
    arc(hall, outer, low - 0.5, crown, { from: gate, to: 360 - gate }, false);
    arc(hall, outer, low + 4.3, crown, opening, false);
    const half = 11;
    const door = tower.door;
    arc(hall, inner, low - 0.5, crown, { from: door + half, to: door + 360 - half }, true);
    arc(hall, inner, high + 3.4, crown, { from: door - half, to: door + half }, true);
    annulus(hall, inner, outer, crown, { from: 0, to: 360 }, true);
    // Wainscot rails follow the climb on both sides.
    const rail = (r: number, from: number, to: number, up: number) => {
      const n = Math.ceil((to - from) / 7.5);
      for (let i = 0; i < n; i++) {
        const a = from + ((to - from) * i) / n;
        const b = from + ((to - from) * (i + 1)) / n;
        m.beam(
          up > 1 ? hall.wood : p.gold,
          around(r, a * degree, stairLevel(a) + up),
          around(r, b * degree, stairLevel(b) + up),
          up > 1 ? 0.12 : 0.05,
          up > 1 ? 0.09 : 0.09,
        );
      }
    };
    for (const up of [0.16, 0.92, 1.02]) {
      rail(outer - 0.07, gate, end, up);
      rail(inner + 0.07, start, door - half, up);
      rail(inner + 0.07, door + half, end, up);
      rail(outer - 0.07, start, -gate, up);
    }
    // The end wall separates the two landings.
    m.local(...around((inner + outer) / 2, end * degree), end * degree, () => {
      m.block(p.wall, 0, (low + crown) / 2, 0, 0.34, crown - low, outer - inner);
    });
    for (let a = 38; a < 310; a += 24) {
      m.local(
        ...around(outer - 0.02, a * degree, stairLevel(a) + 1.6),
        a * degree + Math.PI,
        () => hall.tinted(-1).lancet(1.15, 2.7, 2),
      );
    }
    for (let a = 14; a < 280; a += 36) {
      m.local(...around(inner + 0.06, a * degree, stairLevel(a) + 2.35), a * degree, () =>
        hall.sconce(0, 0, 0, 0, 0.6),
      );
    }
    m.local(...around(inner, door * degree, high), door * degree, () =>
      portal(hall, 2.45, 3.4, 0.34),
    );
    m.local(0, low, outer, Math.PI, () => portal(hall, 3.2, 4.3, 0.5));
    for (let i = 0; i < 40; i++) {
      const a = circle * m.random();
      const r = inner + 0.3 + (outer - inner - 0.6) * m.random();
      m.local(...around(r, a, crown - 0.05), 0, () => {
        const size = 0.06 + 0.12 * m.random();
        for (let k = 0; k < 4; k++) {
          const b = k * quarter;
          m.triangle(
            p.glint,
            around(size, b),
            around(size * 0.25, b + 0.7),
            [0, -0.03, 0],
          );
          m.triangle(
            p.glint,
            around(size * 0.25, b - 0.7),
            around(size, b),
            [0, -0.03, 0],
          );
        }
      });
    }
  });
  // The short passage between the hall and the drum.
  hall.pavement(-1.6, 1.6, -82.6, aurora.z[0] + 0.02, low);
  for (const s of sides) {
    m.block(p.wall, s * 1.76, low + 2.2, -82.05, 0.32, 4.4, 0.9, 0.8, 1);
  }
  m.block(hall.wood, 0, low + 4.4, -82.05, 3.4, 0.2, 0.9);
  return hall;
}

function annulusRug(hall: Hall, r0: number, r1: number, y: number, range: Arc) {
  const { m, p } = hall;
  const n = Math.ceil((range.to - range.from) / 6);
  for (let i = 0; i < n; i++) {
    const a = (range.from + ((range.to - range.from) * i) / n) * degree;
    const b = (range.from + ((range.to - range.from) * (i + 1)) / n) * degree;
    for (const [low, high, up, surface] of [
      [r0, r1, 0, hall.rug(3)],
      [r0 - 0.05, r0, 0.006, p.gold],
      [r1, r1 + 0.05, 0.006, p.gold],
    ] as const) {
      m.face(
        surface,
        around(high, a, y + up),
        around(high, b, y + up),
        around(low, b, y + up),
        around(low, a, y + up),
      );
    }
  }
}

/** The round room of divination. The door is on local +Z. */
function roundRoom(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m, d } = hall;
  const r = tower.room;
  const cut = 11;
  const n = 48;
  const rings = [0, 1.6, 3.2, 4.8, r];
  for (let k = 1; k < rings.length; k++) {
    for (let i = 0; i < n; i++) {
      const a = (i * circle) / n;
      const b = ((i + 1) * circle) / n;
      m.face(
        (i + k) % 2 ? hall.slate : hall.marble,
        around(rings[k], a),
        around(rings[k], b),
        around(rings[k - 1], b),
        around(rings[k - 1], a),
        1,
        1,
        0.9 + 0.12 * m.random(),
      );
    }
  }
  m.local(0, 0, 0, 0, () => medallion(hall, 2.5, 24));
  arc(hall, r, 0, 4.9, { from: cut, to: 360 - cut }, false);
  arc(hall, r, 3.4, 4.9, { from: -cut, to: cut }, false);
  arc(hall, r - 0.04, 0, 1.1, { from: cut, to: 360 - cut }, false, hall.wood);
  // Threshold through the thickness of the drum.
  hall.pavement(-1.2, 1.2, r - 0.1, tower.inner + 0.05, 0.004);
  const shell: [number, number][] = [
    [r, 4.9],
    [r - 0.35, 5.7],
    [r - 1.5, 6.6],
    [r - 3.3, 7.15],
    [0.1, 7.35],
  ];
  for (let k = 1; k < shell.length; k++) {
    const [r0, y0] = shell[k - 1];
    const [r1, y1] = shell[k];
    for (let i = 0; i < n; i++) {
      const a = (i * circle) / n;
      const b = ((i + 1) * circle) / n;
      m.face(
        k === 1 ? hall.wood : hall.night,
        around(r0, b, y0),
        around(r0, a, y0),
        around(r1, a, y1),
        around(r1, b, y1),
        1,
        1,
        0.9,
      );
      m.beam(p.gold, around(r0 - 0.03, a, y0), around(r0 - 0.03, b, y0), 0.07);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * circle) / 12;
    m.local(...around(r - 0.12, a), a + Math.PI, () => hall.shaft(0.15, 4.9, 6, false));
    m.beam(p.gold, around(r - 0.4, a, 5.68), around(r - 1.52, a, 6.56), 0.05);
    m.beam(p.gold, around(r - 1.52, a, 6.56), around(r - 3.32, a, 7.1), 0.05);
  }
  for (let i = 1; i < 12; i++) {
    const a = (i * circle) / 12;
    m.local(...around(r - 0.03, a, 1.45), a + Math.PI, () => {
      if (i % 2) {
        hall.tinted(0).lancet(1.4, 2.9, 2);
      } else {
        hall.sconce(0, 1.05, 0.02, 0, 0.6);
      }
    });
  }
  divination(hall);
  void d;
  return hall;
}

function studyRoom(p: Palette, side: -1 | 1) {
  const hall = new Hall(new Mason(), p);
  const { m } = hall;
  const half = study.width / 2;
  chamber(hall, {
    x: [-half, half],
    z: [-study.depth, 0],
    y: 0,
    tint: side,
    levels: 1,
    top: study.height,
    bays: { north: 3, south: 3, west: 4, east: 4 },
    doors: { south: [{ at: 0, width: 3, height: 4.1 }] },
    blank: (wall, bay) =>
      wall === "south" || (wall === "north" && bay === 1),
    seed: 3300 + side * 41,
  });
  m.local(0, 0, 0, Math.PI, () => portal(hall, 3, 4.1, 0.34));
  for (const s of sides) {
    m.local(s * 4, 1.3, -0.05, Math.PI, () =>
      hall.tapestry(s < 0 ? 1 : 3, 2.1, 2.7),
    );
    hall.sconce(s * (half - 0.12), 2.5, -3.25, -s * quarter);
    hall.sconce(s * (half - 0.12), 2.5, -9.75, -s * quarter);
    hall.sconce(s * 2.02, 2.5, -study.depth + 0.12, 0);
  }
  if (side < 0) {
    transfiguration(hall);
  } else {
    defence(hall);
  }
  return hall;
}

/** The cellar in the frame of the academy. */
function lab(p: Palette) {
  const hall = new Hall(new Mason(), p);
  const { m } = hall;
  const { x, z, y, lane, foot, head, opening } = vault;
  chamber(hall, {
    x,
    z,
    y,
    tint: 1,
    levels: 1,
    top: 4.1,
    bays: { north: 4, south: 4, west: 4, east: 4 },
    doors: { east: [{ at: opening, width: 3.4, height: 3.3 }] },
    // Windows would look into the hill, shelves take their place.
    blank: () => true,
    seed: 777,
  });
  // The descent keeps the height of the hall it starts from.
  const [a, b] = lane;
  const roof = 4.5;
  hall.pavement(a, b, head, 3.02, 0);
  hall.pavement(a, b, foot, z[1], y);
  hall.pavement(x[1], a, opening - 1.7, opening + 1.7, y);
  m.local((a + b) / 2, 0, 0, 0, () => hall.flight(foot, y, head, 0, 3.24, 1));
  const wall = (
    from: Point,
    to: Point,
    low: number,
    high: number,
    shade = 0.6,
  ) =>
    m.face(
      p.wall,
      [from[0], low, from[2]],
      [to[0], low, to[2]],
      [to[0], high, to[2]],
      [from[0], high, from[2]],
      Math.hypot(to[0] - from[0], to[2] - from[2]),
      high - low,
      shade,
      0.94,
    );
  const south = z[1];
  const mouth: Range = [opening - 1.7, opening + 1.7];
  // East wall, looking west. South wall, looking north. West wall with
  // the opening into the laboratory.
  wall([b, 0, 3.3], [b, 0, south], y, roof);
  wall([b, 0, south], [a, 0, south], y, roof);
  wall([a, 0, south], [a, 0, mouth[1]], y, roof);
  wall([a, 0, mouth[1]], [a, 0, mouth[0]], y + 3.3, roof, 0.8);
  wall([a, 0, mouth[0]], [a, 0, 3.3], y, roof);
  m.face(hall.night, [a, roof, 3.3], [b, roof, 3.3], [b, roof, south], [a, roof, south]);
  for (let i = 0; i <= 6; i++) {
    const at = 3.4 + ((south - 3.4) * i) / 6;
    m.block(hall.wood, (a + b) / 2, roof - 0.12, at, b - a, 0.24, 0.24);
    m.block(p.gold, (a + b) / 2, roof - 0.25, at, b - a, 0.03, 0.1);
  }
  m.local(a, y, opening, quarter, () => portal(hall, 3.4, 3.3, 0.4, "sign"));
  m.local((a + b) / 2, 0, 3.32, Math.PI, () => portal(hall, 3, 4.35, 0.3));
  m.local(b - 0.03, y + 1.3, opening, -quarter, () => hall.tapestry(2, 2.4, 2.7));
  hall.sconce(b - 0.1, 2.4, 6.2, -quarter);
  hall.sconce(a + 0.1, 0.6, 9.2, quarter);
  hall.sconce(b - 0.1, -1.2, 11.6, -quarter);
  hall.sconce((a + b) / 2, y + 2.4, south - 0.1, Math.PI);
  m.local(x[1] + 0.2, y, (z[0] + z[1]) / 2, quarter, () => potions(hall));
  return hall;
}

type Hole = { at: number; width: number; low: number; high: number };

/** Weathered masonry from the hillside up to the eaves. */
function facade(
  d: Details,
  length: number,
  foot: number,
  eaves: number,
  rows: number[],
  bays: number,
  holes: Hole[] = [],
) {
  const { m, p } = d;
  const tone = foot > 0 ? 0.78 : 0.52;
  const strip = (from: number, to: number, low: number, high: number) => {
    if (to - from > 0.02 && high - low > 0.02) {
      m.block(p.wall, (from + to) / 2, (low + high) / 2, -0.1, to - from, high - low, 0.2, tone, 0.98);
    }
  };
  let cursor = -length / 2;
  for (const hole of holes.toSorted((a, b) => a.at - b.at)) {
    const [a, b] = [hole.at - hole.width / 2, hole.at + hole.width / 2];
    strip(cursor, a, foot, eaves);
    strip(a, b, foot, hole.low);
    strip(a, b, hole.high, eaves);
    cursor = b;
  }
  strip(cursor, length / 2, foot, eaves);
  m.block(p.dark, 0, eaves - 0.62, 0.05, length + 0.1, 0.3, 0.24);
  m.block(p.pale, 0, eaves - 0.26, 0.06, length + 0.2, 0.34, 0.44);
  m.block(p.snow, 0, eaves - 0.04, 0.1, length + 0.2, 0.1, 0.48);
  const bay = length / bays;
  for (let i = 0; i <= bays; i++) {
    const x = i * bay - length / 2;
    if (holes.some((hole) => Math.abs(hole.at - x) < hole.width / 2 + 0.3)) {
      continue;
    }
    m.block(p.pale, x, (foot + eaves) / 2 - 0.4, 0.14, 0.48, eaves - foot - 0.8, 0.46, 0.56, 1);
    m.block(p.moulding, x, eaves - 1.05, 0.18, 0.64, 0.24, 0.6);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * bay - length / 2;
    if (holes.some((hole) => Math.abs(hole.at - x) < hole.width / 2 + 0.7)) {
      continue;
    }
    for (const y of rows) {
      m.local(x, y, 0.02, 0, () => d.lancet(1.35, 2.9, 1));
    }
    // Blind arches lighten the tall foundation.
    if (foot < 0) {
      for (let y = foot + 1.4; y + 5 < (rows[0] ?? eaves) - 1; y += 6.2) {
        m.local(x, y, 0.02, 0, () => d.lancet(1.7, 4.4, 0, false));
      }
    }
  }
}

function hipped(d: Details, w: number, h: number, ridge: number, color?: number) {
  const { m, p } = d;
  const roof = color ? paint(p.roof.material, color, p.roof.tile) : p.roof;
  const across = w >= h;
  const run = Math.max(0, across ? w - h * 0.8 : h - w * 0.8);
  const a: Point = across ? [-run, ridge, 0] : [0, ridge, -run];
  const b: Point = across ? [run, ridge, 0] : [0, ridge, run];
  const [sw, se]: Point[] = [
    [-w, 0, h],
    [w, 0, h],
  ];
  const [nw, ne]: Point[] = [
    [-w, 0, -h],
    [w, 0, -h],
  ];
  if (across) {
    m.face(roof, sw, se, b, a, w * 2, h, 0.8, 1.06);
    m.face(roof, ne, nw, a, b, w * 2, h, 0.8, 1.06);
    m.triangle(roof, se, ne, b, h * 2, w - run, 0.88);
    m.triangle(roof, nw, sw, a, h * 2, w - run, 0.88);
  } else {
    m.face(roof, se, ne, a, b, h * 2, w, 0.8, 1.06);
    m.face(roof, nw, sw, b, a, h * 2, w, 0.8, 1.06);
    m.triangle(roof, sw, se, b, w * 2, h - run, 0.88);
    m.triangle(roof, ne, nw, a, w * 2, h - run, 0.88);
  }
  for (const [corner, top] of [
    [sw, across ? a : b],
    [se, b],
    [nw, a],
    [ne, across ? b : a],
  ] as [Point, Point][]) {
    m.beam(p.gold, corner, top, 0.15);
  }
  for (const [q, r] of [
    [sw, se],
    [ne, nw],
    [se, ne],
    [nw, sw],
  ] as [Point, Point][]) {
    m.beam(p.dark, q, r, 0.26);
    m.beam(p.snow, [q[0], 0.17, q[2]], [r[0], 0.17, r[2]], 0.16, 0.36);
  }
  if (run > 0) {
    m.beam(p.gold, a, b, 0.18, 0.22);
    m.beam(p.snow, [a[0], ridge + 0.12, a[2]], [b[0], ridge + 0.12, b[2]], 0.15, 0.3);
  }
}

/** Close a rectangular block. Skipped walls touch another building. */
function pavilion(
  d: Details,
  x: Range,
  z: Range,
  foot: number,
  eaves: number,
  rows: number[],
  walls: Partial<Record<Wall, { bays: number; foot?: number; holes?: Hole[] }>>,
  ridge: number,
  color?: number,
) {
  const { m } = d;
  const cx = (x[0] + x[1]) / 2;
  const cz = (z[0] + z[1]) / 2;
  const w = x[1] - x[0];
  const h = z[1] - z[0];
  const frames: [Wall, number, number, number, number, (v: number) => number][] =
    [
      ["south", cx, z[1], 0, w, (v) => v - cx],
      ["north", cx, z[0], Math.PI, w, (v) => cx - v],
      ["east", x[1], cz, quarter, h, (v) => cz - v],
      ["west", x[0], cz, -quarter, h, (v) => v - cz],
    ];
  for (const [name, fx, fz, yaw, length, along] of frames) {
    const wall = walls[name];
    if (!wall) {
      continue;
    }
    const base = wall.foot ?? foot;
    m.local(fx, 0, fz, yaw, () =>
      facade(
        d,
        length,
        base,
        eaves,
        rows.filter((y) => y > base + 0.3),
        wall.bays,
        wall.holes?.map((hole) => ({ ...hole, at: along(hole.at) })),
      ),
    );
  }
  m.local(cx, eaves, cz, 0, () =>
    hipped(d, w / 2 + 0.45, h / 2 + 0.45, ridge, color),
  );
}

function outside(p: Palette) {
  const m = new Mason();
  const d = new Details(m, p);
  const ground = -4.35;
  const third = atriumHall;
  const fourth = aurora;
  const nookHole = { width: 2.2, low: third.y, high: third.y + 3.2 };
  // The hall of the third floor rises above both observatories.
  const atriumWalls = {
    bays: 4,
    foot: 17.2,
    holes: [],
  };
  pavilion(
    d,
    [third.x[0] - 0.5, third.x[1] + 0.5],
    [third.z[0] - 0.35, third.z[1] + 0.35],
    ground,
    20.4,
    [17.6],
    {
      south: {
        bays: 5,
        foot: 9.2,
        holes: [{ at: 0, width: 5.9, low: 0, high: 19.6 }],
      },
      north: {
        bays: 5,
        foot: 15.2,
      },
      west: atriumWalls,
      east: atriumWalls,
    },
    4.4,
    0x3f4a86,
  );
  for (const s of sides) {
    // Below the high windows only the bay beyond the classroom is open.
    m.local(s * (third.x[1] + 0.5), 0, -48.3, s * quarter, () =>
      facade(d, 6.1, ground, 17.2, [], 1, [
        { ...nookHole, at: s * (-48.3 - third.niche) },
      ]),
    );
    lane(d, s, ground);
    const small: Range = s < 0 ? [-16.9, -11] : [11, 16.9];
    pavilion(
      d,
      small,
      [-51.3, -45.35],
      ground,
      16.7,
      [11.2],
      {
        north: { bays: 1 },
        [s < 0 ? "west" : "east"]: { bays: 1 },
        south: { bays: 1 },
      },
      3,
      s < 0 ? 0x5b4a92 : 0x2f6d78,
    );
    const far: Range = s < 0 ? [-14.4, -9.1] : [9.1, 14.4];
    pavilion(
      d,
      far,
      [-88, -81.85],
      ground,
      21.7,
      [16.2],
      {
        north: { bays: 1 },
        [s < 0 ? "west" : "east"]: { bays: 1 },
      },
      3,
      s < 0 ? 0x2f6d78 : 0x4b3b74,
    );
    // The classrooms of the fourth floor.
    const room: Range = s < 0 ? [-27.8, -14.35] : [14.35, 27.8];
    pavilion(
      d,
      room,
      [fourth.classes - 6.4, fourth.classes + 6.4],
      ground,
      23.6,
      [17],
      {
        north: { bays: 4 },
        south: { bays: 4 },
        [s < 0 ? "west" : "east"]: { bays: 3 },
      },
      4.6,
      s < 0 ? 0x7a3f63 : 0x31598c,
    );
    m.local((room[0] + room[1]) / 2, 27.6, fourth.classes, 0, () => {
      m.taper(p.pale, -1.2, 1.2, 1.1, 1.05, 8);
      for (let i = 0; i < 8; i += 2) {
        m.local(0, -0.1, 0, (i * circle) / 8, () =>
          m.local(0, 0, 1.03, 0, () => d.lancet(0.5, 1, 0)),
        );
      }
      spireRoof(d, 1.45, 1.2, 3.8, 8, 0);
    });
  }
  pavilion(
    d,
    [fourth.x[0] - 0.4, fourth.x[1] + 0.4],
    [fourth.z[0] - 0.35, fourth.z[1] + 0.35],
    ground,
    25.4,
    [16.6, 21.3],
    {
      south: {
        bays: 7,
        foot: ground,
        holes: sides.map((s) => ({
          at: s * lanes.x,
          width: lanes.half * 2,
          low: fourth.y,
          high: fourth.y + 4.7,
        })),
      },
      north: {
        bays: 7,
        holes: [
          { at: 0, width: 3.2, low: fourth.y, high: fourth.y + 4.3 },
          ...sides.map((s) => ({
            at: s * fourth.niche,
            width: 2.2,
            low: fourth.y,
            high: fourth.y + 3.2,
          })),
        ],
      },
      west: { bays: 4, foot: 23.7 },
      east: { bays: 4, foot: 23.7 },
    },
    5.2,
    0x2f3f78,
  );
  drum(d, ground);
  return m.finish("Exterior");
}

function lane(d: Details, side: number, ground: number) {
  const { m, p } = d;
  const [z0, z1] = [-51.6, -65];
  const [y0, y1] = [16.8, 21.8];
  const inner = side * (lanes.x - lanes.half - 0.14);
  const outer = side * (lanes.x + lanes.half + 0.3);
  const wall = (x: number, foot: number, out: number) => {
    const quad: [Point, Point, Point, Point] =
      out > 0
        ? [
            [x, foot, z0],
            [x, foot, z1],
            [x, y1, z1],
            [x, y0, z0],
          ]
        : [
            [x, foot, z1],
            [x, foot, z0],
            [x, y0, z0],
            [x, y1, z1],
          ];
    m.face(p.wall, ...quad, z0 - z1, y0 - foot, 0.55, 0.98);
    m.beam(p.pale, [x, y0 - 0.2, z0], [x, y1 - 0.2, z1], 0.3);
    m.beam(p.snow, [x, y0 + 0.2, z0], [x, y1 + 0.2, z1], 0.4, 0.16);
  };
  wall(inner, 9.6, -side);
  wall(outer, ground, side);
  const [l, r] = [inner, outer].sort((a, b) => a - b);
  m.face(
    p.roof,
    [l - 0.2, y0 + 0.1, z0],
    [r + 0.2, y0 + 0.1, z0],
    [r + 0.2, y1 + 0.1, z1],
    [l - 0.2, y1 + 0.1, z1],
    4.4,
    14.2,
    0.86,
    1.04,
  );
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4;
    const z = z0 + (z1 - z0) * t;
    m.local(outer, 0, z, side * quarter, () => {
      m.local(0, 11.2 + 5 * t, 0.03, 0, () => d.lancet(1.35, 2.9, 1));
      m.block(p.pale, -1.7, 6.4 + 2.4 * t, 0.12, 0.44, 21.4 + 4.8 * t, 0.42, 0.56, 1);
    });
  }
}

function drum(d: Details, ground: number) {
  const { m, p } = d;
  const r = tower.outer + 0.5;
  const top = 28.4;
  m.local(0, 0, tower.z, 0, () => {
    const hall = new Hall(m, p);
    const gate = 10.5;
    arc(hall, r, 13.4, top, { from: gate, to: 360 - gate }, true, p.wall, 0.86, 1);
    arc(hall, r, 19.4, top, { from: -gate, to: gate }, true, p.wall, 0.9, 1);
    m.taper(p.wall, ground, 14, r + 0.35, r, 32, 0.52, 0.86);
    for (const [y, out] of [
      [14, 0.36],
      [19.6, 0.3],
      [top - 0.5, 0.42],
    ]) {
      m.taper(p.pale, y, y + 0.42, r + out, r + out, 32);
      m.taper(p.gold, y + 0.42, y + 0.5, r + out + 0.02, r + out - 0.06, 32);
      m.taper(p.snow, y + 0.5, y + 0.58, r + out, r, 32);
    }
    for (let a = 38; a < 326; a += 24) {
      const level = stairLevel(a);
      m.local(...around(r + 0.05, a * degree, level + 1.5), a * degree, () =>
        d.lancet(1.2, 2.8, 1),
      );
      m.local(...around(r + 0.05, a * degree, 24.4), a * degree, () =>
        d.lancet(1.1, 2.4, 1),
      );
      m.local(...around(r + 0.3, a * degree, 6.4), a * degree, () =>
        d.lancet(1.6, 4.6, 0, false),
      );
    }
    spireRoof(d, r + 0.75, top, 13.5, 32, 1, true);
    // Four turrets lean on the drum above the stairs.
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * quarter;
      m.local(...around(r + 1, a), a, () => {
        m.taper(p.moulding, 18.4, 20.4, 0.1, 1.15, 8, 0.7, 1);
        m.taper(p.wall, 20.4, 27.4, 1.15, 1.1, 8, 0.8, 1);
        m.taper(p.gold, 27.3, 27.45, 1.24, 1.24, 8);
        m.local(0, 23.4, 1.07, 0, () => d.lancet(0.6, 1.5, 1));
        spireRoof(d, 1.42, 27.4, 4.6, 8, 0);
      });
    }
  });
}

/** Roofs of the cellar in its own frame. The court around it is level. */
function cellarRoof(p: Palette) {
  const m = new Mason();
  const d = new Details(m, p);
  const ground = -4.35;
  const top = 4.9;
  const lane: Range = [vault.lane[0] - 0.2, vault.lane[1] + 0.4];
  const [north, south] = [vault.z[0] - 0.4, vault.z[1] + 0.4];
  const west = vault.x[0] - 0.4;
  const low = 2.7;
  const walls: [number, number, number, number, number, number][] = [
    // x, z, yaw, length, eaves, bays
    [(west + lane[0]) / 2, south, 0, lane[0] - west, low, 4],
    [(west + lane[0]) / 2, north, Math.PI, lane[0] - west, low, 4],
    [west, (north + south) / 2, -quarter, south - north, low, 4],
    [(lane[0] + lane[1]) / 2, south, 0, lane[1] - lane[0], top, 1],
    [lane[1], (3.6 + south) / 2, quarter, south - 3.6, top, 4],
    [lane[0], (3.6 + south) / 2, -quarter, south - 3.6, top, 4],
  ];
  for (const [x, z, yaw, length, eaves, bays] of walls) {
    m.local(x, 0, z, yaw, () => facade(d, length, ground, eaves, [], bays));
  }
  m.local((west + lane[0]) / 2, low, (north + south) / 2, 0, () =>
    hipped(d, (lane[0] - west) / 2, (south - north) / 2 + 0.3, 2.6, 0x4b3b74),
  );
  m.local((lane[0] + lane[1]) / 2, top, (3.6 + south) / 2, 0, () =>
    hipped(d, (lane[1] - lane[0]) / 2 + 0.25, (south - 3.6) / 2 + 0.2, 2.4),
  );
  for (const [x, z] of [
    [-25, 8],
    [-20.5, 13.4],
  ]) {
    m.local(x, low + 0.6, z, 0, () => {
      m.taper(p.wall, 0, 3.4, 0.62, 0.52, 8, 0.7, 1);
      m.taper(p.gold, 3.4, 3.5, 0.6, 0.6, 8);
      m.taper(p.iron, 3.5, 4, 0.34, 0.26, 8, 1, 1, true);
    });
  }
  return m.finish("Exterior");
}

const signs: Record<string, [string, string?, string?]> = {
  signGarden: ["Сад светлячков"],
  signStars: ["Башня звёзд"],
  signWinds: ["Башня ветров"],
  signCharms: ["Чары"],
  signHerbology: ["Травология"],
  signUp: ["На четвёртый этаж"],
  signThird: ["На третий этаж"],
  signChange: ["Превращения"],
  signDefence: ["Защита от тёмных сил"],
  signOracle: ["Башня прорицания"],
  signCellar: ["Подвал · Зельеварение"],
  signWing: ["Западное крыло"],
  signPotions: ["Зельеварение"],
};

export async function summit() {
  const seed = new Mason();
  const p = makePaints(() => seed.random());
  const pack = new Pack();
  await pack.model("atrium", thirdFloor(p).finish("Hall"));
  await pack.model("aurora", fourthFloor(p).finish("Hall"));
  const z: Range = [-50.9, -45.7];
  await pack.model(
    "nook0",
    nook(p, [-16.4, -11.1], z, 10, "east", atriumHall.niche, 0).finish("Nook"),
  );
  await pack.model(
    "nook1",
    nook(p, [11.1, 16.4], z, 10, "west", atriumHall.niche, 1).finish("Nook"),
  );
  const north: Range = [-87.5, -82];
  await pack.model(
    "nook2",
    nook(p, [-13.9, -9.7], north, 15, "south", -aurora.niche, 2).finish("Nook"),
  );
  await pack.model(
    "nook3",
    nook(p, [9.7, 13.9], north, 15, "south", aurora.niche, 3).finish("Nook"),
  );
  await pack.model("spiral", spiral(p).finish("Tower"));
  await pack.model("transfiguration", studyRoom(p, -1).finish("Room"));
  await pack.model("defence", studyRoom(p, 1).finish("Room"));
  await pack.model("divination", roundRoom(p).finish("Room"));
  await pack.model("cellar", lab(p).finish("Cellar"));
  for (const [name, text] of Object.entries(signs)) {
    await pack.model(name, signboard(p, text, 2.7));
  }
  await frames(pack);
  await island(pack, "exterior", outside(p));
  await island(pack, "cellarRoof", cellarRoof(p));
  await pack.write("summit");
}

// The gilded arches of the first two floors stay. The upper ones belonged
// to the narrow corridor.
async function frames(pack: Pack) {
  Object.assign(globalThis, { keepAcademy: true });
  const model = gallery();
  delete globalThis.keepAcademy;
  model.update(0, 0);
  const hall = model.root.children[0];
  for (const child of [...hall.children]) {
    if (child.name) {
      child.removeFromParent();
    }
  }
  await pack.model("exits", clipped(hall as T.Object3D, { min: -joint.start }), {
    merge: true,
  });
}
