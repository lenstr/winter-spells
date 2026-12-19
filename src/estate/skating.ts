import * as T from "three";
import { paint, vec } from "../art";
import { onLake } from "../land";

// Keep two curved strokes under the actual boots. Old segments disappear
// from the tail, even when the player stops to cast or walks onto the bank.
export function frostTrails(scene: T.Scene) {
  const amount = 248;
  const position = new T.Float32BufferAttribute(
    new Float32Array(amount * 12),
    3,
  );
  const colour = new T.Float32BufferAttribute(new Float32Array(amount * 16), 4);
  const uv: number[] = [];
  const indices: number[] = [];
  const birth = new Float32Array(amount).fill(-10);
  const power = new Float32Array(amount);
  for (let i = 0; i < amount; i++) {
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const start = i * 4;
    indices.push(start, start + 2, start + 1, start + 2, start, start + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", position);
  geo.setAttribute("color", colour);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const glow = paint(64, (ctx) => {
    const line = ctx.createLinearGradient(0, 0, 64, 0);
    line.addColorStop(0, "#ffffff00");
    line.addColorStop(0.39, "#8effff51");
    line.addColorStop(0.5, "#f2ffffe5");
    line.addColorStop(0.61, "#8effff51");
    line.addColorStop(1, "#ffffff00");
    ctx.fillStyle = line;
    ctx.fillRect(0, 0, 64, 64);
  });
  const mat = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  });
  const streaks = new T.Mesh(geo, mat);
  streaks.layers.set(1);
  streaks.frustumCulled = false;
  streaks.visible = false;
  scene.add(streaks);
  const previous = [vec(), vec()];
  let index = 0;
  let latest = -10;

  function mark(foot: T.Vector3, side: number, t: number, strength: number) {
    const from = previous[side];
    const distance = Math.hypot(foot.x - from.x, foot.z - from.z);
    if (!onLake(foot) || distance > 1.46 || t - latest > 0.21) {
      from.copy(foot);
      latest = t;
      return;
    }
    if (distance < 0.125) {
      return;
    }
    const half = 0.093 / distance;
    const dx = (foot.z - from.z) * half;
    const dz = (from.x - foot.x) * half;
    const start = 4 * index;
    position.setXYZ(start, from.x - dx, 0.016, from.z - dz);
    position.setXYZ(start + 1, from.x + dx, 0.016, from.z + dz);
    position.setXYZ(start + 2, foot.x + dx, 0.016, foot.z + dz);
    position.setXYZ(start + 3, foot.x - dx, 0.016, foot.z - dz);
    birth[index] = t;
    power[index] = strength * (1 - T.MathUtils.smoothstep(foot.y, 0.04, 0.25));
    index = (index + 1) % amount;
    from.copy(foot);
    latest = t;
  }

  function draw(t: number, feet: T.Vector3[], strength: number) {
    if (strength > 0.15) {
      feet.forEach((foot, side) => mark(foot, side, t, strength));
      position.needsUpdate = true;
    }
    streaks.visible = t - latest < 2.1;
    if (streaks.visible) {
      for (let i = 0; i < amount; i++) {
        const fade = 1 - T.MathUtils.smoothstep(t - birth[i], 0.1, 2.1);
        for (let vertex = 0; vertex < 4; vertex++) {
          colour.setXYZW(4 * i + vertex, 0.362, 1.31, 1.85, power[i] * fade);
        }
      }
      colour.needsUpdate = true;
    }
  }
  function reset() {
    streaks.visible = false;
    latest = -10;
    birth.fill(-10);
    power.fill(0);
    for (const point of previous) {
      point.setScalar(0);
    }
  }
  return Object.assign(draw, { reset });
}
