import { Group } from "three";
import { bone, Parts, rings } from "../character/model";
import { brass, ink, plume, twilight, type Dyes } from "./plumage";

function beak(parts: Parts) {
  // Narrow the bill toward the tip and turn it down over the lower mandible.
  const bill = [
    [-0.156, -0.024, 0.145, 0.103],
    [-0.238, -0.02, 0.152, 0.111],
    [-0.306, -0.026, 0.126, 0.102],
    [-0.379, -0.036, 0.095, 0.081],
    [-0.421, -0.056, 0.062, 0.068],
    [-0.45, -0.096, 0.034, 0.049],
    [-0.463, -0.145, 0.016, 0.025],
    [-0.458, -0.186, 0.001, 0.001],
  ];
  const shape = rings(bill.length, 20, (a, row) => {
    const [z, y, width, height] = bill[row];
    const c = Math.cos(a);
    return [width * Math.sin(a), y + height * (c < 0 ? c * 0.4 : c), z];
  });
  parts.add(shape, 0xffb33e, "gloss");
  const colors = shape.getAttribute("color");
  for (let i = 0; i < colors.count; i++) {
    const row = Math.floor(i / 20);
    const shade = Math.min(1, (bill.length - row) * 0.29);
    colors.setXYZ(i, shade, 0.47 * shade * shade, 0.04);
  }
  parts.oval([0, -0.09, -0.248], [0.127, 0.065, 0.168], 0xc36a20);
  for (const side of [-1, 1]) {
    parts.cord(
      [
        [side * 0.145, -0.055, -0.213],
        [side * 0.124, -0.064, -0.305],
        [side * 0.083, -0.075, -0.376],
        [side * 0.047, -0.097, -0.408],
      ],
      [0.003, 0.009, 0.006, 0.002],
      0x692c30,
    );
    parts.oval(
      [side * 0.105, 0.028, -0.304],
      [0.014, 0.009, 0.028],
      0x72392a,
      "satin",
      -0.68 * side,
      10,
    );
  }
}

function diadem(parts: Parts) {
  for (const s of [-1, 1]) {
    parts.cord(
      [
        [0, 0.145, -0.278],
        [s * 0.106, 0.206, -0.2],
        [s * 0.198, 0.211, -0.119],
        [s * 0.246, 0.226, 0.013],
      ],
      0.014,
      brass,
      "gold",
    );
    parts.cord(
      [
        [0, 0.276, -0.119],
        [s * 0.085, 0.236, -0.167],
        [s * 0.157, 0.224, -0.159],
      ],
      0.009,
      brass,
      "gold",
    );
    for (let i = 0; i < 3; i++) {
      plume(
        parts,
        [s * (0.039 + i * 0.076), 0.211, -0.097],
        [s * (0.061 + i * 0.159), 0.539 - i * 0.099, 0.243 + i * 0.026],
        0.051,
        i === 1 ? twilight.accent : twilight.deep,
        [0, 0, -1],
        0.083,
        true,
        twilight.tip,
      );
    }
  }
  parts.jewel([0, 0.286, -0.138], 0.059, Math.PI, -0.83, 8, 1.21);
  parts.oval([0, 0.288, -0.168], [0.021, 0.024, 0.019], twilight.iris, "gloss");
}

function face(head: Group, dyes: Dyes) {
  const parts = new Parts();
  const eyes = new Parts();
  const blink = bone(head, [0, 0.031, 0]);
  parts.oval([0, 0, 0], [0.297, 0.282, 0.303], dyes.pearl, "satin", 0, 28);
  parts.oval(
    [0, -0.086, 0.011],
    [0.298, 0.219, 0.252],
    dyes.soft,
    "satin",
    0,
    20,
  );
  for (const side of [-1, 1]) {
    const x = side * 0.178;
    const turn = -side * 0.84;
    parts.oval([x, -0.059, -0.096], [0.115, 0.117, 0.139], dyes.pearl);
    parts.cord(
      [
        [x * 0.44, 0.116, -0.247],
        [x, 0.152, -0.183],
        [side * 0.26, 0.136, -0.061],
        [side * 0.315, 0.165, 0.061],
      ],
      [0.028, 0.053, 0.052, 0.003],
      dyes.cheek,
      "satin",
      9,
      12,
    );
    // Bright irises, dark upper lids and two offset corneal highlights.
    eyes.oval(
      [x * 1.036, 0.014, -0.196],
      [0.087, 0.095, 0.083],
      ink,
      "satin",
      turn * 0.28,
    );
    eyes.oval(
      [x * 1.013, -0.013, -0.216],
      [0.08, 0.078, 0.076],
      dyes.iris,
      "gloss",
      0,
      18,
    );
    eyes.oval(
      [x * 1.04, 0.003, -0.238],
      [0.065, 0.074, 0.061],
      0x100e23,
      "gloss",
      0,
      18,
    );
    eyes.oval(
      [x * 1.092, 0.041, -0.292],
      [0.019, 0.021, 0.015],
      0xffffff,
      "gloss",
      0,
      10,
    );
    eyes.oval(
      [x * 1.28, 0.014, -0.28],
      [0.009, 0.009, 0.008],
      0xfbfcff,
      "gloss",
      0,
      8,
    );
    for (let j = 0; j < 5; j++) {
      const t = j / 4;
      plume(
        parts,
        [side * 0.224, 0.041 - t * 0.169, -0.054],
        [side * (0.354 - 0.063 * t), 0.11 - t * 0.39, 0.26 - 0.09 * t],
        0.079,
        j % 2 ? dyes.soft : dyes.pearl,
        [side, 0, 0],
        0.032,
      );
    }
    plume(
      parts,
      [side * 0.116, 0.147, 0],
      [side * 0.329, 0.467, 0.189],
      0.093,
      dyes.deep,
      [0, 0, -1],
      0.057,
      true,
      dyes.tip,
    );
    plume(
      parts,
      [side * 0.112, 0.161, -0.03],
      [side * 0.301, 0.437, 0.156],
      0.058,
      dyes.light,
      [0, 0, -1],
      0.064,
    );
    plume(
      parts,
      [side * 0.074, 0.144, -0.194],
      [side * 0.266, 0.259, 0.259],
      0.099,
      dyes.pearl,
      [0, 1, 0],
      0.067,
    );
    parts.jewel([side * 0.224, 0.228, -0.006], 0.053, 2.45 * side, 0, 4);
  }
  for (let i = -2; i <= 2; i++) {
    const height = 0.4 - 0.045 * Math.abs(i);
    plume(
      parts,
      [i * 0.046, 0.194, -0.105],
      [i * 0.084, height, 0.38],
      0.071,
      i % 2 ? dyes.soft : dyes.accent,
      [0, 1, 0],
      0.055,
      true,
      dyes.tip,
    );
  }
  parts.jewel([0, 0.148, -0.267], 0.074, Math.PI, -0.57, 4, 1.15);
  parts.oval([0, 0.152, -0.281], [0.019, 0.023, 0.018], dyes.accent, "gloss");
  if (dyes === twilight) {
    diadem(parts);
  }
  beak(parts);
  parts.attach(head);
  eyes.attach(blink);
  return blink;
}

export function crown(body: Group, dyes: Dyes) {
  const neck = bone(body, [0, 1.31, -0.635]);
  const head = bone(neck, [0, 0.669, -0.304]);
  const blink = face(head, dyes);
  const down = new Parts();
  const layers = [
    [-0.284, 0.059, 0.261, 0.217],
    [-0.117, 0.015, 0.346, 0.362],
    [0.012, -0.036, 0.361, 0.345],
    [0.195, -0.109, 0.316, 0.291],
    [0.365, -0.177, 0.255, 0.238],
    [0.518, -0.232, 0.234, 0.211],
    [0.674, -0.244, 0.194, 0.172],
  ];
  down.add(
    rings(layers.length, 24, (a, row) => {
      const [y, z, width, depth] = layers[row];
      return [Math.sin(a) * width, y, z + Math.cos(a) * depth];
    }),
    dyes.soft,
  );
  for (let row = 0; row < 3; row++) {
    const count = 14 - 2 * row;
    for (let i = 0; i < count; i++) {
      const a = ((i + row * 0.5) * Math.PI * 2) / count;
      const back = Math.cos(a);
      const side = Math.sin(a);
      const r = 0.293 - 0.031 * row;
      const y = 0.24 + row * 0.152;
      const z = -0.118 - row * 0.065;
      const tone =
        back > 0.28 ? dyes.light : (i + row) % 3 ? dyes.throat : dyes.ruff;
      plume(
        down,
        [side * r, y, z + back * r],
        [
          side * (r + 0.134),
          y - 0.343 - 0.026 * (i % 2),
          z + 0.081 + back * (r + 0.115),
        ],
        0.126 - row * 0.01,
        tone,
        [side, 0, back],
        0.045,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    plume(
      down,
      [0, 0.594 - 0.399 * t, -0.09 + t * 0.184],
      [0, 0.64 - 0.532 * t, 0.189 + t * 0.312],
      0.115,
      i % 2 ? dyes.deep : dyes.accent,
      [0, 1, 0],
      0.066,
      true,
      dyes.tip,
    );
  }
  for (const side of [-1, 1]) {
    const strap = [
      [0, 0.012, -0.444],
      [side * 0.24, 0.092, -0.405],
      [side * 0.396, 0.162, -0.136],
      [side * 0.309, 0.203, 0.112],
    ] as [number, number, number][];
    down.cord(strap, 0.046, dyes.strap, "satin", 8, 14);
    down.cord(
      strap.map(([x, y, z]) => [x * 1.084, y - 0.03, z * 1.075]),
      0.013,
      brass,
      "gold",
    );
  }
  down.oval([0, 0.019, -0.461], [0.112, 0.128, 0.035], dyes.deep);
  down.jewel([0, 0.012, -0.502], 0.108, Math.PI, 0, 8, 1.11);
  down.attach(neck);
  return { neck, head, blink };
}
