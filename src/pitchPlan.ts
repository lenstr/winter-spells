import type { Point } from "./land";

// All measurements are in metres. The western entrance is aligned with
// the hoops so holding forward is enough for the first pass.
export const pitch = { x: 51, z: 146, length: 72, width: 40 };
export const pitchEntry = { x: pitch.x - 31, z: pitch.z };
export const laneOffset = 1.23;
export const pitchFork = { x: 2.8, z: 136 };
export const pitchPath = [
  pitchFork,
  { x: 7.5, z: 142.5 },
  { x: 13, z: pitch.z },
  { x: pitch.x - 35, z: pitch.z },
];

export const goals = [-1, 1].flatMap((side) =>
  [-1, 0, 1].map((row) => ({
    x: pitch.x + side * 22,
    y: row === 0 ? 7 : 5,
    z: pitch.z + row * 6.5,
  })),
);

export const stands = [-1, 1].flatMap((end) =>
  [-1, 1].flatMap((side) => [
    ...[3.8, 7.8, 11.8].map((x) => [x * end, 23.7 * side, 3.35, 6.6]),
    [21 * end, 20.8 * side, 3.6, 13.95],
    [32.5 * end, 13.8 * side, 2.4, 10.8],
  ]),
);
export const pitchBlocks = [
  ...stands.map(([x, z, radius, height]) => [
    pitch.x + x,
    pitch.z + z,
    radius,
    height,
    0,
  ]),
  ...goals.map(({ x, y, z }) => [x, z, 0.43, 0.68, 0.19, y - 2.25, 0]),
];

export function pitchRadius(p: Point) {
  return Math.hypot(
    (p.x - pitch.x) / (pitch.length / 2),
    (p.z - pitch.z) / (pitch.width / 2),
  );
}

export function onPitch(p: Point) {
  return Math.abs(p.x - pitch.x) <= pitch.length / 2 && pitchRadius(p) <= 1;
}

// Do not let the griffin descend onto a narrow hoop, even though a
// pedestrian can stand directly under the rim.
export function nearGoal(x: number, z: number) {
  return (
    Math.abs(z - pitch.z) < 11 && Math.abs(Math.abs(x - pitch.x) - 22) < 2.6
  );
}
