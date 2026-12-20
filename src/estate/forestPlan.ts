import * as T from "three";

export const forestGate = { x: -15, z: 247 };
export const motherTree = { x: -67, z: 272 };
const friendlyGlades = [
  { x: -32, z: 246 },
  { x: -61, z: 265 },
  { x: -48, z: 304 },
];
export const duelGlades = [
  { x: -55, z: 225 },
  { x: -38, z: 283 },
  { x: -89, z: 262 },
];
export const centaurGlades = [...friendlyGlades, ...duelGlades];

function trail(...points: [number, number][]) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  return path.getSpacedPoints(Math.ceil(path.getLength()));
}

// Both loops meet at the ancient tree. Keep the whole ribbon clear,
// including the shoulder used by the companion and the trailing camera.
export const trails = [
  trail(
    [9, 243],
    [-4, 247],
    [-15, 247],
    [-24, 247],
    [-37, 253],
    [-47, 267],
    [-55, 272],
    [-61, 272],
  ),
  trail(
    [-37, 253],
    [-40, 236],
    [-55, 228],
    [-72, 232],
    [-86, 244],
    [-92, 262],
    [-87, 277],
    [-76, 281],
    [-72, 277],
  ),
  trail([-47, 267], [-35, 282], [-32, 299], [-49, 311], [-72, 303], [-87, 277]),
  trail([-72, 232], [-65, 246], [-69, 258], [-67, 266]),
];

export function forestEdge(x: number, z: number) {
  const u = (x + 60) / 48;
  const v = (z - 271) / 60;
  const outline = (u ** 4 + v ** 4) ** 0.25;
  return (
    outline +
    0.034 * Math.cos(0.142 * x + 0.09 * z) +
    0.029 * Math.sin(z * 0.287 - x * 0.07)
  );
}

// Fade the canopy shade at the tree line and while flying above it.
export function canopyShade(pos: T.Vector3) {
  if (pos.z < 196 || pos.x > 0 || pos.z > 348 || pos.x < -122) {
    return 0;
  }
  const cover =
    1 - T.MathUtils.smoothstep(forestEdge(pos.x, pos.z), 0.73, 1.14);
  return cover * (1 - T.MathUtils.smoothstep(pos.y, 7, 21));
}

function woodland() {
  let seed = 9107;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const route = trails.flat();
  const trees: {
    x: number;
    z: number;
    height: number;
    radius: number;
    fir: boolean;
    bare: boolean;
    angle: number;
  }[] = [];
  for (let n = 0; n < 4680; n++) {
    const x = -107 + random() * 96;
    const z = 211 + random() * 119;
    if (forestEdge(x, z) > 1) {
      continue;
    }
    const nearTree = Math.hypot(x - motherTree.x, z - motherTree.z);
    const nearGate = Math.hypot(x - forestGate.x, z - forestGate.z);
    if (
      nearTree < 11.6 ||
      nearGate < 7.2 ||
      friendlyGlades.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 4.2 ** 2) ||
      route.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 12.25)
    ) {
      continue;
    }
    const height = 10.1 + random() * 6.7;
    if (
      trees.some(
        (t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (1.96 + height * 0.073) ** 2,
      )
    ) {
      continue;
    }
    const fir = random() < 0.33;
    const bare = !fir && random() < 0.32;
    trees.push({
      x,
      z,
      height: bare ? height * 0.72 : height,
      radius: height * (fir || bare ? 0.035 : 0.051),
      fir,
      bare,
      angle: random() * Math.PI * 2,
    });
  }
  // Cut space for the duel camera after planting. This preserves the seed
  // sequence and all the familiar trees along the rest of the trails.
  return trees.filter(({ x, z }) => {
    if (duelGlades.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 6.2 ** 2)) {
      return false;
    }
    // Open the view onto the hollow oak at the last bend of the main path.
    const east = x - motherTree.x;
    const sightline = motherTree.z - 0.35 * east;
    return east < 0 || east > 23 || Math.abs(z - sightline) > 4.64;
  });
}

export const woodlandTrees = woodland();

export const forestObstacles: number[][] = [
  [motherTree.x, motherTree.z, 3.35],
  [forestGate.x, forestGate.z - 3.88, 0.93],
  [forestGate.x, forestGate.z + 3.88, 0.93],
  ...centaurGlades.map(({ x, z }) => [x, z, 0.88]),
  ...woodlandTrees.map(({ x, z, radius }) => [x, z, radius]),
];
