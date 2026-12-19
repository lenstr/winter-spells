import {
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import { bone, Parts, lathe } from "./character/model";
import { Wardrobe, mild } from "./character/wardrobe";
import type { Season } from "./calendar";

const ginger = 0xe78537;
const stripe = 0x9f3c1b;
const cream = 0xffedc9;
const chestnut = 0x4c201f;
const teal = 0x08757f;
const iris = new MeshStandardMaterial({
  color: 0x38ddad,
  emissive: 0x12a789,
  emissiveIntensity: 0.65,
  roughness: 0.24,
});
const lens = new SphereGeometry(1, 18, 12);

function ear(head: Group, side: number) {
  const pivot = bone(head, [side * 0.095, 0.091, 0.008]);
  const fur = new Parts();
  fur.add(
    lathe(
      [
        [-0.052, 0.061, 0.035],
        [-0.005, 0.075, 0.046],
        [0.048, 0.059, 0.032],
        [0.115, 0.019, 0.013],
        [0.127, 0.008, 0.007],
        [0.13, 0.001, 0.001],
      ],
      16,
    ),
    stripe,
  );
  fur.add(
    lathe(
      [
        [-0.011, 0.04, 0.012],
        [0.021, 0.062, 0.014],
        [0.061, 0.041, 0.01],
        [0.111, 0.003, 0.002],
      ],
      16,
    )
      .rotateX(0.275)
      .translate(0, 0, -0.047),
    cream,
  );
  fur.add(
    lathe(
      [
        [0.005, 0.023, 0.01],
        [0.03, 0.047, 0.012],
        [0.072, 0.024, 0.011],
        [0.097, 0.002, 0.002],
      ],
      14,
    )
      .rotateX(0.315)
      .translate(0, 0, -0.058),
    0xed8d82,
  );
  fur.attach(pivot);
  pivot.rotation.y = -side * 0.19;
  return pivot;
}

function kittenFace(body: Group) {
  const head = bone(body, [0, 0.393, -0.187]);
  const lids = bone(head, [0, 0.003, 0]);
  const fur = new Parts();
  const eyes = new Parts();
  fur.oval([0, 0.006, 0], [0.174, 0.151, 0.147], ginger, "satin", 0, 28);
  fur.oval([0, -0.049, -0.028], [0.155, 0.103, 0.117], cream, "satin", 0, 22);
  fur.oval([0, -0.049, -0.115], [0.088, 0.07, 0.059], cream);
  fur.oval([0, -0.036, -0.181], [0.019, 0.012, 0.013], 0xb9565d, "gloss");
  fur.cord(
    [
      [0, -0.037, -0.189],
      [0, -0.055, -0.185],
    ],
    [0.003, 0.001],
    chestnut,
  );
  for (const side of [-1, 1]) {
    fur.oval([side * 0.032, -0.051, -0.147], [0.049, 0.034, 0.035], cream);
    fur.cord(
      [
        [0, -0.055, -0.185],
        [side * 0.017, -0.065, -0.182],
        [side * 0.041, -0.057, -0.182],
      ],
      [0.002, 0.003, 0.001],
      chestnut,
    );
    for (let i = 0; i < 3; i++) {
      const y = -0.039 - i * 0.01;
      fur.oval(
        [side * (0.051 + 0.006 * (i % 2)), y, -0.179],
        [0.0035, 0.0035, 0.003],
        stripe,
        "satin",
        0,
        8,
      );
      fur.cord(
        [
          [side * 0.055, y, -0.175],
          [side * 0.133, y + 0.012 - i * 0.009, -0.17],
          [side * (0.257 - i * 0.016), y + 0.024 - i * 0.018, -0.134],
        ],
        [0.0019, 0.00145, 0.0004],
        0xfff8d7,
        "satin",
        5,
        6,
      );
    }
    const x = side * 0.073;
    eyes.oval([x, 0, -0.126], [0.044, 0.047, 0.021], chestnut, "gloss", 0, 18);
    const gem = new Mesh(lens, iris);
    gem.position.set(x, -0.004, -0.134);
    gem.scale.set(0.038, 0.04, 0.023);
    lids.add(gem);
    eyes.oval(
      [x - side * 0.003, 0, -0.145],
      [0.024, 0.034, 0.014],
      0x160f25,
      "gloss",
      0,
      18,
    );
    eyes.oval(
      [x - 0.01, 0.014, -0.158],
      [0.009, 0.01, 0.005],
      0xfffffa,
      "satin",
      0,
      10,
    );
    eyes.oval(
      [x + 0.012, -0.011, -0.158],
      [0.004, 0.004, 0.004],
      0xffface,
      "satin",
      0,
      8,
    );
    fur.cord(
      [
        [side * 0.048, 0.059, -0.13],
        [side * 0.076, 0.072, -0.117],
        [side * 0.112, 0.055, -0.1],
      ],
      [0.002, 0.007, 0.001],
      stripe,
    );
    for (let i = 0; i < 2; i++) {
      const y = 0.019 - i * 0.037;
      fur.cord(
        [
          [side * 0.122, y, -0.102],
          [side * 0.165, y + 0.012, -0.048],
          [side * 0.157, y + 0.03, 0.051],
        ],
        [0.001, 0.013, 0.004],
        stripe,
      );
      fur.cord(
        [
          [side * 0.116, y - 0.056, 0],
          [side * 0.156, y - 0.049, -0.014],
          [side * 0.194, y - 0.034, 0.016],
        ],
        [0.038, 0.02, 0.001],
        i ? cream : ginger,
      );
    }
  }
  for (const s of [-1, 0, 1]) {
    fur.cord(
      [
        [s * 0.027, 0.06 + 0.012 * Math.abs(s), -0.134],
        [s * 0.052, 0.128, -0.068],
        [s * 0.066, 0.146 - Math.abs(s) * 0.013, 0.025],
        [s * 0.066, 0.111, 0.094],
        [s * 0.041, 0.039, 0.142],
      ],
      [0.001, 0.013, 0.018, 0.012, 0.001],
      stripe,
      "satin",
      7,
      16,
    );
  }
  fur.attach(head);
  eyes.attach(lids);
  return { head, lids, left: ear(head, -1), right: ear(head, 1) };
}

function tailRig(body: Group) {
  const base = bone(body, [0, 0.231, 0.193]);
  const tail = new Parts();
  const sides = 12;
  const steps = 48;
  const shape = tail.cord(
    [
      [0, 0, 0],
      [0.014, 0.037, 0.113],
      [0.054, 0.138, 0.162],
      [0.078, 0.277, 0.142],
      [0.05, 0.366, 0.094],
      [-0.018, 0.39, 0.064],
      [-0.068, 0.332, 0.085],
    ],
    [0.033, 0.057, 0.048, 0.041, 0.042, 0.039, 0.003],
    ginger,
    "satin",
    sides,
    steps,
  );
  // Colour consecutive rows of the continuous tail, including its white tip.
  const colours = shape.getAttribute("color");
  for (let i = 0; i < colours.count; i++) {
    const row = Math.floor(i / sides);
    if (row > 39) {
      colours.setXYZ(i, 1, 0.86, 0.61);
    } else if (row % 10 >= 6) {
      colours.setXYZ(i, 0.346, 0.047, 0.009);
    }
  }
  tail.attach(base);
  return base;
}

function torso(body: Group, wardrobe: Wardrobe) {
  const fur = new Parts();
  fur.oval([0, 0.217, 0.018], [0.137, 0.129, 0.231], ginger, "satin", 0, 22);
  fur.oval([0, 0.178, 0.005], [0.113, 0.092, 0.191], cream);
  fur.oval([0, 0.216, -0.139], [0.125, 0.138, 0.128], cream);
  for (const z of [-0.045, 0.036, 0.117]) {
    const radius = Math.sqrt(1 - ((z - 0.018) / 0.231) ** 2);
    fur.cord(
      [
        [-0.136 * radius, 0.2, z - 0.023],
        [-0.113 * radius, 0.217 + 0.07 * radius, z],
        [0, 0.217 + 0.124 * radius, z + 0.012],
        [0.113 * radius, 0.217 + 0.07 * radius, z],
        [0.136 * radius, 0.2, z - 0.023],
      ],
      [0.001, 0.015, 0.019, 0.015, 0.001],
      stripe,
      "satin",
      7,
      14,
    );
  }
  fur.attach(body);

  const charm = bone(body, [0, 0.235, -0.275]);
  fur.oval([0, -0.007, 0], [0.014, 0.026, 0.014], 0xffca63, "gold");
  fur.jewel([0, -0.046, -0.004], 0.057, Math.PI, 0, 8, 1.08);
  fur.oval([0, -0.046, -0.018], [0.014, 0.014, 0.009], 0x57ffcf, "gloss");
  fur.attach(charm);
  fur.add(
    lathe(
      [
        [-0.019, 0.132],
        [0, 0.137],
        [0.019, 0.132],
      ],
      24,
    )
      .rotateX(0.39)
      .translate(0, 0.275, -0.154),
    teal,
  );
  fur.attach(wardrobe.layer(body, mild));
  fur.oval([0, 0.272, -0.149], [0.15, 0.055, 0.151], teal, "wool", 0, 22);
  fur.cord(
    [
      [0.124, 0.27, -0.16],
      [0.136, 0.239, -0.062],
      [0.142, 0.189, 0.067],
    ],
    [0.043, 0.04, 0.025],
    teal,
    "wool",
  );
  fur.attach(wardrobe.layer(body, ["winter"]));
  return charm;
}

function paws(body: Group) {
  const legs = [];
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const thigh = bone(body, [side * 0.078, 0.183, end * 0.131]);
      const ankle = bone(thigh, [0, -0.095, 0]);
      const p = new Parts();
      p.oval([0, -0.024, 0], [0.053, 0.102, 0.055], ginger);
      p.attach(thigh);
      p.oval([0, -0.026, 0], [0.034, 0.045, 0.036], cream);
      p.oval([0, -0.058, -0.017], [0.043, 0.03, 0.054], cream);
      p.attach(ankle);
      legs.push({ thigh, ankle, diagonal: side * end });
    }
  }
  return legs;
}

export function createKitten() {
  const root = new Group();
  root.name = "Котёнок";
  const body = bone(root, [0, 0, 0]);
  const wardrobe = new Wardrobe();
  const charm = torso(body, wardrobe);
  const { head, lids, left, right } = kittenFace(body);
  const legs = paws(body);
  const tail = tailRig(body);
  let last = 0;
  let stride = 0;
  function update(time: number, run: number, paddling = 0) {
    const pace = Math.max(run, paddling * 0.65);
    const dt = MathUtils.clamp(time - last, 0, 0.1);
    last = time;
    stride += dt * (10.3 + pace * 10);
    const watch = Math.sin(time * 1.41);
    const swing = pace * Math.sin(stride);
    body.position.y =
      0.004 * Math.sin(4.4 * time) * (1 - pace) - 0.02 * swing * swing;
    head.rotation.set(
      0.17 + 0.055 * watch - 0.087 * run + 0.09 * paddling,
      0.266 * watch * (1 - pace),
      0.108 * Math.cos(1.98 * time),
    );
    lids.scale.y = Math.min(1, 0.055 + Math.abs((time % 4.17) - 2.61) * 14);
    left.rotation.z = 0.373 + 0.167 * Math.sin(time * 2.7) ** 18 + 0.084 * pace;
    right.rotation.z =
      -0.373 - 0.214 * Math.cos(time * 2.18) ** 18 - 0.084 * pace;
    charm.rotation.z = 0.087 * watch + 0.392 * swing;
    tail.rotation.set(
      0.04 + pace * 0.67 + 0.083 * Math.sin(time * 3.6),
      0.25 * Math.sin(time * 2.3),
      0.302 * Math.sin(time * 3.2),
    );
    for (const { thigh, ankle, diagonal } of legs) {
      const lift = Math.max(0, diagonal * Math.cos(stride)) * pace;
      thigh.rotation.x = diagonal * swing * 0.83 + 0.327 * lift;
      ankle.rotation.x = -0.914 * lift;
    }
  }
  update(0, 0);
  return {
    root,
    update,
    setSeason: (season: Season) => wardrobe.setSeason(season),
  };
}
