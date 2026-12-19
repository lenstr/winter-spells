import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomSequence, tau } from "../art";
import type { Season } from "../calendar";
import { floorHeight } from "../land";
import { painting } from "../rooms/workshop";
import { visibleGrove } from "../visibility";
import { forestEdge, motherTree, trails, woodlandTrees } from "./forestPlan";

const west = -112;
const north = 201;
const width = 126;
const depth = 136;
const seasons = {
  autumn: {
    floor: "#342c40",
    path: "#836355",
    fir: 0x0d2934,
    oak: [0x553239, 0x753c32, 0x39263c],
    fern: 0x525333,
  },
  winter: {
    floor: "#415068",
    path: "#91a6b0",
    fir: 0x264452,
    oak: [0x58728a, 0x394765, 0x465575],
    fern: 0x65768a,
  },
  spring: {
    floor: "#253b3c",
    path: "#8a7560",
    fir: 0x102e32,
    oak: [0x314d41, 0x4f354b, 0x333e32],
    fern: 0x3e6546,
  },
  summer: {
    floor: "#203636",
    path: "#7b614c",
    fir: 0x0d2731,
    oak: [0x193d38, 0x2b4333, 0x1c3133],
    fern: 0x376348,
  },
};

function forestMap(season: Season) {
  const random = randomSequence(9184);
  const palette = seasons[season];
  const layer = painting(1024, 1024, (pen) => {
    pen.scale(1024 / width, 1024 / depth);
    pen.translate(-west, -north);
    pen.fillStyle = palette.floor;
    pen.fillRect(west, north, width, depth);
    for (const tree of woodlandTrees) {
      const r = tree.height * 0.49;
      const shade = pen.createRadialGradient(
        tree.x,
        tree.z,
        0,
        tree.x,
        tree.z,
        r,
      );
      shade.addColorStop(0, "#13112e88");
      shade.addColorStop(1, "#13112e00");
      pen.fillStyle = shade;
      pen.fillRect(tree.x - r, tree.z - r, r * 2, r * 2);
    }
    pen.lineCap = "round";
    pen.lineJoin = "round";
    const lanes = new Path2D();
    for (const trail of trails) {
      lanes.moveTo(trail[0].x, trail[0].z);
      for (const point of trail) {
        lanes.lineTo(point.x, point.z);
      }
    }
    lanes.moveTo(motherTree.x + 7.5, motherTree.z);
    lanes.arc(motherTree.x, motherTree.z, 7.5, 0, tau);
    for (const [i, w] of [4.8, 4.05, 3.56, 2.94, 2.43].entries()) {
      pen.lineWidth = w;
      pen.strokeStyle = palette.path + ["1c", "29", "43", "73", "d6"][i];
      pen.stroke(lanes);
    }
    for (let i = 0; i < 32000; i++) {
      const x = west + width * random();
      const z = north + depth * random();
      const patch = i % 7 === 0;
      const size = patch ? 0.31 + random() * 1.04 : 0.065 + random() * 0.16;
      pen.fillStyle = patch
        ? i % 2
          ? "#fffba114"
          : "#211b4618"
        : i % 2
          ? "#bc967a58"
          : "#140d333b";
      pen.beginPath();
      pen.ellipse(x, z, size, size * 0.44, random() * tau, 0, tau);
      pen.fill();
    }
  });
  return layer;
}

export function forestFloor(parent: T.Group) {
  const geo = new T.PlaneGeometry(width, depth, 126, 136).rotateX(-Math.PI / 2);
  geo.translate(west + width / 2, 0, north + depth / 2);
  const points = geo.getAttribute("position");
  const tint = new T.BufferAttribute(new Float32Array(points.count * 4), 4);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    points.setY(i, floorHeight(x, z) - 0.011);
    const edge = forestEdge(x, z);
    const fade = 1 - T.MathUtils.smoothstep(edge, 0.88, 1.08);
    const track = 1 - T.MathUtils.smoothstep(Math.abs(z - 246), 1.6, 4.2);
    const entrance =
      track *
      T.MathUtils.smoothstep(x, -30, -16) *
      (1 - T.MathUtils.smoothstep(x, -12, 6));
    tint.setXYZW(i, 1, 1, 1, Math.max(fade, entrance));
  }
  geo.setAttribute("color", tint);
  geo.computeVertexNormals();
  const earth = new T.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const cover = new T.Mesh(geo, earth);
  cover.renderOrder = -2;
  parent.add(cover);
  return (season: Season) => {
    earth.map?.dispose();
    earth.map = forestMap(season);
    earth.needsUpdate = true;
  };
}

// One trunk profile per species, broader at the roots and slightly twisted.
function trunk(fir: boolean) {
  const h = 12;
  const trunk = new T.CylinderGeometry(0.17, fir ? 0.47 : 0.71, h, 7, 5, true);
  const points = trunk.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i) + h / 2;
    const shift = fir ? 0.19 : 0.43;
    const swell = y < 0.1 ? 1.54 : 1;
    points.setXYZ(
      i,
      points.getX(i) * swell + shift * Math.sin(y * 0.79),
      y - 0.47,
      points.getZ(i) * swell + shift * Math.cos(y * 0.64),
    );
  }
  trunk.computeVertexNormals();
  if (fir) {
    return trunk;
  }
  const limbs = [trunk];
  for (let i = 0; i < 3; i++) {
    const branch = new T.CylinderGeometry(0.14, 0.37, 4.78, 5, 1, true);
    branch.rotateZ(0.79);
    branch.translate(-1.64, 6.12 + i * 0.81, 0);
    branch.rotateY((i * tau) / 3);
    limbs.push(branch);
  }
  return mergeGeometries(limbs);
}

// Broken trunks have an angular silhouette against the sky. Build a single
// branching snag and vary its orientation and height across the wood.
function snag() {
  const parts: T.BufferGeometry[] = [];
  const up = new T.Vector3(0, 1, 0);
  type Node = [x: number, y: number, z: number, radius: number];
  function limb(angle: number, ...nodes: Node[]) {
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      const base = new T.Vector3(a[0], a[1], a[2]);
      const end = new T.Vector3(b[0], b[1], b[2]);
      const segment = new T.CylinderGeometry(
        b[3],
        a[3],
        base.distanceTo(end) + 0.085,
        5,
        1,
        true,
      );
      const direction = end.clone().sub(base).normalize();
      segment.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(up, direction),
      );
      const middle = base.lerp(end, 0.5);
      segment.translate(middle.x, middle.y, middle.z);
      segment.rotateY(angle);
      parts.push(segment);
    }
  }
  const spine: Node[] = [
    [0, -0.5, 0, 0.82],
    [-0.34, 2, 0.18, 0.58],
    [0, 3.8, 0, 0.44],
    [0.61, 5.63, -0.4, 0.39],
    [-0.1, 7.36, 0, 0.29],
    [0.83, 9.3, 0.44, 0.22],
    [0.1, 10.48, 0.14, 0.13],
    [0.58, 12.21, -0.2, 0.01],
  ];
  limb(0, ...spine);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.39;
    const h = 3.56 + i * 0.91;
    const high = i % 2 ? 0.98 : 0;
    const upper = spine.findIndex((node) => node[1] > h);
    const from = spine[upper - 1];
    const to = spine[upper];
    const t = (h - from[1]) / (to[1] - from[1]);
    const fork = new T.Vector3(
      T.MathUtils.lerp(from[0], to[0], t),
      h,
      T.MathUtils.lerp(from[2], to[2], t),
    );
    fork.applyAxisAngle(up, -angle);
    limb(
      angle,
      [fork.x, h, fork.z, 0.26],
      [1, h + 1.14, 0.21, 0.22],
      [2.5, h + 1.49, -0.23, 0.15],
      [2.91, h + 2.85 + high, 0.07, 0.08],
      [3.77, h + 3.46 + high, 0.39, 0.01],
    );
    limb(
      angle,
      [1, h + 1.14, 0.21, 0.143],
      [1.84, h + 2.2, -0.51, 0.089],
      [1.58, h + 3.41, 0.09, 0.018],
    );
    limb(
      angle,
      [2.5, h + 1.49, -0.23, 0.104],
      [3.23, h + 1.36, -0.71, 0.073],
      [3.97, h + 2.03, -1, 0.014],
    );
  }
  return mergeGeometries(parts);
}

function crown(fir: boolean) {
  const clusters: T.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const g = fir
      ? new T.ConeGeometry(3.21 - i * 0.46, 4.7 - i * 0.45, 8).toNonIndexed()
      : new T.DodecahedronGeometry(i === 3 ? 3.13 : 2.86);
    const points = g.getAttribute("position");
    const color = new T.BufferAttribute(new Float32Array(points.count * 3), 3);
    for (let j = 0; j < points.count; j++) {
      const x = points.getX(j);
      const y = points.getY(j);
      const z = points.getZ(j);
      const wave = 0.46 * Math.cos(4 * x - 2 * z + i);
      const shade = (fir ? 0.64 : 0.73) + 0.085 * y + wave * 0.44 + i * 0.051;
      color.setXYZ(j, shade, shade, shade);
      points.setY(j, y + wave);
    }
    g.setAttribute("color", color);
    if (fir) {
      g.translate(0, 5.94 + 1.53 * i, 0);
    } else {
      g.scale(1.19, 0.79, 1.03);
      g.translate(i === 3 ? 0 : 1.75, i === 3 ? 10.16 : 7.78 + i * 0.42, 0);
    }
    g.rotateY((i * tau) / 3);
    g.computeVertexNormals();
    clusters.push(g);
  }
  return mergeGeometries(clusters);
}

function fern() {
  const leaf = new T.BufferGeometry();
  const points: number[] = [];
  const colors: number[] = [];
  const random = randomSequence(130);
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13;
    const h = 0.34 + 0.79 * random();
    const r = 1.1 - h * 0.44;
    const x = Math.sin(a);
    const z = Math.cos(a);
    points.push(
      0,
      0,
      0,
      x * r * 0.56 + z * 0.17,
      h * 0.79,
      z * r * 0.56 - x * 0.17,
      x * r,
      h,
      z * r,
    );
    points.push(
      0,
      0,
      0,
      x * r,
      h,
      z * r,
      x * r * 0.56 - z * 0.17,
      h * 0.79,
      z * r * 0.56 + x * 0.17,
    );
    for (const tone of [0.26, 0.8, 1.39, 0.26, 1.39, 0.59]) {
      colors.push(tone, tone, tone);
    }
  }
  leaf.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  leaf.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  leaf.computeVertexNormals();
  return leaf;
}

export function forestTrees(parent: T.Group, detail: T.Group) {
  const bark = new T.MeshLambertMaterial({
    color: 0x382435,
    flatShading: true,
  });
  const foliage = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  const shrubs = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const brush = new T.InstancedMesh(fern(), shrubs, woodlandTrees.length * 4);
  const thicket = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial({ flatShading: true }),
    woodlandTrees.length,
  );
  const random = randomSequence(33378);
  const plant = new T.Object3D();
  const color = new T.Color();
  let tuft = 0;
  let shrub = 0;
  const woods = ["oak", "fir", "bare"].map((kind) => {
    const fir = kind === "fir";
    const trees = woodlandTrees.filter((tree) =>
      kind === "bare" ? tree.bare : !tree.bare && tree.fir === fir,
    );
    const trunks = new T.InstancedMesh(
      kind === "bare" ? snag() : trunk(fir),
      bark,
      trees.length,
    );
    const leaves =
      kind === "bare"
        ? null
        : new T.InstancedMesh(crown(fir), foliage, trees.length);
    trees.forEach(({ x, z, height, angle }, i) => {
      plant.position.set(x, floorHeight(x, z), z);
      plant.scale.setScalar(height / 12);
      plant.rotation.y = angle;
      plant.updateMatrix();
      trunks.setMatrixAt(i, plant.matrix);
      leaves?.setMatrixAt(i, plant.matrix);
      trunks.setColorAt(i, color.setScalar(0.59 + random() * 0.63));
      for (let j = 0; j < 4; j++) {
        const a = angle + (j * tau) / 4;
        const r = 0.84 + random() * 0.89;
        const u = x + r * Math.sin(a);
        const v = z + r * Math.cos(a);
        plant.position.set(u, floorHeight(u, v) - 0.07, v);
        plant.rotation.y = a;
        plant.scale.setScalar(0.73 + random() * 1.09);
        plant.updateMatrix();
        brush.setMatrixAt(tuft++, plant.matrix);
        if (j === 0) {
          plant.position.y += 0.24;
          plant.scale.set(1.02, 0.61 + random() * 0.72, 1.14);
          plant.updateMatrix();
          thicket.setMatrixAt(shrub, plant.matrix);
          thicket.setColorAt(shrub++, color.setScalar(0.32 + 0.29 * random()));
        }
      }
    });
    parent.add(visibleGrove(trunks));
    if (leaves) {
      parent.add(visibleGrove(leaves));
    }
    return (season: Season) => {
      if (!leaves) {
        return;
      }
      const palette = seasons[season];
      for (let i = 0; i < trees.length; i++) {
        color.setHex(fir ? palette.fir : palette.oak[i % 3]);
        leaves.setColorAt(i, color.multiplyScalar(0.78 + 0.17 * (i % 4)));
      }
      if (leaves.instanceColor) {
        leaves.instanceColor.needsUpdate = true;
      }
    };
  });
  detail.add(visibleGrove(brush), visibleGrove(thicket));
  return (season: Season) => {
    shrubs.color.setHex(seasons[season].fern);
    thicket.material.color.copy(shrubs.color);
    for (const apply of woods) {
      apply(season);
    }
  };
}
