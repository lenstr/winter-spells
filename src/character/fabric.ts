import * as T from "three";
import { morphBinding } from "./model";

const bindCloth = morphBinding();

type Motion = (point: T.Vector3, angle: number, out: T.Vector3) => void;

// Two quadrature morphs carry a travelling wave along a garment. Embroidery,
// cloth and the depth pass all sample the very same displacement at a seam.
function waves(parent: T.Group, deform: Motion) {
  const weights: number[][] = [];
  const point = new T.Vector3();
  const offset = new T.Vector3();
  parent.traverse((part) => {
    if (!(part instanceof T.Mesh)) {
      return;
    }
    const geometry: T.BufferGeometry = part.geometry;
    const source = geometry.attributes.position;
    geometry.morphTargetsRelative = true;
    geometry.morphAttributes.position = [0, Math.PI / 2].map((angle) => {
      const delta = new T.Float32BufferAttribute(
        new Float32Array(source.count * 3),
        3,
      );
      for (let i = 0; i < source.count; i++) {
        point.fromBufferAttribute(source, i);
        deform(point, angle, offset);
        delta.setXYZ(i, offset.x, offset.y, offset.z);
      }
      return delta;
    });
    bindCloth(part);
    weights.push(part.morphTargetInfluences!);
  });
  return (phase: number, strength: number) => {
    const a = Math.cos(phase) * strength;
    const b = Math.sin(phase) * strength;
    for (const entry of weights) {
      entry[0] = a;
      entry[1] = b;
    }
  };
}

function billow(p: T.Vector3, phase: number, delta: T.Vector3) {
  const looseness = 1 - T.MathUtils.smoothstep(p.y, 0.294, 0.914);
  const a = phase - 6.76 * p.y + p.x * 4.3;
  const rear = T.MathUtils.smoothstep(p.z, -0.355, 0.251);
  const scallop = Math.sin(a + 7 * p.z) * 0.041 * looseness;
  delta.set(
    0.044 * Math.cos(a - 0.18) * looseness,
    scallop + 0.026 * Math.cos(a) * rear * looseness,
    (0.046 * Math.sin(a) - scallop * 0.68) * looseness * rear,
  );
}

function ribbon(p: T.Vector3, phase: number, delta: T.Vector3) {
  const u = Math.min(1.16, p.length() * 1.34);
  const wave = phase - u * 7.26;
  const fold = u * u;
  delta.set(
    -0.058 * Math.sin(wave) * fold,
    0.081 * Math.cos(wave + 0.26) * fold,
    0.043 * Math.cos(wave - 0.75) * fold,
  );
}

export function animateFabric(cape: T.Group, ends: T.Group[], head: T.Group) {
  const cloak = waves(cape, billow);
  const fringes = ends.map((end) => waves(end, ribbon));
  const hat = waves(head, (p, phase, delta) => {
    const tip =
      T.MathUtils.smoothstep(-p.x, 0.138, 0.517) *
      T.MathUtils.smoothstep(p.y, 0.184, 0.38);
    delta.set(
      Math.cos(phase) * 0.027 * tip,
      0.062 * Math.sin(phase) * tip,
      Math.sin(phase + 0.81) * 0.048 * tip,
    );
  });
  let elapsed = 0;
  let previous = 0;
  return (time: number, run: number, stride: number, air: number) => {
    const dt = T.MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    const breeze = 0.16 + 0.061 * Math.sin(time * 1.438);
    const strength = Math.min(1, breeze + 0.76 * run + air * 0.91);
    elapsed += dt * (2.76 + 4.8 * run + 8.45 * air);
    cloak(elapsed + run * 0.54 * Math.sin(stride), strength);
    for (const [i, fringe] of fringes.entries()) {
      fringe(elapsed * 1.28 + 0.92 * i, strength + 0.17);
    }
    hat(elapsed * 0.86 + 1.23 + run * Math.sin(stride * 2 - 0.51), strength);
  };
}
