import * as T from "three";

// A sphere around a road, a bridge or a row of fences extends far beyond
// the actual geometry. Cache the tighter bounds until its parent moves.
export function cullStatic(mesh: T.Mesh) {
  const shape = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry;
  const world = new T.Box3();
  const previous = new T.Matrix4();
  mesh.intersectsFrustum = (frustum) => {
    if (!frustum.intersectsObject(mesh)) {
      return false;
    }
    if (world.isEmpty() || !previous.equals(mesh.matrixWorld)) {
      if (!shape.boundingBox) {
        shape.computeBoundingBox();
      }
      previous.copy(mesh.matrixWorld);
      world
        .copy(shape.boundingBox!)
        .applyMatrix4(previous)
        .expandByScalar(0.01);
    }
    return frustum.intersectsBox(world);
  };
}

// These groves have fixed positions and do not cast shadow maps. Keep the
// source order and the full bounding sphere for sorting. Only the visible
// prefix is sent to the GPU, independently for each reflection and main view.
export function visibleGrove(
  source: T.InstancedMesh,
  tinted = source.instanceColor !== null,
) {
  const { geometry, material, count } = source;
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // The shader can be compiled before the first visibility test. Declare
  // the seasonal colour layout now, even while the grove is off screen.
  if (tinted) {
    mesh.instanceColor = new T.InstancedBufferAttribute(
      new Float32Array(count * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
  }
  source.computeBoundingSphere();
  mesh.boundingSphere = source.boundingSphere;
  const transform = new T.Matrix4();
  const color = new T.Color();
  const previous = new T.Matrix4();
  const instances = new Int32Array(count).fill(-1);
  let version = -1;
  const boxes: T.Box3[] = [];
  if (!geometry.boundingBox) {
    geometry.computeBoundingBox();
  }
  function updateBounds() {
    previous.copy(mesh.matrixWorld);
    for (let i = 0; i < count; i++) {
      source.getMatrixAt(i, transform);
      transform.premultiply(previous);
      const box = (boxes[i] ??= new T.Box3());
      box
        .copy(geometry.boundingBox!)
        .applyMatrix4(transform)
        .expandByScalar(0.01);
    }
  }
  mesh.intersectsFrustum = (frustum) => {
    if (!frustum.intersectsObject(mesh)) {
      return false;
    }
    if (!boxes.length || !previous.equals(mesh.matrixWorld)) {
      updateBounds();
    }
    const hue = source.instanceColor?.version ?? -1;
    const seasonChanged = hue !== version;
    version = hue;
    let changed = false;
    let next = 0;
    for (let i = 0; i < source.count; i++) {
      if (!frustum.intersectsBox(boxes[i])) {
        continue;
      }
      const moved = next >= mesh.count || instances[next] !== i;
      if (moved) {
        instances[next] = i;
        source.getMatrixAt(i, transform);
        mesh.setMatrixAt(next, transform);
        changed = true;
      }
      if (source.instanceColor && (moved || seasonChanged)) {
        source.getColorAt(i, color);
        mesh.setColorAt(next, color);
      }
      next++;
    }
    mesh.count = next;
    if (changed) {
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (mesh.instanceColor && (changed || seasonChanged)) {
      mesh.instanceColor.needsUpdate = true;
    }
    return next > 0;
  };
  return mesh;
}
