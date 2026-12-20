import * as T from "three";
import { Parts, rings, type Point } from "../character/model";
import { Puppet } from "../people/rig";
import {
  creature,
  eye,
  foil,
  ink,
  ivory,
  sharkHide,
  sharkSmile,
  sides,
} from "./beastsArt";

const { smoothstep } = T.MathUtils;

function eyelids(time: number, hit: number) {
  return Math.max(
    0.055,
    Math.min(1, Math.abs((time % 3.47) - 1.81) * 13) * (1 - hit),
  );
}

// Blend the lower jaw and two stages of the tail into the same continuous
// surface. The patch of teeth moves with the skin beneath it.
function bindShark(
  mesh: T.SkinnedMesh,
  body: T.Bone,
  jaw: T.Bone,
  tail: T.Bone,
  fluke: T.Bone,
) {
  const { position, skinWeight, skinIndex } = mesh.geometry.attributes;
  const [chest, chin, stem, end] = [body, jaw, tail, fluke].map((bone) =>
    mesh.skeleton.bones.indexOf(bone),
  );
  skinWeight.normalized = true;
  for (let i = 0; i < position.count; i++) {
    skinWeight.setX(i, 1);
    if (skinIndex.getX(i) !== chest) {
      continue;
    }
    const z = position.getZ(i);
    const y = position.getY(i);
    let from = chest;
    let to = chin;
    let weight = 0;
    if (z < -1.32) {
      from = stem;
      to = end;
      weight = smoothstep(-z, 1.35, 2.095);
    } else if (z < 0) {
      to = stem;
      weight = smoothstep(-z, 0.28, 1.26);
    } else if (y < 0) {
      weight = smoothstep(-y, 0.024, 0.148) * smoothstep(z, 0.59, 1.38);
    }
    skinIndex.setXY(i, from, to);
    skinWeight.setXY(i, 1 - weight, weight);
  }
}

export function reefShark() {
  const rig = new Puppet();
  const body = rig.joint(null, [0, 0, 0]);
  const jaw = rig.joint(body, [0, -0.05, 1.21]);
  const tail = rig.joint(body, [0, 0, -0.634]);
  const fluke = rig.joint(tail, [0, 0, -1.23]);
  const parts = new Parts();
  sharkHide(parts);
  sharkSmile(parts);
  foil(parts, "y", 1, 1.03, 1.34, 0.71).translate(0, 0.28, 0.041);
  rig.dress(body, parts);
  for (const s of sides) {
    foil(parts, "y", s, s === 1 ? 0.911 : 0.655, 0.54, s === 1 ? 1.31 : 0.871);
  }
  rig.dress(fluke, parts);
  const fins = sides.map((s) => {
    const wing = rig.joint(body, [s * 0.531, -0.203, 0.304]);
    foil(parts, "x", s, 1.107, 1.014, 0.867);
    rig.dress(wing, parts);
    const pelvic = rig.joint(tail, [s * 0.184, -0.102, -0.496]);
    foil(parts, "x", s, 0.382, 0.382, 0.48);
    rig.dress(pelvic, parts);
    const look = eye(rig, body, [s * 0.517, 0.169, 1.737], s, 0.188, 0xffa535);
    return { s, wing, look };
  });
  const { root, mesh } = creature(rig, 3.54);
  bindShark(mesh, body, jaw, tail, fluke);
  function update(time: number, attack: number, hit: number) {
    const sweep = time * 3.93;
    const power = 0.76 + attack * 0.48;
    body.rotation.set(
      0.049 * Math.sin(time * 2.7) - 0.165 * hit,
      0.081 * Math.sin(sweep),
      0.081 * Math.cos(sweep - 0.8) + 0.264 * hit,
    );
    tail.rotation.y = 0.358 * power * Math.sin(sweep - 0.87);
    fluke.rotation.y = 0.492 * power * Math.sin(sweep - 1.81);
    jaw.scale.y = 0.762 + 0.058 * Math.sin(sweep) + 0.597 * attack;
    const blink = eyelids(time, hit);
    for (const { s, wing, look } of fins) {
      look(blink, attack, 0.37);
      wing.rotation.z =
        s * (0.113 * Math.cos(sweep - 0.84) + attack * 0.19 - hit * 0.26);
      wing.rotation.y = s * attack * 0.286;
    }
  }
  update(0, 0, 0);
  return { root, update };
}

const carapaces = [
  { top: 0xff6542, base: 0xb52648, dots: 0xffcb71, iris: 0x42cbbc },
  { top: 0xffab2b, base: 0xe54622, dots: 0xfff6b2, iris: 0x2d98ed },
  { top: 0xd056c5, base: 0x712e96, dots: 0xffb5cc, iris: 0x87f2af },
];
type Shell = (typeof carapaces)[number];

function shell(parts: Parts, hue: Shell, index: number) {
  const body = parts.add(
    rings(22, 44, (a, row) => {
      const angle = Math.PI * (row / 21 - 0.5);
      const y = Math.sin(angle);
      const r = Math.cos(angle) ** 0.78 * (1 + 0.017 * Math.sin(a * 7) ** 2);
      return [
        0.512 * Math.sin(a) * r * (1 + 0.134 * y),
        0.349 * y,
        0.401 * Math.cos(a) * r,
      ];
    }),
    hue.top,
  );
  const { position, color } = body.attributes;
  const deep = new T.Color(hue.base);
  const tint = new T.Color();
  const cream = new T.Color(0xffcf88);
  const sun = new T.Color(hue.top);
  for (let i = 0; i < color.count; i++) {
    const y = position.getY(i);
    tint
      .copy(deep)
      .lerp(sun, smoothstep(y, -0.146, 0.166))
      .lerp(cream, 1 - smoothstep(y, -0.172, -0.13));
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const r = i === 0 ? 0.049 : 0.031;
      parts.oval(
        [
          s * (0.322 + i * 0.045),
          0.031 + 0.092 * Math.sin(2.5 * i),
          0.304 - i * 0.037,
        ],
        [r, r * 0.83, r * 0.55],
        hue.dots,
        "gloss",
        0,
        10,
      );
      parts.oval(
        [s * (0.451 - 0.032 * i), 0.09 + 0.026 * i, 0.131 - 0.188 * i],
        [0.146, 0.084, 0.094],
        hue.top,
        "satin",
        s * 0.42,
        10,
      );
    }
  }
  parts.cord(
    [
      [-0.231, -0.099, 0.356],
      [-0.122, -0.039, 0.398],
      [0, -0.062, 0.411],
      [0.164, -0.022, 0.388],
      [0.23, -0.055, 0.361],
    ],
    [0.004, 0.019, 0.037, 0.024, 0.004],
    ink,
    "satin",
    8,
    15,
  );
  for (const s of sides) {
    parts.oval(
      [s * 0.036, -0.083, 0.415],
      [0.034, 0.041, 0.026],
      ivory,
      "satin",
      s * 0.11,
      9,
    );
  }
  // Three signs of rank.
  for (let i = 0; i <= index; i++) {
    parts.jewel(
      [(i - index * 0.5) * 0.139, -0.221, 0.34],
      0.068,
      0,
      0.625,
      5,
      1.1,
    );
  }
}

function leg(
  rig: Puppet,
  body: T.Bone,
  side: number,
  index: number,
  hue: Shell,
) {
  const parts = new Parts();
  const z = 0.121 - index * 0.119;
  const hip = rig.joint(body, [
    side * (index === 3 ? 0.194 : 0.274),
    -0.093,
    z,
  ]);
  const reach = side * (0.389 - 0.054 * Math.abs(index - 1));
  const depth = 0.138 - index * 0.133;
  const knee: Point = [reach, 0.017, depth];
  parts.cord(
    [[0, 0, 0], [reach * 0.65, -0.01, depth * 0.66], knee],
    [0.083, 0.066, 0.052],
    hue.base,
    "satin",
    8,
    5,
  );
  parts.oval(knee, [0.069, 0.076, 0.072], hue.dots, "gloss", 0, 9);
  rig.dress(hip, parts);
  const shank = rig.joint(hip, knee);
  parts.cord(
    [
      [0, 0, 0],
      [side * 0.105, -0.115, depth * 0.29],
      [side * 0.141, -0.259, depth * 0.39],
      [side * 0.115, -0.413, depth * 0.57],
    ],
    [0.046, 0.074, 0.039, 0.003],
    hue.top,
    "satin",
    9,
    10,
  );
  rig.dress(shank, parts);
  return { hip, shank, side, index };
}

function pincer(rig: Puppet, body: T.Bone, side: number, hue: Shell) {
  const arm = rig.joint(body, [side * 0.399, 0.025, 0.051]);
  const hand = rig.joint(arm, [side * 0.382, 0.178, 0.282]);
  const thumb = rig.joint(hand, [-side * 0.084, 0.065, 0.043]);
  const parts = new Parts();
  parts.cord(
    [
      [0, 0, 0],
      [side * 0.207, -0.064, 0.13],
      [side * 0.336, 0.014, 0.211],
      [side * 0.382, 0.178, 0.282],
    ],
    [0.112, 0.089, 0.067, 0.104],
    hue.base,
    "satin",
    10,
    10,
  );
  parts.oval(
    [side * 0.326, 0.009, 0.209],
    [0.094, 0.097, 0.092],
    hue.dots,
    "gloss",
    0,
    10,
  );
  rig.dress(arm, parts);
  parts.oval([0, 0, 0], [0.205, 0.194, 0.164], hue.top, "gloss", 0, 18);
  const draw = (inner: boolean) => {
    const paths: Point[] = inner
      ? [
          [0, -0.041, 0],
          [-side * 0.086, 0.049, 0.02],
          [-side * 0.109, 0.166, 0.034],
          [-side * 0.084, 0.277, 0.03],
        ]
      : [
          [side * 0.01, -0.031, 0],
          [side * 0.108, 0.096, 0],
          [side * 0.144, 0.239, 0],
          [side * 0.101, 0.372, 0.014],
          [-side * 0.019, 0.476, 0.051],
        ];
    const finger = parts.cord(
      paths,
      inner
        ? [0.098, 0.093, 0.069, 0.006]
        : [0.151, 0.157, 0.113, 0.078, 0.005],
      hue.top,
      "gloss",
      14,
      16,
    );
    const { color, uv } = finger.attributes;
    const tint = new T.Color();
    const base = new T.Color(hue.top);
    const edge = new T.Color(0xffecbd);
    for (let i = 0; i < color.count; i++) {
      tint.copy(base).lerp(edge, smoothstep(uv.getY(i), 0.705, 0.818));
      color.setXYZ(i, tint.r, tint.g, tint.b);
    }
  };
  draw(false);
  for (let i = 0; i < 3; i++) {
    const r = 0.031 - i * 0.006;
    parts.oval(
      [side * (0.081 + i * 0.042), 0.097 + i * 0.04, 0.154 - i * 0.009],
      [r, r, r * 0.42],
      hue.dots,
      "satin",
      0,
      8,
    );
  }
  rig.dress(hand, parts);
  draw(true);
  rig.dress(thumb, parts);
  return { arm, hand, thumb, side };
}

export function reefCrab(index: number) {
  const hue = carapaces[index % carapaces.length];
  const rig = new Puppet();
  const body = rig.joint(null, [0, 0, 0]);
  const parts = new Parts();
  shell(parts, hue, index);
  rig.dress(body, parts);
  const legs = sides.flatMap((s) =>
    Array.from({ length: 4 }, (_, i) => leg(rig, body, s, i, hue)),
  );
  const claws = sides.map((s) => pincer(rig, body, s, hue));
  const eyes = sides.map((s) => {
    const stalk = rig.joint(body, [s * 0.159, 0.172, 0.18]);
    parts.cord(
      [
        [0, 0, 0],
        [s * 0.028, 0.122, 0.012],
        [s * 0.045, 0.259, 0.016],
      ],
      [0.091, 0.064, 0.091],
      hue.top,
      "satin",
      10,
      6,
    );
    parts.oval(
      [s * 0.045, 0.259, -0.009],
      [0.144, 0.169, 0.144],
      hue.top,
      "satin",
      0,
      16,
    );
    rig.dress(stalk, parts);
    const look = eye(rig, stalk, [s * 0.045, 0.259, 0.026], s, 0.148, hue.iris);
    return { s, look, stalk };
  });
  const { root } = creature(rig, 1.57);
  function update(time: number, attack: number, hit: number) {
    const t = time + index * 2.08;
    const step = t * 9.24;
    body.position.y = 0.027 * Math.sin(step * 2) - 0.094 * hit + 0.069 * attack;
    body.rotation.set(
      -0.175 * attack + 0.183 * hit,
      0.06 * Math.sin(step),
      0.054 * Math.sin(step) - 0.21 * hit,
    );
    for (const { hip, shank, side, index } of legs) {
      const phase = step + index * 2.81 + side * 1.57;
      hip.rotation.z = side * 0.291 * Math.max(0, Math.sin(phase));
      shank.rotation.z = side * (0.217 * Math.cos(phase) - 0.42 * hit);
      hip.rotation.y = 0.19 * Math.sin(phase - 1.5);
    }
    for (const { s, look, stalk } of eyes) {
      stalk.rotation.z =
        s * (0.074 * Math.cos(t * 4.76) + 0.117 * attack - 0.235 * hit);
      look(eyelids(t, hit), attack, 0.112);
    }
    for (const { arm, hand, thumb, side } of claws) {
      const wave = Math.sin(t * 4.64 + side);
      arm.rotation.z = side * (0.13 * wave + 0.062 * attack - 0.29 * hit);
      arm.rotation.y = -side * (0.048 + 0.063 * wave + 0.219 * attack);
      hand.rotation.z = side * (0.267 + 0.112 * wave - 0.247 * attack);
      hand.rotation.x = 0.14 + 0.12 * wave + 0.79 * attack;
      thumb.rotation.z =
        -side *
        (0.054 +
          (0.5 + 0.5 * Math.sin(t * 6.4 + side)) * 0.32 +
          0.251 * attack);
    }
  }
  update(0, 0, 0);
  return { root, update };
}
