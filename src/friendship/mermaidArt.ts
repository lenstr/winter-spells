import { Color, type Bone } from "three";
import { lathe, Parts, rings, tau, type Point } from "../character/model";
import { gilt, type Look, type Puppet } from "../people/rig";

export const pearl = 0xfff4e4;

export const colours: Look[] = [
  {
    job: "mentor",
    hair: 0x7d46c9,
    skin: 0xf6b187,
    eyes: 0x168784,
    coat: 0x117d99,
    trim: 0x324992,
    scarf: 0x69ffdf,
  },
  {
    job: "astronomer",
    hair: 0xf58a1b,
    skin: 0x9d5038,
    eyes: 0x458375,
    coat: 0x2a7084,
    trim: 0xbb3d46,
    scarf: 0xffbd3d,
  },
  {
    job: "skater",
    hair: 0xe72f64,
    skin: 0xffc28c,
    eyes: 0x3c60a4,
    coat: 0x984298,
    trim: 0x502e92,
    scarf: 0xff91bc,
  },
  {
    job: "keeper",
    hair: 0xc3e6ee,
    skin: 0xbe724b,
    eyes: 0x3371a6,
    coat: 0x19618d,
    trim: 0x222669,
    scarf: 0x4adbff,
  },
];

function bead(parts: Parts, at: Point, radius: number) {
  parts.oval(at, [radius, radius, radius], pearl, "gloss", 0, 8);
}

function crown(parts: Parts, stone: number) {
  const tips = 10;
  parts.add(
    rings(5, tips * 8, (angle, row) => {
      const point = (0.5 + 0.5 * Math.cos(tips * angle)) ** 2;
      const crest = Math.cos(5 * angle);
      const top = 0.324 + 0.169 * point - 0.039 * crest;
      const r = [0.359, 0.368, 0.39, 0.368, 0.344][row];
      const y = [0.17, 0.264, top, top, 0.17][row];
      return [r * Math.sin(angle), y, r * Math.cos(angle) + 0.029];
    }),
    gilt,
    "gold",
  );
  parts.add(
    lathe(
      [
        [0.18, 0.365],
        [0.189, 0.371],
        [0.213, 0.369],
        [0.217, 0.364],
      ],
      48,
    ).translate(0, 0, 0.029),
    0xff912e,
    "gold",
  );
  for (let i = 0; i < tips; i++) {
    const a = (tau * i) / tips;
    const x = Math.sin(a);
    const z = Math.cos(a);
    bead(
      parts,
      [x * 0.378, 0.493 - 0.039 * Math.cos(5 * a), z * 0.378 + 0.029],
      0.026,
    );
    parts.oval(
      [x * 0.368, 0.253, z * 0.368 + 0.029],
      [0.033, 0.047, 0.033],
      stone,
      "gloss",
      0,
      9,
    );
  }
  parts.jewel([0, 0.261, -0.38], 0.085, Math.PI, 0, 6, 1.15);
}

// Each strand swings from the nape, trailing behind the shoulders. The
// strands are part of the same skinned draw as the face.
export function headdress(rig: Puppet, head: Bone, index: number) {
  const look = colours[index];
  const parts = new Parts();
  if (index === 3) {
    crown(parts, look.scarf);
    rig.dress(head, parts);
    return [];
  }
  const highlights = new Color(look.hair)
    .lerp(new Color(look.scarf), 0.23)
    .getHex();
  if (index !== 1) {
    const arc: Point[] = [];
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.24;
      const at: Point = [
        0.35 * Math.sin(a),
        0.169 + 0.072 * Math.abs(a),
        0.014 - 0.361 * Math.cos(a),
      ];
      arc.push(at);
      if (i !== 0) {
        bead(parts, at, i % 2 ? 0.02 : 0.028);
      }
    }
    parts.cord(arc, 0.01, gilt, "gold", 5, 18);
    parts.jewel(
      [0, 0.17, -0.369],
      0.083,
      Math.PI,
      0,
      index === 0 ? 5 : 7,
      1.12,
    );
    parts.oval(
      [0, 0.17, -0.39],
      [0.029, 0.04, 0.023],
      look.scarf,
      "gloss",
      0,
      10,
    );
  }
  if (index === 2) {
    for (const side of [-1, 1]) {
      const x = side * 0.306;
      parts.oval(
        [x, 0.261, 0.117],
        [0.178, 0.152, 0.18],
        look.hair,
        "satin",
        0,
        14,
      );
      for (let j = 0; j < 4; j++) {
        const a = 0.76 * j;
        bead(
          parts,
          [x + side * 0.121 * Math.sin(a), 0.269 + 0.12 * Math.cos(a), 0.005],
          0.023,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    const centre: Point = [s * 0.341, 0.104, -0.127];
    for (let i = 0; i < 5; i++) {
      const a = i * 0.54 - 0.96;
      parts.oval(
        [
          s * (0.348 + 0.077 * Math.sin(a)),
          0.113 + 0.078 * Math.cos(a),
          -0.104 + 0.046 * Math.sin(a),
        ],
        [0.025, 0.089, 0.024],
        i % 2 ? look.scarf : pearl,
        "gloss",
        -s * a,
        8,
      );
    }
    bead(parts, centre, 0.045);
  }
  rig.dress(head, parts);
  return Array.from({ length: 7 }, (_, i) => {
    const n = i - 3;
    const stream = rig.joint(head, [0.094 * n, 0.058, 0.198 - 0.019 * n * n]);
    const length = [0.95, 0.72, 0.81][index] + 0.112 * Math.sin(2.17 * i);
    const reach = n * (index === 2 ? 0.127 : 0.076);
    const flow: Point[] = [
      [0, 0, 0],
      [0.032 * n, -0.156, 0.113],
      [0.043 * n, -length * 0.42, 0.279],
      [reach - 0.058, -length * 0.66, 0.404],
      [reach + 0.049, -length, 0.534],
      [reach + 0.118, -length + 0.097, 0.66],
    ];
    const strand = parts.cord(
      flow,
      [0.058, 0.119, 0.125, 0.078, 0.039, 0.002],
      look.hair,
      "satin",
      10,
      17,
    );
    const base = new Color(look.hair);
    const end = new Color(highlights);
    const dye = new Color();
    const { color, uv } = strand.attributes;
    for (let j = 0; j < color.count; j++) {
      const along = uv.getY(j);
      const glint = (0.5 + 0.5 * Math.cos(tau * 3 * uv.getX(j))) ** 3;
      dye
        .copy(base)
        .lerp(end, 0.83 * along + 0.27 * glint)
        .multiplyScalar(0.86 + 0.31 * glint);
      color.setXYZ(j, dye.r, dye.g, dye.b);
    }
    rig.dress(stream, parts);
    return stream;
  });
}

export function tunic(rig: Puppet, chest: Bone, look: Look, king: boolean) {
  const parts = new Parts();
  const broad = king ? 1.18 : 1;
  parts.oval([0, 0.654, 0], [0.112, 0.152, 0.101], look.skin);
  parts.add(
    lathe([
      [-0.103, 0.302, 0.243],
      [0.013, 0.266, 0.214],
      [0.115, 0.207, 0.182],
      [0.31, 0.233, 0.192],
      [0.476, 0.247, 0.186],
      [0.54, 0.226, 0.174],
      [0.602, 0.152, 0.139],
      [0.65, 0.119, 0.109],
    ]).scale(broad, 1, 1),
    look.coat,
  );
  const hem = (a: number) => -0.09 + 0.028 * Math.cos(9 * a);
  parts.add(
    rings(4, 54, (a, i) => {
      const r = [0.327, 0.324, 0.244, 0.225][i];
      const y = [hem(a) - 0.02, hem(a), 0.068, 0.122][i];
      return [r * broad * Math.sin(a), y, r * 0.819 * Math.cos(a)];
    }),
    look.trim,
  );
  parts.add(
    rings(2, 54, (a, i) => [
      0.329 * broad * Math.sin(a),
      hem(a) - 0.018 + i * 0.019,
      0.271 * Math.cos(a),
    ]),
    gilt,
    "gold",
  );
  parts.add(
    lathe([
      [0.071, 0.253, 0.206],
      [0.123, 0.227, 0.198],
    ]).scale(broad, 1, 1),
    gilt,
    "gold",
  );
  parts.add(
    lathe([
      [0.469, 0.322, 0.219],
      [0.49, 0.343, 0.225],
      [0.568, 0.285, 0.202],
      [0.633, 0.159, 0.132],
      [0.642, 0.117, 0.113],
    ]).scale(broad, 1, 1),
    look.trim,
  );
  for (const s of [-1, 1]) {
    parts.cord(
      [
        [0, 0.128, -0.203],
        [s * 0.142 * broad, 0.305, -0.164],
        [s * 0.223 * broad, 0.49, -0.103],
      ],
      [0.007, 0.017, 0.008],
      gilt,
      "gold",
    );
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      bead(
        parts,
        [s * t * 0.255 * broad, 0.398 + 0.118 * t * t, -0.221 + 0.065 * t * t],
        0.02 + 0.009 * t,
      );
    }
  }
  for (const y of [0.098, 0.381]) {
    parts.jewel([0, y, -0.227], y > 0.2 ? 0.101 : 0.067, Math.PI, 0, 8, 1.13);
    parts.oval(
      [0, y, -0.25],
      [0.035, 0.044, 0.019],
      look.scarf,
      "gloss",
      0,
      10,
    );
  }
  if (king) {
    function mantle(a: number, t: number, edge = 0): Point {
      const r = 0.311 + 0.228 * t + 0.025 * Math.cos(7 * a) + edge;
      return [
        r * Math.sin(a),
        0.527 - t * 1.35 + 0.072 * Math.cos(7 * a) * t * t,
        0.125 + r * 0.41 * Math.cos(a) + 0.669 * t,
      ];
    }
    parts.add(
      rings(10, 42, (a, row) => mantle(a, 1 - row / 9)),
      look.trim,
    );
    parts.add(
      rings(2, 42, (a, row) => mantle(a, 0.989 - row * 0.021, 0.008)),
      gilt,
      "gold",
    );
    parts.jewel([0, -0.151, 0.679], 0.221, 0, -0.51, 8, 1.31);
  }
  rig.dress(chest, parts);
}

function trident(parts: Parts) {
  parts.add(
    lathe(
      [
        [-1.353, 0.001],
        [-1.24, 0.033],
        [0.619, 0.024],
        [0.652, 0.065],
        [0.675, 0.035],
        [0.941, 0.031],
        [1.09, 0.001],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  for (const side of [-1, 1]) {
    parts.cord(
      [
        [0, 0.612, 0],
        [side * 0.143, 0.721, 0],
        [side * 0.166, 0.849, 0],
        [side * 0.179, 0.998, 0],
      ],
      [0.031, 0.026, 0.036, 0.001],
      gilt,
      "gold",
      8,
      11,
    );
  }
  parts.oval([0, 0.777, 0], [0.068, 0.089, 0.069], 0x57f9ec, "gloss", 0, 12);
  parts.jewel([0, 0.79, -0.066], 0.073, Math.PI, 0, 4);
}

export function sleeve(
  rig: Puppet,
  chest: Bone,
  look: Look,
  side: number,
  king: boolean,
) {
  const shoulder = rig.joint(chest, [side * (king ? 0.321 : 0.246), 0.5, 0]);
  const elbow = rig.joint(shoulder, [0, -0.272, 0]);
  const hand = rig.joint(elbow, [0, -0.221, 0]);
  const parts = new Parts();
  parts.add(
    lathe(
      [
        [-0.278, 0.079],
        [-0.074, 0.104],
        [0.017, 0.099],
        [0.076, 0.028],
      ],
      14,
    ),
    look.coat,
  );
  parts.oval([0, -0.268, 0], [0.081, 0.086, 0.079], look.coat, "satin", 0, 10);
  parts.add(
    lathe(
      [
        [-0.108, 0.124],
        [-0.065, 0.136],
        [0.013, 0.132],
        [0.08, 0.088],
        [0.104, 0.002],
      ],
      16,
    ),
    king ? gilt : look.trim,
    king ? "gold" : "satin",
  );
  parts.add(
    lathe(
      [
        [-0.112, 0.127],
        [-0.084, 0.138],
      ],
      16,
    ),
    gilt,
    "gold",
  );
  parts.jewel([0, -0.02, -0.135], 0.067, Math.PI, 0, 6);
  rig.dress(shoulder, parts);
  parts.add(
    lathe(
      [
        [-0.183, 0.075],
        [-0.133, 0.092],
        [-0.04, 0.083],
        [0.012, 0.068],
      ],
      12,
    ),
    look.coat,
  );
  parts.add(
    lathe(
      [
        [-0.208, 0.073],
        [-0.159, 0.089],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  rig.dress(elbow, parts);
  const holding = king && side < 0;
  parts.oval([0, 0, 0], [0.056, 0.077, 0.056], look.skin, "satin", 0, 10);
  parts.oval(
    [-side * 0.043, 0, -0.027],
    [0.034, 0.041, 0.034],
    look.skin,
    "satin",
    0,
    8,
  );
  if (holding) {
    trident(parts);
  } else {
    for (let i = -1; i <= 1; i++) {
      parts.oval(
        [i * 0.029, -0.062, 0],
        [0.017, 0.054 - i * i * 0.012, 0.028],
        look.skin,
        "satin",
        i * 0.14,
        8,
      );
    }
  }
  rig.dress(hand, parts);
  return { shoulder, elbow, hand, side, holding };
}
