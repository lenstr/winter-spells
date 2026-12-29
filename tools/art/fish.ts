// A star-scaled veil fish. Like the other forms it faces -Z. Three
// articulated tail segments carry the travelling wave into the fork.
import {
  type Archive,
  type Vec,
  type Weights,
  Model,
  TAU,
  ball,
  blend,
  ease,
  mix,
  ring,
  sheet,
  slab,
  star,
  tube,
} from "./sculpt";
import { ink } from "./flesh";
import { eyes } from "./regalia";

const centre = 0.262;
const gold = ink("ffcb58");
const turquoise = ink("33d9cd");
const ridge = ink("2651a0");
const joints = [
  ["head", -0.245],
  ["body", -0.055],
  ["tail_0", 0.067],
  ["tail_1", 0.173],
  ["tail_2", 0.281],
  ["veil", 0.37],
] as const;

const weights: Weights = ([, , z]) => {
  for (let i = 1; i < joints.length; i++) {
    const [a, start] = joints[i - 1];
    const [b, end] = joints[i];
    if (z <= end) {
      const t = ease(start, end, z);
      return [
        [a, 1 - t],
        [b, t],
      ];
    }
  }
  return [["veil", 1]];
};

// Oval cross sections narrow behind the gills and flare slightly at
// the root of the tail. Scales and the collar follow the same surface.
function skin(z: number, angle: number, extra = 0): Vec {
  const t = (z + 0.403) / 0.76;
  const radius =
    Math.sqrt(Math.max(0, 4 * t * (1 - t))) * (1 - 0.8 * ease(0.31, 0.96, t)) +
    0.14 * ease(0.88, 1, t);
  const mid = centre + 0.023 * Math.sin(t * TAU + 0.4);
  return [
    (radius * 0.122 + extra) * Math.cos(angle),
    mid + (radius * 0.174 + extra) * Math.sin(angle),
    z,
  ];
}

function scales(m: Model) {
  const side = sheet(
    (u, v) => skin(mix(-0.403, 0.357, v), u * TAU),
    48,
    57,
    110,
  );
  m.add(
    side,
    ([, y, z]) => {
      const blue = blend(turquoise, ridge, ease(centre, 0.417, y));
      const base = blend(ink("fff0c8"), blue, ease(0.16, 0.254, y));
      return blend(base, ink("176aa0"), ease(0.09, 0.327, z) * 0.62);
    },
    { rough: 0.32 },
    weights,
  );

  for (const sign of [-1, 1]) {
    for (let row = -2; row <= 3; row++) {
      for (let i = 0; i < 10; i++) {
        const start = -0.124 + (i + 0.5 * (row & 1)) * 0.039;
        const arc = sheet(
          (u, v) => {
            const a = (row + u - 0.5) * 0.254;
            const z = start + (0.008 + 0.025 * Math.sin(u * Math.PI)) * v;
            return skin(z, sign > 0 ? a : Math.PI - a, 0.001 + 0.0026 * v);
          },
          7,
          3,
          80,
        );
        if (sign < 0) arc.flip();
        const glint = (row + i * 5 + 2) % 7 === 0;
        const colour = glint
          ? gold
          : blend(ink("62f4d8"), ink("3173be"), (row + 2) / 5);
        m.add(
          arc,
          ([, , z]) =>
            blend(
              colour,
              ink("dbffff"),
              0.58 * ease(start + 0.017, start + 0.032, z),
            ),
          { rough: 0.23, gold: 0.29 },
          weights,
        );
      }
    }
  }
}

// Arched silk webs between the raised golden rays of each fin.
function fin(
  m: Model,
  joint: string,
  count: number,
  point: (u: number, v: number) => Vec,
) {
  const web = sheet(point, count * 5, 14, 110);
  const shades = new Map<Vec, string>();
  web.points.forEach((p, index) => {
    const v = Math.floor(index / (count * 5 + 1)) / 14;
    const blue = blend(ridge, ink("5fe8dc"), ease(0.15, 0.85, v));
    shades.set(p, blend(blue, gold, ease(0.87, 0.99, v)));
  });
  m.add(web, (p) => shades.get(p)!, { style: "both", rough: 0.36 }, joint);
  for (let i = 0; i <= count; i++) {
    const ray = Array.from({ length: 10 }, (_, j) => point(i / count, j / 9));
    m.add(
      tube(ray, (t) => 0.0035 - t * 0.002, 6),
      blend(gold, "fff4c9", 0.25),
      { light: 0.17 },
      joint,
    );
  }
}

export function fish(pack: Archive) {
  const m = new Model();
  m.joint("body", null, [0, centre, -0.055]);
  m.joint("head", "body", [0, centre, -0.2]);
  m.joint("eyes", "head", [0, 0.31, -0.306]);
  m.joint("muzzle", "head", [0, 0.266, -0.402]);
  for (let i = 2; i < joints.length; i++) {
    m.joint(joints[i][0], joints[i - 1][0], [0, 0.257, joints[i][1] - 0.052]);
  }
  scales(m);
  eyes(m, {
    at: [0.081, 0.316, -0.315],
    r: 0.04,
    iris: ["af601b", "ffdc56"],
    look: [0.9, 0.06, -0.5],
  });
  m.add(
    ball(1).size(0.035, 0.015, 0.012).move(0, 0.269, -0.398),
    ink("ea8961"),
    {},
    "muzzle",
  );
  m.add(
    tube(
      [
        [-0.029, 0.271, -0.404],
        [0, 0.266, -0.412],
        [0.029, 0.271, -0.404],
      ],
      0.0024,
      6,
    ),
    ink("5e283f"),
    {},
    "muzzle",
  );
  // The pupil's knitted collar and star brooch match the house dyes.
  for (const [z, tint] of [
    [-0.179, "9d3e21"],
    [-0.154, "ce6532"],
  ] as const) {
    const band = ring(1, 0.068, 42, 10).bend(([x, y, depth]) => {
      const angle = Math.atan2(y, x);
      return skin(
        z + depth * 0.24,
        angle,
        0.008 + 0.1 * (Math.hypot(x, y) - 1),
      );
    });
    m.add(band, tint, {}, weights);
  }
  for (const [i, sign] of [-1, 1].entries()) {
    const at = skin(-0.168, sign < 0 ? Math.PI : 0, 0.017);
    m.add(
      slab(star(5, 0.034, 0.016), 0.006)
        .turn(0, sign * Math.PI * 0.5)
        .move(...at),
      gold,
      { light: 0.45 },
      weights,
    );
    const bone = m.joint("fin_" + i, "body", [sign * 0.09, 0.22, -0.101]);
    fin(m, bone, 5, (u, v) => [
      sign * (0.088 + v * (0.12 + 0.058 * Math.sin(u * Math.PI))),
      0.224 - 0.03 * u - 0.074 * v + 0.038 * Math.sin(v * Math.PI),
      -0.133 + u * 0.088 + v * (0.05 + u * 0.12),
    ]);
  }
  fin(m, "body", 8, (u, v) => [
    0.01 * Math.sin(u * TAU) * v,
    skin(-0.105 + u * 0.283, Math.PI / 2)[1] -
      0.018 +
      v * (0.046 + 0.097 * Math.sin(u * Math.PI)),
    -0.105 + u * 0.283 + v * 0.084,
  ]);
  fin(m, "veil", 12, (u, v) => {
    const split = 2 * u - 1;
    const lobe = Math.sin(Math.PI * 0.7 * Math.abs(split));
    const length = 0.13 + 0.15 * lobe + 0.01 * Math.cos(12 * Math.PI * u);
    return [
      0.027 * Math.sin(u * TAU) * v,
      0.252 + split * (0.012 + v * (0.146 + 0.069 * lobe)),
      0.302 + length * v,
    ];
  });
  pack.model("fish", m);
}
