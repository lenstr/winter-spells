import * as T from "three";
import { randomSequence, starMap, tau } from "./art";

const period = 10.8;
const gold = 0xffb642;
const pink = 0xff347e;
const ice = 0x41caff;
const violet = 0xc179ff;
const champagne = 0xffe493;

// Each cue times the explosion. Rockets leave the terrace a second earlier.
// Offsetting the opening pair keeps both sides visible as the courtyard loads.
const cues = [
  [-0.56, -8.7, 12.5, -10.6, pink],
  [-0.36, 8.35, 12.1, -11.2, gold],
  [0.83, -6.68, 11.4, -9.69, ice],
  [1.32, 9.71, 13.04, -11.5, pink],
  [2.41, -9.5, 13.52, -11.53, champagne],
  [2.57, 7.3, 11.02, -10.3, violet],
  [3.84, -7.52, 12.6, -10.8, gold],
  [4.57, 8.1, 13.13, -11.1, ice],
  [5.4, -9.24, 11.6, -10.61, violet],
  [5.82, 9.46, 11.7, -11.46, champagne],
  [6.63, -7.48, 13.1, -11.5, pink],
  [7.28, 8.6, 12.17, -10.91, gold],
  [8.14, -9.35, 12.85, -11.23, ice],
  [8.27, 9.76, 13.41, -11.61, pink],
  [9.05, -6.88, 10.9, -9.78, gold],
  [9.15, 6.46, 10.84, -10.48, ice],
];

function ribbonGeometry() {
  const mesh = new T.InstancedBufferGeometry();
  const vertices: number[] = [];
  const indices: number[] = [];
  const segments = 20;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    vertices.push(-1, t, 0, 1, t, 0);
    if (i > 0) {
      const k = 2 * i;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const corner = vertices.length / 3;
  vertices.push(-1, -1, 1, 1, -1, 1, -1, 1, 1, 1, 1, 1);
  indices.push(
    corner,
    corner + 1,
    corner + 2,
    corner + 2,
    corner + 1,
    corner + 3,
  );
  mesh.setIndex(indices);
  mesh.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  return mesh;
}

function addShells(mesh: T.InstancedBufferGeometry) {
  const positions: number[] = [];
  const motions: number[] = [];
  const tints: number[] = [];
  const random = randomSequence(52849);
  for (const [cue, x, y, z, color] of cues) {
    // Lifetime identifies a rising comet (-1), the flash (0), or a spark (>0).
    positions.push(x, y, z, cue - 1);
    motions.push(0, 0, 0, -1);
    tints.push(...new T.Color(gold).toArray());
    positions.push(x, y, z, cue);
    motions.push(0, 0, 0, 0);
    tints.push(...new T.Color(color).toArray());
    const count = 64;
    const turn = random() * tau;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const angle = turn + i * goldenAngle;
      const depth = (2 * (i + 0.5)) / count - 1;
      const speed = (6.15 + 2.23 * random()) * (i % 4 === 0 ? 0.67 : 1);
      const radial = speed * Math.sqrt(1 - depth * depth);
      const tint = i % 5 === 0 ? champagne : color;
      positions.push(x, y, z, cue + random() * 0.048);
      motions.push(
        Math.cos(angle) * radial,
        Math.sin(angle) * radial + 0.9,
        depth * speed * 0.42,
        1.22 + random() * 0.68,
      );
      tints.push(...new T.Color(tint).toArray());
    }
  }
  mesh.setAttribute(
    "origin",
    new T.InstancedBufferAttribute(new Float32Array(positions), 4),
  );
  mesh.setAttribute(
    "motion",
    new T.InstancedBufferAttribute(new Float32Array(motions), 4),
  );
  mesh.setAttribute(
    "tint",
    new T.InstancedBufferAttribute(new Float32Array(tints), 3),
  );
  mesh.instanceCount = tints.length / 3;
}

// The ribbon and its bright head sample the same trajectory, so tails still
// trace the correct arc after a dropped frame or a tab has been in the background.
function trails(clock: T.IUniform<number>) {
  const mesh = ribbonGeometry();
  addShells(mesh);
  const material = new T.ShaderMaterial({
    uniforms: { clock, period: { value: period } },
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock;
      uniform float period;
      attribute vec4 origin;
      attribute vec4 motion;
      attribute vec3 tint;
      varying vec3 point;
      varying vec3 light;
      varying float glint;

      vec3 path(float t) {
        if (motion.w < 0.0) {
          vec3 start = vec3(sign(origin.x) * 4.7, 5.43, -10.4);
          vec3 p = mix(start, origin.xyz, t);
          p.y += 3.5 * t * (1.0 - t);
          p.x += 0.07 * sin(14.0 * t) * sin(3.14159 * t);
          return p;
        }
        float travel = (1.0 - exp(-1.68 * t)) / 1.68;
        return origin.xyz + motion.xyz * travel - vec3(0.0, 1.62 * t * t, 0.0);
      }

      void main() {
        float age = mod(clock - origin.w, period);
        bool flash = motion.w == 0.0;
        float life = flash ? 0.51 : abs(motion.w);
        if (age >= life || (flash && position.z < 0.5)) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        bool launch = motion.w < 0.0;
        bool head = position.z > 0.5;
        float lag = head ? 0.0 : position.y;
        float t = age - lag * min(age, launch ? 0.51 : 0.81);
        float phase = motion.x * 78.0 + 20.0 * age;
        float fade = 1.0 - smoothstep(0.42, 1.0, age / life);
        float flame = launch ? 1.0 : smoothstep(0.0, 0.16, age) * fade;
        float radius = launch ? 0.155 : 0.116;
        vec4 p = modelViewMatrix * vec4(path(t), 1.0);
        point = position;
        light = tint * flame;
        glint = launch ? 1.0 : 0.7 + 0.3 * cos(phase);
        if (flash) {
          p.xy += position.xy * (0.68 + age * 3.1);
          light = tint * (1.0 - smoothstep(0.0, life, age));
          glint = 0.72;
        } else if (head) {
          p.xy += position.xy * radius * (launch ? 2.36 : 1.75);
        } else {
          vec3 delta = path(t + 0.01) - path(t);
          vec2 vel = (modelViewMatrix * vec4(delta, 0.0)).xy;
          vec2 normal = vec2(-vel.y, vel.x) / max(0.0001, length(vel));
          p.xy += normal * position.x * radius * (1.0 - 0.78 * lag);
        }
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      varying vec3 point;
      varying vec3 light;
      varying float glint;

      void main() {
        vec3 radiance;
        if (point.z > 0.5) {
          float r = dot(point.xy, point.xy);
          float core = exp(-19.0 * r);
          float halo = exp(-4.4 * r);
          radiance = light * glint * (2.5 * halo + 8.0 * core);
        } else {
          float d = point.x * point.x;
          float trail = exp(-1.75 * point.y) * (1.0 - point.y);
          float sparks = pow(0.5 + 0.5 * cos(point.y * 115.0 - glint * 3.0), 5.0);
          float grain = mix(1.0, 0.19 + 2.6 * sparks, smoothstep(0.04, 0.44, point.y));
          radiance = light * trail * grain * (0.68 * exp(-3.9 * d) + 4.6 * exp(-31.0 * d));
        }
        gl_FragColor = vec4(radiance, 1.0);
      }
    `,
  });
  material.forceSinglePass = true;
  const sparks = new T.Mesh(mesh, material);
  sparks.frustumCulled = false;
  return sparks;
}

function confetti() {
  const random = randomSequence(41468);
  const fragments = Array.from({ length: 186 }, () => ({
    phase: random(),
    x: (random() - 0.5) * 8.6,
    z: random() * 11 - 10.7,
    speed: 0.116 + 0.067 * random(),
    spin: (random() - 0.5) * 11,
    size: 0.029 + 0.046 * random(),
  }));
  const ribbons = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    fragments.length,
  );
  ribbons.frustumCulled = false;
  ribbons.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const palette = [champagne, gold, ice, gold, pink, violet];
  fragments.forEach((_, i) => {
    ribbons.setColorAt(
      i,
      new T.Color(palette[i % palette.length]).multiplyScalar(2.6),
    );
  });
  const piece = new T.Object3D();
  const glints = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(fragments.length * 3), 3);
  const colors = new T.BufferAttribute(
    new Float32Array(fragments.length * 3),
    3,
  );
  glints.setAttribute("position", pos);
  glints.setAttribute("color", colors);
  const stars = new T.Points(
    glints,
    new T.PointsMaterial({
      size: 0.65,
      map: starMap,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  stars.frustumCulled = false;
  const glow = new T.Color(champagne);
  function update(time: number) {
    fragments.forEach((f, i) => {
      const fall = (f.phase + time * f.speed) % 1;
      const wave = time * 1.6 + i;
      const height = -f.z / 3 + 0.36 + (1 - fall) * 5.91;
      piece.position.set(
        f.x + 0.53 * Math.cos(wave),
        height,
        f.z + 0.42 * Math.sin(wave),
      );
      piece.rotation.set(f.spin * time, wave, 0.3 * wave);
      const size = f.size * Math.min(1, fall * 10, (1 - fall) * 8);
      piece.scale.set(size, size * 1.85, 1);
      piece.updateMatrix();
      ribbons.setMatrixAt(i, piece.matrix);
      const blink = Math.max(0, Math.sin(time * (4.1 + f.phase * 2) + i * 2.7));
      const power = 6 * blink ** 10 * (size / 0.075);
      pos.setXYZ(
        i,
        piece.position.x,
        piece.position.y,
        piece.position.z + 0.022,
      );
      colors.setXYZ(i, glow.r * power, glow.g * power, glow.b * power);
    });
    ribbons.instanceMatrix.needsUpdate = true;
    pos.needsUpdate = true;
    colors.needsUpdate = true;
  }
  return { ribbons, stars, update };
}

export function createFireworks() {
  const root = new T.Group();
  root.name = "Праздничный салют";
  const clock = { value: 0 };
  const shower = confetti();
  root.add(trails(clock), shower.ribbons, shower.stars);
  function update(time: number) {
    clock.value = time % period;
    shower.update(time);
  }
  update(0);
  return { root, update };
}
