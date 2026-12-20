import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Parts, rings, tau, type Point } from "../character/model";

// Each species has one mesh. Instances can tint the whole colony without
// losing the light along the growing edges and the deep blue at its roots.
function paint(
  shape: T.BufferGeometry,
  shade: (colour: T.Color, i: number) => void,
) {
  const colour = new T.Color();
  const rgb = new T.BufferAttribute(
    new Float32Array(shape.attributes.position.count * 3),
    3,
  );
  for (let i = 0; i < rgb.count; i++) {
    shade(colour, i);
    rgb.setXYZ(i, colour.r, colour.g, colour.b);
  }
  shape.setAttribute("color", rgb);
  return shape;
}

export function limestone() {
  // Narrow seams between the shelves catch considerably less light.
  const strata = [
    [-1, 0, 0.13],
    [-0.47, 0.87, 0.36],
    [0.08, 0.93, 0.71],
    [0.24, 0.72, 0.3],
    [0.37, 0.91, 0.96],
    [0.82, 0.74, 0.92],
    [0.95, 0.41, 1.28],
    [1, 0, 1.2],
  ];
  const sides = 7;
  const cliff = rings(strata.length, sides, (a, row) => {
    const [h, r] = strata[row];
    const radius =
      r * (0.95 + 0.15 * Math.sin(3 * a + h) + 0.08 * Math.cos(5 * a));
    return [
      radius * Math.sin(a) + 0.18 * h,
      h + r * 0.116 * Math.cos(a * 2 + h),
      radius * Math.cos(a),
    ];
  });
  return paint(cliff, (tint, i) => {
    const light = strata[Math.floor(i / sides)][2];
    tint.setRGB(light * light, light, 0.14 + 0.82 * light);
  });
}

// Layered sediment at the scale of the whole basin. The mapping is shared
// across adjacent rocks so a band continues from one shelf to the next.
export function strataMap() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const u = (tau * i) / size;
      const v = (tau * j) / size;
      const y = v + 0.21 * Math.sin(u + v) + 0.061 * Math.cos(3 * u - 2 * v);
      const band = Math.sin(4 * y) + 0.45 * Math.sin(9 * y - u);
      const fleck = Math.sin(19 * u + 7 * y) * Math.sin(13 * v - 23 * u);
      const light = 197 + 24 * band + 15 * fleck;
      const index = (j * size + i) * 4;
      data[index] = light;
      data[index + 1] = light + 6;
      data[index + 2] = 90 + light * 0.64;
      data[index + 3] = 255;
    }
  }
  const texture = new T.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function seaStar() {
  const shape = rings(4, 20, (a, row) => {
    const tip = (0.5 + 0.5 * Math.cos(5 * a)) ** 2.5;
    const r = [0.35 + tip * 0.63, 0.32 + tip * 0.66, 0.24 + tip * 0.43, 0][row];
    const y = [-0.03, 0.07, 0.18 - 0.071 * tip, 0.22][row];
    const angle = a + 0.133 * Math.sin(3 * a) * r;
    return [r * Math.sin(angle), y, r * Math.cos(angle)];
  });
  return paint(shape, (tint, i) => {
    const lit = i >= 40 && i % 4 === 0;
    tint.setRGB(lit ? 2.87 : 0.84, lit ? 5.3 : 0.77, lit ? 2.5 : 0.62);
  });
}

export function staghorn() {
  const parts = new Parts();
  const sides = 4;
  const buds: T.BufferGeometry[] = [];
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.29;
    const z = i % 2 ? 0.115 : -0.07;
    const h = 0.97 - Math.abs(x) * 0.53 + 0.066 * Math.sin(i * 5);
    const joint: Point = [x * 0.68, h * 0.48, z];
    const fork: Point = [x * 0.94, h * 0.71, z * 1.14];
    const bud = new T.SphereGeometry(0.043, 5, 3).translate(x, h, z);
    buds.push(paint(bud, (colour) => colour.setRGB(3.9, 8.3, 5.1)));
    parts.cord(
      [[0, 0, 0], [x * 0.27, 0.2, z * 0.71], joint, fork, [x, h, z]],
      [0.079, 0.061, 0.049, 0.04, 0.035, 0.035, 0.03],
      0xffffff,
      "satin",
      sides,
      6,
    );
    for (const sign of [-1, 1]) {
      const start = sign > 0 ? fork : joint;
      const spread = x * 1.11 + sign * 0.116;
      const end = h - (sign > 0 ? 0.066 : 0.19);
      parts.cord(
        [
          start,
          [spread, end - 0.13, z * 0.7],
          [spread + 0.019, end, -z * 0.13],
        ],
        [0.038, 0.035, 0.031, 0.034, 0.001],
        0xffffff,
        "satin",
        sides,
        4,
      );
    }
  }
  const branches = parts.take().get("satin")!;
  branches.forEach(({ geometry }, branch) => {
    const rows = geometry.attributes.position.count / sides - 1;
    const start = branch % 3 === 0 ? 0.15 : 0.72;
    paint(geometry, (tint, i) => {
      const progress = Math.floor(i / sides) / rows;
      const light = start + progress + 2.4 * progress ** 7;
      tint.setRGB(light, light * (0.48 + progress), light * 0.94 + 0.2);
    });
  });
  return mergeGeometries([
    ...branches.map(({ geometry }) => geometry),
    ...buds,
  ]);
}

export function organPipes() {
  // Open mouths, with a bright rolled rim and a dark throat.
  const profile = [
    [0, 0.071, 0.23],
    [0.71, 0.127, 0.86],
    [0.974, 0.148, 1.21],
    [1, 0.132, 2.41],
    [0.967, 0.101, 2.24],
    [0.87, 0.099, 0.19],
    [0.62, 0, 0.024],
  ];
  const pipes = Array.from({ length: 5 }, (_, i) => {
    const a = (i * tau) / 4;
    const reach = i === 4 ? 0 : 0.36;
    const height = i === 4 ? 1 : 0.56 + i * 0.094;
    const sides = 7;
    const body = rings(profile.length, sides, (turn, row) => {
      const [y, r] = profile[row];
      const distance = reach * (0.17 + 0.83 * y * y);
      return [
        Math.sin(a) * distance + Math.sin(turn) * r,
        y * height - distance * 0.13 * Math.cos(turn - a),
        Math.cos(a) * distance + Math.cos(turn) * r,
      ];
    });
    return paint(body, (tint, index) => {
      const power = profile[Math.floor(index / sides)][2];
      tint.setRGB(power, power * power, power * 0.68 + 0.086);
    });
  });
  return mergeGeometries(pipes);
}

export function kelp() {
  const leaves = Array.from({ length: 5 }, (_, i) => {
    const blade = new T.PlaneGeometry(1, 1, 2, 6);
    const position = blade.attributes.position;
    const angle = i * 2.4;
    for (let j = 0; j < position.count; j++) {
      const t = 1 - Math.floor(j / 3) / 6;
      const edge = (j % 3) - 1;
      const width = 0.11 * Math.sin(Math.PI * t) + 0.003;
      const twist = t * 1.89 + angle;
      const offset = (0.083 + i * 0.074) * t + 0.075 * Math.sin(7 * t);
      const fold = width * Math.abs(edge) * 0.37;
      position.setXYZ(
        j,
        offset * Math.sin(angle) +
          width * edge * Math.cos(twist) +
          fold * Math.sin(twist),
        t * (1 - 0.087 * i),
        offset * Math.cos(angle) -
          width * edge * Math.sin(twist) +
          fold * Math.cos(twist),
      );
    }
    blade.computeVertexNormals();
    return paint(blade, (tint, j) => {
      const vein = j % 3 === 1;
      const light = 0.09 + position.getY(j) * (vein ? 2.48 : 1.19);
      tint.setRGB(light * light, light, light * 0.73 + 0.12);
    });
  });
  return mergeGeometries(leaves);
}

export function scallop() {
  const shell = new T.PlaneGeometry(1, 1, 40, 6);
  const position = shell.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const t = 1 - Math.floor(i / 41) / 6;
    const turn = ((i % 41) / 40 - 0.5) * 2.38;
    const fold = Math.cos((10 * Math.PI * turn) / 1.19);
    const r = (0.98 + fold * 0.029) * t;
    position.setXYZ(
      i,
      r * Math.sin(turn),
      0.29 * t * t + fold * t * 0.046,
      r * Math.cos(turn),
    );
  }
  shell.computeVertexNormals();
  return paint(shell, (tint, i) => {
    const rib = (i % 41) % 4;
    const gleam = rib === 0 ? 1.53 : rib === 2 ? 0.46 : 0.93;
    const edge = i < 41 ? 1.97 : 1;
    tint.setRGB(gleam * edge, gleam * edge, 0.58 + gleam);
  });
}
