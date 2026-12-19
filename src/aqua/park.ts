import * as T from "three";
import { inscription } from "../academic/gallery";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  lit,
  mesh,
  painting,
  panel,
  radial,
  ring,
  rng,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import {
  gatePosts,
  gateZ,
  loungers,
  palms,
  parasols,
  parkRadius,
} from "./plan";
import { flumes } from "./flumes";
import { poolsAndSpray } from "./water";
import { glassDome } from "./dome";

function palette() {
  return {
    gold: surface(0xffb345, 0.46, 0.28),
    navy: surface(0x125472, 0.2, 0.36),
    white: surface(0xfff1d0),
    berry: surface(0xef4258),
    bulb: lit(0xffcc63, 2.7),
    foam: lit(0xc9f6ff, 1.56),
    shadow: radial(0x30294b, 0.68, true),
  };
}
export type Enamel = ReturnType<typeof palette>;

function promenade(parent: T.Group, p: Enamel) {
  const rand = rng(317);
  const texture = painting(512, 512, (ctx) => {
    ctx.fillStyle = "#956c62";
    ctx.fillRect(0, 0, 512, 512);
    const tiles = ["#edbe8e", "#ffcdb0", "#fdd0a5", "#efc399"];
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        ctx.fillStyle = tiles[Math.floor(rand() * tiles.length)];
        ctx.beginPath();
        ctx.roundRect(i * 64 + 1, j * 64 + 1, 62, 62, 4);
        ctx.fill();
        ctx.fillStyle = "#ffffeb8f";
        ctx.fillRect(i * 64 + 3, j * 64 + 2, 57, 1.4);
      }
    }
    for (let i = 0; i < 14500; i++) {
      ctx.fillStyle = i % 2 ? "#fff0c541" : "#90343429";
      ctx.fillRect(rand() * 512, rand() * 512, rand() * 3 + 1, 2);
    }
  });
  texture.repeat.set(10, 10);
  const paving = new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.097,
  });
  mesh(
    parent,
    new T.CircleGeometry(parkRadius - 0.35, 96),
    paving,
    0,
    0.004,
    0,
  ).rotation.x = -turn / 4;
  for (const radius of [26.3, 26.61, 27.56]) {
    const line = new T.RingGeometry(radius - 0.065, radius + 0.065, 96);
    mesh(
      parent,
      line,
      radius === 26.61 ? p.gold : p.navy,
      0,
      0.018,
      0,
    ).rotation.x = -turn / 4;
  }
  const gate = group(parent, 0, 0, gateZ);
  for (const x of gatePosts) {
    panel(gate, p.shadow, x, 0.019, 0, 2.95, 2.95).rotation.x = -turn / 4;
    cylinder(gate, p.navy, x, 2.25, 0, 0.225, 0.389, 4.52, 10);
    for (const y of [0.2, 0.56, 3.98, 4.37]) {
      cylinder(gate, p.gold, x, y, 0, 0.39, 0.45, 0.17, 10);
    }
    ball(gate, p.bulb, x, 4.65, 0, 0.332);
  }
  for (const x of [-3.1, 3.1]) {
    bar(gate, p.gold, [x, 4.87, 0], [x, 6.17, 0], 0.074);
  }
  const sign = inscription("Аквапарк");
  block(gate, p.gold, 0, 4.46, 0, 7.7, 1.58, 0.24);
  for (const face of [-1, 1]) {
    panel(gate, sign, 0, 4.46, face * 0.131, 7.52, 1.39).rotation.y =
      face < 0 ? Math.PI : 0;
  }
  for (const [offset, paint] of [
    [0, p.navy],
    [0.33, p.gold],
  ] as const) {
    mesh(
      gate,
      new T.TorusGeometry(4.56, 0.095, 7, 32, Math.PI),
      paint,
      0,
      4.09 + offset,
      0,
    ).scale.y = 0.548;
  }
  star(gate, p.gold, 0, 6.51, 0, 1.23);
  ball(gate, p.bulb, 0, 6.51, 0, 0.58);
  const seal = star(gate, p.gold, 0, 0.022, 0, 1.78, 8);
  seal.scale.z = 0.11;
  seal.rotation.x = -turn / 4;
  ring(gate, p.navy, 0, 0.018, 0, 1.93, 0.025, true, 32);
  for (let i = 0; i < 18; i++) {
    const a = (turn * i) / 18;
    const r = 2.14;
    const tile = block(
      gate,
      i % 2 ? p.navy : p.gold,
      r * Math.cos(a),
      0.019,
      r * Math.sin(a),
      0.26,
      0.02,
      0.23,
    );
    tile.rotation.y = -a;
  }
}

function tropicalShade(parent: T.Group, p: Enamel) {
  const rand = rng(4087);
  const bark = surface(0x915237);
  const greens = [surface(0x267d58), surface(0x6ab942), surface(0x419841)];
  const frond = new T.PlaneGeometry(1, 1, 2, 24);
  const pos = frond.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = 0.5 - pos.getY(i);
    const edge = pos.getX(i) * 2;
    const width = Math.sin(t * Math.PI) ** 0.61 * (i % 6 < 3 ? 0.34 : 0.69);
    pos.setXYZ(
      i,
      width * edge,
      3.21 * t - 4.1 * t * t - width * Math.abs(edge) * 0.46,
      3.34 * t,
    );
  }
  frond.computeVertexNormals();
  for (const leaf of greens) {
    leaf.side = T.DoubleSide;
  }
  for (const [x, z] of palms) {
    const tree = group(parent, x, 0, z);
    tree.rotation.y = rand() * turn;
    const h = 4.4 + rand() * 1.66;
    panel(tree, p.shadow, 0, 0.019, 0, 3.66, 3.66).rotation.x = -turn / 4;
    cylinder(tree, p.white, 0, 0.31, 0, 0.57, 0.47, 0.62, 10);
    cylinder(tree, p.gold, 0, 0.59, 0, 0.61, 0.61, 0.105, 10);
    bar(tree, bark, [0, 0.46, 0], [0, h, 0.56], 0.179);
    for (let i = 1; i <= 9; i++) {
      cylinder(
        tree,
        bark,
        0,
        (h * i) / 10,
        (0.56 * i) / 10,
        0.192,
        0.246,
        0.17,
        8,
      );
    }
    for (let i = 0; i < 13; i++) {
      const blade = mesh(tree, frond, greens[i % 3], 0, h, 0.56);
      blade.rotation.set(
        i % 2 ? -0.24 : 0.36,
        i * 2.39 + rand() * 0.2,
        0,
        "YXZ",
      );
      blade.scale.setScalar(0.73 + rand() * 0.34);
    }
    for (let i = 0; i < 3; i++) {
      ball(
        tree,
        bark,
        0.297 * Math.cos(i * 2.1),
        h - 0.16,
        0.56 + 0.297 * Math.sin(i * 2.1),
        0.22,
        0.29,
        0.22,
      );
    }
  }
  for (const { x, z, angle } of parasols) {
    const lounge = group(parent, x, 0, z);
    lounge.rotation.y = angle;
    panel(lounge, p.shadow, 0, 0.019, 0, 5.67, 5.67).rotation.x = -turn / 4;
    cylinder(lounge, p.gold, 0, 1.54, 0, 0.057, 0.079, 3.09, 8);
    const stripe = x * z > 0 ? p.berry : p.navy;
    for (let i = 0; i < 12; i++) {
      const side = group(lounge);
      side.rotation.y = (turn * i) / 12;
      const cloth = i % 2 ? stripe : p.white;
      mesh(
        side,
        new T.CylinderGeometry(0.073, 2.26, 0.79, 3, 1, true, 0, turn / 12),
        cloth,
        0,
        2.88,
        0,
      );
      ball(side, cloth, 0.562, 2.487, 2.1, 0.61, 0.214, 0.089).rotation.y =
        turn / 24;
    }
    ball(lounge, p.gold, 0, 3.32, 0, 0.133);
  }
  for (const { x, z, angle } of loungers) {
    const seat = group(parent, x, 0, z);
    seat.rotation.y = angle;
    const stripe = x * z > 0 ? p.berry : p.navy;
    panel(seat, p.shadow, 0, 0.026, 0, 1.89, 3.65).rotation.x = -turn / 4;
    for (const foot of [-0.46, 0.46]) {
      bar(seat, p.gold, [foot, 0, 0.85], [foot, 0.59, -0.61], 0.052);
      bar(seat, p.gold, [foot, 0, -0.63], [foot, 0.59, 0.83], 0.052);
    }
    block(seat, p.white, 0, 0.59, 0.27, 1.02, 0.111, 1.74);
    block(seat, p.white, 0, 0.98, -0.858, 1.02, 0.11, 0.99).rotation.x = 0.946;
    for (const x of [-0.33, 0, 0.33]) {
      block(seat, stripe, x, 0.648, 0.27, 0.17, 0.011, 1.74);
      block(seat, stripe, x, 1.017, -0.802, 0.17, 0.011, 0.99).rotation.x =
        0.946;
    }
  }
}

export function waterPark() {
  const root = new T.Group();
  root.name = "Аквапарк";
  const fixed = group(root);
  const p = palette();
  promenade(fixed, p);
  tropicalShade(fixed, p);
  const spray = poolsAndSpray(root, fixed, p);
  const stream = flumes(fixed, p);
  bake(fixed);
  const roof = glassDome(root, p);
  return {
    root,
    update(time: number) {
      spray(time);
      stream(time);
      roof(time);
    },
  };
}
