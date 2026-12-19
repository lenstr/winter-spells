import * as T from "three";
import {
  ball,
  bar,
  block,
  cylinder,
  group,
  mesh,
  panel,
  rng,
  turn,
} from "../rooms/workshop";
import type { Paint } from "./villageCraft";
import { boulevardLights } from "./streets";

function casement(
  root: T.Group,
  p: Paint,
  x: number,
  y: number,
  shutter: T.Material,
) {
  block(root, p.iron, x, y, 0.095, 1.42, 1.94, 0.18);
  block(root, p.light, x, y, 0.202, 1.14, 1.67, 0.08);
  block(root, p.wood, x, y, 0.25, 0.085, 1.67, 0.09);
  block(root, p.wood, x, y + 0.27, 0.25, 1.21, 0.085, 0.09);
  for (const s of [-1, 1]) {
    block(root, shutter, x + s * 0.935, y, 0.11, 0.44, 1.78, 0.108);
  }
}

function flowerBox(
  root: T.Group,
  p: Paint,
  x: number,
  y: number,
  width: number,
) {
  block(root, p.wood, x, y, 0.3, width, 0.36, 0.53);
  block(root, p.brass, x, y + 0.17, 0.571, width, 0.064, 0.04);
  const count = Math.ceil(width / 0.28);
  for (let i = 0; i < count; i++) {
    const u = x + width * ((i + 0.5) / count - 0.5);
    ball(root, p.pine, u, y + 0.31, 0.38, 0.28, 0.21, 0.23);
    ball(
      root,
      i % 3 === 0 ? p.pale : p.blossoms,
      u,
      y + 0.41 + Math.sin(i * 2.7) * 0.078,
      0.53,
      0.136,
    );
  }
}

function chalet(root: T.Group, p: Paint, index: number) {
  const sea = p.sea;
  const plaster = p.walls[index % p.walls.length];
  const tiles = p.tiles[index % p.tiles.length];
  const h = sea ? 8 + 2 * (index % 3) : 6.8 + 1.6 * (index % 2);
  const rise = sea ? 2.45 : 3.72;
  block(root, plaster, 0, h / 2, -3.04, 7, h, 6);
  block(root, p.stone, 0, 0.39, -3.04, 7.15, 0.88, 6.17);
  block(root, p.iron, 0, h, -3, 7.43, 0.37, 6.36);
  const facade = new T.Shape();
  facade.moveTo(-3.48, 0);
  facade.lineTo(3.48, 0);
  facade.lineTo(0, rise);
  facade.closePath();
  mesh(root, new T.ShapeGeometry(facade), plaster, 0, h, 0);
  if (!sea) {
    // The backs of the old square are visible from the new alleys.
    const rear = group(root, 0, 0, -6.06);
    rear.rotation.y = Math.PI;
    mesh(rear, new T.ShapeGeometry(facade), plaster, 0, h, 0);
    block(rear, p.wood, 0, h, 0.04, 7.24, 0.35, 0.21);
    block(rear, p.wood, 0, h + 1.67, 0.04, 0.2, 3.54, 0.21);
    block(rear, p.iron, 0, 3.54, 0.04, 7.26, 0.24, 0.18);
    for (const side of [-1, 1]) {
      block(rear, p.iron, side * 3.35, h / 2, 0.03, 0.24, h, 0.21);
      for (const y of [2.02, h - 1.6]) {
        casement(rear, p, side * 1.72, y, tiles);
      }
    }
    panel(rear, p.shadow, 0, 0.018, 0.32, 10.6, 4.4).rotation.x = -Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    const pitch = Math.atan2(rise, 3.55);
    const length = Math.hypot(3.55, rise) + 0.9;
    block(
      root,
      tiles,
      s * 1.94,
      h + rise * 0.48,
      -2.91,
      length,
      0.28,
      7.95,
    ).rotation.z = -s * pitch;
    block(
      root,
      p.iron,
      s * 1.94,
      h + rise * 0.48,
      1.08,
      length,
      0.35,
      0.19,
    ).rotation.z = -s * pitch;
    block(root, p.iron, s * 3.35, h / 2, 0.03, 0.24, h, 0.21);
    if (!sea) {
      bar(root, p.iron, [s * 3.31, 3.34, 0.1], [s * 1.59, h - 0.12, 0.1], 0.11);
      bar(root, p.wood, [s * 2.7, h, 0.13], [0, h + rise - 0.09, 0.13], 0.13);
    }
    const shutter = sea ? p.pale : tiles;
    for (const y of [2, h - 1.6]) {
      const x = s * 2.1;
      block(root, p.iron, x, y, 0.13, 1.52, 2.1, 0.16);
      block(root, p.light, x, y, 0.233, 1.22, 1.77, 0.08);
      block(root, p.iron, x, y, 0.29, 0.098, 1.79, 0.081);
      block(root, p.iron, x, y + 0.27, 0.29, 1.25, 0.098, 0.08);
      for (const wing of [-1, 1]) {
        block(root, shutter, x + wing * 0.965, y, 0.157, 0.41, 1.91, 0.083);
      }
      if (!sea) {
        flowerBox(root, p, x, y - 1.13, 1.63);
      }
    }
  }
  block(root, p.iron, 0, 1.5, 0.088, 1.95, 3, 0.14);
  block(root, p.wood, 0, 1.4, 0.172, 1.6, 2.8, 0.12);
  for (let i = -2; i <= 2; i++) {
    block(root, p.iron, 0.29 * i, 1.36, 0.25, 0.024, 2.62, 0.029);
  }
  ball(root, p.brass, 0.54, 1.3, 0.32, 0.115);
  block(root, p.iron, 0, h - 2, 0.03, 1.5, 2.66, 0.25);
  block(root, p.light, 0, h - 2, 0.17, 1.25, 2.42, 0.09);
  block(root, p.iron, 0, h - 2, 0.24, 0.125, 2.48, 0.06);
  block(root, p.wood, 0, h - 3.3, 0.43, 7.15, 0.32, 1.23);
  block(root, p.iron, 0, h - 2.37, 1.03, 7.15, 0.13, 0.14);
  for (let i = -8; i <= 8; i++) {
    block(
      root,
      i % 4 === 0 ? p.wood : p.iron,
      i * 0.418,
      h - 2.87,
      1.03,
      0.095,
      1,
      0.095,
    );
  }
  if (sea) {
    for (let i = -6; i <= 6; i++) {
      const awning = i % 2 === 0 ? p.pale : p.berry;
      block(root, awning, i * 0.51, 3.5, 0.86, 0.516, 0.105, 1.87).rotation.x =
        0.32;
      block(root, awning, i * 0.51, 3.064, 1.73, 0.516, 0.33, 0.13);
    }
  }
  const port = group(root, 0, h + rise * 0.38, 0.16);
  cylinder(port, p.brass, 0, 0, 0, 0.64, 0.64, 0.19, 12).rotation.x =
    Math.PI / 2;
  cylinder(port, p.light, 0, 0, 0.13, 0.47, 0.47, 0.12, 12).rotation.x =
    Math.PI / 2;
  for (let i = 0; i < 2; i++) {
    block(port, p.iron, 0, 0, 0.21, 0.98, 0.066, 0.059).rotation.z =
      (i * Math.PI) / 2;
  }
  block(root, p.stone, 2.46, h + 1.66, -4.47, 0.76, 4, 0.86);
  block(root, p.iron, 2.46, h + 3.68, -4.47, 0.98, 0.31, 1.07);
  panel(root, p.shadow, 0, 0.025, 0.66, 11, 5.6).rotation.x = -Math.PI / 2;
}

export function streets(root: T.Group, p: Paint) {
  const rows = p.sea ? [0, 1, 2, 3, 4] : [0, 1, 3, 4];
  for (const side of [-1, 1]) {
    for (const i of rows) {
      if (!p.sea && i === 1) {
        continue;
      }
      const cottage = group(
        root,
        side * (19.72 + 0.35 * Math.cos(i * 3)),
        0,
        -14.5 + 6.6 * i,
      );
      cottage.rotation.y = (-side * Math.PI) / 2;
      cottage.scale.x = 0.94;
      chalet(cottage, p, i + (side > 0 ? 1 : 0));
    }
    if (!p.sea) {
      for (const i of [1, 2]) {
        const end = group(root, side * (3.25 + 7.13 * i), 0, -20.4 - 1.9 * i);
        end.rotation.y = -side * 0.14;
        chalet(end, p, i + (side > 0 ? 2 : 0));
      }
    }
    for (const i of rows) {
      const z = !p.sea && i === 1 ? -11.48 : -17.2 + 8.13 * i;
      const x = side * 17.84;
      cylinder(root, p.stone, x, 0.41, z, 0.59, 0.79, 0.92, 9);
      cylinder(root, p.brass, x, 0.89, z, 0.72, 0.72, 0.18, 12);
      cylinder(root, p.iron, x, 2.45, z, 0.089, 0.148, 3.15, 8);
      cylinder(root, p.iron, x, 4.07, z, 0.41, 0.19, 0.3, 6);
      cylinder(root, p.lamp, x, 4.55, z, 0.39, 0.31, 0.74, 6);
      cylinder(root, p.iron, x, 5.19, z, 0.067, 0.5, 0.49, 6);
      ball(root, p.brass, x, 5.55, z, 0.106);
      panel(root, p.halo, x, 4.54, z, 3.3, 3.3).rotation.y =
        (-side * Math.PI) / 2;
      for (let j = 0; j < 7; j++) {
        const a = (turn * j) / 7;
        ball(
          root,
          j % 2 ? p.blossoms : p.leaves,
          x + 0.49 * Math.sin(a),
          1.032,
          z + 0.49 * Math.cos(a),
          0.21,
        );
      }
    }
  }
}

// Houses beyond the railings sit on the hill behind the walks.
function hillsideHouse(street: T.Group, p: Paint, index: number) {
  const h = 5.9 + 1.6 * (index % 3);
  const stone = p.walls[index % p.walls.length];
  const tile = p.tiles[(index * 5 + 1) % p.tiles.length];
  const rise = 3.95;
  block(street, stone, 0, h / 2, -3.22, 8, h, 6.45);
  block(street, p.stone, 0, 0.32, -3.2, 8.36, 0.98, 6.78);
  const peak = new T.Shape();
  peak.moveTo(-4, 0);
  peak.lineTo(4, 0);
  peak.lineTo(0, rise);
  peak.closePath();
  mesh(street, new T.ShapeGeometry(peak), stone, 0, h, 0.01);
  block(street, p.iron, 0, h, -3, 8.57, 0.33, 6.76);
  block(street, p.wood, 0, 3.2, 0.09, 8.2, 0.29, 0.26);
  block(street, p.iron, 0, 1.47, 0.07, 2.01, 2.94, 0.28);
  block(street, tile, 0, 1.37, 0.26, 1.72, 2.74, 0.17);
  block(street, p.light, 0, 2.29, 0.37, 1.12, 0.54, 0.07);
  block(street, p.wood, 0, h + 1.72, 0.1, 0.24, 3.72, 0.21);
  cylinder(street, p.stone, 2.74, h + 1.35, -4, 0.51, 0.51, 4.14, 6);
  cylinder(street, p.iron, 2.74, h + 3.46, -4, 0.66, 0.68, 0.38, 6);
  for (const s of [-1, 1]) {
    const lean = -s * Math.atan2(rise, 4);
    block(street, tile, s * 2.15, h + 1.84, -3, 6.4, 0.33, 8.32).rotation.z =
      lean;
    block(
      street,
      p.iron,
      s * 2.15,
      h + 1.84,
      1.18,
      6.4,
      0.35,
      0.29,
    ).rotation.z = lean;
    block(street, p.iron, s * 3.79, h / 2, 0.058, 0.24, h, 0.21);
    block(
      street,
      p.wood,
      s * 0.9,
      h + 0.78,
      0.095,
      2.45,
      0.2,
      0.24,
    ).rotation.z = s * 0.74;
    casement(street, p, s * 2.31, 1.93, tile);
    casement(street, p, s * 2.31, h - 1.42, tile);
  }
}

function alpineFence(row: T.Group, p: Paint, width: number) {
  // A low masonry plinth and crossed wooden rails, with a lantern every
  // third pillar. The edge remains open enough to see the gardens beyond.
  block(row, p.stone, 0, 0.17, 0, width, 0.46, 0.39);
  block(row, p.wood, 0, 0.46, 0, width, 0.13, 0.43);
  block(row, p.wood, 0, 1.25, 0, width, 0.16, 0.17);
  const bays = Math.round(width / 3.15);
  const step = width / bays;
  for (let i = 0; i <= bays; i++) {
    const x = i * step - width / 2;
    if (i < bays) {
      for (const direction of [-1, 1]) {
        const beam = block(
          row,
          p.wood,
          x + step / 2,
          0.83,
          direction * 0.061,
          Math.hypot(step, 0.82),
          0.12,
          0.094,
        );
        beam.rotation.z = direction * Math.atan2(0.82, step);
      }
    }
    if (i % 3 !== 1) {
      block(row, p.iron, x, 0.76, 0, 0.24, 1.52, 0.25);
      block(row, p.brass, x, 1.46, 0, 0.31, 0.14, 0.32);
    } else {
      block(row, p.stone, x, 0.86, 0, 0.72, 1.72, 0.72);
      block(row, p.iron, x, 1.71, 0, 0.82, 0.16, 0.84);
      block(row, p.light, x, 2.08, 0, 0.43, 0.65, 0.43);
      cylinder(row, p.iron, x, 2.58, 0, 0.068, 0.59, 0.41, 4).rotation.y =
        Math.PI / 4;
      panel(row, p.halo, x, 2.15, 0.28, 2.6, 2.6);
    }
  }
}

const clusters = new T.IcosahedronGeometry(1, 0);

function fruitTree(row: T.Group, p: Paint, x: number, z: number, size: number) {
  const trunk = group(row, x, 0, z);
  trunk.scale.setScalar(size);
  cylinder(trunk, p.wood, 0, 2, 0, 0.19, 0.38, 4.1, 7);
  for (let i = 0; i < 6; i++) {
    const a = (turn * i) / 6;
    const u = Math.cos(a),
      v = Math.sin(a);
    const y = 3.34 + 1.53 * (i % 2);
    bar(trunk, p.wood, [0, 1.52, 0], [1.8 * u, y, 1.8 * v], 0.135);
    const crown = mesh(
      trunk,
      clusters,
      i % 2 ? p.leaves : p.pine,
      1.39 * u,
      y,
      1.39 * v,
    );
    crown.scale.set(2.07, 1.85, 1.98);
    crown.rotation.y = a * 0.45;
    for (let k = 0; k < 4; k++) {
      const b = a + (k - 1.5) * 0.51;
      const bloom = mesh(
        trunk,
        clusters,
        k === 1 ? p.pale : p.blossoms,
        2.86 * Math.cos(b),
        y + 0.86 * Math.sin(k * 4 + a),
        2.86 * Math.sin(b),
      );
      bloom.scale.setScalar(0.23 + 0.09 * (k % 2));
    }
  }
}

function neighbourhood(row: T.Group, p: Paint, width: number, seed: number) {
  const random = rng(seed);
  alpineFence(row, p, width);
  const plots = Math.floor(width / 12);
  for (let i = 0; i < plots; i++) {
    const x = width * ((i + 0.5) / plots - 0.5);
    if (i % 4 !== 2) {
      const home = group(row, x, 0, -3 - random() * 3.5);
      home.rotation.y = (random() - 0.5) * 0.24;
      home.scale.setScalar(0.91 + 0.24 * random());
      hillsideHouse(home, p, i + seed);
    }
    fruitTree(row, p, x + 4.4, -3.15, 0.81 + random() * 0.52);
    if (i % 4 === 2) {
      fruitTree(row, p, x - 1.4, -6, 1.4);
    }
  }
}

export function outskirts(root: T.Group, p: Paint) {
  neighbourhood(group(root, 0, 0, -74.8), p, 105.6, 761);
  for (const side of [-1, 1]) {
    const sideStreet = group(root, side * 52.8, 0, -31.2);
    sideStreet.rotation.y = (-side * Math.PI) / 2;
    neighbourhood(sideStreet, p, 87.2, side > 0 ? 391 : 408);
    const station = group(root, side * 37.4, 0, 12.4);
    station.rotation.y = Math.PI;
    alpineFence(station, p, 30.8);
    const rail = group(root, side * 20.52, 0, 15.46);
    rail.rotation.y = (-side * Math.PI) / 2;
    alpineFence(rail, p, 2.76);
  }
  for (const { x, z } of boulevardLights) {
    const light = group(root, x, 0, z);
    light.rotation.y = z < -47 ? 0 : Math.PI;
    cylinder(light, p.stone, 0, 0.32, 0, 0.44, 0.53, 0.74, 8);
    cylinder(light, p.iron, 0, 2.21, 0, 0.118, 0.185, 3.36, 8);
    block(light, p.brass, 0, 3.48, 0, 0.39, 0.2, 0.42);
    cylinder(light, p.iron, 0, 3.74, 0, 0.51, 0.21, 0.34, 6);
    cylinder(light, p.lamp, 0, 4.32, 0, 0.5, 0.389, 0.91, 6);
    cylinder(light, p.iron, 0, 5.08, 0, 0.046, 0.64, 0.64, 6);
    ball(light, p.brass, 0, 5.44, 0, 0.13);
    panel(light, p.halo, 0, 4.36, 0.58, 4.58, 4.58);
    panel(light, p.shadow, 0, 0.013, 0, 3.2, 3.2).rotation.x = -Math.PI / 2;
  }
}

// Two continuous strips share a silhouette with the band below it.
// The rippled snow line follows height, not a row of the mesh.
function ridgeline(root: T.Group, sea: boolean, layer: number) {
  const segments = 296;
  const levels = 8;
  const outerLevels = 4;
  const geo = new T.PlaneGeometry(1, 1, segments, levels + outerLevels);
  const position = geo.getAttribute("position");
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const rock = new T.Color(layer ? 0x767194 : 0x403e6c);
  const snow = new T.Color(0xffe6dc);
  const shade = new T.Color();
  const scale = sea ? 0.66 : 1;
  // The outer slopes are visible when the griffin approaches from outside.
  for (let row = 0; row <= levels + outerLevels; row++) {
    const t = Math.min(1, 1 - (row - outerLevels) / levels);
    const descent = Math.max(0, 1 - row / outerLevels);
    for (let i = 0; i <= segments; i++) {
      const a = (-turn * i) / segments;
      const bearing = a + layer * 0.69;
      const top = 0.5 + 0.5 * Math.cos(bearing * 7 + Math.sin(bearing * 3) * 2);
      const folds = Math.sin(23 * bearing + 1.6 * Math.sin(bearing * 7) + t);
      const spurs = Math.abs(Math.sin(48 * bearing + t * 3));
      const height =
        (15 + 18 * top + 5.4 * folds + 4 * spurs + layer * 12) * scale;
      const y = -1 + t * height;
      const r = (sea ? 104 : 91) + 35 * layer + t * 38 - 7 * folds + 6 * spurs;
      const z = Math.cos(a) * r - (sea ? 0 : 29);
      const skyline = T.MathUtils.smoothstep(Math.abs(z - 5), 104, 151);
      const heightScale = T.MathUtils.lerp(
        sea ? 0.86 : 0.59,
        sea ? 1 : 1.52,
        skyline,
      );
      // The inlet points upstream, towards the river delta.
      const inlet = sea
        ? T.MathUtils.smoothstep(Math.cos(a + 2.1), 0.83, 0.965)
        : 0;
      // Leave a low opening through each flank of the town for the
      // continuous river valley, including its outlying farms.
      const riverGap = 1 - T.MathUtils.smoothstep(Math.abs(z), 51, 101);
      const summit = T.MathUtils.lerp(
        y * heightScale,
        -5,
        Math.max(inlet, riverGap),
      );
      const index = row * (segments + 1) + i;
      const run = descent * (37 + 6 * folds + 4 * spurs);
      const outerFold =
        Math.sin(Math.PI * descent) * Math.sin(31 * a + descent * 5);
      position.setXYZ(
        index,
        Math.sin(a) * (r + run),
        T.MathUtils.lerp(summit, -4, descent) + 2.3 * outerFold * (1 - inlet),
        z + run * Math.cos(a),
      );
      const cap = T.MathUtils.smoothstep(
        y / scale + 4 * spurs - 25 * descent,
        27,
        36,
      );
      shade
        .copy(rock)
        .lerp(snow, cap)
        .multiplyScalar(0.92 + spurs * 0.12 + folds * 0.16);
      color.setXYZ(index, shade.r, shade.g, shade.b);
    }
  }
  geo.setAttribute("color", color);
  geo.computeVertexNormals();
  const stone = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  mesh(root, geo, stone, 0, 0, 0);
}

export function skyline(root: T.Group, p: Paint) {
  const rand = rng(282392);
  ridgeline(root, p.sea, 0);
  ridgeline(root, p.sea, 1);
  for (let i = 0; i < (p.sea ? 124 : 274); i++) {
    const a = turn * rand();
    const r = (p.sea ? 62 : 71) + rand() * 26;
    const x = r * Math.sin(a);
    const z = r * Math.cos(a) - (p.sea ? 0 : 29);
    if (
      (p.sea && z < 0) ||
      (z > 13 && z < 25) ||
      (!p.sea && Math.abs(x) < 57 && z > -80 && z < 14)
    ) {
      continue;
    }
    const height = 5 + rand() * (p.sea ? 13 : 18);
    cylinder(
      root,
      p.pine,
      x,
      height * 0.29,
      z,
      0,
      height * 0.25,
      height * 0.81,
      7,
    );
    cylinder(
      root,
      i % 4 === 0 ? p.leaves : p.pine,
      x,
      height * 0.64,
      z,
      0,
      height * 0.18,
      height * 0.72,
      7,
    );
  }
}
