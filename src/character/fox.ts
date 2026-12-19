import { Group } from "three";
import { mild, type Wardrobe } from "./wardrobe";
import { bone, lathe, Parts, rings } from "./model";

const white = 0xfff4df;
const shaded = 0xe9c9b8;
const nose = 0x321f30;
const ruby = 0xc01830;
const gold = 0xffb53f;

function muzzle(parent: Group) {
  const head = bone(parent, [0, 0.376, -0.212]);
  const eyePivot = bone(head, [0, 0.029, 0]);
  const fur = new Parts();
  const eyes = new Parts();
  fur.oval([0, 0.01, 0], [0.151, 0.156, 0.143], white, "satin", 0, 24);
  fur.oval([0, -0.03, -0.126], [0.08, 0.058, 0.081], white);
  fur.oval([0, -0.004, -0.196], [0.026, 0.019, 0.022], nose, "gloss");
  fur.cord(
    [
      [0, -0.019, -0.204],
      [0, -0.039, -0.207],
    ],
    [0.003, 0.002],
    nose,
  );
  fur.cord(
    [
      [-0.043, -0.038, -0.191],
      [0, -0.042, -0.206],
      [0.043, -0.038, -0.191],
    ],
    [0.001, 0.003, 0.001],
    nose,
  );
  for (const side of [-1, 1]) {
    const ear = lathe(
      [
        [0.05, 0.075, 0.043],
        [0.11, 0.079, 0.049],
        [0.162, 0.062, 0.038],
        [0.247, 0.015, 0.009],
        [0.257, 0.001, 0.001],
      ],
      16,
    );
    const inside = lathe(
      [
        [0.091, 0.025, 0.009],
        [0.125, 0.051, 0.012],
        [0.152, 0.044, 0.012],
        [0.224, 0.003, 0.001],
      ],
      16,
    )
      .rotateX(0.275)
      .translate(0, 0, -0.076);
    fur.add(ear.rotateZ(-side * 0.49).translate(side * 0.047, 0, 0.019), white);
    fur.add(
      inside.rotateZ(-side * 0.49).translate(side * 0.047, 0, 0.019),
      0xf39183,
    );
    for (let tuft = 0; tuft < 3; tuft++) {
      const offset = tuft * 0.032;
      fur.cord(
        [
          [side * 0.071, 0.008 - offset, 0.016],
          [side * 0.127, 0.01 - offset, 0.01],
          [side * (0.193 - tuft * 0.011), 0.041 - 1.28 * offset, 0.048],
        ],
        [0.047, 0.037, 0.001],
        white,
      );
    }
    const x = side * 0.068;
    eyes.oval([x, 0, -0.124], [0.022, 0.032, 0.016], nose, "gloss");
    eyes.oval([x - 0.004, 0.009, -0.138], [0.006, 0.008, 0.005], 0xffffef);
    fur
      .oval([side * 0.09, -0.011, -0.11], [0.023, 0.009, 0.008], 0xf9b59c)
      .translate(-side * 0.09, 0.011, 0.11)
      .rotateY(-side * 0.7)
      .translate(side * 0.09, -0.011, -0.11);
  }
  fur.attach(head);
  eyes.attach(eyePivot);
  return { head, eyePivot };
}

function foxTail(parent: Group) {
  const pivot = bone(parent, [0, 0.226, 0.202]);
  const tail = new Parts();
  tail.cord(
    [
      [0, 0, 0],
      [0, -0.061, 0.109],
      [0, -0.057, 0.225],
      [0, 0.045, 0.342],
      [0.02, 0.163, 0.379],
      [0.026, 0.259, 0.35],
      [0, 0.312, 0.285],
    ],
    [0.043, 0.084, 0.122, 0.136, 0.113, 0.055, 0.001],
    white,
    "satin",
    16,
    24,
  );
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    const x = Math.sin(angle) * 0.116;
    const z = Math.cos(angle) * 0.113;
    tail.cord(
      [
        [x * 0.4, -0.034, 0.239 + z * 0.5],
        [x * 0.81, 0.061, 0.343 + z * 0.9],
        [x * 0.89, 0.142, 0.374 + z * 0.835],
        [x * 0.61 + 0.016, 0.244 + Math.sin(i) * 0.027, 0.33 + z * 0.69],
      ],
      [0.041, 0.05, 0.043, 0.003],
      white,
      "satin",
      8,
      11,
    );
  }
  tail.attach(pivot);
  return pivot;
}

export function foxRig(parent: Group, wardrobe: Wardrobe) {
  const body = new Parts();
  body.oval([0, 0.21, 0.018], [0.131, 0.128, 0.239], white, "satin", 0, 24);
  body.oval([0, 0.224, -0.126], [0.124, 0.159, 0.129], white);
  body.oval([0, 0.237, -0.282], [0.012, 0.022, 0.012], gold, "gold");
  body.jewel([0, 0.195, -0.285], 0.045, Math.PI, 0, 8, 1.2);
  body.attach(parent);
  body.oval([0, 0.29, -0.169], [0.144, 0.058, 0.131], ruby, "wool", 0, 20);
  body.add(
    rings(4, 24, (a, row) => {
      const radius = [0.117, 0.137, 0.133, 0.119][row]!;
      return [
        Math.sin(a) * radius,
        0.237 + row * 0.021 - Math.cos(a) * 0.022,
        Math.cos(a) * radius - 0.166,
      ];
    }),
    ruby,
    "wool",
  );
  for (const side of [-1, 1]) {
    body.cord(
      [
        [side * 0.069, 0.295, -0.091],
        [side * 0.123, 0.251, -0.019],
        [side * 0.144, 0.183, 0.115],
      ],
      [0.033, 0.029, 0.016],
      ruby,
      "wool",
    );
    body.oval(
      [side * 0.143, 0.182, 0.117],
      [0.024, 0.027, 0.024],
      gold,
      "gold",
    );
  }
  body.attach(wardrobe.layer(parent, ["winter"]));
  body.add(
    lathe(
      [
        [-0.014, 0.132],
        [0.014, 0.132],
      ],
      20,
    )
      .rotateX(0.39)
      .translate(0, 0.257, -0.154),
    ruby,
  );
  body.attach(wardrobe.layer(parent, mild));
  const legs: Group[] = [];
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const paw = new Parts();
      const shoulder = bone(parent, [side * 0.072, 0.184, end * 0.148]);
      paw.oval([0, -0.046, 0], [0.051, 0.109, 0.055], white);
      paw.oval([0, -0.123, 0], [0.034, 0.054, 0.031], shaded);
      paw.oval([0, -0.153, -0.018], [0.042, 0.032, 0.055], white);
      paw.attach(shoulder);
      legs.push(shoulder);
    }
  }
  return { ...muzzle(parent), tail: foxTail(parent), legs };
}
