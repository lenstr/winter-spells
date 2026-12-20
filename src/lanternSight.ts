import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Check the depth already rendered at the centres of the closest candidates.
// One tiny strip covers a whole cast, including overlapping rows of lights.
// No raycast through the castle masonry or extra pass on an idle frame.
const limit = 8;

type Probe = { x: number; y: number; depth: number };

export function lanternSight(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  depth: T.DepthTexture,
) {
  const probes = Array.from({ length: limit }, () => new T.Vector3());
  const result = new T.WebGLRenderTarget(limit, 1, { depthBuffer: false });
  const pixels = new Uint8Array(limit * 4);
  const strip = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: {
        depthMap: { value: depth },
        clip: { value: new T.Vector2(camera.near, camera.far) },
        probes: { value: probes },
      },
      vertexShader: `
        void main() {
          gl_Position = vec4(position.xy, 0., 1.);
        }
      `,
      fragmentShader: `
        uniform sampler2D depthMap;
        uniform vec2 clip;
        uniform vec3 probes[${limit}];
        void main() {
          vec3 lamp = probes[int(gl_FragCoord.x)];
          float z = texture2D(depthMap, lamp.xy).r;
          float surface = clip.x * clip.y / mix(clip.y, clip.x, z);
          gl_FragColor = vec4(step(lamp.z, surface), 0., 0., 1.);
        }
      `,
      depthTest: false,
      depthWrite: false,
    }),
  );
  let previous = 0;
  let lastCount = 0;
  return (hits: Probe[]) => {
    const now = performance.now();
    const count = Math.min(hits.length, limit);
    let refresh = count !== lastCount || now - previous > 200;
    for (let i = 0; i < count; i++) {
      const probe = probes[i];
      const x = hits[i].x / innerWidth;
      const y = 1 - hits[i].y / innerHeight;
      if (
        Math.abs(probe.x - x) + Math.abs(probe.y - y) > 0.006 ||
        Math.abs(probe.z - hits[i].depth) > 0.1
      ) {
        refresh = true;
      }
    }
    if (refresh) {
      previous = now;
      lastCount = count;
      for (let i = 0; i < count; i++) {
        const { x, y, depth } = hits[i];
        probes[i].set(x / innerWidth, 1 - y / innerHeight, depth);
      }
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(result);
      strip.render(renderer);
      renderer.readRenderTargetPixels(result, 0, 0, limit, 1, pixels);
      renderer.setRenderTarget(target);
    }
    for (let i = 0; i < count; i++) {
      if (pixels[4 * i]) {
        return i;
      }
    }
    return -1;
  };
}
