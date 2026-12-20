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
import type { Season } from "../calendar";
import type { groves } from "./groves";
import { cullStatic } from "../visibility";
import type { Point } from "../land";
import type { Garden } from "./farmPlan";

const brass = surface(0xd38f37);
const iron = surface(0x28394d);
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
  cylinder(parent, iron, x, 0.29, z, 0.32, 0.41, 0.65, 8);
  cylinder(parent, brass, x, 0.64, z, 0.36, 0.41, 0.12, 8);
  cylinder(parent, timber, x, 2.12, z, 0.13, 0.21, 3.05, 8);
  cylinder(parent, brass, x, 3.45, z, 0.22, 0.2, 0.14, 8);
  cylinder(parent, iron, x, 3.62, z, 0.41, 0.19, 0.24, 4).rotation.y =
    Math.PI / 4;
  block(parent, lantern, x, 4.12, z, 0.52, 0.79, 0.52);
  for (const side of [-1, 1]) {
    const frame = group(parent, x, 4.12, z);
    if (side < 0) {
      frame.rotation.y = Math.PI / 2;
    }
    for (const direction of [-1, 1]) {
      block(
        parent,
        iron,
        x + 0.26 * direction,
        4.12,
        z + 0.26 * side,
        0.052,
        0.86,
        0.052,
      );
      for (const face of [-1, 1]) {
        block(frame, iron, 0, 0, 0.267 * face, 0.035, 0.94, 0.043).rotation.z =
          0.57 * direction;
      }
    }
  }
  block(parent, brass, x, 4.52, z, 0.68, 0.071, 0.68);
  cylinder(parent, iron, x, 4.75, z, 0.075, 0.63, 0.44, 4).rotation.y =
    Math.PI / 4;
  cylinder(parent, brass, x, 5, z, 0.029, 0.09, 0.24, 6);
  const light = mesh(lights, new T.PlaneGeometry(7, 7), halo, x, 4.12, z);
  light.rotation.x = -Math.PI / 2;
}

// Reuse the valley leaf sprays for the orchard and low hedges. Keep the
// berries in a separate batch to hide them when winter arrives.
function orchard(
  root: T.Group,
  forest: ReturnType<typeof groves>,
  { trees, beds }: Garden,
  side: number,
) {
  const count = trees.length + 6 * beds.length;
  const crowns = new T.InstancedMesh(
    forest.shapes[1],
    forest.materials[1],
    count,
  );
  const fruit = new T.InstancedMesh(
    topiary,
    new T.MeshLambertMaterial(),
    count * 5,
  );
  const pose = new T.Object3D();
  let index = 0;
  let fruits = 0;
  function plant(
    x: number,
    z: number,
    width: number,
    height: number,
    hedge: boolean,
  ) {
    pose.position.set(x, hedge ? -0.41 : 0, z);
    pose.scale.set(width, height, width);
    pose.rotation.y = index * 2.4;
    pose.updateMatrix();
    crowns.setMatrixAt(index++, pose.matrix);
    for (let i = 0; i < 5; i++) {
      const angle = 2.4 * i + index;
      const radius = width * (0.27 + 0.049 * (i % 2));
      pose.position.set(
        x + Math.cos(angle) * radius,
        height * (0.52 + i * 0.051) - (hedge ? 0.35 : 0),
        z + Math.sin(angle) * radius,
      );
      pose.scale.setScalar(hedge ? 0.11 : 0.16);
      pose.updateMatrix();
      fruit.setMatrixAt(fruits++, pose.matrix);
    }
  }
  for (const { x, z, scale } of trees) {
    plant(x, z, 7.72 * scale, 7.83 * scale, false);
  }
  for (const plot of beds) {
    plot.flowers.forEach((height, n) => {
      plant(
        plot.x + side * (n - 2.5) * 0.81,
        plot.z,
        2.14,
        height * 1.49,
        true,
      );
    });
  }
  root.add(crowns, fruit);
  crowns.receiveShadow = true;
  cullStatic(crowns);
  cullStatic(fruit);
  const palette = {
    autumn: [0xd06823, 0x7f902e],
    winter: [0xcad4ff, 0x9ebcca],
    spring: [0xffb4d7, 0xec8faa],
    summer: [0x6bb136, 0x3c8d40],
  };
  let current: Season | undefined;
  const tone = new T.Color();
  return (season: Season) => {
    if (current === season) {
      return;
    }
    current = season;
    const [leaf, hedge] = palette[season];
    for (let i = 0; i < count; i++) {
      tone.setHex(i < trees.length ? leaf : hedge);
      crowns.setColorAt(i, tone.multiplyScalar(0.82 + 0.11 * (i % 4)));
    }
    crowns.instanceColor!.needsUpdate = true;
    fruit.visible = season !== "winter";
    fruit.material.color.setHex(season === "spring" ? 0xfff0da : 0xea3025);
  };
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
  forest: ReturnType<typeof groves>,
  fixed: T.Group,
  seed: number,
  homes: Point[],
  side: number,
  gardenPlan: Garden,
  mill?: Point,
) {
  const { gates, trees } = gardenPlan;
  const lights = group(root);
  for (const post of gates) {
    gardenGate(fixed, lights, post.x, post.z);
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
  return orchard(root, forest, gardenPlan, side);
}
