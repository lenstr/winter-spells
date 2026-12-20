import { Color, Group } from "three";
import { Parts, tau, type Point } from "./character/model";
import type { House } from "./houses";

const brass = 0xffb345;
const copper = 0xbd5724;
const reed = [0x742f19, 0xb45b28, 0xe49543, 0xa4421b, 0xce7132];

function handle(parts: Parts, enamel: number, jewel: number) {
  parts.cord(
    [
      [0, 0.145, -1.12],
      [0, 0.164, -0.98],
      [0, 0.091, -0.55],
      [0, 0, -0.12],
      [0, 0, 0.21],
      [0, -0.051, 0.72],
    ],
    [0.062, 0.048, 0.041, 0.048, 0.05, 0.076],
    0x8e4220,
    "gloss",
    12,
    24,
  );
  // A wrapped hand grip follows the upward sweep of the ash shaft.
  for (let i = 0; i < 10; i++) {
    const z = -0.84 + i * 0.038;
    const y = 0.09 - (z + 0.55) * 0.19;
    const end = i === 0 || i === 9;
    parts.oval(
      [0, y, z],
      [0.056, 0.057, 0.032],
      end ? brass : enamel,
      end ? "gold" : "satin",
      0,
      8,
      4,
    );
  }
  parts.oval([0, 0.15, -1.12], [0.081, 0.081, 0.064], brass, "gold");
  parts.oval([0, 0.157, -1.189], [0.07, 0.07, 0.09], jewel, "gloss");
  parts.jewel([0, 0.226, -1.175], 0.073, 0, -Math.PI / 2);
  parts.oval([0, 0.02, 0.015], [0.136, 0.064, 0.25], enamel);
  for (const side of [-1, 1]) {
    parts.cord(
      [
        [0.08 * side, 0.024, -0.18],
        [0.134 * side, 0.021, 0.017],
        [0.078 * side, 0.018, 0.22],
      ],
      0.011,
      brass,
      "gold",
    );
  }
}

function bundle(parts: Parts, enamel: number, jewel: number) {
  // The binding stays narrow. Beyond it the overlapping twigs fan out,
  // then curl upward at different lengths so the tail reads from behind.
  parts.cord(
    [
      [0, -0.032, 0.51],
      [0, -0.06, 0.86],
      [0, -0.11, 1.14],
      [0, 0.014, 1.62],
    ],
    [0.062, 0.14, 0.181, 0.004],
    0x602212,
    "satin",
    12,
    14,
  );
  for (let i = 0; i < 21; i++) {
    const angle = (i * tau) / 21;
    const twist = (
      offset: number,
      radius: number,
      y: number,
      z: number,
    ): Point => [
      Math.cos(angle + offset) * radius,
      Math.sin(angle + offset) * radius * 0.82 + y,
      z,
    ];
    const length = 1.64 + 0.135 * Math.sin(i * 2.19);
    const path: Point[] = [
      twist(-0.2, 0.045, -0.048, 0.61),
      twist(-0.11, 0.104, -0.063, 0.84),
      twist(0, 0.184, -0.102, 1.14),
      twist(0.13, 0.145, -0.055, 1.39),
      twist(0.29, 0.123, 0.043, length),
    ];
    parts.cord(
      path,
      [0.024, 0.043, 0.066, 0.045, 0.002],
      reed[i % reed.length],
      "satin",
      5,
      9,
    );
    if (i % 3 === 1) {
      parts.cord(
        [
          twist(-0.12, 0.174, -0.086, 0.91),
          twist(0, 0.247, -0.102, 1.14),
          twist(0.14, 0.194, -0.055, 1.39),
          twist(0.29, 0.127, 0.043, length),
        ],
        [0.006, 0.013, 0.009, 0.001],
        brass,
        "gold",
      );
    }
  }
  parts.cord(
    [
      [0, -0.033, 0.55],
      [0, -0.055, 0.76],
      [0, -0.069, 0.87],
    ],
    [0.087, 0.143, 0.173],
    enamel,
    "satin",
    16,
    6,
  );
  for (const [z, r] of [
    [0.56, 0.1],
    [0.61, 0.116],
    [0.81, 0.173],
    [0.865, 0.189],
  ]) {
    const y = -0.037 - (z - 0.56) * 0.1;
    parts.cord(
      [
        [0, y, z - 0.017],
        [0, y, z],
        [0, y, z + 0.017],
      ],
      [r - 0.012, r, r - 0.003],
      brass,
      "gold",
      16,
      4,
    );
  }
  parts.oval([0, 0.085, 0.713], [0.077, 0.032, 0.078], copper, "gold");
  parts.jewel([0, 0.113, 0.713], 0.108, 0, -Math.PI / 2);
  parts.oval([0, 0.142, 0.713], [0.027, 0.018, 0.027], jewel, "gloss");
}

// Each cabinet holds the same model the wizard rides. Reuse its three
// geometry buffers, including between the two floors of a residence.
const designs = new Map<string, Group>();

export function createBroom(house?: House) {
  const key = house?.id ?? "school";
  let model = designs.get(key);
  if (!model) {
    const parts = new Parts();
    const enamel = new Color(house?.velvet ?? "#164769").getHex();
    const jewel = house?.tint ?? 0x71ecff;
    handle(parts, enamel, jewel);
    bundle(parts, enamel, jewel);
    model = new Group();
    model.name = "Лётная метла";
    parts.attach(model);
    designs.set(key, model);
  }
  return model.clone();
}
