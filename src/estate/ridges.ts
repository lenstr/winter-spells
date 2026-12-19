import * as T from "three";
import { beyondRail } from "../land";
import { tau } from "../art";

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

function range(layer: number, material: T.Material) {
  const sectors = 628;
  const bands = 12;
  const positions: number[] = [];
  const tones: number[] = [];
  const indices: number[] = [];
  const shadow = new T.Color(0x47436f);
  const lit = new T.Color(0xffdeee);
  const shade = new T.Color();
  const floor = 118 + layer * 38;
  const depth = 61 + layer * 10;
  for (let j = 0; j <= bands; j++) {
    const progression = j / bands;
    for (let i = 0; i <= sectors; i++) {
      const angle = (tau * i) / sectors;
      const { height, horn, variation, folds } = skyline(
        angle,
        progression,
        layer,
      );
      const radius = floor + progression * depth + 5.9 * variation - 8.6 * horn;
      const z = 11 + radius * Math.cos(angle);
      const extension = beyondRail * T.MathUtils.smoothstep(z, 64, 130);
      positions.push(radius * Math.sin(angle), height, z + extension);
      const crest = T.MathUtils.smoothstep(
        progression + 0.245 * folds + 0.1 * horn,
        0.807,
        1.249,
      );
      shade.copy(shadow).lerp(lit, crest);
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
  return new T.Mesh(geo, material);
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
