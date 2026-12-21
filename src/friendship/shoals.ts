import * as T from "three";
import { mist, randomSequence, tau, vec } from "../art";
import { Parts, rings } from "../character/model";
import { lakeFloor } from "./lakeFloor";

// Thin, fan-shaped fins and a dark rim make each fish readable against
// both the bright surface and the deep blue of the far wall.
export function butterflyFish() {
  const parts = new Parts();
  const stripes = [
    0x243257, 0xffd25c, 0xff8a30, 0xfff0ce, 0x263855, 0xffcd46, 0xffecd4,
    0xff9f40,
  ].map((hex) => new T.Color(hex));
  const body = parts.add(
    rings(26, 12, (a, row) => {
      const t = row / 25;
      const girth = Math.sin(Math.PI * t) ** 0.78 * (1.17 - 0.64 * t);
      return [
        0.51 - t * 0.87,
        Math.cos(a) * girth * 0.285,
        -Math.sin(a) * girth * 0.153,
      ];
    }),
    0xffffff,
  );
  for (let i = 0; i < body.attributes.color.count; i++) {
    const t = body.attributes.uv.getY(i);
    const hue = stripes[Math.min(7, Math.floor(t * 8))];
    hue.toArray(body.attributes.color.array, i * 3);
  }
  for (const s of [-1, 1]) {
    parts.oval(
      [0.326, 0.058, s * 0.11],
      [0.051, 0.051, 0.02],
      0x192139,
      "satin",
      0,
      8,
    );
    parts.oval(
      [0.34, 0.073, s * 0.13],
      [0.017, 0.017, 0.009],
      0xfff7db,
      "satin",
      0,
      6,
    );
    parts.oval(
      [-0.442, 0.065 * s, 0],
      [0.15, 0.053, 0.029],
      0xffae41,
      "satin",
      -s * 0.68,
      9,
    );
    parts.oval(
      [-0.049, 0.208 * s, 0],
      [0.18, 0.063, 0.033],
      0xffb640,
      "satin",
      -s * 0.55,
      9,
    );
    parts.oval(
      [0.038, -0.043, s * 0.134],
      [0.118, 0.047, 0.026],
      0xffc33e,
      "satin",
      0.48,
      9,
    );
  }
  const group = new T.Group();
  parts.attach(group);
  return (group.children[0] as T.Mesh).geometry;
}

function driftingBells(root: T.Group) {
  const rand = randomSequence(776);
  const canopy = rings(14, 32, (a, row) => {
    const t = row / 13;
    const radius = (0.44 + 0.07 * Math.cos(t * 3.1)) * Math.cos(t * 1.57);
    return [
      Math.sin(a) * radius,
      0.49 * Math.sin(t * 1.57) + 0.06 * Math.cos(a * 8) * (1 - t) ** 3,
      Math.cos(a) * radius,
    ];
  });
  const bells = new T.InstancedMesh(
    canopy,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    15,
  );
  bells.material.forceSinglePass = true;
  const threads = new Parts();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau;
    const radial = Math.sin(a) * 0.37;
    const z = Math.cos(a) * 0.37;
    threads.cord(
      [
        [radial, 0, z],
        [radial * 0.91, -0.34, z * 0.91],
        [radial + 0.075, -0.75, z],
        [radial * 0.64, -0.91 - rand() * 0.43, z * 0.55],
      ],
      [0.026, 0.016, 0.013, 0.002],
      0xffe6f4,
      "satin",
      4,
      9,
    );
    threads.oval(
      [Math.sin(a) * 0.5, 0.038, Math.cos(a) * 0.5],
      [0.089, 0.073, 0.084],
      0xffccfa,
      "satin",
      0,
      7,
    );
  }
  threads.oval([0, 0.123, 0], [0.32, 0.21, 0.32], 0xffeadd, "satin", 0, 12);
  const shape = new T.Group();
  threads.attach(shape);
  const tendrils = new T.InstancedMesh(
    (shape.children[0] as T.Mesh).geometry,
    new T.MeshBasicMaterial({ vertexColors: true }),
    bells.count,
  );
  root.add(bells, tendrils);
  const dummy = new T.Object3D();
  const groups = [
    [8, 20],
    [-15, 22],
    [26, -10],
    [-10, -31],
    [10, -32],
  ];
  const schools = Array.from({ length: bells.count }, (_, i) => {
    const [x, z] = groups[Math.floor(i / 3)];
    const hue = new T.Color([0xfc88de, 0x8bfdff, 0xd4a0ff][i % 3]);
    bells.setColorAt(i, hue.clone().multiplyScalar(2.1));
    tendrils.setColorAt(i, hue.clone().multiplyScalar(1.7));
    return {
      x: x + rand() * 5 - 2.5,
      y: rand() * 4.8 - 7.1,
      z: z + rand() * 4,
      size: 0.45 + rand() * 0.85,
    };
  });
  bells.frustumCulled = tendrils.frustumCulled = false;
  return (t: number) => {
    for (const [i, seed] of schools.entries()) {
      const time = t * 1.73 + i * 3.1;
      const beat = 0.09 * Math.sin(time);
      dummy.position.set(
        seed.x + 0.67 * Math.sin(t * 0.32 + i),
        seed.y + 0.59 * Math.sin(t * 0.59 + i) - 0.115 * Math.cos(time),
        seed.z,
      );
      dummy.rotation.z = 0.16 * Math.sin(t * 0.69 + i);
      dummy.scale
        .set(1 + beat, 1 - 1.6 * beat, 1 + beat)
        .multiplyScalar(seed.size);
      dummy.updateMatrix();
      bells.setMatrixAt(i, dummy.matrix);
      dummy.rotation.z += 0.12 * Math.sin(time - 0.55);
      dummy.scale.y = seed.size * (1 + 0.07 * Math.sin(time + 0.94));
      dummy.updateMatrix();
      tendrils.setMatrixAt(i, dummy.matrix);
    }
    bells.instanceMatrix.needsUpdate =
      tendrils.instanceMatrix.needsUpdate = true;
  };
}

function pearlTrail(root: T.Group) {
  const pearls = new T.InstancedMesh(
    new T.SphereGeometry(0.081, 12, 8),
    new T.MeshBasicMaterial(),
    26,
  );
  const glow = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      map: mist,
      size: 0.86,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0x97fffb,
    }),
  );
  const coords = [];
  for (let i = 0; i < pearls.count; i++) {
    const step = Math.floor(i / 2);
    const side = i % 2 === 0 ? 1 : -1;
    const pos = vec(
      side * (1.41 + 0.38 * Math.cos(step * 0.53)),
      0,
      23 - step * 1.14,
    );
    pos.y = lakeFloor(pos) + 0.56 + 0.17 * Math.cos(step * 0.41);
    pearls.setMatrixAt(i, new T.Matrix4().makeTranslation(pos));
    coords.push(pos);
  }
  glow.geometry.setFromPoints(coords);
  root.add(pearls, glow);
  const gleam = new T.Color();
  return (t: number) => {
    for (let i = 0; i < pearls.count; i++) {
      const glow =
        Math.max(0, Math.cos(t * 2.7 - Math.floor(i / 2) * 0.67)) ** 8;
      pearls.setColorAt(
        i,
        gleam.setRGB(0.51 + glow * 3, 1.3 + glow * 3.2, 1.82 + glow * 3.2),
      );
    }
    pearls.instanceColor!.needsUpdate = true;
  };
}

export function shoals(root: T.Group) {
  const jelly = driftingBells(root);
  const trail = pearlTrail(root);
  const fish = new T.InstancedMesh(
    butterflyFish(),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.33 }),
    84,
  );
  const rand = randomSequence(384);
  const turn = new T.Object3D();
  const swimmers = Array.from({ length: fish.count }, (_, i) => {
    const group = Math.floor(i / 12);
    const blue = group % 2 === 0;
    fish.setColorAt(
      i,
      new T.Color(blue ? 0xffefe0 : 0x62eeff).multiplyScalar(1.38),
    );
    return {
      center: (group * tau) / 7,
      phase: rand() * 0.68,
      radius: group < 2 ? 14 + rand() * 6 : 29 + rand() * 8,
      height:
        group < 2
          ? 8 + group * 3 + rand() * 2
          : -1.6 - 0.89 * group + rand() * 1.7,
      size: 0.31 + rand() * 0.52,
    };
  });
  fish.frustumCulled = false;
  root.add(fish);
  return (t: number) => {
    jelly(t);
    trail(t);
    for (const [i, seed] of swimmers.entries()) {
      const a = seed.center + seed.phase + t * 0.13;
      const r = seed.radius + Math.sin(3 * a + seed.phase);
      turn.position.set(
        Math.sin(a) * r,
        seed.height + 0.49 * Math.sin(5 * a + i),
        Math.cos(a) * r,
      );
      turn.rotation.set(
        0,
        a + 0.19 * Math.sin(10 * t + i),
        0.17 * Math.cos(5 * a + i),
      );
      turn.scale.setScalar(seed.size);
      turn.updateMatrix();
      fish.setMatrixAt(i, turn.matrix);
    }
    fish.instanceMatrix.needsUpdate = true;
  };
}
