// The grove's velvet-coated digger. The front paws fan out past the
// shoulders, with a much longer cutting edge than the hind feet.
import type { Beast } from "./forms";
import { ink, strands } from "./flesh";
import { blend, ease, mix } from "./sculpt";

const nap = strands(72);

export const mole: Beast = {
  name: "mole",
  cell: 0.009,
  soft: 0.012,
  fore: [
    [0.072, 0.14, -0.084],
    [0.13, 0.088, -0.052],
    [0.146, 0.039, -0.128],
    [0.15, 0.018, -0.157],
  ],
  hind: [
    [0.046, 0.127, 0.095],
    [0.073, 0.087, 0.046],
    [0.078, 0.036, 0.115],
    [0.082, 0.012, 0.086],
  ],
  foreGirth: [0.059, 0.04, 0.025, 0.024],
  hindGirth: [0.055, 0.039, 0.019, 0.015],
  paw: [0.024, 0.015, 0.032],
  shovel: [0.055, 0.024, 0.05],
  hips: [0, 0.136, 0.079],
  chest: [0, 0.156, -0.056],
  neck: [0, 0.169, -0.113],
  head: [0, 0.185, -0.144],
  ear: [0.093, 0.207, -0.15],
  trunk: (f) =>
    f
      .egg("hips", [0, 0.147, 0.067], [0.116, 0.117, 0.149], 0.066)
      .egg("chest", [0, 0.15, -0.055], [0.126, 0.122, 0.125], 0.043)
      .cone("neck", [0, 0.155, -0.079], [0, 0.17, -0.148], 0.096, 0.088, 0.035),
  skull: (f) => {
    f.egg("head", [0, 0.19, -0.182], [0.107, 0.096, 0.109], 0.033)
      .cone("head", [0, 0.171, -0.236], [0, 0.172, -0.328], 0.054, 0.028, 0.046)
      .pair((s) => {
        f.egg("head", [0.05 * s, 0.16, -0.224], [0.055, 0.048, 0.051], 0.018);
      });
  },
  tail: [
    [0, 0.128, 0.205],
    [0.006, 0.119, 0.247],
    [0.022, 0.14, 0.273],
    [0.041, 0.166, 0.273],
  ],
  tailGirth: (t) => mix(0.018, 0.007, t),
  eye: {
    at: [0.057, 0.208, -0.272],
    r: 0.021,
    iris: ["482138", "e2a353"],
    look: [0.45, 0.16, -1],
  },
  nose: {
    at: [0, 0.182, -0.352],
    size: [0.031, 0.021, 0.024],
    tint: "ff8995",
  },
  whisker: { long: 0.096, thick: 0.0014, tint: "fff4dd" },
  scarf: {
    at: [0, 0.156, -0.127],
    r: 0.106,
    thick: 0.027,
    tilt: -0.19,
    drop: 0.08,
  },
  claws: "fff0bc",
  coat: ({ at, normal, bone }) => {
    const [x, y, z] = at;
    const sheen = ease(-0.2, 1, normal[1]) * 0.76 + 0.17 * nap(at);
    let coat = blend("201d37", "5a6592", sheen);
    if (bone.endsWith("foot") || bone.startsWith("tail")) {
      return ink(blend("c06381", "ffa395", sheen));
    }
    if (bone === "head") {
      const muzzle = ease(-0.23, -0.31, z) * ease(0.209, 0.171, y);
      coat = blend(coat, "fce3c7", muzzle);
      const blaze = Math.abs(x) + Math.abs(y - 0.25) * 0.74;
      coat = blend(coat, "ffde93", ease(0.023, 0.01, blaze));
    }
    return ink(coat);
  },
  fluff: (_f, grow) => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        grow(
          "head",
          [s * 0.1, 0.181 - i * 0.008, -0.201],
          [s * 0.7, -0.5, 0.6],
          0.032,
          0.013,
        );
      }
      grow(
        "head",
        [s * 0.018, 0.282, -0.195],
        [s * 0.35, 0.6, 1],
        0.052,
        0.019,
      );
    }
  },
};
