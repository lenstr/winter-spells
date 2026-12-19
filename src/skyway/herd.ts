import * as T from "three";
import { mist, plane, randomSequence, tau } from "../art";
import { Parts, type Point } from "../character/model";

type Kind = "cow" | "sheep";
const caramel = 0x9f4d28;
const espresso = 0x402834;
const milk = 0xfff0ce;
const fleece = 0xfff9df;
const nose = 0xf49881;
const dark = 0x261731;

function oval(
  parts: Parts,
  centre: Point,
  radii: Point,
  tint: number,
  tilt = 0,
  detail = 7,
) {
  const shape = new T.SphereGeometry(1, detail, Math.ceil(detail / 2));
  shape
    .scale(...radii)
    .rotateZ(tilt)
    .translate(...centre);
  return parts.add(shape, tint);
}

// Each prototype is baked once, then reused by every pasture on the route.
function geometry(parts: Parts) {
  const prototype = new T.Group();
  parts.attach(prototype);
  return (prototype.children[0] as T.Mesh).geometry;
}

function cowBody() {
  const parts = new Parts();
  const back = oval(parts, [0, 1.34, 0], [0.84, 0.84, 1.31], milk, 0, 24);
  const position = back.getAttribute("position");
  const coat = back.getAttribute("color");
  const brown = new T.Color(caramel);
  const cream = new T.Color(milk);
  const blend = new T.Color();
  // Patches wrap around both flanks and the spine, visible in a flyover.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i) - 1.34;
    const z = position.getZ(i);
    const band =
      z + 0.083 * Math.sin(4.8 * x + 1.6 * y) + 0.07 * Math.sin(5.5 * y + z);
    const saddle = (x - 0.31) ** 2 + (band - 0.4) ** 2 + 0.46 * (y - 0.48) ** 2;
    const flank = (x + 0.69) ** 2 + (band - 0.19) ** 2 + (y - 0.16) ** 2;
    const edge = Math.min(band + 0.64, saddle - 0.48, flank - 0.184);
    blend.lerpColors(brown, cream, T.MathUtils.smoothstep(edge, -0.151, 0.151));
    coat.setXYZ(i, blend.r, blend.g, blend.b);
  }
  parts.cord(
    [
      [0, 1.7, -1.13],
      [0.22, 1.47, -1.39],
      [0.36, 0.96, -1.42],
      [0.51, 0.75, -1.34],
    ],
    0.064,
    caramel,
    "satin",
    5,
    6,
  );
  oval(parts, [0.52, 0.68, -1.32], [0.125, 0.24, 0.12], espresso, -0.45);
  return geometry(parts);
}

function sheepBody() {
  const parts = new Parts();
  oval(parts, [0, 1, 0], [0.79, 0.77, 1], milk, 0, 12);
  for (let i = 0; i < 10; i++) {
    const angle = (i * tau) / 10;
    oval(
      parts,
      [
        0.61 * Math.sin(angle),
        1.04 + 0.075 * Math.sin(angle * 3),
        0.77 * Math.cos(angle),
      ],
      [0.365, 0.406, 0.392],
      fleece,
    );
  }
  for (const z of [-0.5, 0, 0.5]) {
    for (const side of [-1, 1]) {
      oval(
        parts,
        [0.296 * side, 1.404 - z * z * 0.52, z],
        [0.382, 0.44, 0.415],
        fleece,
      );
    }
  }
  oval(parts, [0, 0.91, -1.104], [0.24, 0.26, 0.24], milk);
  return geometry(parts);
}

// Face forward along +Z. This local origin is the neck joint, so the
// muzzle can reach the grass while the shoulders stay inside the body.
function face(cow: boolean) {
  const parts = new Parts();
  const coat = cow ? caramel : espresso;
  oval(parts, [0, 0, 0.3], [0.41, 0.42, 0.61], coat);
  oval(parts, [0, 0.1, 0.72], [0.54, 0.58, 0.54], coat, 0, 12);
  const scarf = new T.TorusGeometry(0.445, 0.069, 5, 14).translate(0, 0, 0.295);
  parts.add(scarf, cow ? 0xc22535 : 0x148984);
  oval(parts, [0, -0.451, 0.346], [0.133, 0.14, 0.127], 0xffb32e);
  if (cow) {
    oval(parts, [0, 0.27, 1.101], [0.146, 0.336, 0.112], milk);
  } else {
    for (const i of [-1, 0, 1]) {
      oval(
        parts,
        [0.284 * i, 0.55 - i * i * 0.058, 0.747],
        [0.283, 0.245, 0.357],
        fleece,
      );
    }
  }
  oval(
    parts,
    [0, -0.154, 1.13],
    [0.466, 0.319, 0.31],
    cow ? nose : 0x724149,
    0,
    10,
  );
  for (const side of [-1, 1]) {
    const tilt = (cow ? 0.34 : -0.32) * side;
    oval(parts, [0.63 * side, 0.31, 0.627], [0.34, 0.152, 0.18], coat, tilt);
    oval(parts, [0.676 * side, 0.337, 0.717], [0.19, 0.085, 0.123], nose, tilt);
    if (cow) {
      parts.cord(
        [
          [side * 0.31, 0.41, 0.618],
          [side * 0.5, 0.624, 0.543],
          [side * 0.559, 0.86, 0.56],
        ],
        [0.156, 0.101, 0.012],
        milk,
        "satin",
        6,
        4,
      );
    }
    oval(parts, [0.326 * side, 0.207, 1.123], [0.102, 0.134, 0.076], dark);
    oval(parts, [0.326 * side, 0.257, 1.18], [0.039, 0.042, 0.036], fleece);
    oval(
      parts,
      [0.179 * side, -0.101, 1.401],
      [0.059, 0.072, 0.042],
      espresso,
      side * 0.3,
    );
  }
  return geometry(parts);
}

function leg(cow: boolean) {
  const parts = new Parts();
  parts.add(
    new T.CylinderGeometry(0.189, 0.126, 0.825, 7).translate(0, -0.386, 0),
    cow ? milk : espresso,
  );
  parts.add(
    new T.CylinderGeometry(0.148, 0.162, 0.218, 7).translate(0, -0.811, 0.019),
    dark,
  );
  oval(parts, [0, -0.05, 0], [0.225, 0.294, 0.238], cow ? caramel : milk);
  return geometry(parts);
}

function model(kind: Kind) {
  const cow = kind === "cow";
  return {
    body: cow ? cowBody() : sheepBody(),
    head: face(cow),
    legs: leg(cow),
  };
}

const prototypes: Partial<Record<Kind, ReturnType<typeof model>>> = {};
const coat = new T.MeshLambertMaterial({ vertexColors: true });
const shade = new T.MeshBasicMaterial({
  color: 0x301f38,
  transparent: true,
  opacity: 0.87,
  map: mist,
  depthWrite: false,
});

const pasture = {
  cow: [
    [-9, -3.6],
    [-3.4, -4.43],
    [3.1, -2.62],
    [9.18, -4.14],
    [-8.75, 3.98],
    [-2.85, 2.4],
    [2.5, 4.24],
    [9.16, 2.57],
  ],
  sheep: [
    [-9.8, -4.16],
    [-5.65, -2.8],
    [-1, -4.51],
    [3.6, -2.9],
    [8.65, -4.5],
    [-8.33, 2.82],
    [-3.68, 4.26],
    [1.36, 2.26],
    [5.41, 4.72],
    [9.55, 2.1],
  ],
};

export function herd(parent: T.Group, kind: Kind, seed: number) {
  const cow = kind === "cow";
  const shape = (prototypes[kind] ??= model(kind));
  const random = randomSequence(seed);
  const animals = pasture[kind].map(([x, z]) => ({
    x: x + 0.45 * (random() - 0.5),
    z: z + 0.57 * (random() - 0.5),
    phase: random() * tau,
    offset: random() * tau,
    period: 8 + random() * 5,
    orbit: (0.74 + 0.21 * random()) * (cow ? 1 : 0.73),
    size: (0.84 + 0.16 * random()) * (cow ? 1 : 0.9),
    tone: new T.Color().setHSL(0.076, 0.6, 0.89 + 0.11 * random()),
  }));

  function instances(
    geometry: T.BufferGeometry,
    material: T.Material,
    count = animals.length,
  ) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 16);
    parent.add(mesh);
    return mesh;
  }
  const body = instances(shape.body, coat);
  const head = instances(shape.head, coat);
  const legs = instances(shape.legs, coat, animals.length * 4);
  const shadows = instances(plane, shade);
  shadows.renderOrder = 1;
  for (const [i, animal] of animals.entries()) {
    body.setColorAt(i, animal.tone);
    head.setColorAt(i, animal.tone);
    for (let j = 0; j < 4; j++) {
      legs.setColorAt(i * 4 + j, animal.tone);
    }
  }

  const root = new T.Object3D();
  const part = new T.Object3D();
  const matrix = new T.Matrix4();
  function write(mesh: T.InstancedMesh, index: number) {
    part.updateMatrix();
    matrix.multiplyMatrices(root.matrix, part.matrix);
    mesh.setMatrixAt(index, matrix);
  }

  const smooth = T.MathUtils.smootherstep;
  function update(time: number) {
    for (let i = 0; i < animals.length; i++) {
      const animal = animals[i];
      // Short curved walks between bites. Each animal has its own patch,
      // and the arc is stationary at both ends of a grazing break.
      const cycle = time / animal.period + animal.phase;
      const beat = cycle % 1;
      const walking = smooth(beat, 0.04, 0.17) * (1 - smooth(beat, 0.39, 0.53));
      const progress = Math.floor(cycle) + smooth(beat, 0.08, 0.49);
      const turn = animal.offset + progress * 1.61;
      const sway = animal.phase + time * 2.39;
      const stride = progress * tau * 1.72;
      root.position.set(
        animal.x + animal.orbit * Math.cos(turn),
        0,
        animal.z + animal.orbit * Math.sin(turn),
      );
      root.rotation.y = -turn;
      root.scale.setScalar(animal.size);
      root.updateMatrix();

      part.position.set(0, 0.061, 0.16);
      part.rotation.set(-Math.PI / 2, 0, 0);
      part.scale.set(cow ? 4.7 : 4.22, cow ? 6.6 : 5.8, 1);
      write(shadows, i);

      const lift =
        0.022 * Math.sin(sway) + walking * 0.041 * Math.abs(Math.sin(stride));
      part.position.set(0, lift, 0);
      part.scale.set(1, 1 + 0.014 * Math.sin(sway * 0.7), 1);
      part.rotation.set(0, 0, 0.02 * Math.sin(sway + walking));
      write(body, i);

      const graze =
        1 -
        Math.max(
          walking,
          smooth(Math.sin(0.79 * time + animal.offset), 0.46, 0.95),
        );
      const pitch =
        (cow ? 0.999 : 0.893) * graze + 0.046 * Math.sin(sway * 1.67);
      const scale = cow ? 1 : 0.78;
      part.position.set(0, (cow ? 1.449 : 1.074) + lift, cow ? 0.878 : 0.675);
      part.scale.setScalar(scale);
      part.rotation.set(
        pitch,
        0.18 * Math.sin(sway * 0.52),
        0.077 * Math.sin(sway * 0.82),
        "YXZ",
      );
      write(head, i);

      const height = cow ? 0.92 : 0.733;
      for (let leg = 0; leg < 4; leg++) {
        const side = leg % 2 ? 1 : -1;
        const end = leg >= 2 ? 1 : -1;
        const step = stride + (leg * Math.PI) / 2;
        const swing = walking * Math.sin(step) * 0.246;
        part.scale.set(1, height / 0.92, 1);
        part.position.set(
          side * (cow ? 0.456 : 0.405),
          height + (0.023 + Math.max(0, Math.cos(step)) * 0.084) * walking,
          end * (cow ? 0.79 : 0.617),
        );
        part.rotation.set(swing, 0, 0);
        write(legs, i * 4 + leg);
      }
    }
    body.instanceMatrix.needsUpdate = true;
    head.instanceMatrix.needsUpdate = true;
    legs.instanceMatrix.needsUpdate = true;
    shadows.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return update;
}
