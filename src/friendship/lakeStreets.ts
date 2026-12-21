import * as T from "three";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  lit,
  ring,
  star,
  surface,
} from "../rooms/workshop";
import { cottageFront, openCottages } from "./cottagePlan";
import {
  backZ,
  rearAxis,
  rearLanding,
  rearRun,
  rearWidth,
  sides,
} from "./kingdomPlan";
import { rearSteps, seabed } from "./lakeFloor";
import { floorLevel } from "./palacePassage";

const limestone = surface(0xffe6be, 0.1);
const gold = surface(0xffb354, 0.48, 0.31);
const glazed = [surface(0x398d9e), surface(0x4eaeb6), surface(0x62baba)];
const lapis = surface(0x183465, 0.2, 0.4);
const light = lit(0x80fff8, 1.65);
const stoneTop = floorLevel - 0.075;

function rearStair(root: T.Group, x: number) {
  const landingDepth = backZ - rearLanding;
  const height = stoneTop - seabed;
  const tread = rearRun / rearSteps;
  block(
    root,
    limestone,
    x,
    seabed + height / 2,
    backZ - landingDepth / 2,
    rearWidth,
    height,
    landingDepth,
  );
  for (let i = 0; i < rearSteps; i++) {
    const z = rearLanding - (i + 0.5) * tread;
    const rise = height * (1 - (i + 0.5) / rearSteps);
    const y = seabed + rise;
    block(root, limestone, x, seabed + rise / 2, z, rearWidth, rise, tread);
    block(root, lapis, x, y - 0.124, z, 2.24, 0.28, tread + 0.022);
    block(root, gold, x, y - 0.045, z - tread / 2, rearWidth, 0.055, 0.05);
    for (const side of sides) {
      block(root, gold, x + side * 1.05, y + 0.018, z, 0.064, 0.015, tread);
    }
  }
  for (const side of sides) {
    const edge = x + side * (rearWidth / 2 - 0.1);
    const top = stoneTop + 1.02;
    bar(root, gold, [edge, top, backZ], [edge, top, rearLanding], 0.074);
    bar(
      root,
      gold,
      [edge, top, rearLanding],
      [edge, top - height, rearLanding - rearRun],
      0.074,
    );
    for (let i = 0; i <= rearSteps; i += 2) {
      const z = rearLanding - i * tread;
      const y = top - height * (i / rearSteps);
      cylinder(root, lapis, edge, y - 0.56, z, 0.094, 0.14, 1.15, 8);
      cylinder(root, gold, edge, y, z, 0.186, 0.124, 0.21, 8);
      ball(root, light, edge, y + 0.16, z, i % 6 === 0 ? 0.19 : 0.09);
    }
  }
}

// Lay each course perpendicular to the path, including the bend in
// front of the porch. Small gaps let the animated sand show through.
function lane(root: T.Group, path: T.Curve<T.Vector3>, halfWidth: number) {
  const count = Math.ceil(path.getLength() / 0.66);
  const length = path.getLength() / count;
  for (let row = 0; row < count; row++) {
    const fraction = (row + 0.5) / count;
    const point = path.getPointAt(fraction);
    const tangent = path.getTangentAt(fraction);
    const tile = group(root, point.x, seabed, point.z);
    tile.rotation.y = Math.atan2(tangent.x, tangent.z);
    for (let column = 0; column < 3; column++) {
      const pos = ((column - 1) * 2 * halfWidth) / 3;
      const color =
        glazed[(row * 2 + column + Math.floor(row / 4)) % glazed.length];
      block(tile, color, pos, -0.02, 0, halfWidth * 0.65, 0.081, length * 0.96);
    }
    for (const side of sides) {
      const x = side * (halfWidth + 0.11);
      block(tile, limestone, x, -0.018, 0, 0.19, 0.1, length * 0.92);
      if (row % 3 === 1) {
        block(tile, gold, x, 0.035, 0, 0.12, 0.024, 0.12).rotation.y =
          Math.PI / 4;
      }
    }
  }
}

function compass(root: T.Group, z: number) {
  const center = group(root, 0, seabed, z);
  cylinder(center, lapis, 0, 0, 0, 1.85, 1.88, 0.078, 64);
  for (const radius of [1.29, 1.76]) {
    ring(center, gold, 0, 0.043, 0, radius, 0.035, true, 64);
  }
  for (let i = 0; i < 32; i++) {
    const marker = group(center);
    marker.rotation.y = (i * Math.PI) / 16;
    block(
      marker,
      i % 4 ? limestone : light,
      0,
      0.045,
      1.52,
      0.052,
      0.014,
      i % 4 ? 0.113 : 0.31,
    );
  }
  const rose = star(center, gold, 0, 0.052, 0, 1.19);
  rose.rotation.x = -Math.PI / 2;
  const inlay = star(center, light, 0, 0.06, 0, 0.7);
  inlay.rotation.x = -Math.PI / 2;
}

export function lakeStreets() {
  const root = new T.Group();
  root.name = "Жемчужная площадь и спуски к гроту";
  const plaza = 23.55;
  lane(
    root,
    new T.LineCurve3(
      new T.Vector3(0, 0, plaza - 1.1),
      new T.Vector3(0, 0, 13.49),
    ),
    1.27,
  );
  for (const { x } of openCottages) {
    const sign = Math.sign(x);
    lane(
      root,
      new T.CatmullRomCurve3([
        new T.Vector3(sign * 1.3, 0, plaza),
        new T.Vector3(sign * 8, 0, 22.83),
        new T.Vector3(sign * 12.55, 0, 21.3),
        new T.Vector3(x, 0, 19.66),
        new T.Vector3(x, 0, cottageFront + 0.02),
      ]),
      0.93,
    );
  }
  compass(root, plaza);
  for (const side of sides) {
    rearStair(root, side * rearAxis);
  }
  bake(root);
  return root;
}
