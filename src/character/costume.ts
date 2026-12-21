import { Group } from "three";
import { bone, lathe, Parts, rings, tau, type Point } from "./model";
import type { Wardrobe } from "./wardrobe";
import { mild } from "./wardrobe";
import { regalia, schoolSleeves, uniform } from "./uniform";
import type { Outfit } from "./portrait";

const leather = 0x74341f;
const sole = 0x371c1b;
const fleece = 0xffdfa8;
const gold = 0xffc15a;
const copper = 0xc07737;

function hem(angle: number, height: number, offset = 0): Point {
  const fall = (1.08 - height) / 0.73;
  const folds = 0.023 * Math.cos(angle * 10) + 0.012 * Math.cos(5 * angle);
  const radius = 0.174 + fall * (0.25 + folds) + offset;
  return [
    Math.sin(angle) * radius,
    height + 0.014 * Math.cos(angle * 6) * fall,
    Math.cos(angle) * radius * 0.896 + 0.036 * fall,
  ];
}

function embroidery(parts: Parts, palette: Outfit) {
  const { rays, trim } = regalia(palette.pattern);
  function stitch(angle: number, height: number) {
    return hem(angle, height, 0.005);
  }
  for (let repeat = 0; repeat < 10; repeat++) {
    const start = (repeat * tau) / 10;
    parts.cord(
      [
        stitch(start, 0.421),
        stitch(start + 0.14, 0.446),
        stitch(start + 0.314, 0.49),
        stitch(start + 0.46, 0.446),
        stitch(start + 0.628, 0.421),
      ],
      0.0045,
      gold,
      "gold",
      4,
      12,
    );
    parts.jewel(stitch(start, 0.477), 0.024, start, -0.31, 4, 1.35);
    for (const sign of [-1, 1]) {
      const centre = start + 0.314;
      parts.cord(
        [
          stitch(centre + sign * 0.18, 0.448),
          stitch(centre + sign * 0.2, 0.478),
          stitch(centre + sign * 0.17, 0.51),
        ],
        [0.003, 0.012, 0.001],
        gold,
        "gold",
        6,
        5,
      );
      parts.cord(
        [
          stitch(centre + sign * 0.1, 0.463),
          stitch(centre + sign * 0.081, 0.44),
          stitch(centre + sign * 0.04, 0.431),
        ],
        [0.002, 0.01, 0.001],
        gold,
        "gold",
        6,
        5,
      );
    }
  }
  parts.jewel(hem(0, 0.735, 0.022), 0.168, 0, -0.374, rays, 1.108);
  if (palette.pattern) {
    for (const sign of [-1, 1]) {
      parts.cord(
        [
          stitch(Math.PI + sign * 0.05, 0.94),
          stitch(Math.PI + sign * 0.51, 0.84),
          stitch(Math.PI + sign * 1.04, 0.916),
        ],
        0.008,
        trim,
        "gold",
      );
      parts.jewel(
        hem(Math.PI + sign * 0.51, 0.798, 0.015),
        0.032,
        Math.PI + sign * 0.51,
        -0.32,
        rays,
        1.17,
      );
    }
  }
  for (const s of [-1, 1]) {
    const leaves: Point[] = [];
    for (let i = 0; i < 15; i++) {
      const n = i / 14;
      const a = s * (0.195 + 0.697 * Math.sin(n * 1.41));
      const y = 0.516 + 0.236 * n * n;
      leaves.push(stitch(a, y));
      if (i % 2 === 1) {
        const edge = i % 4 === 1 ? -1 : 1;
        const tip = stitch(a + s * 0.068, y + 0.04 * edge);
        parts.cord(
          [stitch(a, y), stitch(a + s * 0.034, y + 0.019 * edge), tip],
          [0.001, 0.008, 0.001],
          gold,
          "gold",
          5,
          5,
        );
      }
    }
    parts.cord(leaves, 0.0039, gold, "gold", 5, 20);
  }
  for (const side of [-1, 1]) {
    parts.jewel(
      hem(side * 0.554, 0.801, 0.011),
      0.033,
      side * 0.554,
      -0.35,
      4,
      1.45,
    );
    parts.jewel(
      hem(side * 0.638, 0.651, 0.008),
      0.019,
      side * 0.638,
      -0.35,
      4,
      1.4,
    );
    parts.jewel(hem(side * 1.15, 0.682, 0.01), 0.04, side * 1.15, -0.32, 8);
    const seam = Math.PI + side * 0.036;
    parts.cord(
      [stitch(seam, 0.4), stitch(seam, 0.721), stitch(seam, 1.06)],
      0.006,
      gold,
      "gold",
    );
  }
  for (let i = 0; i < 4; i++) {
    const p = stitch(Math.PI, 0.619 + i * 0.098);
    parts.oval(p, [0.022, 0.022, 0.018], gold, "gold", 0, 10);
  }
}

export function cloak(
  parent: Group,
  palette: Outfit,
  variant: number,
  wardrobe: Wardrobe,
) {
  const pivot = bone(parent, [0, 1.056, 0]);
  const cape = bone(wardrobe.layer(pivot, ["winter"]), [0, -1.056, 0]);
  uniform(parent, pivot, palette, variant, wardrobe);
  const parts = new Parts();
  function band(
    heights: number[],
    colour: number,
    raised: number,
    metal = false,
  ) {
    const shape = rings(heights.length, 72, (angle, row) =>
      hem(angle, heights[row]!, raised),
    );
    parts.add(shape, colour, metal ? "gold" : "wool");
  }
  band(
    [0.349, 0.39, 0.432, 0.513, 0.615, 0.71, 0.842, 0.957, 1.093],
    palette.coat,
    0,
  );
  band([0.349, 0.381], palette.shade, 0.002);
  band([0.356, 0.367], gold, 0.003, true);
  band([0.387, 0.393], copper, 0.003, true);
  parts.add(
    rings(4, 72, (angle, row) => {
      const [x, y, z] = hem(angle, 0.349);
      const radius = [0.002, 0.932, 0.991, 1][row]!;
      return [x * radius, y + [0.11, 0.008, -0.007, 0][row]!, z * radius];
    }),
    palette.shade,
    "wool",
  );
  parts.add(
    rings(5, 72, (angle, row) => {
      const radius =
        [0.001, 0.331, 0.369, 0.381, 0.296][row]! +
        Math.sin(angle * 22) * 0.013;
      const y =
        [0.332, 0.312, 0.313, 0.33, 0.46][row]! + Math.sin(angle * 20) * 0.008;
      return [
        Math.sin(angle) * radius,
        y,
        0.03 + Math.cos(angle) * radius * 0.864,
      ];
    }),
    variant === 1 ? palette.shade : fleece,
    "wool",
  );
  embroidery(parts, palette);
  parts.attach(cape);
  return pivot;
}

function scarfEnd(parent: Group, palette: Outfit, long: boolean) {
  const tail = bone(parent, [-0.135, 1.119, 0.246]);
  const parts = new Parts();
  const length = long ? 0.49 : 0.39;
  const spread = long ? 0.513 : 0.268;
  function sample(t: number, x: number, z: number): Point {
    const turn = long ? 0.441 : 0.372;
    return [
      -spread * t + x * 0.072 - 0.026 * Math.sin(t * tau),
      -length * t + 0.029 * Math.sin(t * 3.8) - x * 0.059,
      0.113 * Math.sin(t * Math.PI) + t * turn + 0.015 * z,
    ];
  }
  const wool = rings(19, 16, (angle, row) => {
    if (row === 0) {
      return sample(1, 0, 0);
    }
    const t = 1 - (row - 1) / 17;
    return sample(t, Math.sin(angle), Math.cos(angle));
  });
  parts.add(wool, palette.scarf, "wool");

  for (const edge of [-0.91, -0.54, 0, 0.54, 0.91]) {
    const thread: Point[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      thread.push(sample(t, edge + 0.05 * Math.sin(t * 57), 0.788));
    }
    const edgeColour =
      Math.abs(edge) > 0.8 ? palette.scarfShade : palette.scarf;
    parts.cord(thread, 0.008, edgeColour, "wool", 5, 24);
  }
  for (let strand = 0; strand < 6; strand++) {
    const edge = (strand - 2.5) * 0.298;
    const yarn: Point[] = [];
    for (let i = 0; i <= 42; i++) {
      const t = i / 42;
      yarn.push(
        sample(
          t,
          edge + 0.093 * Math.cos(t * 18 * tau),
          0.984 + 0.273 * Math.sin(t * 18 * tau),
        ),
      );
    }
    parts.cord(yarn, 0.0071, palette.scarf, "satin", 5, 90);
  }
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) * 0.278;
    parts.cord(
      [
        sample(0.984, u, 0),
        sample(1.055, u, 0.7),
        sample(1.093 + 0.035 * Math.sin(i * 3.8), u * 1.27, 1.8),
      ],
      [0.014, 0.014, 0.006],
      palette.scarf,
      "wool",
      6,
      5,
    );
  }
  parts.attach(tail);
  return tail;
}

export function collar(parent: Group, palette: Outfit) {
  const parts = new Parts();
  parts.oval([0, 0.972, 0], [0.252, 0.144, 0.196], palette.coat, "wool");
  parts.oval([0, 0.941, 0.144], [0.211, 0.139, 0.113], palette.shade, "wool");
  parts.oval([0, 0.97, 0.15], [0.23, 0.105, 0.119], palette.coat, "wool");
  for (let layer = 0; layer < 3; layer++) {
    const y = 1.031 + layer * 0.047;
    const radius = 0.224 + 0.021 * Math.sin(layer);
    const shape = rings(15, 88, (angle, row) => {
      const a = (row / 14 - 0.25) * tau;
      const stitches = Math.sin(angle * 32 + a * 2) * 0.004;
      const r = radius + Math.cos(a) * 0.065 + stitches;
      return [
        Math.sin(angle) * r,
        y + Math.sin(a) * 0.051 + Math.cos(angle + layer * 1.7) * 0.023,
        Math.cos(angle) * r,
      ];
    });
    parts.add(shape, palette.scarf, "wool");
  }
  parts.oval(
    [-0.118, 1.119, 0.211],
    [0.102, 0.09, 0.094],
    palette.scarf,
    "wool",
    0.7,
  );
  parts.attach(parent);
  return [scarfEnd(parent, palette, true), scarfEnd(parent, palette, false)];
}

export function leg(
  parent: Group,
  side: number,
  palette: Outfit,
  wardrobe: Wardrobe,
) {
  const hip = bone(parent, [side * 0.116, 0.546, 0]);
  const knee = bone(hip, [0, -0.251, 0]);
  const trousers = new Parts();
  trousers.add(
    lathe(
      [
        [-0.31, 0.044],
        [-0.257, 0.07],
        [-0.146, 0.09],
        [-0.044, 0.116],
        [0.072, 0.101],
      ],
      18,
    ),
    palette.shade,
    "wool",
  );
  trousers.attach(hip);
  const boot = new Parts();
  boot.add(
    lathe(
      [
        [-0.206, 0.08],
        [-0.164, 0.083],
        [-0.134, 0.079],
        [-0.061, 0.092],
        [-0.042, 0.096],
        [-0.031, 0.082],
        [0.02, 0.079],
        [0.034, 0.056],
      ],
      18,
    ),
    leather,
  );
  boot.add(
    lathe(
      [
        [-0.056, 0.086],
        [-0.047, 0.099],
        [-0.008, 0.094],
        [0.016, 0.082],
        [0.024, 0.052],
      ],
      18,
    ),
    fleece,
    "wool",
  );
  boot.attach(wardrobe.layer(knee, ["winter"]));
  boot.add(
    lathe(
      [
        [-0.207, 0.074],
        [-0.138, 0.067],
        [-0.039, 0.078],
        [0.032, 0.072],
      ],
      18,
    ),
    fleece,
  );
  boot.add(
    lathe(
      [
        [-0.048, 0.079],
        [-0.026, 0.081],
      ],
      18,
    ),
    palette.shade,
  );
  boot.attach(wardrobe.layer(knee, mild));
  boot.add(
    lathe(
      [
        [-0.294, 0.001, 0.001],
        [-0.292, 0.079, 0.131],
        [-0.286, 0.097, 0.144],
        [-0.259, 0.101, 0.151],
        [-0.25, 0.093, 0.145],
        [-0.243, 0.065, 0.134],
      ],
      24,
    ).translate(0, 0, -0.042),
    sole,
  );
  boot.oval([0, -0.215, -0.048], [0.103, 0.069, 0.149], leather);
  boot.oval([0, -0.176, -0.008], [0.087, 0.09, 0.104], leather);

  boot.attach(knee);
  for (const y of [-0.164, -0.087]) {
    boot.add(
      lathe(
        [
          [-0.021, 0.073],
          [-0.018, 0.096],
          [0.018, 0.099],
          [0.021, 0.074],
        ],
        20,
      )
        .rotateZ(side * 0.102)
        .translate(0, y, 0),
      sole,
    );
    boot.oval(
      [side * 0.054, y + 0.003, -0.078],
      [0.035, 0.028, 0.016],
      gold,
      "gold",
    );
    boot.oval(
      [side * 0.054, y + 0.003, -0.089],
      [0.023, 0.016, 0.009],
      leather,
    );
    boot.attach(y === -0.164 ? knee : wardrobe.layer(knee, ["winter"]));
  }
  return { hip, knee };
}

function wand(parent: Group) {
  const stick = new Parts();
  stick.add(
    lathe(
      [
        [-0.092, 0.009],
        [-0.08, 0.02],
        [0.058, 0.016],
        [0.08, 0.025],
        [0.11, 0.014],
        [0.294, 0.011],
        [0.56, 0.005],
        [0.572, 0.001],
      ],
      12,
    ).rotateX(-Math.PI / 2),
    0x7d3522,
  );
  for (const distance of [-0.075, 0.058, 0.102, 0.227, 0.536]) {
    const radius = distance < 0.115 ? 0.025 : 0.014;
    stick.add(
      lathe(
        [
          [distance - 0.013, radius * 0.61],
          [distance, radius],
          [distance + 0.011, radius * 0.65],
        ],
        12,
      ).rotateX(-Math.PI / 2),
      gold,
      "gold",
    );
  }
  stick.oval([0, 0, -0.566], [0.013, 0.013, 0.016], 0xffffce, "gold");
  stick.attach(parent);
  return bone(parent, [0, 0, -0.57]);
}

export function arm(
  parent: Group,
  side: number,
  palette: Outfit,
  wardrobe: Wardrobe,
) {
  const shoulder = bone(parent, [side * 0.197, 0.994, 0]);
  const elbow = bone(shoulder, [0, -0.198, 0]);
  const wrist = bone(elbow, [0, -0.174, 0]);
  const sleeve = new Parts();
  sleeve.oval([0, -0.033, 0], [0.103, 0.126, 0.107], palette.coat, "wool");
  sleeve.add(
    lathe(
      [
        [-0.219, 0.035],
        [-0.217, 0.121],
        [-0.203, 0.126],
        [-0.154, 0.116],
        [-0.108, 0.099],
        [-0.055, 0.106],
        [0.009, 0.093],
      ],
      20,
    ),
    palette.coat,
    "wool",
  );
  sleeve.add(
    lathe(
      [
        [-0.211, 0.126],
        [-0.2, 0.128],
        [-0.19, 0.124],
      ],
      20,
    ),
    gold,
    "gold",
  );
  sleeve.jewel([side * 0.119, -0.136, 0], 0.047, (side * Math.PI) / 2, -0.18);
  sleeve.attach(wardrobe.layer(shoulder, ["winter"]));
  schoolSleeves(shoulder, elbow, palette, wardrobe);

  const mitten = new Parts();
  mitten.add(
    lathe(
      [
        [-0.154, 0.044],
        [-0.12, 0.061],
        [-0.101, 0.076],
        [-0.081, 0.068],
        [-0.04, 0.089],
        [0.029, 0.078],
        [0.069, 0.044],
      ],
      16,
    ),
    fleece,
    "wool",
  );
  mitten.add(
    lathe(
      [
        [-0.148, 0.052],
        [-0.138, 0.061],
        [-0.11, 0.066],
        [-0.105, 0.059],
      ],
      16,
    ),
    leather,
  );
  mitten.add(
    lathe(
      [
        [-0.126, 0.067],
        [-0.116, 0.067],
      ],
      16,
    ),
    gold,
    "gold",
  );
  mitten.attach(wardrobe.layer(elbow, ["winter"]));
  mitten.oval([0, -0.178, 0], [0.053, 0.061, 0.056], palette.skin);
  mitten.oval(
    [-side * 0.038, -0.163, -0.03],
    [0.026, 0.039, 0.026],
    palette.skin,
  );
  mitten.attach(elbow);
  const tip = side === 1 ? wand(wrist) : wrist;
  return { shoulder, elbow, wrist, tip };
}
