import * as T from "three";
import { mist, starMap, tau, vec } from "./art";
import { distance, floorHeight, type Point } from "./land";

export function stream(parent: T.Object3D, count: number, size: number) {
  const vertices = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  const tints = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  const geom = new T.BufferGeometry();
  vertices.setUsage(T.DynamicDrawUsage);
  tints.setUsage(T.DynamicDrawUsage);
  geom.setAttribute("position", vertices);
  geom.setAttribute("color", tints);
  const group = new T.Group();
  for (const soft of [true, false]) {
    const points = new T.Points(
      geom,
      new T.PointsMaterial({
        map: soft ? mist : starMap,
        vertexColors: true,
        transparent: true,
        size: soft ? size * 2.85 : size,
        opacity: soft ? 0.34 : 0.93,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    points.frustumCulled = false;
    group.add(points);
  }
  parent.add(group);
  group.visible = false;
  function show(n: number) {
    group.visible = n > 0;
    geom.setDrawRange(0, n);
    vertices.needsUpdate = tints.needsUpdate = true;
  }
  return { vertices, tints, group, show, count };
}

// Lay the light on the actual polyline. A straight line to the destination
// would send the player through the walls of the gallery.
export function footpath(scene: T.Scene) {
  const guide = stream(scene, 100, 0.301);
  return (
    time: number,
    feet: Point & { y?: number },
    trail: (Point & { y?: number })[],
  ) => {
    let previous = feet;
    let used = 0;
    let remaining = 0;
    let sample = 0.37 + ((time * 2.68) % 0.177);
    for (const target of trail) {
      const size = distance(previous, target);
      const end = remaining + size;
      while (sample < end && used < guide.count) {
        const u = (sample - remaining) / size;
        const x = T.MathUtils.lerp(previous.x, target.x, u);
        const z = T.MathUtils.lerp(previous.z, target.z, u);
        const twist = sample * 2.9 - time * 4.77;
        const floor =
          previous.y !== undefined && target.y !== undefined
            ? T.MathUtils.lerp(previous.y, target.y, u)
            : floorHeight(x, z);
        const h = floor + 0.263 + 0.092 * Math.cos(twist);
        const strength =
          (1 - T.MathUtils.smoothstep(sample, 11, 18)) *
          (0.32 + Math.max(0, Math.sin(twist * 0.49)) ** 6);
        guide.vertices.setXYZ(
          used,
          x + Math.sin(twist) * 0.154,
          h,
          z + 0.126 * Math.cos(twist),
        );
        guide.tints.setXYZ(
          used,
          strength * 2.53,
          strength * 1.12,
          strength * 0.287,
        );
        used++;
        sample += 0.177;
      }
      remaining = end;
      previous = target;
    }
    guide.show(used);
    return remaining;
  };
}

export function airCourse(root: T.Group) {
  const trail = stream(root, 172, 0.66);
  const halo = stream(root, 137, 0.881);
  let impact = -10;
  const centre = vec();
  const along = vec();
  const up = vec(0, 1, 0);
  const right = vec();
  const normal = vec();
  function pass(time: number, gate: T.Group) {
    impact = time;
    centre.copy(gate.position);
    halo.group.quaternion.copy(gate.quaternion);
    halo.group.position.copy(centre);
  }
  function update(time: number, origin: T.Vector3, goal?: T.Vector3) {
    const age = time - impact;
    if (age < 1.38) {
      for (let i = 0; i < halo.count; i++) {
        const a = (tau * i) / halo.count + age * 0.57;
        const phase = (i * 17.141) % 1;
        const r = 4.26 + age * (1.042 + phase * 2.616);
        halo.vertices.setXYZ(
          i,
          r * Math.cos(a),
          r * Math.sin(a),
          age * (Math.cos(i * 25.23) * 2.7 - 1.6),
        );
        const strength = 1 - T.MathUtils.smoothstep(age, 0.19, 1.38);
        halo.tints.setXYZ(
          i,
          4 * strength,
          (2 + phase) * strength,
          strength * (0.241 + phase * 1.187),
        );
      }
      halo.show(halo.count);
    } else {
      halo.group.visible = false;
    }
    if (!goal) {
      trail.group.visible = false;
      return;
    }
    along.copy(goal).sub(origin);
    along.y -= 1.6;
    const length = along.length();
    right.crossVectors(along, up).normalize();
    normal.crossVectors(right, along).normalize();
    for (let i = 0; i < trail.count; i++) {
      const sign = i % 2 ? 1 : -1;
      const u = (Math.floor(i / 2) + ((time * 5) % 1)) / (trail.count / 2);
      const a = 2 * tau * u - time * 1.32;
      const r = 1.36 + 1.87 * u;
      const side = sign * r + 0.13 * Math.cos(i * 17.9 + a);
      const height = r * 0.18 * Math.sin(a + sign);
      trail.vertices.setXYZ(
        i,
        origin.x + along.x * u + right.x * side + normal.x * height,
        origin.y + 1.61 + along.y * u + normal.y * height,
        origin.z + along.z * u + right.z * side + normal.z * height,
      );
      const dim =
        T.MathUtils.smoothstep(length * u, 4, 11) *
        T.MathUtils.smoothstep(length * (1 - u), 1.2, 6);
      const impulse = Math.pow(
        Math.max(0, Math.cos(a * 2.81 - time * 2.85)),
        8,
      );
      const light = (0.16 + 1.73 * impulse) * dim;
      trail.tints.setXYZ(i, 2.1 * light, 1.191 * light, 0.4 * light);
    }
    trail.show(trail.count);
  }
  return { pass, update };
}
