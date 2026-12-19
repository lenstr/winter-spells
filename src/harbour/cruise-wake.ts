import * as T from "three";
import { mist, starMap } from "../art";
import {
  bake,
  ball,
  group,
  lathe,
  ring,
  surface,
  rng,
  turn,
} from "../rooms/workshop";

const sea = -0.42;

function dolphin(root: T.Group) {
  const body = group(root);
  const skin = surface(0x398bb4, 0.12, 0.29);
  const white = surface(0xd6f7fa, 0.05, 0.27);
  const eye = surface(0x10233d, 0.16, 0.23);
  const tail = group(root, 0, 0, 1.02);
  lathe(
    body,
    skin,
    [
      [0, -1.13],
      [0.103, -1.08],
      [0.23, -0.73],
      [0.359, -0.31],
      [0.394, 0.15],
      [0.354, 0.62],
      [0.274, 0.87],
      [0.174, 0.99],
      [0, 1.04],
    ],
    18,
  ).rotation.x = -Math.PI / 2;
  ball(body, white, 0, -0.159, -0.176, 0.308, 0.251, 0.85);
  ball(body, white, 0, -0.169, -1.095, 0.14, 0.091, 0.383);
  ball(body, skin, 0, -0.089, -1.091, 0.16, 0.113, 0.398);
  ball(body, skin, 0, 0.429, 0.22, 0.061, 0.353, 0.129).rotation.x = 0.63;
  for (const side of [-1, 1]) {
    ball(body, eye, 0.276 * side, 0.007, -0.782, 0.082);
    ball(body, white, 0.342 * side, 0.04, -0.815, 0.023);
    const fin = ball(
      body,
      skin,
      0.503 * side,
      -0.14,
      -0.124,
      0.459,
      0.08,
      0.178,
    );
    fin.rotation.set(0, -side * 0.65, -side * 0.39);
    ball(tail, skin, 0, -0.01, 0.2, 0.115, 0.115, 0.249);
    ball(
      tail,
      skin,
      0.268 * side,
      0.027,
      0.417,
      0.455,
      0.052,
      0.169,
    ).rotation.y = -0.49 * side;
  }
  bake(body);
  bake(tail);
  return tail;
}

function sparkleCloud(root: T.Group, n: number, map: T.Texture, size: number) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(n * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(n * 3), 3);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const sparkles = new T.Points(
    geometry,
    new T.PointsMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      map,
      size,
    }),
  );
  sparkles.frustumCulled = false;
  root.add(sparkles);
  return (i: number, x: number, y: number, z: number, brightness: number) => {
    positions.setXYZ(i, x, y, z);
    colors.setXYZ(i, brightness * 0.48, brightness * 1.83, brightness * 2.35);
    if (i === n - 1) {
      positions.needsUpdate = true;
      colors.needsUpdate = true;
    }
  };
}

function foam(root: T.Group, route: T.CatmullRomCurve3) {
  const n = 48;
  const haze = sparkleCloud(root, n * 4, mist, 1.46);
  const flecks = sparkleCloud(root, n * 2, starMap, 0.33);
  const length = route.getLength();
  const previous = new T.Vector3();
  const point = new T.Vector3();
  const side = new T.Vector3();
  return (time: number, travelled: number, speed: number) => {
    route.getPointAt(travelled / length, previous);
    for (let i = 0; i < n; i++) {
      const age = i / n;
      const back = travelled - 0.8 - age * 14;
      route.getPointAt(Math.max(0, back / length), point);
      side.set(previous.z - point.z, 0, point.x - previous.x).normalize();
      const intensity = back < 0 ? 0 : (1 - age) * speed;
      const spread = 2.04 + age * 1.98;
      for (let j = 0; j < 2; j++) {
        const sideIndex = i * 2 + j;
        const phase = i * 31.7 + time * 5.2 + j * 3.1;
        const offset = (j ? 1 : -1) * (spread + Math.sin(phase) * 0.18);
        const x = point.x + side.x * offset;
        const z = point.z + side.z * offset;
        haze(sideIndex, x, sea + 0.094, z, 0.79 * intensity);
        haze(
          sideIndex + n * 2,
          x - side.x * offset * 0.76,
          sea + 0.105,
          z - side.z * offset * 0.76,
          age < 0.205 ? 0 : 0.23 * intensity,
        );
        flecks(
          sideIndex,
          x + Math.sin(phase),
          sea + 0.142 + Math.cos(phase) * 0.117,
          z + Math.cos(phase),
          intensity * 2.25,
        );
      }
      previous.copy(point);
    }
  };
}

// A pair of dolphins crosses alongside the bow, then dives out of sight.
// Explicit take-off and landing points keep them clear of the two piers.
type Jump = [metres: number, x: number, z: number, endX: number, endZ: number];
function swimmer(root: T.Group, jumps: Jump[], scale: number) {
  const swimmer = group(root);
  swimmer.scale.setScalar(scale);
  const tail = dolphin(swimmer);
  const flash = group(root);
  const splash = sparkleCloud(flash, 26, mist, 0.4);
  const spray = new T.MeshBasicMaterial({
    color: 0xabf9ff,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const ripple = ring(flash, spray, 0, 0, 0, 1, 0.038, true, 24);
  const rand = rng(27);
  const drops = Array.from({ length: 26 }, () => ({
    angle: turn * rand(),
    height: 0.62 + rand() * 1.41,
    reach: 0.34 + rand() * 0.8,
  }));
  return (travelled: number) => {
    const leap = jumps.find(([d]) => travelled >= d && travelled < d + 19.2);
    swimmer.visible = flash.visible = !!leap;
    if (!leap) {
      return;
    }
    const [start, x, z, endX, endZ] = leap;
    const t = (travelled - start) / 16;
    const reach = Math.hypot(endX - x, endZ - z);
    const rise = 4.18 * scale;
    swimmer.position.set(
      T.MathUtils.lerp(x, endX, t),
      sea - 1.6 + 4 * rise * t * (1 - t),
      T.MathUtils.lerp(z, endZ, t),
    );
    swimmer.rotation.set(
      Math.atan2(4 * rise * (1 - 2 * t), reach),
      Math.atan2(x - endX, z - endZ),
      0.17 * Math.sin(t * turn),
      "YXZ",
    );
    tail.rotation.x = 0.45 * Math.sin(t * turn - 0.35);
    const age = (t < 0.5 ? t - 0.076 : t - 0.82) / 0.38;
    flash.visible = age >= 0 && age < 1;
    if (!flash.visible) {
      return;
    }
    const at = t < 0.5 ? 0.114 : 0.886;
    flash.position.set(
      T.MathUtils.lerp(x, endX, at),
      sea + 0.058,
      T.MathUtils.lerp(z, endZ, at),
    );
    ripple.scale.setScalar(0.35 + age * 1.39);
    spray.opacity = 0.65 * (1 - age);
    drops.forEach(({ angle, height, reach }, i) => {
      const r = reach * (0.14 + age * 1.59);
      splash(
        i,
        r * Math.cos(angle),
        height * 3.4 * age * (1 - age),
        r * Math.sin(angle),
        1.25 * (1 - age),
      );
    });
  };
}

export function seaLife(parent: T.Group, route: T.CatmullRomCurve3) {
  const root = group(parent);
  const wake = foam(root, route);
  const first = swimmer(
    root,
    [
      [26, 0, -57, -16, -52],
      [63, -26, -57, -22, -67],
      [86, -16, -78, -1, -79],
      [109, 7, -71, 21, -67],
      [133, 30, -61, 30, -47],
    ],
    1.12,
  );
  const second = swimmer(
    root,
    [
      [31, -4, -57, -21, -54],
      [68, -35, -65, -23, -76],
      [90, -11, -71, 4, -70],
      [114, 13, -79, 26, -75],
      [139, 37, -66, 41, -53],
    ],
    0.91,
  );
  return (time: number, travelled: number, speed: number) => {
    root.visible = speed > 0.01;
    if (root.visible) {
      wake(time, travelled, speed);
      first(travelled);
      second(travelled);
    }
  };
}
