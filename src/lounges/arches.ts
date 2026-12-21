import * as T from "three";
import type { Decor } from "../commonRoom";
import type { House } from "../houses";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  mesh,
  ring,
  star,
  turn,
  type Point,
} from "../rooms/workshop";

// The sleeping wing starts just behind the double-height lounge.
// Leave the lower and upper thresholds clear of every fixture.
function gildedWings(frame: T.Group, p: Decor) {
  for (const sign of [-1, 1]) {
    const spread = group(frame);
    spread.scale.x = sign;
    for (let i = 0; i < 5; i++) {
      const length = 0.687 - 0.058 * i;
      const x = 0.298 + length;
      const y = 3.715 - 0.112 * i;
      const z = 0.05 + 0.026 * i;
      const plume = ball(
        spread,
        i % 2 ? p.lining : p.gold,
        x,
        y,
        z,
        length,
        0.12,
        0.063,
      );
      plume.rotation.z = 0.206;
      bar(
        spread,
        p.brass,
        [0.267, y - 0.16, z + 0.051],
        [x + length * 0.89, y + length * 0.19, z + 0.051],
        0.015,
      );
    }
    block(spread, p.ribbon, 1.31, 1.62, 0.019, 0.214, 3.24, 0.124);
    for (let i = 0; i < 5; i++) {
      const y = i * 0.57 + 0.35;
      bar(spread, p.gold, [1.212, y, 0.095], [1.31, y + 0.11, 0.095], 0.018);
      bar(spread, p.gold, [1.408, y, 0.095], [1.31, y + 0.11, 0.095], 0.018);
    }
  }
  ball(frame, p.ribbon, 0, 3.54, 0.157, 0.35, 0.35, 0.082);
  ring(frame, p.gold, 0, 3.54, 0.208, 0.335, 0.041);
  star(frame, p.light, 0, 3.54, 0.26, 0.247);
}

function floweringBough(frame: T.Group, p: Decor) {
  for (const side of [-1, 1]) {
    const twig = group(frame);
    twig.scale.x = side;
    const vine: Point[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const x =
        1.362 +
        0.075 * Math.cos(23 * t) -
        1.362 * T.MathUtils.smoothstep(t, 0.729, 1);
      const y = 3.63 * Math.sin(t * 1.41);
      vine.push([x, y, 0.028]);
      const leaf = group(twig, x, y, 0.076);
      leaf.rotation.z = i % 2 ? -0.913 : 0.913;
      ball(leaf, i % 2 ? p.green : p.velvet, 0, 0.108, 0, 0.092, 0.192, 0.063);
      if (i % 3 === 0) {
        const bloom = group(leaf, 0, 0, 0.057);
        for (let j = 0; j < 5; j++) {
          const bud = group(bloom);
          bud.rotation.z = (j * turn) / 5;
          ball(bud, p.lining, 0, 0.087, 0, 0.051, 0.081, 0.052);
        }
        ball(bloom, p.bulb, 0, 0, 0.065, 0.045);
      }
    }
    curve(twig, p.green, vine, 0.084, 36);
  }
  ball(frame, p.light, 0, 3.637, 0.134, 0.27, 0.27, 0.042);
  ball(frame, p.green, 0.087, 3.697, 0.19, 0.24, 0.24, 0.026);
}

function moonPhases(frame: T.Group, p: Decor) {
  block(frame, p.midnight, 0, 3.536, 0.013, 3.1, 0.638, 0.092);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.429;
    const y = 3.52;
    const radius = 0.177;
    ring(frame, p.gold, x, y, 0.088, radius + 0.021, 0.014);
    ball(frame, p.light, x, y, 0.087, radius, radius, 0.016);
    if (i === 0) {
      continue;
    }
    // A dark disc cuts the lit hemisphere down to a crescent.
    const phase = group(frame, x, y, 0.125);
    phase.scale.x = Math.sign(i);
    const shadow = new T.Shape();
    const arc = Math.acos(1 - Math.abs(i) * 0.46);
    const edge = radius * Math.cos(arc);
    const height = radius * Math.sin(arc);
    shadow.absarc(0, 0, radius, -arc, arc, false);
    shadow.quadraticCurveTo(-edge, height * 0.18, edge, -height);
    mesh(phase, new T.ShapeGeometry(shadow, 8), p.midnight, 0, 0, 0);
  }
  for (const sign of [-1, 1]) {
    const x = sign * 1.33;
    cylinder(frame, p.velvet, x, 1.6, 0.034, 0.104, 0.143, 3.22);
    for (let i = 0; i < 10; i++) {
      const y = 0.187 + i * 0.311;
      star(
        frame,
        i % 2 ? p.light : p.gold,
        x,
        y,
        0.183,
        i % 2 ? 0.043 : 0.087,
        4,
      );
    }
  }
}

function captainDoor(frame: T.Group, p: Decor) {
  const planks = group(frame);
  block(planks, p.velvet, 0, 3.51, 0.03, 2.7, 0.48, 0.156);
  for (const sign of [-1, 1]) {
    const edge = group(frame);
    edge.scale.x = sign;
    bar(edge, p.wood, [1.33, 0, 0], [1.33, 3.737, 0], 0.121);
    for (let i = 0; i < 8; i++) {
      ring(edge, p.brass, 1.332, 0.28 + 0.403 * i, 0, 0.124, 0.031, true, 10);
    }
    for (const offset of [0, 0.12]) {
      curve(
        edge,
        p.lining,
        [
          [0.257, 3.4 + offset, 0.133],
          [0.59, 3.486 + offset, 0.133],
          [0.93, 3.401 + offset, 0.133],
          [1.31, 3.56 + offset, 0.133],
        ],
        0.024,
        14,
      );
    }
  }
  ring(frame, p.gold, 0, 3.51, 0.164, 0.25, 0.028);
  ball(frame, p.bulb, 0, 3.51, 0.167, 0.157);
}

const carvings = {
  wing: gildedWings,
  grove: floweringBough,
  star: moonPhases,
  tide: captainDoor,
};

export function doorTrim(
  room: T.Group,
  p: Decor,
  house: House,
  upstairs: boolean,
) {
  const frame = group(room, 0, upstairs ? 4.2 : 0, -10.842);
  carvings[house.id](frame, p);
}
