import * as T from "three";
import { markLantern } from "../lanterns";
import type { Paint } from "../rail/villageCraft";
import {
  group,
  bake,
  mesh,
  star,
  curve,
  bar,
  block,
  cylinder,
  ring,
  ball,
  surface,
  turn,
  panel,
  painting,
  type Point,
} from "../rooms/workshop";

function hull(root: T.Group, p: Paint) {
  const outline = new T.Shape();
  outline.moveTo(0, -4.21);
  outline.bezierCurveTo(-1.22, -3.36, -1.96, -1.99, -1.96, -0.05);
  outline.bezierCurveTo(-1.96, 2.77, -1.62, 3.54, 0, 3.54);
  outline.bezierCurveTo(1.62, 3.54, 1.96, 2.77, 1.96, -0.05);
  outline.bezierCurveTo(1.96, -1.99, 1.22, -3.36, 0, -4.21);
  function layer(
    material: T.Material,
    y: number,
    depth: number,
    scale: number,
  ) {
    const geometry = new T.ExtrudeGeometry(outline, {
      depth,
      bevelEnabled: false,
      curveSegments: 12,
    });
    geometry.rotateX(Math.PI / 2);
    mesh(root, geometry, material, 0, y, 0).scale.set(scale, 1, scale);
  }
  layer(p.iron, -0.32, 0.68, 0.931);
  layer(p.azure, -0.27, 0.075, 0.972);
  layer(surface(0x075177, 0.26, 0.34), 0.185, 0.472, 1);
  layer(p.brass, 0.205, 0.087, 1.023);
  layer(p.wood, 0.22, 0.017, 0.96);

  const planks = painting(256, 256, (ctx) => {
    ctx.fillStyle = "#b46638";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#cb7845" : "#bd6d3c";
      ctx.fillRect(i * 64, 0, 64, 256);
      ctx.fillStyle = "#623126";
      ctx.fillRect(i * 64, 0, 4, 256);
      ctx.fillRect(i * 64, 32 + i * 57, 64, 4);
      ctx.fillStyle = "#ffb167";
      ctx.fillRect(i * 64 + 4, 0, 2, 256);
    }
  });
  planks.wrapS = planks.wrapT = T.RepeatWrapping;
  planks.repeat.set(0.8, 0.36);
  const wood = new T.MeshStandardMaterial({ map: planks });
  const floor = new T.ShapeGeometry(outline).rotateX(-Math.PI / 2);
  mesh(root, floor, wood, 0, 0.225, 0).scale.set(0.951, 1, -0.951);
  ring(root, p.brass, 0, 0.226, 0, 1.22, 0.028, true);
  ring(root, p.pale, 0, 0.226, 0, 1.13, 0.015, true);
  star(root, p.brass, 0, 0.226, 0, 0.96).rotation.x = -Math.PI / 2;
}

function rail(root: T.Group, p: Paint, side: number) {
  const along: Point[] = [
    [0, 1.13, -4.04],
    [0.83, 0.89, -3.27],
    [1.45, 0.81, -2.16],
    [1.81, 0.78, -1.02],
    [1.9, 0.78, 0.04],
    [1.87, 0.78, 1.23],
    [1.72, 0.78, 2.27],
    [1.23, 0.86, 3.13],
    [0, 0.86, 3.45],
  ];
  for (const a of along) {
    a[0] *= side;
    bar(root, p.brass, [a[0], 0.2, a[2]], a, 0.042);
    ball(root, p.brass, ...a, 0.081);
  }
  const spans = side < 0 ? [along.slice(0, 4), along.slice(5)] : [along];
  for (const span of spans) {
    curve(root, p.wood, span, 0.058);
    curve(
      root,
      p.brass,
      span.map(([x, y, z]) => [x, y - 0.31, z]),
      0.022,
    );
  }
  for (const [x, y, z] of [along[1], along[7]]) {
    cylinder(root, p.iron, x, y + 0.03, z, 0.17, 0.12, 0.12);
    const bulb = cylinder(root, p.lamp, x, y + 0.24, z, 0.134, 0.102, 0.31, 8);
    cylinder(root, p.brass, x, y + 0.45, z, 0.041, 0.201, 0.143, 8);
    ball(root, p.brass, x, y + 0.56, z, 0.053);
    const halo = panel(root, p.halo, x, y + 0.25, z, 1.66, 1.66);
    halo.rotation.y = side * 0.68;
    markLantern(bulb, halo);
  }
  const buoy = group(root, side * 1.93, 0.55, 1.73);
  buoy.rotation.y = side * 1.46;
  ring(buoy, p.berry, 0, 0, 0, 0.39, 0.109, false, 28);
  for (let i = 0; i < 4; i++) {
    const iron = group(buoy);
    iron.rotation.z = (i * Math.PI) / 2;
    cylinder(iron, p.pale, 0.386, 0, 0, 0.115, 0.115, 0.21, 10);
  }
  for (const [x, z, angle] of [
    [1.87, -1.09, 0.192],
    [1.973, -0.17, 0],
    [1.967, 0.78, -0.034],
  ]) {
    const port = group(root, x * side, -0.062, z);
    port.rotation.y = side * (Math.PI / 2 + angle);
    ring(port, p.brass, 0, 0, 0, 0.138, 0.032);
    ball(port, p.lamp, 0, 0, 0, 0.112, 0.112, 0.034);
  }
}

function wheel(root: T.Group, p: Paint) {
  cylinder(root, p.wood, -0.41, 0.63, -1.63, 0.147, 0.23, 0.84);
  cylinder(root, p.brass, -0.41, 0.277, -1.63, 0.26, 0.28, 0.103);
  const helm = group(root, -0.41, 1.064, -1.51);
  helm.rotation.x = -0.16;
  ring(helm, p.brass, 0, 0, 0, 0.335, 0.038);
  ring(helm, p.wood, 0, 0, 0, 0.385, 0.043);
  for (let i = 0; i < 8; i++) {
    const spoke = group(helm);
    spoke.rotation.z = (i * turn) / 8;
    cylinder(spoke, p.wood, 0, 0.26, 0, 0.031, 0.022, 0.49, 8);
    ball(spoke, p.brass, 0, 0.517, 0, 0.048, 0.078, 0.048);
  }
  ball(helm, p.brass, 0, 0, 0, 0.128);
  ball(helm, p.azure, 0, 0, 0.101, 0.078, 0.078, 0.05);
}

export function launch(root: T.Group, p: Paint) {
  const boat = group(root);
  boat.userData.lanternAnchor = "cruise";
  hull(boat, p);
  rail(boat, p, -1);
  rail(boat, p, 1);
  wheel(boat, p);

  // The cut-out crescent curves over the stem like a little figurehead.
  const bow = group(boat, 0, 1.17, -4.02);
  bow.rotation.y = Math.PI / 2;
  const crescent = new T.Shape();
  crescent.moveTo(0.12, 0.87);
  crescent.bezierCurveTo(-0.74, 0.89, -0.54, -0.38, 0.37, 0.07);
  crescent.bezierCurveTo(-0.26, 0.01, -0.38, 0.63, 0.12, 0.87);
  const moon = new T.ExtrudeGeometry(crescent, {
    depth: 0.072,
    bevelSize: 0.014,
    bevelThickness: 0.019,
    bevelSegments: 1,
  });
  mesh(bow, moon, p.brass, 0, 0, -0.036);
  star(bow, p.lamp, 0.12, 0.48, 0, 0.179, 4);

  block(boat, p.wood, 0, 0.373, 2.19, 2.64, 0.302, 0.83);
  block(boat, p.brass, 0, 0.54, 2.19, 2.68, 0.064, 0.87);
  for (let i = -1; i <= 1; i++) {
    ball(boat, p.berry, 0.85 * i, 0.57, 2.19, 0.58, 0.12, 0.52);
    ball(boat, p.berry, 0.85 * i, 0.823, 2.57, 0.61, 0.35, 0.126);
    ball(boat, p.brass, 0.85 * i, 0.841, 2.456, 0.041);
  }
  for (const side of [-1, 1]) {
    curve(
      boat,
      p.brass,
      [
        [1.31 * side, 0.55, 1.91],
        [1.31 * side, 0.86, 1.89],
        [1.31 * side, 0.98, 2.69],
      ],
      0.048,
      13,
    );
  }
  bake(boat);
  return boat;
}
