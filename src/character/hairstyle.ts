import { Color } from "three";
import { Parts, tau, type Point } from "./model";

export function hairColours(base: number) {
  const tint = new Color(base);
  const sun = new Color(0xffaa64);
  return {
    base,
    glint: tint.clone().lerp(sun, 0.13).getHex(),
    sheen: tint.clone().lerp(sun, 0.055).getHex(),
    shade: tint.clone().multiplyScalar(0.7).getHex(),
  };
}

// Both rigs use the centre of the face as the local origin. Tapering each
// strand just below the parting lets the front locks overlap the fringe.
export function brushedHair<Slot extends string>(
  parts: Parts<Slot>,
  palette: number | Record<keyof ReturnType<typeof hairColours>, Slot>,
  style: "waves" | "curls" | "short",
  size = 1,
  detailed = false,
) {
  const short = style === "short";
  const turn = short ? -1 : 1;
  const count = detailed ? 18 : 12;
  const curly = style === "curls";
  const { base, glint, sheen, shade } =
    typeof palette === "number" ? hairColours(palette) : palette;
  const parting = turn * 0.066 * size;
  parts.oval(
    [0, 0.139 * size, 0.025],
    [0.307 * size, 0.235 * size, 0.298 * size],
    shade,
    "satin",
    0,
    detailed ? 24 : 14,
  );
  for (let k = 0; k < count; k++) {
    const a = (k * tau) / count;
    const front = Math.max(0, -Math.cos(a));
    const wave = 0.022 * Math.sin(17.6 * k);
    const bend = turn * (0.32 + 0.12 * Math.sin(k * 3.1));
    const width = (curly ? 0.095 : 0.083) * size;
    const lift = short ? 0.051 * Math.max(0, -Math.cos(a - 0.63)) : 0;
    const height = 0.314 + wave + lift + (curly ? 0.031 : 0);
    const swoop = (a: number, r: number, y: number, origin = 0): Point => [
      origin + size * Math.sin(a) * r,
      y * size,
      0.025 + size * Math.cos(a) * r,
    ];
    const curve = [
      swoop(a + bend, 0.02, height - 0.015, parting),
      swoop(a + bend * 0.57, 0.133, height, parting * 0.51),
      swoop(a + bend * 0.21, 0.24, 0.238 + wave + 0.035 * front + lift),
      swoop(a, 0.294 + wave * 0.47, 0.108 + 0.118 * front + lift),
      swoop(a - bend * 0.42, 0.333, -0.02 + 0.167 * front + wave + lift),
    ];
    const widths = [0.022, width * 0.84, width, width * 0.87, 0.003];
    const colour = k % 5 === 2 ? sheen : k % 4 === 3 ? shade : base;
    parts.cord(
      curve,
      widths,
      colour,
      "satin",
      detailed ? 10 : 7,
      detailed ? 17 : 9,
    );
    if (detailed) {
      const streak = curve.map(([x, y, z], i): Point => {
        const elevation = [1.32, 1.15, 0.63, 0.22, 0.112][i];
        const radius = widths[i] * 1.016;
        const outward = Math.cos(elevation) * radius;
        const angle = a + bend * (0.8 - i * 0.28);
        return [
          x + Math.sin(angle) * outward,
          y + Math.sin(elevation) * radius,
          z + Math.cos(angle) * outward,
        ];
      });
      parts.cord(
        streak,
        [0.001, 0.005, 0.007, 0.006, 0.001],
        glint,
        "satin",
        5,
        16,
      );
    }
  }
}

export function blossom<Slot extends string>(
  parts: Parts<Slot>,
  at: Point,
  radius: number,
  colour: number,
  angle: number,
) {
  const [x, y, z] = at;
  for (let i = 0; i < 5; i++) {
    const turn = (i * tau) / 5 + 0.13;
    const r = radius * 0.56;
    parts.oval(
      [
        x - Math.cos(angle) * Math.sin(turn) * r,
        y + Math.cos(turn) * r,
        z + Math.sin(angle) * Math.sin(turn) * r,
      ],
      [radius * 0.39, radius * 0.51, radius * 0.31],
      colour,
      "satin",
      turn,
      9,
    );
  }
  parts.oval(
    [
      x + Math.sin(angle) * radius * 0.19,
      y,
      z + Math.cos(angle) * radius * 0.19,
    ],
    [radius * 0.38, radius * 0.38, radius * 0.38],
    0xffc251,
    "gold",
    0,
    9,
  );
}
