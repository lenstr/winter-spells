import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  candle,
  cone,
  cube,
  gold,
  lantern,
  masonry,
  paint,
  pebble,
  plane,
  randomSequence,
  rod,
  snow,
  standard,
  star,
  tau,
  timber,
  vec,
} from "../art";
import { inMill, millCentre, millDoor, millWall } from "../mill";
import { lodgeDoor, slidingDoors, windowFrame } from "./buildings";
import { millworks } from "./millworks";

const cedar = standard(0x994431, 0.79);
const slate = standard(0x26375c);
const wall = masonry(1, 1.65, 0xffe6ce);
const tower = new T.CylinderGeometry(2.29, 3.2, 6.26, 24);

function sails() {
  const rotor = new T.Group();
  const set = new Scenery();
  const canvas = standard(0xffcf97);
  const cloth = new T.CylinderGeometry(1, 0.53, 1, 4).rotateY(Math.PI / 4);
  for (let j = 0; j < 4; j++) {
    set.frame.makeRotationZ((j * Math.PI) / 2);
    set.put(cloth, canvas, 0, 3.75, 0, 1.073, 4.33, 0.072);
    for (const side of [-1, 1]) {
      set.beam(
        vec(0.4 * side, 1.599, 0),
        vec(0.761 * side, 5.91, 0),
        0.065,
        timber,
      );
    }
    for (let i = 0; i <= 5; i++) {
      set.put(
        cube,
        bronze,
        0,
        1.583 + 0.863 * i,
        0.066,
        0.856 + 0.137 * i,
        0.071,
        0.05,
      );
    }
    set.put(cube, timber, 0, 3, 0.117, 0.151, 6.07, 0.16);
    set.put(star, gold, 0, 4.581, 0.223, 0.518);
  }
  set.frame.identity();
  // The axle projects beyond the porch so the turning sails clear the lanterns.
  set.put(rod, bronze, 0, 0, -0.756, 0.595, 2.375, 0.595, Math.PI / 2);
  set.put(star, candle, 0, 0, 0.445, 0.45);
  set.bake(rotor);
  rotor.position.set(0, 8.64, 4.29);
  return rotor;
}

function roof(set: Scenery) {
  set.put(tower, masonry(6.7, 2.26), 0, 7.63, 0);
  set.put(cone, slate, 0, 12.893, 0, 3.035, 4.781, 3.035);
  set.put(cone, snow, 0, 13.192, 0, 2.966, 4.679, 2.966);
  set.put(rod, bronze, 0, 15.363, 0, 0.052, 1.228, 0.052);
  set.put(star, gold, 0, 15.989, 0, 0.535);
  for (const y of [4.61, 10.61]) {
    const r = 3.55 - y * 0.091;
    set.put(rod, bronze, 0, y, 0, r, 0.422, r);
    set.put(rod, snow, 0, y + 0.237, 0, r + 0.056, 0.166, r + 0.056);
  }
  for (let j = 1; j < 8; j += 2) {
    set.frame.makeRotationY((j * tau) / 8);
    windowFrame(set, 0, 7.13, 2.78);
  }
  set.frame.identity();
}

function leadedGlass() {
  const pattern = paint(256, (ctx) => {
    ctx.fillStyle = "#ffca7042";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#46243a";
    ctx.lineWidth = 3;
    for (let i = -4; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 64, 0);
      ctx.lineTo(i * 64 + 256, 256);
      ctx.moveTo(i * 64, 0);
      ctx.lineTo(i * 64 - 256, 256);
      ctx.stroke();
    }
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#f3a741";
    ctx.strokeRect(7, 7, 242, 242);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#912838";
    ctx.strokeRect(15, 15, 226, 226);
  });
  return new T.MeshBasicMaterial({
    map: pattern,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
}

function lowerWindow(set: Scenery, glass: T.Material) {
  set.put(cube, wall, 0, 0.63, millWall, 2.64, 1.34, 0.27);
  set.put(cube, wall, 0, 3.78, millWall, 2.64, 1.54, 0.27);
  set.put(plane, glass, 0, 2.15, millWall, 1.36, 1.8, 1);
  set.put(star, candle, 0, 2.15, millWall, 0.21);
  for (const sign of [-1, 1]) {
    const y = 2.15 + sign * 0.945;
    set.put(cube, wall, sign * 1.02, 2.15, millWall, 0.61, 1.83, 0.27);
    set.put(block, timber, sign * 0.72, 2.15, millWall, 0.16, 1.87, 0.4);
    set.put(block, cedar, 0, y, millWall, 1.88, 0.2, 0.61);
    set.put(cube, gold, 0, y, millWall, 1.74, 0.037, 0.63);
    set.put(pebble, snow, 0, y + 0.1, millWall + 0.25, 0.88, 0.11, 0.14);
  }
}

function groundFloor(set: Scenery) {
  const glass = leadedGlass();
  const ceiling = new T.CylinderGeometry(
    3.66,
    3.66,
    0.29,
    8,
    1,
    false,
    tau / 16,
  );
  set.put(ceiling, timber, 0, 4.45, 0);
  set.put(ceiling, bronze, 0, 4.55, 0);
  set.put(ceiling, snow, 0, 4.62, 0);
  for (let j = 0; j < 8; j++) {
    set.frame.makeRotationY((j * tau) / 8);
    if (j === 0) {
      lodgeDoor(set);
      set.put(cube, wall, 0, 3.8, 3.14, 2.65, 1.54, 0.24);
      set.put(block, timber, 0, 3.05, 3, 2.65, 0.31, 0.42);
    } else {
      if (j === 4) {
        set.put(cube, wall, 0, 2.22, millWall, 2.65, 4.54, 0.27);
      } else {
        lowerWindow(set, glass);
      }
      set.put(cube, timber, 0, 0.51, millWall, 2.72, 0.99, 0.43);
      set.put(block, cedar, 0, 0.86, millWall, 2.76, 0.17, 0.5);
      set.put(block, bronze, 0, 0.23, millWall, 2.81, 0.43, 0.58);
      set.put(block, snow, 0, 0.49, millWall + 0.252, 2.82, 0.11, 0.129);
    }
    // A single upright occupies the mitre between neighbouring walls.
    set.put(
      block,
      timber,
      1.311,
      2.16,
      millWall,
      0.38,
      4.52,
      0.48,
      0,
      tau / 16,
    );
    for (const y of [0.26, 1.05, 3.29, 4.08]) {
      set.put(block, bronze, 1.311, y, millWall, 0.44, 0.19, 0.52, 0, tau / 16);
    }
    set.put(cube, timber, 0, 4.14, 1.53, 0.18, 0.22, 3.21);
    for (const sign of [-1, 1]) {
      set.beam(
        vec(1.23 * sign, 3.32, 3),
        vec(0.52 * sign, 4.33, 3),
        0.089,
        cedar,
      );
    }
    if (j % 2) {
      set.put(rod, bronze, 0, 3.86, 2.55, 0.027, 0.65, 0.027);
      lantern(set, 0, 3.17, 2.55, 0.91);
    }
  }
  set.frame.identity();
}

function floorboards() {
  const random = randomSequence(6322);
  const texture = paint(768, (ctx) => {
    ctx.fillStyle = "#2b1923";
    ctx.fillRect(0, 0, 768, 768);
    for (let row = 0; row < 24; row++) {
      const y = row * 32;
      for (let x = (row % 3) * 64 - 192; x < 768; x += 192) {
        ctx.fillStyle = random() < 0.48 ? "#9a5937" : "#83402e";
        ctx.fillRect(x, y, 191, 31);
        for (let i = 0; i < 110; i++) {
          ctx.fillStyle = random() < 0.49 ? "#ffcc7522" : "#210f181c";
          ctx.fillRect(x + 140 * random(), y + 29 * random(), 52 * random(), 1);
        }
      }
    }

    // Brass inlay on a painted compass rose, under the rafters.
    ctx.translate(384, 485);
    ctx.fillStyle = "#192d3cd9";
    ctx.beginPath();
    ctx.arc(0, 0, 171, 0, tau);
    ctx.fill();
    ctx.strokeStyle = "#efb253";
    for (const r of [131, 161, 168]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.lineWidth = r === 161 ? 4 : 2;
      ctx.stroke();
    }
    for (let j = 0; j < 32; j++) {
      ctx.rotate(tau / 32);
      ctx.fillStyle = "#f9ae56";
      ctx.fillRect(-2, 138, 4, j % 2 ? 17 : 10);
      if (j % 2) {
        for (const half of [-1, 1]) {
          ctx.fillStyle = half < 0 ? "#ad632d" : "#fed680";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(half * 9, 40);
          ctx.lineTo(0, j % 4 === 1 ? 83 : 122);
          ctx.fill();
        }
      }
    }
  });
  return new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.039,
    roughness: 0.64,
  });
}

export function windmill(root: T.Group) {
  const mill = new T.Group();
  mill.name = "Мельница";
  mill.position.set(millCentre.x, 0, millCentre.z);
  root.add(mill);
  const set = new Scenery();
  roof(set);
  groundFloor(set);
  const floor = new T.CircleGeometry(3.42, 8, tau / 16);
  set.put(floor, floorboards(), 0, 0, 0, 1, 1, 1, -Math.PI / 2);
  set.bake(mill);

  const rotor = sails();
  const room = new T.Group();
  mill.add(rotor, room);
  const grind = millworks(room);
  const slide = slidingDoors(mill);

  return (time: number, dt: number, pos: T.Vector3, eye?: T.Vector3) => {
    const angle = time * 0.276 + 0.055 * Math.sin(time * 0.571);
    rotor.rotation.z = angle;
    // When leaving the mill, the camera crosses the threshold after the hero.
    const approaching =
      Math.abs(pos.x - millCentre.x) < 2.05 &&
      Math.abs(pos.z - millCentre.z - millWall) < 3.08;
    const lookingOut = eye !== undefined && (millDoor(eye) || inMill(eye));
    slide(pos.y < 2.8 && (approaching || inMill(pos) || lookingOut), dt);
    room.visible = pos.distanceToSquared(mill.position) < 19 ** 2;
    if (room.visible) {
      grind(angle, time);
    }
  };
}
