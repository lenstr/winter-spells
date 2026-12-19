import * as T from "three";
import { clearance, flightHalfWidth, flightLimit } from "../src/land";
import { course } from "../src/adventure";

// Sample the skyline of the actual baked castle and the tops of all instanced
// trees. Comparing just the tower origins misses roof tiles, pennants and finials.
export function headroom(scene: T.Scene) {
  scene.updateMatrixWorld(true);
  const local = new T.Matrix4();
  const placement = new T.Matrix4();
  const point = new T.Vector3();
  const cells = new Map<string, T.Vector3>();
  function survey(shape: T.BufferGeometry) {
    const vertices = shape.attributes.position;
    if (!vertices) {
      return;
    }
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(placement);
      if (
        point.y < 10 ||
        Math.abs(point.x) > flightHalfWidth(point.z) + 3 ||
        point.z < flightLimit.north - 3 ||
        point.z > flightLimit.south + 3
      ) {
        continue;
      }
      const id = Math.round(point.x) + " " + Math.round(point.z);
      const current = cells.get(id);
      if (!current) {
        cells.set(id, point.clone());
      } else if (point.y > current.y) {
        current.copy(point);
      }
    }
  }
  scene.traverse((node) => {
    if (
      !(node instanceof T.Mesh) ||
      node.material.transparent ||
      node instanceof T.SkinnedMesh ||
      node.geometry.parameters?.radius === 320
    ) {
      return;
    }
    let mobile = false;
    node.traverseAncestors((parent) => {
      mobile ||= parent.userData.mobile === true;
    });
    if (mobile) {
      return;
    }
    if (node instanceof T.InstancedMesh) {
      for (let j = 0; j < node.count; j++) {
        node.getMatrixAt(j, local);
        placement.multiplyMatrices(node.matrixWorld, local);
        survey(node.geometry);
      }
    } else {
      placement.copy(node.matrixWorld);
      survey(node.geometry);
    }
  });
  const conflicts = [...cells.values()]
    .map((point) => {
      const { x, y, z } = point;
      let gap = clearance(x, z) - y;
      for (let a = 0; a < 8; a++) {
        const angle = (Math.PI * a) / 4;
        const air = clearance(
          x + Math.cos(angle) * 3.2,
          z + Math.sin(angle) * 3.2,
        );
        gap = Math.min(gap, air + 0.74 - y);
      }
      return { point, gap };
    })
    .filter((item) => item.gap < 0.92)
    .sort((a, b) => a.gap - b.gap);
  const summary: typeof conflicts = [];
  for (const item of conflicts) {
    if (summary.every((other) => other.point.distanceTo(item.point) > 3.84)) {
      summary.push(item);
    }
  }
  return {
    checked: cells.size,
    conflicts: conflicts.length,
    obstacles: summary
      .slice(0, 20)
      .map(({ point, gap }) =>
        [...point.toArray(), gap].map((v) => Math.round(v * 10) / 10),
      ),
    gates: course.map(
      (p) => Math.round(10 * (p.y - 1.6 - clearance(p.x, p.z))) / 10,
    ),
  };
}
