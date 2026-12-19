import * as T from "three";
import { group, mesh, painting, ring, rng, turn } from "../rooms/workshop";
import { pools, slides } from "./plan";
import type { Enamel } from "./park";

// A loopable caustic texture with light concentrated on the cell boundaries.
function caustics() {
  const size = 384;
  const rand = rng(64391);
  const cells = 9;
  const points = Array.from({ length: cells * cells }, () => [
    rand() * 0.72 + 0.14,
    rand() * 0.72 + 0.14,
  ]);
  return painting(size, size, (ctx) => {
    const pixels = ctx.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      const u = (i % size) / size;
      const v = Math.floor(i / size) / size;
      const x =
        u * cells + Math.sin(v * turn * 3 + Math.sin(u * turn * 2)) * 0.31;
      const y =
        v * cells + Math.sin(u * turn * 5 + Math.cos(v * turn * 2)) * 0.21;
      let first = 4;
      let second = 4;
      for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
        for (let k = Math.floor(x) - 1; k <= Math.floor(x) + 1; k++) {
          const index = ((j + cells) % cells) * cells + ((k + cells) % cells);
          const point = points[index];
          const distance = (x - k - point[0]) ** 2 + (y - j - point[1]) ** 2;
          second = Math.min(second, Math.max(first, distance));
          first = Math.min(first, distance);
        }
      }
      const edge = 1 - T.MathUtils.smoothstep(second - first, 0, 0.12);
      const glint = edge ** 3;
      pixels.data[i * 4] = 8 + edge * 32 + glint * 98;
      pixels.data[i * 4 + 1] = 163 + 42 * edge + 38 * glint + first * 38;
      pixels.data[i * 4 + 2] = 221 + 37 * edge;
      pixels.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
}

export function poolsAndSpray(root: T.Group, parent: T.Group, p: Enamel) {
  const surface = caustics();
  const waves = surface.clone();
  waves.repeat.set(2, 2);
  const water = new T.MeshStandardMaterial({
    map: surface,
    bumpMap: waves,
    bumpScale: 0.115,
    color: 0x84f7ff,
    emissive: 0x004773,
    roughness: 0.2,
    metalness: 0.095,
  });
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1), p.foam, 72);
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  drops.boundingSphere = new T.Sphere(new T.Vector3(0, 0.8, -6.47), 19);
  root.add(drops);
  const rings = new T.InstancedMesh(
    new T.RingGeometry(0.963, 1, 32),
    p.foam,
    slides.length * 3,
  );
  rings.instanceMatrix.setUsage(T.DynamicDrawUsage);
  rings.boundingSphere = drops.boundingSphere;
  root.add(rings);
  const pulse = new T.Object3D();
  pulse.rotation.x = -turn / 4;
  const wavesAt = slides.map((slide, i) => {
    const { x, z, radius } = pools[i];
    const bath = group(parent, x, 0, z);
    mesh(
      bath,
      new T.CircleGeometry(radius, 64),
      water,
      0,
      0.042,
      0,
    ).rotation.x = -turn / 4;
    for (const [offset, height, thickness, mat] of [
      [0.09, 0.031, 0.134, p.white],
      [0.31, 0.009, 0.055, p.gold],
      [0.52, 0.024, 0.043, p.navy],
      [-0.22, 0.04, 0.019, p.foam],
    ] as const) {
      if (thickness > 0.1) {
        ring(bath, mat, 0, height, 0, radius + offset, thickness, true, 64);
      } else {
        const r = radius + offset;
        const ribbon = new T.RingGeometry(r - thickness, r + thickness, 64);
        mesh(bath, ribbon, mat, 0, height + 0.013, 0).rotation.x = -turn / 4;
      }
    }
    return slide.curve.points.at(-1)!;
  });
  const spray = new T.Object3D();
  return (time: number) => {
    surface.offset.set(time * 0.042, 0.035 * Math.sin(time * 1.35));
    waves.offset.set(-time * 0.068, time * 0.069);
    for (const [i, end] of wavesAt.entries()) {
      for (let j = 0; j < 3; j++) {
        const age = (time * 0.66 + j / 3 + i * 0.14) % 1;
        const radius = 0.11 + 1.6 * age;
        pulse.scale.set(radius, radius * (0.8 + 0.08 * Math.sin(time + i)), 1);
        pulse.position.set(end.x, 0.071 - 0.037 * age ** 4, end.z);
        pulse.updateMatrix();
        rings.setMatrixAt(i * 3 + j, pulse.matrix);
      }
      for (let j = 0; j < 24; j++) {
        const age = (time * (1.17 + (0.78 * (j % 5)) / 5) + j * 0.618) % 1;
        const a = j * 2.4 + i;
        const reach = age * (1.05 + 0.35 * Math.sin(j));
        spray.position.set(
          end.x + Math.sin(a) * reach,
          0.075 + age * (1 - age) * (1.77 + 1.27 * Math.cos(2.29 * j)),
          end.z + Math.cos(a) * reach - 0.39,
        );
        spray.scale
          .set(0.039, 0.086, 0.039)
          .multiplyScalar(0.77 + Math.sin(age * Math.PI) * 0.43);
        spray.rotation.z = -Math.sin(a) * 0.53;
        spray.updateMatrix();
        drops.setMatrixAt(i * 24 + j, spray.matrix);
      }
    }
    rings.instanceMatrix.needsUpdate = true;
    drops.instanceMatrix.needsUpdate = true;
  };
}
