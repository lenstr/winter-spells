import * as T from "three";
import { lightSprite } from "../art";
import { blossom } from "../character/hairstyle";
import { lathe, Parts, type Point } from "../character/model";
import { gilt, leather, type Puppet } from "../people/rig";
import type { Colours } from "./centaurBody";
import { crown } from "./centaurTools";

const silver = 0xc3d8ef;
const iron = 0x383653;

// A fan of swept feathers repeats on the brow and either side of the ruby.
function feathers(parts: Parts, [x, y, z]: Point, side: number, size: number) {
  for (let i = 0; i < 4; i++) {
    const tip = (0.32 - i * 0.036) * size;
    const rise = (0.35 - i * 0.094) * size;
    const colour = i % 2 ? 0x503d88 : 0x27264b;
    parts.cord(
      [
        [x, y, z],
        [x + side * tip * 0.66, y + rise * 0.53, z],
        [x + side * tip, y + rise, z + 0.067],
      ],
      [0.018 * size, 0.046 * size, 0.001],
      colour,
      "satin",
    );
    parts.cord(
      [
        [x, y, z - 0.016],
        [x + side * tip * 0.61, y + rise * 0.53, z - 0.04 * size],
        [x + side * tip, y + rise, z + 0.067],
      ],
      [0.012, 0.008, 0.001],
      i === 0 ? gilt : 0x958bc7,
      "gold",
    );
  }
}

function raven(crest: Parts, wand: Parts) {
  for (const side of [-1, 1]) {
    feathers(crest, [side * 0.184, 0.158, -0.22], side, 1.17);
    feathers(wand, [side * 0.045, 0.495, 0], side, 0.95);
  }
  wand.add(
    new T.TorusGeometry(0.137, 0.022, 6, 24).translate(0, 0.617, 0),
    gilt,
    "gold",
  );
  wand.jewel([0, 0.768, 0], 0.069, Math.PI, 0, 4, 1.7);
}

function thorns(crest: Parts, wand: Parts) {
  for (const side of [-1, 1]) {
    const twigs: Point[] = [
      [side * 0.092, 0.155, -0.31],
      [side * 0.207, 0.258, -0.261],
      [side * 0.223, 0.42, -0.114],
      [side * 0.338, 0.59, 0.02],
    ];
    crest.cord(twigs, [0.023, 0.044, 0.026, 0.002], 0x397641);
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = twigs[i];
      crest.oval(
        [x + side * 0.055, y + 0.044, z],
        [0.052, 0.106, 0.027],
        i === 1 ? 0x386a3f : 0x74b338,
        "gloss",
        -side * 0.83,
        9,
      );
    }
    blossom(crest, twigs[1], 0.084, 0xef526c, Math.PI);
    wand.cord(
      [
        [0, -0.897, 0],
        [side * 0.055, -0.46, 0],
        [0, 0, 0],
        [-side * 0.069, 0.32, 0],
        [side * 0.14, 0.595, 0],
        [side * 0.118, 0.783, 0],
        [side * 0.225, 0.94, 0],
      ],
      [0.002, 0.026, 0.024, 0.039, 0.034, 0.023, 0.001],
      0x5c9527,
      "satin",
      7,
      23,
    );
    for (const [x, y] of [
      [0.065, 0.31],
      [0.14, 0.609],
      [0.125, 0.771],
    ]) {
      wand.cord(
        [
          [side * x, y, 0],
          [side * (x + 0.109), y + 0.091, 0],
        ],
        [0.031, 0.001],
        0xd4e575,
        "satin",
        6,
        3,
      );
    }
  }
}

function hammer(crest: Parts, wand: Parts) {
  for (const side of [-1, 1]) {
    crest.cord(
      [
        [side * 0.206, 0.158, -0.088],
        [side * 0.433, 0.239, -0.092],
        [side * 0.526, 0.438, 0.028],
        [side * 0.472, 0.55, -0.021],
      ],
      [0.1, 0.09, 0.049, 0.002],
      silver,
      "gold",
      9,
      12,
    );
    crest.oval(
      [side * 0.379, 0.214, -0.095],
      [0.05, 0.115, 0.118],
      gilt,
      "gold",
      side * 0.54,
    );
    const cap = new T.CylinderGeometry(0.203, 0.203, 0.071, 8);
    cap.rotateZ(Math.PI / 2).translate(side * 0.283, 0.527, 0);
    wand.add(cap, silver, "gold");
    const rim = new T.TorusGeometry(0.164, 0.019, 6, 8);
    rim.rotateY(Math.PI / 2).translate(side * 0.319, 0.527, 0);
    wand.add(rim, gilt, "gold");
    wand.jewel([side * 0.325, 0.527, 0], 0.117, (side * Math.PI) / 2);
  }
  wand.add(
    new T.CylinderGeometry(0.169, 0.169, 0.51, 8)
      .rotateZ(Math.PI / 2)
      .translate(0, 0.527, 0),
    iron,
    "gold",
  );
  wand.add(
    new T.TorusGeometry(0.119, 0.022, 5, 6).translate(0, 0.527, -0.165),
    gilt,
    "gold",
  );
}

export function relic(
  rig: Puppet,
  head: T.Bone,
  hand: T.Bone,
  look: Colours,
  rival: number,
) {
  crown(rig, head, look, true);
  const tool = rig.joint(hand, [0, 0, 0]);
  const crest = new Parts();
  const wand = new Parts();
  const thorn = rival === 1;
  const storm = rival === 2;
  const length = thorn ? 1.1 : 0.31;
  wand.add(
    lathe(
      [
        [-length, 0.024],
        [0, 0.043],
        [0.54, 0.033],
      ],
      10,
    ),
    leather,
  );
  for (const y of [-length, -0.139, 0.116, 0.341]) {
    wand.add(
      lathe(
        [
          [y, 0.05],
          [y + 0.048, 0.052],
        ],
        10,
      ),
      gilt,
      "gold",
    );
  }
  if (storm) {
    hammer(crest, wand);
  } else if (thorn) {
    thorns(crest, wand);
  } else {
    raven(crest, wand);
  }
  const centre: Point = storm ? [0, 0.527, -0.179] : [0, 0.617, 0];
  const crystal = lathe(
    [
      [-0.132, 0],
      [0, 0.104],
      [0.132, 0],
    ],
    6,
  );
  wand.add(crystal.translate(...centre), look.glow, "gloss");
  rig.dress(head, crest);
  rig.dress(tool, wand);

  // The thorns actually bloom when Terna yields. Each bud grows at its
  // attachment to the branch, remaining part of the same skinned draw.
  const buds: T.Bone[] = [];
  if (thorn) {
    for (const side of [-1, 1]) {
      for (const [x, y] of [
        [0.225, 0.94],
        [0.14, 0.595],
        [0.066, 0.32],
      ]) {
        const bud = rig.joint(tool, [side * x, y, -0.041]);
        blossom(wand, [0, 0, 0], 0.119, y > 0.7 ? 0xff84aa : 0xffefbf, Math.PI);
        rig.dress(bud, wand);
        buds.push(bud);
      }
    }
  }

  const glow = lightSprite(look.glow, 0.95);
  glow.position.set(...centre);
  glow.position.z -= 0.077;
  tool.add(glow);
  return (time: number, gesture: number, attack: number, defeated: number) => {
    const swing = storm ? 1.19 : 0.72;
    const tilt = 0.045 * Math.sin(time * 1.82) - gesture * 0.21;
    tool.rotation.set(
      tilt - 0.37 - attack * swing - defeated * 0.14,
      0.81,
      -0.1,
    );
    glow.material.opacity =
      (0.59 + 0.14 * Math.sin(time * 3.2) + 0.36 * attack) *
      (1 - 0.73 * defeated);
    glow.scale.setScalar(0.88 + attack * 0.56);
    for (const [i, bud] of buds.entries()) {
      const start = (i % 3) * 0.17;
      bud.scale.setScalar(
        Math.max(0.001, T.MathUtils.smoothstep(defeated, start, start + 0.62)),
      );
    }
  };
}
