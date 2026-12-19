import * as T from "three";

import { randomSequence, tau } from "../art";
import type { Season } from "../calendar";
import { floorHeight } from "../land";
import { prepare } from "../preparation";
import type { Warm } from "../warmup";
import {
  bake,
  bar,
  block,
  curve,
  group,
  mesh,
  panel,
  painting,
  surface,
  type Point,
} from "../rooms/workshop";
import { forestFloor, forestTrees } from "./forestFlora";
import { forestGate, motherTree } from "./forestPlan";

const bark = surface(0x291e2a);
const barkLight = surface(0x47313b);

function limb(
  parent: T.Group,
  material: T.Material,
  points: Point[],
  base: number,
  tip: number,
) {
  const axis = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  const segments = points.length * 3;
  const sides = 7;
  const tube = new T.TubeGeometry(axis, segments, 1, sides);
  const pos = tube.getAttribute("position");
  const vertex = new T.Vector3();
  for (let row = 0; row <= segments; row++) {
    const t = row / segments;
    const centre = axis.getPointAt(t);
    const radius = T.MathUtils.lerp(base, tip, t ** 0.72);
    for (let i = 0; i <= sides; i++) {
      const k = row * (sides + 1) + i;
      vertex
        .fromBufferAttribute(pos, k)
        .sub(centre)
        .multiplyScalar(radius)
        .add(centre);
      pos.setXYZ(k, vertex.x, vertex.y, vertex.z);
    }
  }
  tube.computeVertexNormals();
  mesh(parent, tube, material, 0, 0, 0);
}

function warning() {
  const random = randomSequence(877);
  const board = painting(768, 158, (pen) => {
    pen.fillStyle = "#351f21";
    pen.fillRect(0, 0, 768, 158);
    for (let i = 0; i < 680; i++) {
      pen.fillStyle = i % 2 ? "#ac65452e" : "#06081043";
      pen.fillRect(
        random() * 768,
        random() * 158,
        random() ** 3 * 246,
        random() * 2,
      );
    }
    pen.fillStyle = "#201619";
    pen.fillRect(0, 24, 768, 4);
    pen.fillRect(0, 132, 768, 4);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = "bold 80px Alegreya, Georgia, serif";
    pen.fillStyle = "#1a1517";
    pen.fillText("Запретный лес", 386, 86, 685);
    pen.fillStyle = "#eddbb6";
    pen.fillText("Запретный лес", 384, 82, 685);
  });
  return new T.MeshLambertMaterial({ map: board });
}

function arch(fixed: T.Group) {
  const { x, z } = forestGate;
  const gate = group(fixed, x, floorHeight(x, z), z);
  gate.rotation.y = Math.PI / 2;
  const name = warning();
  const rope = surface(0x655241);
  const board = group(gate, 0, 5.08, 0.07);
  board.rotation.z = -0.082;
  block(board, bark, 0, 0, 0, 5.36, 1.14, 0.31);
  for (const side of [-1, 1]) {
    const branch = group(gate);
    branch.rotation.y = side === 1 ? 0 : Math.PI;
    limb(
      branch,
      bark,
      [
        [3.88, -1, 0],
        [4.09, 2.1, 0.31],
        [3.6, 4.52, 0],
        [2.28, 6.1, -0.23],
        [0, 7.48, 0],
        [-1.88, 8.48, 0],
        [-3.73, 8.21, 0.63],
      ],
      0.94,
      0.029,
    );
    limb(
      branch,
      barkLight,
      [
        [3.91, -0.42, 0.31],
        [3.43, 2.93, 0.07],
        [4.36, 5.17, -0.34],
        [5.91, 6.6, 0.14],
        [6.68, 6.72, -0.19],
        [8.29, 8.42, 0.64],
      ],
      0.39,
      0.025,
    );
    limb(
      branch,
      bark,
      [
        [4.4, 0.07, 0.08],
        [5.92, 0.74, 0.42],
        [6.82, 0.61, 0.65],
        [8.49, -0.4, 1.6],
      ],
      0.52,
      0.08,
    );
    limb(
      branch,
      bark,
      [
        [4.19, 5.02, -0.34],
        [4.76, 6.95, 0.4],
        [4.04, 8.52, -0.4],
        [4.61, 10.05, -0.14],
      ],
      0.28,
      0.031,
    );
    limb(
      branch,
      barkLight,
      [
        [4.23, 8.12, -0.32],
        [3.26, 9.43, 1.1],
        [2.25, 9.91, 1.43],
      ],
      0.156,
      0.018,
    );
    limb(
      branch,
      bark,
      [
        [1.91, 6.39, -0.21],
        [1.43, 8.24, -0.19],
        [1.64, 9.24, 0.09],
        [0.93, 10.41, 0.55],
      ],
      0.24,
      0.016,
    );
    limb(
      branch,
      barkLight,
      [
        [3.51, 3.54, 0.22],
        [2.96, 4.02, 1],
        [2.84, 4.51, 2.03],
        [1.81, 4.33, 2.42],
      ],
      0.18,
      0.026,
    );
    limb(
      branch,
      bark,
      [
        [6.13, 6.68, 0.01],
        [6.51, 8.32, -0.41],
        [6.2, 9.82, -0.28],
      ],
      0.157,
      0.02,
    );
    bar(
      gate,
      rope,
      [side * 2.15, 6.39, -0.02],
      [side * 2.15, 5.27, 0.12],
      0.057,
    );
    panel(board, name, 0, 0, side * 0.166, 5.26, 1.08).rotation.y =
      side < 0 ? Math.PI : 0;
  }
}

// The elongated hollow is framed by knotted roots and split bark.
function hollow(tree: T.Group) {
  const rift = new T.Shape();
  rift.moveTo(-1.41, 0);
  rift.bezierCurveTo(-1.29, 1.87, -0.43, 1.57, -0.81, 3.46);
  rift.lineTo(0.1, 5.98);
  rift.bezierCurveTo(0.18, 3.62, 1.29, 3.82, 0.83, 2.04);
  rift.lineTo(1.42, 0);
  rift.closePath();
  const hole = mesh(
    tree,
    new T.ShapeGeometry(rift),
    surface(0x0a0712),
    0,
    -0.23,
    2.54,
  );
  hole.rotation.x = -0.126;
  for (const side of [-1, 1]) {
    limb(
      tree,
      barkLight,
      [
        [side * 2.29, -0.27, 2.26],
        [side * 1.41, 1.34, 2.51],
        [side * 1.27, 3.02, 2.32],
        [side * 0.45, 5.06, 1.91],
        [side * 0.89, 6.79, 1.31],
      ],
      0.55,
      0.14,
    );
    limb(
      tree,
      bark,
      [
        [side * 0.39, 5.08, 1.96],
        [side * 1.28, 4.07, 2.16],
        [side * 1.57, 2.66, 2.44],
        [side * 2.61, 0.43, 3.18],
        [side * 3.84, -0.38, 3.73],
      ],
      0.31,
      0.043,
    );
    limb(
      tree,
      bark,
      [
        [side * 1.29, 3.43, 2.12],
        [side * 0.74, 3.32, 2.38],
        [side * 0.51, 2.47, 2.54],
      ],
      0.24,
      0.022,
    );
  }
}

function ancientTree(fixed: T.Group) {
  const { x, z } = motherTree;
  const tree = group(fixed, x, floorHeight(x, z), z);
  tree.rotation.y = Math.PI / 2;
  const canopy = new T.MeshStandardMaterial({
    roughness: 0.87,
    flatShading: true,
  });
  const leaves = new T.DodecahedronGeometry(1, 1);
  const foliage = group(tree);
  const random = randomSequence(7318);
  limb(
    tree,
    bark,
    [
      [-0.1, -1, 0],
      [0.61, 2.62, 0.14],
      [-0.44, 6.71, 0.62],
      [0.42, 10.32, -0.19],
      [0, 15.22, 0],
    ],
    2.58,
    0.57,
  );
  for (let i = 0; i < 9; i++) {
    const bough = group(tree);
    bough.rotation.y = (i * tau) / 9;
    const h = 7 + (i % 4);
    const length = 6.3 + random() * 2;
    limb(
      bough,
      i % 2 ? barkLight : bark,
      [
        [1.83, -0.57, 0],
        [1.47, 2.64, -0.84],
        [0.71, h, -0.66],
        [3.33, h + 2.01, -0.38],
        [length, h + 3.55, 0],
      ],
      1.03,
      0.29,
    );
    limb(
      bough,
      barkLight,
      [
        [3.14, h + 1.93, -0.38],
        [3.78, h + 4.18, 0.3],
        [5.2, h + 6.07, 0.24],
      ],
      0.46,
      0.12,
    );
    limb(
      bough,
      bark,
      [
        [1.41, 2.18, 0],
        [2.42, 0.69, 0.26],
        [3.4, 0.22, -0.75],
        [5.02, -0.44, -1.26],
      ],
      0.75,
      0.03,
    );
    const vine: Point[] = [];
    for (let j = 0; j <= 13; j++) {
      const u = j / 13;
      const a = 0.36 * i + u * 1.97;
      const r = 2.58 - u * 0.93 + Math.sin(3 * u + i) * 0.36;
      vine.push([r * Math.sin(a), 0.27 + u * 8.34, r * Math.cos(a)]);
    }
    curve(bough, i % 2 ? bark : barkLight, vine, 0.12, 18);
    for (let j = 0; j < 2; j++) {
      const r = j === 0 ? length - 0.65 : 3.72;
      const a = bough.rotation.y + 0.12 * random();
      const crown = mesh(
        foliage,
        leaves,
        canopy,
        r * Math.cos(a),
        h + 4 + j * 2.7,
        -r * Math.sin(a),
      );
      crown.scale.set(3.21 + random(), 2.13 + random() * 0.79, 3.33);
      crown.rotation.y = a;
    }
    const tip = h + 3;
    limb(
      bough,
      bark,
      [
        [3.06, h + 1.79, -0.39],
        [4.27, h + 0.74, -0.4],
        [length, h + 0.58, 0.07],
        [length + 1.21, h + 1.62, 0.16],
        [length + 1.85, h + 1.83, -0.49],
      ],
      0.38,
      0.027,
    );
    limb(
      bough,
      barkLight,
      [
        [length - 0.18, h + 0.57, 0.08],
        [length + 0.4, tip - 0.79, 0.63],
        [length + 0.18, tip + 0.71, 0.49],
      ],
      0.15,
      0.02,
    );
    const hanging = length - 0.42;
    const drop = 1.42 + random() * 3.43;
    curve(
      bough,
      bark,
      [
        [hanging, tip + 0.25, 0],
        [length + 0.48, tip - 1.6, 0.11],
        [hanging + 0.31, tip - drop, -0.45],
        [length, tip - drop - 1.76, 0],
      ],
      0.042,
      13,
    );
  }
  const top = mesh(tree, leaves, canopy, 0, 15.52, 0);
  top.scale.set(4.52, 2.48, 4.34);
  hollow(tree);
  const colours = {
    winter: 0x536e80,
    spring: 0x28493f,
    summer: 0x193334,
    autumn: 0x4c2634,
  };
  return (season: Season) => {
    canopy.color.setHex(colours[season]);
  };
}

export function enchantedForest(scene: T.Scene, warm: Warm) {
  const forest = group(scene);
  forest.name = "Запретный лес";
  const detail = group(forest);
  const canopy = forestTrees(forest, detail);
  const floor = forestFloor(forest);
  const fixed = group(forest);
  arch(fixed);
  const tree = ancientTree(fixed);
  bake(fixed);

  function* dress(season: Season) {
    canopy(season);
    tree(season);
    yield* floor(season);
    return forest;
  }
  let current: Season | undefined;
  let loading: ReturnType<typeof prepare<T.Group>> | undefined;
  return (pos: T.Vector3, season: Season) => {
    const distance = Math.hypot(pos.x + 60, pos.z - 270);
    forest.visible = distance < 261;
    if (distance >= 270) {
      return;
    }
    if (current !== season) {
      loading = prepare(dress(season), warm);
      current = season;
    }
    if (!forest.visible) {
      loading?.advance();
      return;
    }
    loading?.finish();
    loading = undefined;
    detail.visible = distance < 152;
  };
}
