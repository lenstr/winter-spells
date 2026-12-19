import * as T from "three";
import { lightSprite, starMap } from "../art";
import type { Palette } from "../rooms/materials";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  ring,
  rng,
  star,
  turn,
} from "../rooms/workshop";

export type Paint = Palette & {
  index: number;
  cloth: T.MeshStandardMaterial;
  magic: T.MeshBasicMaterial;
};

export function plant(root: T.Group, p: Paint, scale: number) {
  const flower = group(root);
  flower.scale.setScalar(scale);
  lathe(
    flower,
    p.brass,
    [
      [0.15, 0],
      [0.2, 0.295],
      [0.224, 0.302],
      [0.224, 0.361],
      [0.199, 0.366],
    ],
    12,
  );
  cylinder(flower, p.dark, 0, 0.33, 0, 0.208, 0.19, 0.03, 12);
  for (let i = 0; i < 7; i++) {
    const shoot = group(flower, 0, 0.421, 0);
    shoot.rotation.y = (i * turn) / 7;
    ball(
      shoot,
      i % 2 ? p.green : p.cloth,
      0.18,
      (i % 3) * 0.076,
      0,
      0.289,
      0.057,
      0.124,
    ).rotation.z = 0.28 + (i % 3) * 0.312;
  }
  bar(flower, p.green, [0, 0.334, 0], [0.01, 0.879, 0], 0.017);
  for (let i = 0; i < 6; i++) {
    const bud = group(flower, 0, 0.861, 0);
    bud.rotation.z = (i * turn) / 6;
    ball(bud, p.ribbon, 0, 0.091, 0, 0.05, 0.103, 0.043);
  }
  ball(flower, p.light, 0, 0.862, 0.038, 0.063);
  return flower;
}

export function tome(parent: T.Group, p: Paint) {
  const book = group(parent);
  for (const s of [-1, 1]) {
    const side = group(book);
    side.rotation.z = s * 0.262;
    block(side, p.cloth, s * 0.458, 0, 0, 0.942, 0.099, 1.123);
    block(side, p.gold, s * 0.458, 0.044, 0, 0.958, 0.031, 1.141);
    block(side, p.wax, s * 0.439, 0.124, 0, 0.876, 0.15, 1.084);
    for (let i = 0; i < 8; i++) {
      const w = i % 3 === 0 ? 0.46 : 0.636;
      block(side, p.dark, s * 0.428, 0.201, i * 0.11 - 0.343, w, 0.008, 0.023);
    }
    star(side, p.brass, s * 0.445, 0.211, -0.461, 0.071, 4).rotation.x =
      -Math.PI / 2;
  }
  return book;
}

function blossom(root: T.Group, p: Paint) {
  const stem = group(root);
  lathe(
    stem,
    p.cloth,
    [
      [0.296, 0],
      [0.46, 0.127],
      [0.63, 0.55],
      [0.515, 0.833],
      [0.593, 0.846],
      [0.59, 0.927],
      [0.017, 0.93],
    ],
    26,
  );
  for (const h of [0.19, 0.873]) {
    ring(stem, p.gold, 0, h, 0, h > 0.6 ? 0.599 : 0.494, 0.039, true);
  }
  curve(
    stem,
    p.green,
    [
      [0, 0.83, 0],
      [-0.226, 1.436, 0],
      [0.161, 2.073, 0],
      [0, 2.952, 0],
    ],
    0.086,
  );
  for (const s of [-1, 1]) {
    const leaf = group(stem, s * 0.02, 1.712 + 0.281 * s, 0);
    leaf.rotation.z = s * 0.69;
    ball(leaf, p.cloth, s * 0.626, 0, 0, 0.833, 0.172, 0.325);
    curve(
      leaf,
      p.gold,
      [
        [0, 0, 0.092],
        [s * 0.72, 0, 0.312],
        [s * 1.382, 0, 0.127],
      ],
      0.019,
    );
  }
  bake(stem);
  const heart = group(root, 0, 2.941, 0);
  heart.rotation.x = 1.09;
  ball(heart, p.magic, 0, 0.159, 0, 0.412, 0.278, 0.412);
  const blossom = group(heart);
  const petalMaterial = new T.MeshStandardMaterial({
    color: 0xff617f,
    emissive: 0x841d4a,
  });
  for (let i = 0; i < 14; i++) {
    const petal = group(blossom);
    petal.rotation.y = (turn * i) / 14;
    const inner = i % 2 === 0;
    ball(
      petal,
      inner ? p.wax : petalMaterial,
      inner ? 0.57 : 0.702,
      inner ? 0.22 : 0,
      0,
      inner ? 0.401 : 0.574,
      0.127,
      0.294,
    ).rotation.z = inner ? 0.34 : -0.082;
    ball(petal, p.gold, 0.35, 0.318, 0, 0.055);
  }
  bake(blossom);
  return (time: number) => {
    const breath = Math.sin(time * 1.82);
    blossom.scale.set(
      0.885 + 0.103 * breath,
      1.1 - 0.44 * breath,
      0.885 + 0.103 * breath,
    );
    heart.rotation.z = time * 0.174;
    heart.rotation.x = 1.09 + Math.sin(time * 1.53) * 0.067;
  };
}

function spellbook(root: T.Group, p: Paint) {
  const book = tome(root, p);
  book.scale.setScalar(1.48);
  bake(book);
  const wand = group(root);
  bar(wand, p.wood, [-0.64, -0.205, 0], [0.766, 0.259, 0], 0.037);
  bar(wand, p.brass, [-0.64, -0.205, 0], [-0.228, -0.069, 0], 0.064);
  star(wand, p.magic, 0.766, 0.259, 0, 0.226);
  const script = group(root, 0, 3.396, -0.27);
  ring(script, p.gold, 0, 0, 0, 1.369, 0.018);
  for (let i = 0; i < 16; i++) {
    const a = (turn * i) / 16;
    star(
      script,
      i % 4 ? p.gold : p.magic,
      1.369 * Math.cos(a),
      1.369 * Math.sin(a),
      0,
      i % 4 ? 0.058 : 0.163,
      4,
    );
  }
  bake(script);
  return (time: number) => {
    book.position.y = 2.631 + 0.137 * Math.sin(time * 1.847);
    book.rotation.x = 0.866 + Math.sin(time) * 0.086;
    book.rotation.y = Math.sin(time * 0.61) * 0.311;
    wand.position.set(
      0.386 * Math.sin(time * 1.129),
      3.941 + 0.151 * Math.sin(time * 2.56),
      0.151,
    );
    wand.rotation.z = 0.613 * Math.sin(time * 1.26);
    script.rotation.z = -time * 0.167;
  };
}

function planets(root: T.Group, p: Paint) {
  const system = group(root, 0, 3.38, 0);
  ball(system, p.magic, 0, 0, 0, 0.376);
  const orbits = [0.694, 1.072, 1.54].map((r, i) => {
    const axis = group(system);
    axis.rotation.z = (i - 1) * 0.73;
    axis.rotation.x = i === 1 ? 0.159 : 0.479;
    ring(axis, p.gold, 0, 0, 0, r, 0.028);
    const path = group(axis);
    ball(path, [p.cloth, p.brass, p.midnight][i], r, 0, 0, 0.138 + 0.047 * i);
    if (i === 2) {
      ring(path, p.light, r, 0, 0, 0.358, 0.019, true, 28).rotation.x = 1.072;
    }
    return path;
  });
  return (time: number) => {
    for (const [i, path] of orbits.entries()) {
      path.rotation.z = i * 2.1 + time * (0.374 + (2 - i) * 0.478);
    }
  };
}

function whirlwind(root: T.Group, p: Paint) {
  const current = group(root, 0, 3.237, 0);
  for (let j = 0; j < 3; j++) {
    const spiral = group(current);
    spiral.rotation.y = (turn * j) / 3;
    const path = Array.from(
      { length: 36 },
      (_, i): [number, number, number] => {
        const t = i / 35;
        const r = 0.395 + t * 0.631;
        return [
          Math.sin(t * 7.7) * r,
          2.408 * t - 1.42,
          Math.cos(t * 7.7) * r * 0.68,
        ];
      },
    );
    curve(spiral, j === 1 ? p.magic : p.gold, path, 0.019, 56);
  }
  bake(current);
  const flock = [0, 1, 2].map((i) => {
    const route = group(root, 0, 3.191 + i * 0.511, 0);
    const bird = group(route);
    bird.scale.setScalar(0.792);
    bird.rotation.y = -Math.PI / 2;
    ball(bird, p.wax, 0, 0, 0, 0.338, 0.084, 0.116);
    cylinder(bird, p.gold, 0.358, 0, 0, 0.001, 0.073, 0.209, 5).rotation.z =
      -Math.PI / 2;
    const wings = [-1, 1].map((side) => {
      const wing = group(bird);
      wing.scale.z = side;
      for (let k = 0; k < 4; k++) {
        ball(
          wing,
          k % 2 ? p.magic : p.wax,
          -0.067 * k,
          0,
          0.297 - k * 0.032,
          0.081,
          0.039,
          0.343 - k * 0.048,
        ).rotation.y = -0.103 * k;
      }
      bake(wing);
      return wing;
    });
    return { route, wings };
  });
  return (time: number) => {
    current.rotation.y = -time * 1.108;
    for (const [i, { route, wings }] of flock.entries()) {
      const angle = i * 2.097 - time * 1.216;
      route.rotation.y = angle;
      route.position.x = 1.154 * Math.cos(angle);
      route.position.z = -0.652 * Math.sin(angle);
      route.position.y = 3.08 + i * 0.519 + 0.175 * Math.sin(time * 2.38 + i);
      wings.forEach(
        (wing, k) =>
          (wing.rotation.x = (k ? 1 : -1) * Math.sin(time * 7 + i) * 0.84),
      );
    }
  };
}

export function exhibit(root: T.Group, p: Paint) {
  const base = group(root, 0, 0, -10.76);
  const motion = [blossom, spellbook, planets, whirlwind][p.index](base, p);
  const halo = lightSprite(p.magic.color.getHex(), 3.27, 0.41);
  halo.position.set(0, 3.34, 0.25);
  base.add(halo);
  const dust = new T.BufferGeometry();
  const random = rng(413);
  const motes = new Float32Array(69 * 3);
  for (let i = 0; i < motes.length; i += 3) {
    motes[i] = (random() - 0.5) * 3.36;
    motes[i + 1] = 1.394 + random() * 3.569;
    motes[i + 2] = (random() - 0.5) * 1.639;
  }
  dust.setAttribute("position", new T.BufferAttribute(motes, 3));
  const sparks = new T.Points(
    dust,
    new T.PointsMaterial({
      map: starMap,
      size: 0.083,
      color: p.magic.color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  base.add(sparks);
  return (time: number) => {
    motion(time);
    halo.material.opacity = 0.41 + 0.099 * Math.sin(time * 2.37);
    sparks.scale.y = 1 + 0.047 * Math.sin(time * 1.392);
    sparks.rotation.y = 0.251 * Math.sin(time * 0.76);
  };
}
