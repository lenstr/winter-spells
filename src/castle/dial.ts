import { Details } from "./details";
import { Mason, circle, type Point, type Surface } from "./stonework";
import type { Paints } from "./paints";

function entrance(d: Details) {
  const { m, p } = d;
  const half = 1.42;
  const shoulder = 2.16;
  const apex = 3.63;
  const wallWidth = 5.5 - half;
  const beamTop = 14.85;
  for (const sign of [-1, 1]) {
    m.block(
      p.wall,
      sign * (half + wallWidth / 2),
      beamTop * 0.5,
      -4,
      wallWidth,
      beamTop,
      8,
      0.64,
      1.04,
    );
    m.block(p.pale, sign * 3.77, 0.25, 0.19, 2.88, 0.5, 0.42);
    m.block(p.moulding, sign * 3.77, 0.56, 0.165, 2.9, 0.13, 0.46);
    m.block(p.snow, sign * 3.79, 0.65, 0.29, 2.84, 0.077, 0.25);
    m.block(p.shadow, sign * 3.8, 1.73, 0.19, 0.32, 2.2, 0.39);
    m.local(sign * 3.18, 0.83, 0.015, 0, () => d.lancet(0.53, 1.88, 2));
    m.local(sign * 2.22, 1.75, 0.92, 0, () => d.lantern(0.89));
    m.block(p.iron, sign * 2.22, 1.64, 0.52, 0.18, 0.17, 0.97);
    m.block(p.gold, sign * 2.22, 1.75, 0.94, 0.33, 0.06, 0.36);
    m.block(p.dark, sign * half, shoulder * 0.5, 0.1, 0.22, shoulder, 0.35);
    m.block(
      p.pale,
      sign * 1.692,
      shoulder * 0.5,
      0.23,
      0.365,
      shoulder,
      0.5,
      0.68,
      0.94,
    );
    m.block(
      p.pale,
      sign * 2.04,
      shoulder * 0.5,
      0.16,
      0.28,
      shoulder,
      0.35,
      0.74,
      0.96,
    );
    m.block(p.gold, sign * 1.55, shoulder * 0.5, 0.49, 0.055, shoulder, 0.057);
    m.block(p.moulding, sign * 1.823, 0.18, 0.25, 0.86, 0.35, 0.75);
    m.block(p.moulding, sign * 1.823, shoulder - 0.04, 0.25, 0.84, 0.16, 0.7);
    m.block(p.gold, sign * 1.823, shoulder - 0.15, 0.25, 0.82, 0.057, 0.69);
    m.block(p.snow, sign * 1.823, shoulder + 0.056, 0.5, 0.85, 0.063, 0.27);
    for (let i = 0; i < 5; i++) {
      m.block(
        p.moulding,
        sign * 1.98,
        0.475 + i * 0.323,
        0.32,
        0.38,
        0.301,
        0.26,
        0.88 + m.random() * 0.25,
      );
    }
    for (let i = 0; i < 3; i++) {
      const z = -1 - i * 1.87;
      m.block(p.gold, sign * 1.29, 1.13, z, 0.112, 2.26, 0.14);
      m.block(p.shadow, sign * 1.16, 0.5, z, 0.44, 1, 0.41);
      m.block(p.moulding, sign * 1.16, 0.985, z, 0.55, 0.13, 0.57);
      m.local(sign * 1.1, 1.04, z, 0, () => d.lantern(0.62));
      m.face(
        p.dark,
        [sign * 1.409, 0, z],
        [sign * 1.409, 0, z - 2],
        [sign * 1.409, apex, z - 2],
        [sign * 1.409, apex, z],
      );
    }
  }
  for (let i = 0; i < 3; i++) {
    d.vault(p.gold, 2.48, 1.22, 0.11, 2.22, -1.05 - i * 1.87, 0.15);
  }
  m.block(p.wall, 0, (apex + beamTop) / 2, -4, half * 2, beamTop - apex, 8);

  m.block(p.iron, 0, 0.015, -4.1, half * 2, 0.032, 8.67);
  m.block(p.carpet, 0, 0.027, -2.61, 1.86, 0.048, 8.35);
  m.block(p.gold, 0, 0.056, 1.459, 1.86, 0.009, 0.052);
  for (const sign of [-1, 1]) {
    for (const margin of [0.78, 0.877]) {
      m.block(p.gold, sign * margin, 0.056, -2.61, 0.034, 0.009, 8.35);
    }
    for (let i = 0; i < 21; i++) {
      m.block(
        p.gold,
        sign * (0.022 + 0.044 * i),
        0.027,
        1.605,
        0.021,
        0.018,
        0.105,
      );
    }
  }
  m.block(p.carpet, 0, 0.028, -7.7, 1.86, 0.048, 2.45);
  for (const s of [-1, 1]) {
    m.block(p.gold, s * 0.877, 0.056, -7.7, 0.034, 0.009, 2.45);
  }
  d.vault(
    p.dark,
    2 * half - 0.19,
    apex - shoulder - 0.23,
    0.22,
    shoulder,
    -0.12,
    0.38,
  );
  d.vault(
    p.pale,
    2 * half + 0.15,
    apex - shoulder - 0.055,
    0.45,
    shoulder,
    0.01,
    0.46,
    7,
    true,
  );
  d.vault(
    p.gold,
    2 * half + 0.14,
    apex - shoulder - 0.055,
    0.065,
    shoulder,
    0.465,
    0.05,
  );
  d.vault(
    p.moulding,
    2 * half + 0.98,
    apex - shoulder + 0.35,
    0.2,
    shoulder,
    0.007,
    0.356,
    7,
    true,
  );
  d.vault(
    p.snow,
    2 * half + 1.35,
    apex - shoulder + 0.53,
    0.08,
    shoulder,
    0.015,
    0.34,
  );
  for (const sign of [-1, 1]) {
    m.triangle(
      p.shadow,
      [sign * half, shoulder, 0],
      [sign * half, apex, 0],
      [0, apex, 0],
      half,
      apex - shoulder,
    );
  }
  d.panel(p.glow, 0, 1.8, 0.72, 7.4, 6, 0.17);
}

function hand(p: Paints, length: number, thickness: number) {
  const m = new Mason();
  const shape = [
    [0, -0.73],
    [-0.115, -0.54],
    [-0.072, -0.48],
    [-0.047, 0.33],
    [-0.079, length - 0.41],
    [-0.14, length - 0.33],
    [0, length],
    [0.14, length - 0.33],
    [0.079, length - 0.41],
    [0.047, 0.33],
    [0.072, -0.48],
    [0.115, -0.54],
  ];
  const tip = (i: number): Point => [shape[i][0] * thickness, shape[i][1], 0];
  for (let i = 0; i < shape.length; i++) {
    const next = (i + 1) % shape.length;
    m.triangle(p.iron, tip(i), tip(next), [0, 0.07, 0.07]);
    m.beam(p.gold, tip(i), tip(next), 0.025);
  }
  const d = new Details(m, p);
  d.sparkle(0, length - 0.32, 0.11, 0.08);
  return m.finish("Стрелка");
}

function dial(details: Details) {
  const { m, p } = details;
  const radius = 3.78;
  const point = (r: number, z: number, a: number): Point => [
    r * Math.sin(a),
    r * Math.cos(a),
    z,
  ];
  const band = (
    s: Surface,
    r0: number,
    r1: number,
    z0: number,
    z1: number,
    from = 0,
    to = circle,
  ) => {
    const count = Math.ceil((96 * (to - from)) / circle);
    for (let i = 0; i < count; i++) {
      const a = from + (i * (to - from)) / count;
      const b = from + ((i + 1) * (to - from)) / count;
      m.face(
        s,
        point(r0, z0, a),
        point(r1, z1, a),
        point(r1, z1, b),
        point(r0, z0, b),
        0.25,
        0.25,
      );
    }
  };
  m.local(0, 7.75, 0.21, 0, () => {
    band(p.shadow, 4.23, 4.23, -0.27, 0.1);
    band(p.dark, 4.23, 3.53, 0.1, 0.17);
    band(p.pale, 4.24, 4.17, 0.13, 0.35);
    band(p.moulding, 4.17, 4.09, 0.35, 0.36);
    band(p.snow, 4.22, 4.28, 0.34, -0.12, -1.27, 1.27);
    band(p.gold, 4, 3.91, 0.24, 0.35);
    band(p.iron, 3.91, 3.86, 0.35, 0.39);
    band(p.gold, 3.86, 3.75, 0.39, 0.45);
    band(p.dark, 3.75, 3.62, 0.45, 0.25);
    band(p.dark, 3.62, 3.51, 0.25, 0.17);
    band(p.gold, 2.704, 2.65, 0.39, 0.41);
    band(p.gold, 2.65, 2.61, 0.41, 0.32);
    details.panel(p.clock, 0, 0, 0.26, radius * 2, radius * 2);
    for (let i = 0; i < 12; i++) {
      const a = (circle * i) / 12;
      const [x, y, z] = point(3.959, 0.42, a);
      details.sparkle(x, y, z, i % 3 ? 0.125 : 0.236, true);
      if (i % 3 === 0) {
        details.panel(p.glow, x, y, z + 0.03, 0.97, 0.97, 0.42);
      }
    }
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * i) / 3;
      const [x, y, z] = point(2.42, 0.51, angle);
      details.panel(p.glow, x, y, z, 3.4, 3.4, 0.15);
    }
    for (const sign of [-1, 1]) {
      m.local(sign * 3.36, 3.87, 0.21, 0, () => details.pennant(0.99, 1.89));
    }
    band(p.iron, 0.253, 0, 0.705, 0.85);
    band(p.gold, 0.18, 0, 0.788, 0.92);
    details.sparkle(0, 0, 0.928, 0.091);
    details.panel(p.glow, 0, 0, 0.945, 0.94, 0.94, 0.46);
  });
}

export function buildClock(details: Details) {
  const { m, p } = details;
  m.local(0, 4, -19.35, 0, () => {
    entrance(details);
    dial(details);
    m.block(p.shadow, 0, 14.01, -3.9, 11.44, 0.52, 8.52);
    m.block(p.pale, 0, 14.32, -3.9, 11.77, 0.26, 8.71);
    m.block(p.snow, 0, 14.5, -3.9, 11.9, 0.19, 8.76);
    for (let i = -6; i <= 6; i++) {
      m.block(p.pale, i * 0.76, 13.63, 0.19, 0.39, 0.53, 0.399);
    }
    for (let i = -3; i <= 3; i++) {
      m.local(i * 1.083, 12.25, 0.02, 0, () => details.lancet(0.46, 1.16, 1));
    }
    m.triangle(
      p.wall,
      [-5.82, 14.48, 0.06],
      [5.82, 14.48, 0.06],
      [0, 19.5, 0.06],
      11.6,
      5,
    );
    for (const sign of [-1, 1]) {
      const a: Point = [sign * 6.02, 14.42, 0.22];
      const b: Point = [0, 19.67, 0.22];
      m.face(p.roof, a, b, [0, 19.67, -9], [sign * 6.02, 14.42, -9], 7.9, 9);
      m.beam(p.gold, a, b, 0.23);
      m.beam(p.snow, [sign * 6.01, 14.57, 0.18], [0, 19.86, 0.18], 0.27, 0.48);
    }
    m.triangle(
      p.wall,
      [5.82, 14.48, -9],
      [-5.82, 14.48, -9],
      [0, 19.5, -9],
      11.6,
      5,
    );
    m.beam(p.gold, [0, 19.67, 0.22], [0, 19.67, -9], 0.24);
    const round = (i: number, r: number, z: number): Point => {
      const t = (i * circle) / 48;
      return [Math.sin(t) * r, 16.67 + Math.cos(t) * r, z];
    };
    for (let i = 0; i < 48; i++) {
      m.triangle(
        p.navy,
        round(i, 1.51, 0.123),
        round(i + 1, 1.51, 0.123),
        [0, 16.67, 0.123],
      );
      m.face(
        p.gold,
        round(i, 1.51, 0.121),
        round(i + 1, 1.51, 0.121),
        round(i + 1, 1.42, 0.235),
        round(i, 1.42, 0.235),
      );
      m.face(
        p.gold,
        round(i, 1.178, 0.121),
        round(i + 1, 1.178, 0.121),
        round(i + 1, 1.124, 0.195),
        round(i, 1.124, 0.195),
      );
      if (i % 3 === 0) {
        details.sparkle(...round(i, 1.306, 0.165), 0.074);
      }
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = sign * (1.93 + i * 0.709);
        const h = 2.2 - 0.617 * i;
        m.local(x, 14.95, 0.069, 0, () => details.lancet(0.39, h, 1));
      }
    }
    details.sparkle(0, 16.67, 0.35, 0.974, true);
    details.panel(p.glow, 0, 16.67, 0.673, 3.1, 3.1, 0.39);
    m.local(0, 19.74, 0.19, 0, () => {
      m.taper(p.gold, -0.16, 0.85, 0.155, 0.054, 8);
      details.sparkle(0, 0.969, 0, 0.445, true);
      details.panel(p.glow, 0, 0.969, 0.16, 1.84, 1.84, 0.5);
    });
  });
  const hour = hand(p, 1.97, 1.36);
  const minute = hand(p, 2.41, 0.89);
  hour.position.set(0, 11.75, -18.54);
  minute.position.set(0, 11.75, -18.42);
  function update(time: number, midnight = 0) {
    const angle = (time * circle) / 180;
    hour.rotation.z = (1.063 - angle / 12) * (1 - midnight);
    minute.rotation.z =
      (-0.959 - angle) * (1 - midnight) - midnight * 2 * circle;
  }
  update(0);
  return { hour, minute, update };
}
