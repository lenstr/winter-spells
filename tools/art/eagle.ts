// The eagle form. A folded wing and an open one are separate parts, as the
// barbs of real feathers slide over each other in a way bones cannot repeat.
import {
  type Vec,
  type Archive,
  Model,
  Shape,
  TAU,
  ball,
  blend,
  clamp,
  dice,
  ease,
  mix,
  spline,
  tube,
} from "./sculpt";
import { Flesh, add, between, cross, dot, ink, strands, unit } from "./flesh";
import { eyes, scarf } from "./regalia";

const BROWN = "7a4a33";
const DARK = "4b2c30";
const GOLD = "dda152";
const CREAM = "fff0d6";
const TEAL = "2f9aa6";
const HORN = "f4b63f";

/** A closed vane with a raised quill, pointed or rounded at the tip. */
function feather(
  m: Model,
  bone: string,
  root: Vec,
  direction: Vec,
  face: Vec,
  long: number,
  wide: number,
  paint: (t: number, u: number) => string,
  options: { bow?: number; sharp?: number; twist?: number } = {},
) {
  const { bow = 0.08, sharp = 0.6, twist = 0 } = options;
  const along = unit(direction);
  let up = unit(add(face, along, -dot(face, along)));
  const side = unit(cross(along, up));
  up = unit(add(up, side, twist));
  const shape = new Shape([], [], 50);
  const rows = 5;
  const across = [-1, -0.45, 0, 0.45, 1];
  const tone = new Map<string, [number, number]>();
  const n = across.length;
  for (const layer of [1, -1])
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const w =
        wide *
        Math.pow(Math.sin(Math.PI * mix(0.13, 0.97, Math.pow(t, 0.9))), sharp);
      for (const u of across) {
        const back = long * 0.1 * u * u * ease(0.5, 1, t);
        let p = add(root, along, long * t - back);
        p = add(p, side, w * u);
        const quill = (1 - Math.abs(u)) * wide * 0.13 * (1 - 0.6 * t);
        const edge = Math.abs(u) === 1 || j === rows ? 0 : wide * 0.035;
        p = add(
          p,
          up,
          layer * (quill * (layer > 0 ? 1 : 0.4) + edge) -
            long * bow * t * t -
            wide * 0.16 * u * u,
        );
        tone.set(p.map((v) => Math.round(v * 4096)).join(), [t, u]);
        shape.points.push(p);
      }
    }
  for (let layer = 0; layer < 2; layer++)
    for (let j = 0; j < rows; j++)
      for (let i = 0; i + 1 < n; i++) {
        const a = (layer * (rows + 1) + j) * n + i;
        const quad: Vec[] = [
          [a, a + 1, a + n + 1],
          [a, a + n + 1, a + n],
        ];
        shape.faces.push(
          ...(layer ? quad.map(([x, y, z]) => [x, z, y] as Vec) : quad),
        );
      }
  // Two orientations are possible, the first patch decides.
  const [a, b, c] = shape.faces[8].map((i) => shape.points[i]);
  if (dot(cross(add(b, a, -1), add(c, a, -1)), up) < 0) shape.flip();
  m.add(
    shape,
    (p) => {
      const [t, u] = tone.get(p.map((v) => Math.round(v * 4096)).join()) ?? [
        0, 0,
      ];
      return ink(paint(t, u));
    },
    { rough: 0.72 },
    bone,
  );
}

const flight =
  (seed: number, tip = TEAL) =>
  (t: number, u: number) => {
    let c = blend(DARK, BROWN, 0.35 + 0.35 * Math.sin(seed * 7));
    c = blend(c, "a9704a", 0.3 * (1 - Math.abs(u)));
    const bar = Math.sin(t * 21 + seed * 0.7);
    c = blend(c, "2f1b26", 0.55 * ease(0.35, 0.8, bar));
    c = blend(c, tip, 0.92 * ease(0.7, 0.86, t));
    if (u === 0) c = blend(c, "ffe2ae", 0.6);
    return c;
  };

const covert =
  (seed: number, light = GOLD) =>
  (t: number, u: number) => {
    let c = blend(BROWN, light, 0.25 + 0.2 * Math.sin(seed * 5.1));
    c = blend(
      c,
      light,
      0.75 * ease(0.55, 0.95, Math.max(t, Math.abs(u) * 0.86)),
    );
    if (u === 0) c = blend(c, DARK, 0.35);
    return c;
  };

function talons(m: Model, i: number, s: number, ankle: Vec) {
  const bone = `leg_${i}_foot`;
  const scale = ink(HORN);
  const nail = ink("3a2533");
  const root: Vec = [ankle[0], 0.03, ankle[2] - 0.004];
  m.add(
    tube([[ankle[0], 0.085, ankle[2]], root], (t) => 0.0155 + 0.003 * t, 12),
    scale,
    { rough: 0.6 },
    bone,
  );
  m.add(
    ball(0.0225, 14, 9)
      .size(1, 0.75, 1)
      .move(...root),
    scale,
    { rough: 0.6 },
    bone,
  );
  for (const [angle, long] of [
    [-0.55, 0.074],
    [0, 0.086],
    [0.55, 0.074],
    [Math.PI - 0.12 * s, 0.05],
  ]) {
    const d: Vec = [Math.sin(angle), 0, -Math.cos(angle)];
    const path = spline(
      [
        root,
        add(add(root, d, long * 0.5), [0, 0.004, 0]),
        add(add(root, d, long), [0, -0.013, 0]),
      ],
      5,
    );
    m.add(
      tube(
        path,
        (t) => 0.0145 * (1 - 0.32 * t) * (1 + 0.1 * Math.cos(t * 26)),
        10,
      ),
      scale,
      { rough: 0.55 },
      bone,
    );
    const end = path[path.length - 1];
    m.add(
      tube(
        spline(
          [
            add(end, [0, 0.002, 0]),
            add(add(end, d, 0.017), [0, 0.003, 0]),
            add(add(end, d, 0.029), [0, -0.014, 0]),
          ],
          4,
        ),
        (t) => 0.0088 * (1 - 0.88 * t),
        8,
      ),
      nail,
      { rough: 0.3 },
      bone,
    );
  }
}

function beak(m: Model) {
  const at: Vec = [0, 0.635, -0.193];
  const upper = spline(
    [
      [0, 0.636, -0.172],
      [0, 0.638, -0.205],
      [0, 0.628, -0.236],
      [0, 0.606, -0.252],
      [0, 0.585, -0.251],
    ],
    6,
  );
  const shape = tube(upper, (t) => 0.0315 * Math.pow(1 - t, 0.62) + 0.0015, 18);
  shape.bend(([x, y, z]) => [x * 0.8, y, z]);
  m.add(
    shape,
    (p) =>
      ink(
        blend(
          blend("ffd76d", HORN, ease(-0.175, -0.21, p[2])),
          "46323c",
          ease(0.622, 0.592, p[1]) * ease(-0.215, -0.24, p[2]),
        ),
      ),
    { rough: 0.3 },
    "muzzle",
  );
  m.add(
    tube(
      spline(
        [
          [0, 0.612, -0.17],
          [0, 0.609, -0.205],
          [0, 0.603, -0.226],
        ],
        5,
      ),
      (t) => 0.019 * (1 - 0.72 * t),
      12,
    ),
    ink("e09a35"),
    { rough: 0.35 },
    "muzzle",
  );
  for (const s of [-1, 1])
    m.add(
      ball(0.0042, 8, 6)
        .size(0.6, 0.8, 1.5)
        .move(s * 0.0225, at[1] + 0.012, at[2] - 0.012),
      ink("5a3a2c"),
      {},
      "muzzle",
    );
}

export async function eagle(pack: Archive) {
  const m = new Model();
  const f = new Flesh(0.013);
  const grain = strands(52);
  m.joint("body", null, [0, 0.4, 0.01]);
  m.joint("neck", "body", [0, 0.5, -0.055]);
  m.joint("head", "neck", [0, 0.575, -0.085]);
  m.joint("eyes", "head", [0, 0.653, -0.16]);
  m.joint("muzzle", "head", [0, 0.635, -0.18]);
  m.joint("tail_0", "body", [0, 0.29, 0.12]);
  for (const [i, s] of [-1, 1].entries()) {
    m.joint("scarf_" + i, "body", [s * 0.013, 0.52, -0.14]);
    m.joint(`leg_${i}_upper`, "body", [s * 0.06, 0.31, 0.015]);
    m.joint(`leg_${i}_lower`, `leg_${i}_upper`, [s * 0.067, 0.18, -0.012]);
    m.joint(`leg_${i}_foot`, `leg_${i}_lower`, [s * 0.064, 0.082, 0.022]);
    m.joint("fold_" + i, "body", [s * 0.095, 0.5, -0.06]);
    m.joint(`wing_${i}_arm`, "body", [s * 0.075, 0.49, -0.045]);
    m.joint(`wing_${i}_fore`, `wing_${i}_arm`, [s * 0.24, 0.49, -0.075]);
    m.joint(`wing_${i}_hand`, `wing_${i}_fore`, [s * 0.44, 0.49, -0.03]);
  }
  f.egg("body", [0, 0.415, -0.02], [0.108, 0.128, 0.115], 0.06, [0.5, 0, 0])
    .egg("body", [0, 0.345, 0.05], [0.094, 0.1, 0.115], 0.06)
    .cone("body", [0, 0.34, 0.09], [0, 0.292, 0.165], 0.06, 0.03, 0.05)
    .cone("neck", [0, 0.48, -0.05], [0, 0.6, -0.095], 0.08, 0.064, 0.05)
    .egg("head", [0, 0.644, -0.112], [0.08, 0.075, 0.082], 0.03)
    .cone("head", [0, 0.634, -0.16], [0, 0.63, -0.186], 0.042, 0.031, 0.03)
    .pair((s, i) => {
      // Brows give the eagle its look, kept soft enough for a friend.
      f.cone(
        "head",
        [s * 0.02, 0.682, -0.166],
        [s * 0.062, 0.69, -0.14],
        0.009,
        0.0095,
        0.022,
      );
      f.egg(
        "head",
        [s * 0.0475, 0.656, -0.177],
        [0.021, 0.02, 0.018],
        0.014,
        [0, 0, 0],
        true,
      );
      f.cone(
        `leg_${i}_upper`,
        [s * 0.06, 0.31, 0.01],
        [s * 0.067, 0.19, -0.01],
        0.062,
        0.036,
        0.035,
      );
      f.cone(
        `leg_${i}_lower`,
        [s * 0.067, 0.18, -0.012],
        [s * 0.064, 0.1, 0.018],
        0.034,
        0.02,
        0.02,
      );
    });
  const coat = f.tint(({ at: p, normal: n, bone }) => {
    const g = grain(p);
    let c = blend(DARK, BROWN, 0.65 + 0.3 * g);
    if (bone === "body") c = blend(c, "a56a40", ease(0.1, -0.6, n[2]) * 0.75);
    if (bone === "head" || bone === "neck") {
      c = blend(c, GOLD, ease(0.5, 0.56, p[1] + 0.012 * g));
      c = blend(
        c,
        CREAM,
        ease(0.57, 0.615, p[1] + 0.014 * g + 0.3 * Math.max(0, -p[2] - 0.1)),
      );
      const line = Math.hypot(
        (Math.abs(p[0]) - 0.06) / 0.02,
        (p[1] - 0.652) / 0.017,
        (p[2] + 0.135) / 0.03,
      );
      c = blend(c, "8a5236", 0.6 * ease(1.2, 0.7, line));
    }
    if (bone.startsWith("leg")) c = blend(c, "c98a4e", 0.55 + 0.25 * g);
    return ink(c);
  });
  m.add(f.wrap(0.0092), coat, { rough: 0.9 }, f.weights);

  const r = dice(9);
  const lay = (
    root: Vec,
    flow: Vec,
    long: number,
    wide: number,
    paint: (t: number, u: number) => string,
    bone?: string,
    lift = 0.02,
  ) => {
    const { at, normal, bone: near } = f.at(f.settle(root));
    const along = unit(add(flow, normal, -dot(flow, normal)));
    feather(
      m,
      bone ?? near,
      add(at, normal, wide * 0.12),
      unit(add(along, normal, lift)),
      normal,
      long,
      wide,
      paint,
      { bow: 0.1, sharp: 0.55 },
    );
  };
  // Breast and back feathers overlap like tiles, from the tail upwards.
  for (let row = 0; row < 7; row++) {
    const y = 0.29 + row * 0.031;
    for (let i = 0; i < 9; i++) {
      const a = ((i + (row % 2) / 2) / 8.5 - 0.5) * 2.5;
      lay(
        [Math.sin(a) * 0.12, y, -0.02 - Math.cos(a) * 0.13],
        [0, -1, 0.25],
        0.056,
        0.0225,
        covert(row * 9 + i, row > 4 ? "f0c27c" : "c98647"),
      );
    }
  }
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 6; i++) {
      const a = ((i + (row % 2) / 2) / 5.5 - 0.5) * 1.5;
      const t = row / 5;
      lay(
        [Math.sin(a) * 0.09, mix(0.4, 0.53, t), mix(0.17, 0.06, t)],
        [0, -0.75, 0.6],
        0.07,
        0.026,
        covert(row * 7 + i, "a8683f"),
      );
    }
  // The mane on the nape, slightly raised.
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 9; i++) {
      const a = ((i + (row % 2) / 2) / 8.5) * TAU * 0.78 - TAU * 0.39;
      lay(
        [
          Math.sin(a) * 0.09,
          0.565 + row * 0.024,
          -0.075 + Math.cos(a) * 0.09 - row * 0.006,
        ],
        [Math.sin(a) * 0.35, -1, 0.4],
        0.048 - row * 0.002,
        0.0135,
        (t, u) =>
          blend(
            blend(GOLD, CREAM, clamp(0.22 * row + 0.25 * r())),
            "ffffff",
            0.25 * t * (1 - Math.abs(u)),
          ),
        undefined,
        0.16,
      );
    }
  for (const [i, s] of [-1, 1].entries()) {
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * TAU;
      lay(
        [s * 0.065 + Math.sin(a) * 0.05, 0.235, -0.002 + Math.cos(a) * 0.05],
        [0, -1, 0.05],
        0.062,
        0.019,
        covert(j + 3, "d99a58"),
        `leg_${i}_upper`,
      );
    }
    talons(m, i, s, [s * 0.064, 0.082, 0.022]);
  }
  beak(m);
  eyes(m, {
    at: [0.0465, 0.656, -0.1615],
    r: 0.0235,
    iris: ["e07a18", "ffe066"],
    look: [0.62, 0.02, -1],
    slit: 1,
  });

  for (let i = -5; i <= 5; i++) {
    const a = i * 0.062;
    feather(
      m,
      "tail_0",
      [i * 0.0085, 0.305 - Math.abs(i) * 0.002, 0.125],
      [Math.sin(a) * 1.05, -0.42, Math.cos(a)],
      [0, 1, 0.4],
      0.27 - Math.abs(i) * 0.006,
      0.027,
      flight(i + 20),
      { bow: 0.05, sharp: 0.42 },
    );
  }
  for (let i = -2; i <= 2; i++)
    feather(
      m,
      "tail_0",
      [i * 0.018, 0.325, 0.115],
      [i * 0.08, -0.4, 1],
      [0, 1, 0.4],
      0.13,
      0.026,
      covert(i + 5),
      { bow: 0.05 },
    );

  for (const [i, s] of [-1, 1].entries()) {
    folded(m, i, s);
    open(m, i, s);
  }
  scarf(
    m,
    f,
    { at: [0, 0.518, -0.066], r: 0.083, thick: 0.0255, tilt: -0.3, drop: 0.11 },
    "body",
  );
  pack.model("eagle", m);
  console.log("eagle", m.triangles);
}

/** Resting wing. Three tiers follow the flank down to crossed wing tips. */
function folded(m: Model, i: number, s: number) {
  const bone = "fold_" + i;
  const f = new Flesh();
  f.egg(bone, [s * 0.103, 0.425, 0.01], [0.032, 0.105, 0.085], 0.02, [
    0.62,
    0,
    s * 0.12,
  ]);
  f.egg(bone, [s * 0.098, 0.485, -0.045], [0.034, 0.05, 0.05], 0.05);
  m.add(f.wrap(0.0125), ink(BROWN), { rough: 0.9 }, bone);
  const out: Vec = [s, 0.1, 0.12];
  for (let j = 0; j < 7; j++) {
    const t = j / 6;
    feather(
      m,
      bone,
      [s * (0.113 - 0.012 * t), mix(0.33, 0.45, t), mix(0.03, 0.06, t)],
      [-s * 0.17, -0.72 + 0.12 * t, 1],
      out,
      mix(0.25, 0.3, t),
      0.03,
      flight(j + 2),
      { bow: -0.02, sharp: 0.45 },
    );
  }
  for (let j = 0; j < 7; j++) {
    const t = j / 6;
    feather(
      m,
      bone,
      [
        s * (0.123 + 0.006 * Math.sin(t * 3)),
        mix(0.335, 0.475, t),
        mix(-0.025, 0.02, t),
      ],
      [-s * 0.07, -0.85 + 0.1 * t, 0.9],
      out,
      0.15,
      0.027,
      covert(j + 11, "b87846"),
      { bow: 0.03 },
    );
  }
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 6; j++) {
      const t = (j + (row % 2) * 0.5) / 5.5;
      feather(
        m,
        bone,
        [
          s * (0.13 + 0.004 * row),
          mix(0.38, 0.52, t) + 0.012 * row,
          mix(-0.075, -0.015, t) - 0.012 * row,
        ],
        [0, -0.9, 0.75],
        out,
        0.078,
        0.0215,
        covert(j + row * 6, row === 2 ? "efc079" : GOLD),
        { bow: 0.05 },
      );
    }
}

function open(m: Model, i: number, s: number) {
  const name = (part: string) => `wing_${i}_${part}`;
  const line = spline(
    [
      [s * 0.06, 0.49, -0.04],
      [s * 0.15, 0.492, -0.075],
      [s * 0.24, 0.49, -0.078],
      [s * 0.34, 0.49, -0.055],
      [s * 0.44, 0.49, -0.032],
      [s * 0.54, 0.49, -0.022],
      [s * 0.64, 0.49, -0.015],
    ],
    6,
  );
  const bone = (x: number) =>
    Math.abs(x) < 0.24
      ? name("arm")
      : Math.abs(x) < 0.44
        ? name("fore")
        : name("hand");
  const at = (t: number): Vec => {
    const k = clamp(t) * (line.length - 1.001);
    return between(line[Math.floor(k)], line[Math.floor(k) + 1], k % 1);
  };
  const f = new Flesh(0.02);
  for (let j = 0; j < 12; j++) {
    const [a, b] = [at(j / 12), at((j + 1) / 12)];
    f.cone(
      bone((a[0] + b[0]) / 2),
      a,
      b,
      mix(0.034, 0.013, j / 12),
      mix(0.034, 0.013, (j + 1) / 12),
      0.02,
    );
  }
  m.add(
    f.wrap(0.0105),
    (p) => ink(blend(BROWN, GOLD, ease(0.49, 0.51, p[1]) * 0.7)),
    { rough: 0.9 },
    f.weights,
  );
  const up: Vec = [0, 1, 0];
  const plume = (
    t: number,
    angle: number,
    long: number,
    wide: number,
    y: number,
    back: number,
    paint: (t: number, u: number) => string,
    bow = 0.05,
  ) => {
    const p = at(t);
    feather(
      m,
      bone(p[0]),
      add(p, [0, y, back]),
      [s * Math.sin(angle), 0, Math.cos(angle)],
      up,
      long,
      wide,
      paint,
      { bow, sharp: 0.42, twist: 0 },
    );
  };
  for (let j = 0; j < 11; j++) {
    const t = 0.05 + j * 0.053;
    plume(
      t,
      0.02 + 0.03 * j,
      mix(0.235, 0.275, j / 10),
      0.033,
      -0.006 - 0.0006 * j,
      0.006,
      flight(j),
    );
  }
  for (let j = 0; j < 10; j++) {
    const u = j / 9;
    plume(
      mix(0.64, 0.995, u),
      mix(0.36, 1.42, Math.pow(u, 0.9)),
      0.3 + 0.075 * Math.sin(u * 2.7),
      0.0285,
      0.0005 * j - 0.004,
      0.004,
      flight(j + 30),
      0.07,
    );
  }
  for (let j = 0; j < 17; j++) {
    const u = j / 16;
    plume(
      mix(0.04, 0.97, u),
      mix(0.03, 1.1, Math.pow(u, 2)),
      0.135,
      0.028,
      0.008,
      0.002,
      covert(j, "b87846"),
    );
    plume(
      mix(0.04, 0.97, u),
      mix(0.03, 1.1, Math.pow(u, 2)),
      0.125,
      0.028,
      -0.017,
      0.004,
      covert(j + 5, CREAM),
      0.02,
    );
  }
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 20; j++) {
      const u = (j + row * 0.5) / 20;
      plume(
        mix(0.02, 0.97, u),
        mix(0.03, 1.0, Math.pow(u, 2)),
        0.078 - row * 0.022,
        0.0205,
        0.015 + row * 0.008,
        -0.012 - row * 0.012,
        covert(j + row * 9, row ? "f2c680" : GOLD),
        0.1,
      );
    }
}
