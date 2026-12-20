import * as T from "three";
import { copyLanternParts, registerLanternPart } from "../lanterns";

export type Piece = {
  geometry: T.BufferGeometry;
  transform: T.Matrix4;
  tint?: T.Color;
  lamp?: { center: T.Vector3; glow: boolean };
};

// Workshop meshes share a layout with separate float positions and normals.
// Allocate the final vertex and index arrays once. Cloning a SphereGeometry
// would first tessellate a fresh sphere, then throw all of that data away.
function allocate(parts: Piece[]) {
  let vertices = 0;
  let corners = 0;
  for (const { geometry } of parts) {
    const count = geometry.attributes.position.count;
    vertices += count;
    corners += geometry.index?.count ?? count;
  }
  const result = new T.BufferGeometry();
  const layout = parts[0].geometry.attributes;
  for (const name of Object.keys(layout)) {
    const { array, itemSize, normalized } = layout[name];
    const Storage = array.constructor as T.TypedArrayConstructor;
    const target = new T.BufferAttribute(
      new Storage(vertices * itemSize),
      itemSize,
      normalized,
    );
    result.setAttribute(name, target);
  }
  if (parts[0].tint) {
    result.setAttribute(
      "color",
      new T.BufferAttribute(new Float32Array(vertices * 3), 3),
    );
  }
  const index =
    vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  result.setIndex(new T.BufferAttribute(index, 1));
  return { result, index };
}

export function combine(parts: Piece[]) {
  const { result, index } = allocate(parts);
  const extras = Object.keys(parts[0].geometry.attributes).filter(
    (name) => name !== "position" && name !== "normal",
  );
  const normalMatrix = new T.Matrix3();
  const point = new T.Vector3();
  const { position, normal: normals, color } = result.attributes;
  let vertex = 0;
  let offset = 0;
  for (const { geometry, transform, tint, lamp } of parts) {
    const attributes = geometry.attributes;
    const count = attributes.position.count;
    if (lamp) {
      registerLanternPart(result, lamp.center, vertex, count, lamp.glow);
    } else {
      copyLanternParts(result, geometry, transform, vertex);
    }
    const points = attributes.position.array;
    for (let i = 0; i < points.length; i += 3) {
      point.fromArray(points, i).applyMatrix4(transform);
      const start = vertex * 3 + i;
      position.array[start] = point.x;
      position.array[start + 1] = point.y;
      position.array[start + 2] = point.z;
    }
    if (normals) {
      normalMatrix.getNormalMatrix(transform);
      const directions = attributes.normal.array;
      for (let i = 0; i < directions.length; i += 3) {
        point.fromArray(directions, i).applyNormalMatrix(normalMatrix);
        const start = vertex * 3 + i;
        normals.array[start] = point.x;
        normals.array[start + 1] = point.y;
        normals.array[start + 2] = point.z;
      }
    }
    for (const name of extras) {
      const target = result.attributes[name];
      target.array.set(attributes[name].array, vertex * target.itemSize);
    }
    if (tint) {
      for (let i = 0; i < count; i++) {
        color.setXYZ(vertex + i, tint.r, tint.g, tint.b);
      }
    }

    // Extrusions are unindexed. Preserve triangle order, including the
    // front-face reversal Three normally applies to mirrored objects.
    const source = geometry.index?.array;
    const length = source?.length ?? count;
    const reversed = transform.determinant() < 0;
    for (let i = 0; i < length; i += 3) {
      const second = i + (reversed ? 2 : 1);
      const third = i + (reversed ? 1 : 2);
      index[offset++] = vertex + (source ? source[i] : i);
      index[offset++] = vertex + (source ? source[second] : second);
      index[offset++] = vertex + (source ? source[third] : third);
    }
    vertex += count;
  }
  return result;
}
