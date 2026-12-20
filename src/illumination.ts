import * as T from "three";
import type { Lanterns } from "./lanterns";
import { mirrorUniforms, mirrorFragment, type Reflections } from "./mirrors";
import { paint, randomSequence, tau } from "./art";
import { lamps, trees, stones, crystals } from "./estate/layout";
import { waterReflection } from "./estate/water";
import { instancedDepth } from "./visibility";

// Three clamps a point light's contribution to zero at its cutoff.
// Outside that sphere skip the whole BRDF, including the specular lobe.
// Keep Three's original equations inside, and for unlimited lights.
const nearbyLights = T.ShaderChunk.lights_fragment_begin.replace(
  /getPointLightInfo\([^]*?RE_Direct\([^;]*;/,
  `
    if (pointLight.distance == 0. ||
        length(pointLight.position - geometryPosition) < pointLight.distance) {
      $&
    }
  `,
);

// The three independent channels store amber light, blue reflections and
// contact shadows. One lookup lights both the snow and nearby characters.
function lightField(lanterns: Lanterns) {
  // Only these lights cast a pool on the terrain. Switching a light in a
  // train or in a distant village should not upload a new terrain texture.
  const pools: { x: number; z: number; radius: number; dark: boolean }[] = [];
  function lit(x: number, z: number, radius: number) {
    const dark = lanterns.darkNear(x, z, radius);
    pools.push({ x, z, radius, dark });
    return !dark;
  }
  const size = 1024;
  const extent = 176;
  const draw = (ctx: CanvasRenderingContext2D) => {
    pools.length = 0;
    ctx.save();
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size, size);
    ctx.translate(size * 0.5, size * 0.5);
    ctx.scale(size / extent, size / extent);
    ctx.translate(0, -10);
    ctx.globalCompositeOperation = "lighter";
    function spot(
      color: string,
      x: number,
      z: number,
      r: number,
      d: number,
      level: number,
    ) {
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(r, d);
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      light.addColorStop(0, color);
      light.addColorStop(0.35, color + "a1");
      light.addColorStop(0.72, color + "23");
      light.addColorStop(1, color + "00");
      ctx.globalAlpha = level;
      ctx.fillStyle = light;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    const amber = "#ff0000";
    const blue = "#00ff00";
    const shade = "#0000ff";
    for (const [x, z, height] of trees) {
      spot(shade, x, z, height * 0.51, height * 0.47, 0.89);
      spot(
        shade,
        x + height * 0.35,
        z + height * 0.28,
        height * 0.57,
        height * 0.32,
        0.46,
      );
    }
    for (const [x, z, r] of stones) {
      spot(shade, x, z, 2.4 * r, 2.4 * r, 1);
      spot(blue, x, z, 3.8, 3.8, 0.36);
    }
    for (const [x, z, r] of crystals) {
      spot(blue, x, z, r * 3.4, r * 3.4, 0.96);
      spot(shade, x, z, r * 2, r * 2, 0.73);
    }
    for (const [x, z] of lamps) {
      if (lit(x, z, 0.1)) {
        spot(amber, x, z, 4.7, 4.7, 1);
      }
      spot(shade, x, z, 1.3, 1.3, 0.92);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 13;
      for (let j = 0; j < 5; j++) {
        const z = 1.5 + (j - 2) * 6.6;
        spot(amber, x, z, 6, 4.9, j === 2 ? 0.36 : 0.66);
        spot(shade, x + sign * 1.53, z - 3.3, 1.4, 1.65, 0.89);
        if (lit(sign * 13.78, z - 3.3, 0.3)) {
          spot(amber, x, z - 3.3, 3.1, 2.1, 0.37);
        }
      }
      for (const z of [8.5, 14]) {
        if (lit(sign * 5.95, z, 0.1)) {
          spot(amber, sign * 5.95, z, 4.5, 4.15, 0.92);
        }
        spot(shade, sign * 5.95, z, 1.22, 1.12, 1);
      }
      for (let i = 0; i < 5; i++) {
        const r = 4.32 - i * 0.25;
        if (lit(sign * r, -3 * i, 0.34)) {
          spot(amber, sign * r, -3 * i, 3.46, 2.6, 0.72);
        }
        spot(shade, sign * r, -3 * i, 0.97, 1.18, 0.94);
      }
      for (let i = 0; i < 6; i++) {
        spot(amber, sign * (8.1 + i * 3.99), -15.35, 2.85, 3.1, 0.57);
      }
      for (const z of [-19.8, -23.9, -27.1]) {
        spot(amber, sign * 1.02, z, 1.9, 3.45, 0.69);
      }
      for (const z of [-5, 1.5, 8]) {
        spot(amber, sign * 33.6, z, 3.8, 4.35, 0.68);
        spot(amber, sign * 20.8, z, 3.6, 3.6, 0.38);
      }
      spot(shade, sign * 7, -8, 6.7, 9.3, 0.62);
      spot(shade, sign * 10, 11, 4.8, 4.8, 0.78);
      spot(amber, sign * 4, 18.9, 5.1, 5.1, 0.66);
      spot(shade, sign * 4, 18.9, 1.86, 1.86, 0.93);
      spot(amber, sign * 15.3, 2, 4.7, 3.2, 0.66);
    }
    spot(amber, 7.37, 5.05, 6.3, 6.2, 0.91);
    spot(shade, 7.8, 4.91, 3.36, 3.32, 0.85);
    spot(amber, 0, -18.96, 4.3, 5.93, 0.75);
    spot(shade, -24, 42, 10, 9, 0.88);
    spot(amber, -19.58, 42, 6.85, 6.53, 0.82);
    spot(amber, -24.86, 41.9, 3, 3, 0.48);
    spot(amber, 53, -21.6, 6.7, 5.7, 0.81);
    spot(blue, 30, 42, 20, 17, 0.58);
    spot(blue, 0, 63, 7.4, 7.4, 0.41);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      spot(
        amber,
        8.15 * Math.sin(a),
        -37.4 + 8.15 * Math.cos(a),
        3.7,
        3.63,
        0.69,
      );
    }
    ctx.restore();
  };
  const map = paint(size, draw);
  map.colorSpace = T.NoColorSpace;
  let revision = lanterns.revision;
  function refresh() {
    if (revision === lanterns.revision) {
      return;
    }
    revision = lanterns.revision;
    if (
      pools.some(
        ({ x, z, radius, dark }) => lanterns.darkNear(x, z, radius) !== dark,
      )
    ) {
      draw(map.image.getContext("2d")!);
      map.needsUpdate = true;
    }
  }
  return { map, refresh };
}

const fieldLighting = `
  vec3 worldPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
  vec3 planeNormal = normal * mat3(viewMatrix);
  vec2 groundUV = (worldPoint.xz - vec2(0., 10.)) / 176.;
  vec3 field = texture2D(illumination, vec2(0.5 + groundUV.x, 0.5 - groundUV.y)).rgb;
  float floorMask = 1. - smoothstep(3., 9., worldPoint.y);
  float nearFloor = 1. - smoothstep(0., 1.35, worldPoint.y);
  vec3 firelight = vec3(1.0, 0.371, 0.082) * field.r;
  vec3 iceLight = vec3(0.083, 0.414, 0.86) * field.g;
  float upward = clamp(planeNormal.y, 0., 1.);
  vec3 bounce = (firelight + iceLight) * floorMask * (0.62 + 0.48 * upward);
  bounce *= 0.996 + 0.024 * sin(worldPoint.x * 1.8 + winterSeconds * 3.2);
  outgoingLight += (0.017 + diffuseColor.rgb) * bounce;
  outgoingLight *= 1. - 0.68 * nearFloor * field.b;
`;

// Fine structure is anchored in world coordinates, so it remains stable when
// the camera moves. Let highlights fade before they get smaller than a pixel.
const snowLighting = `
if (snowCovered) {
  vec3 crystal = texture2D(frostGrain, worldPoint.xz * 0.18).rgb;
  float lit = dot(outgoingLight, vec3(0.24, 0.65, 0.11));
  float reach = 1. - smoothstep(5., 30., length(vViewPosition));
  float shimmer = smoothstep(0.76, 1., crystal.b);
  float turn = sin(dot(normalize(vViewPosition), vec3(31., 43., 11.)) +
                   crystal.r * 51. + winterSeconds);
  float sparkle = shimmer * pow(max(0., turn), 5.) * reach;
  outgoingLight *= 0.85 + crystal.r * 0.29;
  outgoingLight += vec3(1.7, 2.3, 2.8) * sparkle * min(lit + 0.32, 1.);
} else {
  float grit = texture2D(frostGrain, worldPoint.xz * 0.083).r;
  outgoingLight *= 0.62 + grit * 0.76;
}
`;

const feltLight = `
  float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.58);
  float lint = texture2D(frostGrain, vMapUv * 0.64).r;
  vec3 fibres = mix(vec3(0.64, 0.76, 1.), vec3(1., 0.525, 0.164),
                    smoothstep(-0.75, 0.76, planeNormal.x));
  outgoingLight *= 0.91 + 0.2 * lint;
  outgoingLight += fibres * rim * (0.086 + 0.14 * lint) * (0.43 + diffuseColor.rgb);
`;
const silkLight = `
  float softEdge =
      pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
  vec3 hairEdge = vec3(0.57, 0.31, 0.15) * softEdge;
  outgoingLight += hairEdge * (0.057 + diffuseColor.rgb) * 0.55;
`;

function frostGrain() {
  const rand = randomSequence(27923);
  const draw = (ctx: CanvasRenderingContext2D) => {
    const pix = ctx.createImageData(512, 512);
    for (let i = 0; i < pix.data.length; i += 4) {
      pix.data[i] = (rand() + rand()) * 127;
      pix.data[i + 1] = rand() * 255;
      pix.data[i + 2] = rand() > 0.963 ? 255 : rand() * 90;
      pix.data[i + 3] = 255;
    }
    ctx.putImageData(pix, 0, 0);
  };
  const texture = paint(512, draw, "frost-grain");
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.NoColorSpace;
  return texture;
}

export function paintWithLight(
  scene: T.Scene,
  mirrors: Reflections,
  lanterns: Lanterns,
) {
  const field = lightField(lanterns);
  const light = { value: field.map };
  const grain = { value: frostGrain() };
  const clock = { value: 0 };
  const snowCovered = { value: false };
  const lakeNight = { value: 0 };
  const seen = new Set<T.Material>();
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh)) {
      return;
    }
    const m = node.material;
    // Leave cutouts and displaced surfaces to Three's material-specific
    // depth pass. Solid geometry can share a program per vertex layout.
    if (
      node instanceof T.InstancedMesh &&
      !node.instanceColor &&
      !node.customDepthMaterial &&
      !m.alphaTest &&
      !m.displacementMap
    ) {
      node.customDepthMaterial = instancedDepth;
    }
    const reflection = m.userData?.mirror;
    if (reflection) {
      mirrors.addSurface(node);
      node.layers.set(1);
      node.castShadow = false;
    }
    if (
      !(m instanceof T.MeshStandardMaterial) ||
      seen.has(m) ||
      m.transparent
    ) {
      return;
    }
    seen.add(m);
    const snow = m.userData.snowField === true;
    const reflectedLight =
      reflection === "water"
        ? waterReflection
        : reflection
          ? mirrorFragment(reflection === "ice")
          : "";
    const clothing = m.userData.fabric
      ? feltLight
      : m.userData.silk
        ? silkLight
        : "";
    const cacheKey = m.customProgramCacheKey();
    const previous = m.onBeforeCompile.bind(m);
    m.customProgramCacheKey = () =>
      cacheKey +
      (snow ? " Snowlight" : " Streetlight") +
      (reflection ?? "") +
      (m.userData.fabric ? "wool" : m.userData.silk ? "satin" : "");
    m.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      shader.uniforms.illumination = light;
      shader.uniforms.winterSeconds = clock;
      shader.uniforms.snowCovered = snowCovered;
      shader.uniforms.frostGrain = grain;
      if (reflection) {
        Object.assign(shader.uniforms, mirrors.uniforms);
      }
      if (reflection === "water") {
        shader.uniforms.lakeNight = lakeNight;
      }
      shader.fragmentShader =
        (reflection ? mirrorUniforms : "") +
        `
          uniform sampler2D illumination;
          uniform sampler2D frostGrain;
          uniform float winterSeconds;
          uniform bool snowCovered;
        ` +
        shader.fragmentShader
          .replace("#include <lights_fragment_begin>", nearbyLights)
          .replace(
            "#include <opaque_fragment>",
            fieldLighting +
              clothing +
              (snow ? snowLighting : "") +
              reflectedLight +
              "\n#include <opaque_fragment>",
          );
    };
  });
  return (time: number, winter: boolean, darkness: number) => {
    field.refresh();
    clock.value = time;
    snowCovered.value = winter;
    lakeNight.value = darkness;
  };
}
