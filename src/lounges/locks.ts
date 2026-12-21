import * as T from "three";
import { bronze, gold, lightSprite, lit, starMap, timber } from "../art";
import type { Quarters } from "../quarters";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  group,
  mesh,
  ring,
  star,
  surface,
  turn,
  type Point,
} from "../rooms/workshop";

const { smoothstep, lerp } = T.MathUtils;
const starlight = lit(0xffed95, 1.65);
const pearlWhite = lit(0xabf9ff, 1.45);

function shimmer(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  tint: number,
) {
  const halo = lightSprite(tint, 1.56, 0.42);
  halo.position.set(x, y, z);
  const glint = lightSprite(0xfffaeb, 0.5, 0.89, starMap);
  glint.position.copy(halo.position);
  parent.add(halo, glint);
  return (time: number) => {
    const pulse = Math.cos(time * 2.9);
    glint.material.rotation = time * 0.63;
    glint.scale.setScalar(0.38 + 0.16 * pulse);
    halo.material.opacity = 0.36 + 0.13 * pulse;
  };
}

function bower(root: T.Group) {
  const ivy = surface(0x0b6445, 0.14);
  const leaf = surface(0x68bf60, 0.22);
  const deep = surface(0x132e37);
  const petal = surface(0xffadbe);
  petal.emissive.set(0xa63758);
  const sides = [-1, 1].map((side) => {
    const wood = group(root);
    for (let i = 0; i < 5; i++) {
      const x = side * (i + 0.5) * 0.245;
      block(wood, i % 2 ? timber : deep, x, 1.6, 0.32, 0.248, 3.22, 0.46);
      block(wood, bronze, x + side * 0.12, 1.6, 0.56, 0.025, 3.22, 0.038);
    }
    for (let i = 0; i < 4; i++) {
      const vine: Point[] = [];
      for (let j = 0; j <= 12; j++) {
        const angle = j * 0.67 + i * 1.14;
        const x = side * (0.6 + 0.45 * Math.cos(angle));
        const y = 0.09 + j * 0.25;
        const z = 0.685 + 0.064 * Math.sin(angle);
        vine.push([x, y, z]);
        const branch = group(wood, x, y, z + 0.08);
        branch.rotation.z = side * (j % 2 ? 0.68 : -0.72);
        ball(branch, i % 2 ? ivy : leaf, 0, 0.115, 0, 0.088, 0.188, 0.036);
        bar(branch, gold, [0, 0, 0.032], [0, 0.16, 0.031], 0.009);
        if ((i + j) % 3 === 1) {
          ball(branch, starlight, 0, -0.047, 0.019, 0.043);
        }
      }
      curve(wood, i === 0 ? gold : ivy, vine, i === 0 ? 0.035 : 0.058, 30);
    }
    bake(wood);
    return { side, wood };
  });

  // Two offset whorls unfold around the same golden seed.
  const bud = group(root, 0, 2.24, 0.89);
  const crown = group(bud);
  for (let i = 0; i < 8; i++) {
    const spray = group(crown);
    spray.rotation.z = ((i + 0.5) * turn) / 8;
    ball(spray, petal, 0, 0.411, 0, 0.163, 0.47, 0.085);
    ball(spray, starlight, 0, 0.84, 0.03, 0.046);
  }
  bake(crown);
  const flower = group(bud, 0, 0, 0.08);
  for (let i = 0; i < 8; i++) {
    const spray = group(flower);
    spray.rotation.z = (i * turn) / 8;
    ball(spray, pearlWhite, 0, 0.34, 0, 0.137, 0.344, 0.078);
    ball(spray, petal, 0, 0.304, 0.067, 0.078, 0.234, 0.021);
  }
  ball(flower, gold, 0, 0, 0.088, 0.24, 0.24, 0.135);
  ring(flower, starlight, 0, 0, 0.19, 0.15, 0.026);
  bake(flower);
  const glow = shimmer(bud, 0, 0, 0.34, 0xffd164);

  return (time: number, amount: number) => {
    const bloom = smoothstep(amount, 0, 0.35);
    const spread = smoothstep(amount, 0.31, 0.98);
    const pulse = Math.sin(time * 1.83);
    bud.position.y = 2.24 + 1.47 * spread + 0.05 * pulse;
    bud.scale.setScalar(
      (0.71 + 0.57 * bloom + 0.025 * pulse) * (1 - 0.65 * spread),
    );
    crown.rotation.z = 0.05 * pulse + bloom * 0.91;
    flower.rotation.z = -bloom * 0.91;
    for (const { side, wood } of sides) {
      wood.position.x = side * 1.19 * spread;
      wood.scale.x = 1 - 0.75 * spread;
    }
    glow(time);
  };
}

function astrolabe(root: T.Group) {
  const midnight = surface(0x1d173e);
  const blue = surface(0x483180, 0.23);
  const disc = group(root);
  const panel = group(disc);
  block(panel, midnight, 0, 1.6, 0.31, 2.44, 3.23, 0.58);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.326;
    const y = 0.15 + 0.26 * Math.cos(i * 1.13) + 0.4;
    bar(panel, gold, [x, 0.08, 0.62], [x, y, 0.62], 0.009);
    star(panel, starlight, x, y, 0.63, 0.064, 4);
  }
  const clock = group(panel, 0, 2.028, 0.68);
  ball(clock, blue, 0, 0, 0, 1.064, 1.064, 0.085);
  for (const r of [0.55, 0.824, 1.036]) {
    ring(clock, gold, 0, 0, 0.073, r, 0.024);
  }
  for (let i = 0; i < 48; i++) {
    const tick = group(clock);
    tick.rotation.z = (i * turn) / 48;
    block(
      tick,
      i % 4 ? gold : starlight,
      0,
      0.94,
      0.074,
      0.019,
      i % 4 ? 0.05 : 0.149,
      0.019,
    );
    if (i > 0 && i % 4 === 0) {
      star(tick, starlight, 0, 0.69, 0.093, i % 12 === 0 ? 0.116 : 0.072, 4);
    }
  }
  star(clock, gold, 0, 0.69, 0.109, 0.202, 4);
  bake(panel);
  const needle = group(disc, 0, 2.028, 0.86);
  ring(needle, gold, 0, 0, 0, 0.45, 0.024);
  bar(needle, gold, [0, -0.71, 0], [0, 0.68, 0], 0.037);
  ball(needle, starlight, 0, -0.631, 0, 0.086);
  ball(needle, midnight, 0, 0, 0, 0.28, 0.28, 0.071);
  star(needle, starlight, 0, 0, 0.083, 0.25);
  star(needle, pearlWhite, 0, 0.69, 0.022, 0.135, 4);
  bake(needle);
  const glow = shimmer(needle, 0, 0.69, 0.06, 0xacebff);
  return (time: number, amount: number, quarters?: Quarters) => {
    const unlock = smoothstep(amount, 0, 0.5);
    const retract = smoothstep(amount, 0.25, 0.51);
    const lift = smoothstep(amount, 0.39, 0.95);
    needle.rotation.z = turn * unlock + (quarters?.dial ?? 1) * 1.6;
    disc.position.z = -1.02 * retract;
    disc.position.y = 3.28 * lift;
    disc.visible = lift < 1;
    glow(time);
  };
}

function nacre(root: T.Group) {
  const sea = surface(0x104579, 0.3);
  const foam = surface(0x43b7b3, 0.28);
  const shell = surface(0xfaa69a, 0.23);
  const cream = surface(0xffecd4, 0.18);
  const waves = group(root);
  const water = group(waves);
  block(water, sea, 0, 1.605, 0.31, 2.43, 3.23, 0.57);
  for (let i = 0; i < 11; i++) {
    const crest: Point[] = [];
    for (let j = -6; j <= 6; j++) {
      crest.push([
        j * 0.197,
        0.162 + i * 0.28 + 0.11 * Math.sin(j * 0.8 + i * 0.68),
        0.629,
      ]);
    }
    curve(water, i % 2 ? foam : gold, crest, 0.035, 24);
  }
  for (const radius of [0.18, 0.246]) {
    ring(water, gold, 0, 2.84, 0.69, radius, 0.024);
  }
  ball(water, bronze, 0, 2.84, 0.665, 0.17, 0.17, 0.05);
  bake(water);
  const flap = group(waves, 0, 1.39, 0.78);
  const rim = group(waves, 0, 1.39, 0.78);
  for (let i = -6; i <= 6; i++) {
    const rib = group(flap);
    rib.rotation.z = i * 0.195;
    const length = 1.2 - 0.019 * Math.abs(i);
    ball(
      rib,
      i % 2 ? shell : cream,
      0,
      length / 2,
      0,
      0.133,
      length / 2,
      0.132,
    );
    ball(rib, gold, 0, length - 0.023, 0, 0.056);
    const scallop = group(rim);
    scallop.rotation.z = i * 0.195;
    ball(scallop, i % 2 ? shell : cream, 0, 0.475, 0, 0.126, 0.47, 0.117);
  }
  rim.scale.y = 0.44;
  rim.rotation.z = Math.PI;
  bake(rim);
  bake(flap);
  const pearl = group(waves);
  mesh(pearl, new T.SphereGeometry(0.234, 28, 18), pearlWhite, 0, 0, 0);
  const glow = shimmer(pearl, -0.068, 0.074, 0.225, 0x63e1fc);
  const glint = shimmer(flap, 0, 0.817, 0.175, 0xffad8b);
  return (time: number, amount: number, quarters?: Quarters) => {
    const open = smoothstep(quarters?.pearl ?? 0, 0, 1);
    const place = smoothstep(amount, 0, 0.41);
    const sink = smoothstep(amount, 0.44, 0.98);
    flap.rotation.x = lerp(0, 0.964, open);
    flap.scale.y = 1 - 0.49 * open;
    pearl.visible = open > 0.08;
    pearl.scale.setScalar(Math.min(open * 2, 1) * (1 - 0.25 * place));
    pearl.position.set(
      0,
      lerp(1.59, 2.18 + 0.079 * Math.sin(time * 2.36), open) * (1 - place) +
        2.84 * place,
      1.14 - 0.31 * place,
    );
    waves.position.y = -3.44 * sink;
    waves.visible = sink < 1;
    glint(time);
    glow(time);
  };
}

export const gateLocks = { grove: bower, star: astrolabe, tide: nacre };
