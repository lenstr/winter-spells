import * as T from "three";
import { vec } from "./art";

export type Reflections = ReturnType<typeof reflections>;

// Lake and both polished floors share y=0. One half-resolution projection
// serves all three, even when the opposite tower is visible through a door.
export function reflections(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  eye: T.PerspectiveCamera,
  hdr: boolean,
) {
  const mirrored = new T.PerspectiveCamera();
  const direction = vec();
  const mirrorPlane = new T.Plane(vec(0, 1, 0), -0.007);
  const localPlane = new T.Plane();
  const plane = new T.Vector4();
  const farCorner = new T.Vector4();
  const transform = { value: new T.Matrix4() };
  const surfaceLevel = { value: 0 };
  const image = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const sceneMap = { value: image.texture };
  eye.layers.enable(1);
  const surfaces: T.Box3[] = [];

  function addSurface(mesh: T.Mesh) {
    // Both seasonal lake surfaces and the tower floors are stationary.
    mesh.updateWorldMatrix(true, false);
    surfaces.push(new T.Box3().setFromObject(mesh).expandByScalar(0.01));
  }

  function positionCamera() {
    eye.updateMatrixWorld();
    eye.getWorldDirection(direction);
    mirrored.position.copy(eye.position);
    mirrored.position.y *= -1;
    direction.y *= -1;
    mirrored.up.set(0, 1, 0).applyQuaternion(eye.quaternion);
    mirrored.up.y *= -1;
    mirrored.lookAt(direction.add(mirrored.position));
    mirrored.near = eye.near;
    mirrored.far = eye.far;
    mirrored.projectionMatrix.copy(eye.projectionMatrix);
    mirrored.updateMatrixWorld();

    // Replace the near plane with the water plane (Lengyel's oblique frustum).
    // Snow, foundations and rocks below the lake must not occlude the reflection.
    localPlane.copy(mirrorPlane).applyMatrix4(mirrored.matrixWorldInverse);
    const { x, y, z } = localPlane.normal;
    plane.set(x, y, z, localPlane.constant);
    const matrix = mirrored.projectionMatrix;
    farCorner
      .set(Math.sign(x), Math.sign(y), 1, 1)
      .applyMatrix4(eye.projectionMatrixInverse);
    plane.multiplyScalar(2 / plane.dot(farCorner));
    matrix.elements[2] = plane.x;
    matrix.elements[6] = plane.y;
    matrix.elements[10] = plane.z + 1;
    matrix.elements[14] = plane.w;
    mirrored.projectionMatrixInverse.copy(matrix).invert();
    transform.value.multiplyMatrices(matrix, mirrored.matrixWorldInverse);
  }

  function draw(enabled: boolean, frustum: T.Frustum) {
    const { x, y, z } = eye.position;
    const pond = Math.hypot(x - 30, z - 42);
    const room = Math.hypot(Math.abs(x) - 26, z - 1.5);
    const strength = Math.max(
      1 - T.MathUtils.smoothstep(pond, 20, 29),
      1 - T.MathUtils.smoothstep(room, 11, 16),
    );
    surfaceLevel.value =
      hdr && enabled && y > 0.08
        ? strength * (1 - T.MathUtils.smoothstep(y, 8, 22))
        : 0;
    if (surfaceLevel.value <= 0.001) {
      return;
    }
    if (!surfaces.some((bounds) => frustum.intersectsBox(bounds))) {
      surfaceLevel.value = 0;
      return;
    }
    const { width, height } = renderer.domElement;
    const scale = Math.min(0.52, 860 / Math.max(width, height));
    image.setSize(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
    positionCamera();
    const previous = renderer.getRenderTarget();
    const update = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(image);
    renderer.render(scene, mirrored);
    renderer.setRenderTarget(previous);
    renderer.shadowMap.autoUpdate = update;
  }
  return {
    addSurface,
    draw,
    uniforms: {
      mirroredView: transform,
      reflectedScene: sceneMap,
      reflection: surfaceLevel,
    },
  };
}

export const mirrorUniforms = `
  uniform sampler2D reflectedScene;
  uniform mat4 mirroredView;
  uniform float reflection;
`;

export function mirrorFragment(ice: boolean) {
  const tint = ice
    ? `
      outgoingLight = mix(outgoingLight, light * vec3(0.76, 0.93, 1.0), intensity * 0.76);
      outgoingLight += intensity * 0.21 * light;
    `
    : `
      outgoingLight += light * intensity * vec3(0.38, 0.32, 0.34);
    `;
  return `
    if (reflection > 0.) {
      vec4 remote = mirroredView * vec4(worldPoint, 1.);
      vec2 uv = remote.xy / remote.w * 0.5 + 0.5;
      vec2 ripple = texture2D(frostGrain, worldPoint.xz * 0.051, 1.5).rg - 0.5;
      uv += clamp(planeNormal.xz, vec2(-0.2), vec2(0.2)) * 0.036 + ripple * 0.007;
      vec3 color = texture2D(reflectedScene, uv, ${ice ? "1.22" : "1.78"}).rgb;
      float grazing = 1. - clamp(cameraPosition.y / length(vViewPosition), 0., 1.);
      float intensity = reflection * (0.39 + 0.61 * grazing);
      vec3 light = min(color, vec3(3.2));
      ${tint}
    }
  `;
}
