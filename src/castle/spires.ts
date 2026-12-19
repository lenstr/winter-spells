import { Details } from "./details";
import { circle, type Point } from "./stonework";

type Tower = {
  x: number;
  z: number;
  radius: number;
  height: number;
  spire: number;
  detail: 0 | 1 | 2;
  banner?: boolean;
  floor?: number;
  pennon?: boolean;
};

function flyPennon(d: Details, y: number, size: number) {
  const { m, p } = d;
  const corner = (i: number, side: number): Point => {
    const t = i / 9;
    return [
      t * size,
      y +
        size *
          (0.115 * Math.sin(t * 7) - t * 0.07 + side * 0.183 * (1 - t * t)),
      size * (0.12 * Math.sin(t * 5)),
    ];
  };
  for (let i = 0; i < 9; i++) {
    m.face(
      p.flag,
      corner(i, -1),
      corner(i + 1, -1),
      corner(i + 1, 0.9),
      corner(i, 0.9),
      1 / 9,
      1,
      1,
      1,
      i / 9,
    );
    m.face(
      p.piping,
      corner(i, 0.9),
      corner(i + 1, 0.9),
      corner(i + 1, 1.05),
      corner(i, 1.05),
      1 / 9,
      1,
      1,
      1,
      i / 9,
    );
  }
}

function spireRoof(
  d: Details,
  r: number,
  y: number,
  h: number,
  sides: number,
  detail: number,
  pennon = false,
) {
  const { m, p } = d;
  const radial = (t: number) => r * ((1 - t) * 0.67 + (1 - t) ** 4 * 0.33);
  const rings = detail === 0 ? [0, 0.28, 1] : [0, 0.085, 0.29, 0.62, 1];
  const point = (i: number, t: number, extra = 0): Point => {
    const a = ((i - 0.5) * circle) / sides;
    const level = Math.max(
      1,
      rings.findIndex((end) => end >= t),
    );
    const start = rings[level - 1],
      end = rings[level];
    const amount = Math.max(0, (t - start) / (end - start));
    const radius = radial(start) * (1 - amount) + radial(end) * amount + extra;
    return [radius * Math.sin(a), y + t * h, radius * Math.cos(a)];
  };
  for (let k = 1; k < rings.length; k++) {
    const start = rings[k - 1],
      end = rings[k];
    m.taper(
      p.roof,
      y + start * h,
      y + end * h,
      radial(start),
      radial(end),
      sides,
      k === 1 ? 0.7 : 0.94,
      1.1,
    );
  }
  // Follow the profile of the flared roof rather than drawing a second cone.
  // More segments at the edge let the snow overhang in rounded scallops.
  const divisions = detail === 2 ? 7 : detail === 1 ? 3 : 1;
  const count = divisions * sides;
  const phase = m.random() * circle;
  const line = Array.from({ length: count }, (_, i) => {
    const a = (i * circle) / count;
    const edge =
      -0.017 - 0.016 * Math.cos(8 * a + phase) ** 4 - 0.005 * m.random();
    const top =
      0.11 +
      0.32 * (0.5 + 0.5 * Math.cos(3 * a + phase)) +
      0.17 * Math.sin(a * 7) ** 2 +
      0.08 * m.random();
    return { edge, top };
  });
  for (let i = 0; i < count; i++) {
    const start = line[i],
      end = line[(i + 1) % count];
    const a = i / divisions,
      b = (i + 1) / divisions;
    const lip = Math.min(0.09, r * 0.041);
    m.face(
      p.snow,
      point(a, start.edge, 0.002),
      point(b, end.edge, 0.002),
      point(b, 0.003, lip),
      point(a, 0.003, lip),
      1,
      1,
      0.52,
      0.9,
    );
    for (let k = 1; k < rings.length; k++) {
      const bottom = rings[k - 1];
      if (bottom > Math.max(start.top, end.top)) {
        break;
      }
      const ta = Math.min(rings[k], start.top);
      const tb = Math.min(rings[k], end.top);
      const depth = rings[k] > 0.085 ? 0.023 : 0.058;
      m.face(
        p.snow,
        point(a, Math.min(bottom, ta), bottom === 0 ? lip : 0.058),
        point(b, Math.min(bottom, tb), bottom === 0 ? lip : 0.058),
        point(b, tb, depth),
        point(a, ta, depth),
        1,
        1,
        0.9,
        0.98,
      );
    }
  }
  for (let i = 0; i < sides; i++) {
    if (i % 2 === 0 && detail > 0) {
      m.beam(p.gold, point(i, 0.24, 0.035), point(i, 1), 0.027);
    }
    if (detail === 2) {
      const t = 0.017 + m.random() * 0.031;
      m.triangle(
        p.snow,
        point(i, 0, 0.027),
        point(i + 0.37, -t - 0.024, 0.011),
        point(i + 0.55, 0, 0.027),
      );
    }
  }
  if (detail === 2 && r > 2.5) {
    for (let i = -2; i <= 2; i++) {
      const a = (i * circle) / 7;
      const distance = radial(0.29) - 0.185;
      m.local(
        distance * Math.sin(a),
        y + h * 0.16,
        distance * Math.cos(a),
        a,
        () => {
          m.taper(p.wall, 0, h * 0.204, 0.375, 0.375, 10);
          m.local(0, 0.468, 0.36, 0, () => d.lancet(0.302, 0.697, 1));
          spireRoof(d, 0.496, h * 0.204, 1.44, 8, 0);
        },
      );
    }
  }
  const head = y + h;
  m.taper(p.gold, head - h * 0.099, head + 0.32, 0.106 * r, 0, 8);
  m.taper(p.gold, head - 0.08, head + (pennon ? 1.26 : 0.51), 0.031, 0.02, 6);
  if (pennon) {
    flyPennon(d, head + 0.84, 0.9 + Math.min(r * 0.5, 0.92));
  } else if (detail > 0) {
    d.sparkle(0, head + 0.46, 0, 0.189, true);
  }
}

function drum(d: Details, t: Tower) {
  const { m, p } = d;
  const { radius: r, height: y, spire, detail, pennon } = t;
  const base = t.floor ?? -0.6;
  const sides = detail === 0 ? 8 : detail === 2 ? 16 : 12;
  const wall = detail === 0 ? p.shadow : detail === 1 ? p.wall : p.pale;
  const front = r * Math.cos(Math.PI / sides);
  m.taper(wall, base, y - 0.3, r, r, sides, 0.56, 0.94);
  if (detail === 2 && base > 0) {
    m.taper(
      p.shadow,
      base,
      base + 0.514,
      r + 0.18,
      r + 0.16,
      sides,
      0.72,
      0.95,
    );
    m.taper(
      p.moulding,
      base + 0.514,
      base + 0.675,
      r + 0.19,
      r + 0.19,
      sides,
      0.81,
      0.95,
    );
    m.taper(p.snow, base + 0.675, base + 0.803, r + 0.197, r - 0.018, sides);
  }
  const storeys = Math.min(
    detail === 0 ? 2 : 5,
    Math.floor((y - base - 0.6) / 3.3),
  );
  const height = Math.min(2.2, r * 1.14);
  const width = Math.min((r * 0.72 * circle) / sides, 0.79);
  for (let lane = 0; lane < storeys; lane++) {
    const sill = y - 1.11 - height - lane * (height + 1.53);
    if (sill < base + 0.28) {
      break;
    }
    const stride = lane === 0 ? 2 : 4;
    for (let i = 0; i < sides; i += stride) {
      const angle = (i * circle) / sides;
      if (Math.cos(angle) < -0.4 && detail < 2) {
        continue;
      }
      m.local(
        front * Math.sin(angle),
        sill,
        front * Math.cos(angle),
        angle,
        () => {
          d.lancet(width, height, detail, lane === 0 || m.random() > 0.28);
        },
      );
    }
    if (detail > 0) {
      m.taper(
        p.shadow,
        sill - 0.43,
        sill - 0.21,
        r,
        r + 0.142,
        sides,
        0.63,
        0.94,
      );
      m.taper(
        p.moulding,
        sill - 0.21,
        sill - 0.112,
        r + 0.148,
        r + 0.148,
        sides,
      );
      m.taper(p.snow, sill - 0.112, sill - 0.017, r + 0.154, r - 0.018, sides);
      m.taper(p.dark, sill - 0.24, sill - 0.213, r + 0.154, r + 0.154, sides);
    }
  }
  const collar = r * 1.11;
  m.taper(p.shadow, y - 0.81, y - 0.4, r - 0.01, collar, sides, 0.48, 0.77);
  if (detail > 0) {
    for (let i = 0; i < sides; i++) {
      const angle = ((i - 0.5) * circle) / sides;
      m.local(
        r * Math.sin(angle),
        y - 0.717,
        r * Math.cos(angle),
        angle,
        () => {
          m.block(
            p.moulding,
            0,
            0.08,
            r * 0.039,
            r * 0.12,
            0.39,
            r * 0.117,
            0.62,
            0.96,
          );
        },
      );
    }
  }
  m.taper(p.moulding, y - 0.45, y - 0.27, collar, collar + 0.05, sides);
  m.taper(p.dark, y - 0.27, y, collar, r * 1.18, sides);
  m.taper(p.snow, y - 0.259, y - 0.14, collar + 0.06, collar - 0.026, sides);
  if (t.banner) {
    m.local(0, y - 1.43 - height, front + 0.23, 0, () =>
      d.pennant(r * 0.59, r * 1.16),
    );
  }
  spireRoof(d, r * 1.25, y, spire, sides, detail, pennon);
}

function tower(d: Details, t: Tower) {
  d.m.local(t.x, 0, t.z, 0, () => drum(d, t));
}

function gallery(
  d: Details,
  x: number,
  y: number,
  z: number,
  length: number,
  depth: number,
  detail: 0 | 1 | 2,
) {
  const { m, p } = d;
  m.local(x, 0, z, 0, () => {
    const r = length / 2;
    m.block(
      detail === 0 ? p.shadow : p.wall,
      0,
      y / 2 - 0.5,
      -depth / 2,
      length,
      y + 1,
      depth,
      0.53,
      0.98,
    );
    m.block(p.dark, 0, y - 0.34, -depth / 2, length + 0.31, 0.44, depth + 0.34);
    m.block(
      p.moulding,
      0,
      y - 0.16,
      -depth / 2,
      length + 0.45,
      0.155,
      depth + 0.52,
    );
    m.block(p.snow, 0, y, -depth / 2, length + 0.48, 0.19, depth + 0.58);
    const windowCount = Math.floor(length / 1.82);
    for (let i = 0; i < windowCount; i++) {
      const center = length * ((i + 0.5) / windowCount - 0.5);
      m.local(center, y - 2.95, 0.017, 0, () => {
        d.lancet(0.72, 2.1, detail, i % 6 !== 3);
        if (detail !== 0) {
          m.block(p.moulding, 0.86, -0.61, 0.045, 0.243, 5.5, 0.294);
          m.block(p.snow, 0.86, 2.164, 0.045, 0.259, 0.095, 0.34);
        }
      });
      if (y > 7.5) {
        m.local(center, y - 6.25, 0, 0, () =>
          d.lancet(0.66, 1.78, Math.max(0, detail - 1), m.random() > 0.21),
        );
      }
    }
    m.block(p.moulding, 0, y - 3.38, 0.03, length, 0.19, 0.38);
    m.block(p.snow, 0, y - 3.237, 0.106, length, 0.102, 0.259);
    const tip = y + depth * 0.79;
    for (const dir of [-1, 1]) {
      const eave = dir > 0 ? 0.19 : -depth - 0.19;
      m.face(
        p.roof,
        [-r, y, eave],
        [r, y, eave],
        [r, tip, -depth * 0.5],
        [-r, tip, -depth * 0.5],
        length,
        depth,
      );
    }
    m.block(p.snow, 0, tip, -depth * 0.5, length, 0.14, 0.42);
    for (let i = -r + 1; i < r; i += 1.46) {
      m.triangle(
        p.snow,
        [i - 0.88, y + 0.044, 0.29],
        [i + 1.45, y + 0.067, 0.29],
        [i + 0.3, y + 0.48 + m.random() * 0.58, -0.19],
      );
      if (detail === 2) {
        m.local(i, y + 0.22, -0.28, 0, () => {
          m.block(p.wall, 0, 0.39, 0, 0.72, 0.93, 1);
          d.panel(p.pane, 0, 0.39, 0.513, 0.31, 0.54);
          spireRoof(d, 0.62, 0.83, 1.05, 6, 0);
        });
      }
    }
  });
}

function viaduct(d: Details, span: number, top: number, base: number) {
  const { m, p } = d;
  const rise = span * 0.58;
  const shoulder = top - rise - 1.3;
  const r = span / 2;
  for (const sign of [-1, 1]) {
    m.block(
      p.shadow,
      sign * (r + 0.599),
      (shoulder + base) / 2,
      -0.92,
      1.21,
      shoulder - base,
      1.84,
    );
    m.block(
      p.moulding,
      sign * (r + 0.562),
      shoulder - 0.19,
      -0.88,
      1.71,
      0.39,
      2.3,
    );
    for (let i = 0; i < 8; i++) {
      const curve = (u: number): Point => {
        const angle = ((u / 8) * Math.PI) / 3;
        return [
          sign * r * (2 * Math.cos(angle) - 1),
          shoulder + (rise * Math.sin(angle) * 2) / Math.sqrt(3),
          -0.14,
        ];
      };
      const a = curve(i),
        b = curve(i + 1);
      m.face(
        p.wall,
        a,
        b,
        [b[0], top - 0.31, -0.14],
        [a[0], top - 0.31, -0.14],
        0.65,
        2,
      );
    }
  }
  d.vault(p.moulding, span, rise, 0.42, shoulder, -0.15, 0.35, 9, true);
  m.block(p.moulding, 0, top - 0.24, -0.9, span + 1.29, 0.51, 2.31);
  m.block(p.snow, 0, top + 0.08, -0.9, span + 1.37, 0.19, 2.4);
  for (let i = 0; i < 5; i++) {
    const x = (i / 4 - 0.5) * span;
    m.block(p.wall, x, top + 0.5, 0.117, 0.25, 0.85, 0.39);
    m.block(p.snow, x, top + 0.91, 0.117, 0.29, 0.11, 0.44);
    if (i % 2 === 0) {
      m.local(x, top + 0.94, 0.117, 0, () => d.lantern(0.61));
    }
  }
}

export function buildSpires(d: Details) {
  const { m } = d;
  for (const s of [-1, 1]) {
    gallery(d, s * 10.4, 11.44, -20.4, 11.8, 6.6, 2);
    gallery(d, s * 21.62, 8.48, -20.14, 16.9, 4.7, 1);
    gallery(d, s * 30.4, 15.2, -37.4, 35, 7, 0);
    tower(d, {
      x: s * 5.09,
      z: -19.91,
      radius: 1.28,
      height: 15.94,
      spire: 5.97,
      detail: 2,
      floor: 3.85,
      pennon: s > 0,
    });
    tower(d, {
      x: s * 9.41,
      z: -25.46,
      radius: 2.55,
      height: s < 0 ? 18.4 : 16.8,
      spire: 8.21,
      detail: 1,
      pennon: true,
    });
    // A broad corbel bridges the four piers of the first arcade bay.
    m.local(s * 11.88, 0, -15.3, 0, () => {
      m.taper(d.p.dark, 8.23, 8.25, 2.67, 2.67, 16, 1, 1, true);
      m.taper(d.p.moulding, 8.25, 8.51, 2.67, 3.21, 16);
      m.taper(d.p.gold, 8.51, 8.58, 3.21, 3.21, 16);
    });
    tower(d, {
      x: s * 11.88,
      z: -15.3,
      radius: 3.01,
      floor: 8.58,
      height: 12.62,
      spire: 6.12,
      detail: 2,
      banner: true,
      pennon: s < 0,
    });
    tower(d, {
      x: s * 15.1,
      z: -23.9,
      radius: 2.01,
      height: s < 0 ? 14.67 : 17.96,
      spire: 5.81,
      detail: 1,
    });
    tower(d, {
      x: s * 22.4,
      z: -20.01,
      radius: 2.21,
      height: 13.21,
      spire: 6.1,
      detail: 1,
    });
    tower(d, {
      x: s * 27.4,
      z: -22.1,
      radius: 2.5,
      height: 16.5,
      spire: 8.17,
      detail: 1,
      pennon: true,
    });
    for (let i = 0; i < 4; i++) {
      m.local(s * (17.5 + i * 7.41), 0, -31, 0, () =>
        viaduct(d, 6.21, 14.6, 6),
      );
    }
    m.local(s * 15.45, 0, -29.47, 0, () => viaduct(d, 8.26, 16.8, 7));
    m.local(s * 11.84, 0, -33.16, 0, () => viaduct(d, 6.47, 18.6, 8));
    for (let i = 0; i < 14; i++) {
      const h = 12 + 9 * m.random() + 6 * Math.sin(i * 0.65) ** 2;
      const r = 1.3 + 2.42 * m.random();
      const x = s * (4 + i * 3.77);
      const z = (i < 3 ? -52.5 : -41.52) - 12 * m.random();
      tower(d, {
        x,
        z,
        radius: r,
        height: h,
        spire: r * 2.7 + 1,
        detail: 0,
        pennon: m.random() > 0.52,
      });
      if (i % 3 === 0) {
        tower(d, {
          x: x + r * 0.9,
          z: z + r * 0.65,
          radius: r * 0.4,
          height: h + 2,
          spire: 5.92,
          floor: h - 4,
          detail: 0,
        });
      }
    }
  }
}
