import type { Point } from "./land";

export const millCentre = { x: 53, z: -25 };
export const millWall = 3.17;

// Distance to the nearest face of the octagonal tower, measured from its centre.
function wallDistance(dx: number, dz: number) {
  const x = Math.abs(dx);
  const z = Math.abs(dz);
  return Math.max(x, z, (x + z) * Math.SQRT1_2);
}

export function inMill({ x, z }: Point) {
  return wallDistance(x - millCentre.x, z - millCentre.z) <= millWall + 0.2;
}

export function millDoor({ x, z }: Point) {
  const dz = z - millCentre.z;
  return Math.abs(x - millCentre.x) < 1.14 && dz > 2.37 && dz < 4.88;
}

export function canWalkMill(x: number, z: number) {
  const dx = Math.abs(x - millCentre.x);
  const dz = z - millCentre.z;
  if (dx > 4 || Math.abs(dz) > 4) {
    return true;
  }
  if (dz > 2.2 && dx < 0.81) {
    return true;
  }
  const d = wallDistance(dx, dz);
  if (d >= millWall + 0.71) {
    return true;
  }
  // The stones and grain bins line the back of the room.
  const rearLimit = dx < 0.81 ? -0.55 : dx < 1.58 ? -0.16 : 0.76;
  return d < 2.49 && dz > rearLimit;
}

export function millCameraBlocked({ x, y, z }: Point & { y: number }) {
  const dx = Math.abs(x - millCentre.x);
  const dz = z - millCentre.z;
  if (dz > 2.57 && dx < 0.88) {
    return y > 2.77 || y < 0.31;
  }
  // Looking back towards the door, let the lens pass above the stones.
  const overStones = dx < 0.68 && y > 1.67;
  const rearLimit = overStones ? -2.02 : -1.1;
  return y < 1.34 || y > 4.03 || wallDistance(dx, dz) > 2.74 || dz < rearLimit;
}
