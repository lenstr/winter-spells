// The people of the pearl village. The merfolk reuse the project's own
// puppets with new colours, ages and belongings. Everybody else is built
// from scratch. All of them look along -Z, like the pupils on land.
import {
  type Shape,
  type Surface,
  type Tint,
  type Vec,
  type Weights,
  Archive,
  Model,
  TAU,
  ball,
  blend,
  block,
  clamp,
  disc,
  drum,
  ease,
  lathe,
  mix,
  open,
  ring,
  sheet,
  slab,
  spline,
  star,
  tube,
} from "./sculpt";

const GOLD = { gold: 0.56 };
const CREAM = "fff4e4";

type Part = {
  joint: string;
  tint: string;
  count: number;
  middle: Vec;
  size: Vec;
};

type Look = {
  hair?: string;
  skin?: string;
  tail?: string;
  coat?: string;
  trim?: string;
  gem?: string;
  /** Overall height, with larger heads for the children. */
  scale?: number;
  head?: number;
  drop?: (part: Part) => boolean;
  dress?: (model: Model) => void;
};

function channels(hex: string) {
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}

const tone = (c: number[]) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

/** Keep the painted shading, and only move the dye underneath it. */
function dye(colour: number[], base: string, target: string) {
  const level = tone(colour) / tone(channels(base));
  const next = channels(target);
  return level <= 1
    ? next.map((v) => v * level)
    : next.map((v) => mix(v, 1, clamp((level - 1) * 0.72)));
}

const near = (c: number[], hex: string, gap = 0.06) =>
  channels(hex).every((v, i) => Math.abs(v - c[i]) < gap);

type Source = Awaited<ReturnType<typeof open>>;

const BASES: Record<string, Record<string, string>> = {
  citizen0: {
    hair: "7d46c9",
    tail: "7affff",
    coat: "117d99",
    trim: "324992",
    gem: "69ffdf",
    skin: "f6b187",
  },
  citizen3: {
    hair: "c3e6ee",
    tail: "57f7ff",
    coat: "19618d",
    trim: "222669",
    gem: "4adbff",
    skin: "be724b",
  },
};

export function recast(
  archive: Archive,
  source: Source,
  base: string,
  name: string,
  look: Look,
) {
  const object = source.header.objects[base];
  const palette = BASES[base];
  const streams: Record<string, string> = object.surfaces[0].arrays;
  const floats = (key: string) =>
    new Float32Array(source.bytes(streams[key]).buffer);
  const integers = (key: string) =>
    new Int32Array(source.bytes(streams[key]).buffer);
  const points = floats("vertices");
  const colours = floats("colors");
  const finish = floats("finish");
  const bones = integers("bones");
  const indices = integers("indices");
  const joints: string[] = object.skeleton.names;
  const total = points.length / 3;

  const parent = Array.from({ length: total }, (_, i) => i);
  function root(i: number) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  }
  const welded = new Map<string, number>();
  for (let i = 0; i < total; i++) {
    const key = [
      points[i * 3],
      points[i * 3 + 1],
      points[i * 3 + 2],
      bones[i * 4],
    ].join();
    if (welded.has(key)) parent[root(i)] = root(welded.get(key)!);
    else welded.set(key, i);
  }
  for (let i = 0; i < indices.length; i += 3) {
    parent[root(indices[i + 1])] = root(indices[i]);
    parent[root(indices[i + 2])] = root(indices[i]);
  }
  const boxes = new Map<number, { part: Part; low: Vec; high: Vec }>();
  for (let i = 0; i < total; i++) {
    const id = root(i);
    if (!boxes.has(id)) {
      const c = [0, 1, 2].map((k) =>
        Math.round(colours[id * 4 + k] * 255)
          .toString(16)
          .padStart(2, "0"),
      );
      boxes.set(id, {
        part: {
          joint: joints[bones[id * 4]],
          tint: c.join(""),
          count: 0,
          middle: [0, 0, 0],
          size: [0, 0, 0],
        },
        low: [9, 9, 9],
        high: [-9, -9, -9],
      });
    }
    const box = boxes.get(id)!;
    box.part.count++;
    for (let k = 0; k < 3; k++) {
      box.low[k] = Math.min(box.low[k], points[i * 3 + k]);
      box.high[k] = Math.max(box.high[k], points[i * 3 + k]);
    }
  }
  const removed = new Set<number>();
  for (const [id, { part, low, high }] of boxes) {
    part.middle = low.map((v, k) => (v + high[k]) / 2) as Vec;
    part.size = low.map((v, k) => high[k] - v) as Vec;
    if (look.drop?.(part)) removed.add(id);
  }

  // World positions of the joints, needed to enlarge a child's head.
  const chain: number[] = object.skeleton.parents;
  const pivots: Vec[] = [];
  object.skeleton.transforms.forEach((m: number[], i: number) => {
    const before = chain[i] < 0 ? [0, 0, 0] : pivots[chain[i]];
    const scale =
      chain[i] === 1 || chain[chain[i]] >= 1
        ? object.skeleton.transforms[1][0]
        : 1;
    pivots.push([
      before[0] + m[3] * scale,
      before[1] + m[7] * scale,
      before[2] + m[11] * scale,
    ]);
  });
  const height = look.scale ?? 1;
  const face = joints.map((_, i) => {
    for (let j = i; j >= 0; j = chain[j]) if (joints[j] === "head") return true;
    return false;
  });
  const skull = pivots[joints.indexOf("head")];
  const place = (at: Vec, joint: number): Vec => {
    const swell = face[joint] ? (look.head ?? 1) : 1;
    return at.map(
      (v, k) => (skull[k] + (v - skull[k]) * swell) * height,
    ) as Vec;
  };

  const used = new Map<number, number>();
  const order: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    if (removed.has(root(indices[i]))) continue;
    for (let k = 0; k < 3; k++) {
      const old = indices[i + k];
      if (!used.has(old)) {
        used.set(old, order.length);
        order.push(old);
      }
      faces.push(used.get(old)!);
    }
  }
  const gather = (from: Float32Array | Int32Array, width: number) =>
    order.flatMap((i) => Array.from(from.subarray(i * width, (i + 1) * width)));
  const positions = order.flatMap((i) => {
    const at = place(
      Array.from(points.subarray(i * 3, i * 3 + 3)) as Vec,
      bones[i * 4],
    );
    return at.map((v) => Math.round(v * 4096) / 4096);
  });
  const painted = order.flatMap((i) => {
    let c = Array.from(colours.subarray(i * 4, i * 4 + 3));
    const joint = joints[bones[i * 4]];
    const shiny = finish[i * 2] !== 0;
    const swims = ["hips", "bend", "ankle", "fluke"].includes(joint);
    if (!shiny) {
      if (joint.startsWith("hair_") && look.hair)
        c = dye(c, palette.hair, look.hair);
      else if (joint === "eyes" || joint === "mouth") c = [...c];
      else if (swims && look.tail) {
        c =
          joint === "fluke" && near(c, "ffffff", 0.2)
            ? mixed(c, look.tail)
            : dye(c, palette.tail, look.tail);
      } else if (look.skin && sameHue(c, palette.skin))
        c = dye(c, palette.skin, look.skin);
      else if (look.hair && joint === "head" && sameHue(c, palette.hair))
        c = dye(c, palette.hair, look.hair);
      else if (look.coat && near(c, palette.coat)) c = channels(look.coat);
      else if (look.trim && near(c, palette.trim)) c = channels(look.trim);
      else if (look.gem && near(c, palette.gem)) c = channels(look.gem);
    }
    return [...c, 1];
  });
  const arrays: Record<string, string> = {
    vertices: archive.store(new Float32Array(positions)),
    normals: archive.store(new Float32Array(gather(floats("normals"), 3))),
    colors: archive.store(new Float32Array(painted)),
    uv: archive.store(new Float32Array(gather(floats("uv"), 2))),
    finish: archive.store(new Float32Array(gather(finish, 2))),
    indices: archive.store(new Int32Array(faces)),
    bones: archive.store(new Int32Array(gather(bones, 4))),
    weights: archive.store(new Float32Array(gather(floats("weights"), 4))),
  };

  const model = new Model();
  joints.forEach((joint, i) => {
    model.joint(
      joint,
      chain[i] < 0 ? null : joints[chain[i]],
      place(pivots[i], i),
    );
  });
  look.dress?.(model);
  const description = model.describe(archive.store);
  const body: Surface = { ...object.surfaces[0], arrays };
  description.surfaces.unshift(body);
  archive.objects[name] = description;
  archive.triangles += faces.length / 3 + model.triangles;
}

const mixed = (c: number[], hex: string) =>
  channels(hex).map((v, i) => mix(c[i], v * c[i], 0.42));

function sameHue(c: number[], hex: string) {
  const other = channels(hex);
  const a = Math.max(...c) - Math.min(...c);
  const b = Math.max(...other) - Math.min(...other);
  if (a < 0.02 || b < 0.02) return false;
  const u = c.map((v) => (v - Math.min(...c)) / a);
  const w = other.map((v) => (v - Math.min(...other)) / b);
  return u.every((v, i) => Math.abs(v - w[i]) < 0.2);
}

// Parts of the old costumes, picked by the joint, the dye and the size.
export const crown = (p: Part) =>
  p.joint === "head" &&
  p.middle[1] > 1.2 &&
  ["ffc662", "ff912e", "ffc657", "fff4e4", "4adbff"].includes(p.tint);
export const spear = (p: Part) =>
  p.joint === "arm_0_hand" && !["be724b"].includes(p.tint);
export const cape = (p: Part) =>
  p.joint === "chest" &&
  (p.size[1] > 1.4 || (p.count === 84 && p.size[0] > 1) || p.middle[2] > 0.3);
export const beard = (p: Part) =>
  p.joint === "head" &&
  ["c3e6ee", "cae0e4"].includes(p.tint) &&
  p.middle[1] < 0.9 &&
  p.middle[2] < -0.05;
export const tiara = (p: Part) =>
  p.joint === "head" &&
  (p.tint === "fff4e4" ||
    (p.middle[1] > 1.04 && ["ffc662", "69ffdf", "ffc657"].includes(p.tint)));
export const longHair = (p: Part) => p.joint.startsWith("hair_");

export function hatBrim(at: number, inner: number, outer: number, dip = 0.05) {
  return lathe(
    [
      [inner, at],
      [mix(inner, outer, 0.5), at - dip * 0.3],
      [outer, at - dip],
      [outer * 0.99, at - dip - 0.02],
      [inner, at - 0.03],
    ],
    28,
  );
}

export function spectacles(
  model: Model,
  y: number,
  z: number,
  x: number,
  r: number,
) {
  for (const side of [-1, 1]) {
    model.add(
      ring(r, 0.012, 22, 6).move(side * x, y, z),
      "ffc662",
      GOLD,
      "head",
    );
    model.add(
      tube(
        [
          [side * (x + r), y, z],
          [side * (x + r + 0.08), y + 0.01, z + 0.14],
          [side * (x + r + 0.09), y, z + 0.28],
        ],
        0.009,
        5,
      ),
      "ffc662",
      GOLD,
      "head",
    );
  }
  model.add(
    tube(
      spline(
        [
          [-x + r, y, z],
          [0, y + 0.02, z - 0.012],
          [x - r, y, z],
        ],
        4,
      ),
      0.01,
      5,
    ),
    "ffc662",
    GOLD,
    "head",
  );
}

export function apron(model: Model, tint: string, edge: string, wide = 0.27) {
  const cloth = sheet(
    (u, v) => {
      const drop = Math.pow(Math.abs(u * 2 - 1), 3) * 0.07;
      const y = mix(-0.21 + drop, 0.34, v);
      const flare = ease(0.12, -0.2, y);
      const a = mix(-1, 1, u) * mix(0.72, 1.05, ease(0.3, 0.05, y));
      const r = wide + 0.05 * flare;
      return [r * 1.12 * Math.sin(a), y, -r * 0.93 * Math.cos(a) - 0.008];
    },
    18,
    11,
  ).flip();
  const hem = (p: Vec) =>
    p[1] < -0.15 || (p[1] > 0.1 && Math.abs(p[0]) > wide * 0.62);
  model.add(cloth, (p) => (hem(p) ? edge : tint), { style: "both" }, "chest");
  model.add(
    block(0.17, 0.09, 0.02, 0.012).move(0, 0.0, -wide - 0.02),
    edge,
    {},
    "chest",
  );
}

export function blossoms(
  model: Model,
  spots: Vec[],
  tints: string[],
  joint = "head",
  size = 1,
) {
  spots.forEach(([x, y, z], i) => {
    const yaw = Math.atan2(-x, -z);
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * TAU + i;
      const petal = ball(0.034 * size, 10, 6).size(1, 1.25, 0.5);
      petal
        .move(0, 0.04 * size, 0)
        .turn(0, 0, a)
        .turn(0, yaw, 0)
        .move(x, y, z);
      model.add(petal, tints[i % tints.length], {}, joint);
    }
    const heart = ball(0.022 * size, 8, 6).move(0, 0, -0.016 * size);
    model.add(heart.turn(0, yaw, 0).move(x, y, z), "ffcf66", GOLD, joint);
  });
}

async function merfolk(archive: Archive) {
  const source = await open("pearllake");
  recast(archive, source, "citizen0", "melissa", {
    hair: "d9603f",
    tail: "ffb27a",
    coat: "a83f6d",
    trim: "6a2a66",
    gem: "ffe08a",
    drop: tiara,
    dress(model) {
      apron(model, "ffe9cf", "f08c6c");
      blossoms(
        model,
        [
          [-0.27, 1.12, -0.16],
          [-0.31, 1.03, -0.06],
          [-0.2, 1.2, -0.2],
        ],
        ["ff8fa3", CREAM, "ffd36a"],
      );
    },
  });
  recast(archive, source, "citizen0", "businka", {
    hair: "ff8fb8",
    tail: "ffa7e0",
    coat: "ffc24f",
    trim: "ef7a5a",
    gem: "ff6f9f",
    scale: 0.6,
    head: 1.34,
    drop: (p) =>
      tiara(p) ||
      (longHair(p) && ["hair_1", "hair_3", "hair_5"].includes(p.joint)),
    dress(model) {
      for (const side of [-1, 1]) {
        const bow = slab(star(2, 0.115, 0.032), 0.04, 0.2).turn(
          0,
          0,
          Math.PI / 2,
        );
        model.add(bow.move(side * 0.21, 0.83, 0.02), "7ff0e6", {}, "head");
        model.add(
          ball(0.028, 10, 8).move(side * 0.21, 0.83, -0.005),
          CREAM,
          {},
          "head",
        );
      }
    },
  });
  recast(archive, source, "citizen3", "kap", {
    hair: "2f8f9c",
    skin: "f0b78e",
    tail: "7ee08a",
    coat: "3f9e6a",
    trim: "24526b",
    gem: "ffe08a",
    scale: 0.56,
    head: 1.32,
    drop: (p) => crown(p) || spear(p) || cape(p) || beard(p),
    dress(model) {
      // A shell cap worn back to front, with a crab for a badge.
      const cap = sheet(
        (u, v) => {
          const a = u * TAU;
          const b = (v * Math.PI) / 2;
          const rib = 1 + 0.035 * Math.cos(a * 9);
          return [
            -0.315 * Math.sin(a) * Math.cos(b) * rib,
            0.73 + 0.245 * Math.sin(b),
            -0.31 * Math.cos(a) * Math.cos(b) * rib + 0.01,
          ];
        },
        36,
        7,
      );
      model.add(cap, "ff8a5c", {}, "head");
      model.add(
        slab(disc(0.13, 16), 0.024, 0.15)
          .size(1, 0.75, 1)
          .turn(1.4, 0, 0)
          .move(0, 0.75, -0.34),
        "ffd36a",
        {},
        "head",
      );
    },
  });
  recast(archive, source, "citizen3", "aster", {
    hair: "cfc9f2",
    skin: "e9b79a",
    tail: "8f8cf0",
    coat: "3b3a8c",
    trim: "241f5c",
    gem: "ffe08a",
    drop: (p) => crown(p) || spear(p) || cape(p),
    dress(model) {
      model.add(hatBrim(1.27, 0.36, 0.56), "2d2a78", {}, "head");
      const cone = tube(
        spline(
          [
            [0, 1.25, 0.02],
            [0, 1.56, 0.03],
            [0.03, 1.85, 0.1],
            [0.12, 2.04, 0.22],
          ],
          6,
        ),
        (t) => 0.4 * Math.pow(1 - t, 0.72) + 0.02,
        24,
      );
      model.add(cone, "2d2a78", {}, "head");
      model.add(
        ring(0.4, 0.022, 32, 8)
          .turn(Math.PI / 2, 0, 0)
          .move(0, 1.285, 0.02),
        "ffc662",
        GOLD,
        "head",
      );
      model.add(
        slab(star(5, 0.075, 0.034), 0.035, 0.2)
          .turn(0.25, 0, 0)
          .move(0, 1.45, -0.345),
        "ffd76a",
        { light: 1.25 },
        "head",
      );
      model.add(
        slab(star(5, 0.045, 0.02), 0.03, 0.2)
          .turn(0.25, 0.6, 0)
          .move(-0.17, 1.6, -0.225),
        "ffd76a",
        { light: 1.25 },
        "head",
      );
      model.add(
        ball(0.05, 10, 8).move(0.125, 2.05, 0.225),
        "ffe9a8",
        { light: 1.3 },
        "head",
      );
      spectacles(model, 0.985, -0.355, 0.122, 0.088);
    },
  });
  recast(archive, source, "citizen3", "burun", {
    hair: "8a4a2f",
    skin: "d08a60",
    tail: "e08a4a",
    coat: "5b6f86",
    trim: "3b2a3d",
    gem: "ffb45e",
    drop: (p) => crown(p) || spear(p) || cape(p),
    dress(model) {
      apron(model, "7a4a34", "c98a4f", 0.31);
      const band = ring(0.335, 0.03, 30, 8)
        .turn(Math.PI / 2 - 0.1, 0, 0)
        .size(1, 1.4, 1)
        .move(0, 1.21, 0);
      model.add(band, "e5533d", {}, "head");
      model.add(ball(0.05, 10, 8).move(0.18, 1.2, 0.3), "e5533d", {}, "head");
      // A small mallet with a head of polished shell.
      const grip = "arm_1_hand";
      model.add(
        drum(0.02, 0.02, 0.5, 8)
          .turn(Math.PI / 2, 0, 0)
          .move(0.35, -0.07, -0.3),
        "8a5a3a",
        {},
        grip,
      );
      model.add(
        drum(0.085, 0.085, 0.24, 14)
          .turn(0, 0, Math.PI / 2)
          .move(0.47, -0.07, -0.29),
        "f3d9c2",
        {},
        grip,
      );
    },
  });
  recast(archive, source, "citizen0", "mirta", {
    hair: "3f9f6b",
    skin: "a9694a",
    tail: "b7e06a",
    coat: "e8854f",
    trim: "7a3f73",
    gem: "ff9fc2",
    drop: tiara,
    dress(model) {
      model.add(
        hatBrim(1.17, 0.27, 0.55, 0.1),
        (p) => (Math.hypot(p[0], p[2]) > 0.5 ? "e0a54a" : "ffdd8f"),
        {},
        "head",
      );
      model.add(
        lathe(
          [
            [0.33, 1.1],
            [0.33, 1.24],
            [0.27, 1.35],
            [0.15, 1.4],
            [0, 1.41],
          ],
          26,
          60,
        ),
        "ffdd8f",
        {},
        "head",
      );
      model.add(
        ring(0.336, 0.026, 30, 8)
          .turn(Math.PI / 2, 0, 0)
          .move(0, 1.185, 0),
        "ff7f8e",
        {},
        "head",
      );
      blossoms(
        model,
        [
          [0.23, 1.22, -0.28],
          [0.33, 1.21, -0.14],
          [0.1, 1.21, -0.35],
        ],
        ["ffb3d1", CREAM, "b79bff"],
        "head",
        1.15,
      );
    },
  });
  recast(archive, source, "citizen3", "nevod", {
    hair: "f0c46a",
    skin: "f2bd94",
    tail: "4aa7e8",
    coat: "e9f2f0",
    trim: "2f7f9c",
    gem: "ff8f6a",
    drop: (p) => crown(p) || spear(p) || cape(p) || beard(p),
    dress(model) {
      // The crook is a curl of driftwood with a bell on its tip.
      const staff = spline(
        [
          [-0.35, -1.05, 0],
          [-0.35, 0.6, 0],
          [-0.34, 1.12, 0],
          [-0.22, 1.32, 0],
          [-0.06, 1.24, 0],
          [-0.08, 1.06, 0],
        ],
        7,
      );
      model.add(
        tube(staff, (t) => 0.034 - 0.014 * t, 9),
        "a8794f",
        {},
        "arm_0_hand",
      );
      model.add(
        lathe(
          [
            [0.062, 0],
            [0.055, 0.03],
            [0.04, 0.07],
            [0, 0.085],
          ],
          14,
        ).move(-0.08, 0.96, 0),
        "ffc662",
        GOLD,
        "arm_0_hand",
      );
      const scarf = ring(0.17, 0.055, 24, 8)
        .turn(Math.PI / 2 - 0.12, 0, 0)
        .move(0, 0.62, -0.01);
      model.add(
        scarf,
        (p) => (Math.sin(Math.atan2(p[2], p[0]) * 7) > 0 ? "ff8f6a" : CREAM),
        {},
        "chest",
      );
      model.add(
        hatBrim(1.27, 0.36, 0.58, -0.05),
        "7fc7b0",
        { style: "both" },
        "head",
      );
      model.add(
        lathe(
          [
            [0.41, 1.23],
            [0.41, 1.36],
            [0.36, 1.49],
            [0.22, 1.56],
            [0, 1.58],
          ],
          28,
          60,
        ).move(0, 0, 0.02),
        "7fc7b0",
        {},
        "head",
      );
      model.add(
        ring(0.412, 0.024, 30, 8)
          .turn(Math.PI / 2, 0, 0)
          .move(0, 1.3, 0.02),
        "ff8f6a",
        {},
        "head",
      );
    },
  });
}

/** Two bright eyes with lids that close by flattening their own joint. */
function eyes(
  model: Model,
  head: string,
  at: Vec,
  r: number,
  iris: string,
  yaw = 0.25,
  flat = 0.55,
) {
  for (const [i, side] of [-1, 1].entries()) {
    const spot: Vec = [side * at[0], at[1], at[2]];
    const id = model.joint("eye_" + i, head, spot);
    const put = (shape: Shape, tint: string, finish = {}) =>
      model.add(shape.turn(0, -side * yaw, 0).move(...spot), tint, finish, id);
    put(ball(r, 18, 12).size(1, 1.12, flat), "ffffff", { rough: 0.3 });
    const d = r * flat;
    put(
      ball(r * 0.66, 16, 10)
        .size(1, 1.1, 0.34)
        .move(0, 0, -d * 0.86),
      iris,
      { rough: 0.25 },
    );
    put(
      ball(r * 0.42, 14, 10)
        .size(1, 1.12, 0.3)
        .move(0, 0, -d * 1.12),
      "1d1630",
      { rough: 0.2 },
    );
    put(
      ball(r * 0.17, 10, 8)
        .size(1, 1, 0.5)
        .move(-side * r * 0.2, r * 0.27, -d * 1.27),
      "ffffff",
      { light: 1 },
    );
    put(
      ball(r * 0.09, 8, 6)
        .size(1, 1, 0.5)
        .move(side * r * 0.2, -r * 0.24, -d * 1.25),
      "ffffff",
      { light: 1 },
    );
  }
}

/** A smile that opens around its own centre. */
function smile(
  model: Model,
  head: string,
  at: Vec,
  wide: number,
  deep: number,
  tint = "4a1730",
  yaw = 0,
) {
  const id = model.joint("mouth", head, at);
  const outline = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * TAU;
    const y = Math.sin(a);
    return [Math.cos(a) * wide, y > 0 ? y * deep * 0.2 : y * deep] as [
      number,
      number,
    ];
  });
  model.add(
    slab(outline, 0.02)
      .turn(yaw)
      .move(...at),
    tint,
    {},
    id,
  );
  const tongue = outline.map(
    ([x, y]) => [x * 0.55, y * 0.45 - deep * 0.42] as [number, number],
  );
  model.add(
    slab(tongue, 0.02)
      .turn(yaw)
      .move(at[0], at[1], at[2] - 0.006),
    "ff7a86",
    {},
    id,
  );
}

const blush = (model: Model, head: string, at: Vec, r: number, yaw: number) => {
  for (const side of [-1, 1]) {
    model.add(
      slab(disc(r, 14), 0.01)
        .size(1, 0.62, 1)
        .turn(0, -side * yaw, 0)
        .move(side * at[0], at[1], at[2]),
      "ff9d9d",
      {},
      head,
    );
  }
};

function octopus(archive: Archive) {
  const m = new Model();
  const body = "ef6f8f";
  const deep = "b83f74";
  m.joint("root", null, [0, 0, 0]);
  m.joint("hips", "root", [0, 0.62, 0]);
  m.joint("head", "hips", [0, 0.78, 0]);
  const mantle = sheet(
    (u, v) => {
      const a = u * TAU;
      const b = v * Math.PI;
      const y = -Math.cos(b);
      const r =
        0.46 * Math.sin(b) * (1 + 0.16 * y) * (1 + 0.05 * ease(0.2, -0.6, y));
      return [
        -r * Math.sin(a),
        1.17 + 0.54 * y,
        -r * Math.cos(a) * 0.98 + 0.06 * ease(0, 1, y),
      ];
    },
    32,
    20,
    80,
  );
  m.add(
    mantle,
    (p) => blend(body, "ffa3a8", ease(1.35, 0.7, p[1])),
    { rough: 0.45 },
    "head",
  );
  const spots: [number, number, number][] = [
    [0.7, 1.45, 0.07],
    [1.2, 1.32, 0.09],
    [2.4, 1.5, 0.08],
    [3.3, 1.25, 0.1],
    [4.6, 1.42, 0.08],
    [5.4, 1.5, 0.06],
  ];
  for (const [a, y, r] of spots) {
    const wide =
      0.455 * Math.sqrt(Math.max(0.05, 1 - ((y - 1.17) / 0.54) ** 2));
    m.add(
      ball(r, 12, 8)
        .size(1, 1, 0.28)
        .turn(0, Math.PI + a, 0)
        .move(-wide * 1.1 * Math.sin(a), y, -wide * 1.08 * Math.cos(a) + 0.03),
      deep,
      { rough: 0.45 },
      "head",
    );
  }
  eyes(m, "head", [0.165, 1.13, -0.41], 0.115, "2f8f9c", 0.3);
  smile(m, "head", [0, 0.94, -0.452], 0.085, 0.07, "4a1730", 0.22);
  blush(m, "head", [0.3, 0.98, -0.36], 0.062, 0.72);
  // A tiny frilled cap made of the same porcelain as the best teapot.
  const cap = sheet(
    (u, v) => {
      const a = u * TAU;
      const r =
        v < 0.5
          ? mix(0.36, 0.25, v * 2) * (1 + 0.07 * (1 - v * 2) * Math.cos(a * 12))
          : 0.25 * Math.cos((v - 0.5) * Math.PI);
      const y =
        v < 0.5
          ? mix(1.6, 1.62, v * 2)
          : 1.62 + 0.17 * Math.sin((v - 0.5) * Math.PI);
      return [-r * Math.sin(a), y, -r * Math.cos(a) + 0.05];
    },
    48,
    10,
  );
  m.add(
    cap,
    (p) => (p[1] < 1.615 ? "ffffff" : "fff0dd"),
    { style: "both" },
    "head",
  );
  m.add(
    ring(0.25, 0.022, 28, 8)
      .turn(Math.PI / 2, 0, 0)
      .move(0, 1.635, 0.05),
    "49c5c0",
    {},
    "head",
  );
  // Eight arms bend smoothly through three joints each.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    const out: Vec = [-Math.sin(a), 0, -Math.cos(a)];
    const spot = (d: number, y: number): Vec => [out[0] * d, y, out[2] * d];
    const path = spline(
      [
        spot(0.16, 0.86),
        spot(0.33, 0.62),
        spot(0.47, 0.32),
        spot(0.66, 0.11),
        spot(0.9, 0.08),
        spot(1.04, 0.2),
        spot(0.98, 0.3),
      ],
      5,
    );
    const names = [`arm_${i}_a`, `arm_${i}_b`, `arm_${i}_c`];
    m.joint(names[0], "hips", spot(0.24, 0.72));
    m.joint(names[1], names[0], spot(0.5, 0.27));
    m.joint(names[2], names[1], spot(0.8, 0.07));
    const reach = (p: Vec) => p[0] * out[0] + p[2] * out[2];
    const skin: Weights = (p) => {
      const d = reach(p);
      const b = ease(0.38, 0.6, d);
      const c = ease(0.68, 0.92, d);
      return [
        [names[0], 1 - b],
        [names[1], b * (1 - c)],
        [names[2], c],
      ];
    };
    const arm = tube(path, (t) => mix(0.155, 0.028, Math.pow(t, 0.8)), 11);
    m.add(
      arm,
      (p) => blend(body, deep, ease(0.35, 1.0, reach(p)) * 0.55),
      { rough: 0.45 },
      skin,
    );
    for (let j = 0; j < 7; j++) {
      const k = Math.round(mix(8, path.length - 4, j / 6));
      const r = mix(0.05, 0.02, j / 6);
      const p = path[k];
      m.add(
        ball(r, 8, 6)
          .size(1, 0.5, 1)
          .move(p[0], p[1] - mix(0.085, 0.03, j / 6), p[2]),
        "ffd2cf",
        {},
        skin,
      );
    }
  }
  const bib = sheet(
    (u, v) => {
      const a = mix(-0.72, 0.72, u);
      const y = mix(0.4, 0.86, v);
      const r = mix(0.5, 0.37, v);
      return [r * Math.sin(a), y, -r * Math.cos(a) - 0.02];
    },
    14,
    6,
  ).flip();
  m.add(
    bib,
    (p) => (p[1] < 0.47 ? "49c5c0" : "fff6ea"),
    { style: "both" },
    "hips",
  );
  archive.model("marta", m);
}

function hermit(archive: Archive) {
  const m = new Model();
  const red = "f0764a";
  const pale = "ffd3a6";
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 0.42, 0]);
  m.joint("back", "body", [0, 0.52, 0.3]);
  m.add(
    ball(0.33, 22, 14).size(1.06, 0.72, 1.06).move(0, 0.46, 0.02),
    (p) => blend(red, pale, ease(0.42, 0.26, p[1])),
    { rough: 0.4 },
    "body",
  );
  m.joint("head", "body", [0, 0.56, -0.2]);
  m.add(
    ball(0.235, 20, 12).size(1.1, 0.86, 0.95).move(0, 0.6, -0.19),
    red,
    { rough: 0.4 },
    "head",
  );
  smile(m, "head", [0, 0.545, -0.41], 0.07, 0.055, "4a1730", 0.1);
  blush(m, "head", [0.165, 0.56, -0.335], 0.042, 0.6);
  for (const [i, side] of [-1, 1].entries()) {
    const base: Vec = [side * 0.105, 0.75, -0.24];
    const top: Vec = [side * 0.15, 0.96, -0.27];
    m.add(
      tube(spline([base, [side * 0.12, 0.86, -0.26], top], 4), 0.032, 9),
      red,
      { rough: 0.4 },
      "head",
    );
    const id = m.joint("eye_" + i, "head", top);
    const put = (shape: Shape, tint: string, finish = {}) =>
      m.add(shape.move(...top), tint, finish, id);
    put(ball(0.083, 16, 12), "ffffff", { rough: 0.3 });
    put(ball(0.05, 14, 10).size(1, 1.1, 0.5).move(0, 0, -0.058), "3a7f4d", {
      rough: 0.2,
    });
    put(ball(0.031, 12, 8).size(1, 1.1, 0.5).move(0, 0, -0.078), "1d1630", {
      rough: 0.2,
    });
    put(ball(0.012, 8, 6).move(-side * 0.012, 0.02, -0.093), "ffffff", {
      light: 1,
    });
    const curl = spline(
      [
        [side * 0.08, 0.72, -0.35],
        [side * 0.2, 0.86, -0.52],
        [side * 0.36, 0.84, -0.56],
        [side * 0.47, 0.72, -0.5],
      ],
      5,
    );
    m.add(
      tube(curl, (t) => 0.014 * (1 - 0.6 * t), 6),
      pale,
      {},
      "head",
    );
  }
  // The left claw is the larger one, just like on a real hermit crab.
  for (const [i, side] of [-1, 1].entries()) {
    const k = i ? 0.78 : 1.12;
    const shoulder: Vec = [side * 0.27, 0.45, -0.14];
    const elbow: Vec = [side * 0.47, 0.42, -0.3];
    const wrist: Vec = [side * 0.4, 0.4, -0.5];
    m.joint(`claw_${i}`, "body", shoulder);
    m.joint(`fist_${i}`, `claw_${i}`, elbow);
    m.joint(`pinch_${i}`, `fist_${i}`, wrist);
    m.add(
      tube([shoulder, elbow], 0.062 * k, 10),
      red,
      { rough: 0.4 },
      `claw_${i}`,
    );
    m.add(
      ball(0.078 * k, 12, 8).move(...elbow),
      red,
      { rough: 0.4 },
      `claw_${i}`,
    );
    m.add(tube([elbow, wrist], 0.06 * k, 10), red, { rough: 0.4 }, `fist_${i}`);
    const palm: Vec = [wrist[0], wrist[1], wrist[2] - 0.07 * k];
    m.add(
      ball(0.13 * k, 16, 10)
        .size(0.95, 0.72, 1.12)
        .move(...palm),
      red,
      { rough: 0.38 },
      `fist_${i}`,
    );
    const lower = spline(
      [
        [palm[0] + side * 0.05 * k, palm[1], palm[2] - 0.05],
        [palm[0] + side * 0.08 * k, palm[1], palm[2] - 0.17 * k],
        [palm[0] + side * 0.02, palm[1], palm[2] - 0.29 * k],
      ],
      5,
    );
    const upper = lower.map(
      ([x, y, z]) => [2 * palm[0] - x, y + 0.01, z] as Vec,
    );
    m.add(
      tube(lower, (t) => 0.056 * k * (1 - 0.86 * t), 9),
      (p) =>
        blend(red, pale, ease(palm[2] - 0.12 * k, palm[2] - 0.28 * k, p[2])),
      { rough: 0.38 },
      `fist_${i}`,
    );
    m.add(
      tube(upper, (t) => 0.05 * k * (1 - 0.86 * t), 9),
      (p) =>
        blend(red, pale, ease(palm[2] - 0.12 * k, palm[2] - 0.28 * k, p[2])),
      { rough: 0.38 },
      `pinch_${i}`,
    );
  }
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const row = i % 3;
    const z = mix(-0.05, 0.26, row / 2);
    const hip: Vec = [side * 0.26, 0.42, z];
    const knee: Vec = [side * 0.52, 0.5, z + mix(-0.12, 0.12, row / 2)];
    const foot: Vec = [side * 0.66, 0.02, z + mix(-0.2, 0.2, row / 2)];
    m.joint(`leg_${i}`, "body", hip);
    m.add(
      tube(spline([hip, knee, foot], 6), (t) => mix(0.052, 0.013, t), 8),
      (p) => blend(pale, red, ease(0.05, 0.3, p[1])),
      { rough: 0.4 },
      `leg_${i}`,
    );
  }
  // A soft tail that every home has to protect.
  m.add(
    tube(
      spline(
        [
          [0, 0.48, 0.22],
          [0.05, 0.55, 0.42],
          [0.16, 0.6, 0.5],
          [0.22, 0.52, 0.52],
        ],
        5,
      ),
      (t) => mix(0.2, 0.05, t),
      14,
    ),
    pale,
    { rough: 0.5 },
    "back",
  );
  archive.model("proshka", m);
}

function angler(archive: Archive) {
  const m = new Model();
  const hide = "4d5bb0";
  const belly = "a9b8ff";
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 1.05, 0]);
  const hull = sheet(
    (u, v) => {
      const a = u * TAU;
      const b = v * Math.PI;
      const z = -Math.cos(b);
      const r =
        0.56 * Math.pow(Math.sin(b), 0.8) * (1 - 0.36 * ease(-0.1, 1, z));
      return [
        r * 0.94 * Math.cos(a),
        1.05 + r * Math.sin(a) * 1.03,
        z * 0.66 + 0.06,
      ];
    },
    30,
    22,
    80,
  ).flip();
  m.add(
    hull,
    (p) => blend(belly, hide, ease(0.72, 1.1, p[1])),
    { rough: 0.55 },
    "body",
  );
  m.joint("head", "body", [0, 1.08, -0.2]);
  eyes(m, "head", [0.235, 1.28, -0.44], 0.13, "ffb13f", 0.42, 0.7);
  for (const [i, side] of [-1, 1].entries()) {
    const brow = spline(
      [
        [side * 0.1, 1.53, -0.45],
        [side * 0.24, 1.53, -0.47],
        [side * 0.38, 1.42, -0.39],
      ],
      4,
    );
    m.add(
      tube(brow, (t) => 0.034 * (1 - 0.5 * Math.abs(t - 0.4)), 7),
      "2f3576",
      {},
      "head",
    );
    void i;
  }
  // The wide mouth hangs from the jaw, with four polite little teeth.
  const jaw = m.joint("mouth", "head", [0, 0.92, -0.36]);
  const lip = Array.from({ length: 15 }, (_, i) => {
    const a = mix(-1.12, 1.12, i / 14);
    return [
      0.5 * Math.sin(a),
      0.89 + 0.2 * Math.pow(Math.abs(a) / 1.12, 2),
      -0.1 - 0.5 * Math.cos(a),
    ] as Vec;
  });
  const chin = sheet(
    (u, v) => {
      const [x, y, z] = lip[Math.round(u * 14)];
      const t = v * 1.45;
      return [
        x * (1 - 0.52 * (1 - Math.cos(t))),
        y - 0.4 * Math.sin(t),
        mix(z, -0.02, 0.8 * (1 - Math.cos(t))),
      ];
    },
    14,
    8,
    80,
  );
  m.add(chin, belly, { style: "both", rough: 0.55 }, jaw);
  m.add(tube(lip, 0.038, 9), "3d4998", { rough: 0.5 }, jaw);
  for (const [x, tall] of [
    [-0.24, 0.13],
    [-0.1, 0.09],
    [0.12, 0.1],
    [0.25, 0.13],
  ] as const) {
    const z = -0.1 - 0.5 * Math.cos(Math.asin(x / 0.5));
    m.add(
      drum(0.004, 0.032, tall, 8).move(x, 0.92 + Math.abs(x) * 0.22, z + 0.012),
      "fff8e6",
      { rough: 0.3 },
      jaw,
    );
  }
  // The lure is the lamp that gives this keeper his trade.
  const rod: Vec[] = [
    [0, 1.56, -0.08],
    [0, 1.9, -0.12],
    [0, 2.1, -0.42],
    [0, 2.02, -0.74],
  ];
  m.joint("rod", "body", rod[0]);
  m.joint("lamp", "rod", rod[3]);
  m.add(
    tube(spline(rod, 7), (t) => 0.04 - 0.019 * t, 9),
    "3d4998",
    { rough: 0.5 },
    "rod",
  );
  m.add(
    ball(0.135, 18, 12).move(0, 1.9, -0.76),
    "ffe9a0",
    { light: 1.7 },
    "lamp",
  );
  m.add(
    ring(0.125, 0.018, 24, 8)
      .turn(Math.PI / 2, 0, 0)
      .move(0, 1.97, -0.76),
    "ffc662",
    GOLD,
    "lamp",
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    const rib = Array.from({ length: 9 }, (_, j) => {
      const b = mix(-1.3, 1.3, j / 8);
      return [
        0.146 * Math.cos(b) * Math.sin(a),
        1.9 + 0.146 * Math.sin(b),
        -0.76 + 0.146 * Math.cos(b) * Math.cos(a),
      ] as Vec;
    });
    m.add(tube(rib, 0.011, 6), "ffc662", GOLD, "lamp");
  }
  // A keeper's cap with a brass badge.
  const cap = lathe(
    [
      [0.285, 1.54],
      [0.3, 1.6],
      [0.36, 1.7],
      [0.33, 1.75],
      [0, 1.78],
    ],
    26,
  )
    .turn(0.05, 0, 0)
    .move(0, 0.0, 0.17);
  m.add(cap, "2c2f63", {}, "body");
  m.add(
    slab(disc(0.2, 18), 0.03, 0.15)
      .size(1, 0.7, 1)
      .turn(1.36, 0, 0)
      .move(0, 1.565, -0.17),
    "1c1e44",
    { rough: 0.3 },
    "body",
  );
  m.add(
    slab(star(6, 0.07, 0.035), 0.03, 0.2).move(0, 1.655, -0.165),
    "ffc662",
    GOLD,
    "body",
  );
  const fin = (points: [number, number][]) => slab(points, 0.035, 0.12);
  const fan: [number, number][] = [
    [0, -0.1],
    [0.32, -0.3],
    [0.42, -0.12],
    [0.35, 0.02],
    [0.42, 0.15],
    [0.3, 0.26],
    [0, 0.1],
  ];
  m.joint("tail", "body", [0, 1.07, 0.62]);
  m.add(
    fin(fan)
      .size(1.05, 1.15, 1)
      .turn(0, -Math.PI / 2, 0)
      .move(0, 1.07, 0.6),
    "7f8df0",
    {},
    "tail",
  );
  for (const [i, side] of [-1, 1].entries()) {
    m.joint(`fins_${i}`, "body", [side * 0.47, 0.98, 0.02]);
    m.add(
      fin(fan)
        .size(side * 0.86, 0.86, 1)
        .turn(0, side * -0.65, side * -0.32)
        .move(side * 0.45, 0.98, 0.02),
      "7f8df0",
      {},
      `fins_${i}`,
    );
  }
  const crest: [number, number][] = [
    [-0.3, 0],
    [-0.24, 0.2],
    [-0.08, 0.14],
    [0.02, 0.27],
    [0.12, 0.13],
    [0.26, 0.16],
    [0.3, 0],
  ];
  m.add(
    fin(crest)
      .turn(0, -Math.PI / 2, 0)
      .move(0, 1.42, 0.5),
    "7f8df0",
    {},
    "body",
  );
  archive.model("fitil", m);
}

function turtle(archive: Archive) {
  const m = new Model();
  const skin = "8fc98a";
  const dark = "3f7f63";
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 0.86, 0.05]);
  // Growth rings and a pale edge around the plates of the shell.
  const dome = sheet(
    (u, v) => {
      const a = u * TAU;
      const b = (v * Math.PI) / 2;
      const ripple = 1 + 0.012 * Math.cos(a * 26) * Math.cos(b);
      return [
        -0.66 * Math.sin(a) * Math.cos(b) * ripple,
        0.86 + 0.46 * Math.sin(b),
        -0.8 * Math.cos(a) * Math.cos(b) * ripple + 0.08,
      ];
    },
    52,
    12,
    70,
  );
  m.add(dome, "2f6f6d", { rough: 0.45 }, "body");
  const plates: [number, number, number][] = [
    [0, 0, 0.215],
    [0, 0.4, 0.2],
    [0, -0.4, 0.2],
    [0.35, 0.2, 0.2],
    [-0.35, 0.2, 0.2],
    [0.35, -0.2, 0.2],
    [-0.35, -0.2, 0.2],
    [0.27, 0.53, 0.13],
    [-0.27, 0.53, 0.13],
    [0.27, -0.53, 0.13],
    [-0.27, -0.53, 0.13],
    [0.52, 0, 0.115],
    [-0.52, 0, 0.115],
  ];
  for (const [x, z, r] of plates) {
    const crust = sheet(
      (u, v) => {
        const a = (Math.round(u * 6) / 6) * TAU + Math.PI / 6;
        const d = r * [0, 0.62, 0.9, 1][Math.round(v * 3)];
        const lift = [0.035, 0.033, 0.022, -0.012][Math.round(v * 3)];
        const px = x + d * Math.cos(a);
        const pz = z + d * Math.sin(a);
        const h = Math.sqrt(
          Math.max(0, 1 - (px / 0.66) ** 2 - (pz / 0.8) ** 2),
        );
        return [px, 0.86 + 0.46 * h + lift, pz + 0.08];
      },
      6,
      3,
      45,
    );
    m.add(
      crust,
      (p) =>
        blend(
          "ffcf7a",
          "d9873f",
          ease(r * 0.55, r * 0.95, Math.hypot(p[0] - x, p[2] - 0.08 - z)),
        ),
      { rough: 0.4 },
      "body",
    );
  }
  const rim = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * TAU;
    return [0.68 * Math.sin(a), 0.86, 0.82 * Math.cos(a) + 0.08] as Vec;
  });
  m.add(tube(rim, 0.055, 9, true), "e9a95a", { rough: 0.45 }, "body");
  m.add(
    ball(0.62, 26, 12).size(1.02, 0.3, 1.24).move(0, 0.82, 0.08),
    "ffe6b4",
    { rough: 0.6 },
    "body",
  );
  m.joint("neck", "body", [0, 0.92, -0.66]);
  m.joint("head", "neck", [0, 1.08, -0.98]);
  m.add(
    tube(
      spline(
        [
          [0, 0.88, -0.56],
          [0, 0.96, -0.78],
          [0, 1.08, -0.96],
        ],
        5,
      ),
      (t) => mix(0.19, 0.15, t),
      14,
    ),
    skin,
    { rough: 0.55 },
    "neck",
  );
  m.add(
    ball(0.265, 24, 16).size(0.98, 0.92, 1.12).move(0, 1.17, -1.05),
    (p) => blend("d9efb0", skin, ease(1.02, 1.14, p[1])),
    { rough: 0.55 },
    "head",
  );
  eyes(m, "head", [0.13, 1.23, -1.275], 0.073, "7a4a2f", 0.42);
  smile(m, "head", [0, 1.075, -1.325], 0.085, 0.05, "4a1730", 0.35);
  blush(m, "head", [0.2, 1.12, -1.205], 0.04, 0.8);
  spectacles(m, 1.225, -1.345, 0.13, 0.088);
  m.add(
    lathe(
      [
        [0.215, 1.37],
        [0.23, 1.42],
        [0.27, 1.5],
        [0.24, 1.54],
        [0, 1.56],
      ],
      24,
    ).move(0, 0, -1.02),
    "e0483f",
    {},
    "head",
  );
  m.add(
    slab(disc(0.17, 16), 0.026, 0.15)
      .size(1, 0.7, 1)
      .turn(1.4, 0, 0)
      .move(0, 1.385, -1.25),
    "8f2433",
    { rough: 0.35 },
    "head",
  );
  const letter = block(0.12, 0.08, 0.02, 0.008).move(0, 1.455, -1.275);
  m.add(letter, CREAM, {}, "head");
  // Front flippers row, the rear pair steers.
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1;
    const front = i < 2;
    const base: Vec = front
      ? [side * 0.5, 0.8, -0.42]
      : [side * 0.4, 0.78, 0.6];
    const long = front ? 0.86 : 0.42;
    const id = m.joint(`flipper_${i}`, "body", base);
    const paddle = sheet(
      (u, v) => {
        const a = u * TAU;
        const w =
          (front ? 0.2 : 0.16) *
          Math.pow(Math.sin(Math.PI * clamp(v * 0.86 + 0.13)), 0.6);
        const sweep = front ? 0.36 * v * v : 0.3 * v;
        return [
          side * (v * long),
          0.05 * Math.sin(a) * (1.1 - v),
          sweep + w * Math.cos(a),
        ];
      },
      14,
      9,
      70,
    );
    if (side > 0) paddle.flip();
    m.add(
      paddle.move(...base),
      (p) =>
        blend(skin, dark, ease(0.1, 1, Math.abs(p[0] - base[0]) / long) * 0.8),
      { style: "both", rough: 0.55 },
      id,
    );
  }
  m.joint("tail", "body", [0, 0.84, 0.86]);
  m.add(
    tube(
      [
        [0, 0.84, 0.82],
        [0, 0.82, 0.98],
        [0, 0.8, 1.08],
      ],
      (t) => 0.075 * (1 - 0.85 * t),
      9,
    ),
    skin,
    {},
    "tail",
  );
  // The post bag hangs on the left side, bottles sticking out.
  m.add(
    block(0.2, 0.36, 0.5, 0.05).move(-0.77, 0.74, 0.1),
    "a8643f",
    { rough: 0.6 },
    "body",
  );
  m.add(
    block(0.215, 0.16, 0.52, 0.05).move(-0.775, 0.87, 0.1),
    "7a4030",
    { rough: 0.6 },
    "body",
  );
  m.add(
    slab(star(5, 0.05, 0.024), 0.03, 0.2)
      .turn(0, -Math.PI / 2, 0)
      .move(-0.89, 0.82, 0.1),
    "ffc662",
    GOLD,
    "body",
  );
  const strap = Array.from({ length: 15 }, (_, i) => {
    const a = mix(-0.08, Math.PI + 0.1, i / 14);
    return [-0.72 * Math.cos(a), 0.88 + 0.5 * Math.sin(a), 0.1] as Vec;
  });
  m.add(tube(strap, 0.026, 7), "7a4030", {}, "body");
  for (const z of [-0.04, 0.12, 0.24]) {
    m.add(
      lathe(
        [
          [0, 0],
          [0.045, 0],
          [0.045, 0.12],
          [0.018, 0.17],
          [0.018, 0.22],
          [0, 0.22],
        ],
        10,
      )
        .turn(z, 0, 0.2)
        .move(-0.76, 0.88, z),
      "9ff0e0",
      { rough: 0.2 },
      "body",
    );
  }
  archive.model("panzir", m);
}

function seahorse(archive: Archive, name: string, tint: string, fin: string) {
  const m = new Model();
  const belly = blend(tint, "fff4da", 0.62);
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 0.46, 0]);
  m.joint("head", "body", [0, 0.67, 0.0]);
  const trunk = spline(
    [
      [0, 0.7, 0.02],
      [0, 0.6, 0.05],
      [0, 0.46, 0.0],
      [0, 0.32, 0.03],
    ],
    6,
  );
  const girth = (t: number) =>
    0.075 +
    0.05 * Math.sin(Math.PI * clamp(t * 1.05)) +
    0.006 * Math.cos(t * 40);
  m.add(
    tube(trunk, girth, 14),
    (p) => (p[2] < -0.045 ? belly : tint),
    { rough: 0.45 },
    "body",
  );
  m.joint("tail", "body", [0, 0.33, 0.03]);
  m.joint("curl", "tail", [0, 0.17, 0.03]);
  const curl: Vec[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const a = t * 1.45 * TAU;
    const r = mix(0.105, 0.018, t);
    curl.push([
      0,
      0.12 - r * Math.sin(a) * 0.95,
      -0.075 + r * Math.cos(a) + 0.01,
    ]);
  }
  const tail = spline([[0, 0.33, 0.03], [0, 0.22, 0.055], curl[0]], 5);
  m.add(
    tube(tail, (t) => mix(0.078, 0.05, t), 12),
    tint,
    { rough: 0.45 },
    (p) => {
      const t = ease(0.27, 0.15, p[1]);
      return [
        ["tail", 1 - t],
        ["curl", t],
      ];
    },
  );
  m.add(
    tube(curl, (t) => mix(0.05, 0.014, t), 10),
    tint,
    { rough: 0.45 },
    "curl",
  );
  m.add(
    ball(0.112, 18, 12).size(0.9, 0.95, 1.05).move(0, 0.8, -0.02),
    tint,
    { rough: 0.45 },
    "head",
  );
  m.add(
    tube(
      [
        [0, 0.785, -0.09],
        [0, 0.765, -0.19],
        [0, 0.755, -0.27],
      ],
      (t) => 0.042 - 0.012 * Math.sin(t * 3),
      11,
    ),
    belly,
    { rough: 0.45 },
    "head",
  );
  m.add(
    ring(0.024, 0.014, 14, 6).move(0, 0.755, -0.275),
    fin,
    { rough: 0.5 },
    "head",
  );
  eyes(m, "head", [0.078, 0.83, -0.085], 0.043, "5a3a8a", 0.75);
  for (let i = 0; i < 5; i++) {
    const a = mix(-0.35, 1.35, i / 4);
    m.add(
      tube(
        [
          [0, 0.8 + 0.09 * Math.cos(a), -0.02 + 0.09 * Math.sin(a)],
          [
            0,
            0.8 + (0.18 - i * 0.012) * Math.cos(a),
            -0.02 + (0.18 - i * 0.012) * Math.sin(a),
          ],
        ],
        (t) => 0.026 * (1 - 0.8 * t),
        7,
      ),
      fin,
      {},
      "head",
    );
  }
  m.joint("fan", "body", [0, 0.5, 0.11]);
  const back: [number, number][] = [
    [0, -0.09],
    [0.13, -0.1],
    [0.16, -0.03],
    [0.17, 0.05],
    [0.12, 0.12],
    [0, 0.09],
  ];
  m.add(
    slab(back, 0.02, 0.12)
      .turn(0, -Math.PI / 2, 0)
      .move(0, 0.5, 0.085),
    fin,
    { style: "both" },
    "fan",
  );
  for (const [i, side] of [-1, 1].entries()) {
    m.joint(`ear_${i}`, "head", [side * 0.08, 0.76, 0.03]);
    m.add(
      slab(back, 0.016, 0.12)
        .size(side * 0.62, 0.62, 1)
        .turn(0, side * -0.6, 0)
        .move(side * 0.085, 0.76, 0.03),
      fin,
      { style: "both" },
      `ear_${i}`,
    );
  }
  archive.model(name, m);
}

function fish(
  archive: Archive,
  name: string,
  paint: Tint,
  fin: string,
  shape: { long: number; tall: number; wide: number },
  spikes = 0,
) {
  const m = new Model();
  const { long, tall, wide } = shape;
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 0, 0]);
  const hull = sheet(
    (u, v) => {
      const a = u * TAU;
      const b = v * Math.PI;
      const z = -Math.cos(b);
      const r = Math.pow(Math.sin(b), 0.85) * (1 - 0.3 * ease(0, 1, z));
      return [wide * r * Math.cos(a), tall * r * Math.sin(a), long * z];
    },
    22,
    18,
    80,
  ).flip();
  m.add(hull, paint, { rough: 0.42 }, "body");
  eyes(
    m,
    "body",
    [wide * 0.72, tall * 0.26, -long * 0.6],
    tall * 0.24,
    "2b5f8a",
    0.95,
  );
  smile(
    m,
    "body",
    [0, -tall * 0.17, -long * 0.96],
    wide * 0.32,
    tall * 0.13,
    "4a1730",
    0.2,
  );
  const fan: [number, number][] = [
    [0, -0.12],
    [0.55, -0.62],
    [0.86, -0.5],
    [0.66, 0],
    [0.86, 0.5],
    [0.55, 0.62],
    [0, 0.12],
  ];
  m.joint("tail", "body", [0, 0, long * 0.82]);
  m.add(
    slab(fan, wide * 0.12, 0.12)
      .size(tall, tall, 1)
      .turn(0, -Math.PI / 2, 0)
      .move(0, 0, long * 0.8),
    fin,
    {},
    "tail",
  );
  const crest: [number, number][] = [
    [-0.6, 0],
    [-0.42, 0.42],
    [0, 0.5],
    [0.42, 0.3],
    [0.6, 0],
  ];
  m.add(
    slab(crest, wide * 0.12, 0.1)
      .size(long * 0.9, tall, 1)
      .turn(0, -Math.PI / 2, 0)
      .move(0, tall * 0.78, 0.08 * long),
    fin,
    {},
    "body",
  );
  for (const [i, side] of [-1, 1].entries()) {
    m.joint(`fins_${i}`, "body", [
      side * wide * 0.8,
      -tall * 0.15,
      -long * 0.08,
    ]);
    m.add(
      slab(fan, wide * 0.1, 0.12)
        .size(side * tall * 0.55, tall * 0.5, 1)
        .turn(0, side * -0.75, side * -0.4)
        .move(side * wide * 0.84, -tall * 0.15, -long * 0.08),
      fin,
      {},
      `fins_${i}`,
    );
  }
  for (let i = 0; i < spikes; i++) {
    const y = 1 - (2 * (i + 0.5)) / spikes;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    const n: Vec = [r * Math.cos(a), y, r * Math.sin(a)];
    if (n[2] < -0.72) continue;
    const at: Vec = [n[0] * wide * 0.9, n[1] * tall * 0.9, n[2] * long * 0.86];
    m.add(
      tube(
        [at, [at[0] + n[0] * 0.08, at[1] + n[1] * 0.08, at[2] + n[2] * 0.08]],
        (t) => 0.016 * (1 - 0.9 * t),
        6,
      ),
      "fff0c2",
      {},
      "body",
    );
  }
  archive.model(name, m);
}

function snail(archive: Archive) {
  const m = new Model();
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 0.08, 0]);
  m.joint("head", "body", [0, 0.12, -0.24]);
  m.add(
    tube(
      spline(
        [
          [0, 0.045, 0.34],
          [0, 0.06, 0.1],
          [0, 0.08, -0.14],
          [0, 0.17, -0.27],
          [0, 0.26, -0.33],
        ],
        5,
      ),
      (t) => 0.025 + 0.075 * Math.sin(Math.PI * clamp(t * 0.82 + 0.1)),
      12,
    ),
    "ffc7a8",
    { rough: 0.35 },
    "body",
  );
  m.add(
    ball(0.085, 14, 10).move(0, 0.28, -0.34),
    "ffc7a8",
    { rough: 0.35 },
    "head",
  );
  smile(m, "head", [0, 0.255, -0.42], 0.03, 0.022);
  for (const [i, side] of [-1, 1].entries()) {
    const top: Vec = [side * 0.075, 0.44, -0.37];
    m.add(
      tube([[side * 0.04, 0.33, -0.34], top], 0.014, 7),
      "ffc7a8",
      {},
      "head",
    );
    const id = m.joint("eye_" + i, "head", top);
    m.add(ball(0.034, 12, 8).move(...top), "ffffff", { rough: 0.3 }, id);
    m.add(
      ball(0.02, 10, 8).move(top[0], top[1], top[2] - 0.022),
      "2a2045",
      { rough: 0.2 },
      id,
    );
  }
  const coil: Vec[] = [];
  for (let i = 0; i <= 54; i++) {
    const t = i / 54;
    const a = t * 2.6 * TAU;
    const r = 0.2 * Math.pow(1 - t, 0.9);
    coil.push([
      0.02 + 0.09 * t,
      0.27 - r * Math.sin(a + 1.1),
      0.09 + r * Math.cos(a + 1.1),
    ]);
  }
  m.add(
    tube(coil, (t) => 0.115 * Math.pow(1 - t, 0.8) + 0.012, 12),
    (p) => (Math.sin(p[1] * 26 + p[2] * 9) > 0.35 ? "8f6ae0" : "c9a8ff"),
    { rough: 0.3 },
    "body",
  );
  archive.model("periwinkle", m);
}

function ray(archive: Archive) {
  const m = new Model();
  m.joint("root", null, [0, 0, 0]);
  m.joint("body", "root", [0, 0, 0]);
  for (const [i, side] of [-1, 1].entries()) {
    m.joint(`wing_${i}`, "body", [side * 0.32, 0, 0]);
    m.joint(`tip_${i}`, `wing_${i}`, [side * 1.05, 0, 0.1]);
  }
  const skin: Weights = ([x]) => {
    const i = x < 0 ? 0 : 1;
    const a = ease(0.16, 0.6, Math.abs(x));
    const b = ease(0.8, 1.35, Math.abs(x));
    return [
      ["body", 1 - a],
      [`wing_${i}`, a * (1 - b)],
      [`tip_${i}`, b],
    ];
  };
  const cloak = (side: number) =>
    sheet(
      (u, v) => {
        const x = mix(-1.7, 1.7, u);
        const s = Math.abs(x) / 1.7;
        const front = -0.72 + 0.86 * Math.pow(s, 1.3);
        const back = 0.66 - 0.28 * Math.sin(s * Math.PI) + 0.12 * s;
        const z = mix(front, back, v);
        const thick =
          0.17 *
          Math.pow(1 - s, 1.6) *
          Math.sin(Math.PI * clamp(v * 0.94 + 0.03));
        return [x, side * thick, z];
      },
      32,
      12,
      80,
    );
  m.add(
    cloak(1).flip(),
    (p) =>
      Math.hypot(Math.abs(p[0]) - 0.52, p[2] - 0.08) < 0.13 ||
      Math.hypot(Math.abs(p[0]) - 0.98, p[2] - 0.16) < 0.1
        ? "8fe3ff"
        : blend("2f5fa8", "1f3f7f", Math.abs(p[0]) / 1.7),
    { rough: 0.5 },
    skin,
  );
  m.add(cloak(-1), "e4f4ff", { rough: 0.5 }, skin);
  eyes(m, "body", [0.24, 0.07, -0.58], 0.055, "2b5f8a", 0.7);
  for (const side of [-1, 1]) {
    m.add(
      tube(
        spline(
          [
            [side * 0.16, 0, -0.66],
            [side * 0.2, -0.02, -0.82],
            [side * 0.13, -0.05, -0.92],
          ],
          4,
        ),
        (t) => 0.05 * (1 - 0.5 * t),
        9,
      ),
      "2f5fa8",
      {},
      "body",
    );
  }
  m.joint("tail", "body", [0, 0, 0.62]);
  m.add(
    tube(
      spline(
        [
          [0, 0, 0.55],
          [0, 0.02, 1.1],
          [0.05, 0, 1.75],
        ],
        6,
      ),
      (t) => 0.045 * (1 - 0.88 * t),
      9,
    ),
    "1f3f7f",
    {},
    "tail",
  );
  archive.model("ray", m);
}

export async function villagers(archive: Archive) {
  await merfolk(archive);
  octopus(archive);
  hermit(archive);
  angler(archive);
  turtle(archive);
  seahorse(archive, "seahorse0", "ffb347", "ff6f5e");
  seahorse(archive, "seahorse1", "7fd6ff", "4f7df0");
  seahorse(archive, "seahorse2", "c79bff", "ff8fd0");
  const stripes: Tint = ([, , z]) =>
    Math.abs(z + 0.07) < 0.028 || Math.abs(z - 0.055) < 0.024
      ? "fffaf0"
      : "ff8a3d";
  fish(archive, "clown", stripes, "ff9f4a", {
    long: 0.2,
    tall: 0.115,
    wide: 0.07,
  });
  fish(
    archive,
    "puffer",
    ([, y]) => blend("fff6dc", "f2c14f", ease(-0.05, 0.08, y)),
    "ef9a4a",
    { long: 0.27, tall: 0.245, wide: 0.24 },
    46,
  );
  fish(
    archive,
    "tang",
    ([, y, z]) =>
      z > 0.12
        ? "ffd94f"
        : Math.abs(y - 0.03 - z * 0.2) < 0.035
          ? "20306f"
          : "3f7df5",
    "ffd94f",
    { long: 0.21, tall: 0.14, wide: 0.055 },
  );
  snail(archive);
  ray(archive);
}
