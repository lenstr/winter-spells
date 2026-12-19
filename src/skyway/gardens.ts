import * as T from "three";
import {
  bake,
  block,
  cylinder,
  group,
  mesh,
  painting,
  rng,
  surface,
} from "../rooms/workshop";
import { mist } from "../art";
import type { Point } from "../land";

const leaves = surface(0x54823b);
const evergreen = surface(0x296044);
const berries = surface(0xef4825);
const petals = surface(0xffbb29);
const timber = surface(0x71352c);
const topiary = new T.IcosahedronGeometry(1, 0);
const lantern = new T.MeshStandardMaterial({
  emissive: 0xff9f28,
  emissiveIntensity: 4.7,
});
const halo = new T.MeshBasicMaterial({
  map: mist,
  color: 0xffad48,
  transparent: true,
  blending: T.AdditiveBlending,
  opacity: 0.72,
  depthWrite: false,
});

function gardenGate(parent: T.Group, lights: T.Group, x: number, z: number) {
  cylinder(parent, timber, x, 1.93, z, 0.12, 0.26, 3.98, 5);
  block(parent, lantern, x, 4.21, z, 0.91, 1.23, 0.91);
  cylinder(parent, timber, x, 4.98, z, 0.04, 1.06, 0.86, 4).rotation.y =
    Math.PI / 4;
  const light = mesh(lights, new T.PlaneGeometry(8, 8), halo, x, 4.21, z);
  light.rotation.x = -Math.PI / 2;
}

function fruitTree(parent: T.Group, x: number, z: number, scale: number) {
  const tree = group(parent, x, 0, z);
  tree.scale.setScalar(scale);
  cylinder(tree, timber, 0, 1.92, 0, 0.22, 0.48, 4.17, 6);
  for (let i = 0; i < 5; i++) {
    const u = Math.sin(i * 2.39);
    const v = Math.cos(i * 2.39);
    const y = 3.55 + i * 0.49;
    const crown = mesh(
      tree,
      topiary,
      i % 2 ? leaves : evergreen,
      u * 1.16,
      y,
      v * 1.16,
    );
    crown.scale.set(2.07, 1.93, 2.1);
    crown.rotation.y = i;
    mesh(tree, topiary, berries, u * 2.98, y + 0.29, v * 2.98).scale.setScalar(
      0.52,
    );
    mesh(tree, topiary, petals, u * 2.19, y + 1.35, v * 2.19).scale.setScalar(
      0.39,
    );
  }
}

// A single transparent patch adds little paths, trampled soil and
// contact shadows without enlarging the valley's real-time shadow map.
function groundCover(
  seed: number,
  homes: Point[],
  shadows: Point[],
  mill?: Point,
) {
  const random = rng(seed);
  return painting(512, 256, (ctx) => {
    ctx.translate(256, 128);
    ctx.scale(6, 6);
    ctx.lineCap = "round";
    function lane(x: number, z: number, endX: number, endZ: number) {
      ctx.beginPath();
      ctx.moveTo(x, z);
      ctx.lineTo(endX, endZ);
      for (const [color, width] of [
        ["#8f5e363f", 4.7],
        ["#d7a163a3", 3.9],
        ["#f0c482d7", 3.2],
      ] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      const span = Math.hypot(endX - x, endZ - z);
      for (let i = 0; i < span * 13; i++) {
        const s = random();
        ctx.fillStyle = i % 2 ? "#60372048" : "#fff7c861";
        ctx.fillRect(
          x + (endX - x) * s + random() * 4 - 2,
          z + (endZ - z) * s + random() * 4 - 2,
          0.31,
          0.28,
        );
      }
    }
    function shadow({ x, z }: Point, r: number) {
      const gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
      gradient.addColorStop(0, "#301434dd");
      gradient.addColorStop(0.58, "#30163291");
      gradient.addColorStop(1, "#30162600");
      ctx.fillStyle = gradient;
      ctx.fillRect(x - r, z - r, r * 2, r * 2);
    }
    lane(-38, -0.5, 38, -0.5);
    for (const home of homes) {
      lane(home.x, 0, home.x, home.z);
      shadow(home, 8.35);
    }
    if (mill) {
      lane(mill.x, 0, mill.x, mill.z);
      shadow(mill, 9.7);
    }
    for (const tree of shadows) {
      shadow(tree, 4.35);
    }
  });
}

export function gardens(
  root: T.Group,
  fixed: T.Group,
  seed: number,
  homes: Point[],
  side: number,
  mill?: Point,
) {
  const random = rng(seed * 784);
  const lights = group(root);
  const trees: Point[] = [];
  for (const [i, home] of homes.entries()) {
    gardenGate(fixed, lights, home.x - 2.27 * side, -2.14);
    const offset = home.x - 7.52 * side;
    if (offset > -38 && offset < 38) {
      const z = home.z + 2.7;
      fruitTree(fixed, offset, z, 0.81 + random() * 0.32);
      trees.push({ x: offset, z });
    }
    const bed = group(fixed, home.x + 3.99 * side, 0, -3.6);
    for (let n = 0; n < 6; n++) {
      const x = side * (n - 2.5) * 0.81;
      mesh(bed, topiary, n % 2 ? leaves : evergreen, x, 0.58, 0).scale.set(
        0.87,
        0.83,
        0.93,
      );
      mesh(
        bed,
        topiary,
        i % 2 ? petals : berries,
        x,
        1.28 + random() * 0.3,
        0,
      ).scale.setScalar(0.41);
    }
  }
  for (const z of [5, 11, 17]) {
    const x = side * (35.5 + random() * 1.42);
    fruitTree(fixed, x, z, 0.73 + random() * 0.38);
    trees.push({ x, z });
  }
  for (const x of [-36, 36]) {
    gardenGate(fixed, lights, x, 2.32);
  }
  bake(lights);
  const path = new T.MeshBasicMaterial({
    map: groundCover(seed, homes, trees, mill),
    transparent: true,
    depthWrite: false,
  });
  const garden = mesh(
    root,
    new T.PlaneGeometry(512 / 6, 256 / 6),
    path,
    0,
    0.031,
    0,
  );
  garden.rotation.x = -Math.PI / 2;
}
