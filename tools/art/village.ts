// Homes, furniture and street scenery of the pearl village. Doors open
// towards +Z and the floor is 6 cm above the origin, as in the tea room.
// Placement, collisions and markers live in game/depths/homes/*.tscn.
import {
  type Finish,
  Shape,
  type Tint,
  type Vec,
  Archive,
  Model,
  TAU,
  ball,
  blend,
  block,
  clamp,
  dice,
  disc,
  drum,
  ease,
  lathe,
  mix,
  ring,
  sheet,
  slab,
  spline,
  star,
  tube,
} from "./sculpt";
import { villagers } from "./villagers";

const GOLD: Finish = { gold: 0.56 };
const BRASS = "ffc662";
const PANE = "ffe6ae";
const GLOW: Finish = { light: 1.22 };
const WOOD = "8a5638";
const DARK = "5b3429";
const CREAM = "fff1dc";
const FLOOR = 0.06;

/** Door openings share one width, so the same camera path fits each home. */
const DOOR = { half: 1.5, tall: 3.35 };

const pack = new Archive();
const build = (name: string, draw: (m: Model) => void) => {
  const m = new Model();
  draw(m);
  return pack.model(name, m);
};

/** The point on a wall seen from the middle at this bearing. Zero is the door. */
const polar = (angle: number, r: number, y = 0): Vec => [
  r * Math.sin(angle),
  y,
  r * Math.cos(angle),
];

function archway(half: number, tall: number, steps = 14): [number, number][] {
  const out: [number, number][] = [[-half, 0]];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI * (1 - i / steps);
    out.push([half * Math.cos(a), tall - half + half * Math.sin(a)]);
  }
  out.push([half, 0]);
  return out;
}

function insideDoor([x, y, z]: Vec, spare = 0.2) {
  const half = DOOR.half + spare;
  const top =
    DOOR.tall - DOOR.half + Math.sqrt(Math.max(0, half * half - x * x));
  return z > 0 && Math.abs(x) < half && y < top;
}

/** A thick collar hides the cut edge of both shells around the door. */
function porch(
  m: Model,
  near: number,
  far: number,
  tint: Tint,
  trim: string,
  finish: Finish = {},
) {
  const inner = archway(DOOR.half, DOOR.tall);
  const outer = archway(DOOR.half + 0.36, DOOR.tall + 0.36);
  const last = inner.length - 1;
  const strip = (
    a: [number, number][],
    za: number,
    b: [number, number][],
    zb: number,
  ) =>
    sheet(
      (u, v) => {
        const i = Math.round(u * last);
        const [p, q] = [a[i], b[i]];
        return [mix(p[0], q[0], v), mix(p[1], q[1], v), mix(za, zb, v)];
      },
      last,
      1,
      32,
    );
  m.add(strip(inner, near, inner, far), tint, finish);
  m.add(strip(outer, near, outer, far).flip(), tint, finish);
  m.add(strip(inner, far, outer, far), tint, finish);
  m.add(strip(inner, near, outer, near).flip(), tint, finish);
  const rim = (z: number, r: number, path: [number, number][]) =>
    tube(
      path.map(([x, y]) => [x, y, z] as Vec),
      r,
      9,
    );
  m.add(
    rim(far + 0.02, 0.085, archway(DOOR.half + 0.18, DOOR.tall + 0.18)),
    trim,
    GOLD,
  );
  m.add(
    rim(near - 0.02, 0.06, archway(DOOR.half + 0.18, DOOR.tall + 0.18)),
    trim,
    GOLD,
  );
}

/** Extra rows keep a cut next to the arch hidden behind the collar. */
function dense(profile: [number, number][], step = 0.16) {
  const out: [number, number][] = [profile[0]];
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = [profile[i - 1], profile[i]];
    const n = Math.max(
      1,
      Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step),
    );
    for (let j = 1; j <= n; j++)
      out.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]);
  }
  return out;
}

function facing(shape: Shape, angle: number, r: number, y: number, tilt = 0) {
  const [x, , z] = polar(angle, r);
  return shape.turn(-tilt, 0, 0).turn(0, angle, 0).move(x, y, z);
}

function porthole(
  m: Model,
  angle: number,
  y: number,
  r: number,
  size: number,
  frame: string,
  inward = false,
  tilt = 0,
) {
  const yaw = inward ? angle + Math.PI : angle;
  const [x, , z] = polar(angle, r);
  const put = (shape: Shape, tint: string, finish: Finish) =>
    m.add(
      shape
        .turn(inward ? tilt : -tilt, 0, 0)
        .turn(0, yaw, 0)
        .move(x, y, z),
      tint,
      finish,
    );
  put(slab(disc(size, 24), 0.08), PANE, GLOW);
  put(ring(size * 1.04, size * 0.13, 28, 8), frame, GOLD);
  for (const turn of [0, Math.PI / 2]) {
    put(
      block(size * 2, size * 0.09, 0.05, 0.01)
        .turn(0, 0, turn)
        .move(0, 0, 0.06),
      frame,
      GOLD,
    );
  }
}

type Room = {
  profile: [number, number][];
  wall: Tint;
  skirt: string;
  grout: string;
  floor: (m: Model, r: number) => void;
  ribs?: { count: number; tint: string; finish?: Finish };
  windows?: number[];
  frame?: string;
};

/** The lining of a round room, seen from inside only. */
function lining(m: Model, room: Room) {
  const r = room.profile[0][0];
  m.add(
    lathe(dense(room.profile, 0.3), 72, 50)
      .flip()
      .keep((p) => !insideDoor(p)),
    room.wall,
    { rough: 0.8 },
  );
  const skirt = lathe(
    [
      [r - 0.09, 0],
      [r - 0.09, 0.3],
      [r - 0.02, 0.36],
    ],
    72,
    30,
  ).flip();
  m.add(
    skirt.keep((p) => !insideDoor(p)),
    room.skirt,
  );
  m.add(
    sheet((u, v) => polar(u * TAU, r * v * 1.03, FLOOR - 0.003), 48, 1).flip(),
    room.grout,
    { rough: 0.8 },
  );
  room.floor(m, r * 1.02);
  // A tongue of floor reaches through the doorway to the lane.
  m.add(
    block(DOOR.half * 2, 0.05, 1.7, 0.01).move(0, FLOOR - 0.024, r + 0.55),
    room.skirt,
  );
  if (room.ribs) {
    const { count, tint, finish } = room.ribs;
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) / count) * TAU;
      if (Math.abs(Math.sin(a) * r) < DOOR.half + 0.45 && Math.cos(a) > 0)
        continue;
      let line = dense(room.profile, 0.24);
      for (let k = 0; k < 3; k++)
        line = line.map(
          (p, j) =>
            (j && j < line.length - 1
              ? [0, 1].map(
                  (n) => (line[j - 1][n] + p[n] * 2 + line[j + 1][n]) / 4,
                )
              : p) as [number, number],
        );
      const path = line.map(([d, y]) => polar(a, Math.max(0.05, d - 0.05), y));
      m.add(tube(path, 0.075, 8), tint, finish ?? {});
    }
  }
  for (const a of room.windows ?? [])
    porthole(m, a, 2.05, r - 0.06, 0.52, room.frame ?? BRASS, true);
}

/** A floor piece owns its four corners, so the seams stay crisp. */
type Paver = { at: [Vec, Vec, Vec, Vec]; tint: number };

function pave(m: Model, pavers: Paver[], tints: string[], finish: Finish) {
  tints.forEach((tint, k) => {
    const mine = pavers.filter((one) => one.tint % tints.length === k);
    const faces = mine.flatMap(
      (_, i) =>
        [
          [i * 4, i * 4 + 1, i * 4 + 2],
          [i * 4, i * 4 + 2, i * 4 + 3],
        ] as Vec[],
    );
    m.add(
      new Shape(
        mine.flatMap((one) => one.at),
        faces,
        10,
      ),
      tint,
      finish,
    );
  });
}

/** Planks along X with staggered joints, cut by the outline of the wall. */
function boards(
  m: Model,
  long: number,
  half: (x: number) => number,
  tints: string[],
  width = 0.42,
) {
  const wide = half(0);
  const top = FLOOR + 0.004;
  const reach = (z: number) => {
    let x = long;
    while (x > 0 && half(x) < Math.abs(z)) x -= 0.02;
    return x;
  };
  const pavers: Paver[] = [];
  for (let j = 0; j * width < wide * 2; j++) {
    const near = -wide + j * width;
    const far = Math.min(wide, near + width) - 0.016;
    const [a, b] = [reach(near), reach(far)];
    for (let i = 0; ; i++) {
      const x = -long - (j % 3) * 0.7 + i * 2.1;
      if (x >= Math.max(a, b)) break;
      const end = x + 2.1 - 0.018;
      if (end <= -Math.max(a, b)) continue;
      const cut = (at: number, limit: number) => clamp(at, -limit, limit);
      pavers.push({
        at: [
          [cut(x, a), top, near],
          [cut(x, b), top, far],
          [cut(end, b), top, far],
          [cut(end, a), top, near],
        ],
        tint: j * 2 + i,
      });
    }
  }
  pave(m, pavers, tints, { rough: 0.62 });
}

/** Rings of tiles around the middle of a round room. */
function tiles(
  m: Model,
  r: number,
  rings: number,
  tints: string[],
  finish: Finish = { rough: 0.55 },
) {
  const pavers: Paver[] = [];
  const top = FLOOR + 0.004;
  const step = r / rings;
  for (let k = 0; k < rings; k++) {
    const count = Math.max(
      6,
      Math.round((TAU * (k + 0.5) * step) / (step * 1.35) / 2) * 2,
    );
    for (let i = 0; i < count; i++) {
      const [a, b] = [i / count, (i + 1) / count].map(
        (v) => (v + (k % 2) * (0.5 / count)) * TAU,
      );
      const seam = 0.012 / Math.max(0.2, (k + 0.5) * step);
      const [near, far] = [k * step, (k + 1) * step - 0.022];
      for (let j = 0; j < 3; j++) {
        const [c, d] = [j / 3, (j + 1) / 3].map((v) => mix(a + seam, b, v));
        pavers.push({
          at: [
            polar(c, near, top),
            polar(c, far, top),
            polar(d, far, top),
            polar(d, near, top),
          ],
          tint: i + k,
        });
      }
    }
  }
  pave(m, pavers, tints, finish);
}

function rug(
  m: Model,
  r: number,
  main: string,
  edge: string,
  mark: string,
  tips = 8,
) {
  const lay = (shape: Shape, y: number) =>
    shape.turn(-Math.PI / 2, 0, 0).move(0, FLOOR + y, 0);
  m.add(lay(slab(disc(r, 44), 0.02), 0.012), edge, { rough: 0.95 });
  m.add(lay(slab(disc(r * 0.91, 44), 0.02), 0.02), main, { rough: 0.95 });
  m.add(lay(slab(star(tips, r * 0.74, r * 0.4), 0.02), 0.028), mark, {
    rough: 0.95,
  });
  m.add(lay(slab(disc(r * 0.27, 28), 0.02), 0.036), edge, { rough: 0.95 });
}

function cup(m: Model, at: Vec, tint: string, tea = "a4562f", k = 1) {
  const [x, y, z] = at;
  m.add(
    lathe(
      [
        [0, 0],
        [0.05, 0],
        [0.06, 0.02],
        [0.085, 0.09],
        [0.09, 0.13],
        [0.078, 0.13],
        [0.07, 0.09],
        [0, 0.085],
      ],
      16,
    )
      .size(k)
      .move(x, y, z),
    tint,
    { rough: 0.3 },
  );
  m.add(
    slab(disc(0.077, 14), 0.01)
      .turn(-Math.PI / 2, 0, 0)
      .size(k)
      .move(x, y + 0.11 * k, z),
    tea,
    { rough: 0.2 },
  );
  m.add(
    ring(0.035, 0.011, 12, 6)
      .size(k)
      .move(x + 0.105 * k, y + 0.07 * k, z),
    tint,
    { rough: 0.3 },
  );
}

function bottle(m: Model, at: Vec, tint: string, tall = 0.4, letter = true) {
  const k = tall / 0.4;
  const [x, y, z] = at;
  const glass = lathe(
    [
      [0, 0],
      [0.075, 0],
      [0.085, 0.03],
      [0.085, 0.2],
      [0.035, 0.29],
      [0.033, 0.36],
      [0.042, 0.37],
      [0.042, 0.4],
      [0, 0.4],
    ],
    14,
  );
  m.add(glass.size(k).move(x, y, z), tint, { rough: 0.18, glow: [tint, 0.25] });
  m.add(
    drum(0.028, 0.028, 0.06, 8)
      .size(k)
      .move(x, y + 0.385 * k, z),
    "c98f5a",
  );
  if (letter)
    m.add(
      drum(0.03, 0.03, 0.2, 8)
        .size(k)
        .move(x, y + 0.02, z + 0.062 * k),
      CREAM,
    );
}

function stool(m: Model, at: Vec, seat: string, leg: string, tall = 0.5) {
  const [x, y, z] = at;
  m.add(
    lathe(
      [
        [0.17, 0],
        [0.12, 0.05],
        [0.07, tall * 0.5],
        [0.11, tall * 0.86],
        [0.2, tall * 0.92],
      ],
      14,
    ).move(x, y, z),
    leg,
  );
  m.add(
    lathe(
      [
        [0, 0],
        [0.24, 0],
        [0.29, 0.05],
        [0.26, 0.11],
        [0, 0.14],
      ],
      18,
      60,
    ).move(x, y + tall * 0.9, z),
    seat,
    { rough: 0.9 },
  );
}

function table(m: Model, r: number, tall: number, top: string, leg: string) {
  m.add(
    lathe(
      [
        [0, FLOOR],
        [r * 0.55, FLOOR],
        [r * 0.5, 0.13],
        [0.14, 0.2],
        [0.1, tall * 0.5],
        [0.16, tall - 0.12],
        [r * 0.6, tall - 0.06],
      ],
      20,
    ),
    leg,
  );
  m.add(
    lathe(
      [
        [0, 0],
        [r * 0.96, 0],
        [r, 0.03],
        [r, 0.07],
        [r * 0.95, 0.09],
        [0, 0.09],
      ],
      32,
    ).move(0, tall - 0.07, 0),
    top,
    { rough: 0.5 },
  );
  m.add(
    ring(r, 0.024, 36, 6)
      .turn(Math.PI / 2, 0, 0)
      .move(0, tall - 0.02, 0),
    BRASS,
    GOLD,
  );
}

function jelly(m: Model, at: Vec, tint: string, k = 1) {
  const [x, y, z] = at;
  const cap = sheet(
    (u, v) => {
      const a = u * TAU;
      const b = (v * Math.PI) / 2;
      const r = 0.2 * Math.cos(b) * (1 + 0.05 * Math.cos(a * 8) * (1 - v));
      return [-r * Math.sin(a), 0.17 * Math.sin(b), -r * Math.cos(a)];
    },
    32,
    8,
  ).size(k);
  m.add(cap.move(x, y, z), tint, { light: 1.12, style: "both" });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const path = [0, 1, 2, 3, 4].map(
      (j) =>
        [
          x + k * (0.13 + 0.025 * Math.sin(j * 2 + i)) * Math.sin(a),
          y - k * j * 0.085,
          z + k * 0.13 * Math.cos(a + j * 0.12),
        ] as Vec,
    );
    m.add(
      tube(path, (t) => k * 0.016 * (1 - 0.7 * t), 6),
      blend(tint, "ffffff", 0.35),
      { light: 1 },
    );
  }
}

function coral(m: Model, at: Vec, tint: string, k: number, seed: number) {
  const roll = dice(seed);
  const [x, y, z] = at;
  const grow = (
    from: Vec,
    dir: Vec,
    length: number,
    r: number,
    depth: number,
  ) => {
    const end = from.map((v, i) => v + dir[i] * length) as Vec;
    const mid = from.map(
      (v, i) =>
        v + dir[i] * length * 0.5 + (i === 1 ? 0 : roll(-0.04, 0.04) * k),
    ) as Vec;
    m.add(
      tube(spline([from, mid, end], 3), (t) => r * (1 - 0.32 * t), 7),
      (p) =>
        blend(tint, "ffffff", ease(y + 0.35 * k, y + 1.1 * k, p[1]) * 0.45),
      { rough: 0.6 },
    );
    if (!depth) {
      m.add(ball(r * 0.9, 8, 6).move(...end), blend(tint, "ffffff", 0.6), {
        rough: 0.6,
      });
      return;
    }
    for (let i = 0; i < 2 + (depth > 1 ? 1 : 0); i++) {
      const a = roll(0, TAU);
      const tilt = roll(0.35, 0.8);
      const next: Vec = [
        dir[0] * 0.4 + Math.sin(a) * tilt,
        0.85,
        dir[2] * 0.4 + Math.cos(a) * tilt,
      ];
      const l = Math.hypot(...next);
      grow(
        end,
        next.map((v) => v / l) as Vec,
        length * 0.72,
        r * 0.68,
        depth - 1,
      );
    }
  };
  grow([x, y, z], [0, 1, 0], 0.36 * k, 0.075 * k, 2);
}

function kelp(
  m: Model,
  at: Vec,
  tall: number,
  tint: string,
  seed: number,
  count = 5,
) {
  const roll = dice(seed);
  for (let i = 0; i < count; i++) {
    const x = at[0] + roll(-0.16, 0.16);
    const z = at[2] + roll(-0.16, 0.16);
    const lean = roll(-0.35, 0.35);
    const h = tall * roll(0.6, 1);
    const wide = roll(0.05, 0.085);
    const yaw = roll(0, Math.PI);
    const leaf = sheet(
      (u, v) => {
        const w =
          wide * Math.sin(Math.PI * clamp(v * 0.92 + 0.06)) * (u - 0.5) * 2;
        return [w + lean * v * v, h * v, 0.09 * Math.sin(v * 7 + i)];
      },
      2,
      9,
      80,
    )
      .turn(0, yaw, 0)
      .move(x, at[1], z);
    m.add(leaf, (p) => blend(tint, "d9ff9a", clamp((p[1] - at[1]) / h) * 0.5), {
      style: "both",
      rough: 0.6,
    });
  }
}

function sign(
  m: Model,
  tint: string,
  edge: string,
  picture: (m: Model) => void,
) {
  m.add(
    tube(
      spline(
        [
          [0, 1.0, 0],
          [0, 1.12, 0.12],
          [0, 1.1, 0.72],
          [0, 1.0, 0.82],
        ],
        6,
      ),
      0.032,
      8,
    ),
    BRASS,
    GOLD,
  );
  for (const z of [0.3, 0.68])
    m.add(
      tube(
        [
          [0, 1.1, z],
          [0, 0.93, z],
        ],
        0.012,
        6,
      ),
      BRASS,
      GOLD,
    );
  const face = slab(disc(0.42, 30), 0.07, 0.07)
    .size(0.92, 1, 1)
    .turn(0, Math.PI / 2, 0)
    .move(0, 0.55, 0.49);
  m.add(face, tint, { rough: 0.6 });
  m.add(
    ring(0.405, 0.032, 34, 8)
      .size(0.92, 1, 1)
      .turn(0, Math.PI / 2, 0)
      .move(0, 0.55, 0.49),
    edge,
    GOLD,
  );
  picture(m);
}

/** Raised artwork on both faces of a hanging sign. */
function badge(m: Model, shape: Shape, tint: Tint, finish: Finish = {}) {
  for (const side of [-1, 1]) {
    const part = shape.copy().move(0, 0, 0.05);
    m.add(
      part.turn(0, (side * Math.PI) / 2, 0).move(0, 0.55, 0.49),
      tint,
      finish,
    );
  }
}

// ---------------------------------------------------------------- homes

function snail() {
  const tall = 7.7;
  const swirl = (u: number, y: number) =>
    3.6 * Math.pow(clamp(y / tall), 0.72) + u;
  const outline = (y: number) =>
    4.95 * Math.pow(clamp(1 - Math.pow(y / tall, 2.1)), 0.62) + 0.02;
  build("snail", (m) => {
    const whorl = (a: number, y: number) =>
      Math.pow(Math.abs(Math.sin(Math.PI * swirl(a / TAU, y))), 0.62);
    const shell = sheet(
      (u, v) => {
        const y = tall * v;
        const r = outline(y) * (0.9 + 0.14 * whorl(u * TAU, y));
        const lean = 0.5 * ease(0.45, 1, v);
        return [-r * Math.sin(u * TAU) + lean, y, -r * Math.cos(u * TAU)];
      },
      96,
      60,
      55,
    ).keep((p) => !insideDoor(p, 0.22));
    m.add(
      shell,
      (p) => {
        const a = Math.atan2(-p[0], -p[2]);
        const s = Math.abs(
          Math.sin(Math.PI * swirl(((a + TAU) % TAU) / TAU, p[1])),
        );
        const band = Math.sin(p[1] * 2.2 + a * 5) * 0.5 + 0.5;
        return blend(
          blend("e8607a", "ffb48f", s),
          "fff0d8",
          band * band * s * 0.55,
        );
      },
      { rough: 0.35 },
    );
    porch(m, 3.7, 5.15, "ffd9b8", BRASS, { rough: 0.4 });
    for (const a of [1.05, -1.05, 2.2, -2.2])
      porthole(m, a, 2.1, outline(2.1) * 1.0, 0.54, BRASS, false, 0.12);
    m.add(ball(0.24, 16, 12).move(0.5, tall + 0.1, 0), "fff6ea", {
      rough: 0.2,
      glow: ["ffe0b0", 0.8],
    });
    for (const [a, r, k, tint] of [
      [0.62, 5.35, 1.0, "ff7a6b"],
      [-0.6, 5.4, 0.8, "8f6ae0"],
      [1.6, 5.2, 0.9, "ffb347"],
      [-1.9, 5.2, 1.1, "ff6fa8"],
    ] as const) {
      const [x, , z] = polar(a, r);
      coral(m, [x, 0, z], tint, k * 1.9, Math.round(r * 100 + a * 10));
    }
  });
  build("snail_room", (m) => {
    lining(m, {
      profile: [
        [4.3, 0],
        [4.34, 1.4],
        [4.28, 3.0],
        [3.95, 3.75],
        [2.9, 4.4],
        [1.4, 4.78],
        [0.02, 4.9],
      ],
      wall: (p) =>
        p[1] < 1.12
          ? "f7a98d"
          : p[1] < 1.4
            ? "fff0d8"
            : blend("ffe0c6", "ffb9a8", ease(2.4, 4.7, p[1])),
      skirt: "a8475f",
      grout: "a8693f",
      floor: (m, r) =>
        boards(
          m,
          r,
          (x) => Math.sqrt(Math.max(0, r * r - x * x)),
          ["e9b58c", "e0a97e", "edbf98", "dda277"],
          0.46,
        ),
      ribs: { count: 10, tint: "f08d86" },
      windows: [1.05, -1.05, 2.2, -2.2],
    });
    rug(m, 1.55, "ff9fb0", "a8475f", "ffe9b8", 6);
    // Children's drawings share the wall with the family pearls.
    [
      [0.72, "7fd6ff"],
      [-2.75, "ffd36a"],
      [-0.72, "b79bff"],
    ].forEach(([angle, tint], i) => {
      const a = angle as number;
      m.add(
        facing(block(0.62, 0.48, 0.03, 0.01).turn(0, Math.PI, 0), a, 4.18, 2.2),
        CREAM,
      );
      m.add(
        facing(
          slab(star(i ? 5 : 3, 0.16, 0.08), 0.03).turn(0, Math.PI, 0),
          a,
          4.14,
          2.2,
        ),
        tint as string,
      );
      m.add(
        facing(ring(0.12, 0.014, 18, 6).move(0.17, 0.09, 0), a, 4.14, 2.2),
        "ff7a6b",
      );
    });
  });
  build("snail_beds", (m) => {
    // Two open shells face the room with a night lamp in between.
    for (const [x, tint, quilt] of [
      [-0.72, "ffc3d8", "ff8fb8"],
      [0.72, "bfeecb", "54b98a"],
    ] as const) {
      const bowl = sheet(
        (u, v) => {
          const a = u * TAU;
          const r = v * (1 + 0.05 * Math.cos(a * 11) * v);
          return [
            x + 0.6 * r * Math.cos(a),
            0.2 + 0.36 * v * v * v,
            0.1 + 0.88 * r * Math.sin(a),
          ];
        },
        44,
        8,
      ).flip();
      m.add(bowl, tint, { style: "both", rough: 0.4 });
      const back = sheet(
        (u, v) => {
          const a = mix(0.12, Math.PI - 0.12, u);
          const r = v * (0.94 + 0.06 * Math.abs(Math.cos(a * 6)));
          return [
            x + 0.68 * r * Math.cos(a),
            0.34 + 1.05 * r * Math.sin(a),
            -0.66 - 0.2 * Math.sin(v * Math.PI),
          ];
        },
        48,
        7,
      );
      m.add(
        back,
        (p) =>
          Math.abs(Math.cos(Math.atan2(p[1] - 0.34, p[0] - x) * 6)) < 0.28
            ? CREAM
            : tint,
        { style: "both", rough: 0.4 },
      );
      m.add(ball(1, 22, 10).size(0.5, 0.17, 0.62).move(x, 0.42, 0.24), quilt, {
        rough: 0.95,
      });
      m.add(ball(1, 16, 8).size(0.32, 0.12, 0.2).move(x, 0.52, -0.42), CREAM, {
        rough: 0.95,
      });
      for (const side of [-1, 1])
        m.add(ball(0.09, 10, 8).move(x + side * 0.42, 0.12, 0.5), BRASS, GOLD);
    }
    m.add(
      lathe(
        [
          [0.17, FLOOR],
          [0.05, 0.14],
          [0.04, 0.72],
          [0.12, 0.78],
        ],
        14,
      ).move(0, 0, -0.5),
      BRASS,
      GOLD,
    );
    m.add(ball(0.15, 16, 10).move(0, 0.92, -0.5), "ffe0a0", { light: 1.3 });
  });
  build("snail_kitchen", (m) => {
    // Warm water rises from a vent, so the soup needs no flame.
    m.add(
      lathe(
        [
          [0.62, 0],
          [0.7, 0.12],
          [0.62, 0.5],
          [0.52, 0.82],
          [0.44, 0.9],
          [0.36, 0.86],
          [0, 0.8],
        ],
        22,
      ),
      "7f5a78",
      { rough: 0.7 },
    );
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      m.add(
        ball(0.12, 9, 7)
          .size(1.2, 0.8, 1)
          .move(
            0.6 * Math.sin(a),
            0.32 + 0.1 * Math.sin(i * 2),
            0.6 * Math.cos(a),
          ),
        "9d7391",
      );
      m.add(
        slab(disc(0.09, 12), 0.05).move(
          0.59 * Math.sin(a),
          0.55,
          0.59 * Math.cos(a),
        ),
        "ffb65e",
        { light: 1.05 },
      );
    }
    m.add(
      lathe(
        [
          [0, 0.9],
          [0.34, 0.92],
          [0.46, 1.08],
          [0.44, 1.3],
          [0.5, 1.33],
          [0.5, 1.37],
          [0.4, 1.36],
          [0.38, 1.2],
          [0, 1.18],
        ],
        24,
      ),
      "4b8fa8",
      { gold: 0.2 },
    );
    m.add(
      slab(disc(0.4, 22), 0.02)
        .turn(-Math.PI / 2, 0, 0)
        .move(0, 1.29, 0),
      "ffcf7a",
      { rough: 0.3 },
    );
    m.add(
      tube(
        [
          [0.1, 1.28, 0],
          [0.26, 1.72, -0.06],
        ],
        0.022,
        7,
      ),
      WOOD,
    );
    for (const [x, tint] of [
      [-0.12, "ff7a6b"],
      [0.09, "8fdc7a"],
      [-0.02, "ffffff"],
    ] as const)
      m.add(ball(0.05, 8, 6).move(x, 1.3, 0.12 - x), tint);
    // Pans hang above in order of height.
    m.add(
      tube(
        [
          [-0.75, 2.45, -0.3],
          [0.75, 2.45, -0.3],
        ],
        0.025,
        7,
      ),
      BRASS,
      GOLD,
    );
    for (const [i, r] of [0.17, 0.13, 0.1, 0.08].entries()) {
      const x = -0.52 + i * 0.34;
      m.add(
        tube(
          [
            [x, 2.45, -0.3],
            [x, 2.12, -0.3],
          ],
          0.014,
          6,
        ),
        "d9843f",
        GOLD,
      );
      m.add(
        lathe(
          [
            [0, 0],
            [r * 0.9, 0],
            [r, 0.07],
            [r * 0.93, 0.07],
            [r * 0.84, 0.02],
            [0, 0.02],
          ],
          18,
        )
          .turn(Math.PI / 2, 0, 0)
          .move(x, 2.12 - r, -0.3),
        "d9843f",
        GOLD,
      );
    }
  });
  build("snail_table", (m) => {
    table(m, 0.78, 0.74, "ffe3bd", "c9697a");
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      const [x, , z] = polar(a, 0.52);
      m.add(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.15, 0.03],
            [0.1, 0.022],
            [0, 0.02],
          ],
          16,
        ).move(x, 0.76, z),
        ["7fd6ff", "ff9fb0", "b7e06a", "ffd36a"][i],
      );
      cup(m, [...polar(a + 0.35, 0.6, 0.76)] as Vec, CREAM, "ffb35e", 0.8);
      const [sx, , sz] = polar(a, 1.12);
      stool(
        m,
        [sx, FLOOR, sz],
        ["ff9fb0", "7fd6ff", "ffd36a", "b7e06a"][i],
        "c9697a",
        i % 2 ? 0.34 : 0.48,
      );
    }
    m.add(
      lathe(
        [
          [0, 0],
          [0.13, 0],
          [0.18, 0.1],
          [0.16, 0.11],
          [0.11, 0.03],
          [0, 0.03],
        ],
        18,
      ).move(0, 0.76, 0),
      BRASS,
      GOLD,
    );
    for (let i = 0; i < 6; i++)
      m.add(
        ball(0.055, 9, 7)
          .size(1, 0.8, 1)
          .move(
            0.07 * Math.sin(i * 2.4),
            0.83 + 0.025 * (i % 3),
            0.07 * Math.cos(i * 2.4),
          ),
        ["ff7a6b", "8f6ae0", "ffcf4f"][i % 3],
      );
  });
  build("snail_toys", (m) => {
    m.add(block(0.92, 0.44, 0.56, 0.05).move(0, 0.28, 0), "4fb6b0");
    m.add(block(0.96, 0.07, 0.6, 0.03).move(0, 0.52, 0), BRASS, GOLD);
    for (const x of [-0.3, 0, 0.3])
      m.add(slab(star(5, 0.1, 0.045), 0.03, 0.1).move(x, 0.27, 0.29), "ffe08a");
    m.add(ball(0.17, 18, 12).move(-0.24, 0.68, 0.05), (p) =>
      Math.sin(Math.atan2(p[2] - 0.05, p[0] + 0.24) * 3) > 0
        ? "ff6f6f"
        : "fff6ea",
    );
    // A toy caravel leans out of the chest.
    m.add(
      ball(0.2, 14, 8).size(1.25, 0.55, 0.6).move(0.24, 0.62, 0.02),
      "c98147",
    );
    m.add(
      tube(
        [
          [0.24, 0.62, 0.02],
          [0.27, 1.05, 0.02],
        ],
        0.014,
        6,
      ),
      DARK,
    );
    m.add(
      slab(
        [
          [0, 0],
          [0.24, 0.05],
          [0, 0.32],
        ],
        0.014,
      ).move(0.27, 0.72, 0.03),
      CREAM,
    );
    // The rocking horse has fins, naturally.
    const body = spline(
      [
        [1.15, 1.2, -0.1],
        [1.13, 0.98, 0.02],
        [1.16, 0.7, 0.02],
        [1.14, 0.42, 0.1],
        [1.15, 0.26, -0.02],
      ],
      6,
    );
    m.add(
      tube(
        body,
        (t) => 0.075 + 0.085 * Math.sin(Math.PI * clamp(t * 0.95 + 0.02)),
        14,
      ),
      "ff9a6b",
    );
    m.add(ball(0.14, 14, 10).move(1.15, 1.25, -0.1), "ff9a6b");
    m.add(
      tube(
        [
          [1.15, 1.23, -0.2],
          [1.15, 1.18, -0.38],
        ],
        0.05,
        10,
      ),
      CREAM,
    );
    for (const side of [-1, 1]) {
      m.add(ball(0.028, 8, 6).move(1.15 + side * 0.105, 1.29, -0.19), "2a2045");
      const runner = spline(
        [
          [1.15 + side * 0.18, 0.2, -0.55],
          [1.15 + side * 0.18, 0.085, -0.2],
          [1.15 + side * 0.18, 0.085, 0.2],
          [1.15 + side * 0.18, 0.2, 0.55],
        ],
        5,
      );
      m.add(tube(runner, 0.032, 7), "4fb6b0");
      m.add(
        tube(
          [
            [1.15 + side * 0.18, 0.1, 0],
            [1.15, 0.4, 0.04],
          ],
          0.026,
          7,
        ),
        "4fb6b0",
      );
    }
    m.add(
      tube(
        [
          [0.92, 1.02, -0.05],
          [1.38, 1.02, -0.05],
        ],
        0.022,
        7,
      ),
      BRASS,
      GOLD,
    );
  });
  build("snail_mobile", (m) => {
    m.add(
      tube(
        [
          [0, 0.95, 0],
          [0, 0, 0],
        ],
        0.012,
        6,
      ),
      BRASS,
      GOLD,
    );
    m.add(ring(0.55, 0.018, 30, 6).turn(Math.PI / 2, 0, 0), BRASS, GOLD);
    for (let i = 0; i < 6; i++) {
      const [x, , z] = polar((i / 6) * TAU, 0.55);
      const drop = 0.28 + 0.12 * (i % 3);
      m.add(
        tube(
          [
            [x, 0, z],
            [x, -drop, z],
          ],
          0.007,
          5,
        ),
        CREAM,
      );
      if (i % 2)
        jelly(
          m,
          [x, -drop - 0.12, z],
          ["ffd1f0", "bff4ff", "ffe6a8"][i >> 1],
          0.62,
        );
      else
        m.add(
          slab(star(5, 0.12, 0.055), 0.04, 0.12)
            .turn(0, i, 0)
            .move(x, -drop - 0.1, z),
          "ffd76a",
          { light: 1.2 },
        );
    }
  });
}

function nautilus() {
  const stripes = (p: Vec, centre: Vec = [0, 0, 0]) => {
    const a = Math.atan2(p[0] - centre[0], p[2] - centre[2]);
    const flame = Math.sin(a * 9 + 1.4 * Math.sin(p[1] * 1.7));
    return blend("fff0da", "c9572f", ease(-0.12, 0.34, flame));
  };
  const dome: [number, number][] = [
    [4.75, 0],
    [4.88, 1.0],
    [4.78, 2.2],
    [4.42, 3.4],
    [3.6, 4.4],
    [2.3, 5.05],
    [1.0, 5.32],
    [0.02, 5.36],
  ];
  const cover = (d: number) => {
    for (let i = dome.length - 1; i > 0; i--) {
      const [a, b] = [dome[i], dome[i - 1]];
      if (d <= b[0]) return mix(a[1], b[1], clamp((d - a[0]) / (b[0] - a[0])));
    }
    return 0;
  };
  build("nautilus", (m) => {
    const body = lathe(dense(dome), 120, 60);
    m.add(
      body.keep((p) => !insideDoor(p, 0.22)),
      (p) => (p[1] < 0.55 ? "fff0da" : stripes(p)),
      { rough: 0.3 },
    );
    // The coil seen from the lane, tightening towards a pearl centre.
    const turns = 2.35;
    const path = (t: number): [Vec, number] => {
      const a = -Math.PI / 2 + t * turns * TAU;
      const k = Math.pow(1 - t, 1.15);
      const r = 2.35 * k + 0.05;
      return [[r * Math.cos(a), 5.15 + r * Math.sin(a), -0.75], 1.72 * k + 0.1];
    };
    const coil = sheet(
      (u, v) => {
        const [c, r] = path(v);
        const a = -Math.PI / 2 + v * turns * TAU;
        const b = u * TAU;
        const d = r * Math.cos(b);
        return [
          c[0] + d * Math.cos(a),
          c[1] + d * Math.sin(a),
          c[2] + r * 1.18 * Math.sin(b),
        ];
      },
      40,
      260,
      60,
    );
    coil.keep(([x, y, z]) => y > cover(Math.hypot(x, z)) - 0.1);
    m.add(
      coil,
      (p) => {
        const a = Math.atan2(p[1] - 5.15, p[0]);
        const d = Math.hypot(p[0], p[1] - 5.15);
        return blend(
          "fff0da",
          "c9572f",
          ease(-0.2, 0.3, Math.sin(a * 8 + d * 2.6)) * ease(0.5, 0.9, d),
        );
      },
      { rough: 0.3 },
    );
    m.add(ball(0.32, 18, 12).move(0, 5.15, 0.35), "fffaf0", {
      rough: 0.2,
      glow: ["ffe0c0", 0.7],
    });
    porch(m, 3.7, 5.1, "ffe9cd", BRASS, { rough: 0.35 });
    for (const a of [1.1, -1.1, 2.3, -2.3])
      porthole(m, a, 2.0, 4.84, 0.48, BRASS, false, 0.14);
    for (const [a, k, tint] of [
      [0.66, 0.9, "49c5c0"],
      [-0.68, 1.1, "ff8f5a"],
      [2.7, 1, "8f6ae0"],
    ] as const)
      coral(m, polar(a, 5.3) as Vec, tint, k * 1.9, Math.round(k * 77));
  });
  build("nautilus_room", (m) => {
    lining(m, {
      profile: [
        [4.2, 0],
        [4.28, 1.5],
        [4.2, 3.0],
        [3.85, 3.75],
        [2.9, 4.45],
        [1.4, 4.85],
        [0.02, 4.95],
      ],
      wall: (p) => {
        const a = Math.atan2(p[0], p[2]);
        const stripe = ease(0.15, 0.9, Math.sin(a * 5 + p[1] * 1.5));
        return blend(
          blend("fff3e2", "ffd9c4", ease(1.5, 4.6, p[1])),
          "f3b98c",
          stripe * 0.6,
        );
      },
      skirt: "b0592f",
      grout: "b98a5c",
      floor: (m, r) => tiles(m, r, 7, ["f3d6b2", "e9c398", "f7dfc0"]),
      ribs: { count: 8, tint: "ffffff" },
      windows: [1.1, -1.1, 2.3, -2.3],
    });
    rug(m, 1.35, "49a9a8", "2d6f82", "ffe0a0", 10);
  });
  build("nautilus_mirror", (m) => {
    const oval = disc(0.62, 34).map(
      ([x, y]) => [x * 0.82, y * 1.42] as [number, number],
    );
    m.add(slab(oval, 0.05).move(0, 1.35, 0), "dff8ff", {
      rough: 0.15,
      glow: ["9fe6ff", 0.5],
    });
    m.add(
      ring(0.62, 0.075, 40, 10).size(0.86, 1.46, 1).move(0, 1.35, 0),
      BRASS,
      GOLD,
    );
    for (let i = 0; i < 9; i++) {
      const a = mix(0.35, Math.PI - 0.35, i / 8);
      m.add(
        ball(0.075, 10, 8).move(
          0.62 * Math.cos(a),
          1.35 + 1.0 * Math.sin(a),
          0.04,
        ),
        "fff8ee",
        { rough: 0.2 },
      );
    }
    m.add(block(0.95, 0.14, 0.42, 0.04).move(0, 0.13, 0), WOOD);
    for (const side of [-1, 1])
      m.add(
        tube(
          [
            [side * 0.5, 0.18, 0],
            [side * 0.52, 1.2, -0.04],
          ],
          0.045,
          8,
        ),
        WOOD,
      );
  });
  build("nautilus_teapot", (m) => {
    // The outgrown home, with its lid tied on by a string.
    m.add(
      lathe(
        [
          [0, FLOOR],
          [0.42, 0.07],
          [0.5, 0.13],
          [0.72, 0.4],
          [0.76, 0.68],
          [0.62, 0.95],
          [0.42, 1.06],
          [0.4, 1.02],
          [0, 0.98],
        ],
        30,
        50,
      ),
      "5fb8d9",
      { rough: 0.25 },
    );
    m.add(
      ring(0.757, 0.03, 36, 6)
        .turn(Math.PI / 2, 0, 0)
        .move(0, 0.66, 0),
      BRASS,
      GOLD,
    );
    m.add(
      lathe(
        [
          [0.44, 0],
          [0.4, 0.09],
          [0.2, 0.19],
          [0, 0.22],
        ],
        26,
        60,
      )
        .turn(0.35, 0, 0.3)
        .move(-0.16, 1.05, 0.08),
      "5fb8d9",
      { rough: 0.25 },
    );
    m.add(ball(0.075, 12, 8).move(-0.24, 1.33, 0.17), BRASS, GOLD);
    m.add(
      tube(
        spline(
          [
            [0.62, 0.5, 0],
            [0.92, 0.62, 0],
            [1.0, 0.95, 0],
            [1.18, 1.08, 0],
          ],
          6,
        ),
        (t) => 0.17 - 0.09 * t,
        14,
      ),
      "5fb8d9",
      { rough: 0.25 },
    );
    m.add(
      tube(
        spline(
          [
            [-0.62, 0.9, 0],
            [-1.05, 0.95, 0],
            [-1.08, 0.5, 0],
            [-0.68, 0.36, 0],
          ],
          6,
        ),
        0.065,
        10,
      ),
      "5fb8d9",
      { rough: 0.25 },
    );
    m.add(
      tube(
        spline(
          [
            [0.1, 1.02, 0.4],
            [0.02, 0.72, 0.76],
            [-0.1, 0.5, 0.74],
          ],
          5,
        ),
        0.016,
        6,
      ),
      "e5533d",
    );
    const crack: Vec[] = [
      [0.28, 0.98, 0.52],
      [0.34, 0.84, 0.66],
      [0.26, 0.74, 0.72],
      [0.36, 0.6, 0.69],
      [0.3, 0.46, 0.68],
    ];
    m.add(tube(crack, 0.012, 5), "25445e");
    m.add(
      block(0.2, 0.12, 0.02, 0.006).turn(0.1, 0.4, 0.5).move(0.33, 0.72, 0.71),
      "ffcf9a",
    );
  });
  build("nautilus_stand", (m) => {
    m.add(
      lathe(
        [
          [0.38, FLOOR],
          [0.4, 0.12],
          [0.27, 0.2],
          [0.2, 0.42],
          [0.27, 0.62],
          [0.42, 0.68],
          [0.42, 0.75],
          [0, 0.76],
        ],
        22,
      ),
      "fff0dc",
      { rough: 0.35 },
    );
    m.add(
      ring(0.41, 0.024, 30, 6)
        .turn(Math.PI / 2, 0, 0)
        .move(0, 0.715, 0),
      BRASS,
      GOLD,
    );
    m.add(
      lathe(
        [
          [0, 0],
          [0.3, 0],
          [0.35, 0.05],
          [0.3, 0.1],
          [0, 0.11],
        ],
        20,
        60,
      ).move(0, 0.75, 0),
      "b64f7a",
      { rough: 0.95 },
    );
  });
  build("nautilus_shelf", (m) => {
    m.add(block(1.5, 1.9, 0.08, 0.02).move(0, 1.05, -0.17), DARK);
    for (const y of [0.32, 0.88, 1.44, 1.98])
      m.add(block(1.6, 0.07, 0.42, 0.02).move(0, y, 0), WOOD);
    for (const x of [-0.77, 0.77])
      m.add(block(0.07, 1.95, 0.42, 0.02).move(x, 1.05, 0), WOOD);
    // Finds from the lake bed: a coin, a spoon, a key, a button, a bell.
    const show = (
      shape: Shape,
      x: number,
      y: number,
      tint: string,
      finish: Finish = GOLD,
    ) => m.add(shape.move(x, y, 0.04), tint, finish);
    show(slab(disc(0.15, 22), 0.03), -0.5, 1.64, BRASS);
    show(slab(star(5, 0.07, 0.035), 0.05), -0.5, 1.64, "e79a3d");
    show(ring(0.1, 0.024, 20, 7), -0.02, 1.7, "c9d3e8");
    show(block(0.035, 0.2, 0.03, 0.01), -0.02, 1.56, "c9d3e8");
    show(
      lathe(
        [
          [0.15, 0],
          [0.13, 0.05],
          [0.09, 0.2],
          [0, 0.25],
        ],
        18,
      ),
      0.46,
      1.49,
      BRASS,
    );
    show(slab(disc(0.13, 20), 0.045), -0.46, 1.06, "ff7a6b", {});
    for (const [x, y] of [
      [-0.04, 0.04],
      [0.04, 0.04],
      [-0.04, -0.04],
      [0.04, -0.04],
    ])
      show(slab(disc(0.02, 8), 0.06), -0.46 + x, 1.06 + y, "7a2f3a", {});
    show(ball(0.13, 14, 9).size(0.7, 1, 0.35), 0.05, 1.12, "c9d3e8");
    show(
      tube(
        [
          [0, 0, 0],
          [0, -0.2, 0],
        ],
        0.02,
        6,
      ),
      0.05,
      1.1,
      "c9d3e8",
    );
    show(ball(0.14, 14, 10), 0.5, 1.05, "9ff0e0", {
      rough: 0.15,
      glow: ["9ff0e0", 0.5],
    });
    for (const [i, tint] of [
      "ff8fb8",
      "8fdc7a",
      "ffcf4f",
      "7fd6ff",
    ].entries()) {
      const x = -0.54 + i * 0.36;
      m.add(
        lathe(
          [
            [0, 0],
            [0.12, 0],
            [0.13, 0.05],
            [0.12, 0.26],
            [0.09, 0.3],
            [0, 0.3],
          ],
          14,
        ).move(x, 0.36, 0.02),
        tint,
        { rough: 0.2, glow: [tint, 0.3] },
      );
      m.add(drum(0.1, 0.1, 0.05, 12).move(x, 0.65, 0.02), WOOD);
    }
  });
  const wear = (
    m: Model,
    shape: Shape,
    tint: Tint,
    finish: Finish = { rough: 0.3 },
  ) => m.add(shape, tint, finish);
  // Each shell has one visible trait that matters to a hermit crab.
  build("shell_holey", (m) => {
    const cone = sheet(
      (u, v) => {
        const a = u * TAU;
        const w = Math.pow(Math.abs(Math.sin(Math.PI * (4 * v + u))), 0.6);
        const r = 0.42 * Math.pow(1 - v, 0.75) * (0.88 + 0.18 * w) + 0.02;
        return [-r * Math.sin(a), 0.72 * v, -r * Math.cos(a)];
      },
      36,
      34,
      55,
    );
    const hole = (p: Vec) =>
      (p[2] < 0 || Math.hypot(p[0] - 0.02, p[1] - 0.33) > 0.13) &&
      (p[0] > -0.02 || Math.hypot(p[2], p[1] - 0.44) > 0.09);
    wear(
      m,
      cone.keep(hole),
      (p) => (Math.sin(p[1] * 30) > 0 ? "4f8fe0" : "bfe0ff"),
      { style: "both", rough: 0.3 },
    );
    m.add(ring(0.13, 0.02, 18, 6).move(0.02, 0.33, 0.3), "2b4f9a");
  });
  build("shell_tower", (m) => {
    const cone = sheet(
      (u, v) => {
        const a = u * TAU;
        const w = Math.pow(Math.abs(Math.sin(Math.PI * (8 * v + u))), 0.6);
        const r = 0.2 * Math.pow(1 - v, 0.9) * (0.8 + 0.28 * w) + 0.012;
        return [-r * Math.sin(a), 1.25 * v, -r * Math.cos(a)];
      },
      26,
      64,
      55,
    );
    wear(m, cone, (p) =>
      Math.sin(p[1] * 41 + Math.atan2(p[0], p[2])) > 0.2 ? "ff9d3f" : "fff0cf",
    );
  });
  build("shell_clam", (m) => {
    for (const side of [0, 1]) {
      const lid = sheet(
        (u, v) => {
          const a = u * TAU;
          const r = v * (1 + 0.06 * Math.cos(a * 13) * v);
          return [
            0.44 * r * Math.cos(a),
            0.2 * (1 - v * v),
            0.36 * r * Math.sin(a),
          ];
        },
        52,
        8,
        60,
      ).flip();
      if (side) lid.size(1, -1, 1);
      lid.move(0, 0.21 + (side ? 0.012 : 0.03), 0);
      wear(m, lid, (p) =>
        Math.cos(Math.atan2(p[2] / 0.36, p[0] / 0.44) * 13) > 0.3
          ? "9aa4b8"
          : "6f7a92",
      );
    }
  });
  build("shell_moon", (m) => {
    const coil: Vec[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const a = t * 2.4 * TAU;
      const r = 0.24 * Math.pow(1 - t, 0.85);
      coil.push([
        r * Math.sin(a),
        0.26 + 0.34 * t - 0.03 * (1 - t),
        r * Math.cos(a) - 0.05,
      ]);
    }
    wear(
      m,
      tube(coil, (t) => 0.27 * Math.pow(1 - t, 0.72) + 0.02, 18),
      (p) => {
        const band = Math.sin(p[1] * 19 + Math.atan2(p[0], p[2]) * 1.4);
        return band > 0.45
          ? "ff9fc2"
          : blend("fff4ea", "ffd9b0", ease(0.2, 0.7, p[1]));
      },
    );
    m.add(ring(0.25, 0.045, 28, 9).move(0.03, 0.25, 0.02), "fffaf0", {
      rough: 0.2,
    });
    m.add(slab(disc(0.235, 24), 0.03).move(0.03, 0.25, 0.02), "a8506f");
  });
}

function boat() {
  const [long, wide, high] = [6.1, 4.55, 4.75];
  const hull = (u: number, v: number, k = 1): Vec => {
    // U runs from bow to stern, V over the keel from side to side.
    const x = mix(-1, 1, u);
    const bow = Math.pow(1 - Math.pow(Math.abs(x), x < 0 ? 2.1 : 5), 0.62);
    const a = v * Math.PI;
    const side = Math.cos(a);
    return [
      x * long * k,
      high * k * Math.pow(Math.sin(a), 0.72) * (0.35 + 0.65 * bow) - 0.05,
      Math.sign(side) * Math.pow(Math.abs(side), 0.86) * wide * k * bow,
    ];
  };
  const planks = (p: Vec, a: string, b: string) =>
    Math.floor(p[1] * 2.3 + 0.4 * Math.abs(p[2])) % 2 ? a : b;
  build("boat", (m) => {
    const skin = sheet((u, v) => hull(u, v), 56, 34, 40).flip();
    m.add(
      skin.keep((p) => !insideDoor(p, 0.22)),
      (p) => planks(p, "cf7a4a", "b96540"),
      { rough: 0.65 },
    );
    const keel = Array.from({ length: 41 }, (_, i) => hull(i / 40, 0.5));
    m.add(
      tube(
        keel.map(([x, y, z]) => [x, y + 0.08, z] as Vec),
        0.15,
        8,
      ),
      "f2dfb8",
    );
    for (const v of [0.13, 0.87, 0.31, 0.69]) {
      const wale = Array.from({ length: 41 }, (_, i) =>
        hull(mix(0.03, 0.97, i / 40), v, 1.006),
      ).filter((p) => !insideDoor(p, 0.3));
      const left = wale.filter((p) => p[2] < 0 || p[0] < 0);
      const right = wale.filter((p) => p[2] > 0 && p[0] > 0);
      if (left.length > 2)
        m.add(tube(left, 0.075, 7), v < 0.2 || v > 0.8 ? "f2dfb8" : "2f8f9c");
      if (right.length > 2)
        m.add(tube(right, 0.075, 7), v < 0.2 || v > 0.8 ? "f2dfb8" : "2f8f9c");
    }
    porch(m, 3.55, 4.95, WOOD, BRASS);
    for (const [x, y] of [
      [-2.7, 1.75],
      [2.7, 1.75],
    ]) {
      m.add(
        slab(disc(0.5, 24), 0.12).turn(-0.42, 0, 0).move(x, y, 4.0),
        PANE,
        GLOW,
      );
      m.add(
        ring(0.52, 0.08, 28, 8).turn(-0.42, 0, 0).move(x, y, 4.0),
        BRASS,
        GOLD,
      );
      m.add(
        block(1.02, 0.05, 0.06, 0.01).turn(-0.42, 0, 0).move(x, y, 4.07),
        BRASS,
        GOLD,
      );
      m.add(
        block(0.05, 1.02, 0.06, 0.01).turn(-0.42, 0, 0).move(x, y, 4.07),
        BRASS,
        GOLD,
      );
    }
    // A patched hole, a rudder at the stern and the ship's own anchor.
    for (const [i, tilt] of [-0.18, 0.05, 0.22].entries())
      m.add(
        block(1.5, 0.24, 0.07, 0.02)
          .turn(-0.95, 0, tilt)
          .move(-1.75 + i * 0.05, 3.2 + i * 0.26, 2.72 - i * 0.34),
        "d9a066",
      );
    m.add(block(0.9, 2.5, 0.16, 0.05).move(long + 0.32, 1.35, 0), "2f8f9c");
    m.add(
      tube(
        [
          [long - 0.2, 0.9, 0],
          [long + 0.4, 0.9, 0],
        ],
        0.08,
        8,
      ),
      BRASS,
      GOLD,
    );
    m.add(
      tube(
        [
          [-4.35, 0.1, 4.1],
          [-4.0, 1.75, 3.7],
        ],
        0.075,
        9,
      ),
      "5c6b86",
      GOLD,
    );
    m.add(
      tube(
        spline(
          [
            [-4.95, 0.62, 3.95],
            [-4.7, 0.16, 4.15],
            [-4.35, 0.08, 4.1],
            [-3.95, 0.16, 4.2],
            [-3.72, 0.62, 4.1],
          ],
          5,
        ),
        (t) => 0.07 + 0.03 * Math.sin(t * Math.PI),
        9,
      ),
      "5c6b86",
      GOLD,
    );
    m.add(ring(0.17, 0.045, 18, 7).move(-3.97, 1.92, 3.68), "5c6b86", GOLD);
    m.add(
      tube(
        [
          [-4.4, 1.5, 3.6],
          [-3.6, 1.62, 3.9],
        ],
        0.05,
        8,
      ),
      "5c6b86",
      GOLD,
    );
    m.add(
      lathe(
        [
          [0.3, 0],
          [0.28, 1.0],
          [0.4, 1.08],
          [0.4, 1.22],
          [0.26, 1.25],
          [0.24, 1.0],
        ],
        18,
      ).move(2.4, 4.1, -0.9),
      "5c6b86",
      GOLD,
    );
    kelp(m, [5.3, 0, 3.3], 2.2, "3f9f6b", 5);
    kelp(m, [-5.6, 0, 1.9], 1.7, "3f9f6b", 8);
  });
  build("boat_room", (m) => {
    const k = 0.93;
    const inside = sheet((u, v) => hull(u, v, k), 48, 30, 40);
    m.add(
      inside.keep((p) => !insideDoor(p)),
      (p) => planks(p, "d99a63", "cc8b55"),
      { rough: 0.7 },
    );
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      const rib = Array.from({ length: 29 }, (_, j) =>
        hull(u, mix(0.02, 0.98, j / 28), k * 0.985),
      ).filter((p) => !insideDoor(p, 0.35));
      const cut = rib.findIndex(
        (p, j) =>
          j > 0 && Math.hypot(...p.map((q, n) => q - rib[j - 1][n])) > 1.2,
      );
      const pieces = cut > 0 ? [rib.slice(0, cut), rib.slice(cut)] : [rib];
      for (const piece of pieces)
        if (piece.length > 2) m.add(tube(piece, 0.09, 7), "8f5836");
    }
    const bed = sheet(
      (u, v) => {
        const p = hull(u, 0, k);
        return [p[0] * 1.015, FLOOR - 0.003, mix(-p[2], p[2], v) * 1.03];
      },
      40,
      1,
    );
    m.add(bed.flip(), "6e4128", { rough: 0.8 });
    boards(
      m,
      long * k * 0.985,
      (x) =>
        hull(clamp(x / (long * k) / 2 + 0.5, 0.001, 0.999), 0, k)[2] * 0.99,
      ["b9774a", "ae6d42", "c38255", "a4643b"],
      0.4,
    );
    m.add(
      block(DOOR.half * 2, 0.05, 1.7, 0.01).move(0, FLOOR - 0.024, 4.55),
      "a96a40",
    );
    const lay = (shape: Shape, y: number) =>
      shape
        .turn(-Math.PI / 2, 0, 0)
        .size(1.35, 1, 1)
        .move(0, FLOOR + y, 0.3);
    m.add(lay(slab(disc(1.3, 40), 0.02), 0.012), "2d6f82", { rough: 0.95 });
    m.add(lay(slab(disc(1.17, 40), 0.02), 0.02), "e9f2f0", { rough: 0.95 });
    m.add(lay(slab(disc(0.98, 40), 0.02), 0.028), "e0483f", { rough: 0.95 });
    m.add(lay(slab(star(4, 0.86, 0.26), 0.02), 0.036), "ffe0a0", {
      rough: 0.95,
    });
    for (const x of [-2.7, 2.7]) {
      m.add(
        slab(disc(0.46, 22), 0.08).turn(-0.42, 0, 0).move(x, 1.75, 3.55),
        PANE,
        GLOW,
      );
      m.add(
        ring(0.48, 0.07, 26, 8).turn(-0.42, 0, 0).move(x, 1.75, 3.55),
        BRASS,
        GOLD,
      );
    }
  });
  build("boat_letters", (m) => {
    // Every pigeonhole keeps the bottles for one part of the lake.
    m.add(block(2.5, 2.1, 0.09, 0.02).move(0, 1.15, -0.24), DARK);
    for (let i = 0; i < 6; i++)
      m.add(block(0.07, 2.1, 0.5, 0.015).move(-1.25 + i * 0.5, 1.15, 0), WOOD);
    for (let j = 0; j < 5; j++)
      m.add(block(2.6, 0.07, 0.52, 0.015).move(0, 0.13 + j * 0.51, 0), WOOD);
    const roll = dice(41);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const x = -1.0 + i * 0.5;
        const y = 0.17 + j * 0.51;
        const kind = Math.floor(roll(0, 5));
        if (kind === 0) continue;
        if (kind < 3) {
          for (let n = 0; n < kind; n++)
            bottle(
              m,
              [x - 0.1 + n * 0.19, y, 0.02],
              ["9ff0e0", "bfe0ff", "ffd9a0"][(i + j + n) % 3],
              0.34,
            );
        } else
          for (let n = 0; n < kind; n++)
            m.add(
              block(0.3, 0.035, 0.22, 0.008)
                .turn(0, roll(-0.2, 0.2), 0)
                .move(x, y + 0.025 + n * 0.04, 0.05),
              [CREAM, "ffd9c4", "dff3ff"][n % 3],
            );
      }
    m.add(slab(star(8, 0.24, 0.1), 0.05, 0.1).move(0, 2.4, 0), BRASS, GOLD);
  });
  build("boat_desk", (m) => {
    m.add(block(1.9, 0.09, 0.95, 0.03).move(0, 0.82, 0), "c98147", {
      rough: 0.5,
    });
    for (const x of [-0.72, 0.72])
      m.add(block(0.42, 0.74, 0.8, 0.03).move(x, 0.42, 0), WOOD);
    for (const y of [0.24, 0.48, 0.68])
      for (const x of [-0.72, 0.72])
        m.add(ball(0.03, 8, 6).move(x, y, 0.42), BRASS, GOLD);
    // Scales for bottles, a stamp and a lamp.
    m.add(
      lathe(
        [
          [0.14, 0],
          [0.03, 0.05],
          [0.025, 0.42],
          [0, 0.46],
        ],
        14,
      ).move(-0.55, 0.87, 0),
      BRASS,
      GOLD,
    );
    m.add(
      tube(
        [
          [-0.85, 1.29, 0],
          [-0.25, 1.25, 0],
        ],
        0.014,
        6,
      ),
      BRASS,
      GOLD,
    );
    for (const [x, y] of [
      [-0.83, 1.05],
      [-0.27, 1.01],
    ]) {
      m.add(
        lathe(
          [
            [0, 0],
            [0.09, 0.01],
            [0.13, 0.05],
            [0.12, 0.055],
            [0, 0.025],
          ],
          16,
        ).move(x, y, 0),
        BRASS,
        GOLD,
      );
      for (const side of [-1, 1])
        m.add(
          tube(
            [
              [x + side * 0.12, y + 0.05, 0],
              [x, y + 0.24, 0],
            ],
            0.006,
            4,
          ),
          BRASS,
          GOLD,
        );
    }
    m.add(ball(0.05, 10, 8).move(-0.27, 1.07, 0), "fff6ea", { rough: 0.2 });
    m.add(
      block(0.5, 0.012, 0.36, 0.004).turn(0, 0.18, 0).move(0.08, 0.875, 0.08),
      CREAM,
    );
    m.add(drum(0.045, 0.055, 0.1, 12).move(0.4, 0.87, 0.16), "e0483f");
    m.add(ball(0.04, 10, 8).move(0.4, 1.0, 0.16), DARK);
    m.add(
      lathe(
        [
          [0.12, 0],
          [0.04, 0.05],
          [0.03, 0.26],
          [0.05, 0.3],
        ],
        14,
      ).move(0.68, 0.87, -0.14),
      BRASS,
      GOLD,
    );
    m.add(ball(0.13, 16, 10).move(0.68, 1.26, -0.14), "ffe0a0", {
      light: 1.35,
    });
    bottle(m, [0.12, 0.87, -0.24], "9ff0e0", 0.38);
  });
  build("boat_hammock", (m) => {
    const net = sheet(
      (u, v) => {
        const x = mix(-1.35, 1.35, u);
        const sag = 0.62 * (1 - Math.pow(x / 1.35, 2));
        const w = 0.12 + 0.4 * (1 - Math.pow(x / 1.35, 4));
        return [x, 1.72 - sag - 0.12 * Math.sin(Math.PI * v), mix(-w, w, v)];
      },
      30,
      10,
    );
    m.add(
      net,
      (p) => (Math.floor((p[0] + 3) * 3.4) % 2 ? "e9f2f0" : "2f8f9c"),
      { style: "both", rough: 0.95 },
    );
    for (const side of [-1, 1]) {
      m.add(
        tube(
          [
            [side * 1.35, 1.72, 0],
            [side * 1.75, 2.15, 0],
          ],
          0.03,
          7,
        ),
        "d9b98a",
      );
      m.add(
        tube(
          [
            [side * 1.75, 0, 0],
            [side * 1.75, 2.35, 0],
          ],
          0.075,
          9,
        ),
        WOOD,
      );
      m.add(ball(0.11, 12, 8).move(side * 1.75, 2.4, 0), BRASS, GOLD);
    }
    m.add(
      ball(1, 16, 8).size(0.32, 0.12, 0.24).move(-0.82, 1.42, 0),
      "ffcf7a",
      { rough: 0.95 },
    );
  });
  build("boat_globe", (m) => {
    m.add(
      lathe(
        [
          [0.34, FLOOR],
          [0.28, 0.12],
          [0.07, 0.2],
          [0.06, 0.5],
          [0.14, 0.58],
        ],
        18,
      ),
      WOOD,
    );
    const world = ball(0.36, 30, 18).move(0, 1.0, 0);
    m.add(
      world,
      (p) =>
        Math.sin(p[0] * 9 + 2) * Math.cos(p[1] * 8) +
          Math.sin(p[2] * 10) * 0.7 >
        0.55
          ? "f0d08a"
          : "3f9fd0",
      { rough: 0.35 },
    );
    m.add(
      ring(0.42, 0.025, 34, 7).turn(0, 0.4, 0).move(0, 1.0, 0),
      BRASS,
      GOLD,
    );
    for (const [x, z, h] of [
      [0.7, 0.2, 0.44],
      [0.86, -0.32, 0.36],
    ]) {
      m.add(
        block(0.52, h, 0.46, 0.03)
          .turn(0, x, 0)
          .move(x, h / 2 + 0.05, z),
        "c98f5a",
      );
      m.add(
        block(0.56, 0.06, 0.5, 0.015)
          .turn(0, x, 0)
          .move(x, h + 0.02, z),
        WOOD,
      );
    }
    bottle(m, [0.66, 0.5, 0.2], "bfe0ff", 0.36);
    bottle(m, [0.86, 0.42, -0.3], "ffd9a0", 0.32);
  });
  build("boat_wheel", (m) => {
    m.add(ring(0.62, 0.06, 40, 9), WOOD);
    m.add(ring(0.24, 0.04, 26, 8), BRASS, GOLD);
    m.add(slab(disc(0.15, 18), 0.14, 0.1), BRASS, GOLD);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const at = (d: number): Vec => [d * Math.sin(a), d * Math.cos(a), 0];
      m.add(
        tube(
          [at(0.12), at(0.72), at(0.78), at(0.92)],
          (t) => (t > 0.4 ? 0.045 : 0.032),
          8,
        ),
        WOOD,
      );
    }
  });
}

function workshop() {
  const back = -4.75;
  const roof = (x: number, z: number) => {
    const d = Math.hypot(x, z - back);
    const a = Math.atan2(x, z - back);
    const t = clamp(d / 10.4);
    return (
      2.75 +
      1.75 * t +
      1.75 * Math.sin(Math.PI * Math.min(1, t * 1.02)) * Math.cos(a * 0.92) +
      0.15 * Math.cos(a * 15) * ease(0.05, 0.4, t)
    );
  };
  const lid = (offset: number) =>
    sheet(
      (u, v) => {
        const a = mix(-1.36, 1.36, u);
        const edge =
          9.35 *
          (0.985 + 0.02 * Math.cos(a * 15)) *
          mix(1, 0.62, ease(0.75, 1.36, Math.abs(a)));
        const d = 0.15 + v * edge;
        const x = d * Math.sin(a);
        const z = back + d * Math.cos(a);
        return [x, roof(x, z) + offset, z];
      },
      120,
      26,
      60,
    );
  const wall = (r: number, spare: number) =>
    sheet(
      (u, v) => {
        const a = u * TAU;
        const x = -r * Math.sin(a);
        const z = -r * Math.cos(a);
        return [x, v * (roof(x, z) - 0.06 + spare), z];
      },
      96,
      16,
      40,
    );
  build("workshop", (m) => {
    m.add(
      wall(4.7, 0).keep((p) => !insideDoor(p, 0.22)),
      (p) => {
        const row = Math.floor(p[1] / 0.46);
        const a = Math.atan2(p[0], p[2]);
        return Math.floor(((a + Math.PI) / TAU) * 34 + (row % 2) * 0.5) % 2
          ? "e98aa0"
          : "f2a3ae";
      },
      { rough: 0.7 },
    );
    m.add(
      lid(0.11).flip(),
      (p) => {
        const a = Math.atan2(p[0], p[2] - back);
        const d = Math.hypot(p[0], p[2] - back);
        return blend(
          blend("ff8fb0", "fff1e6", Math.cos(a * 15) * 0.5 + 0.5),
          "ffcf9a",
          Math.sin(d * 2.1) > 0.72 ? 0.7 : 0,
        );
      },
      { rough: 0.28 },
    );
    m.add(lid(-0.05), "ffe3d6", { rough: 0.35 });
    const lip = Array.from({ length: 81 }, (_, i) => {
      const a = mix(-1.36, 1.36, i / 80);
      const d =
        9.37 *
          (0.985 + 0.02 * Math.cos(a * 15)) *
          mix(1, 0.62, ease(0.75, 1.36, Math.abs(a))) +
        0.15;
      const x = d * Math.sin(a);
      const z = back + d * Math.cos(a);
      return [x, roof(x, z) + 0.03, z] as Vec;
    });
    m.add(tube(lip, 0.11, 8), BRASS, GOLD);
    for (const side of [-1, 1]) {
      // Two columns of stacked pearls carry the raised front edge.
      const [x, z] = [side * 3.05, 4.55];
      const top = roof(x, z);
      m.add(
        lathe(
          [
            [0.42, 0],
            [0.42, 0.16],
            [0.28, 0.26],
            [0, 0.27],
          ],
          18,
        ).move(x, 0, z),
        "8a4f7a",
      );
      for (let i = 0; i < 9; i++) {
        const r = 0.27 - 0.011 * i;
        const y = 0.45 + (i * (top - 0.7)) / 8;
        m.add(
          ball(r, 16, 11).move(x, y, z),
          i % 3 === 1 ? "ffd9e6" : "fffaf2",
          { rough: 0.2, glow: ["ffd9e6", 0.18] },
        );
      }
    }
    porch(m, 3.7, 5.0, "c96a8f", BRASS);
    // The fan above the door is visible from the far end of the lane.
    const fan = sheet(
      (u, v) => {
        const a = mix(-1.42, 1.42, u);
        const d = 0.12 + 3.5 * v * (0.96 + 0.05 * Math.abs(Math.cos(a * 6.6)));
        const wave = 0.13 * Math.cos(a * 13.2) * v;
        return [
          d * Math.sin(a),
          3.72 + d * Math.cos(a) * 0.98,
          5.0 + wave - 0.55 * v * v + 0.4 * Math.sin(v * 2.6),
        ];
      },
      104,
      16,
      60,
    ).flip();
    m.add(
      fan,
      (p) => {
        const a = Math.atan2(p[0], p[1] - 3.72);
        const d = Math.hypot(p[0], p[1] - 3.72);
        return blend(
          blend("ff86aa", "fff1e6", Math.cos(a * 13.2) * 0.5 + 0.5),
          "ffc98f",
          ease(0.4, 0.9, Math.sin(d * 3.4)) * 0.7,
        );
      },
      { style: "both", rough: 0.28 },
    );
    const crest = Array.from({ length: 105 }, (_, i) => {
      const a = mix(-1.42, 1.42, i / 104);
      const d = 0.12 + 3.5 * (0.96 + 0.05 * Math.abs(Math.cos(a * 6.6)));
      return [
        d * Math.sin(a),
        3.72 + d * Math.cos(a) * 0.98,
        5.0 + 0.13 * Math.cos(a * 13.2) - 0.55 + 0.4 * Math.sin(2.6),
      ] as Vec;
    });
    m.add(tube(crest, 0.07, 7), BRASS, GOLD);
    m.add(ball(0.52, 24, 18).move(0, 4.28, 5.55), "fffaf4", {
      rough: 0.15,
      glow: ["fff0d8", 0.9],
    });
    for (const a of [1.35, -1.35, 2.35, -2.35])
      porthole(m, a, 1.8, 4.72, 0.5, BRASS);
    for (const [a, k, tint] of [
      [0.78, 0.9, "ffb347"],
      [-0.8, 1, "49c5c0"],
      [2.85, 1.2, "ff7a6b"],
    ] as const)
      coral(m, polar(a, 5.35) as Vec, tint, k * 1.9, Math.round(k * 113));
  });
  build("workshop_room", (m) => {
    const r = 4.3;
    m.add(
      wall(r, 0)
        .flip()
        .keep((p) => !insideDoor(p)),
      (p) => (p[1] < 1 ? "d4899b" : p[1] < 1.12 ? "fff1e6" : "ffd6d6"),
      { rough: 0.8 },
    );
    m.add(
      sheet(
        (u, v) => polar(u * TAU, r * v * 1.07, FLOOR - 0.003),
        48,
        1,
      ).flip(),
      "6b5a85",
      { rough: 0.8 },
    );
    tiles(m, r * 1.06, 6, ["9a85b3", "ab97c2", "8d78a6"]);
    m.add(
      block(DOOR.half * 2, 0.05, 1.7, 0.01).move(0, FLOOR - 0.024, r + 0.55),
      "8f7aa8",
    );
    for (const a of [1.35, -1.35, 2.35, -2.35])
      porthole(m, a, 1.8, r - 0.04, 0.48, BRASS, true);
    // Tools keep their painted outlines on the wall.
    m.add(facing(block(1.7, 0.95, 0.06, 0.02), 1.86, r - 0.1, 1.95), "8a4f5f");
    for (let i = 0; i < 4; i++) {
      const at = facing(
        block(0.05, 0.6, 0.05, 0.015).move(-0.55 + i * 0.36, 0, -0.08),
        1.86,
        r - 0.1,
        1.95,
      );
      m.add(at, WOOD);
      m.add(
        facing(
          [
            block(0.24, 0.11, 0.1, 0.02),
            ring(0.08, 0.025, 14, 6),
            slab(star(3, 0.12, 0.06), 0.05),
            block(0.13, 0.2, 0.05, 0.02),
          ][i].move(-0.55 + i * 0.36, 0.3, -0.09),
          1.86,
          r - 0.1,
          1.95,
        ),
        "c9d3e8",
        GOLD,
      );
    }
  });
  build("workshop_bench", (m) => {
    m.add(block(2.2, 0.13, 0.95, 0.04).move(0, 0.86, 0), "c98147", {
      rough: 0.55,
    });
    for (const x of [-0.92, 0.92])
      for (const z of [-0.34, 0.34])
        m.add(block(0.15, 0.78, 0.15, 0.03).move(x, 0.42, z), WOOD);
    m.add(block(1.9, 0.08, 0.7, 0.02).move(0, 0.28, 0), WOOD);
    // A half finished bell sits in the vice.
    m.add(
      lathe(
        [
          [0.27, 0],
          [0.24, 0.05],
          [0.19, 0.24],
          [0.1, 0.34],
          [0, 0.36],
        ],
        24,
      ).move(0.1, 1.0, 0),
      "fff0dc",
      { rough: 0.2, glow: ["ffd9c4", 0.3] },
    );
    for (const side of [-1, 1])
      m.add(
        block(0.07, 0.24, 0.32, 0.02).move(0.1 + side * 0.32, 1.02, 0),
        "5c6b86",
        GOLD,
      );
    m.add(
      tube(
        [
          [0.42, 1.02, 0],
          [0.72, 1.02, 0],
        ],
        0.028,
        8,
      ),
      "5c6b86",
      GOLD,
    );
    const heap = dice(9);
    m.add(
      lathe(
        [
          [0.18, 0],
          [0.24, 0.12],
          [0.22, 0.13],
          [0.15, 0.03],
          [0, 0.03],
        ],
        18,
      ).move(-0.72, 0.93, 0.1),
      WOOD,
    );
    for (let i = 0; i < 15; i++) {
      const a = heap(0, TAU);
      const d = 0.15 * Math.sqrt(heap());
      m.add(
        ball(0.05, 10, 7).move(
          -0.72 + d * Math.cos(a),
          1.02 + heap(0, 0.07),
          0.1 + d * Math.sin(a),
        ),
        ["fffaf2", "ffd9e6", "d9f4ff"][i % 3],
        { rough: 0.15 },
      );
    }
    m.add(
      block(0.09, 0.04, 0.5, 0.012).turn(0, 0.5, 0).move(-0.25, 0.95, 0.26),
      "c9d3e8",
      GOLD,
    );
    m.add(
      tube(
        [
          [0.75, 0.96, 0.25],
          [0.92, 0.96, -0.12],
        ],
        0.03,
        7,
      ),
      DARK,
    );
  });
  build("workshop_vent", (m) => {
    m.add(
      lathe(
        [
          [0.85, 0],
          [0.92, 0.2],
          [0.75, 0.7],
          [0.6, 0.95],
          [0.48, 0.98],
          [0.42, 0.85],
          [0, 0.8],
        ],
        24,
        25,
      ),
      "6a4f78",
      { rough: 0.75 },
    );
    m.add(
      slab(disc(0.42, 22), 0.03)
        .turn(-Math.PI / 2, 0, 0)
        .move(0, 0.87, 0),
      "ff9a4a",
      { light: 1.45 },
    );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      m.add(
        tube(
          [
            polar(a, 0.86, 0.22),
            polar(a + 0.12, 0.72, 0.62),
            polar(a, 0.56, 0.96),
          ] as Vec[],
          0.03,
          6,
        ),
        "ffb35e",
        { light: 1.1 },
      );
    }
    m.add(
      lathe(
        [
          [0.1, 0.92],
          [0.22, 1.05],
          [0.24, 1.22],
          [0.19, 1.23],
          [0.16, 1.1],
          [0, 1.08],
        ],
        18,
      ),
      "5c6b86",
      GOLD,
    );
    m.add(
      slab(disc(0.17, 16), 0.02)
        .turn(-Math.PI / 2, 0, 0)
        .move(0, 1.17, 0),
      "ffe0a0",
      { light: 1.5 },
    );
    m.add(
      lathe(
        [
          [0.66, 3.05],
          [0.6, 3.16],
          [0.28, 3.55],
          [0.24, 4.4],
        ],
        22,
      ).size(1, 1, 1),
      "c9824f",
      { gold: 0.4, style: "both" },
    );
  });
  build("workshop_frame", (m) => {
    for (const side of [-1, 1]) {
      m.add(
        tube(
          spline(
            [
              [side * 1.5, 0, 0],
              [side * 1.46, 1.4, 0],
              [side * 1.32, 2.15, 0],
            ],
            6,
          ),
          0.085,
          10,
        ),
        WOOD,
      );
      m.add(block(0.2, 0.12, 0.95, 0.04).move(side * 1.5, 0.1, 0), WOOD);
      m.add(ball(0.13, 14, 10).move(side * 1.34, 2.27, 0), BRASS, GOLD);
    }
    m.add(
      tube(
        spline(
          [
            [-1.42, 1.98, 0],
            [0, 2.18, 0],
            [1.42, 1.98, 0],
          ],
          8,
        ),
        0.065,
        9,
      ),
      WOOD,
    );
  });
  for (const [i, tint] of [
    "ff7f8e",
    "ffbf5e",
    "a6e07a",
    "6fd0f0",
    "b79bff",
  ].entries()) {
    build("chime" + i, (m) => {
      const k = 1.22 - i * 0.13;
      m.add(
        tube(
          [
            [0, 0, 0],
            [0, -0.34, 0],
          ],
          0.014,
          6,
        ),
        BRASS,
        GOLD,
      );
      const bell = sheet(
        (u, v) => {
          const a = u * TAU;
          const y = -0.3 - 0.36 * k * (1 - v);
          const r =
            k *
            mix(0.21, 0.03, Math.pow(v, 1.8)) *
            (1 + 0.05 * Math.cos(a * 9) * (1 - v));
          return [-r * Math.sin(a), y, -r * Math.cos(a)];
        },
        36,
        10,
        60,
      );
      m.add(
        bell,
        (p) => blend(tint, "ffffff", ease(-0.62, -0.3, p[1]) * 0.55),
        { style: "both", rough: 0.25 },
      );
      m.add(ball(0.05 * k, 10, 8).move(0, -0.33 - 0.37 * k, 0), BRASS, GOLD);
    });
  }
}

function conservatory() {
  build("garden", (m) => {
    m.add(
      lathe(
        [
          [4.75, 0],
          [4.8, 0.62],
          [4.68, 0.78],
          [4.5, 0.8],
        ],
        72,
        30,
      ).keep((p) => !insideDoor(p, 0.22)),
      (p) =>
        Math.sin(Math.atan2(p[0], p[2]) * 22 + Math.floor(p[1] / 0.28) * 1.5) >
        0
          ? "7fb8a6"
          : "6aa594",
      { rough: 0.8 },
    );
    const arc = (a: number, y0 = 0.72): Vec[] =>
      Array.from({ length: 15 }, (_, i) => {
        const b = mix(Math.asin(0), Math.PI / 2, i / 14);
        return polar(
          a,
          4.66 * Math.pow(Math.max(0, Math.cos(b)), 0.5) + 0.02,
          y0 + 4.55 * Math.sin(b),
        );
      });
    const glass = sheet(
      (u, v) => {
        const b = (v * Math.PI) / 2;
        return polar(
          u * TAU,
          4.62 * Math.pow(Math.max(0, Math.cos(b)), 0.5) + 0.01,
          0.74 + 4.52 * Math.sin(b),
        );
      },
      48,
      14,
      80,
    );
    m.add(
      glass.keep((p) => !insideDoor(p, 0.15)),
      "c9fff2",
      { style: "blend", opacity: 0.15, rough: 0.15 },
    );
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      const path = arc(a).filter((p) => !insideDoor(p, 0.3));
      m.add(tube(path, 0.075, 8), "2f8a72", { gold: 0.25 });
    }
    for (const [y, r] of [
      [2.55, 4.47],
      [3.9, 3.92],
      [4.9, 2.95],
    ]) {
      const loop = Array.from({ length: 61 }, (_, i) =>
        polar(mix(0.42, TAU - 0.42, i / 60) * (y > 3.4 ? 1 : 1), r, y),
      );
      if (y > 3.4) loop.push(polar(TAU + 0.02, r, y), loop[0]);
      m.add(tube(loop as Vec[], 0.055, 7), "2f8a72", { gold: 0.25 });
    }
    m.add(
      lathe(
        [
          [0.5, 5.12],
          [0.55, 5.24],
          [0.3, 5.42],
          [0.12, 5.8],
          [0, 5.95],
        ],
        20,
      ),
      "2f8a72",
      { gold: 0.25 },
    );
    m.add(slab(star(6, 0.42, 0.18), 0.09, 0.1).move(0, 6.2, 0), BRASS, GOLD);
    porch(m, 3.7, 5.0, "8fd0b4", BRASS);
    // Climbing flowers have already found the arch.
    const arch = archway(DOOR.half + 0.42, DOOR.tall + 0.42, 22);
    m.add(
      tube(
        arch.map(([x, y], i) => [x + 0.05 * Math.sin(i * 1.9), y, 5.08] as Vec),
        0.045,
        7,
      ),
      "3f9f5a",
    );
    arch.forEach(([x, y], i) => {
      if (i % 2) {
        for (let j = 0; j < 5; j++) {
          const petal = ball(0.075, 9, 6)
            .size(1, 1.3, 0.5)
            .move(0, 0.085, 0)
            .turn(0, 0, (j / 5) * TAU + i);
          m.add(
            petal.move(x, y, 5.14),
            ["ff8fb8", "ffd36a", "b79bff"][(i >> 1) % 3],
          );
        }
        m.add(ball(0.05, 8, 6).move(x, y, 5.18), "fff6c0");
      } else
        m.add(
          ball(0.12, 9, 6).size(0.7, 1.1, 0.3).turn(0, 0, i).move(x, y, 5.12),
          "57b96a",
        );
    });
  });
  build("garden_room", (m) => {
    m.add(
      lathe(
        [
          [4.46, 0],
          [4.44, 0.8],
          [4.75, 0.8],
        ],
        72,
        30,
      )
        .flip()
        .keep((p) => !insideDoor(p)),
      "8fc4b0",
      { rough: 0.8 },
    );
    m.add(
      sheet(
        (u, v) => polar(u * TAU, 4.46 * v * 1.02, FLOOR - 0.003),
        64,
        1,
      ).flip(),
      "6f9a78",
      { rough: 0.8 },
    );
    tiles(m, 4.5, 8, ["a9c79a", "9bbd90", "b7d0a4"], { rough: 0.8 });
    m.add(
      block(DOOR.half * 2, 0.05, 1.7, 0.01).move(0, FLOOR - 0.024, 4.95),
      "c3d9b4",
    );
  });
  for (const [i, colours] of [
    ["ff7fa8", "ffe0ec"],
    ["8fe06a", "f2ffcf"],
    ["7f9dff", "e0eaff"],
    ["ffb347", "fff0c4"],
  ].entries()) {
    // Tentacles fold on their own joints when a stranger rushes past.
    const m = new Model();
    m.joint("root", null, [0, 0, 0]);
    m.joint("body", "root", [0, 0.1, 0]);
    m.add(
      lathe(
        [
          [0.3, 0],
          [0.24, 0.12],
          [0.22, 0.36],
          [0.31, 0.5],
          [0.26, 0.54],
          [0, 0.48],
        ],
        22,
        60,
      ),
      blend(colours[0], "5a3a6a", 0.35),
      { rough: 0.5 },
      "body",
    );
    m.add(
      ball(0.1, 12, 8).size(1, 0.4, 1).move(0, 0.52, 0),
      "ffd76a",
      { light: 1.1 },
      "body",
    );
    for (let row = 0; row < 2; row++) {
      const n = row ? 7 : 11;
      for (let j = 0; j < n; j++) {
        const a = ((j + row * 0.5) / n) * TAU;
        const base = polar(a, row ? 0.13 : 0.23, 0.5);
        const name = m.joint(`petal_${row}_${j}`, "body", base);
        const long = row ? 0.36 : 0.46;
        const path = spline(
          [
            base,
            polar(a, row ? 0.19 : 0.38, 0.5 + long * 0.55),
            polar(a, row ? 0.24 : 0.56, 0.5 + long),
          ] as Vec[],
          4,
        );
        m.add(
          tube(path, (t) => 0.05 - 0.016 * t, 8),
          (p) => blend(colours[0], colours[1], ease(0.62, 0.5 + long, p[1])),
          { rough: 0.45 },
          name,
        );
        m.add(
          ball(0.052, 10, 7).move(...path[path.length - 1]),
          colours[1],
          { light: 0.82 },
          name,
        );
      }
    }
    pack.model("anemone" + i, m);
  }
  build("garden_bed", (m) => {
    m.add(
      lathe(
        [
          [0.86, 0],
          [0.92, 0.3],
          [0.84, 0.4],
          [0.74, 0.38],
          [0.72, 0.28],
          [0, 0.32],
        ],
        26,
        30,
      ),
      (p) =>
        p[1] > 0.27 && Math.hypot(p[0], p[2]) < 0.73 ? "e9cf9a" : "c97f5f",
      { rough: 0.85 },
    );
    for (let i = 0; i < 12; i++) {
      const [x, , z] = polar((i / 12) * TAU, 0.9);
      m.add(ball(0.085, 9, 6).move(x, 0.24, z), i % 2 ? "ffd9b0" : "fff1dc", {
        rough: 0.4,
      });
    }
  });
  build("garden_table", (m) => {
    m.add(block(1.9, 0.09, 0.72, 0.03).move(0, 0.84, 0), "a9764a");
    for (const x of [-0.8, 0.8])
      m.add(block(0.1, 0.8, 0.6, 0.03).move(x, 0.42, 0), "7a5236");
    for (const [i, x] of [-0.68, -0.3, 0.08].entries()) {
      m.add(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.15, 0.2],
            [0.17, 0.21],
            [0.17, 0.25],
            [0.13, 0.24],
            [0, 0.2],
          ],
          16,
        ).move(x, 0.88, -0.06),
        ["e0785a", "4fa6a0", "d99a4a"][i],
      );
      kelp(
        m,
        [x, 1.1, -0.06],
        0.42 + i * 0.1,
        ["57b96a", "e0689a", "4fa6a0"][i],
        20 + i,
        4,
      );
    }
    // The can pours warm bubbles, because water is already everywhere.
    m.add(
      lathe(
        [
          [0, 0],
          [0.17, 0],
          [0.18, 0.05],
          [0.15, 0.3],
          [0.1, 0.31],
          [0, 0.28],
        ],
        18,
      ).move(0.6, 0.88, 0.05),
      "5fb8d9",
      { gold: 0.2 },
    );
    m.add(
      tube(
        [
          [0.74, 0.98, 0.05],
          [0.98, 1.2, 0.05],
        ],
        0.026,
        8,
      ),
      "5fb8d9",
      { gold: 0.2 },
    );
    m.add(
      ball(0.075, 12, 8)
        .size(0.5, 1, 1)
        .turn(0, 0, -0.75)
        .move(1.0, 1.22, 0.05),
      "5fb8d9",
      { gold: 0.2 },
    );
    m.add(ring(0.12, 0.018, 18, 6).move(0.45, 1.06, 0.05), "5fb8d9", {
      gold: 0.2,
    });
  });
  build("garden_fountain", (m) => {
    m.add(
      lathe(
        [
          [0.62, 0],
          [0.66, 0.24],
          [0.6, 0.32],
          [0.5, 0.28],
          [0, 0.26],
        ],
        26,
      ),
      "8fb8d0",
      { rough: 0.4 },
    );
    m.add(
      lathe(
        [
          [0.1, 0.24],
          [0.08, 0.7],
          [0.34, 0.86],
          [0.4, 0.95],
          [0.32, 0.92],
          [0, 0.84],
        ],
        22,
      ),
      "8fb8d0",
      { rough: 0.4 },
    );
    m.add(ball(0.17, 18, 12).move(0, 1.04, 0), "fffaf4", {
      rough: 0.15,
      glow: ["d9f8ff", 0.9],
    });
  });
  build("garden_pot", (m) => {
    for (const [x, z] of [
      [0.22, 0],
      [-0.11, 0.19],
      [-0.11, -0.19],
    ])
      m.add(
        tube(
          [
            [0, 1.0, 0],
            [x, 0.2, z],
          ],
          0.012,
          5,
        ),
        BRASS,
        GOLD,
      );
    m.add(
      lathe(
        [
          [0, 0],
          [0.15, 0.02],
          [0.24, 0.16],
          [0.25, 0.22],
          [0.2, 0.21],
          [0, 0.18],
        ],
        18,
      ),
      "e98aa0",
    );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const drop = 0.35 + 0.22 * Math.abs(Math.sin(i * 2.3));
      m.add(
        tube(
          spline(
            [
              polar(a, 0.14, 0.2),
              polar(a, 0.3, 0.24),
              polar(a, 0.34, 0.2 - drop),
            ] as Vec[],
            4,
          ),
          (t) => 0.03 * (1 - 0.5 * t),
          6,
        ),
        i % 2 ? "57b96a" : "8fdc7a",
      );
      m.add(
        ball(0.05, 9, 6).move(...(polar(a, 0.34, 0.18 - drop) as Vec)),
        i % 2 ? "ffd36a" : "ff9fc2",
        { light: 0.8 },
      );
    }
  });
}

function divingBell() {
  const profile: [number, number][] = [
    [4.62, 0],
    [4.78, 0.16],
    [4.72, 0.42],
    [4.52, 0.55],
    [4.44, 2.9],
    [4.26, 3.7],
    [3.55, 4.65],
    [2.2, 5.4],
    [0.95, 5.72],
    [0.9, 5.95],
    [0, 5.98],
  ];
  build("bell", (m) => {
    m.add(
      lathe(dense(profile), 100, 32).keep((p) => !insideDoor(p, 0.22)),
      (p) => {
        const rust =
          Math.sin(p[0] * 1.7 + p[1] * 2.3) * Math.sin(p[2] * 1.9 - p[1]);
        return blend(
          blend("c27a45", "d99557", ease(0.5, 5, p[1])),
          "5f9f8a",
          ease(0.25, 0.95, rust) * 0.55,
        );
      },
      { gold: 0.34 },
    );
    for (const [y, r] of [
      [2.6, 4.47],
      [0.55, 4.55],
      [4.2, 3.92],
    ]) {
      const loop = Array.from(
        { length: 73 },
        (_, i) => polar((i / 72) * TAU, r, y) as Vec,
      );
      if (y > 3.5) m.add(tube(loop, 0.1, 8), "8f5a35", { gold: 0.4 });
      else
        m.add(
          tube(
            loop
              .filter((p) => !insideDoor(p, 0.3))
              .sort(
                (a, b) =>
                  ((Math.atan2(a[0], a[2]) + TAU) % TAU) -
                  ((Math.atan2(b[0], b[2]) + TAU) % TAU),
              ),
            0.1,
            8,
          ),
          "8f5a35",
          { gold: 0.4 },
        );
      for (let i = 0; i < 30; i++) {
        const p = polar(((i + 0.5) / 30) * TAU, r + 0.09, y) as Vec;
        if (!insideDoor(p, 0.45))
          m.add(ball(0.065, 8, 6).move(...p), "ffd9a0", { gold: 0.5 });
      }
    }
    porch(m, 3.7, 5.05, "9a6038", BRASS, { gold: 0.3 });
    for (const a of [1.0, -1.0, 1.95, -1.95, 2.95])
      porthole(m, a, 1.62, 4.47, 0.6, BRASS, false, 0.04);
    // The beacon on top is the brightest thing on this side of the lake.
    m.add(
      lathe(
        [
          [0.82, 5.95],
          [0.86, 6.05],
          [0.6, 6.1],
        ],
        24,
      ),
      "8f5a35",
      { gold: 0.4 },
    );
    m.add(
      lathe(
        [
          [0.56, 6.08],
          [0.62, 6.4],
          [0.56, 6.95],
          [0, 7.0],
        ],
        24,
        60,
      ),
      "ffe0a0",
      { light: 1.6 },
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.add(
        tube(
          [
            polar(a, 0.66, 6.05),
            polar(a, 0.7, 6.5),
            polar(a, 0.6, 7.0),
          ] as Vec[],
          0.035,
          6,
        ),
        BRASS,
        GOLD,
      );
    }
    m.add(
      lathe(
        [
          [0.78, 6.98],
          [0.7, 7.08],
          [0.25, 7.42],
          [0.1, 7.5],
          [0, 7.5],
        ],
        24,
      ),
      "8f5a35",
      { gold: 0.4 },
    );
    m.add(ring(0.24, 0.06, 22, 8).move(0, 7.72, 0), "5c6b86", GOLD);
    // The old chain slackened long ago and now lies in the sand.
    const chain = spline(
      [
        [0.2, 7.85, -0.1],
        [1.6, 7.0, -1.2],
        [3.6, 4.7, -2.7],
        [5.0, 1.6, -3.6],
        [5.6, 0.1, -4.0],
        [6.4, 0.08, -3.4],
        [7.0, 0.08, -2.4],
      ],
      9,
    );
    chain.forEach((p, i) => {
      if (i % 2 === 0)
        m.add(
          ring(0.15, 0.04, 12, 6)
            .size(1, 1.5, 1)
            .turn(0.5, i % 4 ? 0.4 : 1.9, 0.7)
            .move(...p),
          "5c6b86",
          GOLD,
        );
    });
  });
  build("bell_room", (m) => {
    lining(m, {
      profile: [
        [4.2, 0],
        [4.2, 3.1],
        [3.95, 3.75],
        [3.05, 4.45],
        [1.6, 4.85],
        [0.02, 4.95],
      ],
      wall: (p) =>
        p[1] < 1.0
          ? "356a78"
          : p[1] < 1.1
            ? "ffcf8a"
            : blend("e0a468", "b56f42", ease(2, 4.8, p[1])),
      skirt: "24414f",
      grout: "24414f",
      floor: (m, r) =>
        boards(
          m,
          r,
          (x) => Math.sqrt(Math.max(0, r * r - x * x)),
          ["4a7888", "3f6a79", "547f8d"],
          0.6,
        ),
      ribs: { count: 8, tint: "8f5a35", finish: { gold: 0.4 } },
      windows: [1.0, -1.0, 1.95, -1.95, 2.95],
    });
    rug(m, 1.4, "24416a", "ffcf6a", "ffe9a8", 12);
    for (const [a, h] of [
      [2.45, 1.0],
      [2.62, 1.5],
      [-2.45, 1.25],
    ]) {
      m.add(
        tube([polar(a, 4.02, 0), polar(a, 4.02, 3.2)] as Vec[], 0.07, 8),
        "c9824f",
        { gold: 0.45 },
      );
      m.add(
        facing(slab(disc(0.19, 20), 0.07, 0.08), a + Math.PI, -3.9, h + 1),
        "fff8e6",
      );
      m.add(facing(ring(0.19, 0.03, 22, 7), a, 3.88, h + 1), BRASS, GOLD);
    }
  });
  build("bell_works", (m) => {
    // The great lens spreads one small flame over the whole street.
    m.add(
      lathe(
        [
          [0.7, FLOOR],
          [0.72, 0.16],
          [0.5, 0.24],
          [0.34, 0.7],
          [0.5, 0.82],
          [0.56, 0.9],
          [0, 0.92],
        ],
        22,
      ),
      "356a78",
    );
    for (let i = 0; i < 7; i++)
      m.add(
        ring(0.5 * Math.sin(mix(0.45, Math.PI - 0.45, i / 6)), 0.055, 32, 7)
          .turn(Math.PI / 2, 0, 0)
          .move(0, 1.5 - 0.5 * Math.cos(mix(0.45, Math.PI - 0.45, i / 6)), 0),
        "bff4ff",
        { rough: 0.12, glow: ["ffe0a0", 0.7] },
      );
    m.add(ball(0.24, 18, 12).move(0, 1.5, 0), "fff0b0", { light: 1.75 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      m.add(
        tube(
          spline(
            [
              polar(a, 0.34, 0.92),
              polar(a, 0.6, 1.5),
              polar(a, 0.3, 2.1),
            ] as Vec[],
            5,
          ),
          0.034,
          7,
        ),
        BRASS,
        GOLD,
      );
    }
    m.add(
      lathe(
        [
          [0.36, 2.08],
          [0.3, 2.2],
          [0.08, 2.35],
          [0, 2.4],
        ],
        20,
      ),
      BRASS,
      GOLD,
    );
  });
  build("bell_shelf", (m) => {
    m.add(block(2.1, 0.08, 0.5, 0.02).move(0, 0.75, 0), WOOD);
    m.add(block(2.1, 0.08, 0.5, 0.02).move(0, 1.62, 0), WOOD);
    for (const x of [-1.0, 1.0])
      m.add(block(0.08, 1.7, 0.5, 0.02).move(x, 0.88, 0), DARK);
    for (let i = 0; i < 6; i++) {
      const x = -0.72 + (i % 3) * 0.72;
      const y = i < 3 ? 0.79 : 1.66;
      const tint = ["ffd98a", "ffb0c8", "a8f0ff", "d9ffb0", "ffd98a", "e0c8ff"][
        i
      ];
      const on = i !== 1 && i !== 5;
      m.add(
        lathe(
          [
            [0.17, 0],
            [0.18, 0.04],
            [0.13, 0.06],
          ],
          16,
        ).move(x, y, 0),
        BRASS,
        GOLD,
      );
      m.add(
        lathe(
          [
            [0.12, 0.05],
            [0.16, 0.2],
            [0.11, 0.38],
            [0, 0.39],
          ],
          16,
          60,
        ).move(x, y, 0),
        on ? tint : "8f9db8",
        on ? { light: 1.25 } : { rough: 0.2 },
      );
      m.add(
        lathe(
          [
            [0.16, 0.38],
            [0.05, 0.47],
            [0, 0.48],
          ],
          16,
        ).move(x, y, 0),
        BRASS,
        GOLD,
      );
    }
    for (const [x, tint] of [
      [-0.62, "8fe06a"],
      [0.02, "6fe0d0"],
      [0.62, "8fe06a"],
    ] as const) {
      m.add(
        lathe(
          [
            [0.2, 0.06],
            [0.23, 0.2],
            [0.21, 0.48],
            [0.15, 0.55],
            [0, 0.55],
          ],
          18,
        ).move(x, 0, 0.02),
        tint,
        { rough: 0.15, glow: [tint, 1.1] },
      );
      m.add(drum(0.16, 0.17, 0.07, 14).move(x, 0.54, 0.02), WOOD);
    }
  });
  build("bell_bunk", (m) => {
    m.add(block(2.1, 0.32, 1.0, 0.06).move(0, 0.3, 0), "8f5a35", { gold: 0.2 });
    m.add(block(2.0, 0.2, 0.92, 0.09).move(0, 0.52, 0), "e9f2f0", {
      rough: 0.95,
    });
    m.add(
      block(1.35, 0.13, 0.98, 0.06).move(0.3, 0.62, 0),
      (p) => (Math.floor((p[0] + 5) * 3.2) % 2 ? "e0584a" : "24416a"),
      { rough: 0.95 },
    );
    m.add(ball(1, 16, 9).size(0.27, 0.13, 0.36).move(-0.72, 0.68, 0), CREAM, {
      rough: 0.95,
    });
    m.add(block(0.4, 0.5, 0.42, 0.03).move(-1.36, 0.3, 0.1), WOOD);
    m.add(
      block(0.3, 0.07, 0.22, 0.015).turn(0, 0.3, 0).move(-1.36, 0.59, 0.1),
      "e0584a",
    );
    cup(m, [-1.28, 0.55, 0.24], "5fb8d9", "8a4f2f", 0.9);
  });
  build("bell_log", (m) => {
    m.add(
      lathe(
        [
          [0.3, FLOOR],
          [0.09, 0.16],
          [0.07, 0.85],
          [0.14, 0.95],
        ],
        16,
      ),
      WOOD,
    );
    const lay = (shape: Shape) => shape.turn(-1.0, 0, 0).move(0, 1.08, 0.02);
    m.add(lay(block(0.86, 0.56, 0.06, 0.02)), DARK);
    for (const side of [-1, 1]) {
      m.add(
        lay(
          block(0.37, 0.5, 0.05, 0.02)
            .turn(0, side * 0.12, 0)
            .move(side * 0.19, 0, 0.055),
        ),
        CREAM,
      );
      for (let i = 0; i < 5; i++)
        m.add(
          lay(
            block(0.26, 0.012, 0.01, 0.002)
              .turn(0, side * 0.12, 0)
              .move(side * 0.19, 0.16 - i * 0.075, 0.085),
          ),
          "8a7f9a",
        );
    }
  });
}

// --------------------------------------------------------------- streets

function streets() {
  const lamp = pack.lamp([0, 1.98, 0]);
  build("lantern", (m) => {
    m.add(
      lathe(
        [
          [0.3, 0],
          [0.33, 0.1],
          [0.2, 0.2],
          [0.1, 0.3],
        ],
        18,
      ),
      "ffd9b8",
      { rough: 0.5 },
    );
    const stem = spline(
      [
        [0, 0.22, 0],
        [0.05, 0.8, 0],
        [-0.04, 1.3, 0],
        [0, 1.68, 0],
      ],
      6,
    );
    m.add(
      tube(stem, (t) => 0.095 - 0.03 * t, 10),
      (p) => blend("ff8a6b", "ffd0b0", ease(0.3, 1.6, p[1])),
      { rough: 0.5 },
    );
    for (const [y, side] of [
      [0.75, 1],
      [1.12, -1],
    ])
      m.add(
        tube(
          spline(
            [
              [0.02, y, 0],
              [side * 0.16, y + 0.1, 0.03],
              [side * 0.2, y + 0.26, 0.05],
            ],
            4,
          ),
          (t) => 0.045 * (1 - 0.5 * t),
          7,
        ),
        "ffb79a",
        { rough: 0.5 },
      );
    m.add(
      lathe(
        [
          [0.06, 1.62],
          [0.17, 1.7],
          [0.2, 1.76],
        ],
        16,
      ),
      BRASS,
      GOLD,
    );
    m.add(ball(0.21, 20, 14).move(0, 1.94, 0), "ffe6a4", { light: 1.6, lamp });
    const hood = sheet(
      (u, v) => {
        const a = u * TAU;
        const b = (v * Math.PI) / 2;
        const r = 0.38 * Math.cos(b) * (1 + 0.07 * Math.abs(Math.cos(a * 5)));
        return [-r * Math.sin(a), 2.08 + 0.23 * Math.sin(b), -r * Math.cos(a)];
      },
      40,
      7,
    );
    m.add(
      hood,
      (p) =>
        Math.abs(Math.cos(Math.atan2(p[0], p[2]) * 5)) > 0.4
          ? "ff8fa8"
          : "fff1e2",
      { style: "both", rough: 0.35 },
    );
    m.add(ball(0.06, 10, 8).move(0, 2.35, 0), BRASS, GOLD);
  });
  // Round stones and halves of old shells trodden into the sand.
  for (let n = 0; n < 3; n++) {
    build("stones" + n, (m) => {
      const roll = dice(300 + n * 17);
      for (let i = 0; i < 5; i++) {
        const x =
          -0.95 + (i % 2) * 1.05 + roll(-0.18, 0.18) + (i === 4 ? 1.25 : 0);
        const z =
          -0.9 +
          Math.floor(i / 2) * 0.88 +
          roll(-0.12, 0.12) +
          (i === 4 ? -0.7 : 0);
        const r = roll(0.34, 0.5);
        const outline = Array.from({ length: 11 }, (_, j) => {
          const a = (j / 11) * TAU;
          const k =
            r * (1 + 0.12 * Math.sin(a * 2 + i) + 0.05 * Math.cos(a * 3));
          return [k * Math.cos(a), k * 0.86 * Math.sin(a)] as [number, number];
        });
        m.add(
          slab(outline, 0.07, 0.12)
            .turn(-Math.PI / 2, 0, 0)
            .move(x, 0.045, z),
          ["6fd6e8", "4fb0dc", "a6ecf0", "fff1dc", "7fc0f0"][(i + n) % 5],
          { rough: 0.55 },
        );
      }
    });
  }
  build("playground", (m) => {
    // A spire shell turned into a slide, with a chute around its side.
    const spire: [number, number][] = [
      [0.95, 0],
      [1.02, 0.35],
      [0.9, 0.78],
      [0.98, 0.95],
      [0.86, 1.4],
      [0.7, 1.62],
      [0.78, 1.8],
      [0.62, 2.2],
      [0.46, 2.4],
      [0.52, 2.55],
      [0.34, 2.95],
      [0.12, 3.35],
      [0, 3.42],
    ];
    m.add(
      lathe(dense(spire, 0.1), 40, 50),
      (p) =>
        blend("7fd0d8", "fff2df", ease(-0.1, 0.45, Math.sin(p[1] * 4.4 - 0.4))),
      { rough: 0.35 },
    );
    const turn = (t: number) => mix(2.5, -1.35, t);
    const drop = (t: number) => mix(1.95, 0.24, Math.pow(t, 1.15));
    const chute = sheet(
      (u, v) => {
        const a = turn(v);
        const across = mix(-1, 1, u);
        const r = mix(1.12, 1.62, v) + 0.34 * across;
        return [
          r * Math.sin(a),
          drop(v) + 0.26 * across * across,
          r * Math.cos(a),
        ];
      },
      10,
      40,
      60,
    );
    m.add(chute, "ffb0c4", { rough: 0.25, style: "both" });
    for (const side of [-1, 1]) {
      const rail = Array.from({ length: 33 }, (_, i): Vec => {
        const t = i / 32;
        const r = mix(1.12, 1.62, t) + 0.34 * side;
        return [r * Math.sin(turn(t)), drop(t) + 0.27, r * Math.cos(turn(t))];
      });
      m.add(tube(rail, 0.045, 8), "fff3e4", { rough: 0.3 });
    }
    // Pearls for steps lead up to the start of the chute.
    for (let i = 0; i < 6; i++) {
      const a = 3.95 - i * 0.24;
      const r = 1.14 + 0.05 * i;
      m.add(
        ball(0.2, 16, 10)
          .size(1, 0.62, 1)
          .move(r * Math.sin(a), 0.16 + i * 0.32, r * Math.cos(a)),
        "f4e8ff",
        { rough: 0.2 },
      );
    }
    // A scallop swing hangs from an arch of driftwood beside it.
    const arch: Vec[] = [
      [-3.9, 0, 0.5],
      [-3.7, 1.5, 0.45],
      [-3.2, 2.45, 0.4],
      [-2.6, 2.62, 0.35],
      [-2.0, 2.4, 0.35],
      [-1.6, 1.5, 0.4],
      [-1.45, 0, 0.45],
    ];
    m.add(
      tube(spline(arch, 6), (t) => 0.115 - 0.05 * Math.sin(t * Math.PI), 10),
      "b98058",
    );
    for (const x of [-2.98, -2.3]) {
      m.add(
        tube(
          [
            [x, 2.55, 0.38],
            [x, 0.72, 0.4],
          ],
          0.02,
          6,
        ),
        "fff1dc",
      );
    }
    const seat = sheet(
      (u, v) => {
        const a = u * TAU;
        const r = v * (0.46 + 0.02 * Math.cos(a * 12));
        return [
          -2.64 - r * Math.sin(a),
          0.6 + 0.2 * v * v,
          0.4 - r * 0.8 * Math.cos(a),
        ];
      },
      48,
      6,
      60,
    );
    m.add(
      seat,
      (p) =>
        Math.sin(Math.atan2(p[0] + 2.64, p[2] - 0.4) * 12) > 0
          ? "ffd36a"
          : "ffe6ae",
      { rough: 0.35, style: "both" },
    );
    kelp(m, [-3.75, 0, -0.35], 1.5, "54b48a", 12, 4);
    kelp(m, [1.5, 0, -0.95], 1.2, "3fa38f", 17, 4);
  });
  build("clam_seat", (m) => {
    const back = sheet(
      (u, v) => {
        const a = mix(0.06, Math.PI - 0.06, u);
        const r = v * (0.95 + 0.06 * Math.abs(Math.cos(a * 7)));
        return [
          0.98 * r * Math.cos(a),
          0.42 + 0.86 * r * Math.sin(a),
          -0.3 - 0.22 * v * v + 0.1 * Math.sin(v * Math.PI),
        ];
      },
      56,
      8,
    );
    m.add(
      back,
      (p) =>
        Math.abs(Math.cos(Math.atan2(p[1] - 0.42, p[0]) * 7)) < 0.3
          ? "fff1e2"
          : "ffb0c0",
      { style: "both", rough: 0.35 },
    );
    m.add(ball(1, 26, 12).size(0.95, 0.2, 0.5).move(0, 0.34, 0.02), "fff1e2", {
      rough: 0.35,
    });
    m.add(
      ball(1, 24, 10).size(0.78, 0.13, 0.36).move(0, 0.47, 0.04),
      "c9698f",
      { rough: 0.95 },
    );
    for (const side of [-1, 1])
      m.add(drum(0.09, 0.13, 0.24, 12).move(side * 0.55, 0.02, 0.05), "8a4f7a");
  });
  build("washing", (m) => {
    for (const side of [-1, 1])
      m.add(
        tube(
          [
            [side * 1.7, 0, 0],
            [side * 1.7, 2.1, 0],
          ],
          (t) => 0.07 - 0.02 * t,
          9,
        ),
        "ff9a7a",
      );
    m.add(
      tube(
        spline(
          [
            [-1.7, 2.02, 0],
            [0, 1.78, 0],
            [1.7, 2.02, 0],
          ],
          8,
        ),
        0.014,
        5,
      ),
      CREAM,
    );
    [
      ["7ff0e6", 0.42],
      ["ff8fb8", 0.34],
      ["ffd36a", 0.36],
      ["b7e06a", 0.3],
    ].forEach(([tint, size], i) => {
      const x = -1.05 + i * 0.7;
      const w = size as number;
      const shirt = sheet(
        (u, v) => [
          x + (u - 0.5) * w * (1 + 0.55 * ease(0.62, 0.8, v)),
          1.82 - 0.03 * Math.abs(i - 1.5) - (1 - v) * w * 1.25 + 0.03,
          0.05 * Math.sin(u * 5 + v * 4 + i),
        ],
        8,
        8,
      );
      m.add(shirt, (p) => (p[1] < 1.82 - w * 1.1 ? CREAM : (tint as string)), {
        style: "both",
        rough: 0.95,
      });
    });
  });
  build("board", (m) => {
    for (const side of [-1, 1])
      m.add(block(0.13, 1.9, 0.13, 0.03).move(side * 0.72, 0.95, 0), WOOD);
    m.add(block(1.6, 1.02, 0.09, 0.03).move(0, 1.28, 0), "3d8f8a");
    m.add(
      sheet(
        (u, v) => [
          mix(-1, 1, u),
          1.82 + 0.3 * Math.sin(Math.PI * u) + (v - 0.5) * 0.09,
          mix(-0.22, 0.22, v),
        ],
        20,
        2,
      ),
      "ff9a7a",
      { style: "both" },
    );
    for (const [x, y, w, tint] of [
      [-0.42, 1.42, 0.46, CREAM],
      [0.3, 1.48, 0.52, "ffe9b0"],
      [-0.3, 1.0, 0.56, "dff3ff"],
      [0.42, 1.02, 0.36, "ffd9e6"],
    ] as const) {
      m.add(
        block(w, 0.3, 0.02, 0.005)
          .turn(0, 0, x * 0.12)
          .move(x, y, 0.06),
        tint,
      );
      m.add(ball(0.03, 8, 6).move(x, y + 0.12, 0.08), "e0483f");
      for (let i = 0; i < 2; i++)
        m.add(
          block(w * 0.62, 0.02, 0.01, 0.002).move(
            x,
            y - 0.02 - i * 0.07,
            0.074,
          ),
          "8a7f9a",
        );
    }
  });
  // The lens can rise 4.04 m above the square. Leave clearance below
  // the centre of the cord even for the longest paper tassel.
  const mastHead = 6.12;
  build("mast", (m) => {
    m.add(
      lathe(
        [
          [0.34, 0],
          [0.36, 0.12],
          [0.16, 0.26],
          [0.09, 0.4],
        ],
        18,
      ),
      "fff0dc",
      { rough: 0.4 },
    );
    m.add(
      tube(
        [
          [0, 0.3, 0],
          [0, mastHead - 0.22, 0],
        ],
        (t) => 0.085 - 0.03 * t,
        10,
      ),
      (p) =>
        Math.sin(p[1] * 7 + Math.atan2(p[0], p[2])) > 0 ? "ff8fa8" : "fff1e2",
      { rough: 0.4 },
    );
    m.add(
      slab(star(5, 0.24, 0.11), 0.07, 0.12).move(0, mastHead, 0),
      BRASS,
      GOLD,
    );
  });
  // The paper lights hang from a cord between the two masts. The scene
  // places them along the same curve, 9.2 m wide and 1 m deep.
  build("cord", (m) => {
    const at = (u: number): Vec => [
      -4.6 + 9.2 * u,
      mastHead - (1 - (2 * u - 1) ** 2),
      0,
    ];
    m.add(
      tube(
        Array.from({ length: 33 }, (_, i) => at(i / 32)),
        0.022,
        6,
      ),
      "fff1dc",
    );
    for (let i = 0; i < 14; i++) {
      const [x, y] = at((i + 0.5) / 14);
      const flag = slab(
        [
          [-0.11, 0],
          [0, -0.26],
          [0.11, 0],
        ],
        0.016,
        0.1,
      );
      m.add(
        flag.turn(0, 0, 0.42 * ((i + 0.5) / 7 - 1)).move(x, y - 0.01, 0),
        ["ff8fa8", "ffd86b", "7fd6ff", "b9f0c0"][i % 4],
      );
    }
  });
  const bulb = pack.lamp([0, -0.22, 0]);
  for (const [i, tint] of [
    "ff8f7a",
    "ffd15a",
    "9fe86a",
    "6fe6f0",
    "a9a0ff",
    "ff9fe0",
  ].entries()) {
    build("paper" + i, (m) => {
      const globe = sheet(
        (u, v) => {
          const a = u * TAU;
          const b = v * Math.PI;
          const r = 0.17 * Math.sin(b) * (1 + 0.06 * Math.cos(a * 10));
          return [
            -r * Math.sin(a),
            -0.22 - 0.19 * Math.cos(b),
            -r * Math.cos(a),
          ];
        },
        40,
        10,
        60,
      );
      m.add(globe, tint, { light: 1.35, lamp: bulb });
      m.add(drum(0.055, 0.07, 0.04, 12).move(0, -0.05, 0), BRASS, GOLD);
      m.add(
        tube(
          [
            [0, 0, 0],
            [0, -0.05, 0],
          ],
          0.01,
          5,
        ),
        BRASS,
        GOLD,
      );
      for (let j = 0; j < 3; j++)
        m.add(
          tube(
            [
              [0.03 * (j - 1), -0.4, 0],
              [0.04 * (j - 1), -0.56 - 0.03 * (j % 2), 0],
            ],
            0.009,
            5,
          ),
          tint,
        );
    });
  }
  build("tea_tray", (m) => {
    m.add(
      lathe(
        [
          [0, 0],
          [0.24, 0],
          [0.31, 0.04],
          [0.29, 0.045],
          [0.23, 0.02],
          [0, 0.02],
        ],
        26,
      ),
      "ffc662",
      GOLD,
    );
    m.add(
      lathe(
        [
          [0, 0.02],
          [0.08, 0.02],
          [0.1, 0.04],
          [0.155, 0.17],
          [0.165, 0.25],
          [0.145, 0.25],
          [0.13, 0.17],
          [0, 0.07],
        ],
        22,
      ),
      "fff6ea",
      { rough: 0.25 },
    );
    m.add(
      ring(0.152, 0.012, 26, 6)
        .turn(Math.PI / 2, 0, 0)
        .move(0, 0.2, 0),
      "ff7f8e",
    );
    m.add(ring(0.06, 0.018, 16, 7).move(0.2, 0.15, 0), "fff6ea", {
      rough: 0.25,
    });
  });
  build("tea_level", (m) =>
    m.add(slab(disc(0.14, 22), 0.014).turn(-Math.PI / 2, 0, 0), "d9743f", {
      light: 0.8,
    }),
  );
  build("letter", (m) => {
    bottle(m, [0, 0, 0], "9ff0e0", 0.46);
    m.add(
      slab(star(5, 0.05, 0.022), 0.03, 0.12).move(0, 0.42, 0.05),
      "ffc662",
      GOLD,
    );
  });
  build("spark", (m) => m.add(ball(0.085, 14, 10), "ffe9a0", { light: 1.8 }));
}

function signs() {
  build("sign_tea", (m) =>
    sign(m, "3a8f9c", BRASS, (n) => {
      badge(
        n,
        slab(
          [
            [-0.17, 0.1],
            [-0.12, -0.13],
            [0.12, -0.13],
            [0.17, 0.1],
          ],
          0.05,
          0.1,
        ),
        CREAM,
      );
      badge(n, ring(0.075, 0.022, 16, 6).move(0.19, 0.01, 0), CREAM);
      for (const x of [-0.07, 0.05])
        badge(
          n,
          tube(
            spline(
              [
                [x, 0.15, 0],
                [x + 0.03, 0.2, 0],
                [x, 0.26, 0],
              ],
              4,
            ),
            0.014,
            5,
          ),
          CREAM,
        );
    }),
  );
  build("sign_star", (m) =>
    sign(m, "2d2a78", BRASS, (n) =>
      badge(n, slab(star(5, 0.27, 0.12), 0.05, 0.12), "ffd76a", { light: 1.1 }),
    ),
  );
  build("sign_snail", (m) =>
    sign(m, "f2a08a", BRASS, (n) => {
      const curl = Array.from({ length: 34 }, (_, i) => {
        const a = (i / 33) * 2.2 * TAU;
        const r = 0.23 * (1 - i / 36);
        return [r * Math.cos(a), r * Math.sin(a), 0] as Vec;
      });
      badge(
        n,
        tube(curl, (t) => 0.042 - 0.024 * t, 7),
        "fff1dc",
      );
    }),
  );
  build("sign_crab", (m) =>
    sign(m, "49a9a8", BRASS, (n) => {
      badge(
        n,
        ball(0.14, 14, 8).size(1.25, 0.8, 0.35).move(0, -0.04, 0),
        "f0764a",
      );
      for (const side of [-1, 1]) {
        badge(
          n,
          ball(0.075, 10, 7)
            .size(1, 1.2, 0.4)
            .move(side * 0.21, 0.11, 0),
          "f0764a",
        );
        badge(
          n,
          tube(
            [
              [side * 0.13, 0, 0],
              [side * 0.2, 0.06, 0],
            ],
            0.022,
            6,
          ),
          "f0764a",
        );
        badge(n, ball(0.028, 8, 6).move(side * 0.05, 0.11, 0), CREAM);
      }
    }),
  );
  build("sign_post", (m) =>
    sign(m, "e0483f", BRASS, (n) => {
      badge(n, block(0.42, 0.27, 0.05, 0.02), CREAM);
      badge(
        n,
        tube(
          [
            [-0.2, 0.12, 0.03],
            [0, -0.02, 0.03],
            [0.2, 0.12, 0.03],
          ],
          0.014,
          5,
        ),
        "b88a5a",
      );
    }),
  );
  build("sign_pearl", (m) =>
    sign(m, "a8506f", BRASS, (n) => {
      badge(
        n,
        slab(
          disc(0.24, 18).map(([x, y]) => [x, Math.max(-0.1, y)]),
          0.05,
          0.1,
        ),
        "ffc0cf",
      );
      badge(n, ball(0.095, 14, 9).move(0, -0.04, 0), "fffaf4", { rough: 0.15 });
    }),
  );
  build("sign_flower", (m) =>
    sign(m, "3f8f6a", BRASS, (n) => {
      for (let j = 0; j < 6; j++)
        badge(
          n,
          ball(0.08, 10, 6)
            .size(1, 1.35, 0.4)
            .move(0, 0.14, 0)
            .turn(0, 0, (j / 6) * TAU),
          "ff9fc2",
        );
      badge(n, ball(0.075, 12, 8), "ffd76a");
    }),
  );
  build("sign_lamp", (m) =>
    sign(m, "24416a", BRASS, (n) => {
      badge(n, ball(0.13, 14, 9).size(1, 1.15, 0.4), "ffe0a0", { light: 1.3 });
      for (let j = 0; j < 8; j++)
        badge(
          n,
          block(0.028, 0.09, 0.04, 0.008)
            .move(0, 0.24, 0)
            .turn(0, 0, (j / 8) * TAU),
          "ffcf6a",
        );
    }),
  );
}

function parlours() {
  // New fittings for the two cottages that were already open.
  build("cosy", (m) => {
    m.add(block(1.7, 0.95, 0.66, 0.05).move(0, 0.53, 0), "a85a4a");
    m.add(block(1.84, 0.1, 0.78, 0.03).move(0, 1.03, 0), "ffd9a8", {
      rough: 0.4,
    });
    for (const x of [-0.55, 0, 0.55])
      m.add(slab(disc(0.2, 18), 0.05).move(x, 0.55, 0.34), "ffc9a0");
    for (const [x, tint] of [
      [-0.62, "ff9fb0"],
      [-0.34, "9ff0e0"],
      [-0.06, "ffe08a"],
    ] as const)
      cup(m, [x, 1.08, 0.12], tint);
    m.add(
      lathe(
        [
          [0, 0],
          [0.14, 0.01],
          [0.23, 0.12],
          [0.24, 0.22],
          [0.16, 0.34],
          [0.08, 0.37],
          [0, 0.42],
        ],
        22,
        60,
      ).move(0.5, 1.08, 0),
      "49c5c0",
      { rough: 0.25 },
    );
    m.add(
      tube(
        spline(
          [
            [0.7, 1.22, 0],
            [0.84, 1.3, 0],
            [0.9, 1.44, 0],
          ],
          4,
        ),
        (t) => 0.05 - 0.02 * t,
        9,
      ),
      "49c5c0",
      { rough: 0.25 },
    );
    m.add(ring(0.12, 0.026, 18, 7).move(0.24, 1.28, 0), "49c5c0", {
      rough: 0.25,
    });
  });
  build("tea_lamp", (m) => {
    m.add(
      tube(
        [
          [0, 1.2, 0],
          [0, 0.18, 0],
        ],
        0.012,
        5,
      ),
      BRASS,
      GOLD,
    );
    jelly(m, [0, 0, 0], "ffd9a0", 1.35);
  });
  build("star_nook", (m) => {
    // A reading chair and a stack of atlases for long nights.
    m.add(ball(1, 22, 12).size(0.62, 0.3, 0.58).move(0, 0.42, 0), "5a56b8", {
      rough: 0.95,
    });
    const back = sheet(
      (u, v) => {
        const a = mix(-1.25, 1.25, u);
        return [
          0.66 * Math.sin(a),
          0.42 + v * 0.98 * Math.cos(a * 0.62),
          -0.5 * Math.cos(a) - 0.1 * v,
        ];
      },
      20,
      8,
    );
    m.add(back, (p) => (Math.sin(p[0] * 17) > 0.75 ? "ffd76a" : "4a469f"), {
      style: "both",
      rough: 0.95,
    });
    for (const [x, z] of [
      [-0.38, 0.32],
      [0.38, 0.32],
      [-0.38, -0.34],
      [0.38, -0.34],
    ])
      m.add(ball(0.09, 10, 7).move(x, 0.1, z), BRASS, GOLD);
    for (const [i, tint] of [
      "e0584a",
      "3d8f8a",
      "ffcf6a",
      "8f6ae0",
      "3f7df5",
    ].entries())
      m.add(
        block(0.52 - i * 0.03, 0.1, 0.38, 0.02)
          .turn(0, i * 0.37, 0)
          .move(0.98, 0.12 + i * 0.105, 0.05),
        tint,
      );
  });
}

snail();
nautilus();
boat();
workshop();
conservatory();
divingBell();
streets();
signs();
parlours();
await villagers(pack);
await pack.write("village");
