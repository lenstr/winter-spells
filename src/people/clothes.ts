import { BoxGeometry, TorusGeometry, type Bone } from "three";
import { lathe, Parts, rings, tau, type Point } from "../character/model";
import {
  gilt,
  ink,
  leather,
  linen,
  type Look,
  type Profession,
  type Puppet,
} from "./rig";

export function winterCoat(rig: Puppet, chest: Bone, look: Look) {
  const { job, coat, trim, scarf } = look;
  const long = job === "astronomer" || job === "mentor" || job === "warden";
  const broad = job === "keeper";
  const hem = long ? -0.371 : -0.171;
  const width = broad ? 0.075 : 0;
  const body = new Parts();
  function seam(a: number, y: number, offset = 0): Point {
    const t = Math.max(0, (0.28 - y) / (0.28 - hem));
    const r = 0.218 + width + t * (0.154 + 0.015 * Math.cos(a * 8)) + offset;
    return [
      Math.sin(a) * r,
      y - 0.012 * t * Math.cos(4 * a),
      Math.cos(a) * r * 0.89,
    ];
  }
  function stripe(heights: number[], value: number, offset: number) {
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
  rig.dress(chest, body);
}

function handheld(p: Parts, job: Profession) {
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
    p.add(
      lathe(
        [
          [-0.419, 0.116],
          [-0.208, 0.116],
        ],
        8,
      ),
      0xffbd4b,
    );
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
  } else if (job === "skater") {
    p.oval([0, 0.134, 0], [0.105, 0.108, 0.108], 0xf1fbff);
  }
}

export function arm(rig: Puppet, chest: Bone, look: Look, side: number) {
  const shoulder = rig.joint(chest, [
    side * (look.job === "keeper" ? 0.289 : 0.216),
    0.513,
    0,
  ]);
  const elbow = rig.joint(shoulder, [0, -0.234, 0]);
  const hand = rig.joint(elbow, [0, -0.203, 0]);
  const p = new Parts();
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
  rig.dress(shoulder, p);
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
  rig.dress(elbow, p);
  const mitt =
    look.job === "pupil" || look.job === "skater" ? look.scarf : look.skin;
  p.oval([0, 0, 0], [0.063, 0.073, 0.065], mitt, "satin", 0, 10);
  p.oval(
    [-side * 0.043, 0.008, -0.036],
    [0.031, 0.042, 0.033],
    mitt,
    "satin",
    0,
    8,
  );
  if (side === 1) {
    handheld(p, look.job);
  }
  rig.dress(hand, p);
  return { shoulder, elbow, hand, side };
}

export function leg(rig: Puppet, hips: Bone, look: Look, side: number) {
  const hip = rig.joint(hips, [side * 0.117, 0, 0]);
  const knee = rig.joint(hip, [0, -0.266, 0]);
  const p = new Parts();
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
  p.oval([0, -0.136, -0.077], [0.029, 0.019, 0.015], gilt, "satin", 0, 8);
  rig.dress(knee, p);
  return { hip, knee, side };
}
