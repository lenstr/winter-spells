import * as T from "three";

const identity = new T.Matrix4();

// Each band shares the grid's vertices. Store its triangles in short
// columns so either camera can draw a contiguous interval without
// copying indices or submitting a separate draw for every patch.
export function terrainStrip(
  grid: T.BufferGeometry,
  material: T.Material,
  columns: number,
  firstRow: number,
  rows: number,
) {
  const shape = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(grid.attributes)) {
    shape.setAttribute(name, attribute);
  }
  const positions = grid.getAttribute("position");
  const source = grid.index!.array;
  const lastRow = firstRow + rows;
  const highest = lastRow * (columns + 1) + columns;
  const count = columns * rows * 6;
  const faces =
    highest >= 65535 ? new Uint32Array(count) : new Uint16Array(count);
  const bounds = new T.Box3();
  const point = new T.Vector3();
  const cells: T.Box3[] = [];
  const width = 14;
  let cursor = 0;
  for (let left = 0; left < columns; left += width) {
    const right = Math.min(left + width, columns);
    const box = new T.Box3();
    for (let row = firstRow; row <= lastRow; row++) {
      for (let column = left; column <= right; column++) {
        const index = row * (columns + 1) + column;
        box.expandByPoint(point.fromBufferAttribute(positions, index));
      }
      if (row < lastRow) {
        const start = (row * columns + left) * 6;
        const end = (row * columns + right) * 6;
        for (let i = start; i < end; i++) {
          faces[cursor++] = source[i];
        }
      }
    }
    box.expandByScalar(0.01);
    cells.push(box);
    bounds.union(box);
  }
  shape.setIndex(new T.BufferAttribute(faces, 1));
  shape.boundingBox = bounds;
  shape.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
  const mesh = new T.Mesh(shape, material);
  const stride = width * rows * 6;
  mesh.intersectsFrustum = (frustum) => {
    // Both landscapes are fixed in world coordinates. Fall back to the
    // whole band if a caller places the model under a moving parent.
    if (!mesh.matrixWorld.equals(identity)) {
      shape.setDrawRange(0, count);
      return frustum.intersectsObject(mesh);
    }
    if (!frustum.intersectsBox(bounds)) {
      return false;
    }
    let first = 0;
    let last = cells.length - 1;
    while (first <= last && !frustum.intersectsBox(cells[first])) {
      first++;
    }
    if (first > last) {
      return false;
    }
    while (last > first && !frustum.intersectsBox(cells[last])) {
      last--;
    }
    const start = first * stride;
    const end = Math.min(count, (last + 1) * stride);
    shape.setDrawRange(start, end - start);
    return true;
  };
  return mesh;
}
