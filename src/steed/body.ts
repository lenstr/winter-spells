import { Group, Mesh } from "three";
import { bone, lathe, morphBinding, Parts, rings } from "../character/model";
import { brass, ink, plume, twilight, type Dyes } from "./plumage";

const leather = 0x74332d;
const auburn = 0xac5734;
const bindTail = morphBinding();

function bib(hide: Parts, dyes: Dyes) {
  for (const side of [-1, 1]) {
    hide.oval([side * 0.317, 1.256, -0.544], [0.217, 0.244, 0.278], dyes.soft);
    for (let j = 0; j < 5; j++) {
      const t = j / 4;
      plume(
        hide,
        [side * 0.324, 1.356, -0.721 + t * 0.234],
        [side * (0.418 + t * 0.094), 1.022 + t * 0.203, -0.603 + t * 0.327],
        0.106,
        j % 2 ? dyes.soft : dyes.fluff,
        [side, 0, 0],
        0.089,
      );
    }
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let i = -4; i <= 4; i++) {
      const angle = i * 0.27;
      const x = Math.sin(angle),
        z = -Math.cos(angle);
      const base = 1.07 + layer * 0.168;
      const depth = 0.32 + layer * 0.089;
      plume(
        hide,
        [x * 0.399, base, -0.676 + z * 0.399],
        [x * depth, base - 0.267 + i * i * 0.006, -0.676 + z * depth],
        0.085,
        i % 2 ? dyes.collar : dyes.soft,
        [x, 0, z],
        0.058,
      );
    }
  }
}

export function trunk(body: Group, dyes: Dyes) {
  const hide = new Parts();
  const ribs = [
    [-1.025, 1.196, 0.008, 0.008],
    [-0.967, 1.165, 0.218, 0.271],
    [-0.845, 1.156, 0.327, 0.365],
    [-0.647, 1.15, 0.395, 0.426],
    [-0.432, 1.147, 0.412, 0.404],
    [-0.214, 1.116, 0.391, 0.363],
    [0.02, 1.122, 0.373, 0.337],
    [0.283, 1.166, 0.371, 0.324],
    [0.508, 1.182, 0.406, 0.329],
    [0.654, 1.174, 0.411, 0.328],
    [0.829, 1.145, 0.364, 0.302],
    [0.961, 1.112, 0.228, 0.231],
    [1.01, 1.095, 0.01, 0.01],
  ];
  hide.add(
    rings(ribs.length, 24, (a, row) => {
      const [z, y, width, height] = ribs[row];
      return [width * Math.sin(a), y - height * Math.cos(a), z];
    }),
    dyes.body,
  );
  hide.oval(
    [0, 1.149, -0.676],
    [0.414, 0.435, 0.414],
    dyes.soft,
    "satin",
    0,
    20,
  );

  bib(hide, dyes);

  // The cut of the blanket follows the ribs. The lower edge falls in two
  // points, one over each flank, leaving room for the rider's boots.
  const pad = (a: number, height: number, scale: number) => {
    const side = Math.sin(a);
    const y = 1.529 - height * (0.32 + side ** 6 * 0.279);
    const width = Math.sqrt(Math.max(0.001, 1 - ((y - 1.15) / 0.4) ** 2));
    return [
      side * (0.272 + 0.154 * width) * scale,
      y,
      0.046 + Math.cos(a) * (0.43 + 0.066 * height),
    ] as [number, number, number];
  };
  const hems = [1, 0.936, 0.725, 0.514, 0.345, 0.161, 0];
  hide.add(
    rings(hems.length, 40, (a, row) => pad(a, hems[row], 1)),
    dyes.blanket,
    "wool",
  );
  hide.add(
    rings(2, 40, (a, row) => pad(a, row === 0 ? 1 : 0.946, 1.009)),
    brass,
    "gold",
  );
  hide.oval([0, 1.485, 0.088], [0.362, 0.08, 0.418], leather, "satin", 0, 20);
  hide.oval([0, 1.531, 0.076], [0.267, 0.05, 0.331], auburn, "satin", 0, 18);
  for (const z of [-0.266, 0.406]) {
    const rise = z < 0 ? 1.672 : 1.606;
    hide.cord(
      [
        [-0.268, 1.489, z],
        [-0.158, rise - 0.044, z],
        [0, rise, z],
        [0.158, rise - 0.044, z],
        [0.268, 1.489, z],
      ],
      0.074,
      leather,
      "satin",
      10,
      14,
    );
    hide.cord(
      [
        [-0.246, 1.547, z],
        [-0.138, rise + 0.048, z],
        [0, rise + 0.072, z],
        [0.138, rise + 0.048, z],
        [0.246, 1.547, z],
      ],
      0.014,
      brass,
      "gold",
      6,
      14,
    );
  }
  for (const side of [-1, 1]) {
    hide.jewel(
      [0.414 * side, 1.113, 0.042],
      0.1,
      (side * Math.PI) / 2,
      0,
      8,
      1.13,
    );
    hide.cord(
      [
        [side * 0.292, 1.527, -0.186],
        [side * 0.423, 1.314, -0.165],
        [side * 0.409, 0.99, -0.132],
      ],
      0.034,
      leather,
    );
    hide.cord(
      [
        [side * 0.409, 0.99, -0.132],
        [side * 0.413, 0.88, -0.218],
        [side * 0.413, 0.836, -0.13],
        [side * 0.413, 0.88, -0.042],
        [side * 0.409, 0.99, -0.132],
      ],
      0.015,
      brass,
      "gold",
      6,
      14,
    );
    hide.cord(
      [
        [side * 0.247, 1.528, 0.343],
        [side * 0.328, 1.402, 0.593],
        [side * 0.353, 1.313, 0.797],
        [side * 0.24, 1.285, 0.913],
        [0, 1.284, 0.992],
      ],
      0.036,
      leather,
    );
    if (dyes === twilight) {
      // Two fine chains curve around the haunches below the leather crupper.
      const clasp: [number, number, number] = [side * 0.354, 1.323, 0.784];
      for (const drop of [0.09, 0.173]) {
        hide.cord(
          [
            [side * 0.401, 1.26, 0.438],
            [side * 0.424, 1.264 - drop, 0.588],
            [side * 0.414, 1.26 - drop, 0.689],
            clasp,
          ],
          0.009,
          brass,
          "gold",
        );
      }
      hide.jewel([side * 0.429, 1.046, 0.612], 0.053, side * 1.45, 0, 4, 1.42);
    }
    hide.jewel(
      [side * 0.381, 1.334, 0.832],
      0.074,
      side * 0.83,
      -0.365,
      4,
      1.1,
    );
  }
  hide.cord(
    [
      [0, 1.51, 0.409],
      [0, 1.521, 0.639],
      [0, 1.437, 0.875],
      [0, 1.37, 0.971],
      [0, 1.284, 0.992],
    ],
    0.032,
    leather,
  );
  hide.oval([0, 1.418, 0.908], [0.106, 0.066, 0.089], leather);
  hide.jewel([0, 1.474, 0.948], 0.081, 0, -0.98, 8);
  hide.attach(body);
  return bone(body, [0, 1.595, 0.057]);
}

export function plumeTail(body: Group, dyes: Dyes) {
  const dock = bone(body, [0, 1.267, 0.85]);
  const hair = new Parts();
  for (let i = 0; i < 13; i++) {
    const angle = (i * Math.PI * 2) / 13;
    const x = Math.sin(angle);
    const y = Math.cos(angle);
    const length = 1.313 - 0.151 * y + 0.109 * Math.sin(i * 4.12);
    const tone = [
      dyes.light,
      dyes.deep,
      dyes.accent,
      dyes.soft,
      dyes.mane,
      dyes.pearl,
    ][i % 6];
    hair.cord(
      [
        [0.033 * x, 0, 0],
        [0.063 * x, 0.056 + y * 0.058, 0.24],
        [0.134 * x, 0.077 + y * 0.112, 0.45],
        [0.156 * x + 0.036, 0.047 + y * 0.146, 0.711],
        [0.144 * x + 0.053, 0.015 + y * 0.135, 0.957],
        [0.171 * x - 0.067, 0.094 + y * 0.161, length],
      ],
      [0.036, 0.068, 0.081, 0.084, 0.046, 0.001],
      tone,
      "satin",
      7,
      16,
    );
  }
  hair.oval([0, 0.05, 0.213], [0.148, 0.14, 0.079], leather);
  hair.oval([0, 0.05, 0.239], [0.151, 0.141, 0.028], brass, "gold");
  hair.attach(dock);
  const locks = dock.children[0] as Mesh;
  const geometry = locks.geometry;
  const stream = geometry.clone();
  const vertices = stream.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    const t = Math.max(0, vertices.getZ(i) - 0.23);
    vertices.setX(i, vertices.getX(i) + t * t * 0.266);
    vertices.setY(i, vertices.getY(i) + t * 0.137 * Math.sin(t * 3.14));
  }
  stream.computeVertexNormals();
  geometry.morphAttributes.position = [stream.getAttribute("position")];
  geometry.morphAttributes.normal = [stream.getAttribute("normal")];
  bindTail(locks);
  return { dock, locks };
}

function talons(foot: Parts) {
  foot.cord(
    [
      [0, 0.056, 0],
      [0, -0.176, 0.046],
      [0, -0.439, 0.064],
    ],
    [0.072, 0.061, 0.048],
    0xf19e36,
    "satin",
    9,
  );
  foot.add(
    lathe(
      [
        [-0.145, 0.065],
        [-0.137, 0.072],
        [-0.103, 0.072],
        [-0.095, 0.066],
      ],
      12,
    ).translate(0, 0, 0.038),
    brass,
  );
  for (let i = 0; i < 5; i++) {
    const t = i / 5;
    foot.oval(
      [0, -0.162 - 0.266 * t, 0.009 + 0.021 * t],
      [0.065 - 0.009 * t, 0.027, 0.047],
      0xd78130,
      "satin",
      0,
      8,
    );
  }
  foot.oval([0, -0.459, 0.051], [0.089, 0.055, 0.117], 0xffaf3e);
  for (const toe of [-1, 0, 1]) {
    const x = toe * 0.103;
    const z = -0.189 + Math.abs(toe) * 0.05;
    foot.cord(
      [
        [0, -0.451, 0.044],
        [x * 0.71, -0.461, z * 0.34],
        [x, -0.477, z * 0.73],
      ],
      [0.041, 0.037, 0.031],
      0xffb03f,
    );
    foot.cord(
      [
        [x, -0.47, z * 0.62],
        [x * 1.07, -0.468, z * 0.89],
        [x * 1.08, -0.518, z],
      ],
      [0.03, 0.019, 0.001],
      ink,
    );
  }
}

function hoof(foot: Parts, dyes: Dyes) {
  foot.cord(
    [
      [0, 0.066, 0],
      [0, -0.057, 0.042],
      [0, -0.258, 0.017],
      [0, -0.391, -0.025],
    ],
    [0.104, 0.091, 0.055, 0.069],
    dyes.soft,
    "satin",
    10,
  );
  foot.oval([0, -0.336, -0.012], [0.093, 0.085, 0.099], dyes.pearl);
  foot.add(
    lathe(
      [
        [-0.52, 0.001],
        [-0.52, 0.109, 0.134],
        [-0.477, 0.111, 0.137],
        [-0.373, 0.078, 0.083],
        [-0.363, 0.01],
      ],
      16,
    ).translate(0, 0, -0.056),
    ink,
  );
}

export function legs(body: Group, dyes: Dyes) {
  const legs = [];
  for (const front of [true, false]) {
    for (const side of [-1, 1]) {
      const kneeOffset = front ? -0.108 : 0.143;
      const hip = bone(body, [side * 0.194, 1.108, front ? -0.617 : 0.576]);
      const knee = bone(hip, [0, -0.588, kneeOffset]);
      const top = new Parts();
      const foot = new Parts();
      top.cord(
        [
          [0, 0.133, 0],
          [0, -0.051, 0],
          [0, -0.274, front ? 0.024 : -0.114],
          [0, -0.411, kneeOffset * 0.21],
          [0, -0.581, kneeOffset],
        ],
        front
          ? [0.143, 0.193, 0.165, 0.109, 0.092]
          : [0.172, 0.21, 0.176, 0.121, 0.089],
        front ? dyes.soft : dyes.flank,
        "satin",
        14,
        12,
      );
      if (front) {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const x = Math.sin(a);
          const z = Math.cos(a);
          plume(
            top,
            [x * 0.14, -0.202, z * 0.126],
            [x * 0.108, -0.534 - 0.054 * (i % 2), z * 0.117],
            0.074,
            dyes.pearl,
            [x, 0, z],
            0.036,
          );
        }
        talons(foot);
      } else {
        hoof(foot, dyes);
      }
      foot.oval(
        [0, 0, 0],
        [0.096, 0.107, 0.106],
        front ? dyes.pearl : dyes.flank,
      );
      top.attach(hip);
      foot.attach(knee);
      legs.push({ front, side, hip, knee });
    }
  }
  return legs;
}
