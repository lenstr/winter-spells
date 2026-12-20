import * as T from "three";
import type { Season } from "./calendar";

const skies = {
  autumn: {
    zenith: 0x47208e,
    horizon: 0xff6532,
    light: 0xff982e,
    elevation: 0.29,
  },
  spring: {
    zenith: 0x2883e1,
    horizon: 0xff96c2,
    light: 0xffb3bc,
    elevation: 0.46,
  },
  summer: {
    zenith: 0x0857d1,
    horizon: 0x32b5ff,
    light: 0xfff3e8,
    elevation: 0.73,
  },
};

// Draw celestial light in sky directions, keeping it at optical infinity
// through the whole flight. Both dawn and the ice reflection use this sky.
export function enchantSky(material: T.MeshBasicMaterial) {
  const seconds = { value: 0 };
  const night = { value: 0 };
  const aurora = { value: 0 };
  const daylight = { value: 0 };
  const zenith = { value: new T.Color() };
  const horizon = { value: new T.Color() };
  const haze = { value: new T.Color() };
  const shade = { value: 0 };
  const altitude = { value: 0 };
  const sunlight = { value: new T.Color() };
  const sunDirection = { value: new T.Vector3() };
  let sky = skies.autumn;
  const sunset = new T.Color(0xff7643);
  const afterglow = new T.Color(0x5326a2);
  function setSeason(season: Season) {
    if (season === "winter") {
      return;
    }
    sky = skies[season];
    sunlight.value.setHex(sky.light);
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      seconds,
      night,
      aurora,
      daylight,
      zenith,
      horizon,
      altitude,
      shade,
      haze,
      sunlight,
      sunDirection,
    });
    shader.vertexShader =
      "varying vec3 skyRay;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        skyRay=position;
      `,
      );
    shader.fragmentShader =
      `
        varying vec3 skyRay;
        uniform float seconds;
        uniform float night;
        uniform float aurora;
        uniform float daylight;
        uniform float altitude;
        uniform float shade;
        uniform vec3 haze;
        uniform vec3 zenith, horizon, sunlight, sunDirection;
        // The painted panorama has coral clouds and indigo ridges. Reuse
        // their fine edges and shading as masks under changing sunlight.
        vec3 sunlitSky(vec3 ray, vec3 paint) {
          float height = smoothstep(0.14, 0.94, ray.y);
          vec3 sky = mix(horizon, zenith, height);
          float glow = paint.r - 0.43 * paint.b;
          float cloud = smoothstep(0.055, 0.78, glow + 0.05 * height);
          vec3 ambient = horizon * 0.34 + zenith * 0.24;
          vec3 cloudLight = mix(ambient, sunlight * 1.27 + horizon * 0.22,
                                smoothstep(0.13, 0.53, paint.g));
          sky = mix(sky, cloudLight, cloud * 0.84);
          sky *= 0.65 + paint.g * 0.86 + paint.r * 0.14;
          vec3 ridges = paint * vec3(0.79, 0.93, 0.79) + horizon * paint.g * 0.58;
          float peaks = (1. - smoothstep(0.15, 0.25, ray.y)) *
                        (1. - smoothstep(0.14, 0.63, glow));
          sky = mix(sky, ridges, peaks);
          float d = length(ray - sunDirection);
          float disk = 1. - smoothstep(0.049, 0.052, d);
          float scatter = 0.44 / (1. + d * d * 23.) + 1.8 * exp(-d * 19.);
          return sky + sunlight * (scatter + disk * 3.2) * (1. - peaks);
        }
        float diffuseCloud(vec2 point) {
          return sin(point.x) * sin(point.y) + 0.4 * sin(dot(point, vec2(1.7, -1.3)));
        }
      ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
          vec3 ray = normalize(skyRay);
          vec3 lunar = vec3(0.);
          if (daylight < 0.999 || night > 0.001) {
            vec3 moonDirection = normalize(vec3(-0.74, 0.42, 0.86));
            float dist = length(ray - moonDirection);
            vec3 moon = vec3(1., 0.774, 0.461);
            float halo = 0.077 / (1. + dist * dist * 64.);
            float disc = 1. - smoothstep(0.054, 0.055, dist);
            float moonSpots =
                diffuseCloud(ray.xz * 113.) * 0.17 + diffuseCloud(ray.xy * 266.) * 0.116;
            lunar = moon * (1.9 + moonSpots) * disc +
                    moon * (halo + pow(0.53, 36. * dist)) * 1.6;
            outgoingLight += lunar * (0.6 + night * 0.47);
          }
          vec3 twilight = outgoingLight;
          if (daylight > 0.001 && night < 0.999) {
            outgoingLight = mix(twilight, sunlitSky(ray, sampledDiffuseColor.rgb), daylight);
          }
          // A moonlit sky needs no polar curtains. Only the potion
          // enables the more expensive moving ribbons of light.
          if (night > 0.001) {
            vec3 dusk =
                twilight * vec3(0.089, 0.138, 0.284) + vec3(0.004, 0.013, 0.035);
            dusk += lunar * 0.76;
            outgoingLight = mix(outgoingLight, dusk, night);
          }
          if (aurora > 0.001) {
            vec2 bearing = normalize(ray.xz + vec2(0.00001, 0.));
            float a = atan(bearing.y, bearing.x);
            float age = seconds * 0.22;
            vec3 polar = vec3(0.);
            for (int i = 0; i < 3; i++) {
              float id = float(i);
              float drift = age + id * 4.49;
              float roll = sin(3. * a + drift) * 0.061 + sin(7. * a - drift * 0.74) * 0.029;
              float folds = sin(8. * a + sin(3. * a + drift) * 3. - drift * 0.57) * 0.037;
              float lower = 0.18 + 0.108 * id + roll + folds;
              float h = ray.y - lower;
              float strand = a * 177. + sin(a * 16. + drift) * 4. + h * 6.;
              float threads = 0.79 + 0.09 * sin(strand) + 0.09 * sin(strand * 1.72 + drift) +
                              0.05 * cos(strand * 2.39);
              float intensity = 0.51 + 0.36 * sin(4. * a + drift) +
                                0.13 * cos(19. * a - drift + folds * 37.);
              float edge = smoothstep(-0.057, 0.028, h) * exp(-max(0., h) * 9.4);
              edge += 0.12 * exp(-abs(h) * 17.);
              vec3 jade = vec3(0.032, 0.921, 0.631);
              vec3 iris = vec3(0.342, 0.093, 0.8);
              vec3 hue = mix(jade, iris, smoothstep(0., 0.238, h + 0.058 * id));
              polar += hue * edge * threads * max(0.16, intensity);
            }
            outgoingLight += polar * smoothstep(0.047, 0.121, ray.y) * aurora;
          }
          float mist = 1. - smoothstep(-0.035, 0.165, ray.y);
          outgoingLight = mix(outgoingLight, haze, mist * altitude);
          vec3 overcast = mix(haze, vec3(0.018, 0.043, 0.093), smoothstep(0.02, 0.78, ray.y));
          outgoingLight = mix(outgoingLight, overcast + 0.07 * min(outgoingLight, vec3(1.)), shade);
          #include <opaque_fragment>
        `,
      );
  };
  function update(
    time: number,
    strength: number,
    sun: number,
    fog: T.Color,
    height: number,
    cover: number,
    dusk: number,
  ) {
    shade.value = cover;
    haze.value.copy(fog);
    altitude.value = T.MathUtils.smoothstep(height, 18, 46);
    seconds.value = time;
    aurora.value = strength;
    night.value = Math.max(strength, T.MathUtils.smoothstep(dusk, 0.18, 1));
    daylight.value = sun;
    const setting = T.MathUtils.smoothstep(dusk, 0, 0.64);
    zenith.value.setHex(sky.zenith).lerp(afterglow, setting);
    horizon.value.setHex(sky.horizon).lerp(sunset, setting);
    const elevation = T.MathUtils.lerp(sky.elevation, 0.045, setting);
    sunDirection.value.set(0.52, elevation, -0.85).normalize();
  }
  return { setSeason, update };
}
