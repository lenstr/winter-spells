import { Color, PlaneGeometry, TorusGeometry, type Bone } from "three";
import { blossom, brushedHair } from "../character/hairstyle";
import { mild } from "../character/wardrobe";
import { lathe, Parts, tau, type Point } from "../character/model";
import { gilt, ink, leather, linen, type Puppet } from "./rig";
import type { Pattern, Swatch, Tint } from "./palette";

function face(
  head: Parts<Swatch>,
  eyes: Parts<Swatch>,
  look: Pattern,
  stern: boolean,
  smile: Parts<Swatch>,
) {
  const { skin, hair, job } = look;
  const glasses = job === "librarian" || job === "astronomer";
  const child = job === "pupil" || job === "skater";
  head.oval([0, 0, 0], [0.284, 0.305, 0.276], "face", "satin", 0, 36);
  for (const s of [-1, 1]) {
    head.oval(
      [s * 0.27, -0.032, -0.015],
      [0.041, 0.065, 0.035],
      skin,
      "satin",
      0,
      10,
    );
    head.oval(
      [s * 0.283, -0.038, -0.043],
      [0.017, 0.035, 0.009],
      0xc47752,
      "satin",
      0,
      8,
    );
    if (job === "mentor" || job === "astronomer") {
      head.jewel([s * 0.288, -0.119, -0.051], 0.032, 0, 0, 4, 1.52);
    }
    const scale = child ? 1.02 : 0.96;
    function lens(
      x: number,
      y: number,
      d: number,
      r: number,
      h: number,
      tint: Tint,
    ) {
      eyes
        .oval(
          [x, y, -d],
          [r * scale, h * scale, r * 0.22],
          tint,
          "gloss",
          0,
          18,
        )
        .rotateY(-s * 0.39)
        .translate(s * 0.108, 0, -0.255);
    }
    const gaze = -s * 0.005;
    lens(0, 0, 0, 0.053, 0.056, 0xffefda);
    lens(gaze, 0.002, 0.006, 0.039, 0.05, ink);
    lens(gaze, -0.002, 0.01, 0.036, 0.043, look.eyes);
    lens(gaze, 0.004, 0.015, 0.024, 0.032, ink);
    lens(gaze - 0.011, 0.02, 0.02, 0.01, 0.01, 0xfffdf5);
    lens(gaze + 0.012, -0.014, 0.02, 0.004, 0.004, 0xfff1d2);
    eyes.cord(
      [
        [s * 0.056, 0.017, -0.269],
        [s * 0.108, 0.054 * scale, -0.257],
        [s * 0.166, 0.024, -0.225],
      ],
      [0.001, 0.008, 0.002],
      ink,
    );
    if (stern) {
      head.cord(
        [
          [s * 0.04, 0.021, -0.281],
          [s * 0.107, 0.063, -0.255],
          [s * 0.197, 0.091, -0.18],
        ],
        [0.013, 0.024, 0.003],
        ink,
      );
    } else {
      smile.cord(
        [
          [s * 0.055, 0.077, -0.266],
          [s * 0.105, 0.092, -0.245],
          [s * 0.169, 0.068, -0.217],
        ],
        [0.009, child ? 0.013 : 0.018, 0.002],
        hair,
      );
    }
    if (glasses) {
      head.add(
        new TorusGeometry(0.083, 0.007, 5, 24)
          .rotateY(-s * 0.23)
          .translate(s * 0.112, -0.025, -0.289),
        gilt,
      );
      head.cord(
        [
          [s * 0.19, -0.017, -0.269],
          [s * 0.243, -0.014, -0.19],
          [s * 0.28, 0.01, -0.01],
        ],
        0.006,
        leather,
      );
    }
    if (child || job === "mentor") {
      for (const [x, y] of [
        [0.134, -0.087],
        [0.172, -0.088],
        [0.151, -0.105],
      ]) {
        const d = 0.276 * Math.sqrt(1 - (x / 0.284) ** 2 - (y / 0.305) ** 2);
        head.oval(
          [s * x, y, -d],
          [0.006, 0.006, 0.005],
          0xc97547,
          "satin",
          0,
          6,
        );
      }
    }
  }
  if (glasses) {
    head.cord(
      [
        [-0.033, -0.015, -0.306],
        [0, -0.001, -0.307],
        [0.033, -0.015, -0.306],
      ],
      0.007,
      gilt,
    );
  }
  const nose = child ? 0.021 : 0.03;
  head.oval([0, -0.064, -0.268], [nose, nose * 0.91, nose], skin);
  const corner = stern ? -0.159 : -0.111;
  const lip = stern ? -0.123 : -0.14;
  smile.cord(
    [
      [-0.066, corner, stern ? -0.228 : -0.249],
      [0, lip, stern ? -0.255 : -0.246],
      [0.066, corner, stern ? -0.228 : -0.249],
    ],
    [0.002, 0.01, 0.002],
    0x862d2e,
  );
}

// The same strip makes the closed frown and the open mouth. Pin the
// corners and top edge to the face, letting the jaw draw the centre down.
function worriedMouth(rig: Puppet, face: Bone) {
  const jaw = rig.joint(face, [0, 0, 0]);
  const lips = new Parts<Swatch>();
  const surface = lips.add(new PlaneGeometry(1, 1, 24, 8), 0x752339);
  const { position, uv, color } = surface.attributes;
  const anchors = new Float32Array(position.count);
  const shade = new Color();
  const tongue = new Color(0xe07877);
  const rows = [
    0x8c322f, 0x682132, 0x4f1427, 0x521428, 0x58162b, 0x6d1a31, 0x812533,
    0x902d37, 0xa43f3d,
  ];
  for (let i = 0; i < position.count; i++) {
    const side = 1 - 2 * uv.getX(i);
    const down = 1 - uv.getY(i);
    const arch = 1 - side * side;
    const x = 0.069 * side;
    const y = -0.155 + 0.034 * arch + (0.5 - down) * 0.013 * Math.sqrt(arch);
    const depth = 0.276 * Math.sqrt(1 - (x / 0.284) ** 2 - (y / 0.305) ** 2);
    position.setXYZ(i, x, y, -depth - 0.0045);
    anchors[i] = 1 - down * arch;
    shade.setHex(rows[Math.round(down * 8)]);
    const blush = Math.max(0, 1 - 4 * side * side - 27 * (down - 0.73) ** 2);
    shade.lerp(tongue, blush);
    color.setXYZ(i, shade.r, shade.g, shade.b);
  }
  surface.computeVertexNormals();
  rig.anchorTo(surface, face, anchors);
  rig.dress(jaw, lips);
  return jaw;
}

function pupilExpression(rig: Puppet, head: Bone, smile: Parts<Swatch>) {
  const normal = rig.joint(head, [0, 0, 0]);
  rig.dress(normal, smile);
  const sad = rig.joint(head, [0, 0, 0]);
  const worried = new Parts<Swatch>();
  for (const side of [-1, 1]) {
    worried.cord(
      [
        [0.049 * side, 0.126, -0.253],
        [0.103 * side, 0.091, -0.25],
        [0.176 * side, 0.054, -0.216],
      ],
      [0.012, 0.016, 0.003],
      "hair",
    );
  }
  rig.dress(sad, worried);
  return { normal, sad, jaw: worriedMouth(rig, sad) };
}

function locks(head: Parts<Swatch>, look: Pattern) {
  const { job, hair } = look;
  const glint = "highlight";
  head.oval([0, 0.067, 0.064], [0.314, 0.3, 0.287], hair, "satin", 0, 18);
  const long = job === "astronomer" || job === "mentor";
  const curly = job === "astronomer" || job === "pupil";
  for (let i = 0; i <= 10; i++) {
    const angle = 3.92 * (i / 10 - 0.5);
    const length = (long ? 0.21 : 0.08) + 0.029 * Math.sin(i * 2.7);
    function curl(delta: number, r: number, y: number): Point {
      return [
        Math.sin(angle + delta) * r,
        y,
        Math.cos(angle + delta) * r + 0.045,
      ];
    }
    head.cord(
      [
        curl(-0.09, 0.238, 0.185),
        curl(0.05, 0.295, 0.038),
        curl(0.095, 0.284, -length),
        curl(-0.056, 0.215, -length - 0.05),
      ],
      [0.049, 0.082, curly ? 0.093 : 0.059, 0.005],
      i % 3 ? hair : glint,
      "satin",
      7,
      8,
    );
  }
  const fringe = job === "librarian" ? 0.34 : 0.23;
  for (const side of [-1, 1]) {
    head.cord(
      [
        [-0.03, fringe, -0.054],
        [side * 0.057, 0.205, -0.228],
        [side * 0.183, 0.139, -0.212],
        [side * 0.247, 0.032, -0.144],
      ],
      [0.011, 0.077, 0.059, 0.007],
      hair,
      "satin",
      8,
      10,
    );
    head.cord(
      [
        [side * 0.013, 0.224, -0.282],
        [side * 0.122, 0.171, -0.285],
        [side * 0.223, 0.115, -0.192],
      ],
      [0.004, 0.014, 0.002],
      glint,
    );
  }
  if (job === "astronomer" || job === "librarian") {
    const count = job === "astronomer" ? 12 : 7;
    for (let i = 0; i < count; i++) {
      const angle = (tau * i) / count;
      const radius = job === "astronomer" ? 0.237 : 0.154;
      head.oval(
        [
          Math.sin(angle) * radius,
          0.259 + 0.04 * Math.sin(i * 1.73),
          0.05 + Math.cos(angle) * radius,
        ],
        [0.102, 0.122, 0.11],
        i % 3 ? hair : glint,
        "satin",
        0,
        10,
      );
    }
    if (job === "astronomer") {
      head.oval([0, 0.377, 0.164], [0.199, 0.154, 0.183], hair);
      head.add(
        lathe(
          [
            [0.163, 0.325],
            [0.179, 0.332],
            [0.193, 0.329],
          ],
          24,
        ),
        gilt,
      );
      head.jewel([0, 0.183, -0.349], 0.083, 0, 0, 8, 1.29);
      for (const s of [-1, 1]) {
        head.jewel([s * 0.137, 0.18, -0.303], 0.033, 0, 0, 4, 1.52);
      }
    }
  }
  if (job === "warden" || job === "keeper" || job === "librarian") {
    const keeper = job === "keeper";
    for (const s of [-1, 1]) {
      head.cord(
        [
          [0, -0.095, -0.263],
          [s * 0.072, -0.112, -0.258],
          [s * 0.147, -0.11, -0.223],
          [s * 0.173, -0.084, -0.19],
        ],
        [0.012, keeper ? 0.043 : 0.03, 0.019, 0.002],
        hair,
      );
      if (keeper) {
        head.oval(
          [s * 0.18, -0.178, -0.082],
          [0.096, 0.136, 0.117],
          hair,
          "satin",
          -s * 0.34,
          10,
        );
      }
    }
    if (keeper || job === "warden") {
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.048;
        const length = keeper ? 0.41 : 0.332;
        head.cord(
          [
            [x, -0.159, -0.166],
            [x, -0.213, -0.21 + x * x * 3],
            [x * 0.81, -length + Math.abs(x * 0.56), -0.15],
          ],
          [0.035, 0.066, 0.006],
          i % 2 === 0 ? hair : glint,
          "satin",
          7,
          7,
        );
      }
    }
  }
}

function hat(p: Parts<Swatch>, look: Pattern) {
  const { job, coat, trim, scarf } = look;
  if (job === "librarian" || job === "astronomer") {
    return;
  }
  if (job === "mentor" || job === "warden") {
    const tilt = job === "mentor" ? -0.126 : 0.086;
    const crown = job === "mentor" ? 0.72 : 0.49;
    p.add(
      lathe(
        [
          [0.155, 0.25],
          [0.16, 0.47],
          [0.18, 0.49],
          [0.198, 0.475],
          [0.206, 0.335],
          [0.38, 0.25],
          [crown - 0.056, 0.092],
          [crown, 0.001],
        ],
        32,
      ).rotateZ(tilt),
      coat,
    );
    p.add(
      lathe(
        [
          [0.169, 0.483],
          [0.175, 0.492],
          [0.184, 0.49],
        ],
        32,
      ).rotateZ(tilt),
      gilt,
    );
    p.add(
      lathe(
        [
          [0.222, 0.336],
          [0.31, 0.3],
        ],
        32,
      ).rotateZ(tilt),
      scarf,
    );
    p.jewel([0.097, 0.259, -0.328], 0.076);
    const plume: Point[] = [
      [0.18, 0.25, -0.202],
      [0.25, 0.4, -0.17],
      [0.365, 0.475, -0.146],
      [0.467, 0.526, -0.08],
    ];
    p.cord(plume, [0.009, 0.052, 0.055, 0.002], linen, "satin", 8, 10);
    p.cord(
      plume.map(([x, y, z]): Point => [x, y, z - 0.043]),
      [0.005, 0.006, 0.002],
      gilt,
    );
    return;
  }
  const fur = job === "keeper" ? 0xb47347 : linen;
  const knit = job === "keeper" ? leather : scarf;
  p.add(
    lathe(
      [
        [0.1, 0.273],
        [0.143, 0.337],
        [0.227, 0.34],
        [0.332, 0.284],
        [0.404, 0.163],
        [0.431, 0.002],
      ],
      24,
    ),
    knit,
  );
  p.add(
    lathe(
      [
        [0.126, 0.325],
        [0.135, 0.358],
        [0.209, 0.356],
        [0.236, 0.313],
      ],
      24,
    ),
    fur,
  );
  p.add(
    lathe(
      [
        [0.157, 0.359],
        [0.177, 0.36],
      ],
      24,
    ),
    trim,
  );
  if (job === "keeper") {
    for (const side of [-1, 1]) {
      p.oval([side * 0.311, 0.035, 0.01], [0.061, 0.192, 0.142], fur);
    }
  } else {
    p.oval([0, 0.45, 0], [0.099, 0.093, 0.099], fur);
    p.jewel([0, 0.176, -0.366], 0.053);
  }
}

export function portrait(
  rig: Puppet,
  shoulders: Bone,
  look: Pattern,
  stern = false,
) {
  const head = rig.joint(shoulders, [0, 0.927, -0.017]);
  const eyes = rig.joint(head, [0, -0.016, 0]);
  const frame = new Parts<Swatch>();
  const gaze = new Parts<Swatch>();
  const smile = look.job === "pupil" && !stern ? new Parts<Swatch>() : frame;
  face(frame, gaze, look, stern, smile);
  const expression =
    smile !== frame ? pupilExpression(rig, head, smile) : undefined;
  locks(frame, look);
  rig.dress(head, frame);
  if (look.job !== "librarian" && look.job !== "astronomer") {
    if (!stern) {
      hat(frame, look);
      rig.dress(head, frame, ["winter"]);
    }
    const mentor = look.job === "mentor";
    const curls = look.job === "pupil" || look.job === "keeper";
    brushedHair(
      frame,
      { base: "hair", glint: "glint", sheen: "sheen", shade: "shade" },
      mentor ? "waves" : curls ? "curls" : "short",
    );
    if (mentor) {
      frame.oval([0, 0.301, 0.25], [0.173, 0.151, 0.161], look.hair);
      frame.jewel([-0.194, 0.219, -0.276], 0.083, -2.49, -0.3, 8, 1.3);
      frame.jewel([-0.072, 0.248, -0.317], 0.032, -2.85, -0.3, 4, 1.27);
    }
    rig.dress(head, frame, stern ? undefined : mild);
    if (!stern && (mentor || look.job === "pupil")) {
      blossom(frame, [0.29, 0.16, -0.181], 0.073, 0xffc7ce, 2.1);
      blossom(frame, [0.224, 0.24, -0.206], 0.047, 0xffe6cc, 2.28);
      rig.dress(head, frame, ["spring"]);
    }
  }
  rig.dress(eyes, gaze);
  const mouth = rig.joint(expression?.normal ?? head, [0, -0.129, -0.256]);
  const lips = new Parts<Swatch>();
  lips.oval([0, 0, 0], [0.051, 0.024, 0.008], 0x742336, "satin", 0, 16);
  lips.oval(
    [0, -0.011, -0.003],
    [0.027, 0.009, 0.007],
    0xd9756b,
    "satin",
    0,
    10,
  );
  lips.oval(
    [0, 0.015, -0.004],
    [0.031, 0.007, 0.006],
    0xffebcc,
    "satin",
    0,
    10,
  );
  rig.dress(mouth, lips);
  return { head, eyes, mouth, expression };
}
