import * as T from "three";
import { lathe, Parts, rings, tau, type Point } from "../character/model";
import { Puppet } from "../people/rig";

const sides = [-1, 1];
const midnight = 0x170e32;
const damson = 0x402061;
const plum = 0x682d99;
const lining = 0x8e255f;
const gold = 0xffc25a;
const bright = 0xffedac;
const bronze = 0xaa501e;
const ice = 0x58fff4;

// The enamels keep their colour even on the unlit side of the mask.
function inlay(shape: T.BufferGeometry, gain = 3.8) {
  const { color } = shape.attributes;
  for (let i = 0; i < color.array.length; i++) {
    color.array[i] *= gain;
  }
}

function circlet(
  parts: Parts,
  at: Point,
  radius: number,
  width: number,
  colour = gold,
) {
  parts.add(
    new T.TorusGeometry(radius, width, 7, 48).translate(...at),
    colour,
    "gold",
  );
}

function crown(parts: Parts) {
  const peaks = 7;
  function point(a: number, t: number, extra: number): Point {
    const spike =
      (1 - 2 * Math.abs((((a / tau) * peaks + 0.5) % 1) - 0.5)) ** 1.65;
    const r = 0.269 + t * (0.014 + spike * 0.068) + extra;
    return [
      -Math.sin(a) * r,
      0.189 + t * (0.118 + spike * (0.176 + 0.065 * Math.cos(a))),
      -Math.cos(a) * r,
    ];
  }
  parts.add(
    rings(4, peaks * 10, (a, row) => {
      const t = row === 0 || row === 3 ? 0 : 1;
      return point(a, t, row < 2 ? 0 : -0.024);
    }),
    gold,
    "gold",
  );
  parts.add(
    lathe([
      [0.185, 0.266],
      [0.215, 0.283],
      [0.263, 0.279],
      [0.272, 0.256],
    ]),
    bronze,
    "gold",
  );
  parts.add(
    lathe([
      [0.205, 0.282],
      [0.222, 0.287],
    ]),
    bright,
    "gold",
  );
  for (let i = 0; i < peaks; i++) {
    const a = (i * tau) / peaks;
    const tip = point(a, 1, 0);
    const jewel = point(a, 0.345, 0.01);
    parts.oval(tip, [0.024, 0.026, 0.024], bright, "gold", 0, 10);
    parts.oval(jewel, [0.046, 0.057, 0.046], bronze, "gold", 0, 10);
    inlay(
      parts.oval(
        point(a, 0.345, 0.019),
        [0.04, 0.05, 0.04],
        i ? 0xeb3c80 : ice,
        "gloss",
        0,
        10,
      ),
      2.2,
    );
  }
}

function mask(rig: Puppet, chest: T.Bone) {
  const head = rig.joint(chest, [0, 0.917, 0]);
  const parts = new Parts();
  parts.oval([0, 0, 0.059], [0.316, 0.366, 0.288], midnight, "wool", 0, 28);
  parts.oval([0, 0.009, -0.109], [0.293, 0.308, 0.197], gold, "gold", 0, 32);
  circlet(parts, [0, 0.013, -0.185], 0.275, 0.026, bronze);
  circlet(parts, [0, 0.013, -0.204], 0.274, 0.012, bright);
  for (const s of sides) {
    const slant = s * 0.297;
    parts.oval(
      [s * 0.115, 0.011, -0.274],
      [0.111, 0.078, 0.034],
      midnight,
      "satin",
      slant,
      22,
    );
    // Two clock hands double as heavy, raised eyebrows.
    parts.cord(
      [
        [0, 0.046, -0.317],
        [s * 0.114, 0.096, -0.304],
        [s * 0.188, 0.143, -0.268],
        [s * 0.259, 0.165, -0.192],
      ],
      [0.018, 0.036, 0.025, 0.001],
      damson,
      "gloss",
      9,
      14,
    );
    parts.cord(
      [
        [s * 0.039, -0.039, -0.31],
        [s * 0.117, -0.076, -0.287],
        [s * 0.194, -0.048, -0.263],
        [s * 0.224, 0.004, -0.236],
      ],
      [0.004, 0.018, 0.023, 0.003],
      bright,
      "gold",
      8,
      12,
    );
    parts.cord(
      [
        [s * 0.016, -0.111, -0.338],
        [s * 0.108, -0.144, -0.328],
        [s * 0.203, -0.146, -0.274],
        [s * 0.277, -0.112, -0.209],
        [s * 0.283, -0.065, -0.202],
        [s * 0.249, -0.081, -0.214],
      ],
      [0.029, 0.046, 0.029, 0.017, 0.013, 0.002],
      midnight,
      "satin",
      9,
      20,
    );
    parts.oval([s * 0.286, 0.006, 0], [0.06, 0.108, 0.088], bronze, "gold");
    parts.jewel([s * 0.282, -0.1, -0.083], 0.046, Math.PI, 0, 4, 1.66);
  }
  parts.cord(
    [
      [0, 0.084, -0.304],
      [0, -0.056, -0.353],
      [0, -0.121, -0.399],
    ],
    [0.021, 0.055, 0.004],
    gold,
    "gold",
    9,
    9,
  );
  parts.cord(
    [
      [-0.077, -0.165, -0.281],
      [0, -0.201, -0.268],
      [0.092, -0.169, -0.267],
    ],
    [0.003, 0.018, 0.002],
    bronze,
    "satin",
  );
  parts.jewel([0, 0.149, -0.287], 0.051, Math.PI, 0, 4, 1.54);
  crown(parts);
  rig.dress(head, parts);
  const eyes = rig.joint(head, [0, 0.014, -0.306]);
  for (const s of sides) {
    inlay(
      parts.oval(
        [s * 0.111, 0, 0],
        [0.075, 0.039, 0.019],
        ice,
        "gloss",
        s * 0.33,
        16,
      ),
      5.2,
    );
    parts.oval(
      [s * 0.099, -0.003, -0.017],
      [0.014, 0.028, 0.009],
      midnight,
      "satin",
      0,
      10,
    );
    inlay(
      parts.oval(
        [s * 0.094, 0.012, -0.028],
        [0.007, 0.007, 0.004],
        0xffffff,
        "gloss",
        0,
        8,
      ),
    );
  }
  rig.dress(eyes, parts);
  return { head, eyes };
}

function collar(parts: Parts) {
  // A continuous velvet lining rises into points at the sides, leaving
  // a low V at the throat so the chin is clear even when he bows.
  function point(a: number, t: number, margin: number): Point {
    const rise =
      0.14 + 0.37 * ((1 + Math.cos(a)) / 2) + 0.39 * Math.sin(a) ** 6;
    const r = 0.276 + 0.348 * t ** 1.72 + margin;
    return [
      r * Math.sin(a),
      0.417 + rise * t,
      0.058 + t * 0.174 + r * 0.73 * Math.cos(a),
    ];
  }
  const liningProfile = rings(17, 72, (a, i) => point(a, 1 - i / 16, -0.008));
  parts.add(liningProfile, lining, "wool");
  parts.add(
    rings(17, 72, (a, i) => point(a, i / 16, 0.005)),
    damson,
    "wool",
  );
  parts.add(
    rings(4, 72, (a, i) =>
      point(a, [0.931, 1.016, 1.016, 0.931][i], i < 2 ? 0.014 : -0.02),
    ),
    gold,
    "gold",
  );
}

function breastplate(rig: Puppet, chest: T.Bone) {
  const parts = new Parts();
  parts.add(
    lathe([
      [-0.15, 0.315, 0.212],
      [0, 0.247, 0.181],
      [0.202, 0.294, 0.21],
      [0.407, 0.369, 0.218],
      [0.492, 0.339, 0.187],
      [0.561, 0.184, 0.147],
      [0.719, 0.15, 0.146],
    ]),
    damson,
    "wool",
  );
  collar(parts);
  parts.add(
    lathe([
      [-0.121, 0.32, 0.22],
      [-0.071, 0.308, 0.217],
      [0.024, 0.259, 0.193],
    ]),
    midnight,
  );
  for (const s of sides) {
    parts.cord(
      [
        [0, 0.203, -0.229],
        [s * 0.197, 0.367, -0.198],
        [s * 0.347, 0.463, -0.091],
      ],
      [0.018, 0.084, 0.037],
      plum,
      "wool",
      10,
    );
    parts.cord(
      [
        [0, 0.181, -0.231],
        [s * 0.199, 0.29, -0.206],
        [s * 0.375, 0.412, -0.133],
      ],
      0.016,
      gold,
      "gold",
    );
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      parts.oval(
        [
          s * (0.133 + 0.264 * t),
          0.273 + 0.108 * t - 0.048 * Math.sin(Math.PI * t),
          -0.253 + 0.087 * t,
        ],
        [0.021, 0.021, 0.021],
        bright,
        "gold",
        0,
        8,
      );
    }
  }
  parts.jewel([0, -0.059, -0.224], 0.077, Math.PI, 0, 4, 1.22);
  const centre: Point = [0, 0.255, -0.256];
  parts.oval(centre, [0.178, 0.178, 0.048], midnight, "gloss", 0, 24);
  circlet(parts, [0, centre[1], -0.286], 0.163, 0.02);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    inlay(
      parts.oval(
        [0.128 * Math.sin(a), centre[1] + 0.128 * Math.cos(a), -0.295],
        [0.008, 0.018, 0.008],
        i % 3 ? bright : ice,
        "gloss",
        -a,
        8,
      ),
      2.3,
    );
  }
  parts.oval(
    [0, centre[1], -0.331],
    [0.02, 0.02, 0.018],
    bright,
    "gold",
    0,
    10,
  );
  rig.dress(chest, parts);
  return [0.085, 0.123].map((length, i) => {
    const hand = rig.joint(chest, [0, centre[1], -0.31 - i * 0.011]);
    parts.cord(
      [
        [0, -0.03, 0],
        [0, length * 0.71, 0],
        [0, length, 0],
      ],
      [0.012, 0.014, 0.001],
      i ? bright : gold,
      "gold",
    );
    rig.dress(hand, parts);
    return hand;
  });
}

// Tiny weights near the waist keep the folds and their gold piping sewn
// together while the hem trails behind the body.
function drapery(rig: Puppet, chest: T.Bone) {
  const skirt = rig.joint(chest, [0, -0.135, 0]);
  const parts = new Parts();
  function pleat(a: number, t: number, extra = 0): Point {
    const ripple = Math.cos(9 * a);
    const width = 0.247 + 0.294 * t ** 1.47 + t * 0.047 * ripple + extra;
    return [
      width * Math.sin(a),
      -0.058 - 1.024 * t + 0.068 * ripple * t * t,
      0.097 * t * t + width * 0.723 * Math.cos(a),
    ];
  }
  const gown = parts.add(
    rings(23, 72, (a, i) => pleat(a, 1 - i / 22)),
    midnight,
    "wool",
  );
  const { color, uv } = gown.attributes;
  const pigment = new T.Color();
  const iris = new T.Color(plum);
  for (let i = 0; i < color.count; i++) {
    const shade = 0.5 + 0.5 * Math.cos(tau * uv.getX(i) * 9);
    pigment.setHex(midnight).lerp(iris, shade ** 2 * (1 - uv.getY(i)) * 0.78);
    color.setXYZ(i, pigment.r, pigment.g, pigment.b);
  }
  for (const hem of [0.914, 0.98]) {
    parts.add(
      rings(2, 72, (a, i) => pleat(a, hem - i * 0.018, 0.006)),
      gold,
      "gold",
    );
  }
  for (const side of sides) {
    const a = Math.PI + side * 0.51;
    const seam = Array.from({ length: 13 }, (_, i) => pleat(a, i / 13, 0.012));
    parts.cord(seam, [0.012, 0.026, 0.014], gold, "gold", 6, 16);
  }
  rig.dress(skirt, parts);
  const panels = sides.map((side) => {
    const tail = rig.joint(chest, [0, 0.414, 0.064]);
    function train(a: number, t: number, trim = 0): Point {
      const span = Math.sin(a);
      const width = (0.226 + 0.145 * t) * (1 - t ** 6) + trim;
      const wind = 0.054 * Math.sin(9 * t + 2.9 * span) * t;
      return [
        side * (0.163 + 0.838 * t ** 2.05) + width * span,
        -t * 1.476 + side * span * width * 0.172 + 0.21 * t ** 8,
        0.113 + 0.467 * t + Math.cos(a) * (0.082 + trim) + wind,
      ];
    }
    const panel = parts.add(
      rings(25, 36, (a, row) => train(a, 1 - row / 24)),
      plum,
      "wool",
    );
    const weights = new Float32Array(panel.attributes.uv.count);
    for (let i = 0; i < weights.length; i++) {
      weights[i] = T.MathUtils.smoothstep(
        1 - panel.attributes.uv.getY(i),
        0,
        0.85,
      );
    }
    rig.anchorTo(panel, tail, weights);
    // The hem decorations live entirely in the moving end of the train.
    panel.translate(0, 0.414, 0.064);
    rig.dress(chest, parts);
    parts.add(
      rings(2, 36, (a, i) => train(a, 0.864 - i * 0.027, 0.01)),
      gold,
      "gold",
    );
    parts.jewel(train(Math.PI, 0.731, 0.016), 0.088, Math.PI, 0.27, 8, 1.31);
    rig.dress(tail, parts);
    return { side, tail };
  });
  return { panels, skirt };
}

function sleeve(rig: Puppet, chest: T.Bone, side: number) {
  const shoulder = rig.joint(chest, [side * 0.36, 0.384, 0]);
  const elbow = rig.joint(shoulder, [0, -0.338, 0]);
  const hand = rig.joint(elbow, [0, -0.349, 0]);
  const parts = new Parts();
  parts.add(
    lathe([
      [-0.393, 0.014],
      [-0.338, 0.105],
      [-0.285, 0.137],
      [-0.179, 0.12],
      [-0.074, 0.147],
      [0.033, 0.113],
    ]),
    damson,
    "wool",
  );
  parts.add(
    lathe([
      [-0.092, 0.173],
      [-0.037, 0.194],
      [0.024, 0.178],
      [0.106, 0.117],
      [0.131, 0.021],
    ]),
    plum,
    "satin",
  );
  parts.add(
    lathe([
      [-0.105, 0.177],
      [-0.087, 0.19],
      [-0.067, 0.199],
    ]),
    gold,
    "gold",
  );
  parts.jewel([0, 0, -0.184], 0.074, Math.PI, 0, 8, 1.26);
  rig.dress(shoulder, parts);
  parts.add(
    lathe([
      [-0.331, 0.193],
      [-0.269, 0.174],
      [-0.109, 0.102],
      [0.009, 0.104],
      [0.055, 0.052],
    ]),
    plum,
    "wool",
  );
  parts.add(
    lathe([
      [-0.359, 0.193],
      [-0.34, 0.207],
      [-0.283, 0.19],
      [-0.272, 0.176],
    ]),
    gold,
    "gold",
  );
  parts.add(
    lathe([
      [-0.359, 0.001],
      [-0.359, 0.186],
    ]),
    midnight,
  );
  for (let i = 0; i < 8; i++) {
    parts.jewel(
      [
        Math.sin((i * tau) / 8) * 0.154,
        -0.204,
        Math.cos((i * tau) / 8) * 0.154,
      ],
      0.03,
      (i * tau) / 8,
      0.38,
      4,
      1.83,
    );
  }
  rig.dress(elbow, parts);
  parts.oval([0, -0.081, 0], [0.097, 0.127, 0.06], midnight, "satin", 0, 16);
  parts.oval([0, -0.047, 0], [0.09, 0.027, 0.071], bronze, "gold");
  const thumb = side * -0.099;
  parts.cord(
    [
      [0, -0.089, 0],
      [thumb, -0.112, -0.003],
      [thumb * 1.52, -0.179, -0.054],
    ],
    [0.049, 0.038, 0.011],
    gold,
    "gold",
  );
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * side * 0.041;
    const length = [0.272, 0.299, 0.277, 0.226][i];
    parts.cord(
      [
        [x, -0.121, 0],
        [1.41 * x, -0.177, -0.007],
        [x * 1.82, -length + 0.021, -0.044],
        [x * 1.9, -length, -0.097],
      ],
      [0.023, 0.021, 0.017, 0.003],
      bright,
      "gold",
      8,
      10,
    );
  }
  rig.dress(hand, parts);
  return { shoulder, elbow, hand, side };
}

// Thirteen independent markers unwind from the halo on the last hit.
function escapement(rig: Puppet, chest: T.Bone) {
  const parts = new Parts();
  const dial = rig.joint(chest, [0, 0.852, 0.398]);
  circlet(parts, [0, 0, 0], 0.509, 0.024, bronze);
  circlet(parts, [0, 0, -0.009], 0.487, 0.009, bright);
  rig.dress(dial, parts);
  return Array.from({ length: 13 }, (_, i) => {
    const a = (tau * i) / 13;
    const tooth = rig.joint(dial, [0, 0, 0]);
    parts.add(new T.BoxGeometry(0.081, 0.072, 0.047), gold, "gold");
    inlay(
      parts.oval([0, 0, -0.026], [0.017, 0.017, 0.014], ice, "gloss", 0, 8),
    );
    parts.jewel([0, 0.089, 0], 0.039, Math.PI, 0, 4, 1.47);
    rig.dress(tooth, parts);
    return { tooth, a };
  });
}

export function createBaron() {
  const root = new T.Group();
  root.name = "Барон Тишины";
  const rig = new Puppet();
  const chest = rig.joint(null, [0, 1.42, 0]);
  const { head, eyes } = mask(rig, chest);
  const [hours, minutes] = breastplate(rig, chest);
  const { panels, skirt } = drapery(rig, chest);
  const arms = sides.map((side) => sleeve(rig, chest, side));
  const markers = escapement(rig, chest);
  const mesh = rig.finish(rig.geometry());
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1.5, 0), 3.7);
  root.add(mesh);

  function update(
    time: number,
    charge: number,
    recoil: number,
    defeat: number,
  ) {
    mesh.visible = defeat < 1;
    if (!mesh.visible) {
      return;
    }
    const float = Math.sin(time * 2.39);
    const motion = Math.cos(time * 1.87);
    const lift = T.MathUtils.smootherstep(charge, 0, 1);
    const vanish = T.MathUtils.smootherstep(defeat, 0.16, 1);
    const spin = T.MathUtils.smoothstep(defeat, 0, 0.92);
    chest.position.set(
      0,
      1.42 + 0.053 * float + 0.087 * lift + 0.55 * spin,
      0.31 * recoil,
    );
    chest.rotation.set(
      0.27 * recoil - 0.089 * lift,
      spin * tau,
      -0.126 * recoil + motion * 0.015,
    );
    chest.scale.set(1 - vanish, 1 - vanish ** 3, 1 - vanish);
    head.rotation.set(
      0.026 * motion - 0.097 + 0.156 * lift + recoil * 0.13,
      0.068 * Math.sin(time * 0.744),
      0.041 * float + 0.189 * recoil,
    );
    const blink = Math.min(1, Math.abs((time % 4.5) - 3.4) * 14 + 0.066);
    eyes.scale.y = blink * (1 + 0.27 * lift);
    hours.rotation.z = -0.76 + time * 0.099;
    minutes.rotation.z =
      0.981 + (Math.floor(time * 3) * tau) / 12 + tau * charge;
    skirt.rotation.set(0.048 * motion, -0.092 * float, 0.047 * motion);
    for (const { side, tail } of panels) {
      tail.rotation.set(
        0.094 * Math.cos(time * 2.3 + side) - 0.25 * lift,
        side * (0.081 * motion - 0.073 * lift),
        side * (0.048 * float + 0.159 * lift),
      );
    }
    for (const { shoulder, elbow, hand, side } of arms) {
      const pulse = Math.sin(time * 1.93 + side);
      shoulder.rotation.set(
        0.072 + lift * 0.249,
        0,
        side * (0.562 + 0.055 * pulse - 0.131 * lift + recoil * 0.373),
      );
      elbow.rotation.set(
        0.738 + 1.062 * lift + 0.081 * pulse,
        0,
        -side * (0.08 + 0.39 * lift),
      );
      hand.rotation.set(
        0.153 + 0.17 * pulse + lift * 0.271,
        side * 0.253,
        side * 0.19,
      );
    }
    for (const { tooth, a } of markers) {
      const phase = a + time * 0.253 + lift * 1.324 + spin * tau;
      const radius = 0.531 + lift * 0.068 + spin * 1.81;
      tooth.position.set(
        radius * Math.sin(phase),
        radius * Math.cos(phase),
        0.33 * spin * Math.sin(a * 3),
      );
      tooth.rotation.set(0, spin * 3 * a, -phase);
    }
  }
  update(0, 0, 0, 0);
  return { root, update };
}
