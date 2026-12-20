import * as T from "three";
import { Scenery, paint, pebble, randomSequence, standard, tau } from "../art";
import type { Season } from "../calendar";
import { immersion, onLake, onPier, shoreline } from "../land";

const wakeCount = 5;

// A seamless height field. Store its slopes and ridges so even the fast
// renderer can animate the surface without tracing a reflected scene.
function waveMap() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const bytes = new Uint8ClampedArray(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = (col / size) * tau;
      const z = (row / size) * tau;
      const sway = Math.sin(3 * x + 2 * z) + Math.cos(x - 4 * z);
      const wind = Math.cos(5 * x + z + sway);
      heights[row * size + col] =
        0.53 * Math.sin(3 * x + 9 * z + 1.24 * sway) +
        0.28 * Math.cos(8 * x - 11 * z + 1.72 * wind) +
        0.17 * Math.sin(5 * x + 19 * z + 3 * wind) +
        0.09 * Math.cos(13 * x - 27 * z + 2.3 * sway);
    }
  }

  function height(x: number, z: number) {
    return heights[((z + size) % size) * size + ((x + size) % size)];
  }
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const pixel = (z * size + x) * 4;
      bytes[pixel] = 128 + (height(x + 1, z) - height(x - 1, z)) * 219;
      bytes[pixel + 1] = 128 + (height(x, z + 1) - height(x, z - 1)) * 164;
      bytes[pixel + 2] = 128 + height(x, z) * 116;
      bytes[pixel + 3] = 255;
    }
  }
  const waves = new T.DataTexture(new Uint8Array(bytes.buffer), size, size);
  waves.wrapS = T.RepeatWrapping;
  waves.wrapT = T.RepeatWrapping;
  waves.generateMipmaps = true;
  waves.minFilter = T.LinearMipmapLinearFilter;
  waves.magFilter = T.LinearFilter;
  waves.needsUpdate = true;
  return waves;
}

const waterUniforms = `
  uniform vec4 wakeSources[${wakeCount}];
  uniform sampler2D waves;
  uniform vec3 lakeHorizon;
  uniform float lakeNight;
  varying float depthFraction;
`;

// Use the same projection as the ice and the observation room floors.
// Short wind waves bend the reflected image. Broad swells colour the water
// under it, including where the reflection fades out at flight altitude.
export const waterReflection = `
  vec2 pond = worldPoint.xz;
  vec2 wind = vec2(0.013, -0.035) * winterSeconds;
  vec3 swell = texture2D(waves, pond * 0.069 + wind).rgb - 0.5;
  vec3 chop = texture2D(waves, pond.yx * 0.124 - wind * 0.72).grb - 0.5;
  vec3 fine = texture2D(waves, pond * 0.236 + wind.yx * 1.17).rgb - 0.5;
  float detail = 1.0 - smoothstep(13.0, 40.0, cameraPosition.y);
  vec2 tilt = swell.rg + chop.rg * 0.57 + fine.rg * 0.31 * detail;
  float foam = 0.0;
  for (int i = 0; i < ${wakeCount}; i++) {
    vec4 wake = wakeSources[i];
    float age = winterSeconds - wake.z;
    if (age >= 0.0 && age < 1.6) {
      vec2 away = pond - wake.xy;
      float radius = length(away);
      float band = radius - 0.24 - age * 1.09;
      float power = wake.w * (1.0 - smoothstep(0.05, 1.6, age));
      float pulse = 1.0 - smoothstep(0.0, 0.22, abs(band));
      tilt += power * pulse * sin(band * 21.0) * away / max(0.01, radius);
      foam += power * (1.0 - smoothstep(0.0, 0.067, abs(band + 0.045 * fine.b)));
    }
  }
  float depth = depthFraction + 0.024 * swell.b + 0.011 * chop.b;
  float shallows = 1.0 - smoothstep(0.0, 0.36, depth);
  float verge = 1.0 - smoothstep(0.0, 0.079, depth);
  vec3 shoal = mix(vec3(0.047, 0.65, 0.53), vec3(0.59, 0.66, 0.29), verge);
  vec3 pool = mix(outgoingLight * 0.52 + vec3(0.005, 0.092, 0.121), shoal, shallows);
  pool *= 0.9 + 0.26 * swell.b + 0.23 * chop.b + 0.1 * fine.b;
  float rays = 1.0 - smoothstep(0., 0.073, abs(chop.b + 0.63 * swell.b));
  pool += rays * shallows * vec3(0.135, 0.21, 0.18);
  pool *= mix(vec3(1.), vec3(0.18, 0.29, 0.52), lakeNight);

  vec3 sight = normalize(cameraPosition - worldPoint);
  vec3 waveNormal = normalize(vec3(tilt.x * 0.29, 1., tilt.y * 0.29));
  float grazing = 1.0 - clamp(dot(sight, waveNormal), 0.0, 1.0);
  float fresnel = 0.13 + 0.65 * pow(grazing, 2.5);
  vec3 sky = vec3(0.12, 0.34, 0.57);
  if (reflection < 1.0) {
    // At low quality the mirror pass is disabled. Reflect a shaded sky
    // instead so a change of season is still visible from the pier.
    vec3 ray = reflect(-sight, waveNormal);
    float horizon = 1.0 - smoothstep(0.12, 0.68, ray.y);
    float clouds = 0.8 + 0.48 * swell.b + 0.31 * chop.b;
    sky = mix(sky, lakeHorizon * clouds, horizon);
    vec3 moonSky = mix(vec3(0.012, 0.026, 0.095), vec3(0.038, 0.068, 0.19) * clouds, horizon);
    sky = mix(sky, moonSky, lakeNight);
    float glint = max(dot(ray, normalize(vec3(0.52, 0.38, -0.85))), 0.0);
    float moon = max(dot(ray, normalize(vec3(-0.74, 0.42, 0.86))), 0.0);
    sky += mix(vec3(2.4, 1.9, 1.4) * pow(glint, 155.0),
               vec3(1.3, 1.1, 0.83) * pow(moon, 190.0), lakeNight);
  }
  if (reflection > 0.0) {
    vec4 projection = mirroredView * vec4(worldPoint, 1.0);
    vec2 sampleUV = projection.xy / projection.w * 0.5 + 0.5;
    vec2 screenSlope = (mat3(viewMatrix) * vec3(tilt.x, 0., tilt.y)).xy;
    sampleUV += vec2(screenSlope.x, tilt.y + 0.42 * screenSlope.y) * vec2(0.039, 0.071);
    vec3 image = texture2D(reflectedScene, clamp(sampleUV, 0.002, 0.998), 0.38).rgb;
    sky = mix(sky, min(image, vec3(3.2)), reflection);
  }
  outgoingLight = mix(pool, sky, fresnel * (1.0 - 0.55 * verge));
  float sparkle = smoothstep(0.51, 0.72, tilt.y + 0.27 * fine.b) * detail;
  outgoingLight += sparkle * vec3(0.62, 1.02, 1.16);
  outgoingLight += foam * vec3(0.51, 1.19, 1.31);
`;

function lilyPads(root: T.Group) {
  const rand = randomSequence(479);
  const leaf = new T.CircleGeometry(1, 21, 0.17, tau - 0.34);
  const green = standard(0x438944);
  const lime = standard(0x9dbc4e);
  const ivory = standard(0xffeed9);
  const blush = standard(0xff91b7);
  const gold = standard(0xffbe38);
  const petal = new T.SphereGeometry(1, 7, 5);
  const veins = paint(128, (ctx) => {
    const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 63);
    shade.addColorStop(0, "#ffe48d");
    shade.addColorStop(0.23, "#a9dfa4");
    shade.addColorStop(0.91, "#ffffff");
    shade.addColorStop(1, "#ffecab");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
    ctx.translate(64, 64);
    ctx.strokeStyle = "#39723974";
    for (let i = 0; i < 13; i++) {
      ctx.rotate(tau / 13);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(6, 24, 0, 57);
      ctx.stroke();
    }
  });
  green.map = veins;
  lime.map = veins;
  const set = new Scenery();
  for (const [angle, reach, count] of [
    [0.25, 0.81, 13],
    [0.47, 0.866, 4],
    [1.38, 0.89, 6],
    [2.26, 0.78, 16],
    [3.65, 0.85, 7],
    [3.87, 0.82, 4],
    [4.67, 0.76, 11],
    [5.51, 0.88, 3],
  ]) {
    const [x, z] = shoreline(angle);
    const cx = 30 + x * reach;
    const cz = 42 - z * reach;
    for (let i = 0; i < count; i++) {
      const a = angle + i * 2.4 + rand() * 0.43;
      const r = Math.sqrt(i) * (0.36 + rand() * 0.18);
      const px = cx + Math.cos(a) * r;
      const pz = cz + Math.sin(a) * r;
      if (immersion({ x: px, z: pz }) < 0.15) {
        continue;
      }
      const size = 0.17 + rand() * 0.28;
      set.put(
        leaf,
        i % 3 ? green : lime,
        px,
        0.016 + i * 0.002,
        pz,
        size,
        size * 0.87,
        1,
        -Math.PI / 2,
        a,
      );
      if (i % 5 !== 0) {
        continue;
      }
      set.put(pebble, gold, px, 0.112, pz, 0.078);
      for (let j = 0; j < 11; j++) {
        const turn = j * 2.4;
        const span = j % 2 ? 0.069 : 0.098;
        set.put(
          petal,
          j % 2 ? ivory : blush,
          px + Math.sin(turn) * span,
          0.102,
          pz + Math.cos(turn) * span,
          0.047,
          0.121,
          0.032,
          j % 2 ? 0.42 : 1.06,
          turn,
        );
      }
    }
  }
  const pads = new T.Group();
  set.bake(pads);
  root.add(pads);
  return pads;
}

export function openWater(root: T.Group, geometry: T.CircleGeometry) {
  const material = new T.MeshStandardMaterial({
    color: 0x126e9b,
    roughness: 0.53,
  });
  material.userData.mirror = "water";
  // A fan triangulated from the centre gives a coordinate that follows
  // every inlet of the real shoreline. The ice keeps its original UVs.
  const depth = new Float32Array(geometry.attributes.position.count);
  depth[0] = 1;
  geometry.setAttribute("depthAtPoint", new T.BufferAttribute(depth, 1));
  const sources = Array.from(
    { length: wakeCount },
    () => new T.Vector4(0, 0, -10, 0),
  );
  const normals = waveMap();
  const horizon = new T.Color();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wakeSources = { value: sources };
    shader.uniforms.waves = { value: normals };
    shader.uniforms.lakeHorizon = { value: horizon };
    shader.vertexShader =
      "attribute float depthAtPoint; varying float depthFraction;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n depthFraction = depthAtPoint;",
      );
    shader.fragmentShader = waterUniforms + shader.fragmentShader;
  };
  const water = new T.Mesh(geometry, material);
  water.position.set(30, 0, 42);
  water.receiveShadow = true;
  root.add(water);
  const lilies = lilyPads(root);
  const palette = {
    autumn: { water: 0x136b99, sky: 0xfd9366 },
    spring: { water: 0x10799a, sky: 0xe7b3ed },
    summer: { water: 0x0885ad, sky: 0x83ceff },
  };
  let next = 0;
  function setSeason(season: Season) {
    water.visible = season !== "winter";
    lilies.visible = water.visible;
    if (season !== "winter") {
      material.color.setHex(palette[season].water);
      horizon.setHex(palette[season].sky);
    }
    for (const source of sources) {
      source.set(0, 0, -10, 0);
    }
  }

  function update(time: number, pos: T.Vector3) {
    if (!water.visible) {
      return;
    }
    lilies.position.y = Math.sin(time * 2.1) * 0.008;
    if (Math.abs(pos.y) > 0.12 || !onLake(pos) || onPier(pos)) {
      return;
    }
    const last = sources[(next + wakeCount - 1) % wakeCount];
    const distance = Math.hypot(pos.x - last.x, pos.z - last.y);
    const moving = distance > 0.22;
    if (time - last.z > (moving ? 0.25 : 0.95)) {
      sources[next].set(pos.x, pos.z, time, moving ? 0.94 : 0.37);
      next = (next + 1) % wakeCount;
    }
  }
  return { setSeason, update };
}
