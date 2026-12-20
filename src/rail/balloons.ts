import * as T from "three";
import { markLantern } from "../lanterns";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  mesh,
  panel,
  ring,
  rng,
  star,
  turn,
} from "../rooms/workshop";
import type { Paint } from "./villageCraft";
import type { TownObstacle } from "./townPlan";

function envelope() {
  const profile = [
    [0.66, 3.8],
    [0.84, 4.23],
    [1.77, 5.17],
    [2.76, 6.45],
    [3.22, 7.63],
    [3.38, 8.85],
    [3.11, 10.05],
    [2.42, 10.96],
    [1.46, 11.65],
    [0.5, 12.02],
    [0, 12.08],
  ];
  const geometry = new T.BufferGeometry();
  const positions: number[] = [];
  const colour: number[] = [];
  const faces: number[] = [];
  const silk = new T.Color();
  for (let row = 0; row < profile.length; row++) {
    const [radius, y] = profile[row];
    for (let i = 0; i < 96; i++) {
      const angle = (turn * i) / 96;
      const seam = i % 6 === 0;
      const fold = seam ? 0.947 : 1 - 0.017 * Math.cos(angle * 16);
      positions.push(
        radius * fold * Math.cos(angle),
        y,
        radius * fold * Math.sin(angle),
      );
      const fabric = [0xf65c48, 0xffcb70, 0x33b5a2, 0xf6d785][
        Math.floor(i / 6) % 4
      ];
      silk.setHex(seam || row === 1 || row === 9 ? 0xa75036 : fabric);
      colour.push(silk.r, silk.g, silk.b);
      if (row === 0) {
        continue;
      }
      const a = i + (row - 1) * 96;
      const b = ((i + 1) % 96) + (row - 1) * 96;
      faces.push(a, a + 96, b, b, a + 96, b + 96);
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.7,
      emissive: 0x2d0b06,
    }),
  );
}

function balloon(parent: T.Group, p: Paint) {
  const root = group(parent);
  const wood = group(root);
  root.add(envelope());
  cylinder(wood, p.wood, 0, 0.07, 0, 1.67, 1.51, 0.14, 24);
  for (let j = 0; j < 8; j++) {
    const a = (turn * j) / 8;
    const beam = group(wood);
    beam.rotation.y = a;
    block(beam, p.wood, 0, 0.54, 1.51, 1.266, 0.92, 0.088);
    block(beam, p.berry, 0, 0.53, 1.57, 1.11, 0.62, 0.071);
    for (const y of [0.19, 0.9, 1.02]) {
      block(beam, p.brass, 0, y, 1.59, 1.34, 0.067, 0.089);
    }
    star(beam, p.brass, 0, 0.54, 1.616, 0.266);
    for (const y of [0.42, 0.68]) {
      block(beam, p.brass, 0, y, 1.61, 1.19, 0.029, 0.025);
    }
    bar(beam, p.iron, [0.62, 0.19, 1.49], [0.62, 2.88, 1.49], 0.037);
    bar(beam, p.iron, [0.62, 2.88, 1.49], [0.36, 5.67, 1.91], 0.024);
    ball(beam, p.brass, 0.62, 2.88, 1.49, 0.103);
    star(beam, p.pale, 0, 8.22, 3.28, 0.54, 4);
  }
  ring(wood, p.brass, 0, 3.81, 0, 0.694, 0.084, true);
  ring(wood, p.brass, 0, 6.46, 0, 2.76, 0.067, true);
  ring(wood, p.brass, 0, 10.96, 0, 2.43, 0.052, true);
  ball(wood, p.lamp, 0, 3.78, 0, 0.398, 0.65, 0.398);
  bake(wood);
  return root;
}

const avenue = [-23, -16, -9, -3.6, 3.6, 9, 16, 23].flatMap((x) =>
  [-43.35, -50.5].map((z) => ({ x, z })),
);
const copse = [-44, -32, -21, -13, 13, 21, 32, 44].flatMap((x) =>
  [-58, -68].map((z) => ({ x, z: z + Math.sin(x) * 1.5 })),
);
export const festivalBlocks: TownObstacle[] = [
  ...avenue.map((point) => ({ ...point, radius: 0.39 })),
  ...copse.map((point) => ({ ...point, radius: 0.82 })),
  { x: 0, z: -64.6, radius: 1.75 },
];

function festoon(parent: T.Group, p: Paint, x: number, z: number) {
  cylinder(parent, p.wood, x, 2.85, z, 0.105, 0.168, 5.7, 8);
  cylinder(parent, p.stone, x, 0.21, z, 0.37, 0.427, 0.58, 8);
  for (const height of [0.53, 0.79, 4.97, 5.38]) {
    cylinder(parent, p.brass, x, height, z, 0.183, 0.183, 0.106, 8);
  }
  markLantern(ball(parent, p.lamp, x, 5.78, z, 0.2));
  panel(parent, p.shadow, x, 0.022, z, 2.3, 1.7).rotation.x = -Math.PI / 2;
  for (let k = 0; k < 4; k++) {
    const a = k / 4;
    const y = 5.43 - 1.11 * Math.sin(Math.PI * a);
    const top = 5.43 - 1.11 * Math.sin(Math.PI * (a + 0.25));
    const u = z - 7.15 * a;
    bar(parent, p.iron, [x, y, u], [x, top, u - 7.15 / 4], 0.024);
    const lantern = group(parent, x, (y + top) / 2 - 0.45, u - 7.15 / 8);
    ball(lantern, k % 2 ? p.berry : p.blossoms, 0, 0, 0, 0.356, 0.407, 0.34);
    markLantern(cylinder(lantern, p.lamp, 0, 0, 0, 0.355, 0.355, 0.19, 12));
    for (const sign of [-1, 1]) {
      cylinder(lantern, p.brass, 0, sign * 0.352, 0, 0.231, 0.231, 0.11, 8);
    }
    cylinder(lantern, p.berry, 0, -0.563, 0, 0.036, 0.055, 0.333, 6);
  }
}

export function* festival(root: T.Group, p: Paint) {
  const fixed = group(root);
  for (const { x, z } of avenue) {
    if (z > -47) {
      festoon(fixed, p, x, z);
    } else {
      cylinder(fixed, p.wood, x, 2.85, z, 0.105, 0.168, 5.7, 8);
      cylinder(fixed, p.brass, x, 0.27, z, 0.34, 0.43, 0.54, 8);
      markLantern(ball(fixed, p.lamp, x, 5.78, z, 0.21));
    }
  }
  const rand = rng(795);
  const crown = new T.IcosahedronGeometry(1, 1);
  for (const { x, z } of copse) {
    const tree = group(fixed, x, 0, z);
    panel(tree, p.shadow, 0, 0.023, 0, 9, 8).rotation.x = -Math.PI / 2;
    cylinder(tree, p.wood, 0, 1.61, 0, 0.21, 0.5, 3.28, 9);
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.39;
      const reach = i === 0 ? 0 : 1.7 + rand() * 1.34;
      const u = Math.cos(angle) * reach;
      const v = Math.sin(angle) * reach;
      const y = i === 0 ? 6.73 : 3.72 + rand() * 2.13;
      bar(tree, p.wood, [0, 1.84, 0], [u, y, v], 0.134);
      const leaf = mesh(tree, crown, i % 3 ? p.blossoms : p.leaves, u, y, v);
      leaf.scale.set(1.82 + rand() * 0.58, 1.44 + rand() * 0.48, 1.87);
      leaf.rotation.y = angle;
      for (let j = 0; j < 6; j++) {
        ball(
          tree,
          j % 2 ? p.pale : p.blossoms,
          u + Math.cos(j) * 1.74,
          y + rand() - 0.39,
          v + Math.sin(j) * 1.7,
          0.18,
        );
      }
    }
  }
  const base = group(fixed, 0, 0, -64.6);
  cylinder(base, p.wood, 0, 0.032, 0, 3.02, 3.09, 0.088, 32);
  for (const r of [2.28, 2.87]) {
    ring(base, p.brass, 0, 0.085, 0, r, 0.055, true);
  }
  yield;
  bake(fixed);
  yield;
  const main = balloon(root, p);
  const haze = panel(root, p.shadow, 0, 0.1, -64.6, 6.8, 6.8);
  haze.rotation.x = -Math.PI / 2;
  const fleet = [
    [-23, -56, 8, 0.64],
    [32, -63, 3.3, 0.69],
    [-44, -74, 15, 0.89],
    [16, -80, 13, 0.56],
  ].map(([x, z, y, size]) => {
    const model = main.clone();
    model.scale.setScalar(size);
    model.position.set(x, y, z);
    root.add(model);
    return { model, y };
  });
  return (time: number, flight?: T.Vector3) => {
    if (flight) {
      main.position.copy(flight);
    } else {
      main.position.set(0, 0.34 + 0.15 * Math.sin(time * 1.6), -64.6);
    }
    haze.position.x = main.position.x;
    haze.position.z = main.position.z;
    haze.position.y = main.position.y > 1 ? 0.05 : 0.116;
    for (const [index, { model, y }] of fleet.entries()) {
      model.position.y = y + 1.91 * Math.sin(0.39 * time + index * 2);
      model.rotation.y = 0.128 * time + index * 0.8;
    }
  };
}
