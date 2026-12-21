import * as T from "three";
import { Details } from "./details";
import type { Paints } from "./paints";
import { Mason, paint } from "./stonework";
import {
  bannerZ,
  bayCentre,
  doorWidth,
  plinth,
  secretName,
  type SecretDoors,
} from "./secretPlan";
import { sides, type Side } from "./wingPlan";

function winterWindow({ m, p }: Details) {
  const sapphire = paint(p.iron.material, 0x346ab0);
  const ice = paint(p.glint.material, 0x85e2ff);
  for (let i = 0; i < 7; i++) {
    const height = 0.32 + m.random() * 0.9;
    m.local((i - 3) * 0.245, 0, 0.12, 0, () => {
      m.taper(sapphire, 0, height, 0.154, 0.097, 5);
      m.taper(ice, height, height + 0.29, 0.097, 0.009, 5);
    });
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.41;
    const top = i === 1 ? 3.58 : 3.12;
    const y = i === 1 ? 2.67 : 2.09;
    m.beam(p.gold, [x, top, 0.135], [x, y, 0.135], 0.014);
    m.local(x, y, 0.135, 0, () => {
      m.taper(ice, -0.25, 0, 0.001, 0.104, 6);
      m.taper(ice, 0, 0.12, 0.104, 0.001, 6);
    });
  }
}

function gildedMirror({ m, p }: Details) {
  const glass = paint(p.glint.material, 0x9fcdee);
  const edge = paint(p.glint.material, 0x506491);
  const points = 24;
  const rim = (i: number): [number, number, number] => {
    const theta = (i * 2 * Math.PI) / points;
    return [0.62 * Math.sin(theta), 1.46 + 0.98 * Math.cos(theta), 0.17];
  };
  for (let i = 0; i < points; i++) {
    const a = rim(i);
    const b = rim(i + 1);
    m.triangle(i < 6 || i > 17 ? glass : edge, [0, 1.64, 0.15], a, b);
    m.beam(p.gold, a, b, 0.078);
    if (i % 3 === 0) {
      m.local(a[0], a[1], a[2], 0, () =>
        m.taper(p.glint, -0.065, 0.065, 0.07, 0.07, 6),
      );
    }
  }
  for (const height of [1.32, 1.47]) {
    m.beam(p.flame, [-0.34, height, 0.19], [0.2, height + 0.55, 0.19], 0.035);
  }
}

function chamber(p: Paints, side: Side) {
  const m = new Mason();
  const d = new Details(m, p);
  const frost = side < 0;
  const silk = paint(p.carpet.material, frost ? 0x18465c : 0x852d4a);
  const trim = paint(p.pane.material, frost ? 0x62ddff : 0xff9517, 1, 1.3);
  const crystal = paint(p.glint.material, frost ? 0x74dafc : 0xffb451, 1, 1.35);
  const wall = paint(p.wall.material, frost ? 0x657da5 : 0x965c65, 4);
  const roof = paint(p.roof.material, frost ? 0x2d406b : 0x732f57, 2);
  m.block(p.shadow, 0, -4.66, 0, 9.3, 9.2, 9.3);
  for (const height of [-7, -2, -0.27, 5.6]) {
    m.block(p.moulding, 0, height, 0, 9.6, 0.27, 9.6);
  }
  m.block(p.paving, 0, -0.09, 0, 9.6, 0.18, 9);
  m.block(p.navy, 0, 5.39, 0, 9.7, 0.26, 9.7);
  m.taper(roof, 5.72, 8.7, 6.91, 2.1, 4);
  m.taper(p.gold, 8.69, 8.85, 2.12, 2.12, 4);
  m.taper(roof, 8.85, 11.8, 1.73, 0.06, 8);
  m.taper(p.gold, 11.75, 12.4, 0.12, 0.04, 8);
  m.block(silk, -side * 1.22, 0.01, 0, 7.15, 0.025, 2.65);
  for (const sign of sides) {
    m.block(p.gold, -side * 1.22, 0.03, sign * 1.23, 7.15, 0.01, 0.032);
  }
  m.taper(p.gold, 0.02, 0.04, 3.54, 3.54, 32, 1, 1, true);
  m.taper(silk, 0.04, 0.054, 3.46, 3.46, 32, 1, 1, true);
  m.taper(crystal, 5.01, 5.04, 0.48, 0.45, 8, 1, 1, true);
  for (let n = 0; n < 16; n++) {
    m.local(0, 0, 0, (n * Math.PI) / 8, () => {
      m.beam(p.gold, [0, 0.067, 3.26], [0.59, 0.067, 2.9], 0.035);
      m.beam(p.gold, [0, 0.067, 3.26], [-0.59, 0.067, 2.9], 0.035);
    });
  }
  for (let n = 0; n < 4; n++) {
    const entrance = n === 3;
    m.local(0, 0, 0, (Math.PI / 2) * (n - 3 + side), () => {
      // +Z is the inner face of every wall.
      if (!entrance) {
        m.block(wall, 0, 2.65, -4.54, 9.25, 5.3, 0.28);
        for (const x of [-2.4, 0, 2.4]) {
          m.local(x, 0.6, -4.37, 0, () => {
            new Details(m, { ...p, pane: trim }).lancet(1.67, 3.8, 2);
            m.block(p.gold, 0, -0.02, 0, 1.89, 0.1, 0.31);
            if (frost) {
              winterWindow(d);
            } else if (x !== 0) {
              gildedMirror(d);
            } else {
              d.sparkle(0, 1.6, 0.22, 0.29);
            }
          });
        }
      } else {
        for (const sign of sides) {
          m.block(wall, sign * 3.13, 2.65, -4.6, 3, 5.3, 0.2);
        }
        m.block(wall, 0, 4.84, -4.6, doorWidth + 0.1, 1.18, 0.24);
      }
      for (const sign of sides) {
        m.local(sign * 3.87, 0, -3.96, 0, () => {
          m.taper(p.moulding, 0, 5.3, 0.23, 0.21, 8);
          for (const y of [0.24, 3.86, 4.1]) {
            m.taper(p.gold, y, y + 0.11, 0.31, 0.3, 8);
          }
          m.local(0, 1.45, 0.36, 0, () => d.lantern(0.94));
        });
        m.beam(p.gold, [sign * 4, 4.1, -4.02], [0, 5.12, -4.02], 0.09);
        for (let i = 0; i < 6; i++) {
          const length = 0.39 + 0.61 * m.random();
          m.local(sign * (i * 0.52 + 0.49), 5.24, -3.8, 0, () => {
            m.taper(frost ? crystal : p.gold, -length, 0, 0.008, 0.141, 6);
          });
        }
      }
    });
  }
  m.local(side * (plinth - bayCentre), 0, 0, (-side * Math.PI) / 2, () => {
    m.taper(p.navy, 0, 0.28, 1.05, 0.81, 10);
    m.taper(p.gold, 0.27, 0.36, 0.81, 0.84, 10);
    m.taper(wall, 0.35, 0.99, 0.67, 0.48, 10);
    m.taper(p.gold, 0.98, 1.16, 0.53, 0.9, 10, 1, 1, true);
    m.taper(crystal, 1.15, 1.19, 0.74, 0.74, 20, 1, 1, true);
    d.sparkle(0, 0.65, 0.62, 0.22);
  });
  const shell = m.finish(secretName(side), true);
  shell.position.set(bayCentre * side, 9, bannerZ);
  return shell;
}

function standard(p: Paints, side: Side) {
  const m = new Mason();
  const d = new Details(m, p);
  const silk = paint(p.carpet.material, side < 0 ? 0x19618c : 0x9f273b);
  m.block(p.shadow, 0, 2.17, -0.25, doorWidth, 4.34, 0.33);
  for (const sign of sides) {
    m.block(p.gold, sign * 1.49, 2.14, -0.063, 0.067, 4.28, 0.054);
  }
  m.block(p.navy, 0, 2.13, -0.045, 2.71, 4.12, 0.053);
  m.block(p.gold, 0, 3.7, 0.14, 2.38, 0.076, 0.087);
  m.block(p.gold, 0, 2.51, 0.085, 1.84, 2.35, 0.055);
  m.block(silk, 0, 2.51, 0.147, 1.74, 2.25, 0.089);
  m.triangle(p.gold, [-0.92, 1.36, 0.11], [0, 0.58, 0.11], [0.92, 1.36, 0.11]);
  m.triangle(silk, [-0.88, 1.4, 0.15], [0, 0.64, 0.15], [0.88, 1.4, 0.15]);
  d.sparkle(0, 2.52, 0.21, 0.68);
  d.sparkle(0, 1.42, 0.212, 0.16);
  const flag = m.finish("Тайный флажок");
  flag.position.set(side * 34.97, 9, bannerZ);
  flag.rotation.y = (-side * Math.PI) / 2;
  return flag;
}

function treasure(p: Paints, side: Side) {
  const frost = side < 0;
  const m = new Mason();
  const pure = paint(p.flame.material, frost ? 0x81dfff : 0xff9f28, 1, 2.1);
  const count = frost ? 6 : 12;
  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * i) / count;
    const point = (r: number, shift = 0): [number, number, number] => [
      r * Math.sin(angle) + shift * Math.cos(angle),
      r * Math.cos(angle) - shift * Math.sin(angle),
      0,
    ];
    m.beam(pure, point(0.15), point(frost ? 0.86 : 1), 0.065);
    for (const sign of sides) {
      if (frost) {
        m.beam(pure, point(0.51), point(0.69, sign * 0.22), 0.058);
      } else {
        m.beam(p.gold, point(0.86), point(0.49, sign * 0.11), 0.068);
      }
    }
  }
  const d = new Details(m, { ...p, glint: pure });
  d.sparkle(0, 0, 0, frost ? 0.36 : 0.65);
  const relic = m.finish(frost ? "Ледяное кружево" : "Солнце");
  relic.position.set(side * plinth, 11.42, bannerZ);
  relic.rotation.y = (-side * Math.PI) / 2;
  return relic;
}

export function secretStudios(p: Paints, doors: SecretDoors) {
  const root = new T.Group();
  const studios = sides.map((side) => {
    const hall = chamber(p, side);
    const flag = standard(p, side);
    const relic = treasure(p, side);
    root.add(hall, flag, relic);
    return { side, hall, flag, relic };
  });
  function show(
    eye: T.Vector3,
    time: number,
    exterior: boolean,
    atSchool: boolean,
    souvenirs?: number[],
  ) {
    for (const { side, hall, flag, relic } of studios) {
      const door = doors.wing(side);
      const near =
        atSchool && eye.x * side > 18 && Math.abs(eye.z - bannerZ) < 22;
      hall.visible = exterior || near;
      flag.visible = near && door.lift < 1;
      flag.position.y = 9 + door.lift * 4.34;
      flag.scale.y = 1 - door.lift;
      relic.visible = near && door.open;
      if (relic.visible) {
        const lit = souvenirs?.includes(side < 0 ? 2 : 3);
        relic.position.y = 11.4 + 0.11 * Math.sin(time * 1.4);
        relic.rotation.z = time * (lit ? 0.73 : 0.14);
        relic.scale.setScalar(lit ? 1.12 : 0.8);
      }
    }
  }
  return { root, show };
}
