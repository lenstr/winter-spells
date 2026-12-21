import * as T from "three";
import { Parts, rings } from "../character/model";
import { palette, pattern } from "../people/palette";
import { portrait } from "../people/portraits";
import { Puppet, type Look } from "../people/rig";
import { colours, headdress, pearl, sleeve, tunic } from "./mermaidArt";

const { smoothstep } = T.MathUtils;
const tailLength = 1.08;
const sweep = 0.34;

// Both lobes have thickness. The ridges curve down to their tips and
// stay aligned with the iridescent stripes when seen from the back.
function fins(parts: Parts, look: Look) {
  const edge = new T.Color(pearl);
  const base = new T.Color(look.scarf);
  const tint = new T.Color();
  for (const side of [-1, 1]) {
    const shape = parts.add(
      rings(16, 26, (a, row) => {
        const t = 1 - row / 15;
        const span = Math.sin(a);
        const width = (0.056 + 0.192 * Math.sin(Math.PI * t)) * (1 - t * t);
        const fold = 0.022 * Math.cos(13.6 * span);
        return [
          side * (0.014 + 0.517 * t ** 1.4) + width * span,
          -0.51 * t + side * span * width * 0.49,
          0.309 * t + Math.cos(a) * width * 0.18 + fold * Math.sin(Math.PI * t),
        ];
      }),
      look.scarf,
      "gloss",
    );
    const { color, uv } = shape.attributes;
    for (let i = 0; i < color.count; i++) {
      const span = Math.sin(uv.getX(i) * Math.PI * 2);
      const t = 1 - uv.getY(i);
      const ray = 0.5 + 0.5 * Math.cos(span * 13.6);
      tint
        .copy(base)
        .lerp(edge, 0.42 * t * t + 0.31 * ray + 0.24 * span ** 4)
        .multiplyScalar(0.42 + 0.95 * t + 0.22 * ray);
      color.setXYZ(i, tint.r, tint.g, tint.b);
    }
  }
}

function tail(rig: Puppet, hips: T.Bone, look: Look) {
  const bend = rig.joint(hips, [0, -0.43, 0.024]);
  const ankle = rig.joint(bend, [0, -0.46, 0.14]);
  const fluke = rig.joint(ankle, [0, 0.89 - tailLength, sweep - 0.164]);
  const parts = new Parts();
  const sides = 32;
  const rows = 46;
  const scales = parts.add(
    rings(rows, sides, (a, row) => {
      const t = 1 - row / (rows - 1);
      const scallop = Math.cos(a * 8 + Math.PI * Math.floor(row / 3));
      const r =
        0.071 +
        0.211 * (1 - smoothstep(t, 0.08, 0.94)) -
        0.051 * (1 - smoothstep(t, 0, 0.118)) +
        0.006 * scallop * Math.sin((Math.PI * (row % 3)) / 3);
      return [
        Math.sin(a) * r,
        -t * tailLength + 0.013 * scallop * Math.sin(Math.PI * t),
        sweep * t ** 2.5 + Math.cos(a) * r * 0.826,
      ];
    }),
    look.coat,
    "gloss",
  );
  const base = new T.Color(look.trim);
  const tip = new T.Color(look.scarf);
  const tint = new T.Color();
  const { color, uv } = scales.attributes;
  for (let i = 0; i < color.count; i++) {
    const t = 1 - uv.getY(i);
    const row = Math.floor(i / sides);
    const flash = row % 3 === 0 ? 0.14 : 0;
    tint.copy(base).lerp(tip, 0.22 + 0.59 * t + flash);
    const depth = 0.86 + 0.18 * Math.sin(i * 42.1) + flash;
    color.setXYZ(i, tint.r * depth, tint.g * depth, tint.b * depth);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (0.222 - 0.033 * i);
      const blade = parts.cord(
        [
          [x, -0.096, 0.025],
          [x * 1.45, -0.18 - 0.047 * i, 0.08],
          [x * 1.82, -0.256 - 0.057 * i, 0.119],
          [x * 2.18, -0.365 - 0.079 * i, 0.235],
        ],
        [0.023, 0.063, 0.044, 0.001],
        look.scarf,
        "gloss",
        7,
        8,
      );
      const { color, uv } = blade.attributes;
      for (let j = 0; j < color.count; j++) {
        const t = uv.getY(j);
        tint
          .copy(base)
          .lerp(tip, 0.27 + t * 0.72)
          .multiplyScalar(0.82 + t * t * 1.41);
        color.setXYZ(j, tint.r, tint.g, tint.b);
      }
    }
  }
  // These vertices use hip-local coordinates. Their final weights are
  // assigned once the whole skeleton is bound.
  rig.dress(hips, parts);
  parts.oval([0, 0, 0], [0.076, 0.071, 0.069], look.scarf, "gloss", 0, 10);
  fins(parts, look);
  rig.dress(fluke, parts);
  return { hips, bend, ankle, fluke };
}

// The standard puppet binds each rigid piece to one bone. Only the
// continuous tail needs to blend neighbouring joints along its length.
function blendTail(mesh: T.SkinnedMesh, bones: ReturnType<typeof tail>) {
  const { position, skinWeight, skinIndex } = mesh.geometry.attributes;
  const ids = [bones.hips, bones.bend, bones.ankle, bones.fluke].map((b) =>
    mesh.skeleton.bones.indexOf(b),
  );
  const stops = [0, 0.43, 0.89, tailLength];
  // Use normalized bytes to keep the ordinary character buffer layout.
  skinWeight.normalized = true;
  for (let i = 0; i < position.count; i++) {
    skinWeight.setX(i, 1);
    if (skinIndex.getX(i) !== ids[0]) {
      continue;
    }
    const distance = -position.getY(i);
    const segment = distance < stops[1] ? 0 : distance < stops[2] ? 1 : 2;
    const weight = smoothstep(distance, stops[segment], stops[segment + 1]);
    skinIndex.setXY(i, ids[segment], ids[segment + 1]);
    skinWeight.setXY(i, 1 - weight, weight);
  }
}

interface SwimMotion {
  pace: number;
  bank: number;
  wave: number;
}

export function merfolk(index: number) {
  const look = colours[index];
  const king = index === 3;
  const root = new T.Group();
  const rig = new Puppet();
  const hips = rig.joint(null, [0, 0, 0]);
  const chest = rig.joint(hips, [0, 0, 0]);
  const { head, eyes, mouth } = portrait(rig, chest, pattern(look));
  const hair = headdress(rig, head, index);
  tunic(rig, chest, look, king);
  const arms = [-1, 1].map((side) => sleeve(rig, chest, look, side, king));
  const body = tail(rig, hips, look);
  const costume = rig.seasonalGeometry()(palette(look));
  costume.setSeason("summer");
  const mesh = rig.finish(costume.geometry);
  blendTail(mesh, body);
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 2.38);
  mesh.castShadow = false;
  mesh.scale.setScalar(king ? 1.09 : 1);
  root.add(mesh);
  let previous = 0;
  let greeting = 0;
  let kick = 0;
  function update(time: number, speaking: boolean, motion?: SwimMotion) {
    const t = time + index * 2.1;
    const dt = T.MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    greeting = T.MathUtils.damp(greeting, speaking ? 1 : 0, 6, dt);
    const breath = Math.sin(t * 1.8);
    const pace = motion?.pace ?? 0;
    const bank = motion?.bank ?? 0;
    // Speed changes the frequency, never the phase of a stroke in progress.
    kick += dt * pace * 1.66;
    const stroke = t * (king ? 1.61 : 2.16) + kick;
    const lean = pace * (0.73 + 0.066 * Math.sin(stroke + 0.81));
    hips.rotation.set(-lean, 0, bank);
    hips.position.y = (king ? 0.012 : 0.041) * breath;
    chest.rotation.set(
      0.023 * breath,
      0.057 * Math.sin(t * 1.17),
      0.025 * Math.cos(t * 1.81),
    );
    head.rotation.set(
      0.71 * lean + 0.025 * breath + 0.038 * greeting * Math.sin(t * 4.4),
      0.064 * Math.sin(t * 1.51),
      0.048 * Math.sin(t * 1.33),
    );
    eyes.scale.y = Math.min(1, Math.abs((t % 3.81) - 1.77) * 12 + 0.044);
    mouth.scale.y =
      0.025 +
      greeting * (0.46 + 0.42 * Math.sin(time * 16.1 + Math.sin(time * 6)));
    for (let i = 0; i < hair.length; i++) {
      hair[i].rotation.x = 0.134 * Math.sin(stroke - 0.72 * i) - 0.23 * pace;
      hair[i].rotation.z = 0.103 * Math.sin(t * 1.77 + 0.34 * i);
    }
    if (king) {
      // Curve the king's tail forward over the throne cushion, clear of the mantle.
      body.bend.rotation.set(0.68, -0.22, 0.167);
      body.ankle.rotation.set(1.05, 0, 0.12);
      body.fluke.rotation.set(
        0.415 + 0.078 * Math.sin(stroke),
        -0.07,
        0.025 * breath,
      );
    } else {
      // The kick travels down the tail, broadening towards the fins.
      body.bend.rotation.set(
        -(0.141 + 0.13 * pace) * Math.sin(stroke),
        0,
        0.154 * Math.sin(stroke + 0.69),
      );
      body.ankle.rotation.set(
        -(0.219 + 0.16 * pace) * Math.sin(stroke - 0.66),
        0,
        0.237 * Math.sin(stroke - 0.37),
      );
      body.fluke.rotation.set(
        -(0.329 + 0.15 * pace) * Math.sin(stroke - 1.42),
        0.24 * breath,
        0.161 * Math.sin(stroke - 0.95),
      );
    }
    for (const { side, shoulder, elbow, hand, holding } of arms) {
      const lift = side === 1 ? Math.max(greeting, motion?.wave ?? 0) : 0;
      const wave = Math.sin(stroke + side * 1.72);
      const pull = 0.5 + 0.5 * Math.cos(stroke);
      shoulder.rotation.x =
        0.19 + 0.158 * wave + 0.49 * lift + pace * (0.68 * pull - 0.34);
      shoulder.rotation.z =
        side *
        ((holding ? 0.865 : 0.562) +
          0.122 * wave +
          0.498 * lift +
          pace * (0.33 + 0.29 * Math.sin(stroke)));
      elbow.rotation.x = holding
        ? 1.03
        : 0.335 + 1.62 * lift + pace * 0.41 * pull;
      elbow.rotation.z = -lift * 0.33 * Math.sin(t * 8.15);
      if (holding) {
        hand.quaternion
          .copy(shoulder.quaternion)
          .multiply(elbow.quaternion)
          .invert();
        hand.rotateZ(0.097);
      }
    }
  }
  update(0, false);
  return { root, update };
}
