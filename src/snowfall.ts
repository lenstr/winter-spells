import * as T from "three";
import { paint, randomSequence, vec } from "./art";
import type { Season } from "./calendar";

const particleCounts = {
  autumn: 1740,
  winter: 9200,
  spring: 2460,
  summer: 310,
};

function mapleLeaf(ctx: CanvasRenderingContext2D) {
  ctx.translate(64, 63);
  ctx.strokeStyle = "#ffb039";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(-3, 42, 4, 56);
  ctx.stroke();
  const amber = ctx.createLinearGradient(-18, -52, 18, 30);
  amber.addColorStop(0, "#ffe463");
  amber.addColorStop(0.51, "#ffae25");
  amber.addColorStop(1, "#e9480b");
  ctx.fillStyle = amber;
  ctx.strokeStyle = "#ffe477";
  ctx.lineWidth = 1.5;
  // Draw each half around the same midrib. Leave room in the corners for
  // rotation within the point sprite, even at the tips of the lobes.
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(sign, 1);
    const side = new Path2D(
      "M0 -57 L9 -36 L15 -41 L10 -14 Q11 -8 16 -14 " +
        "L32 -33 L31 -22 L49 -24 L41 -7 L51 -8 L31 10 " +
        "Q26 15 33 16 L42 17 L35 23 L39 29 L16 27 " +
        "L19 34 Q9 31 0 29",
    );
    ctx.fill(side);
    ctx.stroke(side);
    ctx.stroke(
      new Path2D(
        "M0 26 L42 -18 M1 25 L32 23 M0 -10 L11 -33 " +
          "M15 10 L34 4 M20 5 L26 -17",
      ),
    );
    ctx.restore();
  }
  ctx.stroke(new Path2D("M0 30 L0 -53"));
}

function blossomPetal(ctx: CanvasRenderingContext2D) {
  const silk = ctx.createLinearGradient(36, 16, 86, 108);
  silk.addColorStop(0, "#fff8ef");
  silk.addColorStop(0.46, "#ffb7d4");
  silk.addColorStop(1, "#fa4e94");
  ctx.fillStyle = silk;
  ctx.fill(new Path2D("M64 117 C-4 74 28 -12 64 26 C93 -7 135 67 64 117"));
  ctx.strokeStyle = "#ffebf5a1";
  ctx.lineWidth = 1.7;
  ctx.stroke(
    new Path2D(
      "M64 115 Q55 71 64 31 M64 115 Q33 68 45 37 M64 115 Q84 81 83 46",
    ),
  );
}

export function snowfall() {
  const rand = randomSequence(891);
  const count = Math.max(...Object.values(particleCounts));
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
  const leaf = paint(128, mapleLeaf);
  const petal = paint(128, blossomPetal);
  const wind = {
    seconds: { value: 0 },
    anchor: { value: vec() },
    screenHeight: { value: 720 },
    inSchool: { value: false },
    leaves: { value: false },
    petals: { value: false },
    fireflies: { value: false },
    shape: { value: leaf },
  };
  const shared = `
    uniform bool leaves, petals, fireflies;
    varying vec3 sparkle;
    varying float roll, softness, tilt, opacity;
  `;
  const shader = new T.ShaderMaterial({
    uniforms: wind,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      ${shared}
      attribute vec2 variation;
      uniform float seconds, screenHeight;
      uniform vec3 anchor;
      uniform bool inSchool;

      bool underCover(vec3 p) {
        // The courtyard and the indoor staircase share the same world
        // coordinates. Only outdoor weather belongs beyond the arch.
        if (inSchool && p.z < -28.) {
          return true;
        }
        vec2 gate = vec2(abs(p.x), p.z);
        // The covered walks are open to the court. Keep weather outside
        // the room behind them, even when looking through an open arch.
        if (p.y < 12. && gate.x > 7.7 && gate.x < 38. && p.z < -17. && p.z > -32.) {
          return true;
        }
        vec2 window = vec2(gate.x - 26., p.z - 1.5);
        if (p.y < 11. && length(p.xz - vec2(53., -25.)) < 3.6) {
          return true;
        }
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
        if (leaves || petals) {
          p.x += age * 0.41 + 0.66 * flurry + 0.37 * drift;
          p.z += sin(age * 1.71 + phase) * 0.48;
          p.y += age * (petals ? 0.18 : 0.05) + 0.21 * sin(phase + age * 2.23);
        }
        vec3 span = vec3(70., 32., 70.);
        vec3 centre = anchor + vec3(0., 8., 0.);
        vec3 local = mod(p - centre + span * 0.5, span) - span * 0.5;
        p = centre + local;
        if (fireflies) {
          // Keep the fireflies near the grass, even when flying overhead.
          p.y = 0.68 + position.y * 0.091 + 0.28 * drift + 0.18 * flurry;
          local.y = p.y - anchor.y;
        }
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
        if (leaves || petals) {
          size = (0.145 + variation.x * 0.136) * (petals ? 0.57 : 1.);
        } else if (fireflies) {
          size = 0.29 + variation.x * 0.22;
        }
        float pixels = screenHeight * size * projectionMatrix[1][1] / (-2. * eye.z);
        float fade = 1. - smoothstep(27., 35., max(abs(local.x), abs(local.z)));
        fade *= 1. - smoothstep(12., 16., abs(local.y));
        fade *= smoothstep(1.1, 3.8, -eye.z) * smoothstep(0., 0.19, p.y);
        roll = phase + age * (0.44 + variation.y);
        softness = 1. - smoothstep(1.5, 5.6, -eye.z);
        tilt = 1.;
        opacity = fade;
        if (leaves || petals) {
          roll += 0.7 * flurry + drift;
          tilt = 0.22 + 0.78 * abs(sin(phase + age * (0.78 + variation.x)));
          vec3 amber = mix(vec3(1., 0.24, 0.27), vec3(1.34, 1.6, 1.), variation.y);
          vec3 rose = mix(vec3(1., 0.43, 0.7), vec3(1.33, 1.28, 1.41), variation.y);
          sparkle = (petals ? rose : amber) * (0.57 + 0.6 * tilt);
          opacity *= smoothstep(0.8, 3.2, pixels);
        } else if (fireflies) {
          float pulse = 0.5 + 0.5 * sin(age * (1.7 + variation.x) + phase);
          sparkle = vec3(4., 2.93, 0.41) * fade * (0.14 + pulse * pulse);
        } else {
          float illumination = mix(0.55, 1.21, variation.y);
          sparkle = mix(vec3(0.69, 0.84, 1.), vec3(1., 0.9, 0.79), variation.x);
          sparkle *= illumination * fade * smoothstep(0.13, 1.8, pixels);
        }
        gl_PointSize = clamp(pixels, 1.88, leaves ? 92. : 57.);
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: `
      ${shared}
      uniform sampler2D shape;
      void main() {
        vec2 v = gl_PointCoord * 2. - 1.;
        float r2 = dot(v, v);
        if (r2 >= 1.) {
          discard;
        }
        if (leaves || petals) {
          float c = cos(roll);
          float s = sin(roll);
          vec2 uv = mat2(c, s, -s, c) * v;
          uv.x /= tilt;
          vec4 pigment = texture2D(shape, uv * 0.5 + 0.5);
          gl_FragColor = vec4(sparkle * pigment.rgb, pigment.a * opacity);
          return;
        }
        if (fireflies) {
          float light = exp(-r2 * 116.) + 0.19 * exp(-r2 * 5.);
          gl_FragColor = vec4(sparkle, light);
          return;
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
  function setSeason(season: Season) {
    geometry.setDrawRange(0, particleCounts[season]);
    wind.leaves.value = season === "autumn";
    wind.petals.value = season === "spring";
    wind.fireflies.value = season === "summer";
    wind.shape.value = wind.petals.value ? petal : leaf;
    shader.blending =
      wind.leaves.value || wind.petals.value
        ? T.NormalBlending
        : T.AdditiveBlending;
  }
  function update(seconds: number, hero: T.Vector3) {
    wind.seconds.value = seconds;
    wind.anchor.value.copy(hero);
  }
  return { flakes, update, setSeason, inSchool: wind.inSchool };
}
