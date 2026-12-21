import * as T from "three";
import { lathe, Parts, type Point } from "../character/model";
import { Puppet } from "../people/rig";
import { creature, eye, ink, ivory, sides } from "./beastsArt";

const gilt = 0xffc15a;
const sapphire = 0x194783;
const azure = 0x148bba;
const lagoon = 0x64ffec;
const sunrise = 0xff7960;
const honey = 0xffb253;

function tailCoil(rig: Puppet, body: T.Bone, side: number, colour: number) {
  const coil = rig.joint(body, [0, -0.31, 0]);
  const parts = new Parts();
  const path: Point[] = [
    [0, 0, 0],
    [0, -0.32, 0],
    [side * 0.125, -0.7, -0.044],
    [side * 0.413, -0.925, -0.06],
    [side * 0.758, -0.92, -0.055],
    [side * 0.943, -0.716, -0.04],
    [side * 0.913, -0.495, 0],
    [side * 0.732, -0.388, 0.045],
    [side * 0.546, -0.496, 0.063],
    [side * 0.566, -0.65, 0.078],
    [side * 0.684, -0.686, 0.089],
    [side * 0.745, -0.596, 0.098],
  ];
  const skin = parts.cord(
    path,
    [0.254, 0.23, 0.18, 0.152, 0.123, 0.11, 0.092, 0.073, 0.055, 0.008],
    colour,
    "satin",
    16,
    60,
  );
  const { position, color } = skin.attributes;
  const tint = new T.Color(colour);
  const gold = new T.Color(0xffed9f);
  const scale = new T.Color();
  for (let i = 0; i < color.count; i++) {
    const stripe = Math.cos((Math.floor(i / 16) * Math.PI) / 3);
    const light = T.MathUtils.smoothstep(position.getZ(i), 0.018, 0.168);
    scale.copy(tint).lerp(gold, light * (0.78 + stripe * 0.22));
    color.setXYZ(i, scale.r, scale.g, scale.b);
  }
  for (let row = 10; row < 55; row += 6) {
    let front = row * 16;
    for (let vertex = front + 1; vertex < (row + 1) * 16; vertex++) {
      if (position.getZ(vertex) > position.getZ(front)) {
        front = vertex;
      }
    }
    const radius = 0.048 - row * 0.00055;
    parts.oval(
      [position.getX(front), position.getY(front), position.getZ(front)],
      [radius, radius, radius],
      ivory,
      "gloss",
      0,
      9,
    );
  }
  rig.dress(coil, parts);
  return coil;
}

// Fluted fins fan out behind the helmet and stream with the current.
function plume(rig: Puppet, head: T.Bone, side: number) {
  const fin = rig.joint(head, [side * 0.283, 0.096, -0.075]);
  const parts = new Parts();
  for (let i = 0; i < 4; i++) {
    const rise = 0.405 - i * 0.143;
    const spread = 0.245 + 0.113 * Math.sin(i * 0.86);
    const blade: Point[] = [
      [0, 0, 0],
      [side * spread * 0.5, rise * 0.28, -0.14],
      [side * spread, rise, -0.32],
    ];
    parts.cord(
      blade,
      [0.056, 0.088, 0.003],
      i % 2 ? azure : lagoon,
      "gloss",
      10,
      10,
    );
    parts.cord(
      blade.map(([x, y, z]) => [x, y + 0.01, z + 0.051]),
      [0.021, 0.015, 0.002],
      gilt,
      "gold",
    );
  }
  rig.dress(fin, parts);
  return fin;
}

function visor(parts: Parts) {
  parts.add(
    lathe([
      [0.126, 0.37, 0.343],
      [0.225, 0.358, 0.326],
      [0.306, 0.304, 0.28],
      [0.374, 0.19, 0.182],
      [0.41, 0.062],
      [0.423, 0],
    ]),
    sapphire,
    "gloss",
  );
  parts.add(
    lathe([
      [0.118, 0.302],
      [0.129, 0.378, 0.348],
      [0.184, 0.379, 0.347],
      [0.194, 0.353, 0.324],
    ]),
    gilt,
    "gold",
  );
  parts.oval([0, 0.215, 0.325], [0.098, 0.141, 0.04], gilt, "gold");
  parts.oval([0, 0.211, 0.355], [0.068, 0.108, 0.037], lagoon, "gloss");
  parts.oval([-0.022, 0.251, 0.384], [0.014, 0.021, 0.011], ivory);
  for (const s of sides) {
    parts.cord(
      [
        [s * 0.29, 0.188, 0.208],
        [s * 0.248, 0.28, 0.183],
        [s * 0.147, 0.37, 0.123],
        [0, 0.422, 0],
      ],
      0.014,
      gilt,
      "gold",
    );
    parts.oval([s * 0.345, 0.1, 0], [0.066, 0.127, 0.118], gilt, "gold");
    parts.oval([s * 0.39, 0.1, 0], [0.04, 0.078, 0.076], ivory, "gloss");
  }
  parts.cord(
    [
      [0, 0.382, 0],
      [0, 0.606, -0.113],
      [0, 0.632, -0.375],
      [0, 0.501, -0.618],
    ],
    [0.068, 0.122, 0.104, 0.001],
    sunrise,
    "satin",
    14,
    19,
  );
  parts.oval([0, 0.408, 0], [0.112, 0.062, 0.114], gilt, "gold");
}

function face(rig: Puppet, body: T.Bone, colour: number) {
  const head = rig.joint(body, [0, 0.945, 0.055]);
  const parts = new Parts();
  parts.oval([0, 0, 0], [0.36, 0.331, 0.32], colour, "satin", 0, 26);
  parts.cord(
    [
      [0, -0.115, 0.172],
      [0, -0.16, 0.328],
      [0, -0.154, 0.484],
      [0, -0.127, 0.577],
    ],
    [0.169, 0.116, 0.094, 0.119],
    colour,
    "satin",
    18,
    13,
  );
  parts.oval(
    [0, -0.129, 0.576],
    [0.141, 0.12, 0.055],
    0xffd184,
    "satin",
    0,
    18,
  );
  for (const s of sides) {
    parts.oval(
      [s * 0.047, -0.08, 0.626],
      [0.016, 0.022, 0.009],
      0x742f44,
      "satin",
      -s * 0.31,
      9,
    );
    for (let i = 0; i < 3; i++) {
      parts.oval(
        [s * (0.205 + 0.038 * i), -0.133 + 0.02 * (i % 2), 0.229 - i * 0.036],
        [0.016, 0.015, 0.015],
        0xffea9e,
        "satin",
        0,
        8,
      );
    }
  }
  visor(parts);
  rig.dress(head, parts);
  const mouth = rig.joint(head, [0, -0.159, 0.628]);
  parts.oval([0, 0, 0], [0.071, 0.043, 0.009], ink);
  parts.oval([0, -0.024, 0.006], [0.046, 0.016, 0.005], sunrise);
  rig.dress(mouth, parts);
  const eyes = sides.map((s) =>
    eye(rig, head, [s * 0.171, 0.001, 0.245], s, 0.121, 0x33b8bf),
  );
  const fins = sides.map((s) => plume(rig, head, s));
  return { head, mouth, eyes, fins };
}

function breastplate(rig: Puppet, body: T.Bone, colour: number) {
  const parts = new Parts();
  parts.cord(
    [
      [0, 0.199, 0],
      [0, 0.502, -0.079],
      [0, 0.748, -0.085],
      [0, 0.938, 0],
    ],
    [0.271, 0.212, 0.199, 0.247],
    colour,
    "satin",
    20,
    18,
  );
  parts.add(
    lathe([
      [-0.487, 0.207],
      [-0.383, 0.316, 0.284],
      [-0.112, 0.423, 0.361],
      [0.132, 0.445, 0.394],
      [0.302, 0.409, 0.334],
      [0.434, 0.256, 0.251],
    ]),
    azure,
    "gloss",
  );
  for (const [y, r, d] of [
    [-0.412, 0.302, 0.267],
    [-0.307, 0.36, 0.321],
    [0.412, 0.296, 0.275],
  ]) {
    parts.add(
      lathe(
        [
          [y - 0.051, r - 0.032, d - 0.032],
          [y - 0.03, r, d],
          [y + 0.009, r, d],
          [y + 0.023, r - 0.016, d - 0.016],
        ],
        24,
      ),
      gilt,
      "gold",
    );
  }
  for (const s of sides) {
    parts.oval(
      [s * 0.379, 0.239, 0],
      [0.218, 0.189, 0.291],
      gilt,
      "gold",
      -s * 0.19,
    );
    parts.oval(
      [s * 0.388, 0.28, 0],
      [0.205, 0.175, 0.288],
      sapphire,
      "gloss",
      -s * 0.19,
    );
    parts.oval(
      [s * 0.437, 0.293, 0.264],
      [0.043, 0.045, 0.038],
      ivory,
      "gloss",
    );
    parts.cord(
      [
        [0, 0.041, 0.411],
        [s * 0.185, 0.147, 0.356],
        [s * 0.303, 0.334, 0.221],
      ],
      0.023,
      gilt,
      "gold",
    );
  }
  parts.oval([0, 0.044, 0.385], [0.188, 0.221, 0.043], sapphire, "gloss");
  parts.jewel([0, 0.055, 0.421], 0.167, 0, 0, 8, 1.19);
  parts.oval([0, 0.055, 0.459], [0.055, 0.058, 0.034], ivory, "gloss");
  rig.dress(body, parts);
}

function trident(rig: Puppet, body: T.Bone, side: number) {
  const parts = new Parts();
  const shoulder = rig.joint(body, [-side * 0.444, 0.202, 0.078]);
  const grip = rig.joint(shoulder, [-side * 0.298, -0.191, 0.326]);
  parts.cord(
    [
      [0, 0, 0],
      [-side * 0.214, -0.239, 0.126],
      [-side * 0.292, -0.185, 0.331],
    ],
    [0.124, 0.084, 0.091],
    sapphire,
    "gloss",
    12,
  );
  rig.dress(shoulder, parts);
  parts.add(
    lathe(
      [
        [-1.28, 0],
        [-1.162, 0.061],
        [-1.1, 0.033],
        [0.777, 0.033],
        [0.893, 0.067],
        [0.951, 0.033],
        [1.274, 0.038],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  parts.add(
    lathe(
      [
        [-1.083, 0.039],
        [0.71, 0.039],
      ],
      12,
    ),
    sapphire,
    "gloss",
  );
  for (const y of [-0.223, 0.22, 0.645]) {
    parts.oval([0, y, 0], [0.053, 0.03, 0.053], gilt, "gold", 0, 10);
  }
  for (const s of sides) {
    parts.cord(
      [
        [0, 0.858, 0],
        [s * 0.206, 0.953, 0],
        [s * 0.25, 1.076, 0],
        [s * 0.25, 1.197, 0],
      ],
      [0.068, 0.051, 0.038, 0.028],
      gilt,
      "gold",
      10,
    );
  }
  for (const tine of [-1, 0, 1]) {
    const y = tine === 0 ? 1.26 : 1.159;
    const x = tine * 0.25;
    const length = tine === 0 ? 0.333 : 0.257;
    parts.add(
      lathe(
        [
          [0, 0.031],
          [0.047, 0.073, 0.047],
          [length, 0],
        ],
        6,
      ).translate(x, y, 0),
      gilt,
      "gold",
    );
    parts.oval(
      [x, y + 0.052, 0.037],
      [0.026, 0.044, 0.018],
      lagoon,
      "gloss",
      0,
      9,
    );
  }
  parts.oval([0, 1.006, 0], [0.118, 0.119, 0.105], gilt, "gold");
  parts.oval([0, 1.017, 0.053], [0.094, 0.094, 0.082], lagoon, "gloss");
  parts.oval([0, 0, 0], [0.119, 0.134, 0.114], azure, "gloss");
  for (let i = -1; i <= 1; i++) {
    parts.oval(
      [0, i * 0.056, 0.082],
      [0.093, 0.037, 0.058],
      gilt,
      "gold",
      0,
      10,
    );
  }
  rig.dress(grip, parts);
  return { grip, shoulder };
}

function shellShield(rig: Puppet, body: T.Bone, side: number) {
  const shield = rig.joint(body, [side * 0.439, 0.193, 0.091]);
  const parts = new Parts();
  parts.cord(
    [
      [0, 0, 0],
      [side * 0.135, -0.234, 0.066],
      [side * 0.191, -0.313, 0.223],
    ],
    0.113,
    sapphire,
    "gloss",
    12,
  );
  const x = side * 0.183;
  parts.oval([x, -0.24, 0.239], [0.334, 0.386, 0.081], gilt, "gold", 0, 24);
  parts.oval(
    [x, -0.24, 0.256],
    [0.298, 0.348, 0.083],
    sapphire,
    "gloss",
    0,
    24,
  );
  for (let rib = -3; rib <= 3; rib++) {
    const angle = rib * 0.38;
    const dx = Math.sin(angle) * 0.231;
    const dy = Math.cos(angle) * 0.24;
    parts.cord(
      [
        [x, -0.407, 0.342],
        [x + dx * 0.628, -0.303 + dy * 0.59, 0.366],
        [x + dx, -0.232 + dy, 0.309],
      ],
      [0.02, 0.036, 0.04],
      rib % 2 ? azure : lagoon,
      "gloss",
      8,
    );
    parts.oval(
      [x + dx, -0.232 + dy, 0.312],
      [0.041, 0.041, 0.039],
      gilt,
      "gold",
      0,
      9,
    );
  }
  parts.oval([x, -0.405, 0.353], [0.083, 0.087, 0.072], ivory, "gloss");
  rig.dress(shield, parts);
  return shield;
}

export function pearlGuard(side: number) {
  const rig = new Puppet();
  const body = rig.joint(null, [0, 0, 0]);
  const colour = side < 0 ? honey : sunrise;
  breastplate(rig, body, colour);
  const tail = tailCoil(rig, body, side, colour);
  const { head, mouth, eyes, fins } = face(rig, body, colour);
  const { grip, shoulder } = trident(rig, body, side);
  const shield = shellShield(rig, body, side);
  const { root } = creature(rig, 2.7);

  function update(time: number, opening: number, speaking: boolean) {
    const wave = time * 1.98 + side * 0.885;
    const lift = T.MathUtils.smoothstep(opening, 0, 1);
    const bow = Math.sin(lift * Math.PI);
    const speech = speaking
      ? 0.52 + 0.32 * Math.sin(time * 16) + 0.16 * Math.sin(time * 23)
      : 0;
    body.position.y = 0.067 * Math.sin(wave);
    body.rotation.z = 0.034 * Math.cos(wave);
    head.rotation.set(
      0.023 * Math.cos(wave) + 0.245 * bow + speech * 0.071,
      -side * (0.349 + 0.249 * lift) + 0.079 * Math.sin(wave * 0.74),
      side * 0.061 * Math.cos(wave * 1.45),
    );
    mouth.scale.y = 0.208 + speech * 0.82;
    mouth.scale.x = 1 - 0.19 * speech;
    const blink = Math.max(
      0.056,
      Math.min(1, Math.abs(((time + side * 1.08) % 4.18) - 2) * 13),
    );
    for (let i = 0; i < eyes.length; i++) {
      eyes[i](blink, 0, 0.27);
      fins[i].rotation.y = sides[i] * 0.157 * Math.sin(wave * 1.47);
    }
    tail.rotation.set(
      0.104 * Math.cos(wave),
      0.212 * Math.sin(wave - 1.11),
      side * 0.106 * Math.sin(wave - 0.645),
    );
    shield.rotation.y = side * (0.16 + 0.116 * Math.sin(wave));
    // Keep the trident upright as the arm rises to salute.
    shoulder.rotation.x = -lift * 0.62;
    grip.rotation.x = -shoulder.rotation.x;
    grip.rotation.z = side * (0.815 - 0.783 * lift + 0.018 * Math.cos(wave));
  }
  update(0, 0, false);
  return { root, update };
}
