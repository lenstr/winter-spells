import { lanternGlow } from "./lanterns";
import * as T from "three";
import {
  Scenery,
  ball,
  block,
  bronze,
  candle,
  cherry,
  cone,
  cube,
  fir,
  gold,
  ivory,
  lantern,
  lightSprite,
  masonry,
  paint,
  pebble,
  randomSequence,
  ring,
  rod,
  shadow,
  snow,
  standard,
  star,
  starMap,
  timber,
  vec,
} from "./art";
import { eaves, festiveSprigs } from "./castle/arcade";
import { courtGarden, seats } from "./estate/greenery";
import { nearbyTrees } from "./estate/spruce";
import { courtyardSnow } from "./frost";
import { pine } from "./pines";
import type { Season } from "./calendar";
import { plantFlowers } from "./courtyardFlowers";
import { seasonalDecor } from "./courtyardDecor";
import { plantLawn } from "./courtyardPath";
import { plantGrove } from "./courtyardTrees";

const navy = standard(0x132b56);
const obsidian = standard(0x251427);
const carrot = standard(0xff6a16);
const jamb = masonry(0.36, 1.35);
const stone = masonry(1.6, 1.95);
const roof = standard(0x303765);
const walls = masonry(2.2, 2.4, 0xcac0d3);

function snowBumps() {
  const rand = randomSequence(66287);
  const draw = (ctx: CanvasRenderingContext2D) => {
    const pixels = ctx.createImageData(1024, 1024);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const noise = (rand() + rand() - 1) * 21;
      pixels.data[i] = 222 + noise;
      pixels.data[i + 1] = 230 + noise;
      pixels.data[i + 2] = 255 + noise;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 1024;
      const y = rand() * 1024;
      const r = rand() * 65 + 15;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rand() < 0.55 ? "#7875bb18" : "#ffffff55");
      grad.addColorStop(1, "#e3e1ff00");
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  };
  const tex = paint(1024, draw, "snow-bumps");
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function powder() {
  const floor = new T.Mesh(
    new T.PlaneGeometry(32, 38),
    new T.MeshStandardMaterial({
      bumpScale: 0.065,
      roughness: 0.7,
    }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, -0.008, 0);
  floor.material.userData.snowField = true;
  floor.receiveShadow = true;
  return floor;
}

function vault() {
  const shape = new T.Shape();
  shape.moveTo(-2.95, 0);
  shape.bezierCurveTo(-2.95, 1.3, -1.7, 2.53, 0, 3.2);
  shape.bezierCurveTo(1.7, 2.53, 2.95, 1.3, 2.95, 0);
  shape.lineTo(3.55, 0);
  shape.bezierCurveTo(3.55, 1.62, 2, 3.03, 0, 3.78);
  shape.bezierCurveTo(-2, 3.03, -3.55, 1.62, -3.55, 0);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: 0.88,
    bevelSize: 0.046,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
}
function stainedGlass() {
  const rand = randomSequence(38369);
  const texture = paint(512, (ctx) => {
    const glow = ctx.createRadialGradient(204, 327, 76, 254, 241, 373);
    glow.addColorStop(0, "#ffca6e");
    glow.addColorStop(0.69, "#ff953c");
    glow.addColorStop(0.92, "#d65915");
    glow.addColorStop(1, "#682036");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7400; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillStyle = rand() < 0.45 ? "#a442121b" : "#fff7c127";
      ctx.fillRect(x, y, rand() * 13, rand() * 5);
    }
    for (const border of [14, 33]) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#853e2b";
      ctx.strokeRect(border, 0.5 * border, 512 - 2 * border, 512 - border);
    }
    ctx.lineWidth = 4;
    for (let i = 0; i <= 12; i++) {
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(32, i * 56 - 84);
        ctx.lineTo(480, i * 56 - 84 + sign * 167);
        ctx.strokeStyle = "#9f482281";
        ctx.stroke();
      }
    }
  });
  return new T.MeshBasicMaterial({
    map: texture,
    color: new T.Color().setScalar(1.76),
  });
}
const glass = stainedGlass();
const arch = vault();
const archStone = standard(0xbd9e94);
const frame = standard(0x9b786d);
const lanternBase = masonry(0.23, 0.36);
const goldTrim = new T.TorusGeometry(1, 0.052, 6, 42);

function wreath(
  s: Scenery,
  x: number,
  y: number,
  z: number,
  rand: () => number,
) {
  festiveSprigs(s, x, y, z);
  for (let j = 0; j < 68; j++) {
    const t = j / 67;
    const xx = x + 6.6 * (t - 0.5);
    const yy = y - 0.5 * Math.sin(Math.PI * t) + rand() * 0.12;
    s.put(pebble, fir, xx, yy, z, 0.18, 0.17, 0.21, 0, 0, rand() * 0.8);
    if (j % 2 === 0) {
      s.put(pebble, snow, xx, yy + 0.138, z, 0.19, 0.075, 0.22);
    }
    if (j % 8 === 0) {
      s.put(pebble, cherry, xx, yy - 0.08, z + 0.173, 0.067);
    } else if (j % 4 === 0) {
      s.bulb(pebble, candle, xx, yy - 0.08, z + 0.173, 0.067);
    }
  }
}

function festiveBow(s: Scenery, x: number, y: number, z: number) {
  for (const a of [-1, 1]) {
    s.put(
      ball,
      cherry,
      x + a * 0.23,
      y - 0.52,
      z + 0.28,
      0.29,
      0.2,
      0.11,
      0,
      0,
      a * 0.33,
    );
    s.put(
      cube,
      cherry,
      x + a * 0.21,
      y - 0.85,
      z + 0.26,
      0.21,
      0.64,
      0.06,
      0,
      0,
      a * 0.38,
    );
  }
  s.put(ball, gold, x, y - 0.56, z + 0.4, 0.12);
}

function towerSigils() {
  const shape = new T.Shape();
  shape.absarc(0, 0, 0.54, 0.36 * Math.PI, 1.64 * Math.PI, false);
  shape.bezierCurveTo(-0.4, -0.23, -0.38, 0.31, 0.23, 0.487);
  shape.closePath();
  const moon = new T.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelSegments: 2,
    bevelSize: 0.014,
    bevelThickness: 0.018,
  });
  const profile = [
    [0, 0.38],
    [0.12, 0.38],
    [0.25, 0.27],
    [0.31, 0.04],
    [0.34, -0.2],
    [0.475, -0.37],
    [0.465, -0.42],
    [0, -0.42],
  ];
  const bell = new T.LatheGeometry(
    profile.reverse().map(([r, y]) => new T.Vector2(r, y)),
    24,
  );
  return { moon, bell };
}
const sigils = towerSigils();

function portal(s: Scenery, x: number, z: number, kind: number) {
  const surround = kind === 1 ? navy : timber;
  for (const sign of [-1, 1]) {
    s.put(block, frame, x + sign * 1.87, 1.79, z + 0.12, 0.34, 3.6, 0.41);
    s.put(rod, gold, x + sign * 1.61, 1.72, z + 0.22, 0.046, 3.44, 0.046);
    s.put(block, surround, x + sign * 1.72, 1.76, z - 0.77, 0.22, 3.54, 1.81);
    for (const y of [0.27, 1.44, 3.21]) {
      s.put(block, bronze, x + sign * 1.58, y, z - 0.75, 0.09, 0.13, 1.76);
    }
    lantern(s, x + sign * 2.15, 2.38, z + 0.24, 1.15);
  }
  const y = 4.82;
  s.put(arch, frame, x, 3.37, z + 0.05, 0.56, 0.47, 0.25);
  s.put(arch, gold, x, 3.37, z + 0.09, 0.53, 0.445, 0.23);
  s.put(block, frame, x, 3.42, z + 0.15, 3.95, 0.19, 0.41);
  s.put(cube, gold, x, 3.32, z + 0.16, 3.9, 0.065, 0.49);
  s.put(rod, surround, x, y, z + 0.275, 0.928, 0.202, 0.928, Math.PI / 2);
  s.put(goldTrim, gold, x, y, z + 0.39, 0.959);
  s.put(ring, candle, x, y, z + 0.391, 0.813);
  for (let n = 0; n < 12; n++) {
    const a = (2 * Math.PI * n) / 12;
    s.put(
      pebble,
      gold,
      x + 1.052 * Math.cos(a),
      y + 1.052 * Math.sin(a),
      z + 0.38,
      0.053,
    );
  }
  if (kind === 1) {
    s.put(sigils.moon, candle, x, y, z + 0.404);
    s.put(star, candle, x + 0.334, y + 0.146, z + 0.5, 0.168, 0.206, 0.24);
  } else {
    s.put(sigils.bell, candle, x, y + 0.072, z + 0.43, 1, 1, 0.39);
    s.put(ball, gold, x, y - 0.418, z + 0.505, 0.133);
    s.put(ring, gold, x, y + 0.48, z + 0.45, 0.15, 0.15, 0.52);
  }
}

function gallery(
  set: Scenery,
  decorations: Scenery,
  sign: number,
  rand: () => number,
) {
  set.frame
    .makeRotationY(-sign * Math.PI * 0.5)
    .setPosition(14.55 * sign, 0, 1.5);
  const frameStart = set.frame.clone();
  for (let i = -2; i <= 2; i++) {
    set.frame.copy(frameStart);
    if (i === -2 * sign) {
      const offset = new T.Matrix4().makeTranslation(-sign * 2.772, 0, 0);
      set.frame.multiply(offset).scale(vec(0.72, 1, 1));
    }
    const x = i * 6.6;
    if (i === 0) {
      set.put(cube, stone, x, 5.13, -1.6, 6.6, 3.34, 1.42);
      for (const side of [-1, 1]) {
        set.put(cube, stone, x + side * 2.48, 1.73, -1.6, 1.64, 3.46, 1.42);
      }
    } else {
      set.put(cube, stone, x, 3.39, -1.6, 6.6, 6.8, 1.42);
    }
    set.put(cube, walls, x, 9.1, -2.16, 6.6, 4.8, 2.31);
    set.put(block, ivory, x, 7.19, -0.75, 6.6, 0.37, 2.74);
    set.put(block, snow, x, 7.47, -0.74, 6.66, 0.25, 2.79);
    eaves(set, x, glass, i);
    set.put(arch, archStone, x, 3.33, -0.36);
    set.put(arch, frame, x, 3.32, 0.08, 0.936, 0.955, 0.37);
    for (const a of [-1, 1]) {
      const px = x + 1.37 * a;
      set.put(block, bronze, px, 9.38, -0.97, 1.3, 2.96, 0.21);
      set.put(cube, glass, px, 9.38, -0.84, 1, 2.67, 0.05);
      set.put(rod, bronze, px, 9.38, -0.778, 0.052, 2.78, 0.052);
      set.put(cube, bronze, px, 9.81, -0.77, 1.06, 0.092, 0.08);
      if (!i) {
        continue;
      }
      set.put(block, bronze, px, 2.73, -0.84, 1.75, 3.85, 0.29);
      set.put(cube, glass, px, 2.76, -0.68, 1.44, 3.47, 0.07);
      for (let j = 0; j < 3; j++) {
        for (const slope of [-1, 1]) {
          set.put(
            cube,
            bronze,
            px,
            1.63 + 1.13 * j,
            -0.615,
            1.85,
            0.048,
            0.045,
            0,
            0,
            slope * 0.67,
          );
        }
      }
      set.put(block, ivory, px, 0.89, -0.59, 2, 0.34, 0.77);
      set.put(ball, snow, px, 1.095, -0.51, 1.06, 0.174, 0.47);
    }
    if (!i) {
      portal(set, x, -0.69, sign === -1 ? 1 : 2);
    }
    const p = x - 3.3;
    set.put(rod, jamb, p, 1.75, 0, 0.49, 3.5, 0.49);
    for (const [h, r, length] of [
      [0.33, 0.68, 0.67],
      [0.75, 0.562, 0.25],
      [2.98, 0.56, 0.19],
      [3.3, 0.685, 0.46],
    ]) {
      set.put(rod, ivory, p, h, 0, r, length, r);
    }
    set.put(rod, bronze, p, 4.53, 0.73, 0.053, 1.98, 0.053);
    lantern(set, p, 3.47, 0.77, 1.26);
    wreath(set, x, 7.07, 0.59, rand);
    decorations.frame.copy(set.frame);
    festiveBow(decorations, x, 7.07, 0.59);
    set.put(cube, navy, p, 5.84, 0.56, 1.08, 2.94, 0.07);
    for (const a of [-1, 1]) {
      set.put(cube, gold, p + a * 0.49, 5.84, 0.613, 0.033, 2.89, 0.025);
    }
    set.put(star, gold, p, 5.7, 0.64, 0.43, 0.65, 0.3);
  }
  set.frame.identity();
  decorations.frame.identity();
}

function gift(
  set: Scenery,
  x: number,
  z: number,
  a: number,
  size: number,
  tint: T.Material,
) {
  set.put(block, tint, x, 0.45 * size, z, size, 0.91 * size, size, 0, a);
  set.put(
    block,
    tint,
    x,
    0.88 * size,
    z,
    size * 1.06,
    0.18 * size,
    size * 1.06,
    0,
    a,
  );
  for (const sign of [-1, 1]) {
    set.put(
      cube,
      gold,
      x,
      0.49 * size,
      z,
      0.15 * size,
      0.99 * size,
      1.09 * size,
      0,
      a + ((sign + 1) * Math.PI) / 4,
    );
    set.put(
      ring,
      gold,
      x + sign * 0.12 * size,
      size,
      z,
      0.15 * size,
      0.088 * size,
      0.45 * size,
      0,
      a,
      sign * 0.59,
    );
  }
}

const rolledSnow = new T.SphereGeometry(1, 28, 21);
const rose = standard(0xffa3a2);
function snowman(set: Scenery, x: number, z: number) {
  set.frame.makeRotationY(-0.44).setPosition(x, 0, z);
  for (const [y, r] of [
    [0.48, 0.61],
    [1.16, 0.464],
    [1.83, 0.385],
  ]) {
    set.put(rolledSnow, snow, 0, y, 0, r, r * 0.94, r);
  }
  for (const a of [-1, 1]) {
    set.put(
      ball,
      obsidian,
      0.147 * a,
      1.89,
      0.35,
      0.042,
      0.062,
      0.031,
      0.208,
      a * 0.4,
    );
    set.put(ball, snow, 0.147 * a - 0.007, 1.918, 0.38, 0.015);
    set.put(
      ball,
      rose,
      0.212 * a,
      1.778,
      0.319,
      0.066,
      0.034,
      0.012,
      -0.16,
      a * 0.57,
    );
    set.put(pebble, bronze, 0.093 * a, 1.67, 0.36, 0.024);
    set.beam(
      vec(0.795 * a, 1.553, 0.1),
      vec(0.845 * a, 1.679, 0.191),
      0.018,
      timber,
    );
    set.beam(vec(0.34 * a, 1.24, 0), vec(0.86 * a, 1.58, 0.11), 0.038, timber);
    set.beam(
      vec(0.71 * a, 1.48, 0.085),
      vec(0.78 * a, 1.76, 0.04),
      0.024,
      timber,
    );
  }
  for (let i = -2; i <= 2; i++) {
    set.put(pebble, obsidian, i * 0.067, 1.675 + i * i * 0.018, 0.354, 0.022);
  }
  for (let i = 0; i < 3; i++) {
    set.put(pebble, bronze, 0, 1.3 - i * 0.172, 0.452, 0.057);
  }
  set.put(cone, carrot, 0, 1.8, 0.51, 0.076, 0.4, 0.076, Math.PI * 0.5);
  set.put(rod, navy, 0, 2.14, 0, 0.51, 0.081, 0.51, 0, 0, -0.11);
  set.put(rod, navy, 0.026, 2.34, 0, 0.318, 0.43, 0.318, 0, 0, -0.11);
  set.put(rod, cherry, 0.014, 2.26, 0, 0.324, 0.117, 0.324, 0, 0, -0.11);
  set.put(ball, snow, 0.054, 2.559, 0, 0.31, 0.06, 0.31);
  set.put(star, gold, -0.074, 2.238, 0.328, 0.086);
  for (const y of [1.476, 1.547, 1.606]) {
    set.put(
      rolledSnow,
      cherry,
      0,
      y,
      0,
      0.44,
      0.081,
      0.425,
      0,
      0,
      (y - 1.55) * 0.82,
    );
  }
  for (let k = 0; k < 8; k++) {
    const a = 0.024 * k;
    set.put(
      rod,
      cherry,
      -0.446 + a,
      0.872 - a * 0.27,
      0.342 + a * 0.39,
      0.012,
      0.161,
      0.012,
      0,
      -0.4,
      -0.23,
    );
  }
  for (const delta of [0, 0.042]) {
    set.put(
      block,
      gold,
      -0.336 + delta * 0.23,
      1.014 + delta,
      0.415,
      0.191,
      0.014,
      0.022,
      0,
      -0.4,
      -0.23,
    );
  }
  set.put(
    block,
    cherry,
    -0.278,
    1.251,
    0.363,
    0.19,
    0.6,
    0.095,
    0,
    -0.4,
    -0.23,
  );
  set.frame.identity();
}

// The lantern narrows above its plinth and again at the roof. Test the
// camera against the part at eye level, leaving the full base for walkers.
const lanternProfile = [0.67, 1.3, 0.32, 2.19, 0.15, 2.48, 0];
export const courtLanterns = [
  [-5.9, 8.5, ...lanternProfile],
  [5.9, 8.5, ...lanternProfile],
  [-6, 14, ...lanternProfile],
  [6, 14, ...lanternProfile],
];
export const outsideBlocks = [
  ...seats.flatMap((z) =>
    [-12.33, 12.33].flatMap((x) =>
      [-1.79, -0.86, 0, 0.86, 1.79].map((dz) => [x, z + dz, 0.49]),
    ),
  ),
  [7.85, 4.78, 2.42],
  [4.47, 5.23, 0.83],
  [-9, -5, 1.46],
  [8, -7, 1.45],
  [-9.74, 10.66, 1.75],
  [10.23, 12.1, 1.91],
  ...courtLanterns,
];

const courtyardTrees = [
  [7.85, 4.78, 9.42],
  [-9, -5, 7.55],
  [8, -7, 6.76],
  [-9.74, 10.66, 6.66],
  [10.23, 12.1, 7.36],
];

interface CourtyardLayers {
  furnishings: T.Group;
  setSeason(season: Season): void;
}

const courtyards = new WeakMap<T.Group, CourtyardLayers>();

export function setAssemblyGrounds(root: T.Group, active: boolean) {
  const layers = courtyards.get(root);
  if (layers) {
    layers.furnishings.visible = !active;
  }
}

export function setCourtyardSeason(root: T.Group, season: Season) {
  courtyards.get(root)?.setSeason(season);
}

// A single instanced draw per group. These shadows sit just 12 mm above
// the floor. Transform in double precision before upload, as for individual
// planes, to avoid depth rounding along the edges of the paving.
function contactShadows(blocks: typeof outsideBlocks) {
  const patch = shadow(1, 1, 0.58);
  const shadows = new T.InstancedMesh(
    patch.geometry,
    patch.material,
    blocks.length,
  );
  shadows.renderOrder = patch.renderOrder;
  const local = blocks.map(([x, z, radius], i) => {
    const size = radius * 1.65;
    patch.position.set(x, 0.012, z);
    patch.scale.set(size * 2.9, size * 2.45, 1);
    patch.updateMatrix();
    shadows.setMatrixAt(i, patch.matrix);
    return patch.matrix.clone();
  });
  const views = local.map(() => new T.Matrix4());
  const parent = new T.Matrix4();
  shadows.onBeforeRender = (_renderer, _scene, camera) => {
    parent.multiplyMatrices(camera.matrixWorldInverse, shadows.matrixWorld);
    for (let i = 0; i < local.length; i++) {
      views[i].multiplyMatrices(parent, local[i]);
    }
  };
  patch.material.customProgramCacheKey = () =>
    "courtyard-shadows-" + local.length;
  patch.material.onBeforeCompile = (shader) => {
    shader.uniforms.patchView = { value: views };
    shader.vertexShader =
      `uniform mat4 patchView[${local.length}];\n` +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
        vec4 mvPosition = patchView[gl_InstanceID] * vec4(transformed, 1.);
        gl_Position = projectionMatrix * mvPosition;
        `,
      );
  };
  return shadows;
}

export function createGrounds() {
  const root = new T.Group();
  const set = new Scenery();
  const rand = randomSequence(76931);
  const winter = new T.Group();
  const garden = new T.Group();
  const decorations = new Scenery();
  const furniture = new Scenery();
  // Toggle whole batches, including their shadows and glows. The avenue,
  // trees behind the teachers and the gallery never leave the scene.
  const furnishings = new T.Group();
  const winterProps = new T.Group();
  const gardenProps = new T.Group();
  const backTrees = courtyardTrees.filter(([, z]) => z < 0);
  const sideTrees = courtyardTrees.filter(([, z]) => z > 0);
  root.add(winter, garden, furnishings);
  furnishings.add(winterProps, gardenProps);
  const snowFloor = powder();
  winter.add(snowFloor);
  garden.visible = gardenProps.visible = false;
  gallery(set, decorations, -1, rand);
  gallery(set, decorations, 1, rand);
  decorations.bake(winter);
  // The rear trees stay in place during the assembly.
  const permanent = (x: number, z: number) =>
    backTrees.some(([tx, tz]) => tx === x && tz === z);
  root.add(contactShadows(outsideBlocks.filter(([x, z]) => permanent(x, z))));
  furnishings.add(
    contactShadows(outsideBlocks.filter(([x, z]) => !permanent(x, z))),
  );
  const [firX, firZ, firHeight] = courtyardTrees[0];
  pine(decorations, firX, firZ, firHeight, Math.floor(firHeight * 831));
  nearbyTrees(winter, backTrees);
  nearbyTrees(winterProps, sideTrees.slice(1));
  for (const [x, z] of courtyardTrees) {
    const snowbanks = z > 0 ? decorations : set;
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628;
      snowbanks.put(
        ball,
        snow,
        x + Math.sin(a) * 1.31,
        0.04,
        z + Math.cos(a) * 1.31,
        1,
        0.22 + rand() * 0.21,
        1,
      );
    }
  }
  const light = lightSprite(0xffb837, 2.3, 0.88);
  light.position.set(7.85, 9.56, 4.91);
  const glint = lightSprite(0xffeaaa, 2.2, 0.9, starMap);
  glint.position.copy(light.position);
  winterProps.add(glint, light);
  snowman(decorations, 4.47, 5.23);
  for (let j = 0; j < 10; j++) {
    const a = j * 0.47 - 0.8;
    gift(
      decorations,
      7.85 + Math.sin(a) * 2.12,
      4.78 + Math.cos(a) * 2.12,
      a,
      0.41 + rand() * 0.57,
      [cherry, navy, fir][j % 3],
    );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      if (Math.abs(-11 + j * 1.23 - 1.5) < 3.2) {
        continue;
      }
      set.put(
        ball,
        snow,
        side * (13.67 + rand() * 0.52),
        0,
        -11 + j * 1.23,
        1.27,
        0.28 + rand() * 0.49,
        1.78,
      );
    }
    for (const z of [8.5, 14]) {
      const x = side * (z === 14 ? 6 : 5.9);
      furniture.put(block, lanternBase, x, 0.52, z, 0.85, 1.08, 0.85);
      furniture.put(block, ivory, x, 1.048, z, 1, 0.18, 1);
      furniture.put(block, snow, x, 1.18, z, 1.06, 0.15, 1.06);
      lantern(furniture, x, 1.63, z, 1.37);
      const flare = lightSprite(0xff983a, 2.65, 0.78);
      flare.position.set(x, 1.63, z + 0.17);
      lanternGlow(flare, new T.Vector3(0, 0, -0.17 / flare.scale.z));
      furnishings.add(flare);
    }
    for (let j = 0; j < 15; j++) {
      const x = side * (5 + rand() * 9);
      const z = -10.59 - rand();
      set.put(ball, snow, x, 0.23, z, 2, 0.41 + rand() * 0.66, 1.46);
    }
  }
  set.bake(root);

  // The wide assembly camera looks into the courtyard through the south
  // gate. Keep the complete arch, garland and approach trees in one batch
  // so the lintel cannot cross the lens as it tracks a student.
  const trees: number[][] = [];
  for (let j = -5; j <= 5; j++) {
    if (Math.abs(j) <= 1) {
      continue;
    }
    set.put(block, stone, j * 3, 1.04, 18.86, 3, 2.18, 0.85);
    set.put(block, snow, j * 3, 2.19, 18.86, 3.06, 0.23, 0.96);
    trees.push([j * 3.4, 21 + rand() * 3, 5 + rand() * 6]);
    if (j % 2 === 0) {
      lantern(set, j * 3, 2.71, 18.86, 1.46);
    }
  }
  set.frame.makeRotationY(Math.PI).setPosition(0, 0, 18.86);
  set.put(arch, archStone, 0, 3.6, -0.43, 1.11, 0.89, 1);
  set.put(arch, bronze, 0, 3.61, -0.48, 1.07, 0.85, 1.14);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      const x = sign * 3.59 * u;
      const y = 6.9 - 1.11 * u - 2.17 * u * u;
      set.put(pebble, fir, x, y, 0.48, 0.197, 0.21, 0.22, 0, 0, rand());
      set.put(pebble, snow, x, y + 0.172, 0.44, 0.226, 0.124, 0.24);
      if (i % 4 === 0) {
        set.bulb(pebble, candle, x, y, 0.667, 0.084);
      } else if (i % 2 === 0) {
        set.put(pebble, cherry, x, y, 0.667, 0.084);
      }
    }
  }
  set.put(block, stone, 0, 6.826, 0, 1.32, 1.47, 1.17);
  set.put(block, ivory, 0, 7.53, 0, 1.63, 0.23, 1.41);
  set.put(block, snow, 0, 7.718, 0, 1.68, 0.19, 1.47);
  for (const sign of [-1, 1]) {
    set.put(rod, navy, 0, 6.84, 0.636 * sign, 0.75, 0.09, 0.75, Math.PI / 2);
    set.put(goldTrim, gold, 0, 6.84, 0.704 * sign, 0.76);
  }
  lantern(set, 0, 8.392, 0, 2.1);
  for (const side of [-1, 1]) {
    const x = side * 3.93;
    set.put(cube, stone, x, 1.83, 0, 1.21, 3.68, 1.22);
    set.put(block, ivory, x, 3.61, 0, 1.61, 0.38, 1.51);
    set.put(block, snow, x, 3.86, 0, 1.66, 0.18, 1.55);
    set.put(rod, jamb, x + side * 0.49, 3.33, 0, 0.734, 6.66, 0.734);
    for (const y of [0.35, 1.17, 4.23, 6.14, 6.57]) {
      const r = y === 0.35 ? 0.98 : 0.82;
      set.put(rod, ivory, x + side * 0.49, y, 0, r, 0.227, r);
    }
    set.put(cone, roof, x + side * 0.49, 8.22, 0, 0.97, 3.36, 0.97);
    set.put(cone, snow, x + side * 0.49, 8.45, 0, 0.85, 3.047, 0.85);
    set.put(ball, gold, x + side * 0.49, 10, 0, 0.139);
    for (const face of [-1, 1]) {
      const fx = x + side * 0.498;
      set.put(cube, navy, fx, 4.735, face * 0.794, 1.09, 2.489, 0.053);
      set.put(cube, gold, fx, 6.008, face * 0.794, 1.28, 0.089, 0.117);
      for (const edge of [-1, 1]) {
        set.put(
          cube,
          gold,
          fx + 0.49 * edge,
          4.742,
          face * 0.831,
          0.028,
          2.481,
          0.058,
        );
      }
      set.put(
        star,
        gold,
        fx,
        4.84,
        face * 0.86,
        0.405,
        0.58,
        0.24,
        0,
        face < 0 ? Math.PI : 0,
      );
      lantern(set, x, 2.41, face * 0.92, 1.45);
    }
    set.put(star, candle, 0, 6.83, side * 0.74, 0.51, 0.69, 0.24);
  }
  set.frame.identity();
  courtGarden(furniture);
  nearbyTrees(furnishings, trees);
  set.bake(furnishings);
  furniture.bake(furnishings);
  decorations.bake(winterProps);

  const updateDecor = seasonalDecor(gardenProps);
  const updateFlowers = plantFlowers(gardenProps, courtyardTrees, garden);
  const updateLawn = plantLawn(garden);
  const updateSideTrees = plantGrove(gardenProps, sideTrees);
  const updateBackTrees = plantGrove(garden, backTrees, true, false);
  courtyards.set(root, {
    furnishings,
    setSeason(season) {
      winter.visible = winterProps.visible = season === "winter";
      garden.visible = gardenProps.visible = !winter.visible;
      if (season === "winter") {
        snowFloor.material.map ??= courtyardSnow();
        snowFloor.material.bumpMap ??= snowBumps();
      } else {
        updateLawn(season);
        updateSideTrees(season);
        updateBackTrees(season);
        updateDecor(season);
        updateFlowers(season);
      }
    },
  });
  return root;
}
