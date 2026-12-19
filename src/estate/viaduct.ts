import * as T from "three";
import { railway, viaductPiers } from "../land";
import {
  Scenery,
  bronze,
  candle,
  cone,
  cube,
  gold,
  ivory,
  lamp,
  lit,
  masonry,
  mist,
  pebble,
  plane,
  rod,
  snow,
  standard,
  star,
  tau,
  timber,
} from "../art";

// The express follows a circular track on the far ridge. Every carriage
// takes the tangent at its own axle, also when the train rounds the bend.
const { radius, centre, span, towerOffset } = railway;
const grade = 17.93;
const stone = masonry(1.7, 3.8, 0xa9a0bb);
const slate = standard(0x282e59);
const enamel = standard(0x245357, 0.42, 0.31);
const iron = standard(0x202136, 0.43, 0.53);
const windows = lit(0xff9f37, 4.2);

function locate(set: Scenery, s: number) {
  const a = s / radius;
  set.frame
    .makeRotationY(a)
    .setPosition(radius * Math.sin(a), 0, centre + radius * Math.cos(a));
}

function spanArch() {
  const shape = new T.Shape();
  shape.moveTo(-span / 2, 0);
  shape.lineTo(-5.09, 0);
  shape.bezierCurveTo(-5.09, 2.44, -3.42, 5.17, 0, 6.45);
  shape.bezierCurveTo(3.42, 5.17, 5.09, 2.44, 5.09, 0);
  shape.lineTo(span / 2, 0);
  shape.lineTo(span / 2, 8.35);
  shape.lineTo(-span / 2, 8.35);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 4.08,
    bevelEnabled: false,
    curveSegments: 10,
  });
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 11);
  }
  return geometry;
}

function watchtower(set: Scenery, x: number, y: number) {
  set.put(rod, stone, x, y * 0.5 - 0.1, -towerOffset, 2.15, y + 0.2, 2.15);
  for (const height of [y - 4.7, y - 3.98, y - 0.77, y]) {
    set.put(rod, ivory, x, height, -towerOffset, 2.34, 0.319, 2.34);
  }
  set.put(cone, slate, x, y + 3.46, -towerOffset, 2.73, 7.23, 2.73);
  set.put(cone, snow, x, y + 4.09, -towerOffset, 2.373, 6.257, 2.373);
  set.put(pebble, gold, x, y + 7.437, -towerOffset, 0.24);
  set.put(rod, bronze, x, y + 7.19, -towerOffset, 0.081, 1.81, 0.081);
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8;
    const px = x + 2.132 * Math.sin(a);
    const pz = -towerOffset + 2.132 * Math.cos(a);
    set.put(cube, timber, px, y - 2.37, pz, 0.866, 2.639, 0.28, 0, a);
    set.put(cube, lamp, px, y - 2.41, pz, 0.655, 2.248, 0.351, 0, a);
    set.put(cube, bronze, px, y - 2.38, pz, 0.092, 2.28, 0.39, 0, a);
  }
}

function tunnel(set: Scenery, side: number) {
  const approach = 114.66 * side;
  const a = approach / radius;
  set.frame
    .makeRotationY(a - (side * Math.PI) / 2)
    .setPosition(radius * Math.sin(a), 0, centre + radius * Math.cos(a));
  for (const s of [-1, 1]) {
    set.put(cube, stone, s * 3.47, 12.129, -0.942, 2.29, 18.42, 5.75);
    set.put(cube, ivory, s * 3.55, 17.35, 1.67, 2.57, 0.61, 1.03);
    set.put(cube, bronze, s * 3.38, 20.55, 2.163, 0.614, 2.176, 0.15);
    set.put(pebble, windows, s * 3.36, 20.13, 2.33, 0.36);
  }
  const dark = standard(0x12152b);
  set.put(cube, slate, 0, 13.314, -0.758, 8.915, 8.81, 5.514);
  set.put(cube, dark, 0, 21.3, -4.58, 5.6, 6.731, 0.287);
  set.put(cube, stone, 0, 24.38, -0.724, 9.23, 1.927, 5.782);
  set.put(cube, snow, 0, 25.39, -0.894, 9.853, 0.429, 6.637);
  for (let i = 0; i < 17; i++) {
    const tilt = ((i + 0.5) / 17) * Math.PI;
    const x = Math.cos(tilt) * 2.773;
    const y = 20.872 + Math.sin(tilt) * 2.773;
    set.put(cube, ivory, x, y, 0.214, 0.957, 0.549, 4.217, 0, 0, tilt);
  }
  set.put(star, candle, 0, 24.37, 2.315, 0.694, 0.782, 0.786);
}

function arcade(root: T.Group) {
  const set = new Scenery();
  const arch = spanArch();
  const rock = masonry(0.39, 0.5, 0xc3b5b4);
  const shade = new T.MeshBasicMaterial({
    map: mist,
    transparent: true,
    color: 0x251834,
    opacity: 0.62,
    depthWrite: false,
  });
  for (const { station, towerHeight } of viaductPiers) {
    locate(set, station);
    set.put(plane, shade, 0, -0.02, -0.18, 8.4, 13, 1, -Math.PI / 2);
    set.put(cube, rock, 0, 0.15, 0, 2.13, 0.43, 4.44);
    set.put(cube, stone, 0, 5.196, 0, 1.894, 11.38, 4.165);
    set.put(cube, stone, 0, 5.56, -2.27, 1.12, 12.17, 0.736);
    set.put(cube, rock, 0, 9.23, -0.202, 2.44, 0.62, 5.109);
    set.put(cube, rock, 0, 13.35, -2.42, 1.351, 5.768, 0.538);
    set.put(cube, bronze, 0, 14.89, -2.716, 1.079, 3.487, 0.125);
    set.put(cube, enamel, 0, 14.76, -2.787, 0.95, 3.315, 0.087);
    set.put(star, candle, 0, 14.85, -2.917, 0.43, 0.818, 0.43, 0, Math.PI);
    if (towerHeight) {
      watchtower(set, 0, towerHeight);
      set.put(plane, shade, 0, -0.02, -towerOffset, 11, 11, 1, -Math.PI / 2);
    }
  }
  for (let i = 1; i < viaductPiers.length; i++) {
    locate(set, viaductPiers[i].station - span / 2);
    set.put(arch, stone, 0, 9.075, -2.04, 1.012, 1, 1);
    set.put(cube, rock, 0, 17.02, 0, 12.238, 0.424, 4.67);
    set.put(cube, slate, 0, 17.408, 0, 12.236, 0.592, 4.782);
    set.put(cube, snow, 0, 17.725, 0, 12.252, 0.216, 4.805);
    for (const side of [-1, 1]) {
      set.put(cube, bronze, 0, 17.479, 2.402 * side, 12.298, 0.09, 0.097);
      set.put(cube, iron, 0, 17.887, 1.036 * side, 12.296, 0.147, 0.138);
    }
    for (let j = 0; j < 5; j++) {
      const x = -4.81 + j * 2.412;
      set.put(cube, ivory, x, 17.927, -2.106, 0.291, 0.566, 0.275);
      set.put(pebble, windows, x, 18.386, -2.113, 0.167);
    }
  }
  tunnel(set, -1);
  tunnel(set, 1);
  set.bake(root);
}

function carriage(engine: boolean) {
  const group = new T.Group();
  const set = new Scenery();
  set.put(cube, iron, 0, 0.627, 0, 6.188, 0.374, 2.73);
  if (engine) {
    set.put(
      rod,
      enamel,
      0.83,
      1.674,
      0,
      0.941,
      4.228,
      0.941,
      0,
      0,
      Math.PI / 2,
    );
    for (const x of [-0.955, 0.251, 1.658, 2.85]) {
      set.put(rod, bronze, x, 1.674, 0, 1.007, 0.16, 1.007, 0, 0, Math.PI / 2);
    }
    set.put(cube, enamel, -1.84, 2.146, 0, 2.337, 2.992, 2.384);
    set.put(cube, slate, -1.873, 3.785, 0, 2.846, 0.326, 2.831);
    set.put(cube, snow, -1.873, 3.962, 0, 2.787, 0.189, 2.748);
    set.put(rod, iron, 2.071, 2.92, 0, 0.391, 1.156, 0.391);
    set.put(rod, gold, 2.071, 3.44, 0, 0.483, 0.141, 0.483);
    set.put(pebble, windows, 2.969, 1.916, 0, 0.341);
  } else {
    set.put(cube, enamel, 0, 2.022, 0, 5.941, 2.573, 2.461);
    set.put(cube, bronze, 0, 1.5, 0, 6.032, 0.26, 2.557);
    set.put(cube, iron, 0, 3.446, 0, 6.329, 0.281, 2.872);
    set.put(cube, snow, 0, 3.59, 0, 6.226, 0.128, 2.738);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < (engine ? 1 : 5); i++) {
      const x = engine ? -1.925 : i * 1.117 - 2.234;
      set.put(cube, gold, x, 2.372, side * 1.251, 0.848, 1.218, 0.138);
      set.put(cube, windows, x, 2.381, side * 1.333, 0.69, 1.031, 0.049);
    }
    for (const x of [-2.085, -1.236, 1.236, 2.085]) {
      set.put(
        rod,
        iron,
        x,
        0.414,
        side * 1.207,
        0.406,
        0.235,
        0.406,
        Math.PI / 2,
      );
    }
  }
  set.bake(group);
  return group;
}

export function viaduct(root: T.Group) {
  const scenery = new T.Group();
  scenery.name = "Виадук";
  arcade(scenery);
  const engine = carriage(true);
  const coach = carriage(false);
  const train = [engine, coach, coach.clone(), coach.clone()];
  const positions = new T.Float32BufferAttribute(new Float32Array(23 * 3), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  const vapor = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: mist,
      color: 0xfff0ff,
      size: 6.25,
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
    }),
  );
  vapor.frustumCulled = false;
  engine.add(vapor);
  scenery.add(...train);
  scenery.traverse((node) => {
    node.castShadow = false;
  });
  root.add(scenery);

  return (time: number) => {
    const lead = ((time * 7.65 + 173) % 336) - 152;
    for (const [i, car] of train.entries()) {
      const position = lead - 6.57 * i;
      car.visible = Math.abs(position) < 128.2;
      const a = position / radius;
      car.position.set(
        radius * Math.sin(a),
        grade,
        centre + radius * Math.cos(a),
      );
      car.rotation.y = a;
    }
    for (let i = 0; i < positions.count; i++) {
      const u = (time * 0.39 + i / positions.count) % 1;
      const x = 2.09 - 19.85 * u;
      const y = 3.53 + 6.85 * Math.sqrt(u) + u * Math.sin(i + time);
      positions.setXYZ(i, x, y, 0.918 * u * Math.cos(i - time));
    }
    positions.needsUpdate = true;
  };
}
