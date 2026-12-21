import { CatmullRomCurve3, MathUtils, Vector3 } from "three";
import { distance, type Point } from "../land";
import type { merfolk } from "./merfolk";

// Local offsets from each mermaid's home, including her change of depth.
// Lyra stays to the right of the pearl trail, within talking distance of it.
const routes: [number, number, number][][] = [
  [
    [0, 0, 0],
    [-0.38, 0.18, 1.24],
    [0.19, 0.26, 2.26],
    [1.01, 0.04, 1.87],
    [0.96, -0.22, 0.54],
    [0.52, -0.15, -0.32],
  ],
  [
    [0, 0, 0],
    [2.41, 0.34, -1.67],
    [3.18, 0.52, -4.23],
    [0.24, 0.12, -5.36],
    [-2.26, -0.32, -2.54],
    [-3.02, -0.46, 1.45],
    [-1.23, 0.14, 4.52],
    [1.44, 0.47, 3.48],
  ],
  [
    [0, 0, 0],
    [-2.82, -0.41, 2.68],
    [-1.52, -0.32, 4.91],
    [1.73, 0.18, 4.17],
    [2.03, 0.62, 1.85],
    [-1.93, 0.31, -1.92],
    [-2.92, -0.14, -4.74],
    [-0.05, 0.14, -5.24],
    [2.64, 0.45, -2.83],
  ],
];

export function mermaidSwim(
  index: number,
  home: Point,
  puppet: ReturnType<typeof merfolk>,
) {
  const { position, rotation } = puppet.root;
  const path = new CatmullRomCurve3(
    routes[index].map(
      ([x, y, z]) => new Vector3(home.x + x, position.y + y, home.z + z),
    ),
    true,
  );
  const length = path.getLength();
  const speed = [0.95, 1.57, 1.84][index];
  const ahead = new Vector3();
  const motion = { pace: 1, bank: 0, wave: 0 };
  let progress = 0;
  let visiting = false;
  let visitTime = 0;

  return (time: number, dt: number, swimmer: Vector3, speaking: boolean) => {
    const gap = distance(position, swimmer);
    // Let a visitor pause at the edge of conversation range without
    // constantly restarting the greeting or having to chase the speaker.
    visiting = speaking || gap < (visiting ? 4.12 : 3.35);
    visitTime = visiting ? visitTime + dt : 0;
    const greet = visiting && visitTime < 1.8;
    motion.wave = MathUtils.damp(motion.wave, greet ? 1 : 0, 6, dt);
    const cruise = visiting ? 0 : MathUtils.smoothstep(gap, 3.1, 4.5);
    motion.pace = MathUtils.damp(motion.pace, cruise, 5, dt);
    if (!visiting) {
      progress = (progress + (speed * motion.pace * dt) / length) % 1;
      path.getPointAt(progress, position);
    }

    // Look just ahead of a bend. Turn in place to face a visitor and
    // resume at this exact point on the path when they swim away.
    const target = visiting
      ? swimmer
      : path.getPointAt((progress + 0.28 / length) % 1, ahead);
    const angle = Math.atan2(position.x - target.x, position.z - target.z);
    const delta = angle - rotation.y;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    rotation.y += turn * (1 - Math.exp(-7 * dt));
    const bank = visiting ? 0 : MathUtils.clamp(turn, -0.24, 0.24);
    motion.bank = MathUtils.damp(motion.bank, bank, 5, dt);
    puppet.update(time, speaking, motion);
  };
}
