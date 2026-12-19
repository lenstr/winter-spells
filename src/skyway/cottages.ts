import * as T from "three";
import { block, cylinder, group, mesh, panel } from "../rooms/workshop";

function finish(color: number) {
  return new T.MeshStandardMaterial({ color, roughness: 0.87 });
}

// Shared finishes let the hamlet bake all copies into one mesh per material.
const timber = finish(0x592c31);
const cream = finish(0xffdfae);
const amber = finish(0xe0944b);
const brick = finish(0xaa4934);
const leaves = finish(0x397144);
const stone = finish(0x76505b);
const dark = finish(0x322433);
const glass = new T.MeshStandardMaterial({
  color: 0xffe684,
  emissive: 0xff8d1b,
  emissiveIntensity: 2.9,
});
const roofs = [0xbc4327, 0x21736f, 0x593e84, 0x343e5c].map((color) => {
  const roof = finish(color);
  roof.userData.snowRoof = true;
  return roof;
});

function chimney(root: T.Group, x: number, z: number, top: number) {
  block(root, brick, x, top - 2.7, z, 1.02, 5.08, 0.98);
  block(root, timber, x, top - 0.67, z, 1.16, 0.16, 1.12);
  block(root, cream, x, top - 0.29, z, 1.29, 0.28, 1.25);
  block(root, brick, x, top - 0.1, z, 1.12, 0.18, 1.09);
  block(root, dark, x, top, z, 0.76, 0.03, 0.73);
  return new T.Vector3(x, top, z);
}

function casement(
  face: T.Group,
  x: number,
  y: number,
  width = 1.48,
  height = 1.78,
) {
  block(face, timber, x, y, 0.07, width + 0.29, height + 0.3, 0.22);
  panel(face, glass, x, y, 0.19, width, height);
  panel(face, timber, x, y, 0.21, 0.096, height);
  panel(face, timber, x, y + height * 0.1, 0.22, width, 0.105);
  block(face, amber, x, y - height / 2 - 0.14, 0.16, width + 0.41, 0.16, 0.48);
  if (y > 1 && y < 3 && height > 1.5) {
    const sill = y - height / 2;
    block(face, leaves, x, sill + 0.07, 0.31, width, 0.22, 0.32);
    for (const side of [-1, 1]) {
      block(face, brick, x + side * 0.41, sill + 0.2, 0.3, 0.32, 0.18, 0.29);
    }
  }
}

function entrance(face: T.Group, barn: boolean, roof: T.Material) {
  if (barn) {
    block(face, cream, 0, 1.74, 0.11, 4.1, 3.54, 0.3);
    for (const side of [-1, 1]) {
      const x = side * 0.96;
      panel(face, brick, x, 1.65, 0.29, 1.8, 3.2);
      for (const tilt of [-1, 1]) {
        panel(face, cream, x, 1.65, 0.31, 0.18, 3.71).rotation.z = tilt * 0.5;
      }
    }
    return;
  }
  block(face, timber, 0, 1.5, 0.09, 2.14, 3, 0.3);
  panel(face, brick, 0, 1.4, 0.26, 1.66, 2.68);
  panel(face, glass, 0, 2.02, 0.29, 0.85, 0.85).rotation.z = Math.PI / 4;
  block(face, amber, 0.58, 1.15, 0.33, 0.21, 0.18, 0.18);
  block(face, stone, 0, 0.12, 0.43, 2.63, 0.24, 1.03);
  for (const side of [-1, 1]) {
    block(face, timber, side * 1.21, 1.71, 0.72, 0.17, 3.38, 0.16);
  }
  block(face, amber, 0, 3.28, 0.78, 2.97, 0.27, 0.31);
  block(face, roof, 0, 3.56, 0.48, 3.12, 0.24, 1.35).rotation.x = 0.37;
}

type Point = [x: number, y: number];

// A continuous roof profile allows deep sweeping eaves on the houses
// and a steep lower pitch on the barn, without overlapping roof planes.
function pitchedRoof(
  root: T.Group,
  profile: Point[],
  length: number,
  roof: T.Material,
  trim: T.Material,
) {
  for (let i = 1; i < profile.length; i++) {
    const [x0, y0] = profile[i - 1];
    const [x1, y1] = profile[i];
    const x = (x0 + x1) / 2;
    const y = (y0 + y1) / 2;
    const run = Math.hypot(x1 - x0, y1 - y0);
    const slope = Math.atan2(y1 - y0, x1 - x0);
    block(root, roof, x, y, 0, run + 0.17, 0.33, length).rotation.z = slope;
    for (const side of [-1, 1]) {
      block(
        root,
        trim,
        x,
        y - 0.12,
        (side * length) / 2,
        run + 0.24,
        0.34,
        0.17,
      ).rotation.z = slope;
    }
  }
  const ridge = profile[Math.floor(profile.length / 2)];
  block(root, amber, ridge[0], ridge[1] + 0.08, 0, 0.33, 0.31, length + 0.4);
}

function gable(face: T.Group, profile: Point[], wall: T.Material) {
  const shape = new T.Shape();
  shape.moveTo(...profile[0]);
  for (const point of profile.slice(1)) {
    shape.lineTo(...point);
  }
  shape.closePath();
  mesh(face, new T.ShapeGeometry(shape), wall, 0, 0, 0);
}

function dormer(
  slope: T.Group,
  x: number,
  y: number,
  z: number,
  roof: T.Material,
) {
  const frame = group(slope, x, y, z);
  block(frame, cream, 0, 0, -0.87, 1.95, 1.81, 1.88);
  const front = group(frame, 0, 0, 0.08);
  const peak: Point[] = [
    [-1.28, 0.64],
    [0, 1.82],
    [1.28, 0.64],
  ];
  gable(front, peak, cream);
  casement(front, 0, 0.11, 1.22, 1.21);
  const cap = group(frame, 0, 0, -0.89);
  pitchedRoof(cap, peak, 2.43, roof, timber);
}

function loft(
  face: T.Group,
  profile: Point[],
  wall: T.Material,
  barn: boolean,
) {
  gable(face, profile, wall);
  const frame = barn ? cream : timber;
  block(face, frame, 0, 4.19, 0.03, 7.77, 0.29, 0.24);
  block(face, frame, 0, 6.51, 0.05, 0.23, 4.54, 0.18);
  for (const side of [-1, 1]) {
    const brace = barn ? 3.82 : 2.26;
    const x = barn ? 2.24 : 1.72;
    const y = barn ? 5.62 : 5.1;
    block(face, frame, side * x, y, 0.05, 0.21, brace, 0.18).rotation.z =
      -side * 0.51;
  }
  const frameWindow = group(face, 0, 0, 0.1);
  casement(frameWindow, 0, 5.87, 1.66, 1.83);
}

// The long house turns its ridge across the road and pairs the dormers.
// Keep the doorstep facing +Z so a single path layout serves every house.
function farmhouse(parent: T.Group, variant: number) {
  const barn = variant === 3;
  const crosswise = variant === 1;
  const wall = barn ? brick : crosswise ? amber : cream;
  const trim = barn ? cream : timber;
  const roof = roofs[variant];
  const body = group(parent);
  if (crosswise) {
    body.rotation.y = Math.PI / 2;
  }
  const profile: Point[] = barn
    ? [
        [-4.5, 3.98],
        [-3.13, 7.36],
        [0, 9.12],
        [3.13, 7.36],
        [4.5, 3.98],
      ]
    : [
        [-4.72, 3.95],
        [-2.92, 5.17],
        [0, 9.55],
        [2.92, 5.17],
        [4.72, 3.95],
      ];
  const depth = crosswise ? 4.12 : 3.49;
  block(body, wall, 0, 2.24, 0, 7.51, 4.48, depth * 2);
  block(body, stone, 0, 0.28, 0, 7.85, 0.56, depth * 2 + 0.29);
  block(body, trim, 0, 4.08, 0, 7.94, 0.34, depth * 2 + 0.25);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      block(body, trim, side * 3.71, 2.18, end * depth, 0.28, 4.29, 0.27);
    }
    const end = group(body, 0, 0, side * depth);
    if (side < 0) {
      end.rotation.y = Math.PI;
    }
    loft(end, profile, wall, barn);
    const flank = group(body, side * 3.755, 0, 0);
    flank.rotation.y = (side * Math.PI) / 2;
    for (const offset of [-1, 1]) {
      if (!barn || side < 0) {
        casement(end, offset * 2.41, 2.16);
      }
      casement(
        flank,
        offset * (crosswise ? 2.54 : 1.88),
        2.16,
        barn ? 1.86 : 1.39,
        barn ? 1.14 : 1.7,
      );
    }
    if (!crosswise && side === 1) {
      entrance(end, barn, roof);
    }
    if (crosswise && side === -1) {
      entrance(flank, false, roof);
      dormer(flank, -1.96, 5.84, -0.71, roof);
      dormer(flank, 1.96, 5.84, -0.71, roof);
    } else if (!barn) {
      dormer(flank, 0.52, 5.84, -0.71, roof);
    }
  }
  pitchedRoof(body, profile, 2 * depth + 1.04, roof, trim);
  if (barn) {
    cylinder(body, amber, 0, 9.49, 0, 0.67, 0.67, 1.14, 8);
    cylinder(body, glass, 0, 10.22, 0, 0.48, 0.48, 0.64, 8);
    cylinder(body, roof, 0, 11.06, 0, 0.08, 1.02, 1.14, 8);
    return chimney(parent, 2.36, -1.87, 9.75);
  }
  return crosswise
    ? chimney(parent, -2.14, -1.76, 10.57)
    : chimney(parent, -1.89, -1.96, 10.38);
}

function turret(parent: T.Group) {
  const roof = roofs[2];
  const facet = Math.PI / 8;
  const angle = Math.PI / 4;
  const radius = 3.93;
  const apothem = radius * Math.cos(facet);
  const stack = group(parent);
  stack.rotation.y = facet;
  cylinder(stack, cream, 0, 2.57, 0, radius, radius, 5.14, 8);
  cylinder(stack, stone, 0, 0.42, 0, 4.08, 4.18, 0.84, 8);
  cylinder(stack, timber, 0, 4.51, 0, 4.27, 4.1, 0.53, 8);
  cylinder(stack, amber, 0, 4.86, 0, 4.87, 4.54, 0.29, 8);
  cylinder(stack, roof, 0, 5.89, 0, 2.68, 5.16, 1.92, 8);
  cylinder(stack, timber, 0, 6.83, 0, 2.96, 2.81, 0.19, 8);
  cylinder(stack, roof, 0, 8.07, 0, 1.07, 3.11, 2.39, 8);
  cylinder(stack, amber, 0, 9.26, 0, 1.15, 1.12, 0.22, 8);
  cylinder(stack, roof, 0, 10.36, 0, 0.1, 1.28, 2.06, 8);
  cylinder(stack, amber, 0, 11.43, 0, 0.17, 0.41, 0.64, 8);
  for (let i = 0; i < 8; i++) {
    const radial = group(parent);
    radial.rotation.y = i * angle;
    const face = group(radial, 0, 0, apothem);
    block(face, timber, -1.45, 2.38, 0, 0.22, 4.65, 0.21);
    if (i === 0) {
      entrance(face, false, roof);
    } else {
      casement(face, 0, 2.46, 1.56, 2.13);
    }
    if (i % 2 === 0) {
      dormer(face, 0, 6.17, 0.16, roof);
    }
  }
  return chimney(parent, -2.09, -1.19, 9.46);
}

export function cottage(parent: T.Group, variant: number): T.Vector3 {
  return variant === 2 ? turret(parent) : farmhouse(parent, variant);
}
