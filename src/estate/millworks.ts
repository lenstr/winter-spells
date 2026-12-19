import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  candle,
  cherry,
  cube,
  gold,
  mist,
  paint,
  plane,
  pebble,
  randomSequence,
  ring,
  rod,
  standard,
  star,
  starMap,
  tau,
  timber,
  vec,
} from "../art";

function millstoneMaterial() {
  const random = randomSequence(4451);
  const texture = paint(256, (ctx) => {
    ctx.fillStyle = "#bdb6b2";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18500; i++) {
      const size = 1.1 + random() ** 3 * 3.2;
      ctx.fillStyle = random() > 0.49 ? "#553f5359" : "#f4e3bf60";
      ctx.fillRect(random() * 256, random() * 256, size, size);
    }
  });
  return new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.09,
  });
}

const granite = millstoneMaterial();
const indigo = standard(0x203050, 0.39, 0.17);
const spindle = -1.89;
const drum = new T.CylinderGeometry(1, 1, 1, 36);

function millstones(room: T.Group, set: Scenery) {
  contact(set, 0, spindle, 1.26);
  set.put(drum, bronze, 0, 0.064, spindle, 1, 0.128, 1);
  set.put(drum, indigo, 0, 0.34, spindle, 0.91, 0.44, 0.91);
  set.put(drum, gold, 0, 0.53, spindle, 0.935, 0.084, 0.935);
  set.put(drum, granite, 0, 0.71, spindle, 0.91, 0.28, 0.91);
  const runner = new T.Group();
  runner.position.z = spindle;
  const stone = new Scenery();
  stone.put(drum, granite, 0, 0.99, 0, 0.895, 0.264, 0.895);
  stone.put(drum, bronze, 0, 0.975, 0, 0.91, 0.14, 0.91);
  stone.put(drum, gold, 0, 1.046, 0, 0.921, 0.028, 0.921);
  stone.put(rod, bronze, 0, 1.25, 0, 0.145, 0.36, 0.145);
  for (let j = 0; j < 20; j++) {
    stone.frame.makeRotationY((j * tau) / 20);
    stone.put(rod, gold, 0, 0.98, 0.916, 0.039, 0.036, 0.039, Math.PI / 2);
    stone.put(cube, bronze, 0, 1.119, 0.53, 0.02, 0.01, 0.654, 0, 0.4);
  }
  stone.bake(runner);
  room.add(runner);
  return runner;
}

const pitch = 0.055;
const brass = standard(0xe29844, 0.32, 0.55);
const oak = standard(0x9b4e29);
const wheat = standard(0xffc15c);
const canvas = standard(0xe4c398);
const shade = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.94,
  depthWrite: false,
  color: 0x190f21,
  map: mist,
});

function contact(set: Scenery, x: number, z: number, radius: number) {
  set.put(
    plane,
    shade,
    x,
    0.006,
    z,
    radius * 2.8,
    radius * 2.8,
    1,
    -Math.PI / 2,
  );
}

function gear(teeth: number, spokes: number) {
  const pitchRadius = pitch * teeth;
  const inner = pitchRadius - 0.211;
  const shape = new T.Shape();
  for (let i = 0; i < teeth; i++) {
    for (const step of [-0.5, -0.26, -0.15, 0.15, 0.26]) {
      const angle = ((i + step) * tau) / teeth;
      const radius = pitchRadius + (Math.abs(step) < 0.2 ? 0.06 : -0.092);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0 && step === -0.5) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }
  }
  shape.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, inner, 0, tau, true);
  shape.holes.push(hole);
  const rim = new T.ExtrudeGeometry(shape, {
    depth: 0.125,
    bevelThickness: 0.017,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: 24,
  }).translate(0, 0, -0.0625);

  const wheel = new T.Group();
  const set = new Scenery();
  set.put(rim, brass, 0, 0, 0);
  set.put(ring, gold, 0, 0, 0.078, inner + 0.019);
  set.put(ring, bronze, 0, 0, 0.083, inner + 0.1);
  const hub = pitchRadius * 0.32;
  set.put(drum, bronze, 0, 0, 0, hub, 0.29, hub, Math.PI / 2);
  set.put(drum, indigo, 0, 0, 0.145, hub * 0.9, 0.055, hub * 0.9, Math.PI / 2);
  set.put(ring, gold, 0, 0, 0.175, hub * 0.91);
  set.put(star, candle, 0, 0, 0.18, hub * 0.78);
  for (let j = 0; j < spokes; j++) {
    set.frame.makeRotationZ((tau * j) / spokes);
    set.put(block, oak, inner / 2, 0, 0, inner + 0.06, 0.095, 0.11);
    set.put(cube, gold, inner / 2, 0, 0.062, inner + 0.06, 0.04, 0.021);
    set.put(pebble, gold, inner + 0.055, 0, 0.092, 0.035);
  }
  set.bake(wheel);
  return wheel;
}

function transmission(room: T.Group, set: Scenery, runner: T.Group) {
  const drive = gear(20, 10);
  const pinion = gear(10, 5);
  const offset = Math.PI / 5;
  const height = 2.49;
  const z = spindle - pitch * 10;
  drive.position.set(0, height, z);
  room.add(drive);
  const cogs = [pinion, pinion.clone()];
  for (const [j, wheel] of cogs.entries()) {
    const x = (2 * j - 1) * 30 * pitch * Math.cos(offset);
    const y = height + 30 * pitch * Math.sin(offset);
    wheel.position.set(x, y, z);
    room.add(wheel);
    set.beam(vec(0, height, -2.91), vec(x, y, -2.74), 0.139, timber);
    set.put(rod, bronze, x, y, -2.6, 0.101, 0.5, 0.101, Math.PI / 2);
  }
  set.put(block, timber, 0, 2.14, -2.956, 0.42, 4.31, 0.29);
  set.put(rod, bronze, 0, height, -2.72, 0.158, 0.61, 0.158, Math.PI / 2);

  const crown = pinion.clone();
  crown.position.set(0, height - 20 * pitch, 0);
  crown.rotation.x = -Math.PI / 2;
  runner.add(crown);
  return (angle: number) => {
    // All three small gears have half as many teeth as the driving wheel.
    drive.rotation.z = angle;
    for (const wheel of cogs) {
      wheel.rotation.z = Math.PI / 10 - angle * 2;
    }
    runner.rotation.y = -angle * 2;
  };
}

function hopper(set: Scenery) {
  const chute = new T.CylinderGeometry(0.58, 0.143, 0.564, 4);
  chute.rotateY(Math.PI / 4);
  set.put(chute, oak, -1.27, 1.736, -1.63);
  set.put(block, timber, -1.27, 2.025, -1.63, 0.923, 0.101, 0.923);
  set.put(pebble, wheat, -1.27, 2.08, -1.63, 0.405, 0.096, 0.377);
  set.put(block, oak, -1.02, 1.32, -1.63, 0.785, 0.14, 0.29, 0, 0, -0.36);
  for (const z of [-1.98, -1.28]) {
    set.put(block, timber, -1.52, 1, z, 0.121, 2.08, 0.13);
    set.put(block, gold, -1.52, 1.86, z, 0.14, 0.067, 0.15);
  }
}

function stores(set: Scenery) {
  const sack = new T.LatheGeometry(
    [
      [0, 0],
      [0.26, 0],
      [0.343, 0.12],
      [0.356, 0.43],
      [0.313, 0.6],
      [0.139, 0.718],
      [0.121, 0.77],
      [0.201, 0.911],
      [0, 0.86],
    ].map(([r, y]) => new T.Vector2(r, y)),
    48,
  );
  const vertices = sack.getAttribute("position");
  for (let j = 0; j < vertices.count; j++) {
    const x = vertices.getX(j);
    const y = vertices.getY(j);
    const z = vertices.getZ(j);
    const a = Math.atan2(x, z);
    const fold = 1 + (0.034 + 0.163 * y ** 5) * Math.sin(9 * a + y);
    const ripple = 0.025 * y ** 3 * Math.cos(7 * a);
    vertices.setXYZ(j, x * fold, y + ripple, z * fold);
  }
  sack.computeVertexNormals();
  for (const [x, z, scale] of [
    [-2.27, -0.52, 1.11],
    [-2.38, 0.14, 0.83],
    [-1.25, -0.83, 0.94],
    [1.32, -1.25, 1.2],
    [1.86, -1.69, 0.99],
  ]) {
    contact(set, x, z, scale * 0.47);
    set.put(sack, canvas, x, 0, z, scale);
    set.put(
      rod,
      cherry,
      x,
      scale * 0.757,
      z,
      scale * 0.153,
      0.05,
      scale * 0.153,
    );
    set.put(star, brass, x, 0.414 * scale, z + 0.356 * scale, scale * 0.126);
  }

  const x = 2.34;
  contact(set, x, -0.45, 0.6);
  set.put(drum, oak, x, 0.43, -0.45, 0.431, 0.84, 0.431);
  for (let j = 0; j < 20; j++) {
    const a = (j * tau) / 20;
    set.put(
      cube,
      timber,
      x + Math.sin(a) * 0.431,
      0.43,
      -0.45 + Math.cos(a) * 0.431,
      0.017,
      0.84,
      0.016,
      0,
      a,
    );
  }
  for (const y of [0.12, 0.76, 0.85]) {
    set.put(drum, bronze, x, y, -0.45, 0.456, 0.052, 0.456);
  }
  const random = randomSequence(1302);
  for (let i = 0; i < 32; i++) {
    const tilt = random() - 0.5;
    const dx = x + (random() - 0.5) * 0.51;
    const dz = -0.45 + (random() - 0.5) * 0.44;
    const top = 1.31 + random() * 0.52;
    const start = vec(dx, 0.81, dz);
    const end = vec(dx - tilt * 0.65, top, dz);
    set.beam(start, end, 0.012, brass);
    for (let j = 0; j < 5; j++) {
      const p = end.clone().lerp(start, j * 0.054);
      set.put(
        pebble,
        wheat,
        p.x,
        p.y,
        p.z,
        0.028,
        0.07,
        0.038,
        0,
        0,
        tilt + (j % 2 ? 0.45 : -0.45),
      );
    }
  }
}

function flourDust(room: T.Group) {
  const points = new Float32Array(96 * 3);
  const random = randomSequence(64);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = random() * 4 - 2;
    points[i + 1] = random() * 3.63 + 0.36;
    points[i + 2] = random() * 1.8 - 1.81;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(points, 3));
  const flecks = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: starMap,
      color: 0xffdc79,
      size: 0.062,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  room.add(flecks);
  return (time: number) => {
    flecks.position.y = 0.22 * Math.sin(time * 0.49);
    flecks.rotation.y = 0.22 * Math.sin(time * 0.3);
  };
}

export function millworks(room: T.Group) {
  const set = new Scenery();
  const runner = millstones(room, set);
  const turn = transmission(room, set, runner);
  const drift = flourDust(room);
  hopper(set);
  stores(set);
  set.bake(room);
  return (angle: number, time: number) => {
    turn(angle);
    drift(time);
  };
}
