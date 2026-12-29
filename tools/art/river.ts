// The river beside the farms, seen from below. Plants, stones, houses and
// the people who live there. The bed itself is built from its curve in
// game/river/river_bed.gd. Placement and collisions live in river.tscn.
// The bed lies at y=0. Hanging pieces have y=0 at the bright surface.
import {
  type Finish,
  Shape,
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
  ease,
  lathe,
  mix,
  open,
  ring,
  sheet,
  slab,
  spline,
  star,
  tube,
} from "./sculpt";
import {
  apron,
  beard,
  blossoms,
  cape,
  crown,
  hatBrim,
  longHair,
  recast,
  spear,
  spectacles,
  tiara,
} from "./villagers";

const GOLD: Finish = { gold: 0.56 };
const SLATE: Finish = { style: "slate" };
const KELP: Finish = { style: "kelp" };
const CORAL: Finish = { style: "coral" };
const WINDOW: Finish = { light: 1.18 };
const BRASS = "ffc662";
const PANE = "ffdf96";
const WOOD = "9a6440";
const DARK = "6d432f";
const PALE = "c89a68";
const CREAM = "fff1dc";
const MOSS = "6fae58";

const pack = new Archive();
const build = (name: string, draw: (m: Model) => void) => {
  const m = new Model();
  draw(m);
  pack.model(name, m);
};

const polar = (a: number, r: number, y = 0): Vec => [
  r * Math.sin(a),
  y,
  r * Math.cos(a),
];
const flat = (shape: Shape) => shape.turn(-Math.PI / 2, 0, 0);
const rod = (a: Vec, b: Vec, r: number, sides = 8) => {
  const shape = tube([a, b], r, sides);
  // Two small caps, so that sawn ends are never hollow.
  for (const end of [a, b]) shape.join(ball(r * 0.98, sides, 4).move(...end));
  return shape;
};

/** Rough surfaces share one cheap, smooth noise. */
function bumps([x, y, z]: Vec, seed: number) {
  return (
    Math.sin(x * 1.7 + seed) * Math.cos(z * 1.9 - seed * 1.3) +
    0.6 * Math.sin(y * 2.7 + x * 1.1 + seed * 2.1) +
    0.35 * Math.sin(x * 4.3 - z * 3.7 + y * 3.1 + seed)
  );
}

function rock(seed: number, size: Vec, detail = 22) {
  return ball(1, detail, Math.round(detail * 0.62)).bend((p) => {
    const k = 1 + 0.13 * bumps([p[0] * 1.6, p[1] * 1.6, p[2] * 1.6], seed);
    return [p[0] * k * size[0], p[1] * k * size[1], p[2] * k * size[2]];
  });
}

const stone =
  (a: string, b: string, low: number, high: number) =>
  (p: Vec): string =>
    blend(a, b, ease(low, high, p[1] + 0.12 * bumps(p, 3)));

// ---------------------------------------------------------------- plants

function blade(
  root: Vec,
  tall: number,
  wide: number,
  yaw: number,
  lean: number,
  curl = 0.4,
) {
  const s = sheet(
    (u, v) => {
      const w =
        wide * Math.pow(1 - v, 0.55) * (0.55 + 0.45 * Math.min(1, v * 5));
      const x = (u - 0.5) * w;
      const z = lean * v * v + curl * 0.18 * Math.sin(v * 7);
      return [x, v * tall, z + Math.abs(u - 0.5) * w * 0.35];
    },
    2,
    9,
    70,
  );
  return s.turn(0, yaw, 0).move(...root);
}

function plants() {
  const greens = [
    ["2d7d4f", "8fd66a"],
    ["2f8a72", "7fe0a8"],
    ["6d8a35", "d8dc6c"],
    ["7b4a86", "e09ad0"],
  ];
  greens.forEach(([low, high], i) =>
    build(`weed${i}`, (m) => {
      const roll = dice(41 + i * 17);
      for (let k = 0; k < 15; k++) {
        const a = roll(0, TAU);
        const tall = roll(1.2, 3.1);
        m.add(
          blade(
            polar(a, roll(0, 0.62), -0.08),
            tall,
            roll(0.13, 0.25),
            roll(0, TAU),
            roll(0.25, 0.9),
          ),
          (p) => blend(low, high, p[1] / 2.9),
          KELP,
        );
      }
    }),
  );
  // A tall curtain of river kelp. The leaves climb around the stem.
  for (let i = 0; i < 3; i++)
    build(`kelp${i}`, (m) => {
      const roll = dice(7 + i * 31);
      const [low, high] = [
        ["2c6b45", "a5d65c"],
        ["33704f", "76d6a0"],
        ["6b6a2c", "ecc75e"],
      ][i];
      for (let s = 0; s < 4; s++) {
        const [x, , z] = polar((s / 4) * TAU + roll(0, 1), roll(0.1, 0.75));
        const tall = roll(5.4, 7.9);
        const swing = roll(0.2, 0.5);
        const spine = (v: number): Vec => [
          x + swing * Math.sin(v * 5 + s),
          v * tall - 0.1,
          z + swing * Math.cos(v * 4.2 + s * 2),
        ];
        const line = Array.from({ length: 13 }, (_, k) => spine(k / 12));
        m.add(
          tube(line, (t) => 0.045 * (1 - t * 0.6), 5),
          low,
          KELP,
        );
        for (let k = 1; k < 17; k++) {
          const v = k / 17;
          const at = spine(v);
          const a = k * 2.4 + s;
          const leaf = sheet(
            (u, w) => {
              const wide =
                0.34 * Math.sin(Math.PI * Math.min(1, w * 0.94 + 0.05));
              return [
                (u - 0.5) * wide,
                0.42 * w + 0.13 * Math.sin(w * 5),
                w * 0.92,
              ];
            },
            2,
            5,
            70,
          );
          m.add(
            leaf
              .size(0.72 + 0.5 * (1 - v))
              .turn(0, a, 0)
              .move(...at),
            blend(low, high, 0.25 + 0.75 * v),
            KELP,
          );
        }
      }
    });
  // Reeds stand in the shallows and break the surface.
  for (let i = 0; i < 2; i++)
    build(`reed${i}`, (m) => {
      const roll = dice(113 + i * 7);
      for (let k = 0; k < 11; k++) {
        const [x, , z] = polar(roll(0, TAU), roll(0.1, 1.15));
        const tall = roll(7.2, 9.6);
        const dx = roll(-0.4, 0.4);
        m.add(
          tube(
            [
              [x, -0.2, z],
              [x + dx * 0.3, tall * 0.5, z],
              [x + dx, tall, z + dx * 0.4],
            ],
            (t) => 0.05 - 0.02 * t,
            6,
          ),
          (p) => blend("4f7a3c", "c3cf6a", p[1] / 9),
          SLATE,
        );
        m.add(
          blade([x, 0.3, z], roll(3.2, 6.2), 0.2, roll(0, TAU), roll(0.4, 1.3)),
          (p) => blend("3f8548", "b0d463", p[1] / 6),
          KELP,
        );
      }
    });
  // Lily pads float at y=0. Their stems hang down to the bed.
  const petals = ["ffb7d8", "fff2e2", "ffd48a"];
  for (let i = 0; i < 3; i++)
    build(`lily${i}`, (m) => {
      const roll = dice(211 + i * 13);
      for (let k = 0; k < 5; k++) {
        const [x, , z] = polar(k * 1.35 + i, k ? roll(0.9, 2.5) : 0);
        const r = roll(0.62, 1.15);
        const cut = roll(0, TAU);
        const pad = sheet(
          (u, v) => {
            const a = cut + 0.16 + u * (TAU - 0.32);
            const d = r * v;
            return [
              x + d * Math.sin(a),
              0.05 * v * v * Math.cos(a * 3) + 0.03 * v,
              z + d * Math.cos(a),
            ];
          },
          22,
          4,
          70,
        );
        m.add(
          pad,
          (p) =>
            blend(
              "9ad45c",
              "3f8f4d",
              Math.hypot(p[0] - x, p[2] - z) / r + 0.2 * bumps(p, 4),
            ),
          { style: "both", glow: ["62a83e", 0.5] },
        );
        const bend = roll(-0.8, 0.8);
        m.add(
          tube(
            spline(
              [
                [x, 0, z],
                [x + bend * 0.4, -2.6, z + bend * 0.3],
                [x * 0.6 - bend * 0.3, -5.6, z * 0.6],
                [x * 0.35, -8.7, z * 0.35],
              ],
              4,
            ),
            0.032,
            5,
          ),
          "6f9a4a",
          SLATE,
        );
        if (k % 3 === 0)
          for (let ringOf = 0; ringOf < 2; ringOf++)
            for (let j = 0; j < 8; j++) {
              const leaf = ball(1, 8, 6)
                .size(0.09, 0.05, 0.24)
                .move(0, 0, 0.2)
                .turn(-0.55 - ringOf * 0.35, 0, 0)
                .turn(0, (j / 8) * TAU + ringOf * 0.4, 0);
              m.add(leaf.move(x + 0.42, 0.06, z), petals[i], {
                glow: [petals[i], 0.7],
              });
            }
      }
    });
}

// ---------------------------------------------------------------- stones

function stones() {
  const looks: [Vec, string, string][] = [
    [[1.5, 1.15, 1.25], "4d6f86", "a7c3bd"],
    [[1.2, 1.9, 1.15], "4a6480", "9db9c9"],
    [[2.1, 1.0, 1.4], "5b7280", "b9c4a4"],
    [[1.35, 1.35, 1.6], "56607f", "aab6cf"],
  ];
  looks.forEach(([size, low, high], i) =>
    build(`boulder${i}`, (m) => {
      const body = rock(i * 5.3 + 1, size, 26).move(0, size[1] * 0.62, 0);
      const top = size[1] * 1.45;
      m.add(
        body,
        (p) => {
          const base = stone(low, high, 0, top)(p);
          const moss = ease(0.62, 0.9, p[1] / top + 0.16 * bumps(p, i));
          return blend(base, "55853f", moss * 0.75);
        },
        SLATE,
      );
      const roll = dice(i * 71 + 5);
      for (let k = 0; k < 5; k++) {
        const s = roll(0.16, 0.4);
        const [x, , z] = polar(roll(0, TAU), roll(1.1, 1.5) * size[0]);
        m.add(
          rock(k + i, [s * 1.2, s * 0.7, s], 10).move(x, s * 0.3, z),
          blend(low, high, roll(0.3, 0.9)),
          SLATE,
        );
      }
    }),
  );
  for (let i = 0; i < 2; i++)
    build(`pebbles${i}`, (m) => {
      const roll = dice(i * 97 + 3);
      const tints = ["6a858e", "a3946f", "86655f", "50697e", "aaa38c"];
      for (let k = 0; k < 17; k++) {
        const s = roll(0.07, 0.24);
        const [x, , z] = polar(roll(0, TAU), 1.5 * Math.sqrt(roll()));
        m.add(
          rock(k * 1.7, [s * 1.3, s * 0.62, s], 8)
            .turn(0, roll(0, 3), 0)
            .move(x, s * 0.22, z),
          tints[Math.floor(roll(0, 4.99))],
          SLATE,
        );
      }
    });
  // A natural gate. The swimmer passes under its crown.
  build("arch", (m) => {
    const line = spline(
      [
        [-5.4, -0.6, 0.2],
        [-5.0, 2.4, 0],
        [-3.5, 5.0, -0.2],
        [0, 6.1, 0],
        [3.6, 5.2, 0.3],
        [5.1, 2.6, 0.1],
        [5.6, -0.6, 0],
      ],
      7,
    );
    const body = tube(line, (t) => 1.05 + 0.32 * Math.abs(t * 2 - 1), 14).bend(
      (p) => {
        const k = 0.16 * bumps(p, 5);
        return [p[0] + k, p[1] + k * 0.7, p[2] * (1.12 + k)];
      },
    );
    m.add(
      body,
      (p) =>
        blend(
          stone("46607e", "9fb9c4", 0, 6.4)(p),
          "55853f",
          0.7 * ease(5.5, 6.9, p[1] + 0.4 * bumps(p, 2)),
        ),
      SLATE,
    );
    const roll = dice(9);
    for (let k = 0; k < 12; k++) {
      const at = line[Math.floor(roll(8, line.length - 8))];
      m.add(
        blade([0, 0, 0], roll(0.7, 1.7), 0.17, 0, 0.3)
          .turn(Math.PI, roll(0, TAU), 0)
          .move(at[0], at[1] - 0.95, at[2] + roll(-0.5, 0.5)),
        (p) => blend("8fd66a", "2d7d4f", (p[1] - 3) / 3),
        KELP,
      );
    }
  });
}

// ------------------------------------------------------------- driftwood

function driftwood() {
  build("log", (m) => {
    const line = spline(
      [
        [-3.6, 0.5, 0.3],
        [-1.2, 0.66, -0.1],
        [1.4, 0.72, 0.1],
        [3.8, 1.05, -0.2],
      ],
      5,
    );
    m.add(
      tube(line, (t) => 0.62 - 0.2 * t, 14).bend((p) => {
        const k = 0.05 * Math.sin(p[1] * 11 + p[2] * 9);
        return [p[0], p[1] + k, p[2] + k];
      }),
      (p) =>
        blend("6b4a38", "8fa35a", ease(0.7, 1.35, p[1] + 0.15 * bumps(p, 1))),
      SLATE,
    );
    for (const [end, r, yaw] of [
      [line[0], 0.6, -Math.PI / 2],
      [line[line.length - 1], 0.42, Math.PI / 2],
    ] as [Vec, number, number][]) {
      m.add(
        slab(disc(r, 16), 0.06)
          .turn(0, yaw, 0)
          .move(...end),
        "d8b083",
        SLATE,
      );
      m.add(
        ring(r * 0.55, 0.02, 18, 4)
          .turn(0, yaw, 0)
          .move(...end),
        "a87a50",
        SLATE,
      );
    }
    for (const [a, b, c] of [
      [
        [-1.6, 1.0, 0],
        [-1.9, 2.0, 0.3],
        [-1.4, 2.8, 0.7],
      ],
      [
        [1.2, 0.9, 0.2],
        [1.4, 1.5, 0.9],
        [2.1, 1.7, 1.6],
      ],
      [
        [2.4, 1.2, -0.2],
        [2.9, 2.1, -0.5],
        [2.6, 2.9, -1.0],
      ],
    ] as Vec[][])
      m.add(
        tube(spline([a, b, c], 5), (t) => 0.17 - 0.12 * t, 7),
        "7a5742",
        SLATE,
      );
  });
  // Willow roots drop from y=0 and open like the fingers of a hand.
  for (let i = 0; i < 3; i++)
    build(`roots${i}`, (m) => {
      const roll = dice(i * 57 + 19);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU + roll(-0.3, 0.3);
        const long = roll(3.6, 8.4);
        const [x, , z] = polar(a, roll(0.2, 1.1));
        const [u, , w] = polar(a, roll(1.0, 2.6));
        const line = spline(
          [
            [x, 0.6, z],
            [mix(x, u, 0.5) + roll(-0.4, 0.4), -long * 0.35, mix(z, w, 0.5)],
            [u, -long * 0.7, w + roll(-0.5, 0.5)],
            [u + roll(-0.7, 0.7), -long, w + roll(-0.7, 0.7)],
          ],
          5,
        );
        m.add(
          tube(line, (t) => (0.24 - 0.2 * t) * (0.7 + (k % 3) * 0.3), 7),
          (p) => blend("8a624a", "b9a06c", ease(-1, -8, p[1])),
          SLATE,
        );
        if (k % 2 === 0)
          for (let j = 1; j < 4; j++) {
            const at = line[j * 4];
            m.add(
              tube(
                [
                  at,
                  [
                    at[0] + roll(-0.7, 0.7),
                    at[1] - roll(0.6, 1.3),
                    at[2] + roll(-0.7, 0.7),
                  ],
                ],
                (t) => 0.045 * (1 - 0.7 * t),
                5,
              ),
              "a98a62",
              SLATE,
            );
          }
      }
    });
  const caps: [string, string][] = [
    ["7df0ff", "3fa9ff"],
    ["ffb0f0", "b25cff"],
    ["c8ff9a", "4fe0a0"],
  ];
  caps.forEach(([light, deep], i) =>
    build(`mushroom${i}`, (m) => {
      const roll = dice(i * 23 + 2);
      for (let k = 0; k < 6; k++) {
        const s = k ? roll(0.35, 0.85) : 1.25;
        const [x, , z] = polar(roll(0, TAU), k ? roll(0.5, 1.1) : 0);
        const lean = roll(-0.18, 0.18);
        m.add(
          tube(
            [
              [x, -0.05, z],
              [x + lean * s * 0.5, 0.5 * s, z],
              [x + lean * s, 1.0 * s, z],
            ],
            (t) => s * (0.13 - 0.05 * t),
            8,
          ),
          "efe6d6",
          { glow: [light, 0.5] },
        );
        m.add(
          lathe(
            [
              [0, 0.02],
              [0.3, -0.02],
              [0.54, -0.1],
              [0.56, -0.05],
              [0.45, 0.16],
              [0.24, 0.31],
              [0, 0.36],
            ],
            18,
            60,
          )
            .size(s)
            .turn(0, 0, -lean)
            .move(x + lean * s, 1.0 * s, z),
          (p) => (p[1] > 1.02 * s ? deep : light),
          { glow: [blend(light, deep, 0.45), 2.3], light: 0.42 },
        );
      }
    }),
  );
}

// ------------------------------------------------------------ waymarkers

function waymarks() {
  // The board points to local -Z and shows its face to local +X and -X.
  build("arrow", (m) => {
    m.add(
      tube(
        spline(
          [
            [0, -0.3, 0],
            [0.05, 0.8, 0.03],
            [-0.03, 1.5, 0],
            [0, 2.12, 0],
          ],
          5,
        ),
        (t) => 0.13 - 0.03 * t,
        10,
      ),
      (p) => blend("7a5140", "b98a5c", p[1] / 3.3),
      SLATE,
    );
    const outline: [number, number][] = [
      [-1.25, -0.4],
      [0.72, -0.44],
      [0.72, -0.66],
      [1.5, 0],
      [0.72, 0.66],
      [0.72, 0.42],
      [-1.22, 0.44],
      [-1.06, 0.02],
    ];
    const face = (depth: number, grow: number, tint: string, finish: Finish) =>
      m.add(
        slab(
          outline.map(([x, y]) => [x * grow, y * (grow * 1.05)]),
          depth,
          0.35,
        )
          .turn(0, Math.PI / 2, 0)
          .move(0, 2.55, 0),
        tint,
        finish,
      );
    face(0.13, 1.06, DARK, {});
    face(0.17, 0.96, "e3b77c", {});
    for (const z of [-0.95, 1.0])
      for (const side of [-1, 1])
        m.add(ball(0.05, 8, 6).move(side * 0.09, 2.85, z), BRASS, GOLD);
    m.add(rod([0, 3.0, 0], [0, 3.45, 0], 0.06), DARK, SLATE);
    m.add(ball(0.2, 14, 10).move(0.02, 3.55, 0.04), "ffe7a8", {
      light: 1.3,
      glow: ["ffcf70", 2.4],
    });
    m.add(
      lathe(
        [
          [0.23, 0],
          [0.2, 0.1],
          [0, 0.2],
        ],
        14,
      ).move(0.02, 3.62, 0.04),
      "ff9f7d",
    );
  });
  // Pearls set into the bed. The tip looks downstream, to local -Z.
  build("chevron", (m) => {
    for (const side of [-1, 1])
      for (let k = 0; k < 6; k++) {
        const t = k / 5;
        const s = 0.17 - 0.012 * k;
        m.add(
          ball(1, 12, 8)
            .size(s, s * 0.6, s)
            .move(side * t * 1.25, 0.07, -0.8 + t * 1.3),
          blend("fff7d6", "8ff4e6", t),
          { light: 0.55, glow: [blend("ffe9a0", "5ff0e0", t), 2.6] },
        );
      }
  });
  build("lamp_shell", (m) => {
    m.add(rod([0, -0.2, 0], [0, 2.1, 0], 0.07), DARK, SLATE);
    const cup = sheet(
      (u, v) => {
        const a = mix(-1.5, 1.5, u);
        const r =
          0.46 * Math.sin((v * Math.PI) / 2) * (1 + 0.05 * Math.cos(a * 14));
        return [
          r * Math.sin(a),
          0.62 * v * Math.cos(a * 0.55),
          -0.18 * (1 - v * v),
        ];
      },
      30,
      7,
    );
    for (const yaw of [0, Math.PI])
      m.add(cup.copy().turn(0, yaw, 0).move(0, 2.05, 0), "ffb59a", {
        style: "both",
      });
    m.add(ball(0.21, 14, 10).move(0, 2.36, 0), "fff0bc", {
      light: 1.35,
      glow: ["ffd98a", 2.5],
    });
  });
}

// ---------------------------------------------------------------- houses

function window(m: Model, at: Vec, yaw: number, r: number, tilt = 0) {
  const put = (s: Shape, tint: string, f: Finish) =>
    m.add(
      s
        .turn(-tilt, 0, 0)
        .turn(0, yaw, 0)
        .move(...at),
      tint,
      f,
    );
  put(slab(disc(r, 20), 0.1), PANE, WINDOW);
  put(ring(r * 1.06, r * 0.17, 24, 7), PALE, {});
  put(block(r * 2, r * 0.13, 0.05, 0.01).move(0, 0, 0.07), PALE, {});
  put(block(r * 0.13, r * 2, 0.05, 0.01).move(0, 0, 0.07), PALE, {});
}

function doorway(m: Model, at: Vec, yaw: number, tint: string, k = 1) {
  const shape: [number, number][] = [[-0.62, 0]];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (1 - i / 12);
    shape.push([0.62 * Math.cos(a), 1.25 + 0.62 * Math.sin(a)]);
  }
  shape.push([0.62, 0]);
  const put = (s: Shape, c: string, f: Finish = {}) =>
    m.add(
      s
        .size(k)
        .turn(0, yaw, 0)
        .move(...at),
      c,
      f,
    );
  put(
    slab(
      shape.map(([x, y]) => [x * 1.24, y * 1.13] as [number, number]),
      0.22,
    ),
    PALE,
  );
  put(slab(shape, 0.3), tint);
  for (const x of [-0.3, 0, 0.3])
    put(block(0.025, 1.5, 0.02, 0.005).move(x, 0.85, 0.155), DARK);
  put(ball(0.07, 10, 8).move(0.42, 0.95, 0.19), BRASS, GOLD);
  put(slab(disc(0.2, 16), 0.32).move(0, 1.38, 0), PANE, WINDOW);
}

function smoke(m: Model, at: Vec, k = 1) {
  m.add(
    lathe(
      [
        [0.24, 0],
        [0.22, 0.7],
        [0.31, 0.75],
        [0.31, 0.92],
        [0.2, 0.92],
        [0.19, 0.5],
      ],
      14,
    )
      .size(k)
      .move(...at),
    "a86f5b",
    SLATE,
  );
}

function houses() {
  // A clay jug that once rolled off a farm cart.
  build("house_jug", (m) => {
    const clay = (p: Vec) => {
      const band = Math.abs(((p[1] * 1.5) % 2) - 1) < 0.16 && p[1] > 1;
      return band ? "ffe2b0" : blend("a4513a", "e28a58", p[1] / 5.4);
    };
    m.add(
      lathe(
        [
          [0, 0],
          [1.7, 0],
          [2.2, 0.5],
          [2.65, 1.6],
          [2.6, 2.6],
          [2.05, 3.7],
          [1.2, 4.4],
          [1.0, 5.0],
          [1.3, 5.5],
          [1.42, 5.62],
          [1.25, 5.64],
          [0.85, 5.1],
          [0, 5.0],
        ],
        40,
        44,
      ),
      clay,
      { rough: 0.55 },
    );
    m.add(
      tube(
        spline(
          [
            [-1.05, 4.9, 0],
            [-2.3, 5.3, 0],
            [-3.2, 4.2, 0],
            [-2.5, 2.7, 0],
          ],
          8,
        ),
        0.24,
        12,
      ),
      "c96a48",
      { rough: 0.55 },
    );
    doorway(m, [0, 0, 2.5], 0, "3f8f8a", 1.15);
    window(m, [1.75, 2.3, 1.95], 0.73, 0.42, 0.05);
    window(m, [-1.75, 2.3, 1.95], -0.73, 0.42, 0.05);
    m.add(
      lathe(
        [
          [1.75, 5.55],
          [1.2, 6.1],
          [0.5, 6.5],
          [0, 6.6],
        ],
        20,
      ),
      (p) => blend("4f8f52", "a8d66a", p[1] - 5.5 + 0.2 * bumps(p, 2)),
      SLATE,
    );
  });
  // A farmer's lost boot with a bell in the laces.
  build("house_boot", (m) => {
    const leather = (p: Vec) =>
      blend("6b3d3a", "b8704e", clamp(p[1] / 5.8 + 0.1 * bumps(p, 1)));
    m.add(
      sheet(
        (u, v) => {
          const a = u * TAU;
          const y = v * 5.7;
          const foot = 1 - ease(1.3, 2.9, y);
          const rx = mix(1.55, 1.72, foot) + 0.12 * ease(4.9, 5.7, y);
          const front = mix(1.55, 3.7, foot * Math.pow(1 - y / 7, 0.4));
          const c = Math.cos(a);
          return [rx * Math.sin(a), y, c > 0 ? c * front : c * 1.65];
        },
        44,
        22,
        60,
      ),
      leather,
      { rough: 0.6 },
    );
    m.add(
      sheet(
        (u, v) => {
          const a = u * TAU;
          const c = Math.cos(a);
          return [
            1.92 * v * Math.sin(a),
            1.72 - 0.4 * v * v * c,
            (c > 0 ? 2.9 : 1.6) * c * v * 0.6,
          ];
        },
        30,
        4,
      ),
      "8a5040",
      { rough: 0.6 },
    );
    m.add(
      slab(
        Array.from({ length: 40 }, (_, i) => {
          const a = (i / 40) * TAU;
          const c = Math.cos(a);
          return [1.86 * Math.sin(a), c > 0 ? c * 3.85 : c * 1.8] as [
            number,
            number,
          ];
        }),
        0.34,
        0.05,
      )
        .turn(Math.PI / 2, 0, 0)
        .move(0, 0.14, 0),
      "4a3038",
    );
    m.add(
      ring(1.7, 0.2, 36, 10)
        .turn(Math.PI / 2, 0, 0)
        .move(0, 5.68, 0),
      "ffd9a0",
      { rough: 0.95 },
    );
    m.add(
      lathe(
        [
          [2.2, 5.75],
          [1.5, 6.6],
          [0.7, 7.7],
          [0, 8.5],
        ],
        24,
      ),
      (p) => (Math.sin(p[1] * 9) > 0.2 ? "e8b95e" : "c98f45"),
      SLATE,
    );
    for (let i = 0; i < 4; i++) {
      const y = 2.75 + i * 0.68;
      const z = mix(2.15, 1.62, ease(0, 2, i));
      for (const side of [-1, 1])
        m.add(
          tube(
            [
              [side * 0.5, y, z],
              [0, y + 0.18, z + 0.2],
              [-side * 0.5, y + 0.42, z],
            ],
            0.06,
            6,
          ),
          "fff0c8",
        );
    }
    doorway(m, [1.62, 0.25, 0], Math.PI / 2, "e0693f", 1.05);
    window(m, [1.6, 3.9, 0.1], Math.PI / 2, 0.42);
    window(m, [-1.6, 3.1, 0.1], -Math.PI / 2, 0.42);
    smoke(m, [-0.7, 6.4, -0.5], 1.2);
  });
  // The kettle of the mill, with its spout for a chimney.
  build("house_kettle", (m) => {
    const enamel = (p: Vec) => {
      const dot = Math.sin(Math.atan2(p[0], p[2]) * 9) * Math.sin(p[1] * 4.1);
      return dot > 0.86 ? "fff6e0" : blend("2f6fae", "58b4e6", p[1] / 4);
    };
    m.add(
      lathe(
        [
          [0, 0],
          [2.5, 0],
          [2.95, 0.4],
          [2.9, 1.6],
          [2.4, 2.9],
          [1.6, 3.6],
          [1.5, 3.7],
          [1.7, 3.8],
          [1.2, 4.2],
          [0.4, 4.5],
          [0, 4.5],
        ],
        44,
        44,
      ),
      enamel,
      { rough: 0.3 },
    );
    m.add(ball(0.34, 16, 10).move(0, 4.75, 0), BRASS, GOLD);
    m.add(
      tube(
        spline(
          [
            [2.3, 1.2, 0],
            [3.6, 1.6, 0],
            [4.0, 3.1, 0],
            [4.7, 4.1, 0],
          ],
          8,
        ),
        (t) => 0.62 - 0.3 * t,
        16,
      ),
      "4796cf",
      { rough: 0.3 },
    );
    m.add(
      tube(
        spline(
          [
            [-1.9, 3.3, 0],
            [-2.4, 5.1, 0],
            [0, 6.6, 0],
            [2.4, 5.1, 0],
            [1.9, 3.3, 0],
          ],
          8,
        ),
        0.15,
        10,
      ),
      DARK,
    );
    doorway(m, [0, 0, 2.8], 0, "ffd06a", 1.1);
    window(m, [1.86, 1.75, 2.22], 0.7, 0.42, 0.3);
    window(m, [-1.86, 1.75, 2.22], -0.7, 0.42, 0.3);
  });
  // A willow stump with a mossy lid and three round windows.
  build("house_stump", (m) => {
    m.add(
      sheet(
        (u, v) => {
          const a = u * TAU;
          const y = v * 4.2;
          const foot = Math.pow(1 - v, 2.6);
          const r =
            2.05 +
            0.1 * Math.sin(a * 11) +
            foot * (0.75 + 0.75 * Math.max(0, Math.cos(a * 5 + 0.6)));
          return [r * Math.sin(a), y - 0.1, r * Math.cos(a)];
        },
        66,
        16,
        60,
      ),
      (p) =>
        blend(
          "5f4338",
          "a57a55",
          clamp(p[1] / 4 + 0.12 * Math.sin(Math.atan2(p[0], p[2]) * 22)),
        ),
      SLATE,
    );
    m.add(
      lathe(
        [
          [2.6, 4.0],
          [2.75, 4.25],
          [2.1, 5.0],
          [1.1, 5.6],
          [0, 5.8],
        ],
        30,
      ).bend((p) => [p[0], p[1] + 0.12 * bumps(p, 4), p[2]]),
      (p) => blend("4c8a4a", "a9d862", clamp((p[1] - 4) / 1.9)),
      SLATE,
    );
    blooms(m, 5.2, 1.5);
    doorway(m, [0, 0, 2.15], 0, "8f5fc0", 1.08);
    window(m, [1.55, 2.7, 1.45], 0.8, 0.38);
    window(m, [-1.55, 2.7, 1.45], -0.8, 0.38);
    smoke(m, [1.0, 5.0, -0.7]);
  });
}

function blooms(m: Model, y: number, r: number) {
  for (let k = 0; k < 5; k++) {
    const [x, , z] = polar(k * 1.3 + 0.4, r);
    for (let j = 0; j < 5; j++)
      m.add(
        ball(1, 7, 5)
          .size(0.08, 0.04, 0.14)
          .move(0, 0, 0.14)
          .turn(0, (j / 5) * TAU, 0)
          .move(x, y - 0.1, z),
        ["ff9fc6", CREAM, "ffd36a"][k % 3],
        CORAL,
      );
  }
}

// ------------------------------------------------------ the sunken farm

function farm() {
  build("mill_wheel", (m) => {
    for (const side of [-1, 1]) {
      m.add(ring(3.7, 0.15, 48, 8).move(0, 0, side * 0.75), WOOD, SLATE);
      m.add(ring(2.5, 0.1, 40, 7).move(0, 0, side * 0.75), DARK, SLATE);
      for (let i = 0; i < 6; i++)
        m.add(
          block(0.2, 7.3, 0.16, 0.03)
            .turn(0, 0, (i / 6) * Math.PI)
            .move(0, 0, side * 0.75),
          "85553c",
          SLATE,
        );
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      m.add(
        block(1.15, 0.09, 1.7, 0.02).move(3.75, 0, 0).turn(0, 0, a),
        blend(PALE, MOSS, i % 3 === 0 ? 0.6 : 0.1),
        SLATE,
      );
    }
    m.add(rod([0, 0, -1.5], [0, 0, 1.9], 0.3, 12), "5a4138", SLATE);
    m.add(slab(star(6, 0.6, 0.34), 0.2, 0.1).move(0, 0, 1.0), BRASS, GOLD);
  });
  build("mill_wall", (m) => {
    const roll = dice(77);
    for (let row = 0; row < 9; row++)
      for (let k = 0; k < 7; k++) {
        const y = row * 0.72;
        // The upper courses fell long ago and lie around the foot.
        if (y > 6.2 - Math.abs(k - 2) * 0.75 + roll(-0.4, 0.4)) continue;
        const x = -3.4 + k * 1.12 + (row % 2) * 0.5;
        m.add(
          block(1.06, 0.68, 0.95, 0.09)
            .turn(roll(-0.02, 0.02), roll(-0.03, 0.03), roll(-0.02, 0.02))
            .move(x, y + 0.34, roll(-0.05, 0.05)),
          blend(
            blend("5d7388", "b0b7ac", roll()),
            MOSS,
            row > 5 ? 0.45 : roll(0, 0.2),
          ),
          SLATE,
        );
      }
    for (let k = 0; k < 8; k++)
      m.add(
        block(0.95, 0.62, 0.85, 0.09)
          .turn(roll(-0.4, 0.4), roll(0, 3), roll(-0.4, 0.4))
          .move(roll(-4, 5), 0.2, roll(0.9, 2.2)),
        blend("5d7388", "a9b2a6", roll()),
        SLATE,
      );
  });
  // Three spans of the farm road. The deck itself is above the water.
  build("bridge", (m) => {
    const roll = dice(31);
    for (const x of [-7.4, 7.4])
      for (let row = 0; row < 12; row++) {
        const y = row * 0.82;
        for (let k = 0; k < 4; k++)
          m.add(
            block(2.5 - 0.02 * row, 0.78, 1.45, 0.1)
              .turn(0, roll(-0.03, 0.03), 0)
              .move(x + roll(-0.05, 0.05), y + 0.3, -2.2 + k * 1.46),
            blend(
              blend("566b84", "a7b1b0", roll()),
              MOSS,
              row < 3 ? 0.4 : roll(0, 0.25),
            ),
            SLATE,
          );
      }
    for (let k = 0; k < 4; k++) {
      const z = -2.2 + k * 1.46;
      for (let i = 0; i < 15; i++) {
        const a = Math.PI * ((i + 0.5) / 15);
        m.add(
          block(1.38, 1.0, 1.42, 0.09)
            .move(0, 0, 0)
            .turn(0, 0, a - Math.PI / 2)
            .move(6.5 * Math.cos(a), 4.1 + 4.0 * Math.sin(a), z),
          blend(blend("60748b", "b6bcb4", roll()), MOSS, roll(0, 0.25)),
          SLATE,
        );
      }
    }
  });
  build("cart", (m) => {
    for (let i = 0; i < 5; i++)
      m.add(
        block(0.42, 0.1, 3.5, 0.02).move(-0.9 + i * 0.45, 1.05, 0),
        i % 2 ? WOOD : "ad7a50",
        SLATE,
      );
    for (const side of [-1, 1]) {
      for (const y of [1.4, 1.85])
        m.add(
          block(0.09, 0.32, 3.5, 0.02).move(side * 1.12, y, 0),
          "c2603f",
          SLATE,
        );
      for (const z of [-1.6, 0, 1.6])
        m.add(
          block(0.13, 1.1, 0.13, 0.02).move(side * 1.06, 1.5, z),
          DARK,
          SLATE,
        );
      const wheel = (s: Shape, tint: string, f: Finish) =>
        m.add(
          s
            .turn(0, Math.PI / 2, 0)
            .turn(0, 0, side * 0.09)
            .move(side * 1.36, 0.82, 0.7),
          tint,
          f,
        );
      wheel(ring(0.82, 0.09, 30, 7), "d08a4a", SLATE);
      wheel(ball(0.17, 12, 8), BRASS, GOLD);
      for (let i = 0; i < 4; i++)
        wheel(
          block(0.09, 1.6, 0.08, 0.02).turn(0, 0, (i / 4) * Math.PI),
          "ad7a50",
          SLATE,
        );
    }
    for (const side of [-1, 1])
      m.add(
        rod([side * 0.7, 1.0, -1.7], [side * 0.5, 0.1, -4.0], 0.07),
        DARK,
        SLATE,
      );
    // A load of pumpkins has taken root.
    for (const [x, z, s] of [
      [-0.45, 0.8, 0.52],
      [0.5, 0.3, 0.62],
      [-0.3, -0.6, 0.45],
    ])
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        m.add(
          ball(1, 9, 7)
            .size(0.26 * s, 0.62 * s, 0.4 * s)
            .move(0, 0, 0.44 * s)
            .turn(0, a, 0)
            .move(x, 1.1 + 0.6 * s, z),
          i % 2 ? "ff9a3f" : "f07f2c",
          CORAL,
        );
      }
  });
  build("churn", (m) => {
    m.add(
      lathe(
        [
          [0, 0],
          [0.42, 0],
          [0.45, 0.06],
          [0.45, 0.85],
          [0.27, 1.12],
          [0.27, 1.25],
          [0.34, 1.3],
          [0.3, 1.36],
          [0, 1.4],
        ],
        22,
      ),
      (p) => (Math.abs(p[1] - 0.6) < 0.06 ? "6a93b8" : "d3e4ea"),
      { rough: 0.3 },
    );
    for (const side of [-1, 1])
      m.add(
        ring(0.12, 0.028, 14, 6).move(side * 0.47, 0.95, 0),
        "9fb7c4",
        GOLD,
      );
  });
  build("rowboat", (m) => {
    // Hull at y=0. Only the painted bottom is ever seen.
    m.add(
      sheet(
        (u, v) => {
          const t = v * 2 - 1;
          const wide = 1.05 * Math.pow(1 - Math.pow(Math.abs(t), 2.4), 0.6);
          const a = mix(-1, 1, u);
          return [
            wide * a,
            -0.75 * (1 - a * a) * Math.pow(1 - Math.abs(t) ** 3, 0.5) + 0.12,
            t * 2.9,
          ];
        },
        12,
        20,
        60,
      ),
      (p) =>
        p[1] > -0.12
          ? "fff0d0"
          : Math.sin(p[1] * 26) > 0.7
            ? "a33f35"
            : "d65b45",
      { style: "both", rough: 0.5 },
    );
    m.add(block(0.09, 0.2, 5.2, 0.03).move(0, -0.68, 0), DARK);
    for (const side of [-1, 1])
      m.add(
        rod([side * 0.9, 0.15, 0.3], [side * 2.4, -0.55, -0.7], 0.05),
        PALE,
      );
  });
  // The dungeon drain, with two bars bent aside.
  build("culvert", (m) => {
    const roll = dice(12);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      m.add(
        block(0.98, 0.95, 1.9, 0.12)
          .turn(0, 0, -a)
          .move(2.75 * Math.sin(a), 2.3 + 2.75 * Math.cos(a), 0),
        blend("4b5f7c", "9aa9b8", roll()),
        SLATE,
      );
    }
    m.add(slab(disc(2.6, 32), 0.1).move(0, 2.3, 0.7).flip(), "071522", {
      rough: 1,
    });
    m.add(slab(disc(2.6, 32), 0.1).move(0, 2.3, 0.7), "071522", { rough: 1 });
    [-1.7, -1.05, 1.05, 1.7].forEach((x) => {
      const h = Math.sqrt(2.5 * 2.5 - x * x);
      const push = Math.abs(x) < 1.2 ? Math.sign(x) * 0.42 : 0;
      m.add(
        tube(
          spline(
            [
              [x * 0.8, 2.3 - h, -0.6],
              [x + push, 2.0, -0.75],
              [x + push, 2.8, -0.75],
              [x * 0.8, 2.3 + h, -0.6],
            ],
            6,
          ),
          0.085,
          8,
        ),
        "4a5568",
        { rough: 0.45 },
      );
    });
  });
}

// --------------------------------------------------- Nymphadora's cottage

const SIDES = 8;
const WALL = 4.62;
const DOOR = { half: 1.52, tall: 3.3 };

function octagon(r: number, y: number): Vec[] {
  return Array.from({ length: SIDES }, (_, i) =>
    polar(((i - 0.5) / SIDES) * TAU, r / Math.cos(Math.PI / SIDES), y),
  );
}

function thatch(m: Model) {
  const eaves = 6.1;
  const top = 8.9;
  const layers = 5;
  for (let k = 0; k < layers; k++) {
    const low = k / layers;
    const high = (k + 1.25) / layers;
    const radius = (t: number) =>
      eaves * Math.pow(1 - Math.min(1, t), 0.86) + 0.05;
    const height = (t: number) => mix(3.75, top, Math.min(1, t));
    m.add(
      sheet(
        (u, v) => {
          const a = u * TAU;
          const t = mix(low, high, v);
          const ruffle = (1 - v) * 0.16 * Math.sin(a * 26 + k * 2.1);
          const r = radius(t) + (1 - v) * 0.34 + ruffle;
          const lean = 0.75 * t * t;
          return [
            r * Math.sin(a) + lean,
            height(t) - (1 - v) * 0.16,
            r * Math.cos(a),
          ];
        },
        88,
        4,
        55,
      ),
      (p) => {
        const a = Math.atan2(p[0], p[2]);
        const straw = blend(
          "b57f3a",
          "f2ca72",
          0.5 + 0.5 * Math.sin(a * 52 + k),
        );
        return blend(
          straw,
          "6fae58",
          0.55 * ease(0.5, 1.4, bumps([p[0] * 0.6, p[1], p[2] * 0.6], 6)),
        );
      },
      SLATE,
    );
  }
  // The underside closes the roof when the lens looks up from the path.
  m.add(
    sheet(
      (u, v) => {
        const a = u * TAU;
        const r = mix(eaves + 0.3, 0, v);
        return [r * Math.sin(a), mix(3.62, 4.4, v), r * Math.cos(a)];
      },
      48,
      3,
    ).flip(),
    "7d5638",
    SLATE,
  );
}

function limb(m: Model, points: Vec[], r: number) {
  const shellTint = (p: Vec) =>
    blend("d64b3c", "ff9a6a", clamp(0.5 + 0.35 * bumps(p, 2)));
  const line = spline(points, 6);
  m.add(
    tube(line, (t) => r * (1.05 - 0.62 * t), 12),
    shellTint,
    {
      style: "coral",
    },
  );
  for (const at of points.slice(1, -1))
    m.add(ball(r * 1.04, 14, 9).move(...at), "ffb27c", CORAL);
}

function claw(m: Model, at: Vec, side: number) {
  for (const up of [1, -1]) {
    const jaw = tube(
      spline(
        [
          [0, 0, 0],
          [0, 0.45 * up, 0.55],
          [0, 0.42 * up, 1.35],
          [0, 0.05 * up, 1.95],
        ],
        7,
      ),
      (t) => 0.62 * Math.pow(1 - t, 0.6) + 0.04,
      14,
    ).size(0.72, 1, 1);
    m.add(
      jaw.turn(-0.75, side * 0.45, 0).move(...at),
      (p) => blend("d64b3c", "ffc08a", clamp((p[1] - at[1]) * 0.6)),
      CORAL,
    );
  }
}

function cottage() {
  build("hut", (m) => {
    const logs = 11;
    const step = 0.4;
    for (let row = 0; row < logs; row++) {
      const y = 0.22 + row * step;
      const corners = octagon(WALL, y + (row % 2 ? 0.06 : 0));
      for (let i = 0; i < SIDES; i++) {
        const a = corners[i];
        const b = corners[(i + 1) % SIDES];
        const past = (from: Vec, to: Vec): Vec => {
          const d = Math.hypot(to[0] - from[0], to[2] - from[2]);
          const k = 0.38 / d;
          return [
            to[0] + (to[0] - from[0]) * k,
            to[1],
            to[2] + (to[2] - from[2]) * k,
          ];
        };
        const tint = ["9a6643", "ab7750", "8a5a3e"][(row * 3 + i) % 3];
        const beam = (p: Vec, q: Vec) =>
          m.add(
            rod(p, q, 0.255, 10),
            (at) => blend(tint, MOSS, 0.5 * ease(0.9, 0, at[1])),
            SLATE,
          );
        const front = i === 0;
        if (front && y < DOOR.tall) {
          beam(past(b, a), [-DOOR.half - 0.12, a[1], a[2]]);
          beam([DOOR.half + 0.12, b[1], b[2]], past(a, b));
        } else beam(past(b, a), past(a, b));
      }
    }
    // Carved posts and a lintel hide the sawn ends around the door.
    for (const side of [-1, 1]) {
      m.add(
        block(0.36, DOOR.tall + 0.25, 0.72, 0.06).move(
          side * (DOOR.half + 0.12),
          DOOR.tall / 2 + 0.1,
          WALL,
        ),
        "e0a865",
        SLATE,
      );
      for (let k = 0; k < 4; k++)
        m.add(
          ball(0.12, 12, 8)
            .size(1, 1, 0.4)
            .move(side * (DOOR.half + 0.12), 0.6 + k * 0.8, WALL + 0.38),
          k % 2 ? "ff8f6d" : "6fe0d0",
          CORAL,
        );
    }
    m.add(
      block(3.9, 0.42, 0.78, 0.07).move(0, DOOR.tall + 0.32, WALL),
      "e0a865",
      SLATE,
    );
    m.add(
      slab(star(8, 0.36, 0.2), 0.14, 0.1).move(
        0,
        DOOR.tall + 0.34,
        WALL + 0.42,
      ),
      "ffe08a",
      {
        light: 0.9,
      },
    );
    for (const i of [1, 2, 6, 7]) {
      const a = (i / SIDES) * TAU;
      const [x, , z] = polar(a, WALL + 0.2);
      window(m, [x, 2.1, z], a, 0.62);
    }
    thatch(m);
    // Two curious eyes on stalks look over the eaves.
    for (const side of [-1, 1]) {
      m.add(
        tube(
          spline(
            [
              [side * 1.3, 4.9, 3.4],
              [side * 1.5, 5.8, 4.1],
              [side * 1.45, 6.5, 4.3],
            ],
            6,
          ),
          0.2,
          10,
        ),
        "f0795a",
        CORAL,
      );
      m.add(ball(0.58, 20, 14).move(side * 1.45, 6.85, 4.35), "fffbee", {
        rough: 0.25,
      });
      m.add(
        ball(0.33, 16, 10)
          .size(1, 1, 0.5)
          .move(side * 1.4, 6.8, 4.82),
        "35506e",
        { rough: 0.2 },
      );
      m.add(ball(0.09, 8, 6).move(side * 1.4 + 0.12, 6.95, 4.99), "ffffff", {
        light: 1,
      });
    }
    // Six folded legs carry the house whenever it moves to another pool.
    for (const side of [-1, 1]) {
      for (const [k, z] of [-2.9, -0.4, 1.9].entries())
        limb(
          m,
          [
            [side * 4.4, 1.2, z],
            [side * 6.3, 3.5, z * 1.25],
            [side * 7.7, 1.7, z * 1.4 + 0.3],
            [side * 8.1, -0.1, z * 1.45 + (k - 1) * 0.5],
          ],
          0.46,
        );
      limb(
        m,
        [
          [side * 3.9, 1.0, 3.2],
          [side * 5.1, 1.7, 5.0],
          [side * 4.6, 2.5, 6.4],
        ],
        0.44,
      );
      claw(m, [side * 4.6, 2.6, 6.4], side * -0.5);
    }
    smoke(m, [-2.4, 5.6, -1.6], 1.7);
  });
  build("hut_room", (m) => {
    // Boards along Z, cut by the outline of the walls.
    const half = (x: number) => {
      const c = Math.tan(Math.PI / SIDES) * WALL;
      return Math.min(WALL, WALL + c - Math.abs(x)) - 0.05;
    };
    for (let i = 0; i < 20; i++) {
      const x = -4.4 + i * 0.463;
      const long = half(Math.max(Math.abs(x - 0.23), Math.abs(x + 0.23)));
      if (long <= 0) continue;
      m.add(
        block(0.445, 0.08, long * 2, 0.012).move(x, 0.02, 0),
        ["9b6a49", "b07c55", "8c5d42"][(i * 7) % 3],
        { rough: 0.6 },
      );
    }
    m.add(block(3.1, 0.06, 1.3, 0.02).move(0, 0.03, WALL + 0.35), "b98a5c");
    const rug = (r: number, y: number, tint: string) =>
      m.add(flat(slab(disc(r, 40), 0.02)).move(0, y, 1.15), tint, {
        rough: 0.95,
      });
    rug(1.65, 0.075, "ffd98f");
    rug(1.5, 0.083, "7a4b9c");
    m.add(flat(slab(star(8, 1.2, 0.65), 0.02)).move(0, 0.092, 1.15), "ff9f8a", {
      rough: 0.95,
    });
    rug(0.42, 0.1, "8ff0de");
    // Rafters meet over the cauldron, with bundles of herbs between them.
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * TAU;
      m.add(rod(polar(a, 4.6, 4.35), polar(a, 0.3, 5.7), 0.13, 8), "7a4f38");
    }
    m.add(
      sheet(
        (u, v) => polar(u * TAU, mix(4.9, 0.1, v), mix(4.45, 5.85, v)),
        32,
        4,
      ).flip(),
      "b98956",
      { rough: 0.9 },
    );
    const roll = dice(5);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3;
      if (Math.cos(a) > 0.86) continue;
      const [x, , z] = polar(a, 3.55);
      for (let k = 0; k < 7; k++)
        m.add(
          blade([0, 0, 0], roll(0.45, 0.8), 0.1, 0, 0.16)
            .turn(Math.PI, k * 0.9, 0)
            .move(x, 4.35, z),
          ["8fd66a", "e09ad0", "ffcf6a"][i % 3],
          { style: "both" },
        );
      m.add(
        ring(0.07, 0.025, 10, 5)
          .turn(Math.PI / 2, 0, 0)
          .move(x, 4.27, z),
        "e0584a",
      );
    }
  });
  build("hut_shelves", (m) => {
    for (const x of [-1.15, 1.15])
      m.add(block(0.1, 2.7, 0.42, 0.02).move(x, 1.35, 0), DARK);
    const tints = ["7df0c8", "ff9ac0", "ffd06a", "8fb4ff", "c99aff", "ff8a5c"];
    for (let row = 0; row < 4; row++) {
      const y = 0.35 + row * 0.68;
      m.add(block(2.3, 0.08, 0.44, 0.02).move(0, y, 0), "b07c55");
      for (let k = 0; k < 5; k++) {
        const tint = tints[(row * 5 + k * 2) % 6];
        const x = -0.88 + k * 0.44;
        const tall = 0.3 + 0.1 * ((k * 3 + row) % 3);
        m.add(
          lathe(
            [
              [0, 0],
              [0.13, 0],
              [0.15, tall * 0.35],
              [0.06, tall * 0.75],
              [0.06, tall],
              [0, tall],
            ],
            14,
          ).move(x, y + 0.04, 0.02),
          tint,
          { rough: 0.2, glow: [tint, 1.1] },
        );
        m.add(ball(0.065, 8, 6).move(x, y + 0.06 + tall, 0.02), "c08a5a");
      }
    }
  });
  build("hut_table", (m) => {
    m.add(flat(slab(disc(0.95, 30), 0.1, 0.03)).move(0, 0.86, 0), "b07c55");
    m.add(
      lathe(
        [
          [0.5, 0],
          [0.2, 0.16],
          [0.14, 0.5],
          [0.28, 0.84],
        ],
        16,
      ),
      DARK,
    );
    // The letter from the niece lies open under a pearl.
    m.add(
      block(0.5, 0.012, 0.36, 0.004).turn(0, 0.3, 0).move(-0.25, 0.92, 0.2),
      CREAM,
    );
    for (let i = 0; i < 4; i++)
      m.add(
        block(0.34, 0.006, 0.02, 0.002)
          .move(0, 0, -0.1 + i * 0.065)
          .turn(0, 0.3, 0)
          .move(-0.25, 0.93, 0.2),
        "6a5a9c",
      );
    m.add(ball(0.07, 12, 8).move(-0.06, 0.98, 0.08), "bff6ff", {
      rough: 0.1,
      light: 0.4,
    });
    m.add(
      lathe(
        [
          [0, 0],
          [0.09, 0],
          [0.13, 0.2],
          [0.11, 0.2],
          [0, 0.17],
        ],
        16,
      ).move(0.42, 0.91, 0.1),
      "6fd6c8",
    );
    m.add(
      block(0.52, 0.12, 0.38, 0.02).turn(0, -0.4, 0).move(0.2, 0.97, -0.42),
      "8f4a9c",
    );
    m.add(
      block(0.48, 0.1, 0.34, 0.02).turn(0, 0.1, 0).move(0.2, 1.08, -0.42),
      "3d8f8a",
    );
  });
  build("hut_bed", (m) => {
    m.add(
      sheet(
        (u, v) => {
          const a = mix(-1.35, 1.35, u);
          const r =
            1.2 * Math.sin((v * Math.PI) / 2) * (1 + 0.05 * Math.cos(a * 15));
          return [
            r * Math.sin(a),
            0.4 + 1.35 * v * Math.cos(a * 0.6),
            -0.95 - 0.2 * v,
          ];
        },
        36,
        7,
      ),
      "ffb59a",
      { style: "both" },
    );
    m.add(block(1.75, 0.42, 2.2, 0.14).move(0, 0.3, 0.1), DARK);
    m.add(
      ball(1, 22, 12).size(0.84, 0.24, 1.05).move(0, 0.58, 0.12),
      (p) =>
        Math.floor(p[0] * 3.1 + 20) % 2 === Math.floor(p[2] * 3.1 + 20) % 2
          ? "ff9f8a"
          : "7a62c0",
      {
        rough: 0.95,
      },
    );
    m.add(ball(1, 16, 10).size(0.5, 0.17, 0.28).move(0, 0.82, -0.68), CREAM, {
      rough: 0.95,
    });
  });
  build("cauldron", (m) => {
    m.add(
      lathe(
        [
          [0, 0.2],
          [0.5, 0.24],
          [0.9, 0.5],
          [1.08, 0.92],
          [1.0, 1.32],
          [0.88, 1.48],
          [1.02, 1.56],
          [1.0, 1.64],
          [0.84, 1.6],
          [0.8, 1.42],
          [0.86, 1.2],
        ],
        40,
        50,
      ),
      (p) => blend("26324a", "5a6d8c", ease(0.2, 1.6, p[1])),
      { rough: 0.35 },
    );
    for (let i = 0; i < 3; i++) {
      const [x, , z] = polar((i / 3) * TAU + 0.5, 0.62);
      m.add(
        tube(
          [
            [x, 0.42, z],
            [x * 1.25, 0.02, z * 1.25],
          ],
          0.1,
          8,
        ),
        "26324a",
        { rough: 0.35 },
      );
    }
    for (const side of [-1, 1])
      m.add(
        ring(0.17, 0.045, 18, 7)
          .turn(0, Math.PI / 2, 0)
          .move(side * 1.1, 1.24, 0),
        BRASS,
        GOLD,
      );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      m.add(
        rock(i, [0.2, 0.13, 0.17], 9).move(...polar(a, 0.98, 0.08)),
        "7f93a8",
        SLATE,
      );
      m.add(
        ball(0.12, 9, 7).move(...polar(a + 0.3, 0.55, 0.13)),
        i % 2 ? "ffb45e" : "ff7a4a",
        { light: 0.8, glow: ["ff8f45", 2.4] },
      );
    }
  });
  build("ladle", (m) => {
    m.add(rod([0, 0, 0], [0, 2.0, 0], 0.045), PALE);
    m.add(ball(0.16, 12, 8).size(1, 0.6, 1), "d8a56a");
  });
}

// --------------------------------------------------------------- people

async function people() {
  const source = await open("pearllake");
  recast(pack, source, "citizen0", "aglaya", {
    hair: "e4e8f2",
    skin: "e8b596",
    tail: "8fb8d8",
    coat: "7a5a9c",
    trim: "4a3a6e",
    gem: "ffd98f",
    drop: (p) => tiara(p) || p.joint === "hair_5",
    dress(m) {
      spectacles(m, 0.965, -0.35, 0.118, 0.092);
      // A bun held by two crossed coral pins.
      m.add(ball(0.19, 18, 12).move(0, 1.32, 0.14), "dfe4ef", {}, "head");
      m.add(
        ring(0.12, 0.05, 22, 8).turn(1.2, 0, 0).move(0, 1.42, 0.14),
        "cfd6e6",
        {},
        "head",
      );
      for (const side of [-1, 1])
        m.add(
          tube(
            [
              [side * -0.24, 1.22, 0.2],
              [side * 0.27, 1.55, 0.13],
            ],
            0.016,
            6,
          ),
          "ff7f6a",
          {},
          "head",
        );
      shawl(m, "b06a8a", "ffd9a8");
      blossoms(m, [[0.29, 1.08, -0.1]], ["ff9fc6"]);
    },
  });
  recast(pack, source, "citizen0", "nimfadora", {
    hair: "f6f1ff",
    skin: "dca184",
    tail: "a98ae8",
    coat: "3f8f86",
    trim: "24566a",
    gem: "ff9ae0",
    drop: tiara,
    dress(m) {
      m.add(hatBrim(1.2, 0.3, 0.66, 0.12), "6a3f96", {}, "head");
      m.add(
        tube(
          spline(
            [
              [0, 1.16, 0],
              [0, 1.46, 0.02],
              [-0.05, 1.74, 0.1],
              [-0.2, 1.92, 0.26],
              [-0.36, 1.86, 0.36],
            ],
            7,
          ),
          (t) => 0.36 * Math.pow(1 - t, 0.75) + 0.025,
          26,
        ),
        "7a4bab",
        {},
        "head",
      );
      m.add(
        ring(0.345, 0.035, 34, 8)
          .turn(Math.PI / 2, 0, 0)
          .move(0, 1.24, 0),
        "ffb45e",
        {},
        "head",
      );
      // A starfish has fallen asleep on the band.
      m.add(
        slab(star(5, 0.13, 0.06), 0.05, 0.25)
          .turn(0.2, 0.35, 0)
          .move(-0.13, 1.33, -0.34),
        "ff8a5c",
        {},
        "head",
      );
      m.add(
        ball(0.055, 10, 8).move(-0.37, 1.84, 0.37),
        "ffe9a8",
        { light: 1.2 },
        "head",
      );
      apron(m, "ffe9cf", "e0703f");
      shawl(m, "5a3f8c", "8ff0de");
    },
  });
  recast(pack, source, "citizen3", "tikhon", {
    hair: "d8c9a8",
    skin: "d99a78",
    tail: "7fae6a",
    coat: "c2603f",
    trim: "6a3a30",
    gem: "ffe08a",
    drop: (p) => crown(p) || spear(p) || cape(p),
    dress(m) {
      m.add(hatBrim(1.16, 0.3, 0.5, 0.06), "f2e2bc", {}, "head");
      m.add(
        ball(0.43, 24, 14).size(1.05, 0.62, 1.05).move(0, 1.32, 0.02),
        "fff4d8",
        { rough: 0.95 },
        "head",
      );
      apron(m, "f6ead0", "c9a86a", 0.29);
    },
  });
  recast(pack, source, "citizen0", "verba", {
    hair: "7fc45a",
    skin: "b87a58",
    tail: "6fd8a0",
    coat: "ffc24f",
    trim: "c26a2f",
    gem: "ff8fb8",
    drop: tiara,
    dress(m) {
      blossoms(
        m,
        Array.from({ length: 7 }, (_, i) => {
          const a = mix(-1.5, 1.5, i / 6);
          return [
            0.33 * Math.sin(a),
            1.2 - 0.03 * Math.abs(a),
            -0.31 * Math.cos(a),
          ] as Vec;
        }),
        ["ffb7d8", CREAM, "ffd36a"],
      );
      apron(m, "e8f6d8", "6aa84a");
    },
  });
  recast(pack, source, "citizen0", "lozina", {
    hair: "8a5a3e",
    skin: "f0c09a",
    tail: "ffb06a",
    coat: "3f7fc0",
    trim: "24487a",
    gem: "ffe08a",
    drop: tiara,
    dress(m) {
      // A woven basket serves as a hat between two fairs.
      m.add(
        lathe(
          [
            [0.3, 1.12],
            [0.4, 1.36],
            [0.42, 1.38],
            [0.36, 1.4],
            [0, 1.4],
          ],
          26,
        ),
        (p) =>
          Math.sin(Math.atan2(p[0], p[2]) * 13) * Math.sin(p[1] * 42) > 0
            ? "e8bd78"
            : "b98348",
        {},
        "head",
      );
      apron(m, "f3dcc0", "3f7fc0");
    },
  });
  recast(pack, source, "citizen3", "mokhovik", {
    hair: "9fcf7a",
    skin: "c99a80",
    tail: "8a78d8",
    coat: "4a5f9c",
    trim: "2a2f5c",
    gem: "7df0ff",
    drop: (p) => crown(p) || spear(p) || cape(p),
    dress(m) {
      m.add(
        lathe(
          [
            [0.28, 1.14],
            [0.62, 1.05],
            [0.66, 1.1],
            [0.52, 1.36],
            [0.28, 1.53],
            [0, 1.58],
          ],
          30,
          60,
        ),
        (p) => (p[1] < 1.12 ? "c9f4ff" : "5a7fe8"),
        { light: 0.3 },
        "head",
      );
      for (const [x, y, z] of [
        [0.2, 1.44, -0.27],
        [-0.3, 1.38, -0.22],
        [0, 1.52, 0.1],
        [0.42, 1.28, 0.05],
      ])
        m.add(
          ball(0.055, 10, 7).move(x, y, z),
          "e4fbff",
          { light: 0.9 },
          "head",
        );
    },
  });
  const child = (
    name: string,
    base: "citizen0" | "citizen3",
    dye: object,
    dress: (m: Model) => void,
  ) =>
    recast(pack, source, base, name, {
      ...dye,
      scale: 0.58,
      head: 1.33,
      drop: (p) =>
        base === "citizen0"
          ? tiara(p) ||
            (longHair(p) && ["hair_1", "hair_3", "hair_5"].includes(p.joint))
          : crown(p) || spear(p) || cape(p) || beard(p),
      dress,
    });
  child(
    "zhurchik",
    "citizen3",
    {
      hair: "e07a3f",
      skin: "f2bd94",
      tail: "58b4e6",
      coat: "4f9a5a",
      trim: "28523f",
      gem: "ffe08a",
    },
    (m) => {
      // Half of a walnut shell makes a fine helmet.
      m.add(
        ball(0.325, 24, 14)
          .bend((p) => [
            p[0] * (1 + 0.03 * Math.sin(p[1] * 40)),
            p[1] * 0.86 + 0.8,
            p[2],
          ])
          .keep((p) => p[1] > 0.8),
        "b98352",
        { style: "both" },
        "head",
      );
    },
  );
  child(
    "kapelka",
    "citizen0",
    {
      hair: "8fd0ff",
      skin: "f0b78e",
      tail: "ff9fc6",
      coat: "8a6ae0",
      trim: "4a3a96",
      gem: "fff0a8",
    },
    (m) =>
      blossoms(
        m,
        [
          [0.17, 0.72, -0.13],
          [-0.17, 0.72, -0.13],
        ],
        [CREAM, "ffd36a"],
        "head",
        1.2,
      ),
  );
}

function shawl(m: Model, tint: string, edge: string) {
  m.add(
    sheet(
      (u, v) => {
        const a = u * TAU;
        const front = Math.max(0, -Math.cos(a));
        const r = mix(0.16, 0.42, ease(0, 1, v));
        const drop = 0.18 + 0.16 * front + 0.012 * Math.sin(a * 18) * v;
        return [
          r * 1.08 * Math.sin(a),
          0.63 - drop * v * 1.15,
          r * 0.88 * Math.cos(a) - 0.01,
        ];
      },
      108,
      10,
      60,
    ),
    (p) => (Math.hypot(p[0], p[2] + 0.01) > 0.375 ? edge : tint),
    { style: "both", rough: 0.95 },
    "chest",
  );
  m.add(
    slab(star(6, 0.06, 0.035), 0.03, 0.2).move(0, 0.44, -0.33),
    BRASS,
    GOLD,
    "chest",
  );
}

plants();
stones();
driftwood();
waymarks();
houses();
farm();
cottage();
await people();
await pack.write("river");
