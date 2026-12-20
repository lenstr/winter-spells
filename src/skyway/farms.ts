import * as T from "three";
import type { Season } from "../calendar";
import {
  bake,
  block,
  cylinder,
  group,
  panel,
  surface,
  turn,
} from "../rooms/workshop";
import { cottage } from "./cottages";
import { herd } from "./herd";
import { gardens } from "./gardens";
import type { groves } from "./groves";
import { projectFinish } from "./masonry";
import { farmLayout, type Farm } from "./farmPlan";
import { harvest } from "./harvest";
import { farmStall } from "./homestead";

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
const grass = surface(0x699e43);
const pastureGround = new T.MeshLambertMaterial();
const wheelFinish = new T.MeshLambertMaterial({ vertexColors: true });

// Keep the glowing windows, masonry, snowy roofs and pasture in separate
// batches, even when they share one footprint.
const masonry = new T.MeshLambertMaterial({ vertexColors: true });
const windows = new T.MeshBasicMaterial({ color: new T.Color(3.8, 1.8, 0.43) });
const snow = new T.MeshLambertMaterial({ color: 0xe9efff });
function pack(model: T.Group) {
  bake(model, undefined, (finish) => {
    if (finish.transparent) {
      return { material: finish };
    }
    if (finish === grass) {
      return { material: pastureGround };
    }
    if (finish.emissive.getHex() !== 0) {
      return { material: windows };
    }
    return {
      material: finish.userData.snowRoof ? tiles : masonry,
      tint: finish.color,
    };
  });
  for (const piece of model.children) {
    if (
      piece instanceof T.Mesh &&
      (piece.material === masonry || piece.material === tiles)
    ) {
      projectFinish(piece, piece.material === tiles);
    }
  }
  return model.children.find(
    (child) => child instanceof T.Mesh && child.material === tiles,
  ) as T.Mesh | undefined;
}
const tiles = masonry.clone();

function millDoor(root: T.Group, x: number, z: number) {
  const porch = group(root, x, 0, z + Math.sign(z) * 0.09);
  porch.rotation.y = z < 0 ? 0 : Math.PI;
  block(porch, wood, 0, 1.7, 5.01, 2.74, 3.45, 0.61);
  for (let i = -3; i <= 3; i++) {
    block(porch, rails, i * 0.318, 1.55, 5.31, 0.297, 3.06, 0.15);
  }
  for (const y of [0.52, 2.8]) {
    block(porch, wood, 0, y, 5.39, 2.2, 0.16, 0.09);
    for (const offset of [-0.88, 0.88]) {
      block(porch, thatch, offset, y, 5.45, 0.08, 0.08, 0.04);
    }
  }
  block(porch, thatch, 0, 3.33, 5.22, 3.14, 0.18, 0.66);
  block(porch, thatch, 0.8, 1.25, 5.5, 0.21, 0.18, 0.25);
  panel(porch, lamp, 0, 2, 5.4, 0.78, 0.78).rotation.z = Math.PI / 4;
  for (const angle of [0, Math.PI / 2]) {
    panel(porch, wood, 0, 2, 5.42, 0.065, 1.18).rotation.z = angle;
  }
}

function windmill(
  buildings: T.Group,
  moving: T.Group,
  x: number,
  z: number,
  facing: number,
) {
  millDoor(buildings, x, z);
  const tower = group(buildings, x, 0, z);
  tower.rotation.y = facing;
  cylinder(tower, chalk, 0, 7.65, 0, 3.55, 5, 15.4, 12);
  cylinder(tower, wood, 0, 0.55, 0, 5.04, 5.24, 1.26, 12);
  cylinder(tower, clay, 0, 13.3, 0, 3.91, 4.14, 2.1, 12);
  cylinder(tower, rails, 0, 1.15, 0, 5.2, 5.23, 0.17, 12);
  cylinder(tower, thatch, 0, 12.31, 0, 4.2, 4.25, 0.19, 12);
  cylinder(tower, thatch, 0, 14.33, 0, 4, 4.04, 0.15, 12);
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
        if (
          height < 4 &&
          Math.cos(facing + wall.rotation.y) * Math.sign(z) < -0.85
        ) {
          continue;
        }
        const face = group(wall, 0, height, 4.89 - height * 0.095);
        face.rotation.x = -0.093;
        block(face, wood, 0, 0, 0, 1.92, 2.64, 0.29);
        panel(face, lamp, 0, 0, 0.16, 1.41, 2.16);
        block(face, wood, 0, 0, 0.23, 1.51, 0.14, 0.18);
        block(face, wood, 0, 0, 0.22, 0.13, 2.24, 0.12);
        block(face, rails, 0, -1.26, 0.13, 2.19, 0.19, 0.51);
        block(face, rails, 0, 1.26, 0.13, 2.13, 0.17, 0.42);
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
  bake(wheel, undefined, (finish) => ({
    material: wheelFinish,
    tint: finish.color,
  }));
  return wheel;
}

function pasture(parent: T.Group, farm: Farm, gateSide: number) {
  block(parent, grass, 0, -0.064, 0, 29, 0.17, 17);
  for (const side of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      block(parent, wood, 2.9 * i, 0.95, side * 8.52, 0.34, 2, 0.34);
    }
    for (let i = -2; i <= 2; i++) {
      block(parent, wood, side * 14.5, 0.95, 2.84 * i, 0.34, 2, 0.34);
    }
    for (const y of [0.61, 1.53]) {
      const gap = side < 0 ? 2.9 : 0;
      block(
        parent,
        rails,
        (gateSide * gap) / 2,
        y,
        side * 8.52,
        29.24 - gap,
        0.26,
        0.22,
      );
      block(parent, rails, side * 14.5, y, 0, 0.22, 0.26, 17.13);
    }
  }
  farmStall(parent, farm, gateSide);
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

export function* homestead(farm: Farm, forest: ReturnType<typeof groves>) {
  const parent = new T.Group();
  const root = group(parent, farm.x, farm.y, farm.z);
  root.name = "Ферма · " + farm.x;
  if (farm.z > 0) {
    root.rotation.y = Math.PI;
  }
  const {
    side,
    millX,
    millZ,
    pasture: pen,
    crops,
    plots,
    garden,
  } = farmLayout(farm);
  const fixed = group(root);
  const sheepfold = group(fixed, pen.x, 0, pen.z);
  pasture(sheepfold, farm, side);
  const animals = group(root, pen.x, 0.035, pen.z);
  const graze = herd(animals, farm.stock, farm.x);
  yield;
  const tips: T.Vector3[] = [];
  const mill = farm.mill
    ? windmill(fixed, root, millX, millZ, -1.18 - root.rotation.y)
    : undefined;
  for (const { x, z, yaw, variant } of plots) {
    const house = group(fixed, x, 0, z);
    house.rotation.y = yaw;
    const tip = cottage(house, variant);
    house.updateMatrix();
    tips.push(tip.applyMatrix4(house.matrix));
  }
  yield;
  const dressGarden = gardens(
    root,
    forest,
    fixed,
    farm.x,
    plots,
    side,
    garden,
    mill ? { x: millX, z: millZ } : undefined,
  );
  const dressField = harvest(root, side, crops.x, crops.z);
  yield;
  const roof = pack(fixed);
  const smoke = chimneySmoke(root, tips);
  function animate(time: number, season: Season) {
    if (roof) {
      roof.material = season === "winter" ? snow : tiles;
    }
    if (mill) {
      mill.rotation.z = time * (0.62 + 0.07 * (farm.x % 5)) + farm.x;
    }
    pastureGround.color.setHex(
      season === "winter" ? 0xe9efff : grass.color.getHex(),
    );
    dressField(season);
    dressGarden(season);
    smoke(time);
    graze(time);
  }
  return { root: parent, animate };
}
