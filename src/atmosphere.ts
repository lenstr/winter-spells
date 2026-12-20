import * as T from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { randomSequence, starMap, tau } from "./art";

// Paired depth samples reject a sloping floor. Only nearby geometry that
// rises above the surrounding surface casts a soft contact shadow.
export function contactPass(camera: T.PerspectiveCamera) {
  const pass = new ShaderPass({
    name: "ContactShadows",
    uniforms: {
      tDiffuse: { value: null },
      depthMap: { value: null },
      focus: { value: 0 },
      aperture: { value: 1 },
      clip: { value: new T.Vector2(camera.near, camera.far) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse, depthMap;
      uniform vec2 clip;
      uniform float focus, aperture;
      varying vec2 vUv;
      float metres(vec2 at) {
        float z = texture2D(depthMap, at).x;
        return clip.x * clip.y / mix(clip.y, clip.x, z);
      }
      float horizon(float dz, float radius) {
        float slope = dz * inversesqrt(dz * dz + radius * radius);
        return slope * (1.0 - smoothstep(0.28, 1.24, abs(dz)));
      }
      void main() {
        vec3 color = texture2D(tDiffuse, vUv).rgb;
        float z = metres(vUv);
        vec2 pixel = 1.0 / vec2(textureSize(depthMap, 0));
        float angle =
            6.283 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00583))));
        // The falloff is zero beyond 82 metres, including the sky.
        if (z < 82.0) {
          vec2 direction = vec2(cos(angle), sin(angle));
          float ao = 0.0;
          for (int i = 0; i < 8; i++) {
            direction = mat2(0.737, 0.676, -0.676, 0.737) * direction;
            float span = (float(i) + 1.0) * 0.125;
            float pixels = 1.3 + min(32.0, 0.31 / (pixel.y * z)) * span * span;
            float r = pixels * pixel.y * z;
            vec2 offset = pixel * direction * pixels;
            float a = horizon(z - metres(vUv + offset), r);
            float b = horizon(z - metres(vUv - offset), r);
            ao += clamp(a + b - 0.09, 0.0, 1.0);
          }
          float shadow = ao * 0.125 * (1.0 - smoothstep(25.0, 82.0, z));
          color *= 1.0 - vec3(0.60, 0.57, 0.46) * shadow;
        }
        // Keep the speaker and the brim of the hat sharp. Sample only
        // behind the focus plane to avoid bleeding foreground silhouettes.
        if (focus > 0. && z > focus + 0.73) {
          float radius = smoothstep(focus + 0.73, focus + 7.13, z) * aperture * 0.014;
          vec3 bokeh = color;
          float amount = 1.;
          vec2 offset = vec2(cos(angle), sin(angle));
          for (int i = 1; i <= 32; i++) {
            offset = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * offset;
            vec2 sampleAt = vUv + vec2(pixel.x / pixel.y, 1.) * offset * radius *
                                      sqrt(float(i) / 32.);
            float accepted = smoothstep(focus + 0.31, focus + 1.41, metres(sampleAt));
            bokeh += texture2D(tDiffuse, sampleAt).rgb * accepted;
            amount += accepted;
          }
          color = bokeh / amount;
        }
        float grey = dot(color, vec3(0.21, 0.72, 0.07));
        color = mix(vec3(grey), color, 1.065);
        gl_FragColor = vec4(max(vec3(0.0), color), 1.0);
      }
    `,
  });
  pass.material.depthTest = false;
  pass.material.depthWrite = false;
  return pass;
}

export function constellations() {
  const rand = randomSequence(895851);
  const positions = [];
  const phase = [];
  const count = 1400;
  for (let i = 0; i < count; i++) {
    const a = rand() * tau;
    const h = 0.07 + rand() * 0.88;
    const r = 235 * Math.sqrt(1 - h * h);
    positions.push(Math.sin(a) * r, 235 * h, Math.cos(a) * r);
    phase.push(rand() * tau);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("phase", new T.Float32BufferAttribute(phase, 1));
  const mat = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      glint: { value: starMap },
      strength: { value: 0 },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      uniform float strength;
      attribute float phase;
      varying float flux;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        float twinkle = 0.5 + 0.5 * sin(phase * 6.0 + time * (0.6 + phase * 0.26));
        float size = 1.0 + 4.0 * pow(phase / 6.29, 6.0);
        flux = strength * smoothstep(16.0, 71.0, position.y) * (0.08 + twinkle * 0.8);
        gl_PointSize = (1.9 + twinkle) * size;
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: `
      varying float flux;
      uniform sampler2D glint;
      void main() {
        float light = texture2D(glint, gl_PointCoord).a;
        gl_FragColor = vec4(vec3(1.0, 0.88, 0.76), light * flux);
      }
    `,
  });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    update(t: number, camera: T.Camera, strength: number) {
      points.visible = strength > 0.001;
      mat.uniforms.strength.value = strength;
      points.position.copy(camera.position);
      mat.uniforms.time.value = t;
    },
  };
}
