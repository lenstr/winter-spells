import * as T from "three";
import { mist, starMap, tau } from "../art";
import type { Point } from "../land";
import { bake, block, group, star, surface } from "../rooms/workshop";
import { floorLevel } from "./palacePassage";
import { wingMosaicAt, type WingMosaic } from "./wingPlan";

const { smoothstep } = T.MathUtils;
const sparks = [0xffc64b, 0x3bfdf4, 0xff6ba5, 0xb884ff];

// One moving particle buffer supplies both the star-shaped highlights
// and their softer halos. Only the currently lit mosaic uploads positions.
function stardust(
  root: T.Group,
  count: number,
  size: number,
  colours: number[],
  trailLength = 1,
) {
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
  positions.setUsage(T.DynamicDrawUsage);
  const coloursByPoint = new T.BufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) {
    const colour = new T.Color(
      colours[Math.floor(i / trailLength) % colours.length],
    );
    colour.multiplyScalar((1 - (i % trailLength) / trailLength) ** 1.5);
    coloursByPoint.setXYZ(i, colour.r, colour.g, colour.b);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", coloursByPoint);
  function layer(map: T.Texture, extent: number) {
    const material = new T.PointsMaterial({
      map,
      size: extent,
      depthWrite: false,
      transparent: true,
      vertexColors: true,
      blending: T.AdditiveBlending,
    });
    const stars = new T.Points(geometry, material);
    stars.frustumCulled = false;
    root.add(stars);
    return material;
  }
  const glow = layer(mist, 2.2 * size);
  const stars = layer(starMap, size);
  return {
    positions,
    show(intensity: number, visible = count) {
      geometry.setDrawRange(0, visible);
      positions.needsUpdate = true;
      glow.opacity = intensity * 0.52;
      stars.opacity = intensity;
    },
  };
}

function books(root: T.Group) {
  // Rotate two copies of a single leaf about the spine, like wings.
  const half = new T.Group();
  const cover = surface(0x3371b7);
  const gold = surface(0xffcb50);
  const paper = surface(0xfff1c8);
  block(half, cover, 0.216, -0.047, 0, 0.432, 0.05, 0.575);
  block(half, paper, 0.205, 0.005, 0, 0.397, 0.057, 0.538);
  block(half, gold, 0.396, -0.075, 0, 0.034, 0.014, 0.569);
  star(half, gold, 0.194, -0.077, 0, 0.135).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    block(
      half,
      cover,
      0.205,
      0.038,
      i * 0.064 - 0.16,
      i % 3 ? 0.264 : 0.171,
      0.009,
      0.015,
    );
  }
  const binding = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.54,
    emissive: 0x1d1415,
  });
  bake(half, undefined, (mat) => ({ material: binding, tint: mat.color }));
  const copies = 4;
  const pages = new T.InstancedMesh(
    (half.children[0] as T.Mesh).geometry,
    binding,
    2 * copies,
  );
  pages.frustumCulled = false;
  root.add(pages);
  const trace = stardust(root, copies * 6, 0.136, [0x80eaff, 0xffdb73], 6);
  const leaf = new T.Object3D();
  return (t: number, strength: number) => {
    for (let i = 0; i < copies; i++) {
      const orbit = t * 0.92 + (i * tau) / copies;
      const beat = t * 5 + i * 1.78;
      const radius = 1.59 + 0.19 * Math.sin(beat * 0.46);
      const height =
        1.84 + 0.69 * Math.sin(2 * orbit + i) + 0.13 * Math.cos(beat);
      leaf.position.set(
        radius * Math.sin(orbit),
        height,
        radius * Math.cos(orbit),
      );
      leaf.scale.setScalar(strength * (0.78 + 0.09 * i));
      const flap = 0.36 + 0.42 * Math.sin(beat);
      for (let side = 0; side < 2; side++) {
        leaf.rotation.set(0, orbit + Math.PI * side, flap, "YXZ");
        leaf.updateMatrix();
        pages.setMatrixAt(2 * i + side, leaf.matrix);
      }
      for (let k = 0; k < 6; k++) {
        const angle = orbit - 0.11 - k * 0.048;
        trace.positions.setXYZ(
          i * 6 + k,
          radius * Math.sin(angle),
          height - k * 0.052 + Math.cos(beat + k) * 0.064,
          radius * Math.cos(angle),
        );
      }
    }
    pages.instanceMatrix.needsUpdate = true;
    trace.show(strength);
  };
}

function gems(root: T.Group) {
  const count = 26;
  const jewels = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      metalness: 0.24,
      roughness: 0.16,
      flatShading: true,
      emissive: 0x260d19,
    }),
    count,
  );
  for (let i = 0; i < count; i++) {
    jewels.setColorAt(
      i,
      new T.Color(sparks[i % sparks.length]).multiplyScalar(1.75),
    );
  }
  jewels.frustumCulled = false;
  root.add(jewels);
  const glints = stardust(root, count, 0.26, sparks);
  const gem = new T.Object3D();
  return (t: number, strength: number) => {
    for (let i = 0; i < count; i++) {
      const progress = (t * (0.38 + 0.04 * (i % 4)) + i * 0.618) % 1;
      const angle = i * 2.4 + t * 0.47 + progress * 0.74;
      const radius = 1.19 + 0.245 * (i % 5);
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const y = 3.46 - 3.32 * progress * progress;
      const gleam = Math.cos(progress * 13 + i);
      const size =
        (0.072 + 0.018 * (i % 4)) *
        strength *
        Math.sin(progress * Math.PI) ** 0.4;
      gem.position.set(x, y, z);
      gem.scale.set(1, 1.56, 1).multiplyScalar(Math.max(0.001, size));
      gem.rotation.set(0.44 * Math.sin(angle), t * 3 + i, gleam * 0.39);
      gem.updateMatrix();
      jewels.setMatrixAt(i, gem.matrix);
      glints.positions.setXYZ(i, x + size * gleam, y + size * 1.36, z);
    }
    jewels.instanceMatrix.needsUpdate = true;
    glints.show(strength);
  };
}

// A diving whale with a forked tail, fins, eye and a spout of stars.
// The tail flexes as the light travels round the outline.
function whale(root: T.Group) {
  const outline = [
    [-1.1, 0.04, 0],
    [-0.45, 0.31, 0.11],
    [0.12, 0.55, 0.01],
    [0.86, 0.61, 0],
    [1.32, 0.38, 0.08],
    [1.44, -0.16, 0],
    [1.1, -0.45, 0.14],
    [0.47, -0.59, 0.22],
    [0.11, -0.49, 0.21],
    [-0.46, -0.31, 0.15],
    [-1.1, 0.04, 0],
    [-1.67, -0.12, 0],
    [-1.47, 0.22, 0.02],
    [-1.66, 0.67, -0.07],
    [-1.24, 0.5, 0.05],
    [-1.1, 0.04, 0],
    [0.47, -0.59, 0.22],
    [0.09, -0.94, 0.41],
    [-0.38, -0.88, 0.38],
    [0.11, -0.49, 0.21],
    [0.94, 0.068, 0.23],
    [0.65, 0.74, 0],
    [0.42, 1.04, 0.01],
    [0.12, 1, 0],
    [0.83, 1.09, 0],
    [1.12, 1.16, 0],
  ];
  const body = group(root, 0.13, 2.18, -1.34);
  const stars = stardust(
    body,
    outline.length,
    0.284,
    [0xb1ffff, 0xffdc92, 0x71fdff],
  );
  const threads = new T.BufferGeometry();
  threads.setAttribute("position", stars.positions);
  // Skip the joins between independent strokes, including the whale's eye.
  const links: number[] = [];
  for (let i = 1; i < outline.length; i++) {
    if (![16, 20, 21, 24].includes(i)) {
      links.push(i - 1, i);
    }
  }
  threads.setIndex(links);
  const thread = new T.LineBasicMaterial({
    color: 0x7affff,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const lines = new T.LineSegments(threads, thread);
  lines.frustumCulled = false;
  body.add(lines);
  return (t: number, strength: number) => {
    body.rotation.y = 0.54 * Math.sin(t * 0.76);
    body.rotation.z = 0.12 * Math.cos(t * 1.73);
    body.position.y = 2.21 + 0.12 * Math.sin(t * 1.8);
    body.position.x = 0.24 + 0.31 * Math.sin(t * 1.08);
    for (let i = 0; i < outline.length; i++) {
      const [x, y, z] = outline[i];
      const tail = Math.max(0, -x - 0.34);
      stars.positions.setXYZ(
        i,
        x,
        y + tail * 0.183 * Math.sin(t * 3 + x),
        z + tail * 0.24 * Math.cos(t * 3 + x),
      );
    }
    const visible = Math.min(outline.length, 2 + Math.floor(t * 16));
    stars.show(strength, visible);
    thread.opacity = strength * 0.88;
    let length = 0;
    while (length < links.length && links[length + 1] < visible) {
      length += 2;
    }
    threads.setDrawRange(0, length);
  };
}

function waltz(root: T.Group) {
  // Three couples turn about their partners as they circle the dance floor.
  const dancers = 6;
  const length = 23;
  const tones = [0xffad5c, 0x6df7ff, 0xff679d, 0xffd787, 0xa08dff, 0x65fff2];
  const lights = stardust(root, dancers, 0.585, tones);
  const tails = stardust(root, dancers * length, 0.148, tones, length);
  return (t: number, strength: number) => {
    for (let i = 0; i < dancers; i++) {
      const pair = Math.floor(i / 2);
      for (let j = 0; j < length; j++) {
        const step = t - j * 0.024;
        const orbit = (pair * tau) / 3 + step * 0.96;
        const spin = step * 3.64 + i * Math.PI;
        const radius = 1.72 + 0.38 * Math.cos(3 * orbit);
        const x = radius * Math.cos(orbit) + 0.48 * Math.sin(spin);
        const z = radius * Math.sin(orbit) + 0.48 * Math.cos(spin);
        const y =
          1.48 +
          0.74 * Math.cos(step * 1.65 + pair) +
          0.36 * Math.sin(spin) -
          0.011 * j;
        if (j === 0) {
          lights.positions.setXYZ(i, x, y, z);
        }
        tails.positions.setXYZ(i * length + j, x, y, z);
      }
    }
    lights.show(strength);
    tails.show(0.61 * strength);
  };
}

const spells = { books, gems, whale, waltz };
const tints = {
  books: 0x79ffff,
  gems: 0xffb352,
  whale: 0x91baff,
  waltz: 0xff7cb6,
};

function enchant(root: T.Group, mosaic: WingMosaic) {
  const scene = group(root, mosaic.x, floorLevel + 0.016, mosaic.z);
  scene.name = mosaic.title;
  const ring = new T.Mesh(
    new T.RingGeometry(0.948, 1, 64),
    new T.MeshBasicMaterial({
      color: tints[mosaic.id],
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
  const play = spells[mosaic.id](scene);
  // Effects first appear after the underwater camera layer has been set.
  scene.traverse((part) => {
    part.layers.mask = root.layers.mask;
  });
  return {
    scene,
    mosaic,
    update(elapsed: number, strength: number) {
      const pulse = 0.5 + 0.5 * Math.cos(elapsed * 3.16);
      ring.scale.setScalar(mosaic.radius * (0.89 + 0.1 * pulse));
      ring.material.opacity = strength * (0.4 + 0.54 * pulse);
      play(elapsed, strength);
    },
  };
}

export function wingMagic(root: T.Group) {
  const visited = new Map<WingMosaic, ReturnType<typeof enchant>>();
  let current: ReturnType<typeof enchant> | undefined;
  let entered = 0;
  let lastOnStone = 0;
  const fade = 0.39;

  return (t: number, swimmer: Point) => {
    const target = wingMosaicAt(swimmer);
    const finished = target
      ? target !== current?.mosaic
      : t - lastOnStone >= fade;
    if (current && (finished || t < lastOnStone)) {
      current.scene.visible = false;
      current = undefined;
    }
    if (target) {
      if (!current) {
        current = visited.get(target);
        if (!current) {
          current = enchant(root, target);
          visited.set(target, current);
        }
        current.scene.visible = true;
        entered = t;
      }
      lastOnStone = t;
    }
    if (!current) {
      return;
    }
    const departure = t - lastOnStone;
    const age = t - entered;
    const strength =
      smoothstep(age + 0.075, 0, 0.43) * (1 - smoothstep(departure, 0, fade));
    current.update(age, strength);
  };
}
