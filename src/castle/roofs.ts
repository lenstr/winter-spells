import type { Details } from "./details";
import { circle, type Point, type Surface } from "./stonework";

// A roof runs from the south gable (z = 0) to the north gable. The two
// eaves can start at different elevations above a flight of stairs.
export function pitched(
  d: Details,
  width: number,
  length: number,
  rise: number,
  climb = 0,
  slate: Surface = d.p.roof,
) {
  const { m, p } = d;
  const edge = width / 2 + 0.26;
  const slope = Math.hypot(edge, rise);
  const a: Point = [0, rise, 0];
  const b: Point = [0, rise + climb, -length];
  for (const sign of [-1, 1]) {
    const x = edge * sign;
    const foot: Point = [x, 0, 0];
    const end: Point = [x, climb, -length];
    m.face(slate, foot, end, b, a, length, slope, 0.84, 1.05);
    m.beam(p.dark, foot, end, 0.25, 0.28);
    m.beam(p.gold, foot, end, 0.074, 0.32);
    m.beam(p.snow, [x, 0.16, 0], [x, climb + 0.16, -length], 0.16, 0.39);
    m.beam(p.moulding, foot, a, 0.18);
    m.beam(p.moulding, end, b, 0.18);
  }
  m.triangle(p.wall, [-edge, 0, 0], [edge, 0, 0], a, width, rise);
  m.triangle(
    p.wall,
    [edge, climb, -length],
    [-edge, climb, -length],
    b,
    width,
    rise,
  );
  m.beam(p.gold, a, b, 0.17, 0.2);
  m.beam(
    p.snow,
    [0, rise + 0.11, 0],
    [0, rise + climb + 0.11, -length],
    0.12,
    0.25,
  );
}

// A copper frame sits over the circular skylight of the observatory.
// Successive rings follow the dome seen from the classroom below.
export function cupola(
  d: Details,
  radius: number,
  height: number,
  tile: Surface,
) {
  const { m, p } = d;
  const segments = 16;
  const profile = [
    [1, 0],
    [0.97, 0.28],
    [0.83, 0.57],
    [0.57, 0.82],
    [0.17, 1],
  ];
  m.taper(p.gold, -0.13, 0.09, radius + 0.12, radius + 0.12, segments);
  for (let i = 1; i < profile.length; i++) {
    const [r0, h0] = profile[i - 1];
    const [r1, h1] = profile[i];
    m.taper(
      tile,
      h0 * height,
      h1 * height,
      r0 * radius,
      r1 * radius,
      segments,
      0.82,
      1.07,
      i === profile.length - 1,
    );
    for (let j = 0; j < segments; j++) {
      const angle = ((j + 0.5) * circle) / segments;
      const x = radius * Math.sin(angle);
      const z = radius * Math.cos(angle);
      m.beam(
        p.gold,
        [x * r0, height * h0, z * r0],
        [x * r1, height * h1, z * r1],
        0.077,
      );
    }
  }
  m.taper(p.gold, height - 0.09, height + 0.41, radius * 0.215, 0.16, segments);
}
