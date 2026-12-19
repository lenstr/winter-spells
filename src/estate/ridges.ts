import * as T from "three";
import { beyondRail, flightHalfWidth } from "../land";
import { tau } from "../art";
import { terrainStrip } from "./terrainStrip";

// Continue the mountain range past the playable valley. Its tallest tops
// form a second, more distant silhouette when the rider climbs above the forest.
function skyline(angle: number, progress: number, layer: number) {
  const bearing = angle + layer * 1.65;
  const variation =
    Math.sin(bearing * 3.0 + 1.411) + Math.sin(bearing * 16.0) * 0.46;
  const offset =
    bearing +
    0.03 * Math.sin(progress * 4.5 + bearing * 5.0) +
    0.011 * Math.sin(bearing * 19);
  const horn = 1 - Math.abs(Math.sin(offset * 8.0 + 0.18 * variation));
  const folds =
    1 - Math.abs(Math.sin(32.0 * offset + Math.cos(bearing * 17.0)));
  const rock =
    1 -
    Math.abs(
      Math.sin(71.0 * offset + Math.cos(bearing * 131 + progress * 6.66)),
    );
  const erosion =
    Math.sin(213.0 * bearing + 18.0 * progress) *
    Math.cos(62.0 * bearing - 4 * progress);
  const summit =
    29 +
    7.61 * variation +
    18.65 * horn * horn +
    7.25 * folds +
    4.57 * rock +
    2.04 * erosion;
  const valley = -13 + layer * 17;
  const snowLine = summit * 0.809 + layer * 13.8;
  return {
    height: T.MathUtils.lerp(valley, snowLine, progress),
    horn,
    variation,
    folds,
  };
}

// Keep the northern half of the skyline around the castle. In the south,
// run the range along both banks before rounding the end of the meadow.
// Stretching the old circle along Z cuts across the walkable corners.
function ridgePoint(angle: number, radius: number) {
  const north = Math.PI / 2;
  const bearing = angle > Math.PI ? angle - tau : angle;
  if (Math.abs(bearing) >= north) {
    return [radius * Math.sin(angle), 11 + radius * Math.cos(angle)];
  }
  const arc = north / (1 + beyondRail / 260);
  const bend = Math.min(arc, Math.abs(bearing));
  const sweep = (north * bend) / arc;
  const bank = 1 - (Math.abs(bearing) - bend) / (north - arc);
  const corner = 10 * Math.sin(2 * sweep) ** 2;
  const z = 11 + beyondRail * bank + (radius + corner) * Math.cos(sweep);
  const flare = (flightHalfWidth(z) - flightHalfWidth(11)) * 0.6;
  const x = Math.sign(bearing) * (radius + flare + corner) * Math.sin(sweep);
  return [x, z];
}

function range(layer: number, material: T.Material) {
  const sectors = 896;
  const bands = 12;
  const positions: number[] = [];
  const tones: number[] = [];
  const indices: number[] = [];
  const shadow = new T.Color(0x47436f);
  const lit = new T.Color(0xffdeee);
  const shade = new T.Color();
  const floor = 118 + layer * 38;
  const depth = 61 + layer * 10;
  // The flying route looks back at these mountains from the east.
  // Continue the eastern crests down to the valley instead of exposing
  // the open backs of what used to be a distant silhouette.
  const outerBands = 5;
  for (let j = 0; j <= bands + outerBands; j++) {
    const progression = Math.min(1, j / bands);
    const descent = Math.max(0, (j - bands) / outerBands);
    for (let i = 0; i <= sectors; i++) {
      const angle = (tau * i) / sectors;
      const { height, horn, variation, folds } = skyline(
        angle,
        progression,
        layer,
      );
      const radius = floor + progression * depth + 5.9 * variation - 8.6 * horn;
      const [east, north] = ridgePoint(angle, radius);
      const pass =
        T.MathUtils.smoothstep(east, 22, 72) *
        (1 - T.MathUtils.smoothstep(Math.abs(north - 5), 103, 172));
      const [x, z] = ridgePoint(angle, radius + 53 * descent * pass);
      const lowland =
        T.MathUtils.smoothstep(x, 169, 199) *
        (1 - T.MathUtils.smoothstep(Math.abs(z), 52, 103));
      const summit = T.MathUtils.lerp(height * (1 - pass * 0.53), -6, lowland);
      const trail =
        x > 80 ? 1 - T.MathUtils.smoothstep(Math.abs(z - 20), 14, 29) : 0;
      positions.push(
        x,
        T.MathUtils.lerp(summit, -4, Math.max(descent * pass, trail)),
        z,
      );
      const crest = T.MathUtils.smoothstep(
        progression + 0.245 * folds + 0.1 * horn,
        0.807,
        1.249,
      );
      shade.copy(shadow).lerp(lit, crest * (1 - descent * pass));
      tones.push(shade.r, shade.g, shade.b);
      if (j > 0 && i > 0) {
        const index = positions.length / 3 - 1;
        const before = index - sectors - 1;
        indices.push(before - 1, index - 1, index, before - 1, index, before);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return terrainStrip(geo, material, sectors, 0, bands + outerBands);
}

export function distantRange() {
  const root = new T.Group();
  const opal = new T.MeshLambertMaterial({ vertexColors: true });
  // Preserve the rock/snow separation even in mist at the far end of the valley.
  opal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <fog_fragment>",
      `
      #ifdef USE_FOG
        float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*0.52);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,0.19+0.741*haze);
      #endif
    `,
    );
  };
  root.add(range(0, opal), range(1, opal));
  return root;
}
