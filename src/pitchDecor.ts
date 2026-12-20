import * as T from "three";
import {
  Scenery,
  cube,
  gold,
  lantern,
  mist,
  paint,
  pebble,
  plane,
  rod,
  star,
  tau,
  vec,
} from "./art";
import { houses, type House } from "./houses";
import { stands } from "./pitchPlan";

const painted = new T.MeshStandardMaterial({ roughness: 0.74 });
function stain(colour: number | string) {
  return { material: painted, tint: new T.Color(colour) };
}

const oak = stain(0x804034);
const cedar = stain(0xb86737);
const navy = stain(0x1d2541);
const cream = stain(0xffdf96);
const sides = [-1, 1];
const octagon = new T.CylinderGeometry(1, 1, 1, 8).rotateY(Math.PI / 8);
const skirt = new T.CylinderGeometry(0.69, 1, 1, 8).rotateY(Math.PI / 8);
const roof = new T.CylinderGeometry(0.08, 1, 1, 8).rotateY(Math.PI / 8);
const shade = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: mist,
  color: 0x151229,
  opacity: 0.88,
});

function pennant() {
  const shape = new T.PlaneGeometry(1, 1, 12, 2);
  const position = shape.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + 0.5;
    const ripple = Math.sin(u * tau);
    position.setXYZ(
      i,
      u,
      position.getY(i) * (1 - u * 0.35) + 0.14 * ripple * u,
      0.16 * ripple,
    );
  }
  shape.computeVertexNormals();
  return shape;
}

const streamer = pennant();
function silk(house: House) {
  const map = paint(
    256,
    (ctx) => {
      ctx.fillStyle = house.velvet;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#ffcf72";
      ctx.lineWidth = 7;
      ctx.strokeRect(6, 6, 244, 244);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.strokeRect(15, 15, 226, 226);
      ctx.translate(23, 23);
      ctx.scale(4.375, 4.375);
      ctx.fillStyle = "#221324";
      const sign = new Path2D(house.sign);
      ctx.translate(0, 1.3);
      ctx.fill(sign);
      ctx.translate(0, -1.3);
      ctx.fillStyle = "#ffe19c";
      ctx.fill(sign);
    },
    "pitch-silk-" + house.id,
  );
  return new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0x594236,
  });
}

function seating(set: Scenery, house: House, cloth: T.Material) {
  const velvet = stain(house.velvet);
  set.put(plane, shade, 0, -0.013, 0, 23, 12, 1, -Math.PI / 2);
  // Successive steps build the solid base as well as the cedar benches.
  for (let row = 0; row < 5; row++) {
    const height = 1.14 + 0.66 * row;
    const z = 2.24 - row * 1.12;
    set.put(cube, oak, 0, height / 2 - 0.086, z, 11.86, height + 0.26, 1.12);
    set.put(cube, cedar, 0, height + 0.08, z, 11.98, 0.16, 1.14);
    for (const dir of sides) {
      const offset = dir * 3.13;
      set.put(cube, navy, offset, height + 0.29, z, 5.21, 0.26, 0.634);
      set.put(cube, velvet, offset, height + 0.45, z, 5.24, 0.14, 0.654);
      set.put(cube, cream, offset, height + 0.38, z + 0.34, 5.23, 0.043, 0.041);
    }
    set.put(cube, cedar, 0, height + 0.27, z - 0.42, 1, 0.28, 0.31);
  }
  for (const sign of sides) {
    const x = sign * 5.84;
    set.put(cube, navy, x, 2.38, 0, 0.24, 0.28, 6.57, 0.54);
    for (let i = -2; i <= 2; i++) {
      const y = 3.12 - 0.66 * i;
      set.put(cube, oak, x, y, i * 1.12, 0.166, 1.55, 0.166);
      set.put(pebble, gold, x, y + 0.8, i * 1.12, 0.123);
    }
    set.put(cube, gold, x, 3.91, 0, 0.12, 0.114, 6.62, 0.54);
    set.put(cube, navy, x, 2.85, -2.62, 0.28, 5.79, 0.28);
    lantern(set, x, 6.05, -2.62, 1.03);
  }
  set.put(cube, navy, 0, 5.33, -2.69, 11.88, 1.05, 0.22);
  set.put(cube, gold, 0, 5.86, -2.69, 11.99, 0.09, 0.26);
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.35;
    set.put(cube, velvet, x, 5.36, -2.56, 2.18, 0.88, 0.064);
    set.put(star, gold, x, 5.36, -2.5, 0.32, 0.32, 0.63);
  }
  set.put(cube, navy, 0, 1.46, 2.84, 11.94, 0.27, 0.25);
  set.put(cube, gold, 0, 1.64, 2.84, 12, 0.1, 0.25);
  for (const x of [-5.7, -3.8, -1.9, 0, 1.9, 3.8, 5.7]) {
    set.put(cube, cedar, x, 0.73, 2.84, 0.22, 1.58, 0.22);
    set.put(pebble, gold, x, 1.78, 2.84, 0.121);
  }
  for (const x of [-4.75, 0, 4.75]) {
    set.put(plane, cloth, x, 0.846, 2.986, 1.26, 1.29);
  }
}

function balcony(set: Scenery, house: House, cloth: T.Material) {
  const velvet = stain(house.velvet);
  set.put(plane, shade, 0, -0.014, 0, 14, 14, 1, -Math.PI / 2);
  set.put(octagon, navy, 0, 0.17, 0, 3.57, 0.46, 3.57);
  set.put(octagon, oak, 0, 2.46, 0, 3.26, 4.2, 3.26);
  set.put(octagon, velvet, 0, 2.39, 0, 3.28, 3.16, 3.28);
  for (const y of [0.5, 4.39, 5.59, 7.77]) {
    set.put(octagon, cedar, 0, y, 0, 3.48, 0.24, 3.48);
    set.put(octagon, gold, 0, y + 0.115, 0, 3.51, 0.067, 3.51);
  }
  set.put(octagon, navy, 0, 5, 0, 3.48, 0.94, 3.48);
  set.put(octagon, velvet, 0, 7.97, 0, 3.56, 0.33, 3.56);
  set.put(octagon, gold, 0, 8.15, 0, 3.8, 0.12, 3.8);
  set.put(skirt, navy, 0, 8.78, 0, 3.89, 1.15, 3.89);
  set.put(octagon, gold, 0, 9.34, 0, 2.72, 0.123, 2.72);
  set.put(roof, velvet, 0, 10.64, 0, 2.72, 2.57, 2.72);
  const frame = set.frame.clone();
  for (let index = 0; index < 8; index++) {
    set.frame
      .copy(frame)
      .multiply(new T.Matrix4().makeRotationY((index * tau) / 8));
    set.put(cube, cedar, -1.27, 4.18, 3.05, 0.21, 7.94, 0.21);
    set.put(cube, gold, -1.265, 6.64, 3.05, 0.243, 0.16, 0.243);
    set.put(cube, navy, 0, 2.35, 3.04, 1.94, 2.94, 0.088);
    set.put(plane, cloth, 0, 2.36, 3.092, 1.86, 2.43);
    for (const side of sides) {
      set.put(
        cube,
        cedar,
        0.85 * side,
        7.32,
        3.05,
        0.13,
        1.18,
        0.12,
        0,
        0,
        side * 0.86,
      );
      set.put(cube, velvet, 0.84 * side, 5, 3.246, 0.58, 0.7, 0.044);
    }
    set.put(star, gold, 0, 5, 3.26, 0.39, 0.39, 0.83);
    if (index % 2 === 0) {
      lantern(set, 0, 6.96, 2.95, 1.26);
      set.put(rod, gold, 0, 7.5, 2.95, 0.034, 0.65, 0.034);
    }
    set.beam(vec(1.48, 8.17, 3.58), vec(1.04, 9.4, 2.5), 0.05, gold);
    set.beam(vec(1.04, 9.4, 2.5), vec(0.08, 11.9, 0.2), 0.052, gold);
  }
  set.frame.copy(frame);
  set.put(rod, gold, 0, 12.72, 0, 0.073, 1.94, 0.073);
  set.put(pebble, gold, 0, 13.71, 0, 0.176);
  set.put(streamer, cloth, 0, 12.88, 0, 2.69, 1.33, 1.64, 0, 0.48);
}

const pennon = new T.ConeGeometry(0.5, 1, 4).rotateX(Math.PI);

function bunting(set: Scenery, house: House, from: T.Vector3, to: T.Vector3) {
  const velvet = stain(house.velvet);
  const yaw = Math.atan2(from.z - to.z, to.x - from.x);
  const count = Math.ceil(from.distanceTo(to));
  let prev = from;
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    const point = from.clone().lerp(to, t);
    point.y -= Math.sin(t * Math.PI) * 1.32;
    set.beam(prev, point, 0.03, gold);
    set.put(
      pennon,
      i % 2 ? velvet : cream,
      point.x,
      point.y - 0.44,
      point.z,
      0.77,
      0.88,
      0.11,
      0,
      yaw,
    );
    prev = point;
  }
}

export function spectatorStands(set: Scenery) {
  for (const [index, house] of houses.entries()) {
    const end = index % 2 ? 1 : -1;
    const side = index < 2 ? -1 : 1;
    const cloth = silk(house);
    // One bank of benches covers the first three round footprints.
    // The last two are the tall and short pavilions in this quadrant.
    const section = stands.filter(([x, z]) => x * end > 0 && z * side > 0);
    const [, [seatX, seatZ], , tall, short] = section;
    set.frame
      .makeRotationY(side === 1 ? Math.PI : 0)
      .setPosition(seatX, 0, seatZ);
    seating(set, house, cloth);
    for (const tower of [tall, short]) {
      const [x, z] = tower;
      const yaw = Math.atan2(-0.42 * x, -z);
      set.frame.makeRotationY(yaw).setPosition(x, 0, z);
      if (tower === short) {
        set.frame.scale(vec(0.66, 0.77, 0.66));
      }
      balcony(set, house, cloth);
    }
    set.frame.identity();
    const post = vec(seatX + end * 5.84, 5.75, seatZ + side * 2.62);
    const high = vec(tall[0], 7.77, tall[1]);
    const low = vec(short[0], 5.98, short[1]);
    const toBench = post.clone().sub(high).setY(0).setLength(3.13);
    const along = low.clone().sub(high).setY(0).normalize();
    bunting(set, house, post, high.clone().add(toBench));
    bunting(
      set,
      house,
      high.addScaledVector(along, 3.13),
      low.addScaledVector(along, -2.08),
    );
  }
}
