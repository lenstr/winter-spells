import { BoxGeometry, TorusGeometry, type Bone } from "three";
import type { Pattern, Swatch, Tint } from "./palette";
import { mild } from "../character/wardrobe";
import { lathe, Parts, rings, tau, type Point } from "../character/model";
import { gilt, ink, leather, linen, type Profession, type Puppet } from "./rig";

export function uniform(rig: Puppet, chest: Bone, look: Pattern) {
  const { job, coat, trim, scarf } = look;
  const long = job === "astronomer" || job === "mentor" || job === "warden";
  const broad = job === "keeper";
  const hem = long ? -0.371 : -0.171;
  const width = broad ? 0.075 : 0;
  const body = new Parts<Swatch>();
  function seam(a: number, y: number, offset = 0): Point {
    const t = Math.max(0, (0.28 - y) / (0.28 - hem));
    const r = 0.218 + width + t * (0.154 + 0.015 * Math.cos(a * 8)) + offset;
    return [
      Math.sin(a) * r,
      y - 0.012 * t * Math.cos(4 * a),
      Math.cos(a) * r * 0.89,
    ];
  }
  function stripe(heights: number[], value: Tint, offset: number) {
    body.add(
      rings(heights.length, 40, (a, row) => seam(a, heights[row], offset)),
      value,
      value === gilt ? "gold" : "wool",
    );
  }
  stripe([hem, hem + 0.07, 0.07, 0.25, 0.51, 0.591], coat, 0);
  stripe([hem, hem + 0.069], trim, 0.003);
  stripe([hem + 0.047, hem + 0.059], gilt, 0.005);
  stripe([0.167, 0.231], broad ? leather : trim, 0.006);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    body.jewel(seam(a, hem + 0.109, 0.005), 0.024, a, -0.23, 4, 1.39);
  }
  for (const s of [-1, 1]) {
    const a = Math.PI + s * 0.131;
    body.cord(
      [
        seam(a, hem, 0.006),
        seam(a, 0.12, 0.006),
        seam(a, 0.29, 0.006),
        seam(a, 0.539, 0.006),
      ],
      0.008,
      gilt,
    );
  }
  for (let i = 0; i < 4; i++) {
    const size = i === 0 ? 0.034 : 0.018;
    body.oval(
      seam(Math.PI, 0.197 + i * 0.093, 0.013),
      [size, size, 0.017],
      gilt,
      "satin",
      0,
      8,
    );
  }
  body.oval([0, 0.52, 0], [0.278 + width, 0.113, 0.221 + width], coat);
  body.oval([0, 0.633, 0], [0.122, 0.213, 0.112], look.skin);
  rig.dress(chest, body);
  const border = broad ? linen : scarf;
  for (let i = 0; i < 2; i++) {
    body.add(
      lathe(
        [
          [-0.048, 0.196],
          [-0.034, 0.263],
          [0.018, 0.277],
          [0.049, 0.224],
          [0.051, 0.117],
        ],
        24,
      )
        .rotateZ(0.127 - i * 0.21)
        .translate(0, 0.591 + i * 0.065, 0),
      border,
      "wool",
    );
  }
  if (broad) {
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14;
      body.oval(
        [Math.sin(a) * 0.263, 0.561, Math.cos(a) * 0.227],
        [0.074, 0.077, 0.072],
        linen,
        "satin",
        0,
        8,
      );
    }
  } else {
    body.jewel([0, 0.522, -0.256], 0.073, 0, 0, 8, 1.16);
    for (const s of [-1, 1]) {
      const brooch: Point[] = [];
      for (let j = 0; j <= 6; j++) {
        const angle = Math.PI + s * (0.116 + 0.192 * j);
        const y = 0.51 - 0.11 * Math.sin(j * 0.51);
        brooch.push(seam(angle, y, 0.012));
        if (j > 0 && j < 6) {
          body.jewel(
            seam(angle, y - 0.022, 0.01),
            0.011 + 0.002 * (j % 2),
            angle,
            -0.1,
            4,
            1.58,
          );
        }
      }
      body.cord(brooch, 0.0039, gilt, "gold", 4, 12);
    }
  }
  if (job === "pupil" || job === "skater") {
    body.add(
      new BoxGeometry(0.117, 0.46, 0.041)
        .rotateZ(-0.233)
        .translate(-0.126, 0.414, 0.243),
      scarf,
    );
    for (let i = 0; i < 2; i++) {
      body.add(
        new BoxGeometry(0.119, 0.017, 0.045)
          .rotateZ(-0.233)
          .translate(-0.163 + i * 0.008, 0.246 + i * 0.032, 0.243),
        linen,
      );
    }
  } else {
    body.jewel(seam(0, 0.348, 0.019), 0.113, 0, 0, 8, 1.193);
  }
  rig.dress(chest, body, ["winter"]);

  // A small linen collar and a ribbon tie replace the muffler.
  body.add(
    lathe(
      [
        [0.544, 0.273 + width, 0.224 + width],
        [0.589, 0.238 + width, 0.196 + width],
        [0.63, 0.117, 0.108],
      ],
      24,
    ),
    linen,
  );
  for (const sign of [-1, 1]) {
    body.oval(
      [sign * 0.079, 0.532, -0.212 - width],
      [0.084, 0.054, 0.025],
      linen,
      "satin",
      sign * 0.43,
    );
    body.oval(
      [sign * 0.058, 0.529, -0.239 - width],
      [0.059, 0.046, 0.024],
      scarf,
      "satin",
      sign * 0.28,
    );
    body.cord(
      [
        [sign * 0.043, 0.514, -0.238 - width],
        [sign * 0.055, 0.451, -0.21 - width],
        [sign * 0.102, 0.391, -0.192 - width],
      ],
      [0.018, 0.024, 0.004],
      scarf,
    );
  }
  body.jewel([0, 0.534, -0.268 - width], 0.057, Math.PI, 0, 8, 1.08);
  body.jewel(seam(0, 0.391, 0.017), 0.09, 0, 0, 8, 1.217);
  rig.dress(chest, body, mild);
  for (const season of ["autumn", "spring"] as const) {
    const autumn = season === "autumn";
    const low = autumn ? 0.364 : 0.439;
    const capelet = autumn ? trim : linen;
    function edge(a: number, t: number): Point {
      const drape = t * Math.pow((Math.cos(a) + 1) / 2, 3);
      const r = 0.16 + width + t * (0.161 + 0.013 * Math.cos(a * 6));
      return [
        Math.sin(a) * r,
        0.618 + t * (low - 0.618) - drape * 0.066,
        Math.cos(a) * r * 0.83,
      ];
    }
    body.add(
      rings(4, 32, (a, row) => edge(a, 1 - row / 3)),
      capelet,
    );
    const piping = Array.from({ length: 33 }, (_, i) =>
      edge((i * tau) / 32, 1),
    );
    body.cord(piping, 0.009, autumn ? gilt : scarf, "satin", 5, 40);
    body.jewel([0, 0.463, -0.226 - width], 0.061, Math.PI, 0.394, 8, 1.2);
    rig.dress(chest, body, [season]);
  }
}

function handheld(p: Parts<Swatch>, job: Profession) {
  if (job === "mentor") {
    p.add(
      lathe(
        [
          [-0.52, 0.001],
          [-0.38, 0.017],
          [0.393, 0.019],
          [0.427, 0.044],
          [0.482, 0.01],
        ],
        10,
      ),
      leather,
    );
    for (const y of [-0.101, 0.104, 0.337, 0.419]) {
      p.add(
        lathe(
          [
            [-0.016, 0.017],
            [0, 0.034],
            [0.016, 0.017],
          ],
          10,
        ).translate(0, y, 0),
        gilt,
      );
    }
    p.add(new TorusGeometry(0.125, 0.013, 6, 24).translate(0, 0.549, 0), gilt);
    p.jewel([0, 0.549, 0], 0.099);
  } else if (job === "keeper") {
    p.add(
      new TorusGeometry(0.103, 0.012, 5, 16).translate(0, -0.084, 0),
      leather,
    );
    p.add(
      lathe(
        [
          [-0.468, 0.064],
          [-0.463, 0.143],
          [-0.42, 0.149],
          [-0.415, 0.111],
          [-0.21, 0.112],
          [-0.203, 0.153],
          [-0.155, 0.084],
          [-0.135, 0.022],
        ],
        8,
      ),
      leather,
    );
    const glass = p.add(
      lathe(
        [
          [-0.419, 0.116],
          [-0.208, 0.116],
        ],
        8,
      ),
      0xffbd4b,
    );
    glass.userData.lanternGlass = true;
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      p.add(
        lathe(
          [
            [-0.425, 0.009],
            [-0.199, 0.009],
          ],
          6,
        ).translate(Math.sin(a) * 0.115, 0, Math.cos(a) * 0.115),
        gilt,
      );
    }
  } else if (job === "librarian") {
    for (let i = 0; i < 2; i++) {
      const y = 0.083 + i * 0.086;
      const title = i === 0 ? 0x28586d : 0x8e203e;
      for (const s of [-1, 1]) {
        p.add(
          new BoxGeometry(0.313, 0.011, 0.223)
            .rotateY(0.16 * i)
            .translate(0, y + 0.034 * s, 0),
          title,
        );
      }
      p.add(
        new BoxGeometry(0.291, 0.057, 0.211)
          .rotateY(0.16 * i)
          .translate(0, y, 0),
        linen,
      );
      p.add(new BoxGeometry(0.018, 0.082, 0.223).translate(0.148, y, 0), title);
    }
  } else if (job === "astronomer") {
    p.oval([0, 0.245, 0], [0.117, 0.117, 0.117], 0x508adc, "satin", 0, 16);
    p.add(
      new TorusGeometry(0.159, 0.015, 6, 28)
        .rotateX(1.235)
        .rotateZ(0.41)
        .translate(0, 0.243, 0),
      gilt,
    );
    p.oval([-0.178, 0.348, 0], [0.032, 0.032, 0.032], linen, "satin", 0, 8);
  } else if (job === "warden") {
    p.add(
      lathe(
        [
          [-0.14, 0.021],
          [0.099, 0.021],
          [0.12, 0.001],
        ],
        10,
      ),
      leather,
    );
    p.add(
      lathe(
        [
          [-0.344, 0.141],
          [-0.325, 0.151],
          [-0.304, 0.127],
          [-0.152, 0.093],
          [-0.124, 0.054],
          [-0.109, 0.021],
        ],
        18,
      ),
      gilt,
    );
    p.oval([0, -0.35, 0], [0.042, 0.038, 0.041], leather);
    p.jewel([0, -0.226, -0.109], 0.052);
  }
}

function fireflyLantern(rig: Puppet, hand: Bone) {
  const prop = new Parts<Swatch>();
  prop.oval([0, 0.134, 0], [0.105, 0.108, 0.108], 0xf1fbff);
  rig.dress(hand, prop, ["winter"]);

  const glass = prop.oval(
    [0, 0.154, 0],
    [0.099, 0.105, 0.099],
    0x41bdbd,
    "gloss",
    0,
    16,
  );
  glass.userData.lanternGlass = true;
  prop.add(
    lathe(
      [
        [0.045, 0.069],
        [0.067, 0.094],
        [0.091, 0.081],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  prop.add(
    lathe(
      [
        [0.217, 0.092],
        [0.235, 0.104],
        [0.275, 0.039],
        [0.288, 0.007],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    const x = Math.sin(a);
    const z = Math.cos(a);
    prop.cord(
      [
        [0.068 * x, 0.072, 0.068 * z],
        [0.1 * x, 0.161, 0.1 * z],
        [0.069 * x, 0.234, 0.069 * z],
      ],
      0.005,
      gilt,
      "gold",
      5,
      6,
    );
    prop.jewel(
      [0.102 * Math.sin(a + tau / 12), 0.155, 0.102 * Math.cos(a + tau / 12)],
      0.033,
      a + tau / 12,
      0,
      4,
      1.3,
    );
  }
  rig.dress(hand, prop, mild);
}

export function arm(rig: Puppet, chest: Bone, look: Pattern, side: number) {
  const shoulder = rig.joint(chest, [
    side * (look.job === "keeper" ? 0.289 : 0.216),
    0.513,
    0,
  ]);
  const elbow = rig.joint(shoulder, [0, -0.234, 0]);
  const hand = rig.joint(elbow, [0, -0.203, 0]);
  const p = new Parts<Swatch>();
  p.add(
    lathe(
      [
        [-0.26, 0.042],
        [-0.237, 0.109],
        [-0.168, 0.108],
        [-0.086, 0.114],
        [0.013, 0.107],
        [0.082, 0.066],
        [0.1, 0.001],
      ],
      16,
    ),
    look.coat,
  );
  p.add(
    lathe(
      [
        [-0.232, 0.11],
        [-0.216, 0.111],
      ],
      16,
    ),
    gilt,
  );
  rig.dress(shoulder, p, ["autumn", "winter"]);
  p.add(
    lathe(
      [
        [-0.229, 0.062],
        [-0.191, 0.089],
        [-0.123, 0.117],
        [-0.012, 0.109],
        [0.062, 0.083],
        [0.103, 0.008],
      ],
      16,
    ),
    linen,
  );
  p.add(
    lathe(
      [
        [-0.215, 0.085],
        [-0.182, 0.101],
      ],
      16,
    ),
    look.coat,
  );
  rig.dress(shoulder, p, ["spring", "summer"]);
  p.add(
    lathe(
      [
        [-0.176, 0.054],
        [-0.143, 0.086],
        [-0.067, 0.089],
        [0, 0.094],
        [0.052, 0.029],
      ],
      14,
    ),
    look.trim,
  );
  p.add(
    lathe(
      [
        [-0.176, 0.056],
        [-0.165, 0.086],
        [-0.13, 0.09],
        [-0.107, 0.078],
      ],
      14,
    ),
    linen,
  );
  rig.dress(elbow, p, ["autumn", "winter", "spring"]);
  p.add(
    lathe(
      [
        [-0.19, 0.046],
        [-0.095, 0.061],
        [0.009, 0.076],
        [0.044, 0.034],
      ],
      14,
    ),
    look.skin,
  );
  p.add(
    lathe(
      [
        [-0.15, 0.061],
        [-0.137, 0.064],
      ],
      12,
    ),
    gilt,
    "gold",
  );
  rig.dress(elbow, p, ["summer"]);
  if (look.job === "pupil" || look.job === "skater") {
    p.oval([0, 0, 0], [0.068, 0.079, 0.07], look.scarf, "satin", 0, 10);
    p.oval(
      [-side * 0.043, 0.008, -0.036],
      [0.034, 0.048, 0.038],
      look.scarf,
      "satin",
      0,
      8,
    );
    rig.dress(hand, p, ["winter"]);
  }
  p.oval([0, 0, 0], [0.063, 0.073, 0.065], look.skin, "satin", 0, 10);
  p.oval(
    [-side * 0.043, 0.008, -0.036],
    [0.031, 0.042, 0.033],
    look.skin,
    "satin",
    0,
    8,
  );
  let prop: Bone | undefined;
  if (side === 1 && look.job === "skater") {
    prop = rig.joint(hand, [0, 0, 0]);
    fireflyLantern(rig, prop);
  } else if (side === 1) {
    handheld(p, look.job);
  }
  rig.dress(hand, p);
  return { shoulder, elbow, hand, side, prop };
}

export function leg(rig: Puppet, hips: Bone, look: Pattern, side: number) {
  const hip = rig.joint(hips, [side * 0.117, 0, 0]);
  const knee = rig.joint(hip, [0, -0.266, 0]);
  const p = new Parts<Swatch>();
  p.add(
    lathe(
      [
        [-0.319, 0.06],
        [-0.263, 0.088],
        [-0.099, 0.109],
        [0.023, 0.101],
      ],
      12,
    ),
    look.trim,
  );
  rig.dress(hip, p);
  p.add(
    lathe(
      [
        [-0.216, 0.078],
        [-0.18, 0.084],
        [-0.102, 0.077],
        [-0.032, 0.09],
        [0.019, 0.081],
      ],
      14,
    ),
    leather,
  );
  p.add(
    lathe(
      [
        [-0.066, 0.081],
        [-0.057, 0.097],
        [0.003, 0.096],
        [0.014, 0.085],
      ],
      14,
    ),
    linen,
  );
  rig.dress(knee, p, ["winter"]);
  p.add(
    lathe(
      [
        [-0.21, 0.078],
        [-0.055, 0.072],
        [0.019, 0.081],
      ],
      14,
    ),
    linen,
  );
  p.add(
    lathe(
      [
        [-0.074, 0.077],
        [-0.055, 0.076],
      ],
      14,
    ),
    look.trim,
  );
  rig.dress(knee, p, mild);
  p.add(
    lathe(
      [
        [-0.307, 0.003],
        [-0.305, 0.098, 0.155],
        [-0.277, 0.104, 0.156],
        [-0.251, 0.092, 0.147],
      ],
      16,
    ).translate(0, 0, -0.044),
    ink,
  );
  p.oval([0, -0.23, -0.043], [0.105, 0.075, 0.156], leather, "satin", 0, 12);
  p.oval([0, -0.168, -0.077], [0.029, 0.019, 0.015], gilt, "satin", 0, 8);
  rig.dress(knee, p);
  return { hip, knee, side };
}
