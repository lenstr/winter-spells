// What every animal form keeps from the wizard: a bright look, the knitted
// scarf in the colours of the house and the star clasp of the school.
import {
  type Vec,
  Model,
  TAU,
  ball,
  blend,
  clamp,
  ease,
  mix,
  sheet,
  slab,
  star,
  tube,
} from "./sculpt";
import { Flesh, add, cross, ink, unit } from "./flesh";

// The game replaces these two dyes with the colours of the hero's house.
const WOOL = "9d3e21";
const STRIPE = "ce6532";
const GOLD = ink("f0b64a");

export type Eye = {
  at: Vec;
  r: number;
  iris: [string, string];
  look: Vec;
  /** Width of the pupil compared to its height. */
  slit?: number;
};
export type Wrap = {
  at: Vec;
  /** Expected neck radius. The wool itself follows the skin. */
  r: number;
  thick: number;
  tilt: number;
  drop: number;
};

const mirror = ([x, y, z]: Vec, side: number): Vec => [x * side, y, z];

/** A shining eye whose rings follow the painted bands exactly. */
export function eyes(m: Model, eye: Eye, detail = 1) {
  const { at, r, iris, look, slit = 1 } = eye;
  const dark = ink("170d1c");
  for (const side of [-1, 1]) {
    const axis = unit(mirror(look, side));
    const up = unit(add([0, 1, 0], axis, -axis[1]));
    const right = cross(up, axis);
    const bands = [
      0, 0.13, 0.27, 0.4, 0.42, 0.55, 0.68, 0.8, 0.83, 0.98, 1.2, 1.6,
    ];
    const globe = sheet(
      (u, v) => {
        const a = bands[Math.round(v * (bands.length - 1))];
        const c = Math.cos(u * TAU);
        const s = Math.sin(u * TAU);
        // Only the pupil is narrow, the globe itself stays round.
        const inner = a <= 0.41 ? mix(slit, 1, ease(0.4, 0.42, a)) : 1;
        const local: Vec = [
          Math.sin(a) * c * inner,
          Math.sin(a) * s,
          Math.cos(a),
        ];
        return mirror(at, side).map(
          (o, k) =>
            o +
            r * (right[k] * local[0] + up[k] * local[1] + axis[k] * local[2]),
        ) as Vec;
      },
      Math.round(30 * detail),
      bands.length - 1,
      80,
    ).flip();
    const ringOf = (p: Vec) => {
      const d = unit(add(p, mirror(at, side), -1));
      return Math.acos(
        clamp(d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2], -1, 1),
      );
    };
    m.add(
      globe,
      (p) => {
        const a = ringOf(p);
        if (a < 0.41 || a > 0.815) return dark;
        const low = clamp(0.5 - (p[1] - at[1]) / (r * 1.5));
        return ink(blend(iris[0], iris[1], clamp(low * 1.2 - 0.1)));
      },
      { rough: 0.24 },
      "eyes",
    );
    for (const [x, y, size] of [
      [-0.3, 0.42, 0.19],
      [0.3, -0.33, 0.1],
    ]) {
      const spot = unit([
        axis[0] + right[0] * x * side + up[0] * y,
        axis[1] + right[1] * x * side + up[1] * y,
        axis[2] + right[2] * x * side + up[2] * y,
      ]);
      m.add(
        ball(r * size, 10, 7).move(...add(mirror(at, side), spot, r * 0.95)),
        "ffffff",
        { light: 0.72 },
        "eyes",
      );
    }
  }
}

/** Scarf ring, two loose ends and the glowing star of the school. */
export function scarf(m: Model, f: Flesh, s: Wrap, parent: string) {
  const [x, y, z] = s.at;
  const place = (p: Vec): Vec => {
    const c = Math.cos(s.tilt);
    const d = Math.sin(s.tilt);
    return [x + p[0], y + p[1] * c - p[2] * d, z + p[1] * d + p[2] * c];
  };
  const round = 56;
  // The wool rests on the coat all the way around, whatever the neck.
  const girth = Array.from({ length: round }, (_, i) => {
    const a = (i / round) * TAU;
    const out = add(place([Math.sin(a), 0, -Math.cos(a)]), s.at, -1);
    return f.reach(s.at, out, s.r * 1.7);
  });
  const around = (a: number) => {
    let sum = 0;
    for (let k = -4; k <= 4; k++)
      sum +=
        girth[(((Math.round((a / TAU) * round) + k) % round) + round) % round];
    return sum / 9 + s.thick * 0.42;
  };
  const loop = sheet(
    (u, v) => {
      const a = u * TAU;
      const b = v * TAU;
      const fold =
        1 + 0.12 * Math.sin(a * 3 + 1) + 0.05 * Math.cos(b * 3 + a * 2);
      const knit = 1 + 0.045 * Math.cos(a * 38 + Math.sin(b) * 2);
      const d = around(a) + s.thick * Math.cos(b) * fold * knit;
      return place([
        d * Math.sin(a),
        s.thick * 1.32 * Math.sin(b) * fold * knit,
        -d * Math.cos(a),
      ]);
    },
    round,
    14,
    180,
  ).flip();
  const knitted = (p: Vec) => {
    const a = Math.atan2(p[0] - x, z - p[2]);
    return ((Math.floor((a / TAU) * 10 + 20) % 5) + 5) % 5 === 0
      ? STRIPE
      : WOOL;
  };
  m.add(loop, knitted, { rough: 0.95 }, parent);
  const front = place([0, -s.thick * 0.2, -around(0) - s.thick * 0.7]);
  for (const side of [0, 1]) {
    const sign = side * 2 - 1;
    const bone = "scarf_" + side;
    const root = add(front, [sign * s.thick * 0.45, -s.thick * 0.4, 0]);
    const w = s.thick * 0.95;
    const long = s.drop * (side ? 1 : 0.76);
    const flap = sheet(
      (u, v) => {
        const a = u * TAU;
        const wide = w * (0.6 + 0.42 * Math.pow(v, 0.6));
        const deep = s.thick * 0.24;
        const box =
          1 /
          Math.pow(
            Math.pow(Math.abs(Math.cos(a)), 4) +
              Math.pow(Math.abs(Math.sin(a)), 4),
            0.25,
          );
        return add(root, [
          Math.cos(a) * box * wide + sign * long * 0.16 * v,
          -long * v,
          Math.sin(a) * box * deep - s.thick * 0.35 * Math.sin(v * 2.5),
        ]);
      },
      16,
      16,
      70,
    ).flip();
    m.add(
      flap,
      (p) => {
        const t = (root[1] - p[1]) / long;
        return (t > 0.6 && t < 0.7) || (t > 0.8 && t < 0.9) ? STRIPE : WOOL;
      },
      { rough: 0.95 },
      bone,
    );
    for (let i = 0; i < 6; i++) {
      const at = add(root, [
        sign * long * 0.16 + w * 1.02 * (i / 2.5 - 1) * 0.86,
        -long * 0.99,
        -s.thick * 0.35 * Math.sin(2.5),
      ]);
      m.add(
        tube(
          [at, add(at, [0, -s.thick * 0.6, 0])],
          (t) => s.thick * 0.13 * (1 - 0.4 * t),
          6,
        ),
        i % 2 ? STRIPE : WOOL,
        {},
        bone,
      );
    }
  }
  const badge = s.thick * 0.86;
  const clasp = add(front, [0, 0, -s.thick * 0.42]);
  m.add(
    slab(star(5, badge * 1.22, badge * 0.62), badge * 0.5, 0.3)
      .turn(s.tilt * 0.4, 0, 0)
      .move(...clasp),
    GOLD,
    { gold: 0.75, glow: ["ffb84a", 0.5], rough: 0.3 },
    parent,
  );
  m.add(
    ball(badge * 0.36, 14, 9)
      .size(1, 1, 0.6)
      .move(...add(clasp, [0, 0, -badge * 0.26])),
    ink("9ff4ff"),
    { light: 0.9 },
    parent,
  );
}
