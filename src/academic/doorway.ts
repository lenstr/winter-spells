import * as T from "three";

// From the far side of the door the camera can only see a narrow pyramid
// of the next room. Shadow casters still use the light's full frustum.
export function doorway(roots: T.Object3D[], light: T.Frustum) {
  const passage = new T.Frustum();
  const view = new T.Matrix4();
  const projection = new T.Matrix4();
  let active = false;
  for (const root of roots) {
    root.traverse((node) => {
      if (!(node instanceof T.Mesh || node instanceof T.Points)) {
        return;
      }
      const intersects = node.intersectsFrustum;
      node.intersectsFrustum = (frustum) => {
        if (active && frustum !== light && !intersects.call(node, passage)) {
          return false;
        }
        return intersects.call(node, frustum);
      };
    });
  }
  return (eye: T.Vector3, doorZ?: number) => {
    active = doorZ !== undefined;
    if (doorZ === undefined) {
      return;
    }
    const near = Math.abs(eye.z - doorZ);
    projection.makePerspective(
      -1.86 - eye.x,
      1.86 - eye.x,
      8.64 - eye.y,
      3.64 - eye.y,
      near,
      640,
    );
    const side = eye.z < doorZ ? -1 : 1;
    view.makeScale(1, 1, side);
    view.setPosition(-eye.x, -eye.y, -eye.z * side);
    passage.setFromProjectionMatrix(projection.multiply(view));
  };
}
