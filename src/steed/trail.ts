import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  Vector3,
} from "three";
import { starMap } from "../art";
import { separateFaces } from "../visibility";
import type { Dyes } from "./plumage";
import { outerTip } from "./wings";

const steps = 24;
const spacing = 1 / 52;

// Store the moving wingtips in world space. A bank leaves a curved wake
// behind the rider instead of rotating the trail with the mount.
export function wake(root: Group, wing: Mesh, dyes: Dyes) {
  const history = Array.from({ length: steps }, () => new Vector3());
  const ribbon = new BufferGeometry();
  const dust = new BufferGeometry();
  const vertices = new Float32BufferAttribute(new Float32Array(steps * 6), 3);
  const motes = new Float32BufferAttribute(new Float32Array(steps * 3), 3);
  const colors: number[] = [];
  const stars: number[] = [];
  const indices: number[] = [];
  const tint = new Color();
  for (let i = 0; i < steps; i++) {
    const strength = 1 - i / (steps - 1);
    tint.setHex(dyes.veil).multiplyScalar(strength * strength);
    colors.push(...tint.toArray(), ...tint.toArray());
    tint.setHex(i % 3 ? dyes.spark : 0xffc859).multiplyScalar(strength * 2.3);
    stars.push(...tint.toArray());
    const j = 2 * i;
    if (i > 0) {
      indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  ribbon.setIndex(indices);
  ribbon.setAttribute("position", vertices);
  ribbon.setAttribute("color", new Float32BufferAttribute(colors, 3));
  dust.setAttribute("position", motes);
  dust.setAttribute("color", new Float32BufferAttribute(stars, 3));
  const effect = {
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
  };
  const arc = new Mesh(ribbon, new MeshBasicMaterial(effect));
  const sparkle = new Points(
    dust,
    new PointsMaterial({ ...effect, size: 0.132, map: starMap }),
  );
  arc.frustumCulled = sparkle.frustumCulled = false;
  const front = separateFaces(arc);
  root.add(arc, sparkle);

  const local = new Matrix4();
  const point = new Vector3();
  const tip = new Vector3();
  let stamp = -1;
  return (time: number, strength: number) => {
    const active = strength > 0.045;
    arc.visible = sparkle.visible = active;
    if (!active) {
      stamp = -1;
      return;
    }
    const weights = wing.morphTargetInfluences!;
    tip.copy(outerTip);
    tip.x -= 0.113 * (weights[0] + weights[1]);
    tip.y += (weights[1] - weights[0]) * 0.65;
    wing.localToWorld(tip);
    const gap = time - stamp;
    if (stamp < 0 || gap > 0.15 || history[0].distanceToSquared(tip) > 16) {
      for (const sample of history) {
        sample.copy(tip);
      }
      stamp = time;
    } else if (gap >= spacing) {
      const advance = Math.floor(gap / spacing);
      for (let i = steps - 1; i >= advance; i--) {
        history[i].copy(history[i - advance]);
      }
      for (let i = 0; i < advance; i++) {
        history[i].lerpVectors(tip, history[advance], i / advance);
      }
      stamp += advance * spacing;
    }
    local.copy(root.matrixWorld).invert();
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      point.copy(i ? history[i] : tip).applyMatrix4(local);
      const width = 0.035 * (1 - 0.89 * t);
      vertices.setXYZ(i * 2, point.x - width * 0.8, point.y + width, point.z);
      vertices.setXYZ(
        i * 2 + 1,
        point.x + width * 0.8,
        point.y - width,
        point.z,
      );
      motes.setXYZ(
        i,
        point.x + t * 0.33 * Math.sin(i * 4.12 + time * 3.8),
        point.y + t * 0.47 * Math.cos(i * 1.93 + time * 6.5),
        point.z,
      );
    }
    vertices.needsUpdate = motes.needsUpdate = true;
    front.opacity = arc.material.opacity = strength * 0.52;
    sparkle.material.opacity = strength;
  };
}
