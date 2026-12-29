// Furniture of the four new classrooms. Rooms open towards local +Z. Desks
// keep the size of the older classrooms, so pupils sit down the same way.
import { circle, paint, type Point, type Surface } from "ref/castle/stonework";
import type { Hall } from "./keep";
import { study } from "./summit_plan";

const sides = [-1, 1] as const;
const quarter = Math.PI / 2;

/** Desk rows of the two rectangular rooms: centre X and Z. */
export const desks: [number, number][] = [-3.5, -6.6].flatMap((z) =>
  sides.map((s): [number, number] => [s * 3.7, z]),
);
/** Round tables of divination around the inlaid stars. */
export const tables: [number, number][] = [
  [-3.5, 1.7],
  [3.5, 1.7],
  [-3.7, -1.9],
  [3.7, -1.9],
];
/** Cauldron benches of the cellar. */
export const benches: [number, number][] = [-3.6, -7].flatMap((z) =>
  [0.2, 4].map((x): [number, number] => [x, z]),
);

/** Snow paint melts in spring, paper and chalk stay. */
const cream = (hall: Hall) => paint(hall.p.moulding.material, 0xf5f0e6);

const at = (r: number, a: number, y = 0): Point => [
  Math.sin(a) * r,
  y,
  Math.cos(a) * r,
];

function orb(hall: Hall, surface: Surface, r: number, y: number, faces = 14) {
  const rows = 7;
  for (let i = 0; i < rows; i++) {
    const a = (Math.PI * i) / rows - quarter;
    const b = (Math.PI * (i + 1)) / rows - quarter;
    hall.m.taper(
      surface,
      y + Math.sin(a) * r,
      y + Math.sin(b) * r,
      Math.cos(a) * r,
      Math.cos(b) * r,
      faces,
      0.74 + 0.05 * i,
      0.8 + 0.05 * i,
    );
  }
}

function desk(hall: Hall, tint: number) {
  const { m, p } = hall;
  m.block(hall.wood, 0, 0.9, 0, 2.46, 0.09, 0.94, 1.1);
  m.block(p.gold, 0, 0.84, 0.46, 2.4, 0.04, 0.03);
  m.block(hall.wood, 0, 0.46, -0.4, 2.3, 0.8, 0.06, 0.8);
  for (const s of sides) {
    m.block(hall.wood, s * 1.12, 0.44, 0, 0.1, 0.86, 0.84, 0.86);
    // An open book and an inkwell at each place.
    m.local(s * 0.55, 0.955, 0.12, s * 0.09, () => {
      for (const q of sides) {
        m.face(
          cream(hall),
          [q < 0 ? -0.24 : 0, q < 0 ? 0.02 : 0.05, 0.16],
          [q < 0 ? 0 : 0.24, q < 0 ? 0.05 : 0.02, 0.16],
          [q < 0 ? 0 : 0.24, q < 0 ? 0.05 : 0.02, -0.16],
          [q < 0 ? -0.24 : 0, q < 0 ? 0.02 : 0.05, -0.16],
          1,
          1,
          0.92,
        );
      }
    });
    m.local(s * 1, 0.945, -0.2, 0, () => {
      m.taper(paint(p.dark.material, tint), 0, 0.12, 0.07, 0.05, 8);
      m.beam(cream(hall), [0, 0.08, 0], [0.1, 0.34, 0], 0.025, 0.008);
    });
  }
  m.block(hall.wood, 0, 0.55, 0.96, 2.12, 0.07, 0.43, 1.05);
  for (const s of sides) {
    m.block(hall.wood, s * 0.94, 0.27, 0.96, 0.08, 0.52, 0.36, 0.8);
  }
}

function lectern(hall: Hall) {
  const { m, p, d } = hall;
  m.taper(p.moulding, 0, 0.12, 0.4, 0.34, 8);
  m.taper(hall.wood, 0.12, 1, 0.13, 0.11, 8);
  m.taper(p.gold, 0.94, 1.02, 0.17, 0.2, 8);
  m.face(
    hall.wood,
    [-0.42, 1.02, 0.28],
    [0.42, 1.02, 0.28],
    [0.42, 1.28, -0.26],
    [-0.42, 1.28, -0.26],
  );
  m.face(
    cream(hall),
    [-0.34, 1.05, 0.23],
    [0.34, 1.05, 0.23],
    [0.34, 1.29, -0.2],
    [-0.34, 1.29, -0.2],
    1,
    1,
    0.92,
  );
  m.local(0, 0.6, 0.14, 0, () => d.sparkle(0, 0, 0, 0.15, true));
}

function slate(hall: Hall, width: number, height: number, draw: () => void) {
  const { m, p } = hall;
  m.block(hall.wood, 0, height / 2, 0.02, width + 0.24, height + 0.24, 0.1);
  m.block(hall.night, 0, height / 2, 0.08, width, height, 0.03, 0.8);
  for (const s of sides) {
    m.block(p.gold, (s * width) / 2, height / 2, 0.1, 0.045, height, 0.03);
    m.block(p.gold, 0, height / 2 + (s * height) / 2, 0.1, width, 0.045, 0.03);
  }
  m.local(0, height / 2, 0.11, 0, draw);
}

function stroke(hall: Hall, points: [number, number][], width = 0.035) {
  const { m } = hall;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    m.beam(cream(hall), [a[0], a[1], 0.01], [b[0], b[1], 0.01], width, 0.02);
  }
}

function plinth(hall: Hall, height: number, radius = 0.42) {
  const { m, p } = hall;
  m.taper(p.moulding, 0, 0.16, radius * 1.2, radius * 1.1, 8, 0.8, 1);
  m.taper(p.pale, 0.16, height - 0.12, radius * 0.84, radius * 0.8, 8, 0.8, 1);
  m.taper(p.gold, height - 0.12, height - 0.05, radius, radius * 1.04, 8);
  m.taper(p.moulding, height - 0.05, height, radius * 1.04, radius, 8, 1, 1, true);
}

/** A gilded animal. The same body wears other ears, tails and beaks. */
function beast(hall: Hall, kind: "mouse" | "cat" | "fox" | "owl" | "eagle") {
  const { m, p } = hall;
  const coat = {
    mouse: 0x9a94a6,
    cat: 0x3c3546,
    fox: 0xb9592c,
    owl: 0x8b6748,
    eagle: 0x6a4a34,
  }[kind];
  const fur = paint(p.dark.material, coat);
  const light = paint(p.dark.material, 0xe9dcc8);
  const upright = kind === "owl" || kind === "eagle";
  m.local(0, 0.24, 0, 0, () => orb(hall, fur, 0.24, 0, 12));
  m.local(0, upright ? 0.4 : 0.36, 0.1, 0, () => orb(hall, light, 0.15, 0, 10));
  m.local(0, 0.58, 0.08, 0, () => {
    orb(hall, kind === "eagle" ? light : fur, 0.18, 0, 12);
    for (const s of sides) {
      if (kind === "mouse") {
        m.local(s * 0.15, 0.16, -0.02, s * 0.5, () => orb(hall, fur, 0.1, 0, 8));
      } else if (kind !== "eagle") {
        m.triangle(fur, [s * 0.04, 0.12, 0], [s * 0.18, 0.1, 0], [
          s * 0.15,
          0.33,
          -0.01,
        ]);
        m.triangle(fur, [s * 0.18, 0.1, 0], [s * 0.04, 0.12, 0], [
          s * 0.15,
          0.33,
          -0.01,
        ]);
      }
      m.local(s * 0.075, 0.04, 0.15, 0, () =>
        orb(hall, kind === "owl" ? p.glint : p.gold, kind === "owl" ? 0.05 : 0.028, 0, 8),
      );
    }
    m.taper(
      upright ? p.gold : light,
      -0.05,
      0.01,
      0.05,
      0.04,
      6,
      1,
      1,
    );
    m.beam(
      upright ? p.gold : light,
      [0, -0.03, 0.13],
      [0, upright ? -0.1 : -0.04, kind === "fox" ? 0.31 : 0.24],
      upright ? 0.06 : 0.08,
    );
  });
  if (kind === "owl" || kind === "eagle") {
    for (const s of sides) {
      m.beam(fur, [s * 0.2, 0.44, 0], [s * 0.24, 0.1, -0.08], 0.09, 0.24);
    }
  } else {
    const bend: Point[] = [
      [0, 0.12, -0.2],
      [0.16, 0.14, -0.36],
      [0.32, 0.3, -0.34],
      [0.34, 0.5, -0.26],
    ];
    const thick = { mouse: 0.03, cat: 0.07, fox: 0.15 }[kind];
    for (let i = 1; i < bend.length; i++) {
      m.beam(i === 3 && kind === "fox" ? light : fur, bend[i - 1], bend[i], thick);
    }
    for (const s of sides) {
      m.beam(fur, [s * 0.12, 0.28, 0.14], [s * 0.12, 0, 0.2], 0.09);
    }
  }
}

function mirror(hall: Hall) {
  const { m, p, d } = hall;
  const glass = paint(p.pane.material, 0x9fd8ff, 1, 1.5);
  m.block(p.moulding, 0, 0.1, 0, 2, 0.2, 0.8, 0.8, 1);
  for (const s of sides) {
    m.block(p.gold, s * 0.9, 1.5, 0, 0.14, 2.7, 0.16);
    m.local(s * 0.9, 2.85, 0, 0, () => orb(hall, p.gold, 0.14, 0.05, 8));
  }
  m.local(0, 0.36, 0, 0, () => {
    d.vault(p.gold, 1.5, 1, 0.12, 1.7, 0.02, 0.1, 6);
    m.face(
      paint(p.dark.material, 0x415d91),
      [-0.75, 0, 0.04],
      [0.75, 0, 0.04],
      [0.75, 1.75, 0.04],
      [-0.75, 1.75, 0.04],
      1,
      1,
      0.9,
      1.5,
    );
    m.triangle(
      paint(p.dark.material, 0x6b8cc4),
      [-0.75, 1.75, 0.04],
      [0.75, 1.75, 0.04],
      [0, 2.62, 0.04],
    );
    m.block(p.gold, 0, 0, 0.06, 1.7, 0.1, 0.12);
    for (const [x, y, size] of [
      [-0.35, 1.8, 0.12],
      [0.3, 1.2, 0.18],
      [-0.1, 0.6, 0.09],
    ]) {
      d.sparkle(x, y, 0.08, size);
    }
  });
  void glass;
}

export function transfiguration(hall: Hall) {
  const { m, p } = hall;
  const far = -study.depth;
  for (const [x, z] of desks) {
    m.local(x, 0, z, 0, () => desk(hall, 0x7a3f63));
  }
  // The lesson on the board: a cup, a star and a mouse in a circle.
  m.local(0, 1.5, far + 0.05, 0, () =>
    slate(hall, 3.3, 2.3, () => {
      stroke(hall, [
        [-1.4, -0.3],
        [-1.32, -0.62],
        [-0.86, -0.62],
        [-0.78, -0.3],
        [-1.4, -0.3],
      ]);
      stroke(hall, [
        [-0.78, -0.36],
        [-0.6, -0.44],
        [-0.82, -0.54],
      ]);
      for (const s of sides) {
        const a = s < 0 ? -0.45 : 0.32;
        stroke(hall, [
          [a - 0.12, -0.4],
          [a + 0.14, -0.4],
        ]);
        stroke(hall, [
          [a + 0.04, -0.31],
          [a + 0.14, -0.4],
          [a + 0.04, -0.49],
        ]);
      }
      hall.d.sparkle(-0.02, -0.4, 0.01, 0.2);
      const body: [number, number][] = [];
      for (let i = 0; i <= 14; i++) {
        const a = (circle * i) / 14;
        body.push([1.02 + 0.27 * Math.cos(a), -0.44 + 0.17 * Math.sin(a)]);
      }
      stroke(hall, body);
      stroke(hall, [
        [0.76, -0.46],
        [0.62, -0.3],
        [0.5, -0.36],
      ]);
      const ring: [number, number][] = [];
      for (let i = 0; i <= 28; i++) {
        const a = (circle * i) / 28;
        ring.push([0.46 * Math.cos(a), 0.52 + 0.46 * Math.sin(a)]);
      }
      stroke(hall, ring);
      stroke(hall, [
        [0, 0.98],
        [0.4, 0.29],
        [-0.4, 0.29],
        [0, 0.98],
      ]);
    }),
  );
  m.local(1.75, 0, -9.35, Math.PI, () => lectern(hall));
  m.local(-3.5, 0, far + 1.1, 0.35, () => mirror(hall));
  // One object goes through four shapes along the window wall.
  for (const [i, kind] of (["mouse", "cat", "fox", "owl"] as const).entries()) {
    const x = i < 2 ? 3.1 + i * 1.5 : 5.2;
    const z = i < 2 ? far + 1 : far + 2.6 + (i - 2) * 1.5;
    m.local(x, 0, z, i < 2 ? 0 : -quarter, () => {
      plinth(hall, 0.95, 0.4);
      m.local(0, 0.95, 0, 0, () => beast(hall, kind));
    });
  }
  for (const s of sides) {
    m.local(s * 5.5, 0, -1.2, -s * quarter, () => cabinet(hall, s < 0 ? 0 : 1));
  }
  m.block(hall.rug(3), 0, 0.01, -6.4, 2, 0.018, 11, 0.95);
  for (const s of sides) {
    m.block(p.gold, s, 0.013, -6.4, 0.05, 0.022, 11);
  }
}

/** Shelves with coloured jars. Another seed gives another collection. */
function cabinet(hall: Hall, seed: number, width = 1.8, height = 2.4) {
  const { m, p } = hall;
  m.block(hall.wood, 0, height / 2, -0.2, width, height, 0.06, 0.7);
  for (const s of sides) {
    m.block(hall.wood, (s * width) / 2, height / 2, 0, 0.09, height, 0.46);
  }
  const tones = [0x4fd0a8, 0xd86a8e, 0x6ea2ff, 0xf0b550, 0x9a78e0, 0x9ccf5a];
  const rows = Math.round(height / 0.6);
  for (let i = 0; i <= rows; i++) {
    const y = 0.06 + ((height - 0.06) * i) / rows;
    m.block(hall.wood, 0, y, 0, width, 0.06, 0.46, 1.05);
    m.block(p.gold, 0, y, 0.235, width, 0.03, 0.02);
    if (i === rows) {
      continue;
    }
    const count = Math.floor(width / 0.3);
    for (let k = 0; k < count; k++) {
      const roll = m.random();
      if (roll < 0.16) {
        continue;
      }
      const x = -width / 2 + ((k + 0.5) * width) / count;
      const tone = tones[(i * 3 + k * 2 + seed) % tones.length];
      const r = 0.07 + 0.04 * roll;
      const h = 0.2 + 0.18 * m.random();
      m.local(x, y + 0.03, 0.02, 0, () => {
        m.taper(paint(p.dark.material, tone, 1, 1.25), 0, h * 0.7, r, r, 8);
        m.taper(paint(p.dark.material, tone), h * 0.7, h * 0.86, r, r * 0.5, 8);
        m.taper(p.gold, h * 0.86, h, r * 0.55, r * 0.5, 8, 1, 1, true);
      });
    }
  }
  m.block(p.gold, 0, height + 0.06, 0.02, width + 0.16, 0.08, 0.5);
}

function shield(hall: Hall, tint: number, size = 0.62) {
  const { m, p, d } = hall;
  const face = paint(p.dark.material, tint);
  const rim: [number, number][] = [
    [-1, 0.9],
    [0, 1.05],
    [1, 0.9],
    [0.92, -0.1],
    [0.5, -0.8],
    [0, -1.15],
    [-0.5, -0.8],
    [-0.92, -0.1],
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[(i + 1) % rim.length];
    const b = rim[i];
    m.triangle(
      i % 2 ? face : paint(p.dark.material, tint, 1, 1.25),
      [a[0] * size, a[1] * size, 0.06],
      [b[0] * size, b[1] * size, 0.06],
      [0, 0, 0.16],
    );
    m.beam(
      p.gold,
      [a[0] * size, a[1] * size, 0.06],
      [b[0] * size, b[1] * size, 0.06],
      0.06,
    );
  }
  d.sparkle(0, 0, 0.17, size * 0.52, true);
}

function dummy(hall: Hall, tint: number) {
  const { m, p } = hall;
  const cloth = paint(p.carpet.material, tint);
  const straw = paint(p.dark.material, 0xd8b56a);
  m.taper(p.iron, 0, 0.1, 0.5, 0.4, 10, 1, 1, true);
  m.taper(hall.wood, 0.1, 1.9, 0.07, 0.06, 8);
  m.taper(cloth, 0.72, 1.12, 0.24, 0.34, 10, 0.8, 1);
  m.taper(cloth, 1.12, 1.46, 0.34, 0.2, 10, 1, 1.1);
  m.taper(straw, 0.6, 0.74, 0.34, 0.22, 10);
  m.block(p.gold, 0, 1.02, 0, 0.6, 0.06, 0.6);
  m.beam(hall.wood, [-0.72, 1.32, 0], [0.72, 1.32, 0], 0.08);
  for (const s of sides) {
    m.local(s * 0.72, 1.32, 0, 0, () => orb(hall, straw, 0.12, 0, 8));
  }
  m.local(0, 1.68, 0, 0, () => orb(hall, straw, 0.23, 0, 12));
  m.taper(cloth, 1.8, 2.2, 0.27, 0.02, 10);
  m.local(0, 1.2, 0.32, 0, () => shield(hall, tint, 0.24));
}

export function defence(hall: Hall) {
  const { m, p, d } = hall;
  const far = -study.depth;
  for (const [x, z] of desks) {
    m.local(x, 0, z, 0, () => desk(hall, 0x31598c));
  }
  // A guarded circle leaves the front third of the room free for practice.
  m.local(0, 0.012, -10.1, 0, () => {
    const n = 40;
    const ring = (r0: number, r1: number, y: number, surface: Surface) => {
      for (let i = 0; i < n; i++) {
        const a = (i * circle) / n;
        const b = ((i + 1) * circle) / n;
        m.face(surface, at(r0, a, y), at(r1, a, y), at(r1, b, y), at(r0, b, y));
      }
    };
    ring(0, 2.3, 0, hall.night);
    ring(2.3, 2.42, 0.004, p.gold);
    ring(1.72, 1.78, 0.004, p.gold);
    for (let i = 0; i < 8; i++) {
      const a = (i * circle) / 8;
      m.beam(p.gold, at(1.75, a, 0.008), at(1.75, a + (circle * 3) / 8, 0.008), 0.035, 0.008);
      m.local(...at(2.05, a, 0.008), a, () => {
        m.block(p.glint, 0, 0, 0, 0.05, 0.006, 0.26);
        m.block(p.glint, 0, 0, i % 2 ? 0.08 : -0.08, 0.18, 0.006, 0.04);
      });
    }
  });
  m.local(1.75, 0, -8.7, Math.PI, () => lectern(hall));
  m.local(0, 1.5, far + 0.05, 0, () =>
    slate(hall, 3.3, 2.3, () => {
      m.local(0, 0.05, 0.01, 0, () => shield(hall, 0x2b5aa0, 0.72));
      for (const s of sides) {
        stroke(hall, [
          [s * 1.45, 0.5],
          [s * 1.05, 0.2],
          [s * 1.4, 0.05],
          [s * 0.98, -0.35],
        ]);
        stroke(hall, [
          [s * 1.3, -0.7],
          [s * 0.7, -0.92],
        ]);
      }
    }),
  );
  for (const s of sides) {
    m.local(s * 3.9, 0, far + 1.5, -s * 0.5, () =>
      dummy(hall, s < 0 ? 0x7b2338 : 0x2c6a55),
    );
    for (const [i, z] of [-1.6, -8.1, -11.4].entries()) {
      m.local(s * (study.width / 2 - 0.02), 3.6, z, -s * quarter, () =>
        shield(hall, [0x7d2b46, 0x244c86, 0x2b6957][(i + (s > 0 ? 1 : 0)) % 3], 0.5),
      );
    }
    m.local(s * 5.5, 0, -1.2, -s * quarter, () => rack(hall));
  }
  void d;
}

/** Practice wands stand upright in a rack. */
function rack(hall: Hall) {
  const { m, p } = hall;
  m.block(hall.wood, 0, 0.16, 0, 1.8, 0.2, 0.46);
  for (const y of [0.62, 1.34]) {
    m.block(hall.wood, 0, y, -0.1, 1.8, 0.08, 0.2);
    m.block(p.gold, 0, y, 0.01, 1.8, 0.03, 0.02);
  }
  for (const s of sides) {
    m.block(hall.wood, s * 0.88, 0.8, -0.1, 0.09, 1.5, 0.22);
  }
  for (let i = 0; i < 9; i++) {
    const x = -0.72 + i * 0.18;
    m.beam(hall.wood, [x, 0.28, 0], [x, 1.5, -0.03], 0.045);
    m.beam(p.gold, [x, 0.42, 0.004], [x, 0.56, 0], 0.062);
    m.local(x, 1.55, -0.03, 0, () => hall.d.sparkle(0, 0, 0.02, 0.07));
  }
}

function pouf(hall: Hall, tint: number) {
  const { m, p } = hall;
  const cloth = paint(p.carpet.material, tint);
  m.taper(cloth, 0, 0.24, 0.34, 0.42, 12, 0.7, 0.95);
  m.taper(cloth, 0.24, 0.52, 0.42, 0.32, 12, 0.95, 1.15);
  m.taper(cloth, 0.52, 0.56, 0.32, 0.02, 12, 1.15);
  m.taper(p.gold, 0.22, 0.27, 0.435, 0.435, 12);
}

function crystal(hall: Hall, radius: number, tint = 0x9dbdff) {
  const { m, p, d } = hall;
  m.taper(p.gold, 0, 0.09, radius * 0.9, radius * 0.6, 10);
  m.local(0, 0.07 + radius, 0, 0, () => {
    orb(hall, paint(p.flame.material, tint, 1, 1.15), radius, 0, 16);
    for (let i = 0; i < 4; i++) {
      m.local(0, 0, 0, i * quarter + 0.4, () => {
        d.sparkle(0, 0.02, radius * 1.02, radius * 0.5);
        d.panel(
          paint(p.glow.material, tint, 1, 0.9),
          0,
          0,
          radius * 0.4,
          radius * 5,
          radius * 5,
          0.32,
        );
      });
    }
  });
}

export function divination(hall: Hall) {
  const { m, p, d } = hall;
  const cloths = [0x5b3d88, 0x244c86, 0x7d2b46, 0x2b6957];
  for (const [i, [x, z]] of tables.entries()) {
    m.local(x, 0, z, 0, () => {
      const cloth = paint(p.carpet.material, cloths[i]);
      m.taper(cloth, 0, 0.74, 0.78, 0.66, 16, 0.6, 1);
      m.taper(cloth, 0.74, 0.78, 0.66, 0.02, 16, 1.1);
      m.taper(p.gold, 0.1, 0.15, 0.775, 0.765, 16);
      m.local(0, 0.78, 0, 0, () => crystal(hall, 0.2, [0xb79bff, 0x8fc6ff][i % 2]));
      for (const s of sides) {
        m.local(s * 0.38, 0.79, 0.24, s * 0.5, () => {
          for (let k = 0; k < 3; k++) {
            m.local(k * 0.05, k * 0.004, k * 0.03, 0.2 * k, () => {
              m.block(p.navy, 0, 0, 0, 0.15, 0.008, 0.24);
              m.block(p.gold, 0, 0.006, 0, 0.07, 0.004, 0.07);
            });
          }
        });
      }
    });
    for (const s of sides) {
      m.local(x, 0, z + s * 1.16, 0, () => pouf(hall, cloths[(i + 2) % 4]));
    }
  }
  // The professor's great sphere stands opposite the door.
  m.local(0, 0, -5, 0, () => {
    m.taper(p.moulding, 0, 0.2, 0.9, 0.82, 12, 0.8, 1);
    m.taper(hall.night, 0.2, 0.92, 0.56, 0.42, 12, 1, 1.3);
    m.taper(p.gold, 0.9, 1, 0.5, 0.62, 12);
    m.local(0, 0.95, 0, 0, () => crystal(hall, 0.56));
    for (let i = 0; i < 6; i++) {
      m.local(...at(0.52, (i * circle) / 6, 0.55), (i * circle) / 6, () =>
        d.sparkle(0, 0, 0.02, 0.13, true),
      );
    }
  });
  // A mobile of moons and planets below the stars.
  m.local(0, 4.55, 0, 0, () => {
    m.beam(p.gold, [0, 0, 0.001], [0, 2.8, 0], 0.045);
    orb(hall, paint(p.flame.material, 0xffd68a, 1, 1.1), 0.34, 0, 14);
    for (let i = 0; i < 6; i++) {
      const a = (i * circle) / 6 + 0.3;
      const r = 1.15 + (i % 3) * 0.6;
      m.beam(p.gold, [0, 0.5, 0], at(r, a, 0.3), 0.025);
      m.beam(p.gold, at(r, a, 0.3), at(r + 0.001, a, -0.2 - (i % 2) * 0.25), 0.012);
      m.local(...at(r, a, -0.3 - (i % 2) * 0.25), 0, () => {
        orb(
          hall,
          paint(p.dark.material, [0x7f9ed8, 0xcf8e6d, 0xb99bd8][i % 3], 1, 1.25),
          0.13 + 0.03 * (i % 3),
          0,
          10,
        );
        if (i % 3 === 2) {
          m.taper(p.gold, -0.012, 0.012, 0.3, 0.3, 16);
        }
      });
    }
  });
  for (const s of sides) {
    m.local(...at(5.45, s * 2.3), s * 2.3 + Math.PI, () =>
      cabinet(hall, s < 0 ? 2 : 4, 1.7, 2.3),
    );
  }
}

export function cauldron(hall: Hall, size: number, brew: number) {
  const { m, p } = hall;
  const pot = paint(p.iron.material, 0x4a4454);
  const s = size;
  for (let i = 0; i < 3; i++) {
    const a = (i * circle) / 3;
    m.beam(p.iron, at(0.3 * s, a, 0.24 * s), at(0.44 * s, a, 0), 0.07 * s);
  }
  m.taper(pot, 0.12 * s, 0.3 * s, 0.2 * s, 0.46 * s, 14, 0.7, 0.9);
  m.taper(pot, 0.3 * s, 0.6 * s, 0.46 * s, 0.52 * s, 14, 0.9, 1);
  m.taper(pot, 0.6 * s, 0.8 * s, 0.52 * s, 0.42 * s, 14, 1, 1.1);
  m.taper(p.gold, 0.79 * s, 0.85 * s, 0.47 * s, 0.47 * s, 14);
  m.taper(
    paint(p.flame.material, brew, 1, 1.2),
    0.76 * s,
    0.775 * s,
    0.43 * s,
    0.01,
    14,
  );
  m.local(0, 0.78 * s, 0, 0, () => {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      m.local(...at(0.09 * s * Math.sqrt(i + 1), a), 0, () =>
        orb(hall, paint(p.flame.material, brew, 1, 1.45), (0.04 + 0.018 * (i % 3)) * s, 0.015, 8),
      );
    }
    for (const yaw of [0, quarter]) {
      m.local(0, 0, 0, yaw, () =>
        hall.d.panel(paint(p.glow.material, brew, 1, 0.8), 0, 0.3 * s, 0, 1.8 * s, 1.7 * s, 0.4),
      );
    }
  });
}

function barrel(hall: Hall) {
  const { m, p } = hall;
  m.taper(hall.wood, 0, 0.45, 0.32, 0.4, 12, 0.75, 1);
  m.taper(hall.wood, 0.45, 0.9, 0.4, 0.32, 12, 1, 1.1);
  m.taper(hall.wood, 0.88, 0.89, 0.32, 0.01, 12, 1.1);
  for (const y of [0.14, 0.72]) {
    m.taper(p.iron, y, y + 0.07, 0.385, 0.39, 12);
  }
}

/** The vault is seen from its mouth, the great hearth is at the far end. */
export function potions(hall: Hall) {
  const { m, p, d } = hall;
  const brews = [0x58f0a0, 0xb070ff, 0xffa04a, 0x60c8ff];
  for (const [i, [x, z]] of benches.entries()) {
    m.local(x, 0, z, 0, () => {
      m.block(p.moulding, 0, 0.84, 0, 2.46, 0.12, 0.94, 0.86, 1.05);
      m.block(p.gold, 0, 0.78, 0.46, 2.4, 0.04, 0.03);
      for (const s of sides) {
        m.block(p.wall, s * 1, 0.39, 0, 0.3, 0.78, 0.8, 0.7, 1);
        m.local(s * 0.86, 0.9, 0.08, 0, () => {
          m.taper(paint(p.dark.material, brews[(i + 1) % 4], 1, 1.3), 0, 0.17, 0.1, 0.05, 8);
          m.taper(p.gold, 0.17, 0.24, 0.045, 0.045, 8, 1, 1, true);
        });
      }
      m.local(0, 0.9, -0.06, 0, () => cauldron(hall, 0.72, brews[i]));
      m.block(hall.wood, 0, 0.55, 0.96, 2.12, 0.07, 0.43, 1.05);
      for (const s of sides) {
        m.block(hall.wood, s * 0.94, 0.27, 0.96, 0.08, 0.52, 0.36, 0.8);
      }
    });
  }
  m.local(1.6, 0, -12.45, 0, () => {
    // Hearth with the large demonstration cauldron.
    for (const s of sides) {
      m.block(p.pale, s * 1.75, 1.2, 0, 0.5, 2.4, 0.7, 0.7, 1);
      m.local(s * 1.75, 1.7, 0.36, 0, () => d.sparkle(0, 0, 0, 0.2, true));
    }
    m.block(p.pale, 0, 2.6, 0, 4.1, 0.4, 0.86, 0.9, 1.05);
    m.block(p.gold, 0, 2.38, 0.42, 4, 0.05, 0.04);
    m.block(p.iron, 0, 1.2, -0.3, 3.1, 2.4, 0.06, 0.6);
    m.block(p.wall, 0, 4, -0.2, 2.6, 2.4, 0.5, 0.8, 0.96);
    m.block(p.moulding, 0, 0.05, 0.2, 3.1, 0.1, 1.2);
    for (let i = 0; i < 5; i++) {
      m.beam(hall.wood, [-0.6 + i * 0.28, 0.14, -0.1], [-0.4 + i * 0.2, 0.2, 0.4], 0.13);
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const h = 0.3 + 0.24 * ((i * 7) % 5) * 0.2;
      m.local(Math.cos(a) * 0.45, 0.16, 0.1 + Math.sin(a) * 0.2, 0, () =>
        m.taper(p.flame, 0, h, 0.09, 0, 5),
      );
    }
    m.local(0, 0.3, 0.16, 0, () => cauldron(hall, 1.35, 0x64f0c0));
  });
  m.local(-1.9, 0, -9.6, Math.PI, () => lectern(hall));
  for (const [x, z, yaw, seed, w] of [
    [5.55, -2, -quarter, 1, 2.4],
    [5.55, -5.4, -quarter, 3, 2.4],
    [5.55, -8.8, -quarter, 5, 2.4],
    [-5.55, -5.2, quarter, 2, 2.4],
    [-5.55, -8.4, quarter, 4, 2.4],
    [-3.2, -12.45, 0, 0, 2.4],
  ]) {
    m.local(x, 0, z, yaw, () => cabinet(hall, seed, w, 2.5));
  }
  for (const [x, z] of [
    [-5.2, -11.9],
    [-5.3, -11],
    [5.2, -11.6],
    [4.3, -0.7],
    [5.2, -0.6],
  ]) {
    m.local(x, 0, z, 0.4, () => barrel(hall));
  }
  // Herbs dry on a line between the beams.
  for (const z of [-2.4, -9.2]) {
    m.beam(p.iron, [-5.7, 3.9, z], [5.7, 3.9, z], 0.03);
    for (let i = 0; i < 13; i++) {
      const x = -5.1 + i * 0.85;
      const tone = [0x6f9a4a, 0x9a7fc0, 0xc7a552][i % 3];
      m.local(x, 3.5, z, i, () => {
        m.taper(paint(p.dark.material, tone), 0, 0.3, 0.13, 0.03, 6, 0.8, 1.1);
        m.beam(p.gold, [0, 0.28, 0], [0, 0.4, 0.001], 0.03);
      });
    }
  }
  for (const [x, z, yaw] of [
    [5.68, -3.7, -quarter],
    [5.68, -7.1, -quarter],
    [-5.68, -6.8, quarter],
    [-5.68, -10.1, quarter],
    [-1.4, -12.48, 0],
  ]) {
    hall.sconce(x, 2.1, z, yaw, 0.6);
  }
  m.block(hall.rug(2), -1.9, 0.01, -6, 1.5, 0.018, 9, 0.95);
}

/** A framed night picture on three legs. */
function easel(hall: Hall, drawing: [number, number][]) {
  const { m, d } = hall;
  for (const s of sides) {
    m.beam(hall.wood, [s * 0.42, 0, 0.12], [s * 0.2, 2.1, -0.08], 0.07);
  }
  m.beam(hall.wood, [0, 0, -0.42], [0, 2, -0.1], 0.07);
  m.block(hall.wood, 0, 0.78, 0.08, 1.1, 0.07, 0.2);
  m.local(0, 0.86, 0, 0, () =>
    slate(hall, 0.92, 1.1, () => {
      stroke(hall, drawing, 0.018);
      for (const [x, y] of drawing) {
        d.sparkle(x, y, 0.03, 0.06, true);
      }
    }),
  );
}

function pup(hall: Hall) {
  const { m, p } = hall;
  const fur = paint(p.dark.material, 0xb9b0c4);
  m.local(0, 0.09, 0, 0, () => orb(hall, fur, 0.09, 0, 10));
  m.local(0, 0.17, 0.08, 0, () => orb(hall, fur, 0.065, 0, 10));
  for (const s of sides) {
    m.local(s * 0.055, 0.23, 0.06, 0, () => orb(hall, fur, 0.034, 0, 8));
    m.local(s * 0.028, 0.185, 0.135, 0, () => orb(hall, p.gold, 0.012, 0, 6));
  }
  m.beam(fur, [0, 0.05, -0.07], [0.12, 0.09, -0.13], 0.015);
}

/** A bookcase as tall as a child, with the lowest shelf left to the mice. */
function books(hall: Hall) {
  const { m, p } = hall;
  const [width, height] = [1, 1.7];
  const tones = [0xa8434c, 0x3f7f86, 0xc58b3d, 0x5d4f93, 0x4f7d4c];
  m.block(hall.wood, 0, height / 2, -0.18, width, height, 0.06, 0.7);
  for (const s of sides) {
    m.block(hall.wood, (s * width) / 2, height / 2, 0, 0.08, height, 0.4);
  }
  for (let row = 0; row < 4; row++) {
    const y = 0.05 + row * 0.42;
    m.block(hall.wood, 0, y, 0, width, 0.06, 0.4, 1.05);
    for (let x = -0.4; x < 0.4 && row > 0; ) {
      const thick = 0.05 + 0.05 * m.random();
      const tall = 0.24 + 0.1 * m.random();
      const tone = tones[Math.floor(m.random() * tones.length)];
      const cover = paint(p.dark.material, tone, 1, 1.2);
      m.block(cover, x + thick / 2, y + 0.03 + tall / 2, 0.02, thick, tall, 0.26);
      x += thick + 0.012;
    }
  }
  m.block(hall.wood, 0, height, 0, width + 0.1, 0.07, 0.46, 1.05);
  for (const [i, x] of [-0.26, 0.2].entries()) {
    m.local(x, 0.08, 0.04, i ? -0.4 : 0.5, () => pup(hall));
  }
}

function nest(hall: Hall) {
  const { m, p } = hall;
  const twig = paint(p.dark.material, 0x8a6238);
  const shell = paint(p.dark.material, 0xf0dcae);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 0.34 + 0.05 * m.random();
    m.beam(
      twig,
      at(r, a, 0.04 + 0.12 * m.random()),
      at(r, a + 0.75, 0.08 + 0.14 * m.random()),
      0.05,
    );
  }
  m.taper(twig, 0, 0.06, 0.3, 0.34, 10, 0.7, 0.8, true);
  for (let i = 0; i < 3; i++) {
    const [x, , z] = at(0.13, i * 2.1);
    m.local(x, 0.14, z, 0, () => orb(hall, shell, 0.1, 0, 10));
  }
}

/** What a sealed room keeps: two exhibits in its far corners. */
export function treasure(hall: Hall, index: number, corner: number) {
  const { m, p } = hall;
  switch (index * 2 + corner) {
    case 0:
      return easel(hall, [
        [-0.3, -0.35], [-0.3, 0.15], [-0.16, 0.4], [0, 0.2],
        [0.16, 0.4], [0.3, 0.15], [0.3, -0.35], [-0.3, -0.35],
      ]);
    case 1:
      return easel(hall, [
        [-0.34, -0.2], [0.34, -0.2], [0.2, -0.4], [-0.2, -0.4],
        [-0.34, -0.2], [0, 0.42], [0.28, -0.1], [0, -0.1],
      ]);
    case 2:
      return books(hall);
    case 3:
      plinth(hall, 0.8);
      return m.local(0, 0.8, 0, 0, () => beast(hall, "mouse"));
    case 4:
      plinth(hall, 0.7, 0.46);
      return m.local(0, 0.7, 0, 0, () => nest(hall));
    case 5:
      plinth(hall, 0.9);
      return m.local(0, 0.9, 0, 0, () => beast(hall, "eagle"));
    case 6:
      plinth(hall, 0.8);
      m.taper(p.gold, 0.8, 1.1, 0.06, 0.06, 8);
      return m.local(0, 1.5, -0.05, 0, () => shield(hall, 0x4d57b8, 0.42));
    default:
      plinth(hall, 0.9);
      return m.local(0, 0.9, 0, 0, () => crystal(hall, 0.26, 0xa889ff));
  }
}
