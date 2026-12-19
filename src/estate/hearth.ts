import * as T from "three";
import {
  Scenery,
  bronze,
  candle,
  gold,
  lightSprite,
  lit,
  pebble,
  ring,
  rod,
  standard,
  star,
  starMap,
  tau,
  timber,
  vec,
} from "../art";

// One swirling liquid surface, viewed through the lip of the brass vessel.
function liquid() {
  const time = { value: 0 };
  const tint = { value: new T.Color(0x43f4eb) };
  const pulse = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { time, tint, pulse },
    vertexShader: `
      varying vec2 local;
      uniform float time;
      void main() {
        local = uv - 0.5;
        float r = length(local);
        vec3 p = position;
        p.z +=
            0.012 * cos(r * 29. - time * 2.7) + 0.006 * sin(local.x * 20. + time * 3.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 local;
      uniform vec3 tint;
      uniform float time;
      uniform float pulse;
      void main() {
        float r = length(local);
        float a = atan(local.y, local.x) + time * 0.52 + r * 8.;
        float flow = sin(a * 4. + cos(a * 3. + time * 0.4) + r * 12.);
        float ribbon = pow(max(0., flow), 5.);
        float sparks =
            pow(max(0., cos(a * 7. + time * 0.96) * sin(r * 42. - time * 2.)), 4.);
        vec3 surface = tint * (0.45 + 1.3 * (1. - r) + ribbon + sparks + pulse);
        surface += vec3(0.7, 0.89, 1.) * (ribbon * 0.65 + sparks);
        gl_FragColor = vec4(surface, 1.);
      }
    `,
  });
  const mesh = new T.Mesh(new T.CircleGeometry(0.519, 64, 0, tau), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 1.235, -1.827);
  return { mesh, time, tint, pulse };
}

function fire() {
  const time = { value: 0 };
  const geo = new T.PlaneGeometry(1.69, 1.033, 16, 8);
  const material = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      uniform float time;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.x += sin(time * 2.55 + uv.y * 5.3) * uv.y * 0.071;
        p.z += 0.093 * cos(uv.x * 12. + time * 2.1);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float grain(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
                   mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y);
      }
      void main() {
        vec2 uv = vec2(vUv.x, vUv.y);
        vec2 drift = vec2(uv.x * 8., uv.y * 2.9 - time * 2.7);
        float n = grain(drift) * 0.72 + grain(drift * 2.21) * 0.28;
        float edge = pow(abs(uv.x - 0.5) * 2., 2.) * 0.66;
        float f = n - uv.y * 0.918 - edge + 0.172;
        float heat = smoothstep(-0.02, 0.81, f);
        vec3 color = mix(vec3(2.69, 0.075, 0.004), vec3(6., 4.06, 0.53), heat);
        gl_FragColor =
            vec4(color, smoothstep(0., 0.139, f) * smoothstep(0., 0.17, uv.y) *
                            (1. - smoothstep(0.757, 1., uv.y)));
      }
    `,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.position.set(0, 0.614, -2.287);
  return { mesh, time };
}

function brassware(set: Scenery) {
  const iron = standard(0x1d1b32, 0.36, 0.54);
  const vessel = new T.LatheGeometry(
    [
      [0, 0.35],
      [0.33, 0.35],
      [0.485, 0.396],
      [0.611, 0.536],
      [0.678, 0.755],
      [0.682, 0.898],
      [0.611, 1.087],
      [0.557, 1.169],
      [0.592, 1.224],
      [0.599, 1.265],
      [0.532, 1.274],
      [0.507, 1.173],
      [0.547, 1.115],
    ].map(([r, y]) => new T.Vector2(r, y)),
    56,
  );
  set.put(vessel, iron, 0, 0, -1.827);
  for (const [y, r, d] of [
    [0.479, 0.552, 0.84],
    [0.595, 0.647, 0.71],
    [1.026, 0.648, 0.84],
    [1.222, 0.591, 1.52],
    [1.263, 0.588, 0.61],
  ]) {
    set.put(ring, gold, 0, y, -1.827, r, r, d, -Math.PI / 2);
  }
  for (const sign of [-1, 1]) {
    set.put(ring, gold, sign * 0.682, 0.966, -1.827, 0.196, 0.147, 0.971);
    set.put(pebble, bronze, sign * 0.625, 0.941, -1.827, 0.094);
    for (const z of [-1.5, -2.117]) {
      set.beam(
        vec(0.414 * sign, 0.45, z),
        vec(0.591 * sign, 0.144, z),
        0.047,
        gold,
      );
      set.put(pebble, bronze, 0.591 * sign, 0.14, z, 0.111, 0.068, 0.127);
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.186 + 0.082 * i;
      set.put(
        rod,
        timber,
        0.052 * sign,
        y,
        -1.719 - i * 0.267,
        0.112,
        1.508,
        0.112,
        Math.PI / 2,
        sign * 1.35,
      );
      set.put(
        rod,
        litCoals,
        0,
        y + 0.061,
        -1.719 - i * 0.267,
        0.067,
        1.261,
        0.067,
        Math.PI / 2,
        sign * 1.35,
      );
    }
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * tau;
    const r = 0.693;
    set.put(
      star,
      i === 0 ? candle : gold,
      r * Math.sin(a),
      0.814,
      r * Math.cos(a) - 1.827,
      i === 0 ? 0.147 : 0.082,
      i === 0 ? 0.181 : 0.104,
      0.26,
      0,
      a,
    );
  }
}
const litCoals = lit(0xff6623, 2.1);

export function fireplace(room: T.Group) {
  const set = new Scenery();
  brassware(set);
  set.bake(room);
  const brew = liquid();
  const flame = fire();
  const halo = lightSprite(0x37ffe2, 2.3, 0.6);
  halo.position.set(0, 1.35, -1.83);
  const warmth = lightSprite(0xff5817, 2.56, 0.77);
  warmth.position.set(0, 0.464, -1.61);
  const sprites = new T.BufferGeometry();
  const count = 82;
  const colors = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  const points = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  sprites.setAttribute("position", points);
  sprites.setAttribute("color", colors);
  const sparks = new T.Points(
    sprites,
    new T.PointsMaterial({
      map: starMap,
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      size: 0.178,
    }),
  );
  sparks.frustumCulled = false;
  room.add(brew.mesh, flame.mesh, halo, warmth, sparks);
  const accent = new T.Color(0x43f4eb);
  const target = new T.Color(0x43f4eb);
  function stir(tone: number) {
    target.setHex(tone);
    brew.pulse.value = 1.5;
  }
  function update(time: number, dt: number) {
    brew.time.value = flame.time.value = time;
    brew.pulse.value = T.MathUtils.damp(brew.pulse.value, 0, 3.8, dt);
    accent.lerp(target, 1 - Math.exp(-7 * dt));
    brew.tint.value.copy(accent);
    halo.material.color.copy(accent);
    halo.material.opacity =
      0.53 + 0.132 * Math.sin(time * 3.217) + brew.pulse.value * 0.24;
    warmth.material.opacity = 0.71 + 0.126 * Math.sin(time * 6.129);
    for (let i = 0; i < count; i++) {
      const t = (time * (0.337 + 0.09 * (i % 4)) + i * 0.83683) % 1;
      const a = i * 65.1371 + t * 2.79;
      const start = i % 3 === 0;
      const r = start ? 0.681 : 0.126 + (0.312 * (i % 7)) / 7;
      const y = start
        ? 0.335 + t * 1.081
        : 1.298 + t * (1.16 + brew.pulse.value * 0.32);
      points.setXYZ(i, r * Math.sin(a), y, -1.84 + r * Math.cos(a));
      const power =
        2.14 * Math.sin(Math.PI * t) * Math.max(0, Math.sin(i + time * 3.1));
      if (start) {
        colors.setXYZ(i, power, power * 0.25, 0.072 * power);
      } else {
        colors.setXYZ(i, power * accent.r, power * accent.g, power * accent.b);
      }
    }
    points.needsUpdate = colors.needsUpdate = true;
  }
  return { update, stir, liquid: brew.mesh };
}
