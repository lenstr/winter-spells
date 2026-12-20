import * as T from "three";
import { lanternGlow } from "./lanterns";
import {
  Scenery,
  ball,
  bronze,
  candle,
  fir,
  gold,
  ivory,
  lightSprite,
  masonry,
  paint,
  pebble,
  ring,
  rod,
  standard,
  star,
  tau,
  timber,
} from "./art";
import type { GrowingSeason } from "./courtyardTrees";

// Deform a single surface so the glowing carving follows the ribs.
function pumpkin() {
  const shape = new T.SphereGeometry(1, 52, 16);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const rib = Math.cos(10 * Math.atan2(x, z));
    const r = 1 - 0.106 * ((1 - rib) * 0.5) ** 2;
    p.setXYZ(i, x * r, y * (0.82 - 0.16 * y ** 12), z * r);
  }
  shape.computeVertexNormals();
  return shape;
}

function carving() {
  return paint(512, (ctx) => {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#ffcc66";
    ctx.shadowColor = "#ff6700";
    ctx.shadowBlur = 12;
    // The front meridian is at U=0.25 on SphereGeometry.
    ctx.save();
    ctx.translate(128, 256);
    ctx.scale(1, 2.5);
    ctx.beginPath();
    ctx.moveTo(-57, 8);
    ctx.bezierCurveTo(-40, 42, 43, 42, 56, 8);
    ctx.bezierCurveTo(32, 24, -23, 24, -57, 8);
    ctx.fill();
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sign * 28, -10, 9.5, 13, sign * 0.18, 0, tau);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sign * 51, 2, 4, 0, tau);
      ctx.fill();
    }
    ctx.restore();
    for (const x of [30, 226, 290, 386, 453]) {
      ctx.save();
      ctx.translate(x, 256);
      ctx.scale(1, 2.7);
      ctx.beginPath();
      for (let j = 0; j < 16; j++) {
        const a = (j * tau) / 16;
        const radius = j % 2 ? 9 : j % 4 ? 17 : 28;
        ctx.lineTo(radius * Math.cos(a), radius * Math.sin(a));
      }
      ctx.fill();
      ctx.restore();
    }
  });
}

function harvest() {
  const group = new T.Group();
  const set = new Scenery();
  const shape = pumpkin();
  const skin = standard(0xe85609, 0.48);
  const lantern = standard(0xea560a, 0.44);
  lantern.emissive.setScalar(2.38);
  lantern.emissiveMap = carving();
  // The cut-outs go dark, but the pumpkin skin keeps its orange colour.
  lantern.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#ifdef USE_COLOR
        totalEmissiveRadiance *= step(0.5, vColor.r);
      #endif`,
    );
  };
  for (const [x, y, z, size, rotation, lit] of [
    [4.47, 0.534, 5.23, 0.735, -0.47, true],
    [4.96, 0.225, 5.83, 0.327, 0.24, false],
    [4.04, 0.164, 5.81, 0.231, 0.16, false],
    [6.4, 0.288, 5.86, 0.41, -1.32, false],
    [7.05, 0.36, 6.32, 0.514, -0.68, true],
    [7.71, 0.21, 6.53, 0.292, 0.59, false],
    [-8.04, 0.26, -4.15, 0.395, 0.51, true],
    [-7.54, 0.173, -4.3, 0.245, 1.16, false],
    [-6.74, 0.228, 8.86, 0.318, 0.56, true],
    [-6.46, 0.129, 9.26, 0.18, 0.31, false],
  ] as const) {
    set.frame
      .makeRotationY(rotation)
      .scale(new T.Vector3().setScalar(size))
      .setPosition(x, y, z);
    if (lit) {
      set.bulb(shape, lantern, 0, 0, 0, 1);
    } else {
      set.put(shape, skin, 0, 0, 0);
    }
    set.put(rod, timber, 0.045, 0.88, 0, 0.092, 0.49, 0.092, 0, 0, -0.24);
    set.put(pebble, fir, -0.14, 0.79, 0.09, 0.34, 0.07, 0.15, 0.3, 0.23, -0.23);
    if (lit) {
      const glow = lightSprite(0xff9a22, size * 2.5, 0.29);
      glow.position.set(0, 0, 1.09).applyMatrix4(set.frame);
      const offset = new T.Vector3(x, y, z).sub(glow.position);
      lanternGlow(glow, offset.divideScalar(glow.scale.x));
      group.add(glow);
    }
  }
  set.bake(group);
  return group;
}

function sundial() {
  const group = new T.Group();
  const set = new Scenery();
  const stone = masonry(1.33, 1.4);
  const lapis = standard(0x1d3469);
  for (const [radius, y, h, color] of [
    [0.71, 0.12, 0.25, stone],
    [0.59, 0.31, 0.131, ivory],
    [0.41, 0.59, 0.47, stone],
    [0.47, 0.83, 0.092, gold],
    [0.58, 0.94, 0.154, lapis],
    [0.61, 1.035, 0.058, gold],
  ] as const) {
    set.put(rod, color, 0, y, 0, radius, h, radius);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    set.put(
      star,
      gold,
      Math.sin(a) * 0.578,
      0.94,
      Math.cos(a) * 0.578,
      0.067,
      0.081,
      0.092,
      0,
      a,
    );
  }
  set.put(rod, bronze, 0, 1.65, 0, 0.034, 1.27, 0.034);
  for (const [pitch, yaw] of [
    [0, 0],
    [1.01, 0.16],
    [1.71, 0.39],
    [0.48, 1.42],
  ]) {
    set.put(ring, gold, 0, 1.65, 0, 0.596, 0.596, 0.64, pitch, yaw);
  }
  set.put(ball, candle, 0, 1.65, 0, 0.141);
  set.put(ball, gold, 0, 2.25, 0, 0.073);
  set.put(star, candle, 0, 1.65, 0, 0.42, 0.509, 0.42);
  set.bake(group);
  const glow = lightSprite(0xffc15c, 1.97, 0.71);
  glow.position.set(0, 1.65, 0.17);
  group.add(glow);
  group.position.set(4.47, 0, 5.23);
  group.rotation.y = -0.47;
  return group;
}

export function seasonalDecor(root: T.Group) {
  const pumpkins = harvest();
  const dial = sundial();
  root.add(pumpkins, dial);
  return (season: GrowingSeason) => {
    pumpkins.visible = season === "autumn";
    dial.visible = !pumpkins.visible;
  };
}
