import * as T from "three";

// Draw celestial light in sky directions, keeping it at optical infinity
// through the whole flight. Both dawn and the ice reflection use this sky.
export function enchantSky(material: T.MeshBasicMaterial) {
  const seconds = { value: 0 };
  const night = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = seconds;
    shader.uniforms.night = night;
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
        float diffuseCloud(vec2 point) {
          return sin(point.x) * sin(point.y) + 0.4 * sin(dot(point, vec2(1.7, -1.3)));
        }
      ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
          vec3 ray = normalize(skyRay);
          vec3 moonDirection = normalize(vec3(-0.74, 0.42, 0.86));
          float dist = length(ray - moonDirection);
          vec3 moon = vec3(1., 0.774, 0.461);
          float halo = 0.077 / (1. + dist * dist * 64.);
          float disc = 1. - smoothstep(0.054, 0.055, dist);
          float moonSpots =
              diffuseCloud(ray.xz * 113.) * 0.17 + diffuseCloud(ray.xy * 266.) * 0.116;
          vec3 lunar =
              moon * (1.9 + moonSpots) * disc + moon * (halo + pow(0.53, 36. * dist)) * 1.6;
          outgoingLight += lunar * (0.6 + night * 0.47);
          if (night > 0.001) {
            vec3 dusk =
                outgoingLight * vec3(0.089, 0.138, 0.284) + vec3(0.004, 0.013, 0.035);
            dusk += lunar * 0.76;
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
            outgoingLight =
                mix(outgoingLight, dusk + polar * smoothstep(0.047, 0.121, ray.y), night);
          }
          #include <opaque_fragment>
        `,
      );
  };
  return (time: number, strength: number) => {
    seconds.value = time;
    night.value = strength;
  };
}
