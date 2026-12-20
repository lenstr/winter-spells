import type { Details } from "./details";
import { pitched } from "./roofs";

// The upper walks meet the clock in two short, stepped ranges. Their
// transverse arches spring from the same piers as the arcades below.
export function ramparts(d: Details) {
  const { m, p } = d;
  for (const side of [-1, 1]) {
    m.local(side * 14, 0, -20.49, 0, () => {
      // The archive and the bakery share the end wall of the first room.
      // Their inner stonework remains when the courtyard is out of sight.
      m.block(p.wall, 0, 8.07, -0.19, 17.92, 8.14, 0.38, 0.57, 1.08);
      m.block(p.wall, 0, 8.07, -7, 17.92, 8.14, 0.38, 0.57, 1.08);
      m.block(p.wall, -side * 7.52, 8.07, -3.6, 2.88, 8.14, 6.43, 0.57, 1.08);
      m.block(p.dark, 0, 11.67, -3.6, 18.16, 0.47, 7.57);
      m.block(p.moulding, 0, 12.02, -3.6, 18.3, 0.25, 7.65);
      m.block(p.snow, 0, 12.16, -3.6, 18.38, 0.13, 7.71);
      m.local(-9.18, 12.23, -3.6, -Math.PI / 2, () =>
        pitched(d, 7.42, 18.36, 3.8),
      );
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 3.54;
        m.local(x, 4, 0, 0, () => {
          for (const s of [-1, 1]) {
            m.local(s * 0.61, 4.46, 0.04, 0, () => d.lancet(0.82, 2.13, 1));
            m.local(s * 0.61, 0.77, 0.04, 0, () => d.lancet(0.82, 2.42, 1));
          }
          m.block(p.moulding, 0, 4.12, 0.106, 3.56, 0.21, 0.37);
          d.vault(p.pale, 2.45, 1.53, 0.16, 5.87, 0.02, 0.18, 6, true);
          d.sparkle(0, 6.65, 0.22, 0.216, true);
          m.block(p.shadow, 1.77, 3.88, 0.03, 0.39, 7.76, 0.73, 0.63, 1.08);
          m.block(p.pale, 1.77, 1.33, 0.37, 0.68, 2.66, 0.76);
          m.block(p.moulding, 1.77, 2.69, 0.38, 0.77, 0.2, 0.89);
          m.block(p.snow, 1.77, 2.86, 0.38, 0.78, 0.15, 0.9);
          // Dormer cheeks cut into the pitched roof. The lower edge
          // remains behind the stone cornice from the courtyard.
          m.local(0, 8.22, -0.21, 0, () => {
            m.block(p.pale, 0, 0.66, -0.82, 1.11, 1.35, 1.66);
            d.lancet(0.49, 1.19, 1);
            m.local(0, 1.34, 0.103, 0, () => pitched(d, 1.03, 2.26, 0.89));
          });
        });
      }
    });
    // The stone beneath each covered bridge joins the terrace and
    // the corresponding house, never spanning the clock entrance.
    m.local(side * 15.3, 0, -27.65, 0, () => {
      m.block(p.shadow, 0, 1.93, -2.36, 15.4, 4.04, 4.72, 0.6, 1);
      m.block(p.moulding, 0, 4.04, -2.36, 15.6, 0.26, 4.79);
      for (let i = 0; i <= 3; i++) {
        const x = (i - 1.5) * 4.91;
        m.block(p.wall, x, 7.09, -2.36, 0.69, 5.97, 4.72, 0.76, 1);
        m.block(p.pale, x, 8.64, -2.36, 0.94, 0.28, 4.83);
        if (i < 3) {
          for (const z of [-0.12, -4.58]) {
            m.local(x + 2.455, 8.72, z, 0, () =>
              d.vault(p.pale, 4.24, 2.15, 0.31, 0, 0, 0.35, 7),
            );
          }
        }
      }
      m.block(p.wall, 0, 11.37, -2.36, 15.4, 1.12, 4.72);
      m.local(-7.69, 11.98, -2.36, -Math.PI / 2, () =>
        pitched(d, 4.73, 15.38, 2.46),
      );
    });
  }
}

// Continue the staircase balustrade to the ends of the raised terrace.
// Outside the playable walks the piers turn the corner above the mill lane.
export function terrace(d: Details) {
  const { m, p } = d;
  function bay() {
    m.block(p.wall, 0, 4.51, 0, 0.49, 1.08, 0.56);
    m.block(p.pale, 0, 5.08, 0, 0.66, 0.17, 0.71);
    m.block(p.snow, 0, 5.22, 0, 0.69, 0.14, 0.74);
    m.block(p.wall, 0, 1.82, -0.074, 0.67, 3.81, 0.69, 0.66, 1);
    m.block(p.pale, 0, 0.41, -0.074, 0.87, 0.96, 0.89);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 7; i++) {
      const x = 20.56 + i * 3.31;
      m.local(s * x, 0, -12.12, 0, bay);
      if (i < 7) {
        m.local(s * (x + 1.655), 0, -12.12, 0, () => {
          m.block(p.wall, 0, 4.57, 0, 3.35, 0.86, 0.31);
          d.vault(p.moulding, 2.41, 1.31, 0.24, 1.3, 0.02, 0.17, 4);
          m.local(0, 0.61, 0.043, 0, () => d.lancet(0.99, 1.76, 0));
        });
      }
    }
    for (const z of [-12.12, -27.88]) {
      m.block(p.pale, s * 40.45, 4.49, z, 6.76, 0.96, 0.31);
      m.block(p.moulding, s * 40.45, 5.04, z, 6.76, 0.19, 0.41);
      m.block(p.snow, s * 40.45, 5.2, z, 6.85, 0.13, 0.43);
    }
    m.local(s * 43.74, 0, -20, (s * Math.PI) / 2, () => {
      m.block(p.wall, 0, 4.49, 0, 15.77, 0.96, 0.31);
      m.block(p.moulding, 0, 5.04, 0, 15.77, 0.19, 0.41);
      m.block(p.snow, 0, 5.2, 0, 15.77, 0.13, 0.43);
      for (let i = -2; i <= 2; i++) {
        m.local(i * 3.91, 0, 0, 0, bay);
      }
    });
  }
}
