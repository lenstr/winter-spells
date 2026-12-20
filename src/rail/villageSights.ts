import * as T from "three";
import { lanternGlow, markLantern } from "../lanterns";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  mesh,
  painting,
  panel,
  ring,
  rng,
  star,
  turn,
} from "../rooms/workshop";
import type { Paint } from "./villageCraft";
import { beaconFoot } from "../harbour/quayPlan";
import { separateFaces } from "../visibility";

function fountain(root: T.Group, p: Paint) {
  cylinder(root, p.stone, 0, 0.24, 0, 2.7, 2.91, 0.48, 40);
  cylinder(root, p.pale, 0, 0.54, 0, 2.8, 2.72, 0.16, 40);
  cylinder(root, p.azure, 0, 0.64, 0, 2.57, 2.57, 0.063, 40);
  ring(root, p.brass, 0, 0.68, 0, 2.68, 0.105, true);
  cylinder(root, p.stone, 0, 1.33, 0, 0.36, 0.78, 1.6, 20);
  cylinder(root, p.brass, 0, 2.05, 0, 1.38, 0.36, 0.57, 24);
  cylinder(root, p.azure, 0, 2.36, 0, 1.28, 1.28, 0.071, 24);
  ring(root, p.pale, 0, 2.34, 0, 1.35, 0.094, true);
  cylinder(root, p.brass, 0, 2.69, 0, 0.12, 0.38, 0.84, 16);
  const bulb = ball(root, p.lamp, 0, 3.54, 0, 0.36);
  for (let i = 0; i < 10; i++) {
    const spray = group(root);
    spray.rotation.y = (turn * i) / 10;
    ball(spray, p.blossoms, 0, 3.39, 0.51, 0.195, 0.18, 0.58).rotation.x = 0.63;
    ball(spray, p.pine, 0, 3.02, 0.37, 0.18, 0.14, 0.49).rotation.x = 0.29;
    curve(
      spray,
      p.azure,
      [
        [0, 2.36, 1.28],
        [0, 2.42, 1.57],
        [0, 1.96, 1.93],
        [0, 0.65, 2.24],
      ],
      0.035,
      9,
    );
    ring(spray, p.brass, 0, 0.3, 2.84, 0.12, 0.025, false, 8);
  }
  markLantern(bulb, panel(root, p.halo, 0, 3.62, 0.31, 4, 4));
}

export function alpine(root: T.Group, fixed: T.Group, p: Paint) {
  fountain(fixed, p);
  const mill = group(fixed, -3.6, 0, -29);
  cylinder(mill, p.pale, 0, 6.5, 0, 3.3, 4.7, 13, 16);
  cylinder(mill, p.tiles[0], 0, 15.46, 0, 0.37, 4.12, 5.1, 16);
  cylinder(mill, p.wood, 0, 12.85, 0, 4.09, 4.09, 0.46, 16);
  cylinder(mill, p.wood, 0, 5.55, 0, 4.68, 4.76, 0.66, 16);
  ball(mill, p.brass, 0, 18.3, 0, 0.57);
  for (let i = 0; i < 12; i++) {
    const face = group(mill);
    face.rotation.y = (turn * i) / 12;
    block(face, p.iron, 0, 3.18, 4.27, 1.59, 2.8, 0.34);
    block(face, p.light, 0, 3.29, 4.48, 1.33, 2.36, 0.1);
    block(face, p.wood, 0, 3.29, 4.57, 0.12, 2.36, 0.1);
  }
  const rotor = group(root, -3.6, 11.44, -24.12);
  for (let i = 0; i < 4; i++) {
    const arm = group(rotor);
    arm.rotation.z = (turn * i) / 4;
    block(arm, p.wood, 0, 4.4, 0, 0.24, 8.85, 0.22);
    block(arm, p.pale, 0.85, 5.76, 0, 1.55, 6.01, 0.07);
    for (let j = 0; j < 9; j++) {
      block(arm, p.wood, 0.85, 2.78 + j * 0.75, 0.04, 1.66, 0.08, 0.096);
    }
    block(arm, p.wood, 1.65, 5.76, 0, 0.12, 6.06, 0.16);
    block(arm, p.berry, 0.85, 8.14, 0.04, 1.54, 0.8, 0.034);
  }
  ball(rotor, p.brass, 0, 0, 0.1, 0.76);
  bake(rotor);
  const sparkles = group(root);
  for (let i = 0; i < 32; i++) {
    const a = (turn * i) / 32;
    const r = 1 + (i % 4) * 0.26;
    ball(
      sparkles,
      i % 3 ? p.lamp : p.azure,
      r * Math.sin(a),
      1.5 + (2.7 * ((i * 13) % 32)) / 32,
      r * Math.cos(a),
      0.038,
    );
  }
  bake(sparkles);
  return (time: number) => {
    rotor.rotation.z = time * 0.32;
    sparkles.rotation.y = time * 0.47;
    sparkles.position.y = Math.sin(time * 1.6) * 0.16;
  };
}

function moon(root: T.Group, fixed: T.Group, p: Paint) {
  cylinder(fixed, p.stone, 0, 0.33, 0, 2.42, 2.81, 0.66, 28);
  cylinder(fixed, p.slate, 0, 0.86, 0, 1.63, 2.38, 0.49, 28);
  for (const [h, r] of [
    [0.62, 2.44],
    [1.08, 1.71],
  ]) {
    ring(fixed, p.brass, 0, h, 0, r, 0.097, true);
  }
  const dial = group(root, 0, 3.14, 0);
  const crescent = new T.Shape();
  crescent.moveTo(0.98, 1.24);
  crescent.bezierCurveTo(-2.18, 2.74, -2.36, -2.83, 0.98, -1.24);
  crescent.bezierCurveTo(-0.74, -1.24, -0.74, 1.24, 0.98, 1.24);
  const body = mesh(
    dial,
    new T.ExtrudeGeometry(crescent, {
      depth: 0.29,
      bevelSegments: 3,
      bevelThickness: 0.14,
      bevelSize: 0.093,
    }),
    p.brass,
    0,
    0,
    -0.16,
  );
  body.rotation.z = 0.36;
  ring(dial, p.brass, 0, 0, 0, 1.97, 0.087);
  star(dial, p.lamp, 0.79, 0.07, 0, 0.57, 8);
  panel(dial, p.halo, 0.79, 0.07, 0.07, 3.9, 3.9);
  for (let i = 0; i < 16; i++) {
    const a = (turn * i) / 16;
    ball(
      dial,
      i % 2 ? p.azure : p.lamp,
      1.97 * Math.sin(a),
      1.97 * Math.cos(a),
      0,
      0.085,
    );
  }
  bake(dial);
  return dial;
}

function sailboat(
  root: T.Group,
  p: Paint,
  x: number,
  z: number,
  scale: number,
) {
  const boat = group(root, x, -0.34, z);
  boat.scale.setScalar(scale);
  cylinder(boat, p.wood, 0, 0.43, 0, 3.75, 2.47, 1.56, 12).scale.z = 0.42;
  cylinder(boat, p.brass, 0, 1.21, 0, 3.83, 3.83, 0.21, 12).scale.z = 0.42;
  bar(boat, p.iron, [0, 1, 0], [0, 9.25, 0], 0.108);
  for (const s of [-1, 1]) {
    const shape = new T.Shape();
    const h = s > 0 ? 7.97 : 7.04;
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(s * 1.95, 0.36, s * 3.47, 0);
    shape.quadraticCurveTo(s * 0.97, h * 0.52, 0, h);
    shape.closePath();
    mesh(
      boat,
      new T.ExtrudeGeometry(shape, { depth: 0.053, bevelEnabled: false }),
      s > 0 ? p.pale : p.tiles[1],
      s * 0.18,
      1.64,
      0.015,
    );
  }
  block(boat, p.berry, 0.78, 9.15, 0, 1.64, 0.69, 0.08);
  star(boat, p.lamp, 1.33, 3.37, 0.11, 0.44, 4);
  bake(boat);
  return boat;
}

function lightHouse(root: T.Group, fixed: T.Group, p: Paint) {
  const { x, z, radius } = beaconFoot;
  const tower = group(fixed, x, 0, z);
  cylinder(tower, p.stone, 0, 0.47, 0, 3.64, radius, 2.7, 24);
  block(tower, p.iron, 0, 1.59, 3.54, 2.1, 3.18, 0.42);
  block(tower, p.wood, 0, 1.49, 3.76, 1.68, 2.98, 0.12);
  cylinder(tower, p.brass, 0, 2.16, 3.85, 0.49, 0.49, 0.11, 16).rotation.x =
    Math.PI / 2;
  cylinder(tower, p.light, 0, 2.16, 3.91, 0.36, 0.36, 0.1, 16).rotation.x =
    Math.PI / 2;
  ball(tower, p.brass, 0.55, 1.09, 3.85, 0.12);
  for (let i = 0; i < 6; i++) {
    cylinder(
      tower,
      i % 2 ? p.berry : p.pale,
      0,
      3.17 + i * 2.7,
      0,
      3.41 - (i + 1) * 0.25,
      3.41 - i * 0.25,
      2.7,
      24,
    );
    const port = group(tower);
    port.rotation.y = i % 2 ? 0 : Math.PI / 2;
    block(port, p.iron, 0, 3.17 + i * 2.7, 3.29 - i * 0.25, 0.82, 1.65, 0.21);
    block(port, p.light, 0, 3.17 + i * 2.7, 3.43 - i * 0.25, 0.58, 1.28, 0.08);
  }
  cylinder(tower, p.slate, 0, 18.4, 0, 3.21, 2.0, 0.91, 20);
  cylinder(tower, p.brass, 0, 18.87, 0, 3.21, 3.21, 0.17, 20);
  const lampHeight = 20.44;
  const bulb = cylinder(tower, p.lamp, 0, lampHeight, 0, 1.58, 1.58, 3.13, 12);
  for (let i = 0; i < 10; i++) {
    const a = (turn * i) / 10;
    cylinder(
      tower,
      p.iron,
      1.7 * Math.sin(a),
      20.39,
      1.7 * Math.cos(a),
      0.088,
      0.088,
      3.17,
      6,
    );
  }
  cylinder(tower, p.slate, 0, 23.24, 0, 0.17, 2.6, 2.66, 16);
  ball(tower, p.brass, 0, 24.76, 0, 0.39);
  markLantern(bulb, panel(tower, p.halo, 0, 20.5, 1.48, 12.6, 12.6));
  const light = group(root, x, lampHeight, z);
  const beam = new T.MeshBasicMaterial({
    color: 0xffe6aa,
    transparent: true,
    opacity: 0.08,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const cone = cylinder(light, beam, 0, -1.1, 15, 4.5, 0.75, 30, 16);
  cone.rotation.x = turn / 4 + 0.079;
  separateFaces(cone);
  // Both transparent faces turn around the same fixed lamp.
  const origin = light.getWorldPosition(new T.Vector3());
  cone.traverse((face) => {
    lanternGlow(face, face.worldToLocal(origin.clone()));
  });
  return light;
}

export function harbour(root: T.Group, fixed: T.Group, p: Paint) {
  const dial = moon(root, fixed, p);
  const beacon = lightHouse(root, fixed, p);
  const ships = [
    sailboat(root, p, -31, -33, 1.07),
    sailboat(root, p, -42, -71, 1.64),
    sailboat(root, p, 38, -77, 0.91),
  ];
  const rand = rng(33);
  const ripples = painting(512, 512, (ctx) => {
    ctx.fillStyle = "#146683";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 960; i++) {
      ctx.fillStyle = rand() < 0.52 ? "#0b325d7c" : "#a1f3ef89";
      ctx.fillRect(
        rand() * 512,
        rand() * 512,
        rand() ** 3 * 77 + 2,
        rand() * 3 + 0.6,
      );
    }
  });
  ripples.repeat.set(14, 32);
  const water = new T.MeshStandardMaterial({
    map: ripples,
    bumpMap: ripples,
    bumpScale: 0.45,
    roughness: 0.27,
    metalness: 0.18,
  });
  panel(fixed, water, 0, -0.47, -99, 360, 198).rotation.x = -Math.PI / 2;
  return (time: number) => {
    dial.rotation.y = 0.49 * Math.sin(time * 0.49);
    dial.position.y = 3.28 + 0.138 * Math.cos(time * 1.1);
    beacon.rotation.y = time * 0.38;
    ripples.offset.x = Math.sin(time * 0.56) * 0.036;
    ripples.offset.y = time * 0.035;
    ships.forEach((ship, i) => {
      ship.position.y = -0.34 + 0.16 * Math.sin(time * 1.53 + i * 2.1);
      ship.rotation.z = 0.037 * Math.cos(time * 1.4 + i * 1.7);
      ship.rotation.y = -0.4 + i * 0.52;
    });
  };
}
