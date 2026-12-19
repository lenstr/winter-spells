import type { Details } from "./details";

// Face the winter paths on both sides of the raised terrace. The projecting
// buttresses stay inside the same footprint the navigation solver reserves.
function buttress(d: Details, x: number, light: boolean) {
  const { m, p } = d;
  m.local(x, 0, 0, 0, () => {
    m.block(p.shadow, 0, 1.82, 0.192, 0.61, 3.8, 0.72);
    m.block(p.pale, 0, 0.412, 0.344, 0.91, 0.85, 0.92);
    m.block(p.moulding, 0, 0.892, 0.292, 0.94, 0.128, 1.12);
    m.block(p.gold, 0, 2.763, 0.28, 0.735, 0.076, 0.763);
    m.block(p.moulding, 0, 3.026, 0.258, 0.811, 0.363, 0.813);
    m.block(p.pale, 0, 4.239, 0.116, 0.758, 1.26, 0.772);
    m.block(p.moulding, 0, 4.83, 0.112, 0.924, 0.197, 0.83);
    m.block(p.snow, 0, 5.071, 0.101, 0.951, 0.287, 0.861);
    if (light) {
      m.local(0, 5.085, 0.178, 0, () => d.lantern(0.818));
    } else {
      d.panel(p.shade, 0, 2.075, 0.57, 0.611, 1.42);
      d.sparkle(0, 2.11, 0.618, 0.21, true);
    }
  });
}

function rampart(d: Details, length: number, count: number) {
  const { m, p } = d;
  const width = length / count;
  m.block(p.moulding, 0, 3.686, 0.103, length, 0.235, 0.441);
  m.block(p.snow, 0, 3.874, 0.161, length, 0.126, 0.583);
  m.block(p.pale, 0, 0.297, 0.075, length, 0.614, 0.417);
  m.block(p.snow, 0, 0.607, 0.136, length, 0.114, 0.47);
  m.block(p.shadow, 0, 4.362, -0.021, length, 0.92, 0.466);
  m.block(p.pale, 0, 4.76, 0.113, length, 0.162, 0.41);
  m.block(p.snow, 0, 4.934, 0.101, length, 0.174, 0.49);
  for (let i = 0; i <= count; i++) {
    const x = -length * 0.5 + i * width;
    buttress(d, x, i % 2 === 0);
    if (i === count) {
      break;
    }
    m.local(x + width / 2, 0.74, 0.059, 0, () => {
      d.vault(
        p.moulding,
        width - 0.748,
        1.585,
        0.237,
        0.97,
        0.045,
        0.33,
        7,
        true,
      );
      d.vault(p.gold, width - 0.947, 1.442, 0.061, 0.963, 0.027, 0.151, 6);
      if (i % 3 === 1) {
        m.local(0, 2.46, 0.163, 0, () => d.pennant(1.13, 1.9));
      } else {
        m.local(0, 0.196, 0.021, 0, () => d.lancet(0.916, 1.968, 2));
        d.panel(p.glow, 0, 1.223, 0.239, 3.4, 3.43, 0.22);
      }
    });
  }
}

function lowerWindows(d: Details, side: number) {
  const { m, p } = d;
  // The north gallery was previously a flat plinth below the high windows.
  for (let i = 0; i < 5; i++) {
    const x = side * (46.533 - i * 3.518);
    m.local(x, 0, -37.32, 0, () => {
      for (const s of [-1, 1]) {
        m.local(s * 0.534, 2.184, 0, 0, () => d.lancet(0.851, 3.369, 1));
      }
      d.vault(p.moulding, 2.457, 2.782, 0.253, 3.615, 0.044, 0.386, 6);
      m.block(p.wall, 1.57, 3.776, 0.384, 0.644, 7.573, 0.887);
      m.block(p.pale, 1.57, 1.05, 0.443, 0.819, 2.148, 1.14);
      m.block(p.snow, 1.57, 2.126, 0.431, 0.976, 0.16, 1.23);
      m.block(p.snow, 1.57, 7.596, 0.372, 0.839, 0.247, 1);
      m.block(p.moulding, 0, 1.782, 0.253, 3.51, 0.313, 0.467);
      d.sparkle(0, 5.77, 0.087, 0.29, true);
      if (i === 1) {
        m.local(1.57, 7.55, 0.883, 0, () => d.pennant(1.267, 3.88));
      }
    });
  }
}

export function ramparts(d: Details) {
  for (const side of [-1, 1]) {
    d.m.local(side * 44, 0, -20, (side * Math.PI) / 2, () =>
      rampart(d, 14.979, 4),
    );
    d.m.local(side * 40.33, 0, -12.102, 0, () => rampart(d, 6.73, 2));
    d.m.local(side * 39.62, 0, -27.91, Math.PI, () => rampart(d, 7.81, 2));
    lowerWindows(d, side);
  }
}
