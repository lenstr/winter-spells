import { northDoor, subjects } from "../academic/plan";
import { chambers } from "../land";
import { secretDoors } from "../quarters";
import type { Details } from "./details";
import { cupola, pitched } from "./roofs";
import { spireRoof } from "./spires";
import { circle, paint, type Surface } from "./stonework";
import { innerAxis } from "./wingPlan";

const junctionHalfWidth = 2.45;
const tileColours = {
  grove: 0x2d5a5a,
  star: 0x5c4876,
  tide: 0x2a5078,
  wing: 0x71404e,
};

function library(d: Details) {
  const { m, p } = d;
  const { x, z, y } = chambers.hall;
  m.local(x, 0, z, 0, () => {
    const radius = 10.77;
    const distance = radius * Math.cos(Math.PI / 12);
    const bay = radius * 2 * Math.sin(Math.PI / 12);
    m.taper(
      p.shadow,
      -0.36,
      y - 0.09,
      radius + 0.15,
      radius,
      12,
      0.61,
      1,
      true,
    );
    for (let i = 0; i < 12; i++) {
      const angle = (i * circle) / 12;
      const through =
        i === 0 ||
        i === 6 ||
        secretDoors.some(({ section }) => section === (6 - i + 12) % 12);
      m.local(
        distance * Math.sin(angle),
        0,
        distance * Math.cos(angle),
        angle,
        () => {
          if (!through) {
            m.block(p.wall, 0, 6.83, -0.05, bay + 0.03, 5.86, 0.1, 0.68, 1);
          }
          m.block(p.pale, 0, 13.16, -0.05, bay + 0.04, 6.84, 0.1, 0.98, 0.79);
          m.block(p.moulding, 0, 10.05, 0.12, bay + 0.08, 0.27, 0.42);
          m.block(p.dark, 0, 15.95, 0.05, bay + 0.18, 0.24, 0.37);
          for (const sign of [-1, 1]) {
            m.local(sign * 0.79, 10.73, 0.037, 0, () =>
              d.lancet(1.09, 3.54, 1),
            );
          }
          d.vault(p.moulding, 3.11, 2.13, 0.21, 13.1, 0.04, 0.31, 6);
          d.sparkle(0, 14.22, 0.28, 0.382, true);
          m.block(p.wall, bay / 2, 13.16, 0, 0.47, 6.84, 0.71);
        },
      );
    }
    m.taper(p.moulding, 16.29, 16.55, radius, radius + 0.62, 12);
    m.taper(p.gold, 16.55, 16.68, radius + 0.61, radius + 0.61, 12);
    m.taper(p.snow, 16.68, 16.79, radius + 0.67, radius + 0.65, 12);
    // A twelve-sided lantern caps the book hall. The ribs run all
    // the way from its base down to the twelve actual window bays.
    m.taper(p.roof, 16.73, 18.16, 11.57, 9.43, 12, 0.79, 1);
    m.taper(p.roof, 18.16, 25.86, 9.43, 2.65, 12);
    for (let i = 0; i < 12; i++) {
      const angle = ((i + 0.5) * circle) / 12;
      m.local(0, 0, 0, angle, () => {
        m.beam(p.gold, [0, 16.77, 11.62], [0, 18.2, 9.47], 0.136);
        m.beam(p.gold, [0, 18.2, 9.47], [0, 25.94, 2.69], 0.136);

        m.local(0, 16.15, 10.23, 0, () => {
          m.taper(p.pale, 0, 2.72, 0.84, 0.81, 8);
          m.local(0, 0.98, 0.77, 0, () => d.lancet(0.39, 1.33, 1));
          spireRoof(d, 1.05, 2.66, i % 3 === 0 ? 4.6 : 2.73, 8, 0);
        });
      });
    }
    m.taper(p.gold, 25.78, 26.14, 2.91, 2.91, 12);
    m.taper(p.shadow, 25.63, 28.59, 2.71, 2.71, 12);
    for (let i = 0; i < 12; i++) {
      m.local(0, 0, 0, (i * circle) / 12, () => {
        m.local(0, 26.28, 2.625, 0, () => d.lancet(0.78, 1.87, 1));
      });
    }
    m.taper(p.pale, 28.37, 28.64, 2.72, 3.1, 12);
    spireRoof(d, 3.35, 28.61, 7.36, 12, 1, true);
  });
}

function pier(d: Details, height: number) {
  const { m, p } = d;
  m.block(p.wall, 0, height / 2, 0, 0.53, height, 0.93, 0.57, 1);
  m.block(p.pale, 0, 1.34, 0.28, 0.71, 2.86, 0.89, 0.64, 1);
  for (const y of [2.78, height - 0.42]) {
    m.block(p.moulding, 0, y, 0.197, 0.76, 0.29, 1.11);
    m.block(p.snow, 0, y + 0.18, 0.197, 0.77, 0.113, 1.13);
  }
}

// Build the outside from the passage transforms used for the bookcases.
// The three high windows open onto the lounge. The smaller pairs mark
// the two bedroom floors directly behind it.
function residences(d: Details) {
  const { m, p } = d;
  for (const door of secretDoors) {
    const { x, z } = door.world(0, 0);
    // Clip the return of the diagonal ranges where they join the stair hall.
    // These inner bays share masonry with the north passage of the library.
    const sharedSide = z < chambers.hall.z - 1 ? -Math.sign(x) : 0;
    const tiles = paint(
      p.roof.material,
      tileColours[door.house.id],
      p.roof.tile,
    );
    const cloth = paint(
      p.flag.material,
      Number("0x" + door.house.velvet.slice(1)),
    );
    m.local(x, 0, z, -door.angle, () => {
      m.block(p.shadow, 0, 1.8, -8.4, 10.34, 4.14, 20.9, 0.63, 1);
      m.block(p.moulding, 0, 3.83, -8.42, 10.56, 0.32, 20.96);
      for (const side of [-1, 1]) {
        m.local(side * 5.16, 0, 0, (side * Math.PI) / 2, () => {
          const from = side === sharedSide ? 2.92 : -1.905;
          const to = 18.825;
          const centre = (side * (to + from)) / 2;
          const extent = to - from;
          m.block(
            p.wall,
            centre,
            8.14,
            -0.051,
            extent,
            8.46,
            0.115,
            0.72,
            1.04,
          );
          for (const depth of [1.868, 5.25, 8.962]) {
            if (depth < from) {
              continue;
            }
            m.local(side * depth, 7.81, 0.026, 0, () =>
              d.lancet(1.78, 2.956, 1),
            );
          }
          for (const depth of [12.76, 15.06]) {
            for (const sill of [4.96, 9.16]) {
              m.local(side * depth, sill, 0.026, 0, () =>
                d.lancet(1.29, 2.52, 1),
              );
            }
          }
          for (const depth of [0.21, 3.56, 7.03, 10.81, 17.72]) {
            if (depth < from) {
              continue;
            }
            m.local(side * depth, 0, 0, 0, () => pier(d, 12.25));
          }
          m.block(p.moulding, centre, 7.52, 0, extent, 0.2, 0.33);
          m.block(p.dark, side * 8.53, 12.03, 0, 20.65, 0.24, 0.44);
          m.block(p.pale, side * 8.53, 12.29, 0, 20.65, 0.18, 0.5);
        });
      }
      m.block(p.wall, 0, 8.12, -18.815, 10.25, 8.49, 0.15, 0.7, 1);
      m.local(0, 0, -18.904, Math.PI, () => {
        for (const dx of [-3.61, 3.61]) {
          m.local(dx, 0, -0.3, 0, () => pier(d, 12.4));
        }
        m.block(p.moulding, 0, 7.52, 0, 10.54, 0.21, 0.37);
        m.block(p.pale, 0, 12.28, 0, 10.51, 0.2, 0.48);
        m.local(0, 13.36, 0.29, 0, () => d.pennant(2.42, 4.78));
        d.sparkle(0, 14.7, 0.29, 0.65, true);
      });
      // The room ends at the original wall. The short southern return
      // fills the joint with the twelve-sided reading room.
      for (const sign of [-1, 1]) {
        const width = sign === sharedSide ? 1.44 : 3.98;
        m.block(
          p.wall,
          sign * (1.11 + width / 2),
          8.08,
          1.784,
          width,
          8.42,
          0.15,
        );
      }
      m.block(p.wall, 0, 10.17, 1.784, 2.24, 4.24, 0.15);
      m.local(0, 12.4, 1.96, 0, () => pitched(d, 10.41, 21.08, 4.67, 0, tiles));
      m.local(0, 0, -15.36, 0, () => {
        m.taper(p.gold, 16.74, 19.71, 0.091, 0.05, 8);
        m.face(
          cloth,
          [0, 18.39, 0],
          [2.5, 18.14, 0],
          [2.5, 19.3, 0],
          [0, 19.55, 0],
        );
        m.face(
          p.piping,
          [0, 18.39, 0],
          [2.5, 18.14, 0],
          [2.5, 18.23, 0],
          [0, 18.48, 0],
        );
      });
      // One chimney per hearth, offset towards the ridge.
      const flank = -door.layout.stairs;
      m.local(flank * 3.71, 0, -door.layout.hearth, 0, () => {
        m.block(p.wall, 0, 14.8, 0, 0.96, 5.2, 1.38);
        m.block(p.moulding, 0, 17.42, 0, 1.19, 0.38, 1.6);
        m.block(p.snow, 0, 17.68, 0, 1.21, 0.16, 1.64);
        for (const offset of [-0.39, 0.39]) {
          m.local(0, 17.38, offset, 0, () =>
            m.taper(p.iron, 0, 0.99, 0.23, 0.18, 8),
          );
        }
      });
    });
  }
}

function corridor(
  d: Details,
  length: number,
  level: number,
  climb = 0,
  bridgeSide = 0,
  junction?: number,
) {
  const { m, p } = d;
  const top = level + 6.6;
  for (const sign of [-1, 1]) {
    const x = sign * 2.85;
    const passage =
      sign === bridgeSide ? innerAxis - junctionHalfWidth : junction;
    if (passage !== undefined) {
      // The north gallery joins the second-floor landing at a right angle.
      // Keep both the wall and the rib at the foot of the bridge open.
      const near = passage - 2.21;
      const far = passage + 2.21;
      m.face(
        p.wall,
        [x, -0.35, 0],
        [x, -0.35, -length],
        [x, level, -length],
        [x, level, 0],
        length,
        level,
        0.49,
        0.77,
      );
      for (const [a, b] of [
        [0, near],
        [far, length],
      ]) {
        m.face(
          p.wall,
          [x, level, -a],
          [x, level, -b],
          [x, top, -b],
          [x, top, -a],
          b - a,
          top - level,
          0.77,
          0.94,
        );
      }
    } else {
      m.face(
        p.wall,
        [x, -0.35, 0],
        [x, -0.35, -length],
        [x, top + climb, -length],
        [x, top, 0],
        length,
        top,
        0.49,
        0.94,
      );
    }
    m.beam(p.moulding, [x, level, 0], [x, level + climb, -length], 0.32);
    m.beam(p.pale, [x, top - 0.37, 0], [x, top + climb - 0.37, -length], 0.36);
    const bays = Math.round(length / 3.2);
    for (let i = 0; i < bays; i++) {
      const t = (i + 0.5) / bays;
      const post = (i * length) / bays;
      if (passage !== undefined && Math.abs(post - passage) < 2.57) {
        continue;
      }
      m.local(x, 0, -post, (sign * Math.PI) / 2, () =>
        pier(d, top + (climb * i) / bays),
      );
      const behindArch =
        passage !== undefined && Math.abs(t * length - passage) < 3.15;
      if (behindArch || (climb > 0 && i === 1)) {
        continue;
      }
      m.local(
        x,
        level + 1.65 + t * climb,
        -t * length,
        (sign * Math.PI) / 2,
        () => d.lancet(1.38, 3.21, 0),
      );
    }
  }
  m.local(0, top, 0, 0, () => pitched(d, 5.7, length, 2.61, climb));
}

function greenhouse(d: Details, width: number, length: number, glass: Surface) {
  const { m, p } = d;
  pitched(d, width, length, 3.32, 0, glass);
  const half = width / 2 + 0.26;
  for (const side of [-1, 1]) {
    for (let i = 1; i < 5; i++) {
      const x = side * half * (1 - i / 5);
      const y = (3.33 * i) / 5;
      m.beam(p.dark, [x, y, 0], [x, y, -length], 0.089);
    }
    for (const z of [0.09, -length - 0.09]) {
      m.local(side * 0.68, 0.25, z, z > 0 ? 0 : Math.PI, () =>
        d.lancet(0.94, 1.76, 1),
      );
    }
  }
  for (let i = 0; i <= 8; i++) {
    const z = (-i * length) / 8;
    for (const side of [-1, 1]) {
      m.beam(p.gold, [side * half, 0, z], [0, 3.34, z], 0.109);
    }
  }
}

function pavilion(d: Details, width: number, length: number, floor: number) {
  const { m, p } = d;
  const top = floor + 6.61;
  m.block(
    p.shadow,
    0,
    floor / 2 - 0.41,
    0,
    width - 0.18,
    floor + 0.61,
    length - 0.18,
    0.52,
    0.94,
  );
  for (let side = 0; side < 4; side++) {
    const span = side % 2 ? length : width;
    const distance = side % 2 ? width / 2 : length / 2;
    const angle = (side * Math.PI) / 2;
    m.local(
      Math.sin(angle) * distance,
      0,
      Math.cos(angle) * distance,
      angle,
      () => {
        // A three-metre opening in the inner gable meets the classroom door.
        const wall = (
          centre: number,
          width: number,
          base: number,
          cap: number,
        ) => {
          m.block(
            p.wall,
            centre,
            (base + cap) / 2,
            -0.07,
            width,
            cap - base,
            0.14,
            0.54,
            1,
          );
        };
        if (side === 0) {
          const section = span / 2 - 1.6;
          for (const s of [-1, 1]) {
            wall(s * (1.6 + section / 2), section, -0.26, top);
          }
          wall(0, 3.2, -0.26, floor);
          wall(0, 3.2, floor + 4.4, top);
        } else {
          wall(0, span, -0.26, top);
        }
        m.block(p.moulding, 0, floor - 0.22, 0, span + 0.25, 0.34, 0.41);
        m.block(p.dark, 0, top - 0.65, 0, span + 0.19, 0.36, 0.29);
        m.block(p.pale, 0, top - 0.32, 0, span + 0.27, 0.28, 0.44);
        const bay = span / 3;
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * bay;
          m.local(x - bay / 2, 0, 0, 0, () => pier(d, top - 0.07));
          if (side === 0 && i === 1) {
            continue;
          }
          m.local(x, floor + 0.89, 0.051, 0, () => {
            for (const s of [-1, 1]) {
              m.local(s * 0.68, 0, 0, 0, () =>
                d.lancet(1.08, 3.58, side === 0 ? 0 : 1),
              );
            }
            d.vault(p.pale, 2.7, 1.86, 0.171, 2.63, 0, 0.21, 5);
            d.sparkle(0, 3.77, 0.136, 0.311, true);
          });
          m.local(x, 0, 0, 0, () => {
            d.vault(p.shadow, 2.897, 2.32, 0.263, floor - 3.63, 0.061, 0, 5);
            d.vault(p.moulding, 2.97, 2.47, 0.18, floor - 3.63, 0.11, 0.38, 5);
            m.local(0, floor - 5.31, 0.09, 0, () =>
              d.lancet(1.29, 2.79, 0, false),
            );
          });
        }
      },
    );
  }
}

function academy(d: Details) {
  const { m, p } = d;
  const glass = paint(p.glint.material, 0x63b5b3, 1, 0.79);
  for (const [start, end, level, climb, junction] of [
    [0, 4, 4, 0],
    [4, 14, 4, 5],
    [14, 26, 9, 0, 23 - 14],
    [26, 36, 9, 5],
    [36, 42, 14, 0, 39 - 36],
  ]) {
    m.local(0, 0, northDoor - start, 0, () =>
      corridor(d, end - start, level, climb, 0, junction),
    );
  }
  for (const room of subjects) {
    const { side, y, z, index } = room;
    const bearing = (-side * Math.PI) / 2;
    m.local(side * junctionHalfWidth, 0, z, bearing, () =>
      corridor(d, 11.35 - junctionHalfWidth, y, 0, index < 2 ? -side : 0),
    );
    m.local(side * 17, 0, z, bearing, () => {
      const top = y + 6.61;
      pavilion(d, 11.79, 12.64, y);
      if (index === 0) {
        m.local(0, top, 6.32, 0, () => greenhouse(d, 11.79, 12.64, glass));
      } else if (index === 1) {
        m.local(0, top, 6.32, 0, () => pitched(d, 11.79, 12.64, 4.52));
        for (const sign of [-1, 1]) {
          m.local(sign * 4.86, top - 1.6, -4.55, 0, () => {
            m.taper(p.pale, 0, 4.21, 0.81, 0.81, 8);
            spireRoof(d, 1.11, 4.21, 2.98, 8, 0);
          });
        }
      } else {
        const roof = paint(
          p.roof.material,
          index === 2 ? 0x594588 : 0x216582,
          p.roof.tile,
        );
        m.block(p.roof, 0, top - 0.02, 0, 11.92, 0.22, 12.8);
        m.local(0, top + 0.09, 0, 0, () => {
          cupola(d, 5.69, 5.1, roof);
          spireRoof(d, 1.41, 5.12, index === 2 ? 4.81 : 5.72, 8, 1, true);
        });
      }
    });
  }
  m.local(0, 0, northDoor - 48, 0, () => {
    pavilion(d, 12.71, 13.53, 14);
    m.local(0, 20.61, 6.77, 0, () => greenhouse(d, 12.71, 13.55, glass));
  });
}

export function college(d: Details) {
  library(d);
  residences(d);
  academy(d);
}
