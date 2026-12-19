import { BufferAttribute, type BufferGeometry } from "three";

// Keep PlaneGeometry's diagonal and winding across the castle and valley.
export function gridIndex(columns: number, rows: number) {
  const vertexCount = (columns + 1) * (rows + 1);
  const index =
    vertexCount > 65535
      ? new Uint32Array(6 * columns * rows)
      : new Uint16Array(6 * columns * rows);
  let at = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const top = row * (columns + 1) + column;
      const bottom = top + columns + 1;
      index[at++] = top;
      index[at++] = bottom;
      index[at++] = top + 1;
      index[at++] = bottom;
      index[at++] = bottom + 1;
      index[at++] = top + 1;
    }
  }
  return new BufferAttribute(index, 1);
}

// Only for new indexed meshes with packed XYZ coordinates. Accumulate the
// unnormalised face areas into Float32 in the same order as Three.
export function smoothNormals(geometry: BufferGeometry) {
  const xyz = geometry.attributes.position.array;
  const faces = geometry.index!.array;
  const normals = new Float32Array(xyz.length);
  for (let i = 0; i < faces.length; i += 3) {
    const a = 3 * faces[i];
    const b = 3 * faces[i + 1];
    const c = 3 * faces[i + 2];
    // The cross product is (C - B) × (A - B), including degenerate faces.
    const cx = xyz[c] - xyz[b];
    const cy = xyz[c + 1] - xyz[b + 1];
    const cz = xyz[c + 2] - xyz[b + 2];
    const ax = xyz[a] - xyz[b];
    const ay = xyz[a + 1] - xyz[b + 1];
    const az = xyz[a + 2] - xyz[b + 2];
    const x = cy * az - cz * ay;
    const y = cz * ax - cx * az;
    const z = cx * ay - cy * ax;
    for (let corner = i; corner < i + 3; corner++) {
      const vertex = 3 * faces[corner];
      normals[vertex] += x;
      normals[vertex + 1] += y;
      normals[vertex + 2] += z;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i];
    const y = normals[i + 1];
    const z = normals[i + 2];
    const factor = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    normals[i] = x * factor;
    normals[i + 1] = y * factor;
    normals[i + 2] = z * factor;
  }
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
}
