import * as T from "three";
import { randomSequence, shadow, tau, vec } from "../art";
import type { Season } from "../calendar";
import { Parts } from "../character/model";
import { Puppet } from "../people/rig";
import { distance, onLake, onPier, type Point } from "../land";

const fur = 0xf9f1e4;
const eye = 0x291e34;
const tail = 0xfff9ed;
type Ground = (x: number, z: number, margin: number) => boolean;

const coatColors: Record<Season, number> = {
  autumn: 0x918989,
  winter: fur,
  spring: 0xa39ea1,
  summer: 0x79767b,
};

// Colour the guard hairs in the bind pose, leaving the chin, tail, bib and
// ear lining alone. Reuse the rig when the date changes, even mid-jump.
function hareCoat(geometry: T.BufferGeometry, seed: number) {
  const colors = geometry.getAttribute("color");
  const positions = geometry.getAttribute("position");
  const shade = new T.Color();
  const cream = new T.Color(0xe4d9d2);
  const patches: { i: number; light: number; pale: number }[] = [];
  for (let i = 0; i < colors.count; i++) {
    if (shade.fromBufferAttribute(colors, i).getHex() !== fur) {
      continue;
    }
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const belly = 1 - T.MathUtils.smoothstep(y, 0.04, 0.19);
    const chin =
      T.MathUtils.smoothstep(-z, 0.16, 0.25) *
      (1 - T.MathUtils.smoothstep(y, 0.27, 0.35));
    const ridge =
      T.MathUtils.smoothstep(y, 0.27, 0.47) *
      (1 - T.MathUtils.smoothstep(Math.abs(x), 0.02, 0.13));
    const flecks = Math.sin(x * 151 + z * 85 + seed) * Math.sin(y * 103);
    patches.push({
      i,
      light: 1 + 0.14 * flecks - 0.34 * ridge,
      pale: 0.54 * Math.max(belly, chin),
    });
  }
  return (season: Season) => {
    for (const { i, light, pale } of patches) {
      shade.setHex(coatColors[season]);
      if (season !== "winter") {
        shade.multiplyScalar(light).lerp(cream, pale);
      }
      colors.setXYZ(i, shade.r, shade.g, shade.b);
    }
    colors.needsUpdate = true;
  };
}

function hareModel(seed: number) {
  const rig = new Puppet();
  const body = rig.joint(null, [0, 0.22, 0]);
  const head = rig.joint(body, [0, 0.138, -0.175]);
  const nose = rig.joint(head, [0, -0.024, -0.141]);
  const parts = new Parts();
  parts.oval([0, 0, 0.031], [0.144, 0.178, 0.207], fur, "satin", 0, 12);
  parts.oval([0, 0.048, 0.231], [0.087, 0.098, 0.078], tail, "satin", 0, 9);
  parts.oval(
    [0, 0.127, -0.071],
    [0.124, 0.144, 0.102],
    0xfff9f0,
    "satin",
    0,
    9,
  );
  rig.dress(body, parts);
  parts.oval([0, 0, 0], [0.146, 0.135, 0.141], fur);
  for (const s of [-1, 1]) {
    parts.oval(
      [s * 0.047, -0.041, -0.109],
      [0.059, 0.042, 0.045],
      tail,
      "satin",
      0,
      9,
    );
    for (const tilt of [-1, 1]) {
      parts.cord(
        [
          [s * 0.061, -0.035, -0.146],
          [s * 0.109, -0.035 + tilt * 0.007, -0.153],
          [s * 0.168, -0.043 + tilt * 0.021, -0.157],
        ],
        [0.0023, 0.0014, 0.00055],
        tail,
        "satin",
        3,
        3,
      );
    }
    parts.oval(
      [s * 0.095, 0.018, -0.098],
      [0.031, 0.038, 0.021],
      eye,
      "gloss",
      0,
      10,
    );
    parts.oval(
      [s * 0.101, 0.032, -0.116],
      [0.009, 0.009, 0.007],
      0xffffff,
      "satin",
      0,
      7,
    );
    parts.oval(
      [s * 0.109, -0.021, -0.087],
      [0.024, 0.011, 0.011],
      0xffb7ac,
      "satin",
      0,
      7,
    );
  }
  rig.dress(head, parts);
  parts.oval([0, 0, 0], [0.023, 0.014, 0.016], 0x8e4951, "satin", 0, 9);
  rig.dress(nose, parts);
  const legs = [-1, 1].map((s) => {
    const ear = rig.joint(head, [0.049 * s, 0.076, 0.023]);
    const front = rig.joint(body, [s * 0.068, 0.019, -0.097]);
    const hind = rig.joint(body, [s * 0.086, -0.023, 0.072]);
    parts.oval([0, 0.131, 0], [0.053, 0.152, 0.036], fur, "satin", 0, 10);
    parts.oval(
      [0, 0.134, -0.019],
      [0.034, 0.117, 0.021],
      0xf69b91,
      "satin",
      0,
      9,
    );
    parts.oval([0, 0.242, 0], [0.037, 0.05, 0.025], 0x68576a, "satin", 0, 8);
    rig.dress(ear, parts);
    parts.oval([0, -0.114, 0], [0.045, 0.103, 0.041], fur, "satin", 0, 8);
    parts.oval([0, -0.205, -0.019], [0.046, 0.039, 0.068], tail, "satin", 0, 8);
    rig.dress(front, parts);
    parts.oval([0, -0.034, 0], [0.084, 0.143, 0.137], fur, "satin", 0, 9);
    parts.oval([0, -0.171, -0.028], [0.057, 0.035, 0.115], fur, "satin", 0, 8);
    rig.dress(hind, parts);
    return { s, ear, front, hind };
  });
  const actor = rig.finish(rig.geometry());
  const setSeason = hareCoat(actor.geometry, seed);
  return { actor, head, body, nose, legs, setSeason };
}

function hare(
  scene: T.Group,
  x: number,
  z: number,
  seed: number,
  clear: Ground,
) {
  const rand = randomSequence(seed);
  const { actor, head, body, nose, legs, setSeason } = hareModel(seed);
  const print = shadow(0.95, 0.89, 0.94);
  const base = new T.Group();
  scene.add(base);
  base.add(actor, print);
  base.position.set(x, 0, z);
  print.position.y = 0.016;
  base.scale.setScalar(0.91 + rand() * 0.32);
  function dryGround(point: Point) {
    if (onLake(point) || onPier(point) || !clear(point.x, point.z, 0.42)) {
      return false;
    }
    // Reserve half a stride between the tested points and the flower beds.
    const bank = Math.hypot((point.x - 30) / 18, (point.z - 42) / 14);
    const nearFlowers =
      Math.abs(point.x + 24) < 4.85 && Math.abs(point.z - 42) < 5.75;
    return bank > 1 && !nearFlowers;
  }
  const home = vec(x, 0, z);
  for (let i = 0; i < 20 && !dryGround(home); i++) {
    home.set(
      x + Math.sin(i * 1.1) * i * 0.16,
      0,
      z + Math.cos(i * 1.1) * i * 0.16,
    );
  }
  base.position.copy(home);
  const from = home.clone();
  const to = home.clone();
  let elapsed = 0;
  let delay = 1.2 + rand() * 3.2;
  let jump = false;
  let yaw = rand() * tau;
  const phase = rand() * tau;

  function choose(hero: Point, alert: boolean) {
    const returnHome = distance(base.position, home) > 5.7;
    const heading = alert
      ? Math.atan2(base.position.x - hero.x, base.position.z - hero.z)
      : returnHome
        ? Math.atan2(home.x - base.position.x, home.z - base.position.z)
        : rand() * tau;
    for (let i = 0; i < 7; i++) {
      const a = heading + (rand() - 0.5) * (0.81 + i * 0.51);
      const step = alert ? 1.64 : 0.76 + rand() * 0.57;
      from.copy(base.position);
      to.set(from.x + step * Math.sin(a), 0, from.z + step * Math.cos(a));
      const midX = (from.x + to.x) / 2;
      const midZ = (from.z + to.z) / 2;
      if (to.z < 22 || distance(to, home) > 9.7 || distance(to, hero) < 1.17) {
        continue;
      }
      if (dryGround(to) && dryGround({ x: midX, z: midZ })) {
        yaw = a + Math.PI;
        jump = true;
        elapsed = 0;
        return;
      }
    }
    delay = 0.25;
  }

  function update(time: number, dt: number, hero: T.Vector3) {
    const gap = hero.distanceTo(base.position);
    base.visible = gap < 37;
    if (!base.visible) {
      return;
    }
    actor.castShadow = gap < 17;
    const alert = gap < 3.42;
    if (!jump) {
      delay -= dt;
      if (delay <= 0 || (alert && delay > 0.25)) {
        choose(hero, alert);
      }
    }
    let arch = 0;
    let swing = 0;
    if (jump) {
      elapsed += dt;
      const t = Math.min(1, elapsed / 0.409);
      base.position.lerpVectors(from, to, t);
      arch = 4 * t * (1 - t);
      swing = arch * (1 - 2 * t);
      if (t >= 1) {
        jump = false;
        delay = alert ? 0.098 : rand() < 0.51 ? 0.093 : 1.55 + rand() * 3.37;
      }
    }
    const turn = yaw - base.rotation.y;
    base.rotation.y +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 17.72));
    const now = time + phase;
    print.material.opacity = 0.88 - 0.58 * arch;
    const peek = 0.5 + 0.5 * Math.sin(now * 1.6);
    head.rotation.set(
      0.159 * Math.sin(now * 2.35) - 0.25 * peek,
      0.337 * Math.sin(now * 1.84),
      0.077 * Math.cos(now * 3.2),
    );
    nose.position.y = -0.024 + 0.007 * Math.sin(now * 22);
    body.rotation.x = 0.821 * swing;
    body.position.y = 0.221 + 0.317 * arch + Math.sin(now * 3.496) * 0.008;
    for (const { s, ear, front, hind } of legs) {
      ear.rotation.z = -s * 0.248 + 0.092 * Math.cos(now * 4.2 + s);
      ear.rotation.x =
        0.197 +
        0.874 * arch +
        Math.max(0, Math.sin(now * 3.1 + s)) ** 15 * 0.354;
      front.rotation.x = 0.884 * arch;
      hind.rotation.x = -1.047 * arch;
    }
  }
  return { update, setSeason };
}

function owl() {
  const rig = new Puppet();
  const body = rig.joint(null, [0, 0, 0]);
  const head = rig.joint(body, [0, 0.055, -0.219]);
  const parts = new Parts();
  parts.oval([0, 0, 0], [0.149, 0.145, 0.313], 0xe9ddd2, "satin", 0, 10);
  parts.oval(
    [0, -0.041, 0.302],
    [0.162, 0.052, 0.198],
    0x8d808b,
    "satin",
    0,
    9,
  );
  rig.dress(body, parts);
  parts.oval([0, 0, 0], [0.159, 0.141, 0.152], tail, "satin", 0, 11);
  for (const side of [-1, 1]) {
    parts.oval(
      [side * 0.063, 0.01, -0.13],
      [0.04, 0.041, 0.024],
      0xe7a542,
      "satin",
      0,
      8,
    );
    parts.oval(
      [side * 0.063, 0.01, -0.146],
      [0.018, 0.022, 0.014],
      eye,
      "gloss",
      0,
      7,
    );
  }
  parts.oval(
    [0, -0.04, -0.143],
    [0.017, 0.039, 0.021],
    0x41303c,
    "satin",
    0,
    7,
  );
  rig.dress(head, parts);
  const wings = [-1, 1].map((s) => {
    const shoulder = rig.joint(body, [0.072 * s, 0.053, -0.058]);
    const tip = rig.joint(shoulder, [s * 0.357, 0, 0.032]);
    parts.oval(
      [s * 0.207, 0, 0.062],
      [0.262, 0.066, 0.206],
      fur,
      "satin",
      0,
      9,
    );
    rig.dress(shoulder, parts);
    for (let j = 0; j < 9; j++) {
      const u = j / 8;
      const reach = 0.217 + 0.093 * Math.cos(u * 2.74);
      const a = 0.135 + u * 1.31;
      const offset = 0.081 * Math.sin(u * 2.95);
      const hinge = reach * Math.cos(a);
      const sweep = 0.07 + reach * Math.sin(a);
      parts
        .oval(
          [0, 0, 0],
          [reach, 0.022, 0.052],
          j % 4 === 0 ? 0xab9bad : fur,
          "satin",
          0,
          7,
        )
        .rotateY(-a * s)
        .translate(s * (hinge + offset), 0.005 * j, sweep - 0.122);
      parts
        .oval([0, 0, 0], [reach * 0.15, 0.019, 0.046], 0x736577, "satin", 0, 6)
        .rotateY(-a * s)
        .translate(
          s * (hinge * 1.74 + offset),
          0.005 * j,
          0.74 * sweep + sweep - 0.175,
        );
    }
    rig.dress(tip, parts);
    return { s, shoulder, tip };
  });
  const mesh = rig.finish(rig.geometry());
  return { mesh, head, wings };
}

function patrol(scene: T.Group, path: T.CatmullRomCurve3, index: number) {
  const { mesh, head, wings } = owl();
  scene.add(mesh);
  mesh.rotation.order = "YXZ";
  const tangent = vec();
  const offset = index === 0 ? 0 : 1.49 * index * (index % 2 ? -1 : 1);
  const speed = 9.76 / path.getLength();
  return (time: number, hero: T.Vector3) => {
    const u = (1 + time * speed - index * 0.0086) % 1;
    const a = path.getTangentAt(u, tangent);
    const beat = 9.31 * time + index * 2.62;
    const glide =
      0.17 +
      0.83 *
        T.MathUtils.smoothstep(Math.sin(u * 24.7 + index * 0.36), -0.43, 0.56);
    const pos = path.getPointAt(u, mesh.position);
    pos.x += offset * a.z;
    pos.z -= offset * a.x;
    pos.y += index * 0.69 + 0.071 * Math.sin(beat - 1.339) * glide;
    mesh.visible = pos.distanceToSquared(hero) < 93 * 93;
    mesh.castShadow = pos.distanceToSquared(hero) < 25 * 25;
    if (!mesh.visible) {
      return;
    }
    mesh.rotation.set(
      Math.asin(a.y),
      Math.atan2(-a.x, -a.z),
      0.274 * Math.cos(u * 31.416),
    );
    head.rotation.y = 0.142 * Math.sin(0.928 * time + index);
    for (const { s, shoulder, tip } of wings) {
      shoulder.rotation.z = s * (0.175 + glide * 0.514 * Math.sin(beat));
      tip.rotation.z = s * (glide * 0.469 * Math.sin(beat - 1.07) - 0.229);
    }
  };
}

export function wildlife(root: T.Group, clear: Ground) {
  const colony = new T.Group();
  colony.name = "Зайцы и полярные совы";
  root.add(colony);
  const hares = [
    [-13.84, 37.12],
    [-14.14, 39.98],
    [7.95, 35.6],
    [5.3, 25.9],
    [-1.81, 54.1],
    [12.35, 50.43],
    [-29.87, 29.3],
  ].map(([x, z], i) => hare(colony, x, z, 730 + i * 551, clear));
  const path = new T.CatmullRomCurve3(
    [
      vec(-22, 16.4, 28),
      vec(-6.43, 12.85, 18.33),
      vec(-3.2, 8.2, 5.21),
      vec(5.42, 9.3, 2.4),
      vec(6.56, 14.4, 16.63),
      vec(18.86, 14.1, 27.54),
      vec(31.87, 5.26, 36.73),
      vec(27.54, 3.98, 44.88),
      vec(8.82, 5.77, 42.71),
      vec(-8.57, 3.94, 36.33),
      vec(-17.88, 6.53, 39.78),
      vec(-23.66, 11.87, 47.91),
      vec(-38.17, 13.86, 37.34),
    ],
    true,
  );
  const owls = [0, 1, 2].map((i) => patrol(colony, path, i));
  function setSeason(season: Season) {
    for (const animal of hares) {
      animal.setSeason(season);
    }
  }
  function update(time: number, dt: number, hero: T.Vector3) {
    for (const animal of hares) {
      animal.update(time, dt, hero);
    }
    for (const fly of owls) {
      fly(time, hero);
    }
  }
  return Object.assign(update, { setSeason });
}
