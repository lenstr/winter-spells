import type { Group } from "three";
import { bone, lathe, Parts, rings, tau, type Point } from "./model";
import type { Outfit } from "./portrait";
import { mild, type Wardrobe } from "./wardrobe";

const gold = 0xffc15a;
const linen = 0xffedc9;

// The same clasp and embroidered emblem carry over to the winter cloak.
export function regalia(pattern: number) {
  const rays = [8, 5, 4, 10, 6, 12][pattern];
  return {
    rays,
    trim: pattern === 5 || pattern === 3 ? 0xbde9ff : gold,
    fastener:
      pattern === 1 || pattern === 4
        ? "rose"
        : pattern === 2 || pattern === 5
          ? "gem"
          : "star",
  };
}

function brooch(suit: Parts, palette: Outfit) {
  const { fastener, trim, rays } = regalia(palette.pattern);
  if (fastener === "rose") {
    for (let i = 0; i < 6; i++) {
      const angle = (i * tau) / 6;
      suit.oval(
        [Math.sin(angle) * 0.043, 0.974 + Math.cos(angle) * 0.043, -0.216],
        [0.021, 0.031, 0.016],
        palette.coat,
        "satin",
        -angle,
      );
    }
    suit.oval([0, 0.974, -0.225], [0.026, 0.027, 0.015], trim, "gold");
  } else if (fastener === "gem") {
    suit.oval([0, 0.965, -0.22], [0.044, 0.065, 0.015], trim, "gold");
    suit.oval([0, 0.965, -0.23], [0.034, 0.052, 0.018], palette.coat, "satin");
    suit.jewel([0, 0.968, -0.251], 0.022, Math.PI, 0, 4, 1.42);
  } else {
    suit.jewel([0, 0.974, -0.216], 0.048, Math.PI, 0, rays, 1.27);
  }
  if (palette.pattern !== 0) {
    for (const sign of [-1, 1]) {
      suit.cord(
        [
          [sign * 0.02, 0.928, -0.196],
          [sign * 0.106, 0.87, -0.175],
          [sign * 0.165, 0.895, -0.136],
          [sign * 0.212, 0.965, -0.105],
        ],
        0.0058,
        trim,
        "gold",
      );
      suit.jewel(
        [sign * 0.106, 0.846, -0.174],
        0.019,
        Math.PI - sign * 0.45,
        0,
        4,
        1.52,
      );
    }
  }
}

// A fitted shirt and a waistcoat stay with the torso. The pleated hem on
// the old cloak pivot can move independently during jumps and in the wind.
export function uniform(
  torso: Group,
  pivot: Group,
  palette: Outfit,
  variant: number,
  wardrobe: Wardrobe,
) {
  const boy = variant === 1;
  const suit = new Parts();
  suit.oval([0, 1.091, 0], [0.116, 0.12, 0.105], palette.skin);
  suit.add(
    lathe([
      [0.595, 0.221, 0.187],
      [0.728, 0.208, 0.175],
      [0.881, 0.216, 0.183],
      [0.967, 0.228, 0.179],
      [1.032, 0.223, 0.166],
      [1.065, 0.14, 0.118],
    ]),
    palette.coat,
  );
  suit.add(
    lathe([
      [0.666, 0.229, 0.196],
      [0.722, 0.22, 0.187],
    ]),
    palette.shade,
  );
  suit.add(
    lathe([
      [0.708, 0.222, 0.19],
      [0.718, 0.221, 0.189],
    ]),
    gold,
    "gold",
  );
  suit.add(
    lathe([
      [0.991, 0.236, 0.187],
      [1.021, 0.242, 0.194],
      [1.064, 0.193, 0.172],
      [1.092, 0.087],
    ]),
    linen,
  );
  for (const sign of [-1, 1]) {
    suit.oval(
      [sign * 0.079, 0.981, -0.164],
      [0.087, 0.063, 0.024],
      linen,
      "satin",
      sign * 0.52,
    );
    suit.cord(
      [
        [sign * 0.022, 0.695, -0.196],
        [sign * 0.026, 0.89, -0.184],
        [sign * 0.105, 1.013, -0.17],
      ],
      0.006,
      gold,
      "gold",
    );
    suit.oval(
      [sign * 0.059, 0.976, -0.196],
      [0.056, 0.037, 0.024],
      palette.scarf,
      "satin",
      sign * 0.22,
    );
    suit.cord(
      [
        [sign * 0.168, 0.93, 0.122],
        [sign * 0.126, 0.824, 0.156],
        [0, 0.756, 0.189],
      ],
      0.0048,
      gold,
      "gold",
    );
  }
  const { rays, trim } = regalia(palette.pattern);
  brooch(suit, palette);
  suit.jewel([0, 0.874, 0.19], 0.092, 0, 0, rays, 1.14);
  for (let i = 0; i < 3; i++) {
    suit.oval(
      [0, 0.759 + i * 0.064, -0.182],
      [0.016, 0.017, 0.012],
      gold,
      "gold",
      0,
      10,
    );
  }
  suit.attach(wardrobe.layer(torso, mild));
  const tail = bone(wardrobe.layer(pivot, mild), [0, -1.056, 0]);
  const hem = boy ? 0.538 : 0.399;
  function point(a: number, y: number, offset = 0): Point {
    const t = (0.672 - y) / (0.672 - hem);
    const r =
      0.217 + t * (boy ? 0.031 : 0.139 + 0.018 * Math.cos(16 * a)) + offset;
    return [
      Math.sin(a) * r,
      y + 0.009 * Math.cos(a * 8) * t,
      Math.cos(a) * r * 0.873 + t * 0.017,
    ];
  }
  function stripe(heights: number[], colour: number, offset: number) {
    suit.add(
      rings(heights.length, 96, (a, row) => point(a, heights[row], offset)),
      colour,
      colour === gold ? "gold" : "satin",
    );
  }
  stripe([hem, hem + 0.03, hem + 0.08, 0.623, 0.687], palette.coat, 0);
  stripe([hem, hem + 0.049], palette.shade, 0.003);
  stripe([hem + 0.012, hem + 0.022], gold, 0.005);
  stripe([hem + 0.048, hem + 0.053], trim, 0.005);
  suit.add(
    rings(3, 96, (a, row) => {
      const [x, y, z] = point(a, hem);
      const r = [0.001, 0.96, 1][row];
      return [x * r, y + (1 - r) * 0.075, z * r];
    }),
    palette.shade,
  );
  for (let k = 0; k < 16; k++) {
    const a = (k * tau) / 16;
    suit.jewel(point(a, hem + 0.084, 0.006), 0.019, a, -0.38, 4, 1.38);
  }
  suit.attach(tail);
  // A scalloped shoulder mantle in autumn, a shorter ivory one in spring.
  for (const season of ["autumn", "spring"] as const) {
    const mantle = bone(wardrobe.layer(pivot, [season]), [0, -1.056, 0]);
    const autumn = season === "autumn";
    function arc(a: number, t: number, raise = 0): Point {
      const rear = Math.max(0, Math.cos(a));
      const crest = rear ** 2;
      const trail =
        (autumn ? 0.47 : 0.235) + (palette.pattern === 3 ? 0.082 : 0);
      const scallop = palette.pattern === 1 ? 0.031 : 0.012;
      const y =
        1.058 - t * (0.131 + trail * crest + scallop * Math.cos(rays * a));
      const radius =
        0.16 + 0.179 * Math.sin(t * 1.63) + raise + 0.017 * t * Math.cos(8 * a);
      const depth = 0.142 + t * (0.095 + 0.121 * crest) + raise;
      return [Math.sin(a) * radius, y, Math.cos(a) * depth];
    }
    const rows = [1, 0.92, 0.75, 0.56, 0.44, 0.29, 0.16, 0];
    suit.add(
      rings(rows.length, 72, (a, row) => arc(a, rows[row])),
      autumn ? palette.coat : linen,
    );
    for (const border of [0.992, 0.919]) {
      const thread = Array.from({ length: 73 }, (_, i) =>
        arc((i * tau) / 72, border, 0.005),
      );
      suit.cord(
        thread,
        border === 0.992 ? 0.009 : 0.0044,
        autumn ? trim : palette.coat,
        autumn ? "gold" : "satin",
        5,
        108,
      );
    }
    suit.jewel(
      arc(0, 0.592, 0.017),
      autumn ? 0.116 : 0.076,
      0,
      -0.34,
      rays,
      1.24,
    );
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const a = sign * (0.46 + i * 0.227);
        suit.jewel(arc(a, 0.78, 0.011), 0.022, a, -0.44, 4, 1.31);
      }
    }
    suit.attach(mantle);
  }
}

export function schoolSleeves(
  shoulder: Group,
  elbow: Group,
  palette: Outfit,
  wardrobe: Wardrobe,
) {
  const p = new Parts();
  p.add(
    lathe(
      [
        [-0.198, 0.066],
        [-0.164, 0.09],
        [-0.127, 0.104],
        [-0.045, 0.107],
        [0.017, 0.091],
        [0.064, 0.057],
        [0.08, 0.001],
      ],
      18,
    ),
    linen,
  );
  p.add(
    lathe(
      [
        [-0.18, 0.088],
        [-0.147, 0.104],
      ],
      18,
    ),
    palette.coat,
  );
  p.add(
    lathe(
      [
        [-0.157, 0.102],
        [-0.151, 0.105],
      ],
      18,
    ),
    gold,
    "gold",
  );
  p.attach(wardrobe.layer(shoulder, mild));
  for (const summer of [false, true]) {
    p.add(
      lathe(
        [
          [-0.171, 0.043],
          [-0.101, 0.058],
          [-0.046, 0.06],
          [0.018, 0.071],
          [0.065, 0.041],
        ],
        16,
      ),
      summer ? palette.skin : linen,
    );
    p.add(
      lathe(
        [
          [-0.146, 0.057],
          [-0.119, 0.066],
        ],
        16,
      ),
      palette.shade,
    );
    p.add(
      lathe(
        [
          [-0.14, 0.06],
          [-0.133, 0.065],
        ],
        16,
      ),
      gold,
      "gold",
    );
    p.attach(wardrobe.layer(elbow, summer ? ["summer"] : ["autumn", "spring"]));
  }
}
