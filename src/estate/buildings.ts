import * as T from "three";
import type { Season } from "../calendar";
import {
  Scenery,
  block,
  bronze,
  candle,
  cherry,
  cone,
  cube,
  fir,
  gold,
  lamp,
  lantern,
  masonry,
  paint,
  pebble,
  randomSequence,
  ring,
  rod,
  snow,
  standard,
  star,
  tau,
  timber,
  vec,
} from "../art";

const slate = standard(0x26375c);
const cedar = standard(0x994431, 0.79);
const whiteStone = masonry(2.6, 1.26, 0xb9a3ab);
const chimney = masonry(0.37, 1.86);

function board() {
  const rand = randomSequence(637);
  const texture = paint(256, (ctx) => {
    ctx.fillStyle = "#995339";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 460; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.fillStyle = i % 2 ? "#80372f8c" : "#ffbc6638";
      ctx.fillRect(x, y, 18 + rand() * 81, rand() * 3);
    }
  });
  return new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.04,
  });
}

export function windowFrame(set: Scenery, x: number, y: number, z: number) {
  set.put(block, timber, x, y, z, 1.58, 1.94, 0.24);
  set.put(cube, lamp, x, y, z + 0.143, 1.26, 1.62, 0.06);
  for (const direction of [-1, 1]) {
    set.put(
      cube,
      cedar,
      x + direction * 0.642,
      y,
      z + 0.19,
      0.063,
      1.71,
      0.065,
    );
    set.put(cube, timber, x + direction * 0.21, y, z + 0.19, 0.06, 1.63, 0.061);
    set.put(
      cube,
      timber,
      x,
      y + direction * 0.263,
      z + 0.19,
      1.32,
      0.059,
      0.06,
    );
    set.put(
      block,
      cedar,
      x,
      y + direction * 0.994,
      z + 0.06,
      1.83,
      0.186,
      0.41,
    );
    set.put(
      pebble,
      snow,
      x,
      y + direction * 0.994 + 0.095,
      z + 0.15,
      0.86,
      0.126,
      0.25,
    );
  }
  set.put(star, candle, x, y, z + 0.22, 0.165);
}

export function porchLamp(side: number) {
  return vec(side * 1.402, 2.4, 3.8);
}

export function lodgeDoor(set: Scenery) {
  set.put(block, timber, 0, 3.83, 3.37, 2.38, 1.51, 0.28);
  const fan = new T.CylinderGeometry(
    1,
    1,
    1,
    24,
    1,
    false,
    -Math.PI / 2,
    Math.PI,
  ).rotateX(-Math.PI / 2);
  set.put(fan, timber, 0, 3.09, 3.39, 1.213, 1.213, 0.26);
  set.put(fan, lamp, 0, 3.09, 3.54, 1.087, 1.087, 0.08);
  // Fill the lower half of the fanlight with a lintel above the moving door.
  set.put(block, timber, 0, 3.045, 3.635, 2.526, 0.25, 0.41);
  set.put(cube, gold, 0, 2.933, 3.797, 2.479, 0.056, 0.103);
  set.put(block, whiteStone, 0, -0.064, 3.9, 2.58, 0.17, 0.95);
  for (const side of [-1, 1]) {
    set.put(block, timber, side * 1.193, 1.48, 3.389, 0.254, 2.986, 0.418);
    set.put(rod, gold, side * 1.099, 1.5, 3.621, 0.043, 3.024, 0.043);
    const { x, y, z } = porchLamp(side);
    set.put(rod, bronze, x, 2.82, 3.43, 0.055, 0.81, 0.055, Math.PI / 2);
    lantern(set, x, y, z, 1.21);
    set.beam(vec(0, 3.13, 3.661), vec(side * 0.731, 3.85, 3.65), 0.051, timber);
  }
  set.put(rod, timber, 0, 3.588, 3.643, 0.036, 1.106, 0.037);
}

export function slidingDoors(cabin: T.Group) {
  const leaves = [-1, 1].map((side) => {
    const door = new T.Group();
    const parts = new Scenery();
    parts.put(block, fir, 0, 1.451, 0, 1.134, 2.966, 0.165);
    for (const face of [-1, 1]) {
      const z = face * 0.101;
      for (let j = 0; j < 4; j++) {
        parts.put(
          cube,
          timber,
          (j - 1.5) * 0.27,
          1.472,
          z,
          0.019,
          2.905,
          0.038,
        );
      }
      for (const inset of [-1, 1]) {
        parts.put(cube, gold, inset * 0.455, 1.47, z, 0.033, 2.77, 0.061);
      }
      for (const y of [0.19, 0.853, 2.716]) {
        parts.put(cube, bronze, 0, y, z, 1.107, 0.103, 0.083);
        for (let i = 0; i < 5; i++) {
          parts.put(pebble, gold, (i - 2) * 0.213, y, z * 1.41, 0.036);
        }
      }
      parts.put(ring, gold, -0.289 * side, 1.32, z * 1.57, 0.122, 0.119, 0.55);
      parts.put(pebble, gold, -0.289 * side, 1.411, z * 1.55, 0.059);
      parts.put(
        star,
        gold,
        0,
        2.104,
        z * 1.29,
        0.337,
        0.434,
        0.33,
        0,
        face < 0 ? Math.PI : 0,
      );
    }
    parts.bake(door);
    door.position.set(0.555 * side, 0, 3.243);
    cabin.add(door);
    return door;
  });
  let openness = 0;
  return (atDoor: boolean, dt: number) => {
    openness = T.MathUtils.damp(
      openness,
      atDoor ? 1 : 0,
      atDoor ? 13.5 : 5.7,
      dt,
    );
    const offset = 0.555 + 1.231 * T.MathUtils.smootherstep(openness, 0, 1);
    for (const door of leaves) {
      door.visible = openness < 0.988;
    }
    leaves[0].position.x = -offset;
    leaves[1].position.x = offset;
  };
}

function garland(set: Scenery, side: number) {
  for (let i = 0; i <= 25; i++) {
    const fraction = i / 25;
    const x = side * (0.32 + fraction * 3.52);
    const y = 6.09 - 2.85 * fraction - Math.sin(Math.PI * fraction) * 0.49;
    set.put(pebble, fir, x, y, 3.78, 0.18, 0.21, 0.14);
    if (i % 3 === 0) {
      set.put(pebble, i % 2 ? cherry : candle, x, y - 0.108, 3.915, 0.083);
    }
  }
}

function hollyWreath(set: Scenery) {
  set.frame
    .makeTranslation(0, 4.798, 3.742)
    .scale(vec(1.54, 1.54, 1))
    .multiply(new T.Matrix4().makeTranslation(0, -2.24, -3.69));
  for (let i = 0; i < 21; i++) {
    const a = (i * tau) / 21;
    const x = 0.493 * Math.cos(a);
    const y = 2.24 + 0.493 * Math.sin(a);
    set.put(pebble, fir, x, y, 3.692, 0.139, 0.124, 0.12);
    if (i % 3 === 0) {
      set.put(pebble, cherry, x, y, 3.811, 0.066);
    }
  }
  for (const sign of [-1, 1]) {
    set.put(
      pebble,
      cherry,
      0.113 * sign,
      2.743,
      3.844,
      0.143,
      0.093,
      0.061,
      0,
      0,
      sign * 0.29,
    );
    set.put(
      cube,
      cherry,
      0.089 * sign,
      2.601,
      3.831,
      0.102,
      0.317,
      0.028,
      0,
      0,
      sign * 0.315,
    );
  }
  set.put(pebble, gold, 0, 2.743, 3.899, 0.077);
  set.frame.identity();
}

function pumpkins(cabin: T.Group) {
  const harvest = new T.Group();
  const set = new Scenery();
  const rind = standard(0xe56418, 0.62);
  const honey = standard(0xffad27, 0.57);
  const fruit = new T.SphereGeometry(1, 48, 16);
  const position = fruit.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const fluting = 1 - 0.088 * Math.cos(8 * Math.atan2(x, z));
    const dimple = 1 - 0.21 * Math.exp(-13 * (x * x + z * z));
    position.setXYZ(i, x * fluting, position.getY(i) * dimple, z * fluting);
  }
  fruit.computeVertexNormals();
  for (const [x, z, radius] of [
    [-3.61, 4.29, 0.53],
    [-2.84, 4.53, 0.34],
    [-3.29, 4.88, 0.21],
    [3.62, 4.08, 0.48],
    [3.11, 4.45, 0.26],
    [4.23, 3.57, 0.39],
  ]) {
    const y = 0.61 * radius - 0.039;
    set.put(
      fruit,
      radius > 0.35 ? rind : honey,
      x,
      y,
      z,
      radius,
      0.72 * radius,
      radius,
      0,
      z,
    );
    set.put(
      rod,
      timber,
      x,
      y + 0.75 * radius,
      z,
      0.106 * radius,
      0.4 * radius,
      0.106 * radius,
      0.1,
      x,
      0.27,
    );
    set.put(
      pebble,
      fir,
      x + 0.21 * radius,
      y + 0.673 * radius,
      z,
      0.286 * radius,
      0.045 * radius,
      0.17 * radius,
      0,
      z - 4.13,
      0.23,
    );
  }
  set.bake(harvest);
  cabin.add(harvest);
  return harvest;
}

function porch(set: Scenery, random: () => number) {
  set.put(block, cedar, 2.45, 0.21, 3.612, 1.916, 0.473, 0.63);
  set.put(block, timber, 2.45, 0.437, 3.612, 1.99, 0.142, 0.762);
  for (let i = 0; i < 12; i++) {
    const x = 1.612 + i * 0.151;
    const y = 0.587 + random() * 0.113;
    const angle = random() - 0.5;
    set.put(pebble, fir, x, y, 3.769, 0.184, 0.255, 0.226, 0, 0, angle);
    set.put(pebble, snow, x, y + 0.202, 3.747, 0.218, 0.099, 0.22, 0, 0, angle);
    set.put(pebble, cherry, x, y + 0.021, 3.985, 0.061);
  }

  // Split logs under the eave, with cut ends visible from the path.
  for (let row = 0; row < 3; row++) {
    for (let j = 0; j < 6 - row; j++) {
      const x = -3.266 + 0.155 * row + j * 0.302;
      const y = 0.122 + row * 0.27;
      const end = 4.052 + random() * 0.07;
      set.put(rod, timber, x, y, end - 0.394, 0.154, 0.791, 0.154, Math.PI / 2);
      set.put(rod, cedar, x, y, end + 0.004, 0.128, 0.011, 0.128, Math.PI / 2);
      if (row === 2) {
        set.put(pebble, snow, x, y + 0.119, end - 0.312, 0.302, 0.092, 0.374);
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const z = j * 0.677 - 3.345;
      set.put(
        pebble,
        snow,
        side * 4.043,
        0.049,
        z,
        0.47 + random() * 0.25,
        0.26 + random() * 0.264,
        0.664,
      );
    }
  }
}

export function cottage(root: T.Group) {
  const set = new Scenery();
  const winter = new Scenery();
  const boards = board();
  const random = randomSequence(133);
  // Construct the cabin at the origin facing +Z. The entrance faces east in the valley.
  const cabin = new T.Group();
  cabin.rotation.y = Math.PI / 2;
  cabin.position.set(-24, 0, 42);
  root.add(cabin);
  const doors = slidingDoors(cabin);
  function slide(pos: T.Vector3, dt: number) {
    const atDoor =
      pos.y < 2.8 &&
      Math.abs(pos.z - 42) < 2.06 &&
      Math.abs(pos.x + 20.72) < 2.77;
    doors(atDoor, dt);
  }
  set.put(cube, whiteStone, 0, -0.344, 0, 7.61, 0.659, 6.68);
  set.put(cube, whiteStone, 0, 0.23, -3.178, 7.61, 0.69, 0.331);
  for (const sign of [-1, 1]) {
    set.put(cube, whiteStone, sign * 3.59, 0.23, 0, 0.421, 0.69, 6.68);
    set.put(cube, whiteStone, sign * 2.445, 0.23, 3.178, 2.719, 0.69, 0.331);
  }
  for (const side of [-1, 1]) {
    set.frame.makeRotationY(side === 1 ? 0 : Math.PI);
    for (let j = 0; j < 20; j++) {
      const y = 0.69 + j * 0.302;
      const width = Math.min(7.42, 2.19 * (6.81 - y));
      if (side === 1 && y < 3.08) {
        for (const sign of [-1, 1]) {
          set.put(block, boards, sign * 2.403, y, 3.19, 2.616, 0.296, 0.247);
        }
      } else {
        set.put(block, boards, 0, y, 3.189, width, 0.296, 0.247);
      }
    }
    set.put(rod, timber, 0, 4.798, 3.41, 0.813, 0.37, 0.813, Math.PI / 2);
    set.put(rod, lamp, 0, 4.798, 3.632, 0.636, 0.09, 0.636, Math.PI / 2);
    set.put(ring, gold, 0, 4.798, 3.705, 0.689);
    set.put(star, timber, 0, 4.798, 3.712, 0.608);
    for (const direction of [-1, 1]) {
      const x = direction * 3.634;
      set.put(block, timber, x, 1.61, 3.249, 0.324, 3.48, 0.346);
      set.beam(
        vec(x, 2.76, 3.429),
        vec(direction * 2.295, 4.509, 3.433),
        0.108,
        timber,
      );
      set.beam(
        vec(0, 6.792, 3.677),
        vec(direction * 4.367, 2.911, 3.677),
        0.183,
        timber,
      );
      windowFrame(set, direction * 2.438, 1.91, 3.407);
      winter.frame.copy(set.frame);
      garland(winter, direction);
    }
    if (side === 1) {
      lodgeDoor(set);
    } else {
      windowFrame(set, 0, 1.91, 3.407);
    }
    set.frame.makeRotationY((side * Math.PI) / 2);
    for (let j = 0; j < 10; j++) {
      set.put(block, boards, 0, 0.691 + j * 0.302, 3.57, 6.35, 0.296, 0.28);
    }
    for (const dx of [-1.537, 1.537]) {
      windowFrame(set, dx, 1.866, 3.728);
    }
    set.put(cube, timber, 0, 1.82, 3.722, 0.24, 3.33, 0.32);
    set.frame.identity();
    const slope = -side * 0.724;
    set.put(
      block,
      slate,
      side * 2.142,
      4.957,
      0,
      5.84,
      0.42,
      7.84,
      0,
      0,
      slope,
    );
    set.put(
      block,
      snow,
      side * 2.101,
      5.22,
      0,
      6.072,
      0.294,
      7.948,
      0,
      0,
      slope,
    );
    for (let i = 0; i < 21; i++) {
      const z = i * 0.374 - 3.757;
      const length = 0.22 + random() * 0.6;
      set.put(pebble, snow, side * 4.304, 3.237, z, 0.279, 0.163, 0.448);
      set.put(
        cone,
        snow,
        side * 4.318,
        3.145 - length / 2,
        z,
        0.059,
        length,
        0.059,
        Math.PI,
      );
    }
  }
  set.put(block, snow, 0, 7.114, 0, 0.42, 0.437, 7.958);
  set.put(cube, chimney, 1.937, 6.31, -1.26, 1.03, 3.55, 1.079);
  for (const y of [7.56, 8.11]) {
    set.put(block, timber, 1.937, y, -1.26, 1.26, 0.196, 1.318);
  }
  set.put(block, snow, 1.937, 8.248, -1.26, 1.32, 0.181, 1.388);
  set.put(rod, bronze, 1.937, 8.328, -1.26, 0.34, 0.4, 0.34);
  porch(set, random);
  set.bake(cabin);
  const holiday = new T.Group();
  hollyWreath(winter);
  winter.bake(holiday);
  cabin.add(holiday);
  const harvest = pumpkins(cabin);

  function setSeason(season: Season) {
    holiday.visible = season === "winter";
    harvest.visible = season === "autumn";
  }
  return { cabin, slide, setSeason };
}
