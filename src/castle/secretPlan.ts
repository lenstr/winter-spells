import type { Point } from "../land";
import type { Side } from "./wingPlan";

// One hidden bay in each corridor between the second-floor workshops.
export const bannerZ = -66.98;
export const bayCentre = 40;
export const plinth = 42.6;
export const doorWidth = 3.24;
export const secretName = (side: number) =>
  side < 0 ? "Снежная мастерская" : "Зал солнечных зеркал";

export function flagApproach(side: Side) {
  return { x: 33 * side, y: 9, z: bannerZ, angle: (-side * Math.PI) / 2 };
}

export function inBay(p: Point) {
  const x = Math.abs(p.x);
  return x >= 35 && x < 44.6 && Math.abs(p.z - bannerZ) < 4.5;
}

export function bayClearance(p: Point, lens: boolean) {
  const x = Math.abs(p.x);
  const z = Math.abs(p.z - bannerZ);
  const pad = lens ? 0.3 : 0.55;
  if (x < 34.35 || x > 44.6 || z > 4.5) {
    return;
  }
  if (x < 35.4 + pad) {
    return z < doorWidth / 2 - pad;
  }
  return (
    x < 44.5 - pad &&
    z < 4.42 - pad &&
    (lens || Math.hypot(x - plinth, z) > 1.16)
  );
}

export class SecretDoors {
  readonly west = { open: false, lift: 0 };
  readonly east = { open: false, lift: 0 };

  wing(x: number) {
    return x < 0 ? this.west : this.east;
  }

  update(dt: number) {
    for (const door of [this.west, this.east]) {
      if (door.open) {
        door.lift = Math.min(1, door.lift + dt * 1.35);
      }
    }
  }

  reset() {
    for (const door of [this.west, this.east]) {
      door.open = false;
      door.lift = 0;
    }
  }

  flag(p: Point) {
    return (
      !this.wing(p.x).open &&
      Math.abs(p.z - bannerZ) < 2.45 &&
      Math.abs(Math.abs(p.x) - 34) < 3
    );
  }

  blocked(p: Point) {
    return (
      Math.abs(Math.abs(p.x) - 35) < 0.67 &&
      Math.abs(p.z - bannerZ) < 2.8 &&
      this.wing(p.x).lift < 0.68
    );
  }
}

export function exitBay(side: Side, from: Point) {
  // Sidestep the pedestal before crossing to the central axis.
  const path = [];
  if (Math.abs(from.x) > plinth - 1.23) {
    const z = bannerZ + (from.z > bannerZ ? 1 : -1) * 2.1;
    path.push({ x: from.x, y: 9, z }, { x: bayCentre * side, y: 9, z });
  }
  path.push(
    { x: Math.min(bayCentre, Math.abs(from.x)) * side, y: 9, z: bannerZ },
    flagApproach(side),
  );
  return path;
}
