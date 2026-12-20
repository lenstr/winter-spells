import * as T from "three";
import { lightSprite } from "../art";
import { Parts, lathe, type Point } from "../character/model";
import { gilt, leather, linen, type Puppet } from "../people/rig";
import type { Colours } from "./centaurBody";

function stars(parts: Parts, look: Colours) {
  parts.oval([0, 0, 0], [0.099, 0.099, 0.099], look.glow, "gloss");
  for (let i = 0; i < 3; i++) {
    parts.add(
      new T.TorusGeometry(0.183 + i * 0.026, 0.011, 5, 24)
        .rotateX(i * 0.93)
        .rotateY(0.34 + i * 0.85),
      gilt,
      "gold",
    );
  }
  for (const s of [-1, 1]) {
    parts.jewel([s * 0.186, 0.072, 0], 0.093, 0, 0, 4);
  }
  parts.jewel([0, 0.238, 0], 0.069, 0, 0, 4);
}

function bow(parts: Parts, look: Colours) {
  const upper: Point[] = [
    [0, -0.742, 0.112],
    [0, -0.568, -0.029],
    [0, -0.278, -0.122],
    [0, 0, 0],
    [0, 0.278, -0.122],
    [0, 0.568, -0.029],
    [0, 0.742, 0.112],
  ];
  parts.cord(
    upper,
    [0.012, 0.024, 0.043, 0.026, 0.043, 0.024, 0.012],
    0xb36530,
    "satin",
    8,
    22,
  );
  parts.cord(
    [
      [0, -0.74, 0.111],
      [0, 0.74, 0.111],
    ],
    0.004,
    linen,
    "satin",
    4,
    2,
  );
  for (const s of [-1, 1]) {
    parts.jewel([0, 0.744 * s, 0.113], 0.069, 0, 0, 4, 1.49);
    parts.cord(
      [
        [0, s * 0.117, -0.039],
        [0, s * 0.277, -0.129],
        [0, s * 0.41, -0.111],
      ],
      0.027,
      gilt,
      "gold",
    );
    parts.oval(
      [0, s * 0.283, -0.154],
      [0.041, 0.066, 0.029],
      look.glow,
      "gloss",
    );
  }
}

function quiver(rig: Puppet, chest: T.Bone, look: Colours) {
  const stock = rig.joint(chest, [0.061, 0.174, 0.271]);
  const parts = new Parts();
  parts.add(
    lathe(
      [
        [0, 0.089],
        [0.54, 0.115],
      ],
      10,
    ),
    leather,
  );
  parts.add(
    lathe(
      [
        [0.498, 0.116],
        [0.54, 0.124],
      ],
      10,
    ),
    gilt,
    "gold",
  );
  for (const side of [-1, 0, 1]) {
    const x = side * 0.059;
    const top = 0.902 - 0.058 * Math.abs(side);
    parts.cord(
      [
        [x, 0.506, 0],
        [x, top, 0],
      ],
      0.011,
      linen,
    );
    for (const s of [-1, 1]) {
      parts.oval(
        [x + s * 0.013, top - 0.062, 0],
        [0.019, 0.078, 0.018],
        look.scarf,
        "satin",
        -s * 0.21,
        8,
      );
    }
  }
  rig.dress(stock, parts);
  return stock;
}

function lantern(parts: Parts, look: Colours) {
  const handle: Point[] = [
    [0, -1.286, 0],
    [0, -0.837, 0.053],
    [0, 0, 0],
    [0, 0.408, -0.062],
    [0, 0.709, 0.044],
    [0, 0.846, -0.189],
    [0, 0.721, -0.299],
  ];
  parts.cord(
    handle,
    [0.022, 0.042, 0.031, 0.044, 0.055, 0.057, 0.017],
    leather,
    "satin",
    9,
    26,
  );
  parts.cord(
    [
      [0, 0.75, -0.292],
      [0, 0.604, -0.292],
    ],
    0.01,
    gilt,
    "gold",
  );
  const glass = parts.add(
    lathe(
      [
        [0.284, 0.034],
        [0.364, 0.122],
        [0.493, 0.126],
        [0.578, 0.073],
      ],
      10,
    ).translate(0, 0, -0.297),
    look.glow,
    "gloss",
  );
  glass.userData.lanternGlass = true;
  parts.add(
    lathe(
      [
        [0.526, 0.153],
        [0.63, 0.033],
      ],
      8,
    ).translate(0, 0, -0.297),
    gilt,
    "gold",
  );
  parts.jewel([0, 0.365, -0.422], 0.081, Math.PI, 0, 4);
  for (const s of [-1, 1]) {
    parts.oval(
      [s * 0.061, 0.76, 0],
      [0.051, 0.157, 0.036],
      look.scarf,
      "satin",
      -s * 0.58,
      10,
    );
  }
}

export function crown(rig: Puppet, head: T.Bone, look: Colours, rival = false) {
  const circlet = new Parts();
  const elder = look.job === "keeper" && !rival;
  const star = look.job === "astronomer";
  for (const s of [-1, 1]) {
    circlet.cord(
      [
        [s * 0.201, 0.115, 0.021],
        [s * 0.292, 0.23, 0.01],
        [s * 0.368, 0.4, 0.088],
      ],
      [0.059, 0.074, 0.003],
      look.pelt,
      "satin",
      10,
      8,
    );
    circlet.cord(
      [
        [s * 0.252, 0.187, -0.043],
        [s * 0.313, 0.283, -0.02],
        [s * 0.359, 0.383, 0.063],
      ],
      [0.019, 0.036, 0.002],
      0xffb787,
      "satin",
    );
    if (elder) {
      circlet.cord(
        [
          [s * 0.168, 0.201, 0.015],
          [s * 0.271, 0.368, 0.035],
          [s * 0.416, 0.443, 0.037],
          [s * 0.486, 0.634, -0.045],
        ],
        [0.056, 0.048, 0.028, 0.003],
        gilt,
        "gold",
      );
      circlet.cord(
        [
          [s * 0.302, 0.389, 0.038],
          [s * 0.281, 0.543, -0.019],
          [s * 0.311, 0.648, -0.077],
        ],
        [0.032, 0.022, 0.003],
        gilt,
        "gold",
      );
    }
    circlet.jewel([s * 0.323, 0.136, -0.082], 0.062, 0, 0, 4, 1.58);
  }
  if (!star) {
    circlet.cord(
      [
        [-0.282, 0.087, -0.182],
        [-0.181, 0.136, -0.289],
        [0, 0.12, -0.331],
        [0.181, 0.136, -0.289],
        [0.282, 0.087, -0.182],
      ],
      0.018,
      gilt,
      "gold",
      6,
      12,
    );
    circlet.jewel([0, 0.127, -0.352], 0.074, Math.PI, 0, elder ? 8 : 4, 1.48);
  }
  rig.dress(head, circlet);
}

export function treasures(
  rig: Puppet,
  chest: T.Bone,
  head: T.Bone,
  hand: T.Bone,
  look: Colours,
) {
  crown(rig, head, look);
  const tool = rig.joint(hand, [0, 0, 0]);
  const parts = new Parts();
  let arrows: T.Bone | undefined;
  const glow = lightSprite(look.glow, 0.91, 0.77);
  if (look.job === "warden") {
    arrows = quiver(rig, chest, look);
    bow(parts, look);
    glow.position.set(0, 0.284, -0.162);
  } else if (look.job === "astronomer") {
    stars(parts, look);
  } else {
    lantern(parts, look);
    glow.name = "lantern";
    glow.position.set(0, 0.419, -0.292);
  }
  rig.dress(tool, parts);
  tool.add(glow);
  return (time: number, gesture: number) => {
    if (arrows) {
      arrows.rotation.z = -0.437;
    }
    if (look.job === "astronomer") {
      tool.position.set(0.044, 0.302 + 0.037 * Math.sin(time * 1.63), -0.106);
      tool.rotation.set(
        0.27 * Math.cos(time * 1.4),
        time * 1.12,
        0.48 * Math.sin(time),
      );
    } else {
      tool.rotation.set(-0.09 + 0.027 * Math.sin(time), 0.38, 0.07);
    }
    glow.material.opacity = 0.61 + 0.12 * Math.sin(time * 2.7) + 0.23 * gesture;
  };
}
