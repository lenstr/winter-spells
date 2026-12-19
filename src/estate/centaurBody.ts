import * as T from "three";
import { lathe, Parts, rings, type Point } from "../character/model";
import { gilt, ink, leather, Puppet, type Look } from "../people/rig";

export interface Colours extends Look {
  pelt: number;
  mane: number;
  socks: number;
  glow: number;
}

function barrel(rig: Puppet, body: T.Bone, look: Colours) {
  // Stations along the spine give the withers, belly and croup different profiles.
  const stations = [
    [-1.026, 1.18, 0, 0],
    [-1.019, 1.18, 0.07, 0.08],
    [-0.97, 1.17, 0.227, 0.256],
    [-0.821, 1.173, 0.349, 0.36],
    [-0.58, 1.182, 0.389, 0.42],
    [-0.352, 1.136, 0.371, 0.366],
    [-0.061, 1.091, 0.401, 0.397],
    [0.23, 1.116, 0.372, 0.36],
    [0.46, 1.162, 0.386, 0.355],
    [0.621, 1.178, 0.404, 0.381],
    [0.824, 1.18, 0.363, 0.337],
    [0.978, 1.175, 0.228, 0.207],
    [1.035, 1.18, 0, 0],
  ];
  const pieces = new Parts();
  const skin = pieces.add(
    rings(stations.length, 24, (angle, i) => {
      const [z, y, width, height] = stations[i];
      return [width * Math.sin(angle), y - height * Math.cos(angle), z];
    }),
    look.pelt,
  );
  const position = skin.getAttribute("position");
  const color = skin.getAttribute("color");
  const base = new T.Color(look.pelt);
  const belly = base.clone().lerp(new T.Color(look.socks), 0.38);
  const shade = new T.Color();
  for (let i = 0; i < position.count; i++) {
    shade
      .copy(base)
      .lerp(belly, 1 - T.MathUtils.smoothstep(position.getY(i), 0.71, 1.33));
    color.setXYZ(i, shade.r, shade.g, shade.b);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.398;
    pieces.cord(
      [
        [0, 1.22, -1.013],
        [s * 0.276, 1.263, -0.947],
        [s * 0.39, 1.339, -0.693],
        [s * 0.347, 1.386, -0.413],
      ],
      0.037,
      leather,
    );
    pieces.jewel([s * 0.323, 1.302, -0.91], 0.058, s * 2.35);
    const sash: Point[] = [
      [s * 0.328, 1.439, -0.307],
      [x, 1.19, -0.121],
      [s * 0.39, 1.16, 0.222],
      [s * 0.352, 1.386, 0.45],
      [s * 0.207, 1.52, 0.643],
    ];
    pieces.cord(sash, 0.022, gilt, "gold", 6, 16);
    for (let i = 0; i < 3; i++) {
      pieces.jewel(
        [
          s * (i === 1 ? 0.406 : 0.391),
          1.116 + i * i * 0.012,
          0.01 + i * 0.104,
        ],
        i === 1 ? 0.089 : 0.049,
        (Math.PI * s) / 2,
        0,
        4,
      );
    }
    for (let i = 0; i < 8; i++) {
      const y = 1.294 + Math.sin(i * 1.76) * 0.065;
      const z = 0.511 + 0.048 * i;
      const width = 0.425 - 0.1 * (i / 8) ** 2 - (y - 1.29) * 0.43;
      const r = 0.011 + 0.014 * (i % 3);
      pieces.oval(
        [width * s, y, z],
        [0.036, r, r * 1.18],
        look.socks,
        "satin",
        0,
        6,
      );
    }
  }
  pieces.jewel([0, 1.19, -1.049], 0.143, Math.PI, 0, 8, 1.2);
  rig.dress(body, pieces);
}

function tail(rig: Puppet, body: T.Bone, look: Colours) {
  const bone = rig.joint(body, [0, 1.348, 0.849]);
  const hair = new Parts();
  for (let i = -3; i <= 3; i++) {
    const dx = i * 0.043;
    const end = -1.118 + 0.042 * Math.abs(i);
    const tint =
      i % 2 === 0
        ? look.mane
        : new T.Color(look.mane).lerp(new T.Color(look.pelt), 0.23).getHex();
    hair.cord(
      [
        [0, 0, 0],
        [dx * 0.52, 0.02, 0.199],
        [dx, -0.209, 0.363],
        [dx * 0.79, -0.646, 0.391],
        [dx * 1.1, end + 0.123, 0.566],
        [dx * 1.33, end, 0.602 + 0.041 * i],
      ],
      [0.069, 0.088, 0.098, 0.084, 0.055, 0.002],
      tint,
      "satin",
      7,
      14,
    );
  }
  hair.add(
    lathe(
      [
        [-0.23, 0.211, 0.13],
        [-0.177, 0.215, 0.133],
      ],
      16,
    ).translate(0, 0, 0.337),
    gilt,
    "gold",
  );
  rig.dress(bone, hair);
  return bone;
}

function leg(
  rig: Puppet,
  body: T.Bone,
  look: Colours,
  side: number,
  rear: boolean,
) {
  const x = side * 0.256;
  const z = rear ? 0.609 : -0.636;
  const kneeZ = rear ? 0.122 : -0.038;
  const shoulder = rig.joint(body, [x, 1.15, z]);
  const knee = rig.joint(shoulder, [0, -0.59, kneeZ]);
  const pieces = new Parts();
  pieces.oval([0, 0, 0], [0.182, 0.34, rear ? 0.292 : 0.251], look.pelt);
  pieces.cord(
    [
      [0, -0.024, 0],
      [0, -0.186, rear ? -0.046 : 0],
      [0, -0.385, rear ? 0.008 : -0.019],
      [0, -0.594, kneeZ],
    ],
    [0.175, 0.156, 0.119, 0.079],
    look.pelt,
    "satin",
    11,
    10,
  );
  pieces.oval([0, -0.581, kneeZ], [0.095, 0.102, 0.092], look.pelt);
  rig.dress(shoulder, pieces);
  pieces.cord(
    [
      [0, 0, 0],
      [0, -0.168, 0.021],
      [0, -0.301, 0.043],
      [0, -0.452, -0.015],
    ],
    [0.082, 0.061, 0.071, 0.085],
    look.socks,
    "satin",
    10,
    8,
  );
  pieces.add(
    lathe(
      [
        [-0.56, 0.112, 0.146],
        [-0.531, 0.112, 0.145],
        [-0.437, 0.091, 0.108],
        [-0.415, 0.078],
      ],
      12,
    ).translate(0, 0, -0.051),
    ink,
    "gloss",
  );
  pieces.add(
    lathe(
      [
        [-0.428, 0.093],
        [-0.398, 0.086],
      ],
      12,
    ).translate(0, 0, -0.025),
    gilt,
    "gold",
  );
  pieces.add(
    lathe(
      [
        [-0.253, 0.074],
        [-0.134, 0.082],
      ],
      10,
    ).translate(0, 0, 0.029),
    look.trim,
    "wool",
  );
  pieces.jewel([0, -0.184, -0.062], 0.054, Math.PI, 0, 4);
  rig.dress(knee, pieces);
  return { shoulder, knee, x, z };
}

export function* steed(rig: Puppet, body: T.Bone, look: Colours) {
  barrel(rig, body, look);
  yield;
  return {
    tail: tail(rig, body, look),
    legs: [
      leg(rig, body, look, -1, false),
      leg(rig, body, look, 1, false),
      leg(rig, body, look, -1, true),
      leg(rig, body, look, 1, true),
    ],
  };
}

export function armour(rig: Puppet, chest: T.Bone, look: Colours) {
  const plates = new Parts();
  plates.add(
    lathe([
      [-0.11, 0.235, 0.224],
      [0.04, 0.28, 0.253],
      [0.209, 0.226, 0.18],
      [0.424, 0.295, 0.193],
      [0.519, 0.307, 0.159],
      [0.601, 0.163, 0.138],
      [0.63, 0.114],
    ]),
    look.coat,
    "wool",
  );
  plates.add(
    lathe(
      [
        [0.194, 0.252, 0.204],
        [0.211, 0.258, 0.202],
      ],
      24,
    ),
    gilt,
    "gold",
  );
  plates.add(
    lathe([
      [0.107, 0.298, 0.235],
      [0.198, 0.246, 0.198],
    ]),
    leather,
  );
  plates.add(
    lathe([
      [0.212, 0.245, 0.188],
      [0.4, 0.312, 0.218],
      [0.491, 0.315, 0.16],
    ]),
    look.trim,
    "satin",
  );
  plates.add(
    lathe([
      [0.443, 0.329, 0.211],
      [0.515, 0.364, 0.213],
      [0.604, 0.174, 0.168],
      [0.634, 0.142],
    ]),
    look.scarf,
    "wool",
  );
  plates.add(
    lathe(
      [
        [0.447, 0.342, 0.216],
        [0.461, 0.35, 0.218],
      ],
      24,
    ),
    gilt,
    "gold",
  );
  for (const s of [-1, 1]) {
    plates.jewel(
      [s * 0.154, 0.502, -0.197],
      0.033,
      Math.PI + s * 0.15,
      0,
      4,
      1.35,
    );
  }
  plates.cord(
    [
      [-0.222, 0.512, -0.151],
      [-0.113, 0.4, -0.211],
      [0.14, 0.212, -0.179],
      [0.229, 0.164, -0.095],
    ],
    0.032,
    leather,
  );
  plates.jewel([0, 0.382, -0.238], 0.13, Math.PI, 0, 8, 1.15);
  plates.jewel([0, 0.159, -0.243], 0.075, Math.PI, 0, 4);
  rig.dress(chest, plates);
}

export function sleeve(
  rig: Puppet,
  chest: T.Bone,
  look: Colours,
  side: number,
) {
  const shoulder = rig.joint(chest, [side * 0.293, 0.501, 0]);
  const elbow = rig.joint(shoulder, [0, -0.278, 0]);
  const hand = rig.joint(elbow, [0, -0.238, 0]);
  const pieces = new Parts();
  pieces.add(
    lathe(
      [
        [-0.312, 0.068],
        [-0.194, 0.093],
        [-0.083, 0.099],
        [0.046, 0.094],
        [0.074, 0.012],
      ],
      12,
    ),
    look.coat,
    "wool",
  );
  pieces.add(
    lathe(
      [
        [-0.115, 0.127],
        [-0.041, 0.147],
        [0.047, 0.127],
        [0.12, 0.029],
      ],
      14,
    ),
    look.trim,
  );
  pieces.add(
    lathe(
      [
        [-0.114, 0.132],
        [-0.089, 0.139],
      ],
      14,
    ),
    gilt,
    "gold",
  );
  pieces.oval([0, -0.278, 0], [0.084, 0.084, 0.084], look.coat, "wool", 0, 10);
  pieces.jewel([side * 0.147, -0.036, 0], 0.07, (side * Math.PI) / 2, 0, 4);
  rig.dress(shoulder, pieces);
  pieces.add(
    lathe(
      [
        [-0.227, 0.055],
        [-0.192, 0.087],
        [-0.05, 0.093],
        [0.038, 0.066],
      ],
      12,
    ),
    leather,
  );
  pieces.add(
    lathe(
      [
        [-0.202, 0.09],
        [-0.173, 0.088],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  rig.dress(elbow, pieces);
  pieces.oval([0, 0, 0], [0.071, 0.083, 0.074], look.skin, "satin", 0, 10);
  pieces.oval(
    [-side * 0.055, 0.009, -0.026],
    [0.037, 0.044, 0.039],
    look.skin,
    "satin",
    0,
    8,
  );
  if (side < 0) {
    for (let i = -1; i <= 1; i++) {
      pieces.oval(
        [i * 0.036, -0.058, 0],
        [0.018, 0.054 - i * i * 0.012, 0.036],
        look.skin,
        "satin",
        i * 0.1,
        8,
      );
    }
  }
  rig.dress(hand, pieces);
  return { shoulder, elbow, hand };
}
