import * as T from "three";
import {
  Scenery,
  cube,
  lit,
  masonry,
  mist,
  randomSequence,
  standard,
  tau,
  vec,
} from "./art";

const slate = standard(0x263459);
const slateTrim = standard(0x4a5578);
const limestone = standard(0x68688a);
const limestoneTrim = standard(0x9396bd);
const snow = standard(0xe4eeff);
const fir = standard(0x123348);
const frost = standard(0x91aace);
const lamp = lit(0xffaf4f, 5.25);
const windowLight = lit(0xffbc53, 3.8);
const glass = lit(0xff7150, 1.58);
const stone = masonry(3, 10, 0xabafca);
const wall = new T.CylinderGeometry(1, 1, 1, 16);
const roof = new T.ConeGeometry(1, 1, 16);

function archedWindow() {
  const shape = new T.Shape();
  shape.moveTo(-0.5, -0.5);
  shape.lineTo(-0.5, 0.19);
  shape.quadraticCurveTo(-0.47, 0.4, 0, 0.5);
  shape.quadraticCurveTo(0.47, 0.4, 0.5, 0.19);
  shape.lineTo(0.5, -0.5);
  shape.closePath();
  return new T.ShapeGeometry(shape, 4);
}

function viaductArch() {
  const shape = new T.Shape();
  shape.moveTo(-2.01, -16);
  shape.lineTo(-1.59, -16);
  shape.lineTo(-1.59, -2.72);
  shape.bezierCurveTo(-1.59, -0.52, 1.59, -0.52, 1.59, -2.72);
  shape.lineTo(1.59, -16);
  shape.lineTo(2.01, -16);
  shape.lineTo(2.01, 0);
  shape.lineTo(-2.01, 0);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: 1.55,
    curveSegments: 9,
    bevelEnabled: false,
  });
}

const windowPane = archedWindow();
const arch = viaductArch();

function bridge(set: Scenery, height: number) {
  for (let i = -8; i < 8; i++) {
    const x = i * 4;
    set.put(arch, limestone, x + 2, height, -32.82);
    set.put(cube, slateTrim, x + 2, height - 0.18, -32, 4, 0.228, 2.1);
    set.put(cube, limestoneTrim, x + 2, height + 0.244, -32, 4, 0.52, 1.92);
    set.put(cube, snow, x + 2, height + 0.553, -32, 4, 0.118, 2.058);
    set.put(cube, slateTrim, x, height - 1.48, -31.12, 0.824, 2.861, 0.402);
    set.put(cube, limestoneTrim, x, height - 0.81, -31.06, 1.02, 0.244, 0.51);
    set.put(cube, limestone, x, height + 0.629, -31.3, 0.576, 0.554, 0.511);
    set.put(cube, lamp, x, height + 1.084, -31.3, 0.289, 0.511, 0.267);
    set.put(roof, snow, x, height + 1.439, -31.3, 0.344, 0.294, 0.344);
  }
}

function turret(
  set: Scenery,
  x: number,
  y: number,
  z: number,
  radius: number,
  rand: () => number,
) {
  const height = 21 + y;
  set.put(wall, stone, x, y - height / 2, z, radius, height, radius);
  for (const [delta, w, h] of [
    [-0.26, 1.131, 0.292],
    [-2.477, 1.08, 0.214],
    [-5.112, 1.069, 0.182],
  ]) {
    set.put(wall, limestoneTrim, x, y + delta, z, w * radius, h, w * radius);
  }
  for (let level = 0; level < 4; level++) {
    const count = radius > 1.8 ? 7 : 4;
    const floor = y - 1.447 - level * 2.661;
    const size = radius > 1.8 ? 0.432 : 0.328;
    for (let i = 0; i < count; i++) {
      const angle = ((i - (count - 1) / 2) * 2.77) / count;
      const dx = Math.sin(angle);
      const dz = Math.cos(angle);
      const light = rand() < 0.17 ? slate : rand() < 0.23 ? glass : windowLight;
      const mount = radius + 0.036;
      set.put(
        windowPane,
        slate,
        x + dx * mount,
        floor,
        z + dz * mount,
        size * 1.418,
        1.69,
        1,
        0,
        angle,
      );
      set.put(
        windowPane,
        light,
        x + dx * (mount + 0.026),
        floor,
        z + dz * (mount + 0.026),
        size,
        1.377,
        1,
        0,
        angle,
      );
      if (level === 0 && count > 4) {
        set.put(
          cube,
          slateTrim,
          x + dx * (mount + 0.047),
          floor + 0.22,
          z + dz * (mount + 0.047),
          size,
          0.054,
          0.04,
          0,
          angle,
        );
      }
    }
  }
  const cap = radius * 1.21;
  const rise = radius * (2.71 + rand() * 1.23);
  set.put(roof, slate, x, y + rise / 2, z, cap, rise, cap);
  set.put(wall, slateTrim, x, y, z, cap, 0.189, cap);
  set.put(wall, snow, x, y + 0.123, z, cap * 1.02, 0.138, cap * 1.02);
  set.put(
    roof,
    snow,
    x,
    y + rise * 0.762,
    z,
    cap * 0.544,
    rise * 0.529,
    cap * 0.544,
  );
  for (let i = 0; i < 5; i++) {
    const angle = (i - 2) * 0.579;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    const offset = cap * 0.917;
    const dormerX = x + dx * offset;
    const dormerZ = z + dz * offset;
    set.put(
      cube,
      slateTrim,
      dormerX,
      y + 0.672,
      dormerZ,
      0.55,
      0.988,
      0.428,
      0,
      angle,
    );
    set.put(
      windowPane,
      windowLight,
      dormerX + 0.225 * dx,
      y + 0.663,
      dormerZ + 0.225 * dz,
      0.284,
      0.58,
      1,
      0,
      angle,
    );
    set.put(roof, snow, dormerX, y + 1.403, dormerZ, 0.457, 0.791, 0.457);
  }
  if (radius > 1.8) {
    for (let i = 0; i < 4; i++) {
      const angle = (i - 1.5) * 0.763;
      const dx = Math.sin(angle);
      const dz = Math.cos(angle);
      const ledge = cap * 0.672;
      const rim = y + rise * 0.342;
      set.put(
        cube,
        slateTrim,
        x + ledge * dx,
        rim,
        z + ledge * dz,
        0.392,
        0.75,
        0.377,
        0,
        angle,
      );
      set.put(
        windowPane,
        windowLight,
        x + (ledge + 0.192) * dx,
        rim,
        z + (ledge + 0.192) * dz,
        0.228,
        0.504,
        1,
        0,
        angle,
      );
      set.put(
        roof,
        snow,
        x + ledge * dx,
        rim + 0.627,
        z + ledge * dz,
        0.354,
        0.544,
        0.354,
      );
    }
  }
  const finial = y + rise * 1.022;
  set.put(cube, slate, x, finial + 0.463, z, 0.071, 1.168, 0.071);
  set.put(roof, lamp, x, finial + 1.06, z, 0.106, 0.263, 0.106);
  return vec(x, finial + 0.967, z).applyMatrix4(set.frame);
}

function battlements(
  set: Scenery,
  side: number,
  rand: () => number,
  flags: T.Vector3[],
) {
  const bridgeHeight = side === 0 ? 0.231 : side === 1 ? 1.52 : -1.55;
  bridge(set, bridgeHeight);
  const clusters = side === 0 ? [-24, 22] : [-20, 8];
  for (const x of clusters) {
    const height = side === 0 ? (x > 0 ? 7.04 : 3.26) : 4.23 + rand() * 4.29;
    const z = -32.212;
    const r = 1.987 + rand() * 0.411;
    flags.push(turret(set, x, height, z, r, rand));
    const direction = x > 0 ? 1 : -1;
    turret(set, x - direction * 2.713, height - 1.468, z - 1.344, 1.199, rand);
    turret(set, x + direction * 2.893, height - 1.174, z + 1.897, 1.054, rand);
    flags.push(
      turret(set, x - 4.237 * direction, height + 1.455, z - 5.73, 1.842, rand),
    );
    set.put(
      cube,
      limestone,
      x,
      height / 2 - 5.3,
      z - 3.134,
      9.443,
      height + 6.734,
      5.15,
    );
    set.put(cube, snow, x, height - 1.91, z - 3.128, 9.712, 0.313, 5.319);
  }
}

// Bake several sloping sprays into each whorl, then instance it at different
// widths and rotations to avoid a stack of concentric cones.
function pineLayers() {
  const positions: number[] = [];
  const rand = randomSequence(81);
  const sprigs = 8;
  const apex = vec(0, 1, 0);
  for (let i = 0; i < sprigs; i++) {
    const angle = (i * tau) / sprigs;
    const reach = 0.793 + rand() * 0.292;
    function point(offset: number, r: number, y: number) {
      return vec(
        Math.sin(angle + offset) * reach * r,
        y,
        Math.cos(angle + offset) * reach * r,
      );
    }
    const root = point(0, 0.606, 0.391);
    const left = point(-0.51, 0.628, -0.114);
    const right = point(0.49, 0.621, -0.097);
    const tip = point(0, 1.064, rand() * 0.18);
    for (const vertex of [
      apex,
      left,
      root,
      apex,
      root,
      right,
      left,
      tip,
      root,
      root,
      tip,
      right,
    ]) {
      positions.push(vertex.x, vertex.y, vertex.z);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

const branches = pineLayers();

function forest(set: Scenery, rand: () => number) {
  const hill = new T.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 38; i++) {
    const angle = (tau * i) / 38;
    const radius = 18 + rand() * 6.68;
    const terrain = -4.883 + 1.118 * Math.sin(angle * 7) + rand() * 0.716;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    set.put(hill, snow, x, terrain - 5.011, z, 7.88, 5.469, 7.19);
    for (let tree = 0; tree < 6; tree++) {
      const px = x + (rand() - 0.5) * 7.412;
      const pz = z + (rand() - 0.5) * 7.412;
      const h = 4.14 + rand() ** 1.322 * 5.863;
      for (let layer = 0; layer < 7; layer++) {
        const w = h * (0.236 - 0.029 * layer);
        const y = terrain - 1.068 + h * 0.127 * layer;
        const yaw = layer * 0.311 + rand() * 0.216;
        const depth = h * (0.211 - layer * 0.009);
        set.put(branches, fir, px, y, pz, w, depth, w, 0, yaw);
        if (layer === 6 || rand() > 0.168) {
          const width = w * (0.712 + rand() * 0.147);
          set.put(
            branches,
            frost,
            px,
            y + h * 0.039,
            pz,
            width,
            depth * 0.928,
            width,
            0,
            yaw,
          );
        }
      }
    }
  }
}

function pennants(root: T.Group, tips: T.Vector3[]) {
  const geometry = new T.BufferGeometry();
  const rows = 9;
  const positions = new T.BufferAttribute(
    new Float32Array(tips.length * rows * 6),
    3,
  );
  const indices: number[] = [];
  tips.forEach((tip, index) => {
    for (let col = 0; col < rows; col++) {
      const p = col / (rows - 1);
      const vertex = (index * rows + col) * 2;
      positions.setXYZ(vertex, tip.x + p * 1.87, tip.y, tip.z);
      positions.setXYZ(
        vertex + 1,
        tip.x + p * 1.87,
        tip.y - (1 - p) * 0.778,
        tip.z,
      );
      if (col < rows - 1) {
        indices.push(
          vertex,
          vertex + 1,
          vertex + 2,
          vertex + 1,
          vertex + 2,
          vertex + 3,
        );
      }
    }
  });
  geometry.setAttribute("position", positions);
  geometry.setIndex(indices);
  const flags = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ color: 0xc11942, side: T.DoubleSide }),
  );
  root.add(flags);
  return (time: number) => {
    tips.forEach((tip, index) => {
      for (let col = 0; col < rows; col++) {
        const p = col / (rows - 1);
        const vertex = (index * rows + col) * 2;
        const wave = time * 5.163 - p * 7.9 + index;
        const y = tip.y + 0.166 * p * Math.sin(wave);
        const z = tip.z + 0.336 * p * Math.cos(wave);
        positions.setY(vertex, y);
        positions.setY(vertex + 1, y - (1 - p) * 0.778);
        positions.setZ(vertex, z);
        positions.setZ(vertex + 1, z);
      }
    });
    positions.needsUpdate = true;
  };
}

function fireworks(root: T.Group) {
  const rand = randomSequence(1205);
  const sites = [
    [-12.7, 9.4, -28.3],
    [15.4, 7.5, -27.9],
    [28, 9, -12],
    [21, 11, 26],
    [-23, 8, 25],
    [-29, 7, 5],
  ];
  const palette = [0xff86d5, 0xffcb65, 0x71dcff];
  const sparks = Array.from({ length: 96 }, () => {
    const angle = rand() * tau;
    const scale = 1.3 + rand() * 2.9;
    return vec(
      Math.sin(angle) * scale,
      Math.cos(angle) * scale,
      (rand() - 0.5) * scale,
    );
  });
  const points = new T.BufferGeometry();
  const positions = new T.BufferAttribute(
    new Float32Array(sparks.length * sites.length * 3),
    3,
  );
  const colors = new T.BufferAttribute(
    new Float32Array(positions.count * 3),
    3,
  );
  points.setAttribute("position", positions);
  points.setAttribute("color", colors);
  const embers = new T.Points(
    points,
    new T.PointsMaterial({
      map: mist,
      size: 0.443,
      fog: false,
      transparent: true,
      opacity: 0.927,
      depthWrite: false,
      vertexColors: true,
      blending: T.AdditiveBlending,
    }),
  );
  embers.frustumCulled = false;
  root.add(embers);
  const color = new T.Color();
  return (time: number) => {
    for (const [site, [x, y, z]] of sites.entries()) {
      const clock = time + site * 3.1;
      const phase = clock % 8.76;
      const tone = (site + Math.floor(clock / 8.76)) % palette.length;
      const decay = Math.max(0, 1 - (phase - 0.51) / 1.973);
      const rise = Math.min(phase / 0.51, 1);
      const spread = 1 - Math.exp(-Math.max(0, phase - 0.51) * 1.947);
      for (let j = 0; j < sparks.length; j++) {
        const i = site * sparks.length + j;
        const spark = sparks[j];
        const py =
          y -
          (1 - rise) * 9.619 +
          spark.y * spread -
          0.872 * (phase - 0.51) ** 2;
        positions.setXYZ(i, x + spark.x * spread, py, z + spark.z * spread);
        const strength =
          phase < 0.51
            ? j === 0
              ? 6
              : 0
            : decay * (4.39 + 1.447 * Math.cos(14 * time + j));
        color.setHex(palette[tone]).multiplyScalar(strength);
        colors.setXYZ(i, color.r, color.g, color.b);
      }
    }
    positions.needsUpdate = true;
    colors.needsUpdate = true;
  };
}

export function createValley() {
  const root = new T.Group();
  const scenery = new Scenery();
  const rand = randomSequence(411);
  const tips: T.Vector3[] = [];
  forest(scenery, randomSequence(718));
  for (let side = 0; side < 4; side++) {
    scenery.frame.makeRotationY((side * tau) / 4);
    battlements(scenery, side, rand, tips);
  }
  scenery.bake(root);
  for (const child of root.children) {
    child.castShadow = false;
    child.receiveShadow = false;
  }
  const flutter = pennants(root, tips);
  const fire = fireworks(root);
  function update(time: number) {
    flutter(time);
    fire(time);
  }
  update(0);
  return { root, update };
}
