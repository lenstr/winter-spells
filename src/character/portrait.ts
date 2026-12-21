import { Color, Group } from "three";
import { bone, Parts, rings, type Point } from "./model";
import { blossom, brushedHair } from "./hairstyle";
import { locks, robes, type Profile } from "./profile";
import { mild, type Wardrobe } from "./wardrobe";

const outfits = [
  {
    coat: 0x18546c,
    shade: 0x0e354e,
    scarf: 0xff8421,
    scarfShade: 0xbf4212,
    hair: 0x9d3e21,
    highlight: 0xce6532,
    skin: 0xffbc8e,
    cheeks: 0xf58a68,
    iris: 0x337363,
    curls: 12,
  },
  {
    coat: 0x176153,
    shade: 0x133846,
    scarf: 0xdc3046,
    scarfShade: 0x95162c,
    hair: 0x311626,
    highlight: 0x613134,
    skin: 0xc37850,
    cheeks: 0xb45a3d,
    iris: 0x794221,
    curls: 9,
  },
  {
    coat: 0x563796,
    shade: 0x382361,
    scarf: 0x4af1d5,
    scarfShade: 0x1eaaa7,
    hair: 0x4d2020,
    highlight: 0x8c4231,
    skin: 0xe9a46c,
    cheeks: 0xd27553,
    iris: 0x6a4624,
    curls: 14,
  },
];

const otherColours = [
  {
    coat: 0x813865,
    shade: 0x53203f,
    hair: 0x502e20,
    highlight: 0x986037,
    scarf: 0xffce56,
    scarfShade: 0xc57619,
    iris: 0x3385b4,
  },
  {
    coat: 0x323d88,
    shade: 0x241d57,
    hair: 0xa5561f,
    highlight: 0xe79148,
    scarf: 0x59d3ff,
    scarfShade: 0x1261ad,
    iris: 0x32877f,
  },
  {
    coat: 0x4c5899,
    shade: 0x232960,
    hair: 0x874621,
    highlight: 0xe5a463,
    scarf: 0xdb67be,
    scarfShade: 0xa9287e,
    iris: 0x179ba8,
  },
];
export function outfit(variant: number, second = false, profile?: Profile) {
  const base = outfits[variant] ?? outfits[0]!;
  const normal = second ? { ...base, ...otherColours[variant] } : base;
  if (!profile || profile.slot !== variant) {
    return { ...normal, pattern: 0 };
  }
  const [, coat, shade, scarf, scarfShade] = robes[profile.robe];
  const [, hair, highlight] = locks[profile.colour];
  return {
    ...normal,
    coat,
    shade,
    scarf,
    scarfShade,
    hair,
    highlight,
    pattern: profile.robe,
    curls: outfits[profile.style].curls,
  };
}

export type Outfit = ReturnType<typeof outfit>;

// The top curls over its own brim. Tilting each ring with the spine avoids
// flattening the fold where the cone changes direction.
function hat(parts: Parts, palette: Outfit, variant: number) {
  type Ring = [x: number, y: number, radius: number, lean: number];
  const crown: Ring[] = [
    [0, 0.178, 0.268, 0],
    [0, 0.161, 0.432, 0],
    [0, 0.165, 0.512, 0],
    [0, 0.173, 0.523, 0],
    [0, 0.186, 0.521, 0],
    [0, 0.193, 0.509, 0],
    [0, 0.19, 0.44, 0],
    [0, 0.196, 0.36, 0],
    [0, 0.213, 0.342, 0],
    [0, 0.3, 0.31, 0],
    [0.012, 0.33, 0.295, 0.07],
    [0.006, 0.364, 0.287, 0.13],
    [-0.007, 0.388, 0.292, 0.23],
    [-0.025, 0.447, 0.26, 0.4],
    [-0.065, 0.496, 0.216, 0.66],
    [-0.136, 0.571, 0.178, 1.05],
    [-0.216, 0.591, 0.143, 1.62],
    [-0.311, 0.546, 0.101, 2.18],
    [-0.364, 0.482, 0.089, 2.47],
    [-0.383, 0.421, 0.089, 2.67],
    [-0.423, 0.371, 0.061, 2.29],
    [-0.477, 0.337, 0.052, 1.97],
    [-0.536, 0.328, 0.033, 1.61],
    [-0.588, 0.342, 0.014, 1.21],
    [-0.615, 0.371, 0.001, 0.58],
  ];
  const slant = variant === 1 ? -0.07 : 0.105;
  function sample(angle: number, row: Ring): Point {
    const [x, y, radius, lean] = row;
    const wave =
      radius > 0.35 ? Math.sin(2 * angle + 1.75) * (radius - 0.35) * 0.145 : 0;
    const crease =
      y > 0.31
        ? 0.043 * Math.sin(angle * 5 + y * 14) +
          0.031 * Math.cos(angle * 3 + y * 29)
        : 0;
    const across = radius * Math.sin(angle) * (1 + crease);
    return [
      x + Math.cos(lean) * across,
      y + wave + Math.sin(lean) * across,
      Math.cos(angle) * radius * (1 + crease) + 0.012,
    ];
  }
  function hatLayers(
    rows: Ring[],
    tint: number,
    fabric: "wool" | "satin" | "gold",
  ) {
    const shape = rings(rows.length, 48, (angle, row) =>
      sample(angle, rows[row]!),
    );
    parts.add(shape.rotateZ(slant), tint, fabric);
  }

  // Cut the corners of the profile twice to keep the silhouette smooth.
  function soften(rows: Ring[]) {
    const result: Ring[] = [rows[0]!];
    for (let i = 1; i < rows.length; i++) {
      const current = rows[i]!;
      const previous = rows[i - 1]!;
      for (const t of [0.25, 0.75]) {
        result.push(
          current.map((v, k) => previous[k]! * (1 - t) + v * t) as Ring,
        );
      }
    }
    result.push(rows[rows.length - 1]!);
    return result;
  }
  const cone = soften(soften(crown.slice(9)));
  hatLayers([...crown.slice(0, 9), ...cone], palette.coat, "wool");
  hatLayers(
    [
      [0, 0.168, 0.522, 0],
      [0, 0.175, 0.525, 0],
      [0, 0.179, 0.524, 0],
    ],
    0xe6a348,
    "gold",
  );
  hatLayers(
    [
      [0, 0.206, 0.316, 0],
      [0, 0.216, 0.353, 0],
      [0, 0.25, 0.343, 0],
      [0, 0.304, 0.324, 0],
      [0, 0.309, 0.284, 0],
    ],
    0x743321,
    "satin",
  );
  for (const [y, radius] of [
    [0.223, 0.354],
    [0.294, 0.331],
  ] as const) {
    hatLayers(
      [
        [0, y, radius, 0],
        [0, y + 0.005, radius, 0],
      ],
      0xd38039,
      "gold",
    );
  }

  for (const angle of [0.53, 2.55]) {
    const starX = Math.sin(angle) * 0.351;
    const starY = 0.262;
    const starZ = Math.cos(angle) * 0.351 + 0.012;
    parts.jewel(
      [
        starX * Math.cos(slant) - starY * Math.sin(slant),
        starY * Math.cos(slant) + starX * Math.sin(slant),
        starZ,
      ],
      0.089,
      angle,
      -0.34,
      8,
    );
  }
  for (let stud = 0; stud < 9; stud++) {
    const angle = -2.91 + stud * 0.56;
    const x = 0.342 * Math.sin(angle);
    parts.oval(
      [x - slant * 0.26, 0.259 + x * slant, 0.342 * Math.cos(angle) + 0.012],
      [0.011, 0.011, 0.011],
      0xefab4a,
      "gold",
      0,
      8,
    );
  }
  if (variant === 2) {
    // A fan of kingfisher feathers, joined to the curved leather hatband.
    for (let i = 0; i < 5; i++) {
      const flare = 0.235 + i * 0.078;
      const tip = 0.698 - 0.032 * i - 0.006 * i * i;
      const quill: Point[] = [
        [0.256, 0.249, 0.176],
        [0.319 + i * 0.014, 0.368, 0.159],
        [flare * 0.9 + 0.052, 0.143 + tip * 0.674, 0.081],
        [flare, tip, 0.032],
      ];
      parts.cord(
        quill,
        [0.012, 0.034, 0.041, 0.002],
        i % 2 ? 0x397bb5 : 0x42c8d8,
        "satin",
        10,
        12,
      );
      parts.cord(
        quill.map(([x, y, z]) => [x, y, z + 0.034] as Point),
        [0.006, 0.004, 0],
        0xffeb9f,
        "gold",
      );
    }
    parts.jewel([0.284, 0.309, 0.207], 0.112, 0.998, -0.292, 8, 1.31);
    for (let j = 0; j < 20; j++) {
      const a = (j * 2 * Math.PI) / 20;
      const y = 0.263 + 0.038 * Math.sin(a);
      parts.oval(
        [0.344 * Math.sin(a) - 0.026, y, 0.342 * Math.cos(a) + 0.014],
        [0.019, 0.023, 0.019],
        0x40f9e3,
        "gloss",
        0,
        10,
      );
    }
  }
  if (variant === 1) {
    const plume: Point[] = [
      [0.211, 0.262, 0.23],
      [0.31, 0.395, 0.167],
      [0.398, 0.535, 0.107],
      [0.494, 0.575, 0.065],
    ];
    parts.cord(
      plume,
      [0.011, 0.035, 0.039, 0.001],
      palette.scarf,
      "wool",
      10,
      14,
    );
    parts.cord(
      plume.map(([x, y, z]) => [x, y, z + 0.028] as Point),
      [0.008, 0.005, 0.001],
      0xffcd6b,
      "gold",
    );
  }
}

function hair(parts: Parts, palette: Outfit, variant: number) {
  const boy = variant === 1;
  const curly = variant === 2;
  parts.oval(
    [0, 0.032, 0.064],
    [0.337, 0.28, 0.311],
    palette.hair,
    "satin",
    0,
    24,
  );

  for (let strand = 0; strand <= palette.curls; strand++) {
    const angle = 3.84 * (strand / palette.curls - 0.5);
    const length = (boy ? 0.097 : 0.208) + 0.032 * Math.cos(4 * strand);
    const twist = 0.115 * Math.sin(strand * 8.4) + 0.12;
    const width = curly ? 0.086 : 0.072 + 0.009 * Math.sin(angle * 13);
    function flow(delta: number, depth: number, y: number): Point {
      return [
        Math.sin(angle + delta) * depth,
        y,
        Math.cos(angle + delta) * depth + 0.04,
      ];
    }
    const curl = [
      flow(-twist, 0.251, 0.16),
      flow(0, 0.295, 0.065),
      flow(twist * 0.89, curly ? 0.364 : 0.335, -length * 0.43),
      flow(twist * 0.36, 0.331, -length * 0.78),
      flow(-0.047, 0.299, -length),
      flow(-0.148, 0.236, -length * 0.92),
    ];
    const tint = strand % 3 ? palette.hair : palette.highlight;
    parts.cord(
      curl,
      [0.051, width, width, width, 0.06, 0.008],
      tint,
      "satin",
      12,
      21,
    );
    const glint = curl.map(([x, y, z], i): Point => {
      const offset = i === 0 || i === 5 ? 0.04 : width;
      return [x + Math.sin(angle) * offset, y, z + Math.cos(angle) * offset];
    });
    parts.cord(
      glint,
      [0.001, 0.006, 0.009, 0.004, 0.001],
      palette.highlight,
      "satin",
      5,
      17,
    );
    for (const direction of [-1, 1]) {
      const light = glint.map(([x, y, z], i): Point => {
        const across = direction * 0.029 * Math.sin((i + 0.7) * 0.478);
        const inward = 0.0058 + direction * 0.0019;
        return [
          x + across * Math.cos(angle) - inward * Math.sin(angle),
          y,
          z - across * Math.sin(angle) - inward * Math.cos(angle),
        ];
      });
      const hue = direction === 1 ? palette.highlight : palette.hair;
      parts.cord(
        light,
        [0.001, 0.002, 0.0045, 0.002, 0.001],
        hue,
        "satin",
        4,
        12,
      );
    }
  }

  for (const side of [-1, 1]) {
    const endY = side === -1 ? 0.087 : 0.039;
    parts.cord(
      [
        [-0.026, 0.232, -0.169],
        [side * 0.064, 0.186, -0.254],
        [side * 0.195, 0.125, -0.229],
        [side * 0.258, endY, -0.141],
      ],
      [0.055, 0.075, 0.045, 0.005],
      palette.hair,
      "satin",
      10,
      12,
    );
    parts.cord(
      [
        [side * 0.034, 0.2, -0.287],
        [side * 0.14, 0.131, -0.294],
        [side * 0.255, endY + 0.044, -0.153],
      ],
      [0.01, 0.014, 0.002],
      palette.highlight,
    );
  }
}

function face(parts: Parts, parent: Group, palette: Outfit) {
  const skin = parts.oval(
    [0, 0, 0],
    [0.294, 0.292, 0.289],
    palette.skin,
    "satin",
    0,
    52,
  );
  const points = skin.getAttribute("position");
  const colors = skin.getAttribute("color");
  const blush = new Color(palette.cheeks);
  const base = new Color(palette.skin);
  const colour = new Color();
  for (let i = 0; i < points.count; i++) {
    if (points.getZ(i) > 0) {
      continue;
    }
    const dx = (Math.abs(points.getX(i)) - 0.151) / 0.066;
    const dy = (points.getY(i) + 0.085) / 0.044;
    colour.copy(base).lerp(blush, Math.exp(-dx * dx - dy * dy));
    colors.setXYZ(i, colour.r, colour.g, colour.b);
  }
  parts.oval([0, -0.065, -0.284], [0.022, 0.019, 0.019], palette.skin);
  const pivot = bone(parent, [0, -0.018, 0]);
  const eyes = new Parts();
  for (const side of [-1, 1]) {
    parts.oval(
      [side * 0.279, -0.03, -0.059],
      [0.045, 0.06, 0.039],
      palette.skin,
    );
    for (const [x, y] of [
      [0.141, -0.085],
      [0.174, -0.082],
      [0.157, -0.1],
    ] as const) {
      const depth = Math.sqrt(0.293 ** 2 - x ** 2 - y ** 2);
      parts.oval(
        [side * x, y, -depth],
        [0.005, 0.005, 0.004],
        0xc56449,
        "satin",
        0,
        8,
      );
    }

    function lens(
      x: number,
      y: number,
      depth: number,
      size: Point,
      colour: number,
    ) {
      const layer = eyes.oval([x, y, -depth], size, colour, "gloss");
      layer.rotateY(-side * 0.38).translate(side * 0.11, 0, -0.267);
    }
    const gaze = -side * 0.007;
    lens(0, 0, -0.004, [0.053, 0.056, 0.015], 0xffefda);
    lens(gaze, 0.002, 0.003, [0.039, 0.05, 0.011], 0x28131f);
    lens(gaze, -0.002, 0.008, [0.036, 0.043, 0.009], palette.iris);
    lens(gaze, 0.004, 0.013, [0.024, 0.032, 0.007], 0x190f1c);
    lens(gaze - 0.011, 0.02, 0.018, [0.01, 0.01, 0.004], 0xfffdf5);
    lens(gaze + 0.012, -0.014, 0.019, [0.004, 0.004, 0.003], 0xfff1d2);
    eyes.cord(
      [
        [side * 0.059, 0.018, -0.282],
        [side * 0.108, 0.053, -0.267],
        [side * 0.166, 0.024, -0.236],
      ],
      [0.001, 0.008, 0.002],
      0x3a1522,
    );
    parts.cord(
      [
        [side * 0.065, 0.07, -0.275],
        [side * 0.104, 0.083, -0.266],
        [side * 0.16, 0.074, -0.236],
      ],
      [0.007, 0.012, 0.002],
      palette.hair,
    );
  }
  parts.cord(
    [
      [-0.058, -0.114, -0.26],
      [-0.036, -0.132, -0.256],
      [0, -0.14, -0.254],
      [0.036, -0.131, -0.256],
      [0.058, -0.114, -0.26],
    ],
    [0.002, 0.008, 0.002],
    0x7d2827,
  );
  eyes.attach(pivot);
  return pivot;
}

function hairJewels(
  head: Group,
  palette: Outfit,
  variant: number,
  wardrobe: Wardrobe,
) {
  const brush = new Parts();
  const boy = variant === 1;
  brushedHair(
    brush,
    palette.hair,
    boy ? "short" : variant === 2 ? "curls" : "waves",
    1.076,
    true,
  );
  if (!boy) {
    // A gold star clasp on a narrow ribbon follows the curve of the hair.
    const ribbon: Point[] = [];
    for (let i = -10; i <= 10; i++) {
      const a = i * 0.213;
      const r = (variant === 2 ? 0.438 : 0.414) - 0.022 * Math.abs(a);
      ribbon.push([
        Math.sin(a) * r,
        0.136 - 0.18 * Math.cos(a),
        0.037 + Math.cos(a) * r,
      ]);
    }
    brush.cord(ribbon, 0.022, palette.coat, "satin", 8, 41);
    brush.cord(
      ribbon.map(([x, y, z]) => [x, y + 0.017, z]),
      0.0075,
      0xf6b64e,
      "gold",
      6,
      40,
    );
    brush.jewel(
      [0, -0.032, variant === 2 ? 0.5 : 0.477],
      0.083,
      0,
      0.06,
      8,
      1.08,
    );
  }
  brush.jewel([-0.296, 0.165, -0.208], 0.069, -2.14, -0.26, 8, 1.17);
  brush.attach(wardrobe.layer(head, mild));
  if (boy) {
    return;
  }
  const z = variant === 2 ? 0.44 : 0.414;
  for (const sign of [-1, 1]) {
    brush.oval(
      [sign * 0.09, -0.022, z],
      [0.092, 0.062, 0.044],
      palette.scarf,
      "satin",
      sign * 0.322,
    );
    brush.cord(
      [
        [sign * 0.014, -0.048, z],
        [sign * 0.119, -0.13, z - 0.017],
        [sign * 0.176, -0.186, z - 0.028],
      ],
      [0.014, 0.027, 0.002],
      palette.scarf,
    );
  }
  brush.attach(wardrobe.layer(head, ["autumn"]));
  for (const sign of [-1, 1]) {
    blossom(
      brush,
      [sign * 0.142, -0.019, z + 0.026],
      0.057,
      0xffd0db,
      sign * 0.41,
    );
    blossom(
      brush,
      [sign * 0.236, 0.008, z - 0.017],
      0.049,
      0xff99b2,
      sign * 0.55,
    );
    blossom(
      brush,
      [sign * 0.316, 0.056, z - 0.094],
      0.052,
      0xffe6d1,
      sign * 0.96,
    );
    blossom(brush, [sign * 0.355, 0.107, -0.091], 0.048, 0xffb6cc, sign * 1.98);
  }
  brush.attach(wardrobe.layer(head, ["spring"]));
}

export function portrait(
  parent: Group,
  variant: number,
  wardrobe: Wardrobe,
  second = false,
  profile?: Profile,
) {
  const head = bone(parent, [0, 1.393, -0.018]);
  const palette = outfit(variant, second, profile);
  const style = profile?.slot === variant ? profile.style : variant;
  const parts = new Parts();
  const eyes = face(parts, head, palette);
  hair(parts, palette, style);
  parts.attach(head);
  hat(parts, palette, variant);
  parts.attach(wardrobe.layer(head, ["winter"]));
  hairJewels(head, palette, style, wardrobe);
  return { head, eyes };
}
