import * as T from "three";
import { block as cushion } from "../art";
import { markLantern } from "../lanterns";
import {
  ball,
  bar,
  block,
  curve,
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
} from "../rooms/workshop";

function mahogany() {
  const grain = painting(256, 256, (ctx) => {
    const rand = rng(65);
    const varnish = ctx.createLinearGradient(0, 0, 0, 256);
    varnish.addColorStop(0, "#512531");
    varnish.addColorStop(0.5, "#813b29");
    varnish.addColorStop(1, "#5b2527");
    ctx.fillStyle = varnish;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 320; i++) {
      const y = rand() * 280 - 10;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const grain =
          Math.sin(x / 18 + y / 33) * 2.1 + Math.cos(x / 44 + y / 26) * 4;
        ctx.lineTo(x, y + grain);
      }
      ctx.strokeStyle = i % 3 ? "#ffcea911" : "#300e2044";
      ctx.lineWidth = rand() + 0.3;
      ctx.stroke();
    }
  });
  return new T.MeshStandardMaterial({
    map: grain,
    roughness: 0.38,
    bumpMap: grain,
    bumpScale: 0.009,
  });
}

function nap() {
  return painting(256, 256, (ctx) => {
    const rand = rng(414);
    const sheen = ctx.createRadialGradient(116, 84, 38, 128, 128, 166);
    sheen.addColorStop(0, "#ffffff");
    sheen.addColorStop(0.7, "#dedbe4");
    sheen.addColorStop(1, "#746983");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7900; i++) {
      ctx.fillStyle = i % 2 ? "#48345724" : "#ffffff34";
      ctx.fillRect(rand() * 256, rand() * 256, 0.9, 1.9);
    }
  });
}

export function fittings() {
  const napMap = nap();
  const brass = surface(0xffbf57, 0.64, 0.28);
  brass.emissive.set(0x482308);
  return {
    brass,
    oak: mahogany(),
    trim: surface(0x431e27, 0.15, 0.42),
    leather: surface(0x8e4828, 0.14, 0.44),
    linen: surface(0xffdeac),
    blue: surface(0x182043),
    wick: lit(0xffcf70, 3.8),
    glow: radial(0xff9836, 0.45),
    shadow: radial(0x1d0a22, 0.74, true),
    velvet: [0xa41639, 0x0f7d71, 0x5541a0].map((tint) => {
      const fabric = surface(tint, 0.05, 0.85);
      fabric.map = napMap;
      fabric.emissive.copy(fabric.color).multiplyScalar(0.065);
      return fabric;
    }),
  };
}

export type Fittings = ReturnType<typeof fittings>;

export function placard(name: string) {
  const map = painting(576, 160, (ctx) => {
    const enamel = ctx.createLinearGradient(0, 0, 0, 160);
    enamel.addColorStop(0, "#362542");
    enamel.addColorStop(0.7, "#0d1934");
    enamel.addColorStop(1, "#332144");
    ctx.fillStyle = enamel;
    ctx.fillRect(0, 0, 576, 160);
    ctx.strokeStyle = "#fdbd68";
    for (const rim of [6, 14]) {
      ctx.lineWidth = rim === 6 ? 5 : 1;
      ctx.beginPath();
      ctx.roundRect(rim, rim, 576 - 2 * rim, 160 - 2 * rim, 26 - rim);
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff3ba";
    ctx.font = "bold 103px Alegreya, Georgia, serif";
    ctx.fillText(name, 288, 78, 364);
    ctx.fillStyle = "#ffc661";
    for (const x of [65, 511]) {
      ctx.save();
      ctx.translate(x, 80);
      ctx.fill(new Path2D("M0 -34L6 -6L25 0L6 6L0 34L-6 6L-25 0L-6 -6Z"));
      ctx.restore();
    }
  });
  return new T.MeshBasicMaterial({ map });
}

export function carpet() {
  const map = painting(512, 512, (ctx) => {
    ctx.fillStyle = "#832337";
    ctx.fillRect(0, 0, 512, 512);
    for (const d of [4, 17, 28, 74, 84, 93]) {
      for (const edge of [d, 512 - d]) {
        ctx.fillStyle = d === 28 || d === 74 ? "#ffd082" : "#d79854";
        ctx.fillRect(0, edge - 1.6, 512, 3.2);
      }
    }
    const flower = new Path2D(
      "M0 -1Q0 -.42 .16 -.35L.48 -.48L.35 -.16Q.42 0 1 0Q.42 0 .35 .16L.48 .48L.16 .35Q0 .42 0 1Q0 .42 -.16 .35L-.48 .48L-.35 .16Q-.42 0 -1 0Q-.42 0 -.35 -.16L-.48 -.48L-.16 -.35Q0 -.42 0 -1Z",
    );
    function stitch(x: number, y: number, r: number) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r, r);
      ctx.fillStyle = "#f5ba66";
      ctx.fill(flower);
      ctx.restore();
    }
    for (let i = 0; i < 8; i++) {
      stitch(32 + 64 * i, 51, 22);
      stitch(32 + 64 * i, 461, 22);
      stitch(32 + 64 * i, i % 2 ? 124 : 388, 14);
    }
    for (const centre of [0, 256, 512]) {
      ctx.save();
      ctx.translate(centre, 256);
      ctx.fillStyle = "#501833";
      ctx.strokeStyle = "#d9904a";
      ctx.lineWidth = 3;
      const shape = new Path2D(
        "M0 -144L66 -66L128 0L66 66L0 144L-66 66L-128 0L-66 -66Z",
      );
      ctx.fill(shape);
      ctx.stroke(shape);
      stitch(0, 0, 104);
      ctx.restore();
    }
    const rand = rng(14);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = i % 2 ? "#fade9a22" : "#360f2d4d";
      ctx.fillRect(rand() * 512, rand() * 512, 2, 1.3);
    }
  });
  map.repeat.x = 8;
  return new T.MeshStandardMaterial({ map, roughness: 0.97 });
}

export function soft(
  parent: T.Group,
  cover: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const pad = mesh(parent, cushion, cover, x, y, z);
  pad.scale.set(w, h, d);
  return pad;
}

export function coachLamp(
  parent: T.Group,
  p: Fittings,
  x: number,
  y: number,
  z: number,
) {
  const lamp = group(parent, x, y, z);
  cylinder(lamp, p.trim, 0, 0.28, 0, 0.1, 0.22, 0.14, 8);
  const bulb = cylinder(lamp, p.wick, 0, 0, 0, 0.175, 0.126, 0.48, 8);
  for (const height of [-0.24, 0.24]) {
    cylinder(lamp, p.brass, 0, height, 0, 0.21, 0.21, 0.056, 8);
  }
  for (const sign of [-1, 1]) {
    bar(
      lamp,
      p.brass,
      [sign * 0.095, -0.23, 0.09],
      [sign * 0.13, 0.23, 0.12],
      0.014,
    );
  }
  ball(lamp, p.brass, 0, -0.3, 0, 0.055, 0.09, 0.055);
  markLantern(
    bulb,
    panel(lamp, p.glow, 0, 0, 0.21, 1.9, 1.9),
    panel(lamp, p.glow, 0, 0, -0.21, 1.9, 1.9),
  );
}

export function sofa(
  parent: T.Group,
  p: Fittings,
  cover: T.Material,
  side: number,
) {
  const seat = group(parent, 0, 0, 1.54);
  seat.scale.x = side;
  const shadow = panel(seat, p.shadow, 1.96, 0.033, 0, 2.7, 5.28);
  shadow.rotation.x = -Math.PI / 2;
  block(seat, p.trim, 2.1, 0.23, 0, 1.26, 0.44, 3.48);
  block(seat, p.brass, 1.46, 0.21, 0, 0.021, 0.042, 3.47);
  soft(seat, p.oak, 2.68, 1.08, 0, 0.35, 1.93, 3.57);
  soft(seat, cover, 2.02, 0.49, 0, 1.28, 0.25, 3.44);
  bar(seat, p.brass, [1.391, 0.5, -1.62], [1.391, 0.5, 1.62], 0.013);
  for (let i = -1; i <= 1; i++) {
    const z = i * 1.08;
    soft(seat, cover, 2.44, 1.24, z, 0.39, 1.39, 1.075).rotation.z = -0.08;
    for (const y of [0.96, 1.45]) {
      const x = 2.225 + (y - 1.2) * 0.08;
      ball(seat, p.brass, x, y, z, 0.026, 0.041, 0.041);
      for (const sign of [-1, 1]) {
        for (const slope of [-1, 1]) {
          bar(
            seat,
            cover,
            [x + 0.009, y, z],
            [x + 0.017 + slope * 0.022, y + slope * 0.25, z + sign * 0.535],
            0.012,
          );
        }
      }
    }
  }
  for (const z of [-1.65, 1.65]) {
    soft(seat, p.oak, 2.11, 0.53, z, 1.28, 0.86, 0.16);
    soft(seat, cover, 2.09, 1, z, 1.36, 0.23, 0.25);
    star(seat, p.brass, 2.04, 0.54, z + Math.sign(z) * 0.089, 0.23, 4);
  }
  soft(seat, p.linen, 2.11, 1.01, 1.09, 0.29, 0.79, 0.76).rotation.set(
    0.23,
    0,
    -0.17,
  );
  block(seat, p.brass, 2.46, 2.05, 0, 0.49, 0.039, 3.44);

  // The brass luggage rack hangs above the backrest, clear of the rider.
  for (const x of [1.95, 2.31, 2.63]) {
    bar(seat, p.brass, [x, 2.69, -1.77], [x, 2.69, 1.77], 0.033);
  }
  for (const z of [-1.66, 0, 1.66]) {
    curve(
      seat,
      p.brass,
      [
        [2.91, 2.34, z],
        [2.67, 2.5, z],
        [1.94, 2.68, z],
        [1.94, 2.84, z],
      ],
      0.035,
      9,
    );
  }
  for (const offset of [-0.8, 0.68]) {
    const trunk = group(seat, 2.39, 2.99, offset);
    soft(trunk, offset < 0 ? p.leather : p.blue, 0, 0, 0, 0.8, 0.55, 1.09);
    for (const z of [-0.36, 0.36]) {
      block(trunk, p.trim, 0, 0, z, 0.815, 0.56, 0.091);
      block(trunk, p.brass, -0.416, 0.014, z, 0.032, 0.105, 0.13);
    }
    curve(
      trunk,
      p.brass,
      [
        [-0.41, 0, -0.14],
        [-0.49, 0, -0.11],
        [-0.49, 0, 0.11],
        [-0.41, 0, 0.14],
      ],
      0.027,
      6,
    );
  }
}

export function tea(parent: T.Group, p: Fittings) {
  const table = group(parent, 0, 0, 3.53);
  cylinder(table, p.trim, 0, 0.46, 0, 0.09, 0.14, 0.92);
  cylinder(table, p.brass, 0, 0.08, 0, 0.18, 0.38, 0.16);
  soft(table, p.oak, 0, 0.93, 0, 1.94, 0.14, 0.78);
  block(table, p.brass, 0, 0.93, -0.389, 1.83, 0.032, 0.019);
  for (const x of [-0.57, 0.57]) {
    cylinder(table, p.linen, x, 1.021, -0.05, 0.195, 0.14, 0.049);
    cylinder(table, p.linen, x, 1.142, -0.05, 0.135, 0.076, 0.2);
    cylinder(table, p.trim, x, 1.241, -0.05, 0.126, 0.126, 0.008);
    ring(table, p.brass, x, 1.246, -0.05, 0.133, 0.013, true, 18);
    ring(table, p.linen, x + Math.sign(x) * 0.135, 1.16, -0.05, 0.049, 0.014);
  }
  ball(table, p.linen, 0, 1.194, 0.073, 0.205, 0.192, 0.201);
  cylinder(table, p.brass, 0, 1.357, 0.073, 0.08, 0.163, 0.076);
  ball(table, p.brass, 0, 1.417, 0.073, 0.047);
  curve(
    table,
    p.linen,
    [
      [0.103, 1.12, 0.073],
      [0.219, 1.168, 0.073],
      [0.298, 1.304, 0.073],
      [0.371, 1.34, 0.073],
    ],
    0.047,
    8,
  );
  ring(table, p.brass, -0.194, 1.212, 0.073, 0.104, 0.021);
}
