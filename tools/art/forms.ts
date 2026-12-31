// Shapes a young wizard can take. Each animal is modelled for this
// project around the same knitted scarf and star clasp, so the player still
// recognises the hero. Animals look along -Z and stand on the ground.
import {
  type Vec,
  Archive,
  Model,
  ball,
  blend,
  clamp,
  dice,
  ease,
  mix,
  spline,
  star,
  tube,
} from "./sculpt";
import {
  type Coat,
  Flesh,
  add,
  between,
  cross,
  ink,
  strands,
  unit,
} from "./flesh";
import { type Eye, type Wrap, eyes, scarf } from "./regalia";
import { eagle } from "./eagle";
import { fish } from "./fish";
import { mole } from "./mole";

const pack = new Archive();
type Limb = [Vec, Vec, Vec, Vec];

export type Beast = {
  name: string;
  /** Size of a skin cell. */
  cell: number;
  soft: number;
  /** Front leg and hind leg of the right side, from the hip to the paw. */
  fore: Limb;
  hind: Limb;
  foreGirth: [number, number, number, number];
  hindGirth: [number, number, number, number];
  paw: Vec;
  shovel?: Vec;
  hips: Vec;
  chest: Vec;
  neck: Vec;
  head: Vec;
  /** Where the right ear joins the head. */
  ear: Vec;
  trunk: (f: Flesh) => void;
  skull: (f: Flesh) => void;
  tail: Vec[];
  tailGirth: (t: number) => number;
  eye: Eye;
  nose: { at: Vec; size: Vec; tint: string };
  whisker?: { long: number; thick: number; tint: string };
  scarf: Wrap;
  coat: Coat;
  /** Locks that break the outline. */
  fluff: (f: Flesh, grow: Grow) => void;
  claws: string;
};

type Grow = (
  bone: string | null,
  root: Vec,
  flow: Vec,
  long: number,
  wide: number,
  lift?: number,
  curl?: number,
) => void;

const mirror = ([x, y, z]: Vec, side: number): Vec => [x * side, y, z];

function chain(
  m: Model,
  limb: Limb,
  prefix: string,
  parent: string,
  s: number,
) {
  m.joint(prefix + "upper", parent, mirror(limb[0], s));
  m.joint(prefix + "lower", prefix + "upper", mirror(limb[1], s));
  m.joint(prefix + "foot", prefix + "lower", mirror(limb[2], s));
}

function beast(b: Beast) {
  const m = new Model();
  const f = new Flesh(b.soft);
  const middle = between(b.hips, b.chest, 0.5);
  m.joint("body", null, middle);
  m.joint("hips", "body", b.hips);
  m.joint("chest", "body", b.chest);
  m.joint("neck", "chest", b.neck);
  m.joint("head", "neck", b.head);
  m.joint("eyes", "head", b.eye.at.map((v, k) => (k ? v : 0)) as Vec);
  m.joint("muzzle", "head", b.nose.at);
  for (const [i, s] of [-1, 1].entries()) {
    m.joint("ear_" + i, "head", mirror(b.ear, s));
    m.joint(
      "scarf_" + i,
      "chest",
      add(b.scarf.at, [s * b.scarf.thick * 0.5, 0, -b.scarf.r]),
    );
    chain(m, b.fore, `leg_${i}_`, "chest", s);
  }
  for (const [i, s] of [-1, 1].entries())
    chain(m, b.hind, `leg_${i + 2}_`, "hips", s);
  const TAIL = 5;
  const spine = spline(b.tail, 8);
  const along = (t: number) => {
    const at = clamp(t) * (spine.length - 1);
    const i = Math.min(spine.length - 2, Math.floor(at));
    return between(spine[i], spine[i + 1], at - i);
  };
  for (let i = 0; i < TAIL; i++)
    m.joint("tail_" + i, i ? "tail_" + (i - 1) : "hips", along(i / TAIL));

  b.trunk(f);
  b.skull(f);
  for (const [leg, girth, first] of [
    [b.fore, b.foreGirth, 0],
    [b.hind, b.hindGirth, 2],
  ] as [Limb, number[], number][])
    f.pair((s, i) => {
      const bone = `leg_${first + i}_`;
      const [hip, knee, ankle, toe] = leg.map((p) => mirror(p, s));
      const k = girth[1];
      f.cone(bone + "upper", hip, knee, girth[0], girth[1], girth[0] * 0.55);
      f.cone(bone + "lower", knee, ankle, girth[1] * 0.96, girth[2], k * 0.5);
      f.cone(bone + "foot", ankle, toe, girth[2], girth[3], k * 0.5);
      const [w, h, l] = first === 0 && b.shovel ? b.shovel : b.paw;
      f.egg(
        bone + "foot",
        add(toe, [0, h * 0.55 - toe[1], -l * 0.3]),
        [w, h, l * 0.8],
        k * 0.4,
      );
      for (const j of [-1.5, -0.5, 0.5, 1.5])
        f.egg(
          bone + "foot",
          add(toe, [
            j * w * 0.5,
            h * 0.45 - toe[1],
            -l * (0.86 - 0.1 * Math.abs(j)),
          ]),
          [w * 0.32, h * 0.52, l * 0.36],
          w * 0.12,
        );
    });
  const steps = 15;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const next = (i + 1) / steps;
    f.cone(
      "tail_" + Math.min(TAIL - 1, Math.floor((t + 0.01) * TAIL)),
      along(t),
      along(next),
      b.tailGirth(t),
      b.tailGirth(next),
      i ? b.tailGirth(t) * 0.14 : 0.03,
    );
  }
  const skin = f.wrap(b.cell);
  const tint = f.tint(b.coat);
  m.add(skin, tint, { rough: 0.9 }, f.weights);
  b.fluff(f, (bone, root, flow, long, wide, lift = 0.25, curl = 0) => {
    const lock = f.lock(root, flow, long, wide, lift, curl);
    const base = f.at(f.settle(root));
    const colour = b.coat(base);
    const weights = f.weights(base.at);
    const tone =
      0.5 + 0.5 * Math.sin(root[0] * 517 + root[1] * 331 + root[2] * 223);
    m.add(
      lock,
      (p) => {
        const t = clamp(Math.hypot(...add(p, base.at, -1)) / long);
        return blend(colour, "ffffff", 0.05 * t * tone);
      },
      { rough: 0.94 },
      bone ? bone : () => weights,
    );
  });
  eyes(m, b.eye);
  const n = b.nose;
  m.add(
    ball(1, 22, 14)
      .bend(([x, y, z]) => [
        x * n.size[0] * (1 + 0.3 * y),
        y * n.size[1] - 0.16 * n.size[1] * Math.abs(x),
        z * n.size[2],
      ])
      .move(...n.at),
    ink(n.tint),
    { rough: 0.26 },
    "muzzle",
  );
  m.add(
    ball(n.size[0] * 0.2, 8, 6)
      .size(1.4, 0.7, 0.7)
      .move(
        ...add(n.at, [-n.size[0] * 0.25, n.size[1] * 0.68, -n.size[2] * 0.68]),
      ),
    "ffffff",
    { light: 0.4 },
    "muzzle",
  );
  // A small smile under the nose follows the real surface of the muzzle.
  const smile = ink("4a2130");
  const width = n.size[0];
  for (const s of [-1, 1]) {
    const lip: Vec[] = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      lip.push(
        f.settle(
          add(n.at, [
            s * width * 2.1 * t,
            -n.size[1] * (2.1 - 1.0 * Math.pow(t, 2) + 0.5 * Math.sin(t * 3)),
            n.size[2] * (0.4 + 1.6 * t * t),
          ]),
          7,
        ),
      );
    }
    m.add(
      tube(lip, (t) => width * 0.1 * (1 - 0.55 * t), 6),
      smile,
      {},
      "head",
    );
  }
  if (b.whisker) {
    const { long, thick, tint: hair } = b.whisker;
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const root = f.settle(
          add(n.at, [
            s * width * 1.9,
            -n.size[1] * (0.35 + 0.42 * (i % 2) + 0.2 * i),
            n.size[2] * (1.1 + 0.55 * i),
          ]),
        );
        const reach = add(root, [
          s * long * (0.9 - 0.06 * i),
          long * (0.2 - 0.14 * i),
          long * 0.16 * i - long * 0.1,
        ]);
        const bow = add(between(root, reach, 0.55), [
          0,
          long * 0.09,
          -long * 0.05,
        ]);
        m.add(
          tube(spline([root, bow, reach], 5), (t) => thick * (1 - 0.8 * t), 4),
          ink(hair),
          {},
          "head",
        );
      }
  }
  // Claws only peek out between the toes.
  for (const [leg, first] of [
    [b.fore, 0],
    [b.hind, 2],
  ] as [Limb, number][])
    for (const [i, s] of [-1, 1].entries()) {
      const toe = mirror(leg[3], s);
      const shovel = first === 0 && b.shovel;
      const [w, h, l] = shovel || b.paw;
      const reach = shovel ? 0.48 : 0.17;
      for (const j of [-1.5, -0.5, 0.5, 1.5]) {
        const at = add(toe, [
          j * w * 0.5,
          h * 0.42 - toe[1],
          -l * (1.17 - 0.1 * Math.abs(j)),
        ]);
        m.add(
          tube(
            [
              at,
              add(at, [0, -h * 0.12, -l * (shovel ? 0.34 : 0.12)]),
              add(at, [0, -h * 0.34, -l * reach]),
            ],
            (t) => w * (shovel ? 0.13 : 0.085) * (1 - 0.75 * t),
            6,
          ),
          ink(b.claws),
          { rough: 0.4 },
          `leg_${first + i}_foot`,
        );
      }
    }
  scarf(m, f, b.scarf, "chest");
  pack.model(b.name, m);
  const low: Vec = [9, 9, 9];
  const high: Vec = [-9, -9, -9];
  for (const p of skin.points)
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], p[k]);
      high[k] = Math.max(high[k], p[k]);
    }
  console.log(
    b.name,
    m.triangles,
    low.map((v) => v.toFixed(3)),
    high.map((v) => v.toFixed(3)),
  );
}

type Ear = {
  root: Vec;
  tip: Vec;
  wide: number;
  /** Direction the hollow of the ear looks at. */
  open: Vec;
  round?: number;
  depth?: number;
};

/** A cupped ear. Its hollow is carved out of the same flesh. */
function ears(f: Flesh, e: Ear) {
  f.pair((s, i) => {
    const root = mirror(e.root, s);
    const tip = mirror(e.tip, s);
    const open = unit(mirror(e.open, s));
    const up = unit(add(tip, root, -1));
    const across = unit(cross(up, open));
    const long = Math.hypot(...add(tip, root, -1));
    const bone = "ear_" + i;
    const depth = e.depth ?? 0.3;
    if (e.round) {
      const face = unit(cross(across, up));
      const front =
        face[0] * open[0] + face[2] * open[2] > 0
          ? face
          : (face.map((v) => -v) as Vec);
      const middle = between(root, tip, 0.52);
      f.cone(
        bone,
        add(root, up, -long * 0.1),
        between(root, tip, 0.25),
        e.wide * 0.3,
        e.wide * 0.32,
        e.wide * 0.25,
      );
      f.leaf(
        bone,
        middle,
        [across, up, front],
        [e.wide, long * 0.52, e.wide * 0.25],
        e.wide * 0.3,
      );
      f.leaf(
        bone,
        add(middle, front, e.wide * 0.27),
        [across, up, front],
        [e.wide * 0.8, long * 0.42, e.wide * 0.27],
        e.wide * 0.08,
        true,
      );
      return;
    }
    for (let j = 0; j < 7; j++) {
      const t = j / 7;
      const n = (j + 1) / 7;
      const width = (v: number) =>
        e.wide * (Math.pow(1 - v, 0.78) * (0.82 + 0.5 * v) + 0.05);
      const a = between(root, tip, t);
      const b = between(root, tip, n);
      for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) {
        const back = e.wide * depth * k * k * 1.5;
        const thick = e.wide * 0.17;
        f.cone(
          bone,
          add(add(a, across, k * width(t) * 1.25), open, back),
          add(add(b, across, k * width(n) * 1.25), open, back),
          thick * (1 - 0.35 * t),
          thick * (1 - 0.35 * n),
          e.wide * 0.2,
        );
      }
    }
  });
}

/** How far a skin point looks into the hollow of an ear. */
function hollow(p: Vec, n: Vec, e: Ear) {
  const s = Math.sign(p[0]) || 1;
  const open = unit(mirror(e.open, s));
  const facing = n[0] * open[0] + n[1] * open[1] + n[2] * open[2];
  return ease(0.25, 0.7, facing);
}

const swirl = (random: () => number) => (random() - 0.5) * 0.5;

// ---------------------------------------------------------------- the cat

{
  const grain = strands(3);
  const ear: Ear = {
    root: [0.063, 0.545, -0.262],
    tip: [0.103, 0.668, -0.256],
    wide: 0.05,
    open: [0.32, 0.05, -1],
  };
  const night = "5b64a6";
  const deep = "434b88";
  const cream = "f6e7da";
  beast({
    name: "cat",
    cell: 0.0096,
    soft: 0.011,
    fore: [
      [0.058, 0.285, -0.15],
      [0.062, 0.175, -0.128],
      [0.06, 0.06, -0.148],
      [0.06, 0.02, -0.165],
    ],
    hind: [
      [0.056, 0.275, 0.135],
      [0.072, 0.165, 0.085],
      [0.066, 0.08, 0.165],
      [0.066, 0.02, 0.135],
    ],
    foreGirth: [0.05, 0.034, 0.026, 0.026],
    hindGirth: [0.074, 0.043, 0.025, 0.026],
    paw: [0.036, 0.028, 0.045],
    hips: [0, 0.29, 0.13],
    chest: [0, 0.3, -0.11],
    neck: [0, 0.36, -0.18],
    head: [0, 0.425, -0.225],
    ear: ear.root,
    trunk: (f) =>
      f
        .egg("chest", [0, 0.29, -0.125], [0.084, 0.1, 0.105], 0.05)
        .cone("body", [0, 0.3, -0.07], [0, 0.3, 0.08], 0.082, 0.078, 0.07)
        .egg("hips", [0, 0.295, 0.125], [0.085, 0.088, 0.1], 0.06)
        .cone("neck", [0, 0.33, -0.175], [0, 0.42, -0.22], 0.074, 0.066, 0.05),
    skull: (f) => {
      f.egg("head", [0, 0.482, -0.262], [0.112, 0.096, 0.096], 0.03)
        .egg("head", [0, 0.448, -0.318], [0.052, 0.036, 0.046], 0.035)
        .pair((s) => {
          f.egg("head", [s * 0.066, 0.45, -0.285], [0.05, 0.042, 0.05], 0.035);
          f.egg(
            "head",
            [s * 0.022, 0.443, -0.349],
            [0.025, 0.02, 0.021],
            0.012,
          );
          f.egg(
            "head",
            [s * 0.053, 0.487, -0.351],
            [0.024, 0.024, 0.02],
            0.016,
            [0, 0, 0],
            true,
          );
        })
        .egg("head", [0, 0.42, -0.327], [0.026, 0.017, 0.024], 0.018);
      ears(f, ear);
    },
    tail: [
      [0, 0.33, 0.2],
      [0, 0.35, 0.28],
      [0, 0.42, 0.35],
      [0, 0.53, 0.37],
      [0.01, 0.62, 0.34],
      [0.03, 0.665, 0.29],
    ],
    tailGirth: (t) =>
      mix(0.028, 0.034, Math.sin(t * 2.6)) * (t > 0.93 ? 0.85 : 1),
    eye: {
      at: [0.051, 0.487, -0.329],
      r: 0.0315,
      iris: ["e58a1f", "ffe27a"],
      look: [0.36, 0.06, -1],
      slit: 0.62,
    },
    nose: {
      at: [0, 0.462, -0.366],
      size: [0.0125, 0.0085, 0.009],
      tint: "e98d9b",
    },
    whisker: { long: 0.125, thick: 0.0011, tint: "fff7ec" },
    scarf: {
      at: [0, 0.356, -0.188],
      r: 0.077,
      thick: 0.026,
      tilt: -0.42,
      drop: 0.1,
    },
    claws: "f7e6dd",
    coat: ({ at: p, normal: n, bone }) => {
      const g = grain(p);
      const side = Math.abs(p[0]);
      let c = blend(deep, night, ease(0.1, 0.4, p[1]) + 0.25 * g);
      c = blend(c, "8d95d6", 0.42 * ease(0.2, 0.95, n[1]) * (0.7 + 0.3 * g));
      // Faint tabby waves, as if the coat were made of an evening sky.
      if (
        ["body", "hips", "chest", "leg_2_upper", "leg_3_upper"].includes(bone)
      ) {
        const wave = Math.sin(p[2] * 62 + 2.2 * Math.sin(p[1] * 16));
        c = blend(c, "333a70", 0.55 * ease(0.35, 0.85, wave));
      }
      if (bone.startsWith("tail")) {
        const wave = Math.sin(Math.hypot(p[1] - 0.3, p[2] - 0.2) * 68);
        c = blend(c, "333a70", 0.6 * ease(0.3, 0.8, wave));
        c = blend(c, cream, ease(0.625, 0.65, p[1] + 0.1 * (0.3 - p[2])));
      }
      if (bone === "head") {
        const brow = Math.sin(side * 175 + 0.6);
        if (p[1] > 0.525 && p[2] < -0.26)
          c = blend(c, "333a70", 0.65 * ease(0.2, 0.8, brow));
        const bib =
          ease(0.474, 0.45, p[1] + 0.35 * Math.max(0, side - 0.035)) *
          ease(-0.27, -0.3, p[2]);
        c = blend(c, cream, bib);
        c = blend(
          c,
          cream,
          ease(0.016, 0.009, side) *
            ease(-0.325, -0.34, p[2]) *
            ease(0.53, 0.5, p[1]),
        );
      }
      if (["chest", "neck"].includes(bone)) {
        const front =
          ease(-0.1, -0.75, n[2]) *
          ease(0.075, 0.04, side) *
          ease(0.43, 0.4, p[1]);
        c = blend(c, cream, front);
      }
      if (bone.endsWith("foot"))
        c = blend(c, cream, ease(0.062, 0.048, p[1] + 0.006 * g));
      if (bone.startsWith("ear"))
        c = blend(
          c,
          "f0a5b1",
          0.92 * hollow(p, n, ear) * ease(0.545, 0.565, p[1]),
        );
      return ink(c);
    },
    fluff: (f, grow) => {
      const r = dice(41);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++)
          grow(
            "head",
            [s * 0.115, 0.468 - 0.0055 * i, -0.268 + 0.004 * i],
            [s * 0.7, -0.75, 0.55],
            0.036 + 0.012 * r(),
            0.0085,
            0.35,
          );
        for (let i = 0; i < 4; i++)
          grow(
            "ear_" + (s > 0 ? 1 : 0),
            [s * (0.062 + 0.008 * i), 0.558 + 0.006 * i, -0.29],
            [s * 0.35, 1, -0.2],
            0.034,
            0.0055,
            0.3,
          );
      }
      for (let i = 0; i < 34; i++) {
        const a = (r() - 0.5) * 1.1;
        grow(
          "chest",
          [Math.sin(a) * 0.075, 0.34 - 0.1 * r(), -0.21],
          [Math.sin(a) * 0.4, -1, -0.1],
          0.046,
          0.012,
          0.3,
          swirl(r),
        );
      }
    },
  });
}

// ---------------------------------------------------------------- the fox

{
  const grain = strands(8);
  const ear: Ear = {
    root: [0.066, 0.63, -0.292],
    tip: [0.112, 0.8, -0.275],
    wide: 0.061,
    open: [0.36, 0.05, -1],
  };
  const copper = "d9662b";
  const ember = "b8431f";
  const cream = "fff1de";
  const dusk = "4a2a45";
  beast({
    name: "fox",
    cell: 0.0108,
    soft: 0.012,
    fore: [
      [0.06, 0.36, -0.165],
      [0.063, 0.225, -0.14],
      [0.06, 0.07, -0.165],
      [0.06, 0.022, -0.185],
    ],
    hind: [
      [0.057, 0.35, 0.155],
      [0.077, 0.21, 0.1],
      [0.068, 0.105, 0.195],
      [0.068, 0.022, 0.16],
    ],
    foreGirth: [0.054, 0.034, 0.025, 0.026],
    hindGirth: [0.078, 0.043, 0.024, 0.026],
    paw: [0.037, 0.028, 0.05],
    hips: [0, 0.37, 0.15],
    chest: [0, 0.38, -0.12],
    neck: [0, 0.44, -0.2],
    head: [0, 0.51, -0.25],
    ear: ear.root,
    trunk: (f) =>
      f
        .egg("chest", [0, 0.365, -0.14], [0.086, 0.11, 0.115], 0.05)
        .cone("body", [0, 0.375, -0.07], [0, 0.375, 0.1], 0.08, 0.074, 0.07)
        .egg("hips", [0, 0.37, 0.145], [0.083, 0.088, 0.105], 0.06)
        .cone("neck", [0, 0.405, -0.195], [0, 0.51, -0.25], 0.08, 0.068, 0.05),
    skull: (f) => {
      f.egg("head", [0, 0.572, -0.292], [0.105, 0.088, 0.098], 0.03)
        .cone("head", [0, 0.548, -0.34], [0, 0.525, -0.452], 0.05, 0.02, 0.04)
        .pair((s) => {
          f.egg("head", [s * 0.077, 0.538, -0.3], [0.05, 0.042, 0.05], 0.035);
          f.egg(
            "head",
            [s * 0.0125, 0.516, -0.44],
            [0.0165, 0.0145, 0.024],
            0.012,
          );
          f.egg(
            "head",
            [s * 0.052, 0.577, -0.386],
            [0.021, 0.022, 0.02],
            0.016,
            [0, 0, 0],
            true,
          );
        })
        .cone(
          "head",
          [0, 0.512, -0.36],
          [0, 0.504, -0.43],
          0.026,
          0.011,
          0.018,
        );
      ears(f, ear);
    },
    tail: [
      [0, 0.4, 0.23],
      [0, 0.4, 0.33],
      [0, 0.42, 0.46],
      [0, 0.49, 0.58],
      [0, 0.59, 0.66],
      [0, 0.69, 0.69],
    ],
    tailGirth: (t) =>
      0.026 +
      0.066 *
        Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.9)), 1.2) *
        (1 - 0.25 * t),
    eye: {
      at: [0.0495, 0.577, -0.363],
      r: 0.0285,
      iris: ["2f9f8f", "b6f5a4"],
      look: [0.42, 0.05, -1],
      slit: 0.7,
    },
    nose: {
      at: [0, 0.535, -0.472],
      size: [0.0155, 0.0125, 0.0125],
      tint: "2c1622",
    },
    whisker: { long: 0.1, thick: 0.001, tint: "3d2030" },
    scarf: {
      at: [0, 0.432, -0.212],
      r: 0.083,
      thick: 0.028,
      tilt: -0.44,
      drop: 0.12,
    },
    claws: "3a2434",
    coat: ({ at: p, normal: n, bone }) => {
      const g = grain(p);
      const side = Math.abs(p[0]);
      let c = blend(
        ember,
        copper,
        0.35 + ease(0.25, 0.45, p[1]) * 0.6 + 0.25 * g,
      );
      c = blend(c, "f59a4b", 0.45 * ease(0.1, 0.95, n[1]) * (0.75 + 0.35 * g));
      if (["body", "chest", "hips"].includes(bone))
        c = blend(c, cream, ease(-0.45, -0.85, n[1]) * ease(0.16, 0.1, p[2]));
      if (["chest", "neck"].includes(bone))
        c = blend(
          c,
          cream,
          ease(-0.05, -0.65, n[2]) *
            ease(0.085, 0.045, side + 0.01 * g) *
            ease(0.52, 0.49, p[1]),
        );
      if (bone === "head") {
        const line =
          0.552 +
          0.3 * Math.max(0, side - 0.055) -
          0.08 * (p[2] + 0.4) +
          0.004 * g;
        c = blend(
          c,
          cream,
          ease(line + 0.006, line - 0.008, p[1]) * ease(-0.25, -0.285, p[2]),
        );
        c = blend(
          c,
          ember,
          0.75 *
            ease(0.013, 0.005, Math.abs(side - 0.03)) *
            ease(-0.37, -0.39, p[2]) *
            ease(0.54, 0.55, p[1]),
        );
      }
      if (bone.startsWith("leg")) {
        const top = bone[4] < "2" ? 0.19 : 0.17;
        c = blend(c, dusk, ease(top + 0.03, top - 0.035, p[1] + 0.014 * g));
      }
      if (bone.startsWith("tail")) {
        const along = p[2] + (p[1] - 0.4) * 0.9;
        c = blend(c, ember, 0.5 * ease(0.52, 0.72, along));
        c = blend(c, cream, ease(0.79, 0.83, along + 0.02 * g));
      }
      if (bone.startsWith("ear")) {
        c = blend(c, dusk, ease(0.695, 0.735, p[1]));
        c = blend(
          c,
          "ffe2cf",
          0.92 *
            hollow(p, n, ear) *
            ease(0.635, 0.655, p[1]) *
            ease(0.785, 0.75, p[1]),
        );
      }
      return ink(c);
    },
    fluff: (f, grow) => {
      const r = dice(77);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 13; i++)
          grow(
            "head",
            [s * 0.125, 0.562 - 0.0052 * i, -0.3 + 0.004 * i],
            [s * 0.85, -0.55, 0.65],
            0.052 + 0.02 * r(),
            0.0105,
            0.35,
          );
        for (let i = 0; i < 5; i++)
          grow(
            "ear_" + (s > 0 ? 1 : 0),
            [s * (0.062 + 0.01 * i), 0.645 + 0.008 * i, -0.32],
            [s * 0.35, 1, -0.2],
            0.05,
            0.007,
            0.3,
          );
      }
      for (let i = 0; i < 46; i++) {
        const a = (r() - 0.5) * 1.15;
        grow(
          "chest",
          [Math.sin(a) * 0.08, 0.42 - 0.14 * r(), -0.24],
          [Math.sin(a) * 0.4, -1, -0.1],
          0.062,
          0.015,
          0.3,
          swirl(r),
        );
      }
      brush(
        f,
        grow,
        r,
        [
          [0, 0.41, 0.4],
          [0, 0.49, 0.58],
          [0, 0.61, 0.67],
          [0, 0.7, 0.69],
        ],
        96,
        0.08,
        0.017,
      );
    },
  });
}

/** Locks all around a plumed tail, pointing towards its tip. */
function brush(
  f: Flesh,
  grow: Grow,
  r: () => number,
  path: Vec[],
  count: number,
  long: number,
  wide: number,
) {
  const line = spline(path, 8);
  for (let i = 0; i < count; i++) {
    const at = Math.pow(i / count, 0.8) * (line.length - 1.001);
    const k = Math.floor(at);
    const p = between(line[k], line[k + 1], at - k);
    const flow = unit(add(line[k + 1], line[k], -1));
    const a = i * 2.4 + r() * 0.5;
    const s = unit(cross(flow, [1, 0, 0]));
    const out = add([Math.cos(a), 0, 0], s, Math.sin(a));
    grow(
      null,
      add(p, out, 0.06),
      flow,
      long * (0.8 + 0.5 * r()),
      wide,
      0.3,
      swirl(r),
    );
  }
}

// ---------------------------------------------------------------- the dog

{
  const grain = strands(15);
  const honey = "d8934a";
  const toast = "a85f33";
  const cream = "fff3e0";
  beast({
    name: "dog",
    cell: 0.0128,
    soft: 0.014,
    fore: [
      [0.083, 0.45, -0.2],
      [0.087, 0.28, -0.17],
      [0.083, 0.09, -0.195],
      [0.083, 0.03, -0.215],
    ],
    hind: [
      [0.08, 0.44, 0.195],
      [0.104, 0.27, 0.13],
      [0.092, 0.135, 0.235],
      [0.092, 0.03, 0.195],
    ],
    foreGirth: [0.077, 0.05, 0.038, 0.038],
    hindGirth: [0.105, 0.058, 0.036, 0.038],
    paw: [0.054, 0.04, 0.066],
    hips: [0, 0.465, 0.185],
    chest: [0, 0.475, -0.14],
    neck: [0, 0.55, -0.235],
    head: [0, 0.635, -0.29],
    ear: [0.088, 0.755, -0.335],
    trunk: (f) =>
      f
        .egg("chest", [0, 0.455, -0.165], [0.123, 0.145, 0.15], 0.07)
        .cone("body", [0, 0.47, -0.08], [0, 0.475, 0.12], 0.118, 0.106, 0.09)
        .egg("hips", [0, 0.465, 0.175], [0.116, 0.115, 0.13], 0.08)
        .cone("neck", [0, 0.505, -0.235], [0, 0.64, -0.295], 0.108, 0.09, 0.07),
    skull: (f) => {
      f.egg("head", [0, 0.72, -0.335], [0.118, 0.105, 0.118], 0.04)
        .cone("head", [0, 0.69, -0.4], [0, 0.673, -0.51], 0.066, 0.047, 0.05)
        .pair((s, i) => {
          f.egg("head", [s * 0.062, 0.68, -0.36], [0.056, 0.05, 0.06], 0.04);
          f.egg("head", [s * 0.026, 0.66, -0.505], [0.035, 0.032, 0.045], 0.02);
          f.egg("head", [s * 0.054, 0.768, -0.418], [0.03, 0.02, 0.024], 0.025);
          f.egg(
            "head",
            [s * 0.0565, 0.733, -0.458],
            [0.024, 0.025, 0.022],
            0.018,
            [0, 0, 0],
            true,
          );
          // Soft folded ears swing on their own joint.
          const bone = "ear_" + i;
          f.cone(
            bone,
            [s * 0.092, 0.782, -0.325],
            [s * 0.138, 0.775, -0.33],
            0.026,
            0.028,
            0.03,
          );
          f.cone(
            bone,
            [s * 0.138, 0.772, -0.342],
            [s * 0.153, 0.7, -0.352],
            0.027,
            0.03,
            0.02,
          );
          f.cone(
            bone,
            [s * 0.138, 0.772, -0.312],
            [s * 0.153, 0.69, -0.302],
            0.024,
            0.03,
            0.02,
          );
          f.cone(
            bone,
            [s * 0.153, 0.7, -0.345],
            [s * 0.148, 0.632, -0.335],
            0.032,
            0.019,
            0.025,
          );
        })
        .cone("head", [0, 0.638, -0.42], [0, 0.634, -0.49], 0.036, 0.026, 0.02);
    },
    tail: [
      [0, 0.51, 0.29],
      [0, 0.56, 0.37],
      [0, 0.66, 0.43],
      [0, 0.77, 0.43],
      [0, 0.85, 0.37],
      [0, 0.88, 0.29],
    ],
    tailGirth: (t) =>
      0.034 + 0.03 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.86 * t)),
    eye: {
      at: [0.053, 0.733, -0.431],
      r: 0.0295,
      iris: ["5a2f1a", "c27a3a"],
      look: [0.3, 0.05, -1],
    },
    nose: {
      at: [0, 0.697, -0.558],
      size: [0.0275, 0.0205, 0.018],
      tint: "2a1a20",
    },
    whisker: { long: 0.07, thick: 0.0011, tint: "6a4a3a" },
    scarf: {
      at: [0, 0.545, -0.25],
      r: 0.115,
      thick: 0.037,
      tilt: -0.44,
      drop: 0.17,
    },
    claws: "4a3536",
    coat: ({ at: p, normal: n, bone }) => {
      const g = grain(p);
      const side = Math.abs(p[0]);
      let c = blend(
        toast,
        honey,
        0.45 + 0.6 * ease(0.2, 0.55, p[1]) + 0.24 * g,
      );
      c = blend(c, "f7c27a", 0.45 * ease(0.15, 0.95, n[1]) * (0.75 + 0.35 * g));
      if (["body", "chest", "hips"].includes(bone)) {
        // A cinnamon saddle over a pale belly.
        c = blend(
          c,
          toast,
          0.62 *
            ease(0.52, 0.56, p[1] + 0.012 * g + 0.012 * Math.sin(p[2] * 24)) *
            ease(-0.2, -0.12, p[2]),
        );
        c = blend(c, cream, ease(-0.35, -0.8, n[1]) * ease(0.19, 0.12, p[2]));
      }
      if (["chest", "neck"].includes(bone))
        c = blend(
          c,
          cream,
          ease(0.05, -0.6, n[2]) *
            ease(0.12, 0.075, side + 0.012 * g) *
            ease(0.66, 0.62, p[1]),
        );
      if (bone === "head") {
        const blaze =
          ease(
            0.02 + 0.03 * ease(0.735, 0.7, p[1]) + 0.004,
            0.012 + 0.03 * ease(0.735, 0.7, p[1]),
            side + 0.002 * g,
          ) * ease(0.82, 0.79, p[1]);
        const snout = ease(
          -0.43,
          -0.462,
          p[2] + 0.4 * Math.max(0, p[1] - 0.69),
        );
        const chin = ease(0.672, 0.65, p[1]) * ease(-0.33, -0.36, p[2]);
        c = blend(
          c,
          cream,
          Math.max(blaze * ease(-0.3, -0.36, p[2]), snout, chin),
        );
        const brow = Math.hypot((side - 0.05) / 0.017, (p[1] - 0.787) / 0.011);
        c = blend(
          c,
          "ffd99a",
          0.85 * ease(1.1, 0.7, brow) * ease(-0.33, -0.36, p[2]),
        );
      }
      if (bone.endsWith("foot") || bone.endsWith("lower"))
        c = blend(c, cream, ease(0.15, 0.115, p[1] + 0.014 * g));
      if (bone.startsWith("tail"))
        c = blend(
          c,
          cream,
          Math.max(
            ease(0.835, 0.86, p[1] + 0.02 * g),
            0.55 * ease(0.1, -0.7, n[2]),
          ),
        );
      if (bone.startsWith("ear"))
        c = blend(c, "8a4527", 0.35 + 0.55 * ease(0.8, 0.67, p[1]) + 0.1 * g);
      return ink(c);
    },
    fluff: (f, grow) => {
      const r = dice(19);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++)
          grow(
            "ear_" + (s > 0 ? 1 : 0),
            [s * (0.17 - 0.004 * i), 0.7 - 0.007 * i, -0.36 + 0.009 * i],
            [s * 0.1, -1, 0],
            0.046 + 0.018 * r(),
            0.012,
            0.18,
            swirl(r),
          );
        for (let i = 0; i < 8; i++)
          grow(
            "head",
            [s * 0.115, 0.69 - 0.008 * i, -0.33 + 0.004 * i],
            [s * 0.4, -0.9, 0.5],
            0.05,
            0.013,
            0.3,
          );
      }
      for (let i = 0; i < 64; i++) {
        const a = (r() - 0.5) * 1.25;
        grow(
          "chest",
          [Math.sin(a) * 0.11, 0.51 - 0.19 * r(), -0.29],
          [Math.sin(a) * 0.4, -1, -0.1],
          0.084,
          0.02,
          0.32,
          swirl(r),
        );
      }
      brush(
        f,
        grow,
        r,
        [
          [0, 0.58, 0.385],
          [0, 0.68, 0.435],
          [0, 0.78, 0.43],
          [0, 0.86, 0.36],
          [0, 0.885, 0.29],
        ],
        76,
        0.095,
        0.02,
      );
    },
  });
}

// -------------------------------------------------------------- the mouse

{
  const grain = strands(27);
  const ear: Ear = {
    root: [0.032, 0.176, -0.088],
    tip: [0.083, 0.247, -0.078],
    wide: 0.043,
    open: [0.3, 0.12, -1],
    round: 1,
    depth: 0.34,
  };
  const silver = "b9a9d6";
  const plum = "8573ad";
  const cream = "fff0ea";
  beast({
    name: "mouse",
    cell: 0.005,
    soft: 0.0055,
    fore: [
      [0.027, 0.066, -0.058],
      [0.032, 0.042, -0.048],
      [0.03, 0.017, -0.062],
      [0.03, 0.007, -0.068],
    ],
    hind: [
      [0.032, 0.068, 0.046],
      [0.045, 0.045, 0.02],
      [0.04, 0.02, 0.05],
      [0.041, 0.007, 0.03],
    ],
    foreGirth: [0.017, 0.011, 0.0075, 0.0075],
    hindGirth: [0.034, 0.018, 0.0085, 0.0085],
    paw: [0.0118, 0.0085, 0.017],
    hips: [0, 0.078, 0.035],
    chest: [0, 0.082, -0.03],
    neck: [0, 0.1, -0.06],
    head: [0, 0.118, -0.075],
    ear: ear.root,
    trunk: (f) =>
      f
        .egg("hips", [0, 0.078, 0.03], [0.058, 0.057, 0.066], 0.03)
        .egg("chest", [0, 0.078, -0.034], [0.044, 0.045, 0.05], 0.03)
        .cone("neck", [0, 0.09, -0.056], [0, 0.118, -0.08], 0.037, 0.035, 0.03),
    skull: (f) => {
      f.egg("head", [0, 0.139, -0.096], [0.053, 0.047, 0.05], 0.015)
        .cone(
          "head",
          [0, 0.128, -0.125],
          [0, 0.123, -0.162],
          0.028,
          0.0125,
          0.024,
        )
        .pair((s) => {
          f.egg(
            "head",
            [s * 0.031, 0.121, -0.113],
            [0.024, 0.02, 0.025],
            0.018,
          );
          f.egg(
            "head",
            [s * 0.008, 0.119, -0.157],
            [0.0098, 0.0082, 0.0095],
            0.006,
          );
          f.egg(
            "head",
            [s * 0.0278, 0.143, -0.1435],
            [0.0112, 0.0115, 0.01],
            0.008,
            [0, 0, 0],
            true,
          );
        });
      ears(f, ear);
    },
    tail: [
      [0, 0.055, 0.092],
      [0.008, 0.03, 0.135],
      [0.03, 0.022, 0.18],
      [0.045, 0.04, 0.22],
      [0.03, 0.085, 0.245],
      [0, 0.118, 0.235],
      [-0.012, 0.118, 0.208],
    ],
    tailGirth: (t) => mix(0.0095, 0.0036, t),
    eye: {
      at: [0.0262, 0.143, -0.1325],
      r: 0.0142,
      iris: ["33204a", "7d5aa8"],
      look: [0.52, 0.1, -1],
    },
    nose: {
      at: [0, 0.128, -0.173],
      size: [0.0072, 0.0058, 0.0058],
      tint: "f0839b",
    },
    whisker: { long: 0.062, thick: 0.00065, tint: "ffffff" },
    scarf: {
      at: [0, 0.099, -0.063],
      r: 0.0405,
      thick: 0.0122,
      tilt: -0.42,
      drop: 0.042,
    },
    claws: "ffe3e3",
    coat: ({ at: p, normal: n, bone }) => {
      const g = grain(p);
      const side = Math.abs(p[0]);
      let c = blend(
        plum,
        silver,
        0.4 + 0.6 * ease(0.03, 0.12, p[1]) + 0.22 * g,
      );
      c = blend(c, "e6dcf6", 0.5 * ease(0.2, 0.95, n[1]) * (0.75 + 0.3 * g));
      if (["body", "chest", "hips", "neck"].includes(bone)) {
        c = blend(c, cream, ease(-0.3, -0.75, n[1]) * ease(0.062, 0.03, p[2]));
        c = blend(c, cream, ease(-0.2, -0.75, n[2]) * ease(0.036, 0.022, side));
        c = blend(
          c,
          plum,
          0.6 * ease(0.011, 0.004, side + 0.002 * g) * ease(0.5, 0.8, n[1]),
        );
      }
      if (bone === "head") {
        c = blend(
          c,
          cream,
          ease(0.129, 0.119, p[1] + 0.1 * Math.max(0, side - 0.02)) *
            ease(-0.085, -0.105, p[2]),
        );
        // A pale moon on the forehead.
        const moon = Math.hypot(p[0], p[1] - 0.171);
        if (p[2] < -0.09)
          c = blend(c, "fffbea", 0.8 * ease(0.015, 0.007, moon));
      }
      if (bone.endsWith("foot"))
        c = blend(c, "f6b3b8", ease(0.024, 0.017, p[1]));
      if (bone.startsWith("tail"))
        c = blend(
          "f3a9b4",
          "ffd3d2",
          0.5 + 0.5 * Math.sin((p[1] + p[2]) * 420),
        );
      if (bone.startsWith("ear"))
        c = blend(
          c,
          "f8a9ba",
          0.92 * hollow(p, n, ear) * ease(0.166, 0.18, p[1]),
        );
      return ink(c);
    },
    fluff: (f, grow) => {
      const r = dice(5);
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          grow(
            "head",
            [s * 0.053, 0.131 - 0.0032 * i, -0.1 + 0.002 * i],
            [s * 0.7, -0.7, 0.6],
            0.017,
            0.0044,
            0.35,
          );
      for (let i = 0; i < 3; i++)
        grow(
          "head",
          [0.004 * (i - 1), 0.186, -0.1],
          [0.3 * (i - 1), 0.4, 1],
          0.026,
          0.0048,
          0.9,
          0.4 * (i - 1),
        );
      for (let i = 0; i < 26; i++) {
        const a = (r() - 0.5) * 1.2;
        grow(
          "chest",
          [Math.sin(a) * 0.04, 0.092 - 0.04 * r(), -0.085],
          [Math.sin(a) * 0.4, -1, -0.1],
          0.02,
          0.0058,
          0.3,
          swirl(r),
        );
      }
    },
  });
}

await eagle(pack);
fish(pack);
beast(mole);
await pack.write("forms");
