import { circle, Mason, type Point, type Surface } from "./stonework";
import type { Paints } from "./paints";

export class Details {
  constructor(
    readonly m: Mason,
    readonly p: Paints,
  ) {}

  panel(
    surface: Surface,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    brightness = 1,
  ) {
    const l = x - w * 0.5,
      r = x + w * 0.5;
    const bottom = y - h * 0.5,
      top = y + h * 0.5;
    this.m.face(
      surface,
      [l, bottom, z],
      [r, bottom, z],
      [r, top, z],
      [l, top, z],
      1,
      1,
      brightness,
    );
  }

  sparkle(x: number, y: number, z: number, size: number, metal = false) {
    const { m, p } = this;
    const pt = (i: number): Point => {
      const t = (i * circle) / 16;
      const r = size * (i % 2 ? 0.27 : i % 4 ? 0.71 : 1);
      return [x + Math.cos(t) * r, y + Math.sin(t) * r, z];
    };
    for (let i = 0; i < 16; i++) {
      m.triangle(metal && i % 2 ? p.gold : p.glint, pt(i), pt(i + 1), [
        x,
        y,
        z + size * 0.23,
      ]);
    }
  }

  // A pair of circular arcs meeting in a Gothic point, including the inside
  // reveal. The wall is at z=0 with the player on the positive side.
  vault(
    surface: Surface,
    width: number,
    rise: number,
    thickness: number,
    y: number,
    z: number,
    depth: number,
    steps = 8,
    keystones = false,
  ) {
    const { m } = this;
    const arch = (i: number, outer: number, front: number): Point => {
      const t = ((Math.abs(i) / steps) * Math.PI) / 3;
      const x =
        Math.sign(i) *
        (2 * Math.cos(Math.PI / 3 - t) - 1) *
        (width * 0.5 + outer);
      const h = (Math.sin(Math.PI / 3 - t) * 2) / Math.sqrt(3);
      return [x, y + h * (rise + outer), z + front];
    };
    for (let i = -steps; i < steps; i++) {
      const first = keystones ? i + 0.018 : i;
      const last = keystones ? i + 0.982 : i + 1;
      const shade = keystones ? 0.82 + m.random() * 0.25 : 1;
      const a = arch(first, 0, depth),
        b = arch(last, 0, depth);
      const c = arch(last, thickness, depth),
        d = arch(first, thickness, depth);
      m.face(surface, a, b, c, d, 0.4, thickness, shade);
      if (depth > 0) {
        m.face(
          surface,
          arch(first, 0, 0),
          arch(last, 0, 0),
          b,
          a,
          0.4,
          depth,
          0.63,
        );
        m.face(
          surface,
          d,
          c,
          arch(last, thickness, 0),
          arch(first, thickness, 0),
          0.4,
          depth,
          shade,
        );
      }
    }
  }

  lancet(w: number, h: number, detail: number, lit = true) {
    const { m, p } = this;
    const shoulder = h * 0.72;
    const depth = detail === 0 ? 0.022 : 0.065;
    const border = w * 0.125;
    const reveal = detail === 0 ? p.dark : p.shadow;
    m.face(
      p.dark,
      [-w / 2, 0, 0.01],
      [w / 2, 0, 0.01],
      [w / 2, shoulder, 0.01],
      [-w / 2, shoulder, 0.01],
    );
    m.triangle(
      p.dark,
      [-w / 2, shoulder, 0.01],
      [w / 2, shoulder, 0.01],
      [0, h, 0.01],
    );
    if (lit) {
      this.panel(
        p.pane,
        0,
        h * 0.5,
        0.024,
        w * 1.08,
        h,
        0.75 + 0.58 * m.random(),
      );
    }
    if (detail > 0) {
      this.vault(
        reveal,
        w * 0.91,
        h - shoulder,
        border,
        shoulder,
        0.012,
        depth,
        4,
      );
      for (const sign of [-1, 1]) {
        m.block(
          reveal,
          sign * (w * 0.455 + border * 0.5),
          shoulder * 0.5,
          depth * 0.5,
          border,
          shoulder,
          depth,
        );
      }
      m.block(p.moulding, 0, -0.055, 0.052, w * 1.52, 0.11, 0.21);
      if (lit) {
        this.panel(p.glow, 0, h * 0.46, 0.14, 3.8 * w, h * 1.95, 0.25);
      }
    }
    if (detail > 1) {
      m.block(p.snow, 0, 0.015, 0.1, w * 1.51, 0.067, 0.18);
      this.vault(
        p.moulding,
        w * 1.19,
        h - shoulder + 0.124,
        0.085,
        shoulder,
        0.015,
        0.12,
        5,
      );
      for (const sign of [-1, 1]) {
        m.block(
          p.moulding,
          sign * w * 0.655,
          shoulder * 0.5,
          0.057,
          0.091,
          shoulder,
          0.17,
        );
        m.block(
          p.moulding,
          sign * w * 0.65,
          shoulder,
          0.068,
          0.158,
          0.115,
          0.2,
        );
      }
      if (lit) {
        this.panel(p.glow, 0, -0.13, 0.14, 2.4 * w, h * 0.8, 0.18);
      }
    }
  }

  pennant(w: number, h: number) {
    const { m, p } = this;
    this.panel(p.banner, 0, -h / 2, 0, w, h);
    m.triangle(
      p.gold,
      [-w * 0.5, 0, 0.02],
      [-w * 0.5, -h, 0.02],
      [-w * 0.45, -h, 0.02],
    );
    m.triangle(
      p.gold,
      [w * 0.5, 0, 0.02],
      [w * 0.45, -h, 0.02],
      [w * 0.5, -h, 0.02],
    );
    m.triangle(
      p.gold,
      [-w * 0.5, -h, 0],
      [0, -h - w * 0.51, 0],
      [w * 0.5, -h, 0],
    );
    m.triangle(
      p.navy,
      [-w * 0.43, -h, 0.01],
      [0, -h - w * 0.4, 0.01],
      [w * 0.43, -h, 0.01],
    );
    m.block(p.gold, 0, 0.018, 0.02, w * 1.28, 0.071, 0.091);
    for (const sign of [-1, 1]) {
      m.block(p.gold, sign * w * 0.62, 0.018, 0.02, 0.125, 0.125, 0.13);
    }
  }

  lantern(scale: number) {
    const { m, p } = this;
    const s = scale;
    m.taper(p.iron, 0, 0.12 * s, 0.24 * s, 0.15 * s, 6);
    m.taper(p.gold, 0.12 * s, 0.195 * s, 0.15 * s, 0.23 * s, 6);
    const bottom = 0.195 * s;
    const top = 0.686 * s;
    const light = m.lantern((bottom + top) / 2, p.flame, p.glow);
    light.glass(() => {
      m.taper(p.flame, bottom, top, 0.175 * s, 0.234 * s, 6);
    });
    for (let i = 0; i < 6; i++) {
      const t = ((i + 0.5) * circle) / 6;
      const x = Math.sin(t) * s,
        z = Math.cos(t) * s;
      m.beam(
        p.iron,
        [0.176 * x, 0.18 * s, 0.176 * z],
        [0.236 * x, 0.693 * s, 0.236 * z],
        s * 0.037,
      );
      const nextX = Math.sin(t + circle / 6) * s;
      const nextZ = Math.cos(t + circle / 6) * s;
      m.beam(
        p.iron,
        [0.176 * x, 0.18 * s, 0.176 * z],
        [0.242 * nextX, 0.693 * s, 0.242 * nextZ],
        s * 0.014,
      );
      m.beam(
        p.iron,
        [0.176 * nextX, 0.18 * s, 0.176 * nextZ],
        [0.242 * x, 0.693 * s, 0.242 * z],
        s * 0.014,
      );
    }
    m.taper(p.iron, 0.68 * s, 0.745 * s, 0.288 * s, 0.29 * s, 6);
    m.taper(p.gold, 0.745 * s, 0.9 * s, 0.29 * s, 0.055 * s, 6);
    m.taper(p.snow, 0.762 * s, 0.928 * s, 0.29 * s, 0.058 * s, 6);
    m.taper(p.iron, 0.923 * s, 1.08 * s, 0.065 * s, 0, 6);
    light.glow(() => {
      this.panel(p.glow, 0, 0.46 * s, 0.273 * s, 2.92 * s, 2.92 * s, 0.69);
      this.panel(p.glow, 0, 0.375 * s, 0.274 * s, 1.38 * s, 1.8 * s, 0.68);
      m.local(0, 0, 0, Math.PI / 2, () => {
        this.panel(p.glow, 0, 0.415 * s, 0, 2.5 * s, 2.6 * s, 0.63);
      });
    });
    return light;
  }
}
