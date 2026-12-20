import { Details } from "./details";
import type { Point } from "./stonework";

function newel(d: Details) {
  const { m, p } = d;
  m.block(p.shadow, 0, 0.15, 0, 0.78, 0.3, 0.78);
  m.block(p.moulding, 0, 0.34, 0, 0.682, 0.12, 0.682);
  m.block(p.wall, 0, 0.763, 0, 0.573, 0.75, 0.573, 0.7, 1);
  m.block(p.gold, 0, 1.116, 0, 0.603, 0.053, 0.606);
  m.block(p.moulding, 0, 1.206, 0, 0.689, 0.143, 0.689);
  m.block(p.pale, 0, 1.297, 0, 0.781, 0.077, 0.781);
  m.block(p.paving, 0, 1.375, 0, 0.814, 0.11, 0.811);
  m.taper(p.paving, 1.417, 1.485, 0.406, 0.147, 8, 1, 1, true);
  const light = m.local(0, 1.43, 0, 0, () => d.lantern(0.948));
  for (let face = 0; face < 4; face++) {
    m.local(0, 0, 0, face * Math.PI * 0.5, () => {
      d.panel(p.shade, 0, 0.76, 0.29, 0.54, 0.66);
      d.sparkle(0, 0.761, 0.299, 0.138, true);
      light.glow(() => d.panel(p.glow, 0, 1.499, 0.42, 2.15, 1.92, 0.17));
    });
  }
  return light;
}

function baluster(d: Details) {
  const { m, p } = d;
  m.block(p.moulding, 0, 0.285, 0, 0.238, 0.17, 0.242, 0.77, 0.94);
  m.taper(p.pale, 0.36, 0.45, 0.107, 0.166, 8);
  m.taper(p.pale, 0.45, 0.54, 0.166, 0.134, 8);
  m.taper(p.pale, 0.54, 0.77, 0.134, 0.072, 8, 0.95, 0.73);
  m.taper(p.gold, 0.73, 0.754, 0.092, 0.093, 8);
  m.taper(p.pale, 0.77, 0.896, 0.072, 0.149, 8);
  m.block(p.moulding, 0, 0.926, 0, 0.226, 0.083, 0.237);
}

function apron(d: Details) {
  const { m, p } = d;
  m.block(p.wall, 0, 1.87, -20, 88, 3.98, 15.77, 0.57, 1.04);
  // Keep the flagstones below the flush oak floors in the two wings.
  m.block(p.paving, 0, 3.89, -20, 88, 0.18, 15.79);
  m.block(p.paving, 0, 3.976, -14.57, 88, 0.048, 4.93);
  for (const sign of [-1, 1]) {
    const center = sign * 23.63;
    m.block(p.shadow, center, 3.38, -12.1, 40, 0.242, 0.38);
    m.block(p.pale, center, 3.67, -12.1, 40, 0.31, 0.52);
    m.block(p.paving, center, 3.89, -12.12, 40, 0.2, 0.624);
    m.block(p.moulding, center, 4.137, -12.12, 40, 0.28, 0.43);
    m.block(p.moulding, center, 5.044, -12.12, 40, 0.204, 0.41);
    m.block(p.snow, center, 5.206, -12.12, 40, 0.172, 0.427);
    for (let i = 0; i < 5; i++) {
      const x = sign * (3.25 + 3.46 * i);
      for (let j = 1; j <= 6; j++) {
        m.local(x + (sign * j * 3.46) / 7, 4, -12.12, 0, () => baluster(d));
      }
      if (i !== 0) {
        m.local(x, 4, -12.12, 0, () => newel(d));
      }
      m.block(p.shadow, x, 1.48, -12, 0.89, 3.54, 0.66);
      m.block(p.moulding, x, 3.317, -11.968, 1.05, 0.31, 0.81);
      m.block(p.pale, x, 0.319, -11.994, 1.16, 0.64, 0.79);
      m.local(x + sign * 1.72, 0.41, -12.079, 0, () => {
        d.lancet(0.738, 2.17, 2);
        d.vault(p.moulding, 2.24, 1.21, 0.26, 1.16, 0, 0.244, 7, true);
      });
      if (i === 1 || i === 3) {
        m.local(x, 3.96, -11.421, 0, () => d.pennant(1.37, 2.26));
      }
    }
  }
  for (const sign of [-1, 1]) {
    // Two short returns leave an opening into each upper arcade.
    for (const [front, back] of [
      [-12.14, -13.57],
      [-17.03, -19.96],
    ]) {
      const length = front - back;
      const count = Math.ceil(length / 0.49);
      m.local(sign * 8.46, 4, (front + back) / 2, Math.PI / 2, () => {
        m.block(p.pale, 0, 0.146, 0, length, 0.29, 0.42);
        m.block(p.moulding, 0, 1.041, 0, length, 0.18, 0.36);
        m.block(p.snow, 0, 1.165, 0, length, 0.104, 0.38);
        for (let j = 1; j < count; j++) {
          m.local((j / count - 0.5) * length, 0, 0, 0, () => baluster(d));
        }
      });
      const jamb = front > -15 ? back : front;
      m.local(sign * 8.46, 4, jamb, Math.PI / 2, () => newel(d));
    }
  }
  for (const x of [-7, -4, -1.9, 1.9, 4, 7]) {
    m.face(
      p.shade,
      [x - 4, 4.009, -15.04],
      [x + 4, 4.009, -15.04],
      [x + 4, 4.009, -22],
      [x - 4, 4.009, -22],
    );
  }
  m.face(
    p.glow,
    [-3.4, 4.066, -13.74],
    [3.4, 4.066, -13.74],
    [3.4, 4.066, -22],
    [-3.4, 4.066, -22],
    1,
    1,
    0.47,
  );
}

function rail(d: Details, s: number) {
  const { m, p } = d;
  const side = (t: number) => s * (3.31 + 0.59 * (1 - t) + 0.41 * (1 - t) ** 2);
  const point = (t: number, h: number, dx = 0): Point => [
    side(t) + dx,
    4 * t + h,
    -12 * t,
  ];
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const u = (i + 1) / 24;
    for (const dir of [-1, 1]) {
      const x = 0.189 * dir;
      m.face(
        p.wall,
        [side(t) + x, -0.154, -12 * t],
        [side(u) + x, -0.154, -12 * u],
        point(u, 0.199, x),
        point(t, 0.199, x),
        0.5,
        4 * t + 0.353,
        0.58,
        0.9,
        12 * t,
      );
    }
    m.beam(p.moulding, point(t, 0.171), point(u, 0.171), 0.472, 0.235);
    m.beam(p.shadow, point(t, 0.959), point(u, 0.959), 0.343, 0.088);
    m.beam(p.moulding, point(t, 1.047), point(u, 1.047), 0.391, 0.118);
    m.beam(p.gold, point(t, 0.994), point(u, 0.994), 0.391, 0.024);
    m.beam(p.snow, point(t, 1.154), point(u, 1.154), 0.414, 0.138);
    if (i % 6 !== 0) {
      m.local(...point(t, 0), 0, () => baluster(d));
    }
  }
  const lights = Array.from({ length: 5 }, (_, i) => {
    const t = i / 4;
    return m.local(...point(t, 0), 0, () => {
      if (i > 0) {
        m.block(p.wall, 0, -2 * t, 0, 0.625, 4 * t, 0.65, 0.56, 0.94);
      }
      return newel(d);
    });
  });
  m.local(side(0), 0, 0, 0, () => {
    m.face(
      p.shade,
      [-1.85, 0.004, 1.88],
      [1.85, 0.004, 1.88],
      [1.85, 0.004, -1.97],
      [-1.85, 0.004, -1.97],
    );
    lights[0].glow(() => {
      m.face(
        p.glow,
        [-1.88, 0.011, 2.743],
        [1.88, 0.011, 2.743],
        [1.88, 0.011, -1.519],
        [-1.88, 0.011, -1.519],
        1,
        1,
        0.36,
      );
    });
  });
  return lights;
}

export function buildStairs(d: Details) {
  const { m, p } = d;
  apron(d);
  for (let i = -4; i <= 4; i++) {
    m.face(
      p.shade,
      [i - 1.6, 0.001, 0.79],
      [i + 1.6, 0.001, 0.79],
      [i + 1.6, 0.001, -1.61],
      [i - 1.6, 0.001, -1.61],
    );
  }
  const left = rail(d, -1);
  const right = rail(d, 1);
  const stepsPerLamp = 7;
  const count = (left.length - 1) * stepsPerLamp;
  const run = 12 / count;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const width = 2 * (3.27 + 0.59 * (1 - t) + 0.41 * (1 - t) ** 2);
    const centerZ = -(i + 0.5) * run;
    const top = 4 * t - 0.012;
    m.block(
      p.wall,
      0,
      top - 0.128,
      centerZ,
      width,
      0.201,
      run + 0.009,
      0.55,
      0.92,
    );
    m.block(
      p.paving,
      0,
      top - 0.012,
      centerZ,
      width,
      0.062,
      run + 0.048,
      0.71,
      0.83 + 0.17 * m.random(),
    );
    for (const sign of [-1, 1]) {
      const drift = 0.15 + m.random() * 0.93;
      const edge = (sign * width) / 2;
      const inner = edge - sign * drift;
      const front = centerZ + run * 0.54;
      const back = centerZ - run * 0.5;
      m.face(
        p.snow,
        [edge, top + 0.035, front],
        [inner, top + 0.02, front],
        [inner - sign * 0.173, top + 0.021, back],
        [edge, top + 0.105, back],
        1,
        1,
        0.92,
        1.14,
      );
      m.face(
        p.snow,
        [edge, top - 0.036, front],
        [inner, top - 0.022, front],
        [inner, top + 0.02, front],
        [edge, top + 0.035, front],
        1,
        1,
        0.82,
        0.92,
      );
      if (i % stepsPerLamp === 0 || (i + 1) % stepsPerLamp === 0) {
        const lights = sign < 0 ? left : right;
        const light = lights[Math.round(i / stepsPerLamp)];
        const x = (sign * width) / 2;
        const l = x - 1.42,
          r = x + 1.42,
          y = top + 0.077,
          z = centerZ;
        light.glow(() =>
          m.face(
            p.glow,
            [l, y, z + 0.25],
            [r, y, z + 0.25],
            [r, y, z - 0.237],
            [l, y, z - 0.237],
            1,
            0.18,
            0.226,
            0.236,
            0,
            0.41,
          ),
        );
      }
    }
  }
  m.block(p.wall, 0, 3.825, -12.123, 6.49, 0.293, 0.276);
  m.block(p.paving, 0, 3.98, -12.133, 6.49, 0.047, 0.299);
}
