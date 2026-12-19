import * as T from "three";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  lit,
  painting,
  panel,
  radial,
  ring,
  rng,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import { northDoor } from "./plan";

const hues = [0xff4274, 0xff9827, 0xf5df45, 0x33eacb, 0x9980ff];
const jewel = surface(0xffbf55, 0.51, 0.29);
const shine = lit(0xffde81, 1.77);
const ink = surface(0x291733);
const cotton = lit(0xfff6e2, 1.3);
const rose = surface(0xfc696c);
const stalk = surface(0x309875);
const blade = surface(0x93d86c);
const wood = surface(0x76343a);
const midnight = surface(0x252854);
const wing = surface(0xfff9f0);
wing.emissive.setHex(0x99ccff);
wing.transparent = true;
wing.opacity = 0.76;
wing.depthWrite = false;

function mural() {
  const map = painting(1536, 768, (ctx) => {
    const tint = ctx.createLinearGradient(0, 0, 0, 768);
    tint.addColorStop(0, "#14184d");
    tint.addColorStop(0.52, "#47409b");
    tint.addColorStop(1, "#e98795");
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 1536, 768);
    const rand = rng(732);
    for (let i = 0; i < 190; i++) {
      const x = rand() * 1536;
      const y = rand() * 633;
      const r = rand() ** 3 * 5 + 0.9;
      ctx.fillStyle = i % 3 ? "#ffeda1" : "#e7ebff";
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.68, r, 0, 0, turn);
      ctx.fill();
    }
    for (const [i, tone] of ["#795693", "#384076", "#1a355c"].entries()) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.moveTo(0, 768);
      for (let x = 0; x <= 1536; x += 8) {
        ctx.lineTo(
          x,
          541 +
            54 * i +
            49 * Math.sin(x * 0.011 + i * 2) +
            28 * Math.cos(x * 0.021),
        );
      }
      ctx.lineTo(1536, 768);
      ctx.fill();
    }
  });
  return new T.MeshBasicMaterial({ map });
}

function greenhouse(fixed: T.Group) {
  const sky = mural();
  block(fixed, midnight, 0, -0.13, 0, 12.4, 0.26, 13.3);
  block(fixed, midnight, 0, 6.45, 0, 12.4, 0.27, 13.6);
  panel(fixed, sky, 0, 3.15, -6.5, 12.39, 6.3);
  for (const s of [-1, 1]) {
    panel(fixed, sky, 6.15 * s, 3.15, 0, 13.26, 6.3).rotation.y =
      (-s * Math.PI) / 2;
    block(fixed, midnight, s * 3.97, 3.15, 6.45, 4.35, 6.3, 0.26);
    for (const z of [-6.31, -3.15, 0, 3.15, 6.31]) {
      cylinder(fixed, wood, s * 5.99, 3.15, z, 0.159, 0.184, 6.32, 10);
      for (const y of [0.42, 1.05, 5.51, 6.04]) {
        cylinder(fixed, jewel, s * 5.99, y, z, 0.232, 0.232, 0.113, 10);
      }
    }
    for (const y of [0.63, 5.76]) {
      block(fixed, wood, 6.01 * s, y, 0, 0.33, 0.22, 13.1);
      block(fixed, jewel, 5.93 * s, y + 0.16, 0, 0.16, 0.064, 13.1);
    }
    for (let i = 0; i < 9; i++) {
      const z = 5.77 - i * 1.24;
      const y = 5.27 - 0.8 * Math.sin(i * 1.73 + s);
      bar(fixed, jewel, [s * 5.43, 6.29, z], [s * 5.43, y, z], 0.014);
      star(fixed, shine, s * 5.43, y, z, 0.15 + 0.087 * (i % 3), 5);
    }
  }
  block(fixed, wood, 0, 0.16, -4.32, 11.76, 0.33, 3.57);
  block(fixed, jewel, 0, 0.31, -2.61, 11.82, 0.078, 0.21);
  const grass = surface(0x155758);
  const rand = rng(1340);
  for (let i = 0; i < 95; i++) {
    const x = rand() * 11.12 - 5.56;
    const z = -3.07 - rand() * 2.68;
    ball(
      fixed,
      i % 4 ? grass : stalk,
      x,
      0.44,
      z,
      0.46,
      0.37 + rand() * 0.32,
      0.46,
    );
  }
  for (const r of [2.4, 2.52, 3.11]) {
    ring(fixed, jewel, 0, 0.025, 1.36, r, 0.028, true);
  }
  for (let i = 0; i < 16; i++) {
    const a = (turn * i) / 16;
    star(
      fixed,
      shine,
      2.81 * Math.cos(a),
      0.032,
      1.36 + 2.81 * Math.sin(a),
      0.16,
      4,
    ).rotation.x = -Math.PI / 2;
  }
}

function firefly(parent: T.Group, index: number) {
  const bug = group(parent);
  const face = group(bug);
  const tint = surface(hues[index]);
  tint.emissive.setHex(hues[index]).multiplyScalar(0.46);
  const light = lit(hues[index], 1.53);
  ball(face, tint, 0, 0.07, 0, 0.447, 0.394, 0.39);
  ball(face, light, 0, -0.313, -0.08, 0.29, 0.27, 0.29);
  ring(face, jewel, 0, -0.197, 0, 0.272, 0.037, true, 22);
  const wings = [];
  for (const s of [-1, 1]) {
    const flap = group(bug, s * 0.18, 0.05, -0.13);
    ball(flap, wing, s * 0.368, 0.23, 0, 0.191, 0.47, 0.075).rotation.z =
      -s * 0.82;
    ball(flap, wing, s * 0.352, -0.123, 0, 0.265, 0.143, 0.065).rotation.z =
      -s * 0.32;
    wings.push(flap);
    ball(face, ink, s * 0.166, 0.097, 0.357, 0.055, 0.082, 0.047);
    ball(face, cotton, s * 0.161, 0.122, 0.397, 0.019);
    ball(face, rose, s * 0.254, -0.005, 0.32, 0.075, 0.044, 0.026);
    bar(face, ink, [s * 0.112, 0.367, 0], [s * 0.248, 0.589, 0], 0.017);
    ball(face, shine, s * 0.248, 0.6, 0, 0.069);
    bar(face, ink, [0, -0.055, 0.375], [s * 0.071, -0.013, 0.381], 0.016);
  }
  bake(face);
  const aura = panel(bug, radial(hues[index], 0.52), 0, 0, -0.42, 2.43, 2.43);
  const stem = group(parent);
  cylinder(stem, stalk, 0, 0.87, 0, 0.055, 0.078, 1.48, 9);
  for (const s of [-1, 1]) {
    ball(stem, blade, 0.26 * s, 1.03, 0, 0.36, 0.142, 0.149).rotation.z =
      s * 0.47;
  }
  bake(stem);
  const blossom = group(parent);
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 8;
    ball(
      blossom,
      tint,
      0.404 * Math.sin(a),
      0.404 * Math.cos(a),
      0,
      0.211,
      0.363,
      0.165,
    ).rotation.z = -a;
  }
  ball(blossom, shine, 0, 0, 0.084, 0.272, 0.272, 0.238);
  star(blossom, cotton, 0, 0, 0.327, 0.162, 5);
  bake(blossom);
  return { bug, blossom, stem, wings, aura, at: -1 };
}

export function* playhouse() {
  const root = new T.Group();
  root.position.set(0, 14, northDoor - 48);
  root.name = "Сад светлячков";
  const fixed = group(root);
  greenhouse(fixed);
  yield;
  bake(fixed);
  yield;
  const rainbow = group(root);
  for (const [i, hue] of hues.entries()) {
    const arc = new T.Mesh(
      new T.TorusGeometry(4.85 - i * 0.286, 0.154, 8, 64, Math.PI),
      lit(hue, 1.52),
    );
    rainbow.add(arc);
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      ball(
        rainbow,
        cotton,
        side * (3.25 + j * 0.49),
        Math.sin(j) * 0.27,
        0.18,
        0.64,
        0.53,
        0.42,
      );
    }
  }
  bake(rainbow);
  rainbow.position.set(0, 0.96, -5.75);
  const flowers: ReturnType<typeof firefly>[] = [];
  for (let i = 0; i < hues.length; i++) {
    yield;
    flowers.push(firefly(root, i));
  }
  let count = 0;
  let clock = 0;
  let finale = -1;
  let round = 0;
  const point = new T.Vector3();
  function update(time: number) {
    clock = time;
    const glow =
      finale < 0 ? 0 : T.MathUtils.smootherstep(time - finale, 0.42, 1.44);
    rainbow.visible = glow > 0;
    rainbow.scale.y = Math.max(0.001, glow);
    for (const [i, actor] of flowers.entries()) {
      const { bug, wings, blossom, stem } = actor;
      const phase = time * 1.82 + 2.24 * i + round * 3.65;
      const x = (i - 2) * 1.97;
      const z = -4.46 + Math.abs(i - 2) * 0.328;
      const age = time - actor.at;
      const litUp = actor.at < 0 ? 0 : T.MathUtils.smoothstep(age, 0.19, 0.85);
      const bob = Math.cos(phase) * 0.237;
      const hover = 3.31 + (i % 2 === 0 ? -0.19 : 0.31) + bob;
      bug.position.set(
        x + Math.sin(phase * 0.66) * 0.33,
        T.MathUtils.lerp(hover, 1.68, litUp),
        z + 0.04,
      );
      bug.rotation.z = 0.126 * Math.sin(phase);
      bug.scale.setScalar(Math.max(0.001, 1 - litUp));
      bug.visible = litUp < 0.999;
      actor.aura.material.opacity = 0.44 + 0.21 * Math.sin(phase);
      for (const [j, wing] of wings.entries()) {
        wing.rotation.y = (j ? 1 : -1) * Math.sin(time * 22 + i) * 0.84;
      }
      stem.position.set(x, 0, z);
      blossom.position.set(x, 1.696 + bob * 0.34, z);
      blossom.rotation.z = 0.13 * Math.sin(phase);
      blossom.scale.setScalar(
        0.168 + litUp * (0.832 + 0.086 * Math.sin(age * 5)),
      );
    }
  }

  function catchLight(
    position: T.Vector3,
    camera: T.PerspectiveCamera,
    x?: number,
    y?: number,
  ) {
    if (count === flowers.length) {
      if (clock - finale < 1.46) {
        return;
      }
      for (const actor of flowers) {
        actor.at = -1;
      }
      count = 0;
      round++;
      finale = -1;
      return { restart: true };
    }
    let choice = -1;
    let nearest = Infinity;
    for (const [i, actor] of flowers.entries()) {
      if (actor.at >= 0) {
        continue;
      }
      actor.bug.getWorldPosition(point);
      let gap = Math.abs(point.x - position.x);
      if (x !== undefined && y !== undefined) {
        point.project(camera);
        gap = Math.hypot(
          ((point.x + 1) * innerWidth) / 2 - x,
          ((1 - point.y) * innerHeight) / 2 - y,
        );
      }
      if (gap < nearest) {
        nearest = gap;
        choice = i;
      }
    }
    const actor = flowers[choice];
    actor.at = clock;
    count++;
    if (count === flowers.length) {
      finale = clock;
    }
    return {
      restart: false,
      at: actor.bug.getWorldPosition(new T.Vector3()),
      count,
    };
  }
  return {
    root,
    update,
    catchLight,
    get count() {
      return count;
    },
  };
}
