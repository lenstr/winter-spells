import * as T from "three";
import type { Season } from "../calendar";
import {
  bake,
  block,
  cylinder,
  group,
  panel,
  rng,
  surface,
  turn,
} from "../rooms/workshop";
import { cottage } from "./cottages";
import { herd } from "./herd";
import { gardens } from "./gardens";

// Each clearing sits on the inside of a bend in the river. Keep the
// pastures on the side facing the flight path.
export const homesteads = [
  { x: 244, z: 25, y: 3.3, stock: "cow", mill: true },
  { x: 369, z: -37, y: 5.5, stock: "sheep", mill: false },
  { x: 520, z: 26, y: 4.2, stock: "sheep", mill: true },
  { x: 670, z: -25, y: 3.6, stock: "cow", mill: true },
  { x: 818, z: 18, y: 5.1, stock: "cow", mill: false },
  { x: 999, z: -16, y: 4.8, stock: "sheep", mill: true },
  { x: 1458, z: 14, y: 4.3, stock: "cow", mill: true },
  { x: 1570, z: -14, y: 3.4, stock: "sheep", mill: false },
  { x: 1695, z: 14, y: 3.8, stock: "sheep", mill: true },
] as const;
type Farm = (typeof homesteads)[number];

export function clearingEdge(farm: Farm, x: number, z: number) {
  return Math.max(Math.abs(x - farm.x) - 41, Math.abs(z - farm.z) - 22);
}

const wood = surface(0x643232);
const rails = surface(0xb87542);
const sails = surface(0xffedb5);
const clay = surface(0xba3930);
const chalk = surface(0xffe6ba);
const slate = surface(0x2d4863);
slate.userData.snowRoof = true;
const lamp = new T.MeshStandardMaterial({
  color: 0xffe18a,
  emissive: 0xffad33,
  emissiveIntensity: 3.2,
});
const thatch = surface(0xe2922d);
const fields = [0xb98441, 0x699e43, 0xefaf4b, 0x985e3a].map((color) =>
  surface(color),
);
fields[1].userData.snowRoof = true;
fields[2].userData.snowRoof = true;

// Sharing coloured vertices keeps each hamlet down to a masonry batch,
// a roof batch that can turn white in winter, and the glowing windows.
const masonry = new T.MeshLambertMaterial({ vertexColors: true });
const windows = new T.MeshBasicMaterial({ color: new T.Color(3.8, 1.8, 0.43) });
const snow = new T.MeshLambertMaterial({ color: 0xe9efff });
function pack(model: T.Group) {
  model.traverse((child) => {
    if (!(child instanceof T.Mesh)) {
      return;
    }
    const finish: T.MeshStandardMaterial = child.material;
    if (finish.emissive.getHex() !== 0) {
      child.material = windows;
      return;
    }
    const geometry: T.BufferGeometry = child.geometry.clone();
    const count = geometry.getAttribute("position").count;
    const tint = new T.BufferAttribute(new Float32Array(count * 3), 3);
    const { r, g, b } = finish.color;
    for (let i = 0; i < count; i++) {
      tint.setXYZ(i, r, g, b);
    }
    geometry.setAttribute("color", tint);
    child.geometry = geometry;
    child.material = finish.userData.snowRoof ? tiles : masonry;
  });
  bake(model);
  return model.children.find(
    (child) => child instanceof T.Mesh && child.material === tiles,
  ) as T.Mesh | undefined;
}
const tiles = masonry.clone();

function windmill(
  buildings: T.Group,
  moving: T.Group,
  x: number,
  z: number,
  facing: number,
) {
  const tower = group(buildings, x, 0, z);
  tower.rotation.y = facing;
  cylinder(tower, chalk, 0, 7.65, 0, 3.55, 5, 15.4, 12);
  cylinder(tower, wood, 0, 0.55, 0, 5.04, 5.24, 1.26, 12);
  cylinder(tower, clay, 0, 13.3, 0, 3.91, 4.14, 2.1, 12);
  cylinder(tower, slate, 0, 18, 0, 0.36, 5.18, 5.69, 12);
  cylinder(tower, thatch, 0, 20.86, 0, 0.51, 0.85, 0.97, 8);
  cylinder(tower, wood, 0, 6.1, 0, 5.88, 5.7, 0.55, 12);
  cylinder(tower, wood, 0, 15.22, 0, 5.04, 4.41, 0.55, 12);
  for (let i = 0; i < 12; i++) {
    const wall = group(tower);
    wall.rotation.y = (i * turn) / 12;
    block(wall, wood, 0, 6.98, 5.71, 0.19, 1.6, 0.19);
    block(wall, rails, 0, 7.65, 5.51, 3.05, 0.22, 0.31);
    if (i % 2 === 0) {
      for (const height of [3.2, 10.05]) {
        const face = group(wall, 0, height, 4.89 - height * 0.095);
        face.rotation.x = -0.093;
        block(face, wood, 0, 0, 0, 1.92, 2.64, 0.29);
        panel(face, lamp, 0, 0, 0.16, 1.41, 2.16);
        block(face, wood, 0, 0, 0.23, 1.51, 0.19, 0.18);
      }
    }
  }
  const cap = group(moving, x, 13.6, z);
  cap.rotation.y = facing;
  const wheel = group(cap, 0, 0, 6.52);
  cylinder(wheel, wood, 0, 0, -1.34, 0.59, 0.59, 4.47, 8).rotation.x =
    Math.PI / 2;
  cylinder(wheel, thatch, 0, 0, 0.63, 0.81, 1.08, 0.77, 8).rotation.x =
    Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const blade = group(wheel);
    blade.rotation.z = (i * Math.PI) / 2;
    block(blade, wood, 0, 5.64, 0, 0.48, 11.44, 0.4);
    block(blade, sails, 1.26, 7.56, 0, 2.23, 7.5, 0.17);
    block(blade, clay, 1.26, 10.58, 0, 2.23, 0.96, 0.24);
    block(blade, rails, 2.4, 7.6, 0, 0.19, 7.76, 0.27);
    for (let k = 0; k < 5; k++) {
      block(blade, rails, 1.31, 3.79 + k * 1.9, 0, 2.39, 0.12, 0.28);
    }
  }
  pack(wheel);
  return wheel;
}

function pasture(parent: T.Group) {
  block(parent, fields[1], 0, -0.064, 0, 29, 0.17, 17);
  for (const side of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      block(parent, wood, 2.9 * i, 0.95, side * 8.52, 0.34, 2, 0.34);
    }
    for (let i = -2; i <= 2; i++) {
      block(parent, wood, side * 14.5, 0.95, 2.84 * i, 0.34, 2, 0.34);
    }
    for (const y of [0.61, 1.53]) {
      block(parent, rails, 0, y, side * 8.52, 29.24, 0.26, 0.22);
      block(parent, rails, side * 14.5, y, 0, 0.22, 0.26, 17.13);
    }
  }
}

function hay(parent: T.Group, x: number, z: number) {
  const bale = group(parent, x, 1.27, z);
  bale.rotation.z = Math.PI / 2;
  cylinder(bale, thatch, 0, 0, 0, 1.3, 1.3, 2.83, 10);
  for (const side of [-1, 1]) {
    cylinder(bale, rails, 0, 0.88 * side, 0, 1.35, 1.35, 0.14, 10);
  }
}

function crops(parent: T.Group, x: number, z: number) {
  block(parent, fields[3], x, 0.03, z, 17.85, 0.12, 14);
  for (let i = -5; i <= 5; i++) {
    block(
      parent,
      fields[i % 3 === 0 ? 1 : 2],
      x + i * 1.55,
      0.32,
      z,
      1.28,
      0.68,
      13.41,
    );
  }
}

const puffShape = new T.IcosahedronGeometry(1, 1);
const steam = new T.MeshBasicMaterial({
  color: 0xffeddf,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
});
function chimneySmoke(parent: T.Group, tips: T.Vector3[]) {
  const puffs = new T.InstancedMesh(puffShape, steam, tips.length * 6);
  puffs.frustumCulled = false;
  parent.add(puffs);
  const transform = new T.Object3D();
  return (time: number) => {
    for (let i = 0; i < puffs.count; i++) {
      const origin = tips[Math.floor(i / 6)];
      const age = (time * 0.26 + i / 6 + origin.z * 0.84 + 50) % 1;
      const radius = 0.36 + 1.24 * Math.sin(age * Math.PI * 0.87);
      transform.position.copy(origin);
      transform.position.x += age * age * 7;
      transform.position.y += age * 9;
      transform.position.z += age * Math.sin(time * 1.4 + origin.x + 3 * age);
      transform.scale.setScalar(
        radius * (1 - T.MathUtils.smoothstep(age, 0.71, 1)),
      );
      transform.updateMatrix();
      puffs.setMatrixAt(i, transform.matrix);
    }
    puffs.instanceMatrix.needsUpdate = true;
  };
}

export function homestead(parent: T.Group, farm: Farm) {
  const root = group(parent, farm.x, farm.y, farm.z);
  root.name = "Ферма · " + farm.x;
  if (farm.z > 0) {
    root.rotation.y = Math.PI;
  }
  const random = rng(farm.x * 91);
  const fixed = group(root);
  const side = random() < 0.5 ? 1 : -1;
  const barnRow = side * 16;
  const sheepfold = group(fixed, barnRow, 0, 10.2);
  pasture(sheepfold);
  const animals = group(root, barnRow, 0.035, 10.2);
  const graze = herd(animals, farm.stock, farm.x);
  const tips: T.Vector3[] = [];
  const millX = -side * 26;
  const millZ = random() > 0.5 ? -7 : 8;
  const mill = farm.mill
    ? windmill(fixed, root, millX, millZ, -1.18 - root.rotation.y)
    : undefined;
  const homes = farm.mill ? [32, 17, 2] : [32, 17, 2, -14, -30];
  const plots = homes.map((offset, i) => {
    const x = side * offset;
    const z = -10 - random() * 3.8;
    const house = group(fixed, x, 0, z);
    house.rotation.y = (random() - 0.5) * 0.82;
    const tip = cottage(house, i === 0 ? 3 : (i + farm.x) % 3);
    house.updateMatrix();
    tips.push(tip.applyMatrix4(house.matrix));
    return { x, z };
  });
  gardens(
    root,
    fixed,
    farm.x,
    plots,
    side,
    mill ? { x: millX, z: millZ } : undefined,
  );
  crops(fixed, millX, !mill || millZ < 0 ? 11 : -11);
  for (let i = 0; i < 3; i++) {
    hay(fixed, -side * 7.7, 6 + i * 3.58);
  }
  const roof = pack(fixed);
  const smoke = chimneySmoke(root, tips);
  return (time: number, season: Season) => {
    if (roof) {
      roof.material = season === "winter" ? snow : tiles;
    }
    if (mill) {
      mill.rotation.z = time * (0.62 + 0.07 * (farm.x % 5)) + farm.x;
    }
    smoke(time);
    graze(time);
  };
}
