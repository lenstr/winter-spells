import * as T from "three";
import { paint, randomSequence, starMap } from "./art";

function avenue(
  ctx: CanvasRenderingContext2D,
  points: T.Vector3[],
  width: number,
  seed: number,
) {
  const rand = randomSequence(seed);
  const road = new T.CatmullRomCurve3(points);
  const course = road.getSpacedPoints(Math.ceil(road.getLength() / 0.39));
  ctx.beginPath();
  for (const p of course) {
    ctx.lineTo(p.x, p.z);
  }
  ctx.lineJoin = "round";
  for (const [w, color] of [
    [width + 0.4, "#9f9eca36"],
    [width, "#8584b33a"],
    [width - 0.21, "#ffffff65"],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  for (const [i, p] of course.entries()) {
    if (!i) {
      continue;
    }
    const before = course[i - 1];
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(Math.atan2(before.x - p.x, p.z - before.z));
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const w = 0.401 + rand() * 0.16;
        const x = sign * (width * 0.49 - j * 0.509 + rand() * 0.075);
        const y = rand() * 0.135;
        const cover = 0.94 - (0.81 * j) / 3 + 0.26 * Math.sin(i * 0.266 + j);
        if (cover < 0.24 || rand() < 0.18) {
          continue;
        }
        ctx.globalAlpha = Math.min(0.86, cover) * 0.82;
        ctx.beginPath();
        ctx.roundRect(x - w * 0.5, y - 0.325, w, 0.368, 0.097);
        ctx.strokeStyle = "#8183ac";
        ctx.lineWidth = 0.04;
        ctx.stroke();
        const gradient = ctx.createLinearGradient(x, y - 0.325, x, y);
        gradient.addColorStop(0, "#eef1ff");
        gradient.addColorStop(0.28, rand() < 0.49 ? "#babad7" : "#acabcb");
        gradient.addColorStop(1, "#e1e2f5");
        ctx.fillStyle = gradient;
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function shoeprints(
  ctx: CanvasRenderingContext2D,
  points: T.Vector3[],
  size: number,
  seed: number,
) {
  const rand = randomSequence(seed);
  const walk = new T.CatmullRomCurve3(points);
  const steps = Math.floor(walk.getLength() / (size * 0.59));
  for (let i = 0; i < steps; i++) {
    const u = i / steps;
    const p = walk.getPointAt(u);
    const dir = walk.getTangentAt(u);
    const side = i % 2 ? 1 : -1;
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(Math.atan2(-dir.x, dir.z) + side * 0.09);
    ctx.scale(size, size);
    ctx.translate(side * (0.092 + rand() * 0.059), 0);
    ctx.globalAlpha = 0.28 + rand() * 0.22;
    for (const [width, length, y] of [
      [0.169, 0.196, 0.043],
      [0.141, 0.109, -0.096],
    ]) {
      ctx.beginPath();
      ctx.roundRect(-width / 2, y - length / 2, width, length, 0.05);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.081;
      ctx.stroke();
      const depth = ctx.createLinearGradient(-0.1, 0, 0.1, 0);
      depth.addColorStop(0, "#7776a7");
      depth.addColorStop(1, "#b2b0d1");
      ctx.fillStyle = depth;
      ctx.fill();
    }
    ctx.restore();
  }
}

export function courtyardSnow() {
  const rand = randomSequence(3095);
  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#e1e6ff";
    ctx.fillRect(0, 0, 2048, 2048);
    ctx.scale(64, 2048 / 38);
    ctx.translate(16, 19);
    const at = (x: number, z: number) => new T.Vector3(x, 0, z);
    avenue(ctx, [at(0, 20), at(0.28, 13), at(-0.25, 8), at(0, 0)], 6.88, 331);
    for (const sign of [-1, 1]) {
      avenue(
        ctx,
        [
          at(sign * 3, 2.1),
          at(sign * 6.7, 1.3),
          at(sign * 10, 1.42),
          at(sign * 15.42, 1.51),
        ],
        2.285,
        98 + sign,
      );
    }
    function wash(
      x: number,
      z: number,
      r: number,
      d: number,
      tint: string,
      opacity: number,
    ) {
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(r, d);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, tint);
      gradient.addColorStop(1, tint + "00");
      ctx.fillStyle = gradient;
      ctx.globalAlpha = opacity;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    for (let i = 0; i < 420; i++) {
      const x = rand() * 32 - 16;
      const z = rand() * 32 - 12;
      wash(
        x,
        z,
        0.36 + rand() * 1.8,
        0.24 + rand() * 0.42,
        i % 2 ? "#7b84e3" : "#fff7ff",
        0.05 + rand() * 0.14,
      );
    }
    for (const sign of [-1, 1]) {
      wash(14 * sign, 3, 3.8, 24, "#333070", 0.42);
      wash(7 * sign, 1.35, 5.75, 2.72, "#6761ab", 0.24);
      wash(6 * sign, -9, 4.92, 13, "#463981", 0.39);
      for (const z of [8.5, 14]) {
        wash(6 * sign, z, 3.53, 2.8, "#ffaf5d", 0.42);
        wash(6 * sign, z, 1.25, 1.16, "#413878", 0.66);
      }
      for (let j = 0; j < 84; j++) {
        const z = rand() * 17;
        const x = sign * (3.46 + 0.33 * Math.sin(z * 0.61) + rand() * 0.91);
        wash(x, z, 0.51, 0.38, "#8584c0", 0.22);
        wash(x, z - 0.095, 0.46, 0.32, "#ffffff", 0.48);
      }
    }
    for (let i = 0; i < 70; i++) {
      const z = rand() * 16;
      const x = rand() * 8 - 4;
      wash(x, z, 0.095 + rand() * 0.52, 0.094, "#b5b4db", 0.32);
    }
    wash(7.6, 4.6, 4.2, 3.3, "#ffad52", 0.45);
    wash(0, -0.26, 6, 1.95, "#464288", 0.38);
    shoeprints(
      ctx,
      [at(-1.07, 19), at(0.22, 10.8), at(0.94, 6), at(-1.22, 0)],
      0.94,
      17,
    );
    shoeprints(
      ctx,
      [
        at(12.32, 1.85),
        at(6, 1.193),
        at(-1.44, 4.76),
        at(-5.59, 3.54),
        at(-14.76, 1.884),
      ],
      0.78,
      81,
    );
  };
  return paint(2048, draw, "courtyard-snow");
}

export function winterPath() {
  const rand = randomSequence(5071);
  const positions = new T.BufferAttribute(new Float32Array(1700 * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(1700 * 3), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  for (let i = 0; i < positions.count; i++) {
    const x = rand() * 26 - 13;
    const z = rand() * 18;
    positions.setXYZ(i, x, 0.021, z);
  }
  const flakes = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: starMap,
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      size: 0.055,
      depthWrite: false,
    }),
  );
  function update(time: number) {
    for (let i = 0; i < positions.count; i++) {
      const pulse = Math.max(0, Math.cos(time * 2.15 + i * 202.713)) ** 8;
      colors.setXYZ(i, pulse * 1.45, pulse * 1.68, pulse * 2.13);
    }
    colors.needsUpdate = true;
  }
  return { flakes, update };
}
