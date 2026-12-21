import { Details } from "./details";
import type { Paints } from "./paints";
import { cupola, pitched } from "./roofs";
import { spireRoof } from "./spires";
import { Mason, paint } from "./stonework";
import {
  mainRooms,
  houseGalleries,
  annexDoor,
  sides,
  galleryGate,
  outerAxis,
  innerAxis,
  northBridge,
  northThreshold,
  stairStart,
  stairEnd,
  type WingStop,
  type Side,
} from "./wingPlan";

const quarterTurn = Math.PI / 2;
const doorWidth = 3.8;
const corridorHeight = 5.5;
const landing = 9;
const halfWidth = 2;

function stoneFoot(d: Details, width: number, depth: number, height: number) {
  const { m, p } = d;
  m.block(
    p.shadow,
    0,
    -height / 2 - 0.23,
    0,
    width + 0.52,
    height + 0.4,
    depth + 0.52,
    0.51,
    0.97,
  );
  m.block(p.moulding, 0, -0.41, 0, width + 0.78, 0.35, depth + 0.78);
  m.block(p.dark, 0, -0.16, 0, width + 0.7, 0.14, depth + 0.7);
}

function roof(d: Details, room: WingStop) {
  const { m, p } = d;
  const { index, side, width, depth, height } = room;
  const top = height + 0.39;
  m.block(p.shadow, 0, height + 0.155, 0, width + 0.84, 0.31, depth + 0.84);
  m.block(p.moulding, 0, height + 0.33, 0, width + 1, 0.11, depth + 1);
  if (index === 2) {
    // The organ loft and escapement fill the two corner towers.
    m.block(p.roof, 0, top + 0.12, 0, width + 0.95, 0.25, depth + 0.95);
    m.taper(p.pale, top + 0.2, top + 0.92, 5.64, 5.39, 12);
    m.taper(p.gold, top + 0.83, top + 1.04, 5.48, 5.62, 12);
    spireRoof(d, 5.91, top + 1.04, side < 0 ? 9.6 : 8.4, 12, 1, true);
    for (const a of sides) {
      for (const b of sides) {
        m.local(4.81 * a, top, 4.81 * b, 0, () => {
          m.taper(p.pale, 0, 0.46, 0.66, 0.58, 8);
          m.taper(p.roof, 0.46, 2.38, 0.79, 0.06, 8);
          m.taper(p.gold, 2.37, 2.77, 0.08, 0.05, 6);
        });
      }
    }
    return;
  }
  if (index === 1 && side > 0) {
    const glass = paint(p.roof.material, 0x498e9b, 3);
    m.local(0, top, 0, 0, () => cupola(d, 5.16, 4.36, glass));
    return;
  }
  const ridge = index === 1 ? 4.18 : 4.41;
  const tiles = paint(p.roof.material, side > 0 ? 0x684053 : 0x334973, 2.4);
  m.local(0, top, depth / 2 + 0.36, 0, () =>
    pitched(d, width + 0.66, depth + 0.72, ridge, 0, tiles),
  );
  for (const sign of sides) {
    m.local(0, top, sign * (depth / 2 + 0.396), sign > 0 ? 0 : Math.PI, () => {
      d.vault(p.moulding, 2.41, 2.13, 0.21, 0.48, 0, 0.32, 6, true);
      d.lancet(1.34, 2.39, 1);
      d.sparkle(0, 3.04, 0.17, 0.26, true);
      for (const s of sides) {
        m.beam(
          p.gold,
          [0, ridge - 0.28, 0.09],
          [s * width * 0.49, 0.06, 0.09],
          0.092,
        );
      }
    });
  }
  if (index === 0) {
    // Paired dovecotes over the owl loft, glazed chimney pots over the tea hearth.
    for (const sign of sides) {
      m.local(
        side > 0 ? -3.32 + sign * 0.43 : sign * 3.4,
        top + 0.94,
        -3.15,
        0,
        () => {
          if (side > 0) {
            m.block(p.wall, 0, 1.66, 0, 0.85, 3.36, 0.94);
            m.block(p.pale, 0, 3.41, 0, 0.96, 0.33, 1.07);
            m.taper(p.iron, 3.58, 4.17, 0.31, 0.37, 8);
          } else {
            m.taper(p.wall, 0, 2.88, 0.91, 0.91, 8);
            m.taper(p.roof, 2.88, 5.17, 1.13, 0.03, 8);
            m.taper(p.gold, 2.83, 2.96, 1.14, 1.13, 8);
            for (let i = 0; i < 8; i++) {
              m.local(0, 2.32, 0, (i * Math.PI) / 4, () =>
                d.panel(p.dark, 0, 0, 0.845, 0.35, 0.64),
              );
            }
          }
        },
      );
    }
  }
}

function doorFrame(d: Details, height: number) {
  const { p, m } = d;
  const half = doorWidth / 2;
  for (const sign of sides) {
    m.block(p.pale, sign * half, 1.52, 0, 0.28, 3.04, 0.65);
    m.block(p.gold, sign * (half - 0.09), 1.52, 0, 0.065, 3.04, 0.7);
    for (const y of [0.19, 2.94]) {
      m.block(p.moulding, sign * half, y, 0, 0.44, 0.3, 0.76);
    }
  }
  d.vault(p.pale, doorWidth - 0.25, 1.52, 0.27, 3, -0.32, 0.67, 8, true);
  d.vault(p.gold, doorWidth - 0.28, 1.49, 0.061, 3, -0.36, 0.75);
  // Fill the spandrels above the actual arch on both sides of the wall.
  for (const sign of sides) {
    for (let i = 0; i < 8; i++) {
      const point = (k: number) => {
        const a = (Math.PI / 3) * (1 - k / 8);
        return [
          sign * half * (2 * Math.cos(a) - 1),
          3 + (1.64 * Math.sin(a)) / Math.sin(Math.PI / 3),
        ];
      };
      const [x, y] = point(i);
      const [u, v] = point(i + 1);
      m.face(
        p.wall,
        [x, y, 0],
        [u, v, 0],
        [u, height, 0],
        [x, height, 0],
        0.68,
        2,
      );
    }
  }
}

function stainedGlass(d: Details, tint: number) {
  const { p } = d;
  return new Details(d.m, {
    ...p,
    pane: paint(p.pane.material, tint, 1, 1.19),
    glow: paint(p.glow.material, tint, 1, 0.54),
    snow: p.moulding,
  });
}

function windows(
  d: Details,
  span: number,
  height: number,
  count: number,
  blank: boolean,
  room: WingStop,
) {
  const { m, p } = d;
  const glass = stainedGlass(
    d,
    [0x97cbff, 0x68bdfc, 0xaf99fc, 0xffc478, 0x61e3ba, 0x78bff7][room.id],
  );
  const bay = span / count;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * bay;
    m.local(x, 0, -0.29, Math.PI, () => {
      const width = Math.min(1.62, bay * 0.53);
      d.vault(
        p.moulding,
        width + 0.58,
        1.68,
        0.19,
        height - 2.69,
        0.04,
        0.23,
        5,
      );
      m.local(0, 1.12, 0, 0, () => d.lancet(width, height - 2.46, 1));
      m.block(p.pale, 0, 1.08, 0.13, width + 0.53, 0.18, 0.45);
    });
    if (!blank) {
      m.local(x, 1.48, 0.02, 0, () =>
        glass.lancet(Math.min(1.74, bay * 0.54), height - 2.78, 2),
      );
    }
  }
}

function roomWall(
  d: Details,
  room: WingStop,
  length: number,
  door?: number,
  blank = false,
) {
  const { m, p } = d;
  const { height, y } = room;
  function wall(left: number, right: number) {
    const width = right - left;
    if (width < 0.01) {
      return;
    }
    m.local((left + right) / 2, 0, 0, 0, () => {
      m.block(p.wall, 0, height / 2, -0.14, width, height, 0.28, 0.72, 1.03);
      if (width > 2.42) {
        windows(
          d,
          width,
          height,
          Math.max(1, Math.round(width / 3.65)),
          blank,
          room,
        );
      }
      m.block(p.dark, 0, 0.59, 0.048, width, 1.18, 0.1);
      m.block(p.gold, 0, 1.17, 0.118, width, 0.048, 0.094);
      m.block(p.moulding, 0, 1.26, 0.08, width, 0.13, 0.24);
    });
  }
  if (door === undefined) {
    wall(-length / 2, length / 2);
  } else {
    wall(-length / 2, door - doorWidth / 2);
    wall(door + doorWidth / 2, length / 2);
    m.local(door, 0, 0, 0, () => doorFrame(d, height));
  }
  for (const s of sides) {
    const x = s * (length / 2 - 0.27);
    m.block(
      p.shadow,
      x,
      height / 2 - y / 2,
      -0.34,
      0.72,
      height + y,
      0.74,
      0.48,
      0.94,
    );
    m.block(p.pale, x, -y / 2, -0.47, 0.93, y, 0.95, 0.55, 0.84);
    m.block(p.moulding, x, 0.07, -0.46, 1, 0.32, 1);
    m.block(p.snow, x, 0.27, -0.51, 1.08, 0.1, 1.05);
    m.block(p.pale, x, height / 2, 0.12, 0.37, height, 0.4);
    m.block(p.gold, x, height - 0.4, 0.15, 0.52, 0.18, 0.49);
  }
  if (y > 6) {
    m.local(0, -y, -0.31, Math.PI, () => {
      for (const x of [-length * 0.3, 0, length * 0.3]) {
        m.local(x, 0, 0, 0, () => {
          d.vault(p.shadow, 2.48, 2.27, 0.29, 4.29, 0, 0.46, 6);
          m.local(0, 2.32, 0, 0, () => d.lancet(0.74, 3.12, 0, false));
          for (const s of sides) {
            m.block(p.shadow, s * 1.382, 2.16, 0.18, 0.34, 4.32, 0.4);
          }
        });
      }
    });
  }
}

function roomShell(d: Details, room: WingStop) {
  const { m } = d;
  const { width, depth, index, side } = room;
  stoneFoot(d, width, depth, room.y);
  roof(d, room);
  // Coordinates on each wall are local, facing the viewer inside.
  m.local(0, 0, depth / 2, Math.PI, () =>
    roomWall(
      d,
      room,
      width,
      index === 0 ? side * (Math.abs(room.x) - galleryGate) : 0,
    ),
  );
  m.local(0, 0, -depth / 2, 0, () =>
    roomWall(
      d,
      room,
      width,
      index === 0 ? 3 * side : index === 1 ? 0 : undefined,
      index === 2 || room.id === 3,
    ),
  );
  for (const s of sides) {
    const inward = s === -side;
    const toGallery = !inward && houseGalleries.some(({ via }) => via === room);
    const door =
      (inward && index === 2) || toGallery
        ? 0
        : inward && index === 0
          ? -side * (annexDoor - room.z)
          : undefined;
    m.local((s * width) / 2, 0, 0, -s * quarterTurn, () =>
      roomWall(d, room, depth, door),
    );
  }
}

export function annexLining(d: Details, room: WingStop) {
  const { m, p } = d;
  const { width, depth, side, height } = room;
  const glass = stainedGlass(d, side < 0 ? 0x8db2ff : 0xffcb95);
  m.block(
    p.shadow,
    -side * (width / 2 + 0.12),
    height / 2,
    0,
    0.24,
    height,
    depth,
  );
  m.local(-side * 7.42, 0, 0, side * quarterTurn, () => {
    m.local(0, 5.82, 0.12, 0, () => d.pennant(2.14, 3.54));
    d.vault(p.moulding, 5.14, 2.52, 0.24, 4.24, 0, 0.3, 9, true);
    for (const sign of sides) {
      m.block(p.pale, sign * 2.67, 2.14, 0.04, 0.43, 4.28, 0.42);
      m.block(p.gold, sign * 2.67, 4.15, 0.04, 0.53, 0.13, 0.53);
      m.local(sign * 1.94, 1.58, 0.01, 0, () => glass.lancet(0.73, 3.07, 1));
    }
  });
  m.block(p.wall, (side * width) / 2, 6.45, 0, 0.21, 1.92, depth);
  for (const s of sides) {
    m.local(0, 0, s * (depth / 2 + 0.02), s > 0 ? Math.PI : 0, () => {
      m.block(p.wall, 0, height / 2, -0.09, width, height, 0.18);
      m.block(p.iron, 0, 1.52, 0.02, width, 3.04, 0.07);
      m.block(p.moulding, 0, 3.1, 0.08, width, 0.22, 0.18);
      m.block(p.gold, 0, 3.25, 0.08, width, 0.052, 0.19);
      for (let i = -2; i <= 2; i++) {
        m.local(3 * i, 4.02, 0.01, 0, () => glass.lancet(1.31, 2.52, 2));
      }
    });
  }
}

function roofedPass(
  d: Details,
  length: number,
  base: number,
  rise: number,
  hiddenSide?: Side,
) {
  const { m, p } = d;
  const glass = stainedGlass(d, 0x8ab4ea);
  const height = corridorHeight;
  const top = height + 0.23;
  m.local(0, 0, -length / 2, 0, () => stoneFoot(d, 4, length, base));
  m.local(0, top, 0, 0, () => pitched(d, 4.52, length, 1.61, rise));
  m.face(
    p.navy,
    [-2.2, height, 0],
    [2.2, height, 0],
    [2.2, height + rise, -length],
    [-2.2, height + rise, -length],
    4,
    length,
  );
  m.face(
    p.roof,
    [-2.2, top, 0],
    [2.2, top, 0],
    [2.2, top + rise, -length],
    [-2.2, top + rise, -length],
    4,
    length,
  );
  const bays = Math.max(1, Math.round(length / 3.81));
  for (const sign of sides) {
    const x = sign * 2;
    const edge = x + sign * 0.28;
    if (sign === hiddenSide) {
      const segment = (length - 3.24) / 2;
      for (const end of sides) {
        const centre = -length / 2 + (end * (segment + 3.24)) / 2;
        m.block(p.wall, sign * 2.14, top / 2, centre, 0.28, top, segment);
        m.local(x, 1.31, centre, -sign * quarterTurn, () =>
          glass.lancet(1.11, 3.16, 1),
        );
        m.block(
          p.gold,
          sign * 1.93,
          2.14,
          -length / 2 + end * 1.65,
          0.17,
          4.28,
          0.12,
        );
      }
      m.block(
        p.wall,
        sign * 2.14,
        (top + 4.25) / 2,
        -length / 2,
        0.28,
        top - 4.25,
        3.24,
      );
      continue;
    }
    m.face(
      p.wall,
      [x, 0, 0],
      [x, height + 0.24, 0],
      [x, height + rise + 0.24, -length],
      [x, rise, -length],
      height,
      length,
    );
    m.face(
      p.wall,
      [edge, 0, 0],
      [edge, top, 0],
      [edge, top + rise, -length],
      [edge, 0, -length],
      height,
      length,
    );
    m.beam(
      p.pale,
      [edge, top - 0.27, 0],
      [edge, top + rise - 0.27, -length],
      0.31,
    );
    for (let i = 0; i < bays; i++) {
      const t = (i + 0.5) / bays;
      m.local(edge, t * rise + 1.06, -length * t, sign * quarterTurn, () =>
        d.lancet(1.11, 3.25, 1),
      );
      m.local(x, t * rise + 1.31, -length * t, -sign * quarterTurn, () =>
        glass.lancet(1.11, 3.16, 1),
      );
      const y = (rise * i) / bays;
      m.block(
        p.shadow,
        edge,
        (y + height - base) / 2,
        (-length * i) / bays,
        0.61,
        base + height + y,
        0.51,
        0.46,
        0.96,
      );
    }
  }
}

export function spans(
  side: Side,
  add: (
    x: number,
    y: number,
    z: number,
    yaw: number,
    length: number,
    rise: number,
  ) => void,
) {
  const last = northBridge + 5;
  add(side * galleryGate, 4, -17.04, 0, 3.96, 0);
  add(side * outerAxis, 4, -31, 0, -31 - stairStart, 0);
  add(side * outerAxis, 4, stairStart, 0, stairStart - stairEnd, 5);
  add(side * outerAxis, landing, stairEnd, 0, stairEnd + 49, 0);
  add(side * outerAxis, landing, -61, 0, -61 - last, 0);
  add(
    side * innerAxis,
    landing,
    northThreshold,
    0,
    northThreshold - northBridge - halfWidth,
    0,
  );
  add(
    side * (innerAxis + halfWidth),
    landing,
    northBridge,
    -side * quarterTurn,
    28 - innerAxis - halfWidth,
    0,
  );
}

function corner(d: Details, side: Side) {
  const { m, p } = d;
  m.local(side * innerAxis, landing, northBridge, 0, () => {
    stoneFoot(d, 4, 4, landing);
    m.block(p.wall, 0, 2.82, -2.14, 4.56, 5.66, 0.28);
    m.block(p.wall, -side * 2.14, 2.82, 0, 0.28, 5.66, 4);
    m.block(p.navy, 0, 5.6, 0, 4.69, 0.23, 4.69);
    m.taper(p.roof, 5.71, 8.35, 3.38, 0.14, 4);
    m.taper(p.gold, 8.32, 8.82, 0.1, 0.04, 6);
    m.local(0, 1.39, -2.29, Math.PI, () => d.lancet(1.29, 3.28, 1));
    m.local(0, 1.39, -2, 0, () => d.lancet(1.29, 3.28, 1));
    m.local(-side * 2, 1.39, 0, side * quarterTurn, () =>
      d.lancet(1.29, 3.28, 1),
    );
  });
}

export function outerWalls(paints: Paints, side: Side) {
  const m = new Mason();
  const d = new Details(m, paints);
  for (const room of mainRooms) {
    if (room.side === side) {
      m.local(room.x, room.y, room.z, 0, () => roomShell(d, room));
    }
  }
  spans(side, (x, y, z, angle, length, rise) =>
    m.local(x, y, z, angle, () =>
      roofedPass(d, length, y, rise, z === -61 ? side : undefined),
    ),
  );
  corner(d, side);
  return m.finish("Боковые корпуса");
}
