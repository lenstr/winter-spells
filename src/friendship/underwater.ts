import * as T from "three";
import { paint, randomSequence, tau, vec } from "../art";
import type { Point } from "../land";
import { moonPool, type Dive } from "./dive";

const surfaceVertex = `
  varying vec3 world;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    world = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const ripples = `
  varying vec3 world;
  uniform float seconds;

  float caustics(vec2 p) {
    vec2 wave = vec2(0.);
    float t = seconds * 0.47;
    for (int i = 0; i < 3; i++) {
      p = mat2(.8, .6, -.6, .8) * p;
      wave += sin(p + wave.yx * .85 + vec2(t, -t));
      p *= 1.63;
      t *= -1.24;
    }
    float light = abs(wave.x * .64 + wave.y * .78);
    return .18 / (.18 + light * light * 12.);
  }
`;

function rim() {
  const edges = 48;
  const rand = randomSequence(629);
  const position: number[] = [];
  const tint: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i < edges; i++) {
    const angle = (i * tau) / edges;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const radius = moonPool.radius - 0.17 + rand() * 0.15;
    const thickness = 0.09 + 0.073 * rand();
    const width = 0.22 + 0.18 * rand();
    const lip = new T.Color(0x49c8f2).multiplyScalar(0.7 + rand());
    const frost = new T.Color(0xe4ffff).multiplyScalar(1.05 + rand() * 0.51);
    function vertex(r: number, y: number, color: T.Color) {
      position.push(c * r, y, s * r);
      tint.push(color.r, color.g, color.b);
    }
    vertex(radius, 0.01, lip);
    vertex(radius + 0.042, thickness, lip);
    vertex(radius + width * 0.34, thickness + 0.017, frost);
    vertex(radius + width, -0.003, frost);
    for (let j = 0; j < 3; j++) {
      const a = i * 4 + j;
      const b = ((i + 1) % edges) * 4 + j;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  geo.setIndex(faces);
  return new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true }));
}

function createOpening(seconds: T.IUniform<number>) {
  const root = new T.Group();
  root.name = "Полынья у пристани";
  const water = new T.Mesh(
    new T.CircleGeometry(moonPool.radius, 72).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { seconds, center: { value: root.position } },
      vertexShader: surfaceVertex,
      fragmentShader: `
        ${ripples}
        uniform vec3 center;
        void main() {
          vec2 p = world.xz - center.xz;
          float d = length(p);
          float angle = atan(p.y, p.x);
          float rim = smoothstep(1.1, 2.1, d);
          float wave = sin(17. * d - 2.9 * seconds + sin(angle * 3.)) * .5 + .5;
          float glint = caustics(p * 4.);
          vec3 pool = mix(vec3(.006, .091, .22), vec3(.015,.66,.85), rim);
          pool += vec3(.13, .57, .81) * (glint * .29 + pow(wave, 7.) * .16);
          pool += vec3(.16, 1.2, 1.7) * rim * rim * (.68 + glint);
          gl_FragColor = vec4(pool, 1.);
        }
      `,
    }),
  );
  water.position.y = 0.021;
  root.add(water, rim());
  return root;
}

function createBubbles() {
  const count = 124;
  const rand = randomSequence(192);
  const geometry = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(
    new Float32Array(count * 3),
    3,
  );
  geometry.setAttribute("position", positions);
  const map = paint(64, (ctx) => {
    const bubble = ctx.createRadialGradient(31, 31, 2, 32, 32, 30);
    bubble.addColorStop(0, "#88dbff00");
    bubble.addColorStop(0.64, "#5dcaff0d");
    bubble.addColorStop(0.9, "#a8f3ff88");
    bubble.addColorStop(0.99, "#ddffff00");
    ctx.fillStyle = bubble;
    ctx.fillRect(0, 0, 64, 64);
    ctx.beginPath();
    ctx.strokeStyle = "#eafffff0";
    ctx.lineWidth = 6;
    ctx.arc(32, 32, 21, -2.54, -1.55);
    ctx.stroke();
  });
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      size: 0.157,
      transparent: true,
      map,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  const seeds = Array.from({ length: count }, () =>
    vec(rand() * 31 + 14, rand(), rand() * 23 + 31),
  );
  function update(t: number, swimmer: T.Vector3) {
    for (const [i, source] of seeds.entries()) {
      // Small puffs start at the swimmer's face and keep their original
      // horizontal position as the swimmer moves away.
      const close = i < 12;
      const cycle = (source.y + t * (close ? 0.47 : 0.17)) % 1;
      const y = -(1 - cycle) * (close ? 3.1 : 6.7) - 0.13;
      if (close && (positions.getY(i) > y || !positions.getY(i))) {
        source.x = swimmer.x + 0.25 * Math.cos(i * 5.38);
        source.z = swimmer.z + 0.25 * Math.sin(i * 5.38);
      }
      positions.setXYZ(
        i,
        source.x + 0.093 * Math.sin(t * 2.2 + i),
        y,
        source.z + 0.081 * Math.cos(t * 2.8 + i),
      );
    }
    positions.needsUpdate = true;
  }
  return { points, update };
}

// An enclosed volume sits physically below the surface. The ripple field
// stays in world space so turning around does not turn the light shafts.
function createDepths(seconds: T.IUniform<number>) {
  const root = new T.Group();
  root.name = "Под водой";
  const volume = new T.Mesh(
    new T.CylinderGeometry(146, 146, 7.3, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { seconds },
      vertexShader: surfaceVertex,
      fragmentShader: `
        ${ripples}
        void main() {
          vec3 ray = normalize(world - cameraPosition);
          float roof = smoothstep(.04, .52, ray.y);
          float floorGlow = smoothstep(.08, .68, -ray.y);
          float range = length(world - cameraPosition);
          float clarity = exp(-range * .086);
          vec3 haze = mix(vec3(.002,.026,.097), vec3(.012,.29,.45),
            smoothstep(-.63, .51, ray.y));
          vec2 uv = world.xz + .34 * sin(world.zx * .82 + seconds * .38);
          float caustic = caustics(uv * 1.51);
          vec3 sand = vec3(.026,.24,.31) * (.8 + caustic * 1.14);
          vec3 surface = vec3(.081,.93,1.12) * (.61 + caustic * .93);
          vec3 water = mix(haze, sand, floorGlow * clarity);
          water = mix(water, surface, roof * clarity);
          vec2 light = normalize(vec2(.49,.85));
          float beam = 0.;
          for (int i = 0; i < 6; i++) {
            float reach = (float(i) + .5) * 1.16;
            vec3 p = cameraPosition + ray * min(range, reach);
            vec2 q = p.xz + p.y * light * .46;
            float rayBand = sin(q.y * 2.8 + seconds * .43 + sin(q.x + seconds * .22));
            beam += pow(.5 + .5 * rayBand, 9.) * (.58 + .42 * cos(q.x * 1.3));
          }
          water += beam * vec3(.025,.121,.137) * smoothstep(-.77,.5,ray.y);
          gl_FragColor = vec4(water, 1.);
        }
      `,
    }),
  );
  volume.position.set(30, -3.655, 42);
  const bubbles = createBubbles();
  // Soften the instant at which the lens passes through the thin water
  // mesh. Once submerged, only a gentle blue edge tint remains.
  const crossing = { value: 0 };
  const depth = { value: 0 };
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { crossing, depth },
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: `
        varying vec2 offset;
        void main() {
          offset = position.xy;
          gl_Position = vec4(offset, 0., 1.);
        }
      `,
      fragmentShader: `
        uniform float crossing;
        uniform float depth;
        varying vec2 offset;
        void main() {
          vec3 tint = mix(vec3(.004,.078,.18), vec3(.073,.52,.73), crossing);
          float shade = depth * (.067 + dot(offset, offset) * .145);
          gl_FragColor = vec4(tint, mix(shade, .97, crossing));
        }
      `,
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 99;
  root.add(volume, bubbles.points, veil);
  return { root, volume, bubbles, crossing, depth };
}

// The camera below the ice must not see the underside of terrain,
// foundations and scenery. Layers 0–2 are the world, surface and shadows.
const underIce = 3;

export function lakeView(scene: T.Scene, camera: T.PerspectiveCamera) {
  const seconds = { value: 0 };
  let pool: T.Group | undefined;
  let depths: ReturnType<typeof createDepths> | undefined;
  let surfaceMask: number | undefined;

  function opening(center?: Point) {
    if (center && !pool) {
      pool = createOpening(seconds);
      pool.traverse((part) => part.layers.set(1));
      scene.add(pool);
    }
    if (pool) {
      pool.visible = !!center;
      if (center) {
        pool.position.set(center.x, 0, center.z);
      }
    }
  }

  function surface() {
    if (surfaceMask !== undefined) {
      camera.layers.mask = surfaceMask;
      surfaceMask = undefined;
    }
  }

  function reset() {
    surface();
    if (depths) {
      depths.root.visible = false;
    }
  }

  function update(t: number, dive: Dive, avatar: T.Group, tilt: number) {
    seconds.value = t;
    opening(dive.opening);
    const depth = dive.amount;
    if (depth === 0) {
      reset();
      return;
    }
    // Preserve the usual camera yaw and shoulder offset. Limit vertical
    // tilt to keep the lens between the lakebed and the surface.
    const submerge = T.MathUtils.smoothstep(depth, 0.26, 1);
    camera.position.y = T.MathUtils.lerp(
      camera.position.y,
      -2.71 - tilt * 1.7,
      submerge,
    );
    camera.rotation.x = T.MathUtils.lerp(
      camera.rotation.x,
      tilt * 0.56 - 0.056,
      depth,
    );
    camera.updateMatrixWorld();
    if (!depths) {
      depths = createDepths(seconds);
      depths.root.traverse((part) => part.layers.enable(underIce));
      avatar.traverse((part) => part.layers.enable(underIce));
      for (const child of scene.children) {
        if (child instanceof T.Light) {
          child.layers.enable(underIce);
        }
      }
      scene.add(depths.root);
    }
    depths.root.visible = true;
    depths.depth.value = submerge;
    depths.crossing.value =
      (1 - T.MathUtils.smoothstep(Math.abs(camera.position.y), 0, 0.94)) *
      T.MathUtils.smoothstep(depth, 0.12, 0.37);
    depths.volume.visible = camera.position.y < 0;
    depths.bubbles.points.visible = depths.volume.visible;
    if (depths.volume.visible) {
      surfaceMask ??= camera.layers.mask;
      camera.layers.set(underIce);
      depths.bubbles.update(t, avatar.position);
    } else {
      surface();
    }
  }
  return { update, reset, opening };
}
