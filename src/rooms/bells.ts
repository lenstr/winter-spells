import * as T from "three";
import { bow, garland, lantern } from "./decor";
import type { Palette } from "./materials";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  lit,
  mesh,
  painting,
  panel,
  radial,
  ring,
  rng,
  star,
  turn,
  type Point,
} from "./workshop";

function hammeredBrass() {
  const rand = rng(43);
  const map = painting(1024, 512, (ctx) => {
    const gold = ctx.createLinearGradient(0, 0, 1024, 0);
    for (const [x, color] of [
      [0, "#ec932a"],
      [0.028, "#ffcf6a"],
      [0.071, "#e68d32"],
      [0.203, "#ffd58c"],
      [0.341, "#d9822f"],
      [0.485, "#ffbd50"],
      [0.607, "#ffda84"],
      [0.744, "#e39543"],
      [0.9, "#fdb44b"],
      [0.967, "#ffe092"],
      [1, "#ec932a"],
    ] as const) {
      gold.addColorStop(x, color);
    }
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 27000; i++) {
      ctx.fillStyle = rand() < 0.5 ? "#fff1c620" : "#47241614";
      ctx.fillRect(rand() * 1024, rand() * 512, rand() * 4 + 1, rand() * 1.7);
    }
  });
  return new T.MeshStandardMaterial({
    map,
    color: 0xbb8954,
    metalness: 0.77,
    roughness: 0.296,
    bumpMap: map,
    bumpScale: 0.009,
    emissive: 0x1d0800,
    side: T.DoubleSide,
  });
}

function bellStand(scene: T.Group, p: Palette) {
  for (const s of [-1, 1]) {
    const post = group(scene, s * 4.35, 0, 0);
    block(post, p.beams, 0, 2.573, 0, 0.533, 5.146, 0.617);
    for (const [y, h, w] of [
      [0.174, 0.348, 0.962],
      [0.606, 0.539, 0.728],
      [0.88, 0.286, 0.819],
      [4.669, 0.35, 0.781],
      [5.104, 0.72, 0.959],
      [5.544, 0.207, 1.08],
    ]) {
      block(post, p.wood, 0, y, 0, w, h, w);
      block(post, p.brass, 0, y + h / 2, 0, w + 0.026, 0.054, w + 0.026);
    }
    for (const y of [1.124, 3.911, 4.604]) {
      block(post, p.iron, 0, y, 0, 0.619, 0.134, 0.661);
      for (const x of [-0.186, 0.186]) {
        ball(post, p.brass, x, y, 0.339, 0.044);
      }
    }
    block(post, p.dark, 0, 5.104, 0.503, 0.661, 0.606, 0.1);
    star(post, p.brass, 0, 5.104, 0.594, 0.286);
    curve(
      post,
      p.wood,
      [
        [0, 3.466, 0],
        [-0.214 * s, 4.106, 0],
        [-0.553 * s, 4.496, 0],
        [-1.42 * s, 4.944, 0],
      ],
      0.153,
    );
    panel(post, p.shade, 0, 0.018, 0, 2.891, 2.891).rotation.x = -Math.PI / 2;
    panel(post, p.shade, 0, 0.019, 0, 2.016, 2.016).rotation.x = -Math.PI / 2;
    panel(post, p.shade, 0, 0.02, 0.627, 1.353, 2.721).rotation.x =
      -Math.PI / 2;
    bar(post, p.iron, [0, 4.678, 0], [1.028 * s, 4.678, 0], 0.07);
    bar(post, p.iron, [0, 4.1, 0], [0.811 * s, 4.678, 0], 0.04);
    lantern(post, p, 0.942 * s, 3.29, 0, 0.853);
    cylinder(post, p.brass, 0, 5.708, 0, 0.181, 0.318, 0.194);
    ball(post, p.gold, 0, 5.954, 0, 0.219, 0.266, 0.219);
    garland(post, p, [0, 3.822, 0.284], [0, 2.189, 0.284], 0.05, 0.157, true);
    bow(post, p, 0, 3.811, 0.476, 0.486);
  }
  for (const x of [-2.7, 0, 2.7]) {
    panel(scene, p.shade, x, 0.013, 0.716, 3.421, 2.799).rotation.x =
      -Math.PI / 2;
  }
  block(scene, p.wood, 0, 5.12, 0, 8.727, 0.482, 0.628);
  block(scene, p.wood, 0, 5.406, 0, 8.58, 0.131, 0.754);
  block(scene, p.brass, 0, 4.879, 0, 8.351, 0.046, 0.636);
  for (const x of [-2.7, 0, 2.7]) {
    block(scene, p.dark, x, 4.944, 0, 0.254, 0.952, 0.69);
    block(scene, p.brass, x, 4.609, 0, 0.33, 0.271, 0.392);
    for (const y of [4.67, 5.037]) {
      ball(scene, p.gold, x, y, 0.36, 0.066);
    }
  }
  for (const s of [-1, 1]) {
    garland(
      scene,
      p,
      [0, 5.58, 0.488],
      [s * 4.179, 5.506, 0.488],
      0.228,
      0.203,
      true,
    );
    bow(scene, p, s * 3.402, 5.394, 0.848, 0.772);
  }
  bow(scene, p, 0, 5.563, 0.916, 1.155);
}

function symbol(
  parent: T.Group,
  p: Palette,
  idx: number,
  gem: T.Material,
  hot: T.Material,
) {
  const motif = group(parent, 0, 0.078, 0.818);
  if (idx === 1) {
    star(motif, p.dark, 0, 0, 0, 0.552);
    star(motif, gem, 0, 0, 0.047, 0.461);
    star(motif, hot, 0, 0, 0.112, 0.25);
    return;
  }
  for (const [material, radius, z] of [
    [p.dark, 0.071, 0],
    [gem, 0.047, 0.046],
    [hot, 0.016, 0.094],
  ] as const) {
    if (idx === 0) {
      for (let i = 0; i < 6; i++) {
        const spoke = group(motif, 0, 0, z);
        spoke.rotation.z = (i * turn) / 6;
        bar(spoke, material, [0, 0, 0], [0, 0.533, 0], radius);
        for (const s of [-1, 1]) {
          bar(
            spoke,
            material,
            [0, 0.244, 0],
            [0.144 * s, 0.391, 0],
            radius * 0.851,
          );
        }
      }
    } else {
      const heart: Point[] = [];
      for (let i = 0; i <= 36; i++) {
        const a = (i * turn) / 36;
        const x = 0.48 * Math.sin(a) ** 3;
        const y =
          (13 * Math.cos(a) -
            5 * Math.cos(a * 2) -
            2 * Math.cos(a * 3) -
            Math.cos(a * 4)) *
            0.031 +
          0.074;
        heart.push([x, y, z]);
      }
      curve(motif, material, heart, radius * 1.081, 60);
    }
  }
}

function casting(parent: T.Group, p: Palette, metal: T.Material) {
  lathe(
    parent,
    metal,
    [
      [0.005, 1.032],
      [0.164, 1.032],
      [0.319, 0.99],
      [0.515, 0.887],
      [0.605, 0.767],
      [0.641, 0.665],
      [0.664, 0.461],
      [0.705, 0.092],
      [0.781, -0.307],
      [0.865, -0.523],
      [0.956, -0.665],
      [1.044, -0.748],
      [1.088, -0.829],
      [1.122, -0.973],
      [1.113, -1.018],
      [1.021, -1.018],
      [0.994, -0.958],
      [0.923, -0.79],
      [0.716, -0.51],
      [0.605, 0.244],
      [0.528, 0.663],
      [0.356, 0.876],
      [0.011, 0.876],
    ],
    72,
  );
  lathe(
    parent,
    p.dark,
    [
      [1.026, -1.008],
      [0.914, -0.701],
      [0.593, 0],
      [0.03, 0.019],
    ],
    36,
  ).material.side = T.DoubleSide;
  for (const [y, r, d] of [
    [0.823, 0.576, 0.021],
    [0.688, 0.645, 0.025],
    [0.618, 0.661, 0.014],
    [-0.393, 0.823, 0.013],
    [-0.717, 1.014, 0.023],
    [-0.759, 1.049, 0.014],
    [-0.981, 1.111, 0.028],
  ]) {
    ring(parent, p.gold, 0, y, 0, r, d, true, 64);
  }
  cylinder(parent, p.gold, 0, 1.051, 0, 0.162, 0.229, 0.087, 28);
  ring(parent, p.gold, 0, 1.267, 0, 0.221, 0.065, false, 32);
  for (let i = 0; i < 12; i++) {
    const ornament = group(parent);
    ornament.rotation.y = (turn * i) / 12;
    const wave: Point[] = [];
    for (let j = 0; j <= 12; j++) {
      const a = (turn * j) / 12;
      const theta = a / 12;
      const y = -0.561 + 0.1 * Math.cos(a);
      const r = 0.9 - (y + 0.56) * 0.551;
      wave.push([r * Math.sin(theta), y, r * Math.cos(theta)]);
    }
    curve(ornament, p.gold, wave, 0.018, 12);
    ball(ornament, p.gold, 0, -0.57, 0.91, 0.036, 0.059, 0.036);
  }
}

const colors = [0x1ba5ff, 0xffb71b, 0xff1d53];

function createBell(
  scene: T.Group,
  p: Palette,
  metal: T.Material,
  idx: number,
) {
  const scale = idx === 1 ? 1.179 : 0.972;
  const pivot = group(scene, (idx - 1) * 2.7, 4.53, 0);
  const target = group(pivot, 0, -1.277 * scale, 0);
  target.scale.setScalar(scale);
  const shell = group(target);
  const gem = lit(colors[idx], 2.42);
  const hot = lit(colors[idx], 6.2);
  casting(shell, p, metal);
  // Bend both sides of the raised inlay around the flared wall of the bell.
  for (const angle of [0, Math.PI]) {
    const face = group(shell);
    symbol(face, p, idx, gem, hot);
    bake(face);
    for (const piece of face.children) {
      if (!(piece instanceof T.Mesh)) {
        continue;
      }
      const pos = piece.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const radius = 0.722 - 0.155 * y + 0.078 * y * y;
        const depth = pos.getZ(i) - 0.804;
        pos.setXYZ(
          i,
          radius * Math.sin(x / radius),
          y,
          depth + radius * Math.cos(x / radius),
        );
      }
      piece.geometry.computeVertexNormals();
    }
    face.rotation.y = angle;
  }
  bake(shell);
  const clapper = group(target);
  cylinder(clapper, p.brass, 0, -0.656, 0, 0.041, 0.056, 1.003, 10);
  mesh(clapper, new T.SphereGeometry(0.218, 24, 16), p.gold, 0, -1.117, 0);
  const glow = radial(colors[idx], 0.415);
  panel(target, glow, 0, 0.036, 0.963, 2.45, 2.45);
  const aura = radial(colors[idx], 0.15);
  panel(target, aura, 0, 0, -0.204, 4.781, 4.781);
  const echo = lit(colors[idx], 3.7);
  echo.transparent = true;
  echo.depthWrite = false;
  echo.blending = T.AdditiveBlending;
  const ripple = ring(target, echo, 0, 0, 0.165, 1.308, 0.017, false, 72);
  let previous = 0;
  let impulseTime = -10;
  return {
    target,
    update(time: number, activity: number) {
      if (activity > previous + 0.08) {
        impulseTime = time;
      }
      previous = activity;
      const elapsed = Math.max(0, time - impulseTime);
      const impact = Math.max(activity, Math.exp(-elapsed * 2.9));
      const sway = Math.sin(time * 1.31 + idx * 1.72) * 0.024;
      pivot.rotation.z = sway + impact * 0.293 * Math.sin(elapsed * 12);
      pivot.rotation.x = impact * 0.14 * Math.sin(elapsed * 8.2);
      clapper.rotation.z =
        -sway + impact * 0.392 * Math.sin(elapsed * 16 + 1.23);
      aura.opacity = 0.05 + impact * 0.79;
      glow.opacity = 0.155 + 0.035 * Math.sin(2 * time + idx) + 0.425 * impact;
      gem.color.setHex(colors[idx]).multiplyScalar(2.42 + 3.1 * impact);
      ripple.visible = elapsed < 0.7;
      ripple.scale.setScalar(0.79 + elapsed * 1.81);
      echo.opacity = Math.max(0, 0.94 - elapsed * 1.28);
    },
  };
}

export function bells(scene: T.Group, stage: T.Group, p: Palette) {
  bellStand(stage, p);
  const brass = hammeredBrass();
  const instruments = colors.map((_, idx) => createBell(scene, p, brass, idx));
  return {
    targets: instruments.map((bell) => bell.target),
    update(time: number, activity: number[]) {
      instruments.forEach((bell, i) => bell.update(time, activity[i] ?? 0));
    },
  };
}
