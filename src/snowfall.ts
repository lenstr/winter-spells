import * as T from "three";
import { randomSequence, vec } from "./art";

export function snowfall() {
  const rand = randomSequence(891);
  const count = 9200;
  const geometry = new T.BufferGeometry();
  const spawn = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    spawn[i * 3] = rand() * 70;
    spawn[i * 3 + 1] = rand() * 32;
    spawn[i * 3 + 2] = rand() * 70;
    seeds[i * 2] = rand();
    seeds[i * 2 + 1] = rand();
  }
  geometry.setAttribute("position", new T.BufferAttribute(spawn, 3));
  geometry.setAttribute("variation", new T.BufferAttribute(seeds, 2));

  // Advect one field in world space. A flake passes behind the windows,
  // continues falling during a dialogue and has the same position in the ice.
  const wind = {
    seconds: { value: 0 },
    anchor: { value: vec() },
    screenHeight: { value: 720 },
  };
  const shader = new T.ShaderMaterial({
    uniforms: wind,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec2 variation;
      uniform float seconds, screenHeight;
      uniform vec3 anchor;
      varying vec3 sparkle;
      varying float roll;
      varying float softness;

      bool underCover(vec3 p) {
        vec2 gate = vec2(abs(p.x), p.z);
        vec2 window = vec2(gate.x - 26., p.z - 1.5);
        if (p.y < 5.7 && abs(p.x + 24.) < 3.86 && abs(p.z - 42.) < 4.2) {
          return true;
        }
        if (p.y < 17. && dot(window, window) < 89.) {
          return true;
        }
        if (p.y < 22. && gate.x < 10. && abs(p.z + 37.4) < 10.3) {
          return true;
        }
        if (p.y < 13. && gate.x < 2.8 && abs(p.z + 24.) < 5.5) {
          return true;
        }
        if (p.y < 13. && gate.x > 12.75 && gate.x < 17.6 && abs(p.z - 1.) < 14.9) {
          return true;
        }
        return false;
      }
      void main() {
        float phase = variation.y * 6.2832;
        float age = seconds;
        float flurry = sin(age * 0.49 + position.z * 0.185);
        float drift = sin(age * 1.52 + phase);
        vec3 p = position;
        p.x += age * 0.271 + drift * 0.29 + flurry * 1.12;
        p.z += cos(age * 0.83 + phase * 1.7) * 0.43 + 0.29 * flurry;
        p.y -= age * (0.515 + variation.x * 0.826) + 0.183 * drift;
        vec3 span = vec3(70., 32., 70.);
        vec3 centre = anchor + vec3(0., 8., 0.);
        vec3 local = mod(p - centre + span * 0.5, span) - span * 0.5;
        p = centre + local;
        vec4 eye = viewMatrix * vec4(p, 1.);
        if (underCover(p) || p.y < 0. || eye.z > -0.92) {
          gl_Position = vec4(0., 0., 2., 1.);
          gl_PointSize = 1.;
          sparkle = vec3(0.);
          softness = 0.;
          roll = 0.;
          return;
        }
        float size = 0.024 + 0.072 * pow(variation.x, 2.);
        float pixels = screenHeight * size * projectionMatrix[1][1] / (-2. * eye.z);
        float fade = 1. - smoothstep(27., 35., max(abs(local.x), abs(local.z)));
        fade *= 1. - smoothstep(12., 16., abs(local.y));
        fade *= smoothstep(1.1, 3.8, -eye.z) * smoothstep(0., 0.19, p.y);
        float illumination = mix(0.55, 1.21, variation.y);
        sparkle =
            mix(vec3(0.69, 0.84, 1.), vec3(1., 0.9, 0.79), variation.x) * illumination;
        sparkle *= fade * smoothstep(0.13, 1.8, pixels);
        roll = phase + age * (0.44 + variation.y);
        softness = 1. - smoothstep(1.5, 5.6, -eye.z);
        gl_PointSize = clamp(pixels, 1.88, 57.);
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: `
      varying vec3 sparkle;
      varying float roll;
      varying float softness;
      void main() {
        vec2 v = gl_PointCoord * 2. - 1.;
        float r2 = dot(v, v);
        if (r2 >= 1.) {
          discard;
        }
        float spoke = 0.5 + 0.5 * cos(6. * (atan(v.y, v.x + 1e-6) + roll));
        float facet = 1. - smoothstep(0.016, 0.125 + 0.126 * spoke, r2);
        float bloom = exp(-5.4 * r2);
        float bokeh = (1. - smoothstep(0.35, 1., r2)) * 0.32;
        float light = mix(facet * 0.64 + bloom * 0.32, bokeh, softness);
        gl_FragColor = vec4(sparkle, light);
      }
    `,
  });
  const flakes = new T.Points(geometry, shader);
  const viewport = new T.Vector4();
  flakes.frustumCulled = false;
  flakes.onBeforeRender = (renderer) => {
    wind.screenHeight.value = renderer.getCurrentViewport(viewport).w;
  };
  function update(seconds: number, hero: T.Vector3) {
    wind.seconds.value = seconds;
    wind.anchor.value.copy(hero);
  }
  return { flakes, update };
}
