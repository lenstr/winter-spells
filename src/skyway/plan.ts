import { MathUtils } from "three";
import { distance, flightHalfWidth, flightLimit, type Point } from "../land";
import { townX, towns } from "../rail/journey";

export type AirStop = "home" | 0 | 1;

// Both squares have an open landing spot between the fountain, the strings
// of lamps and the platforms. The rider steps off towards the centre.
export function landingSite(stop: AirStop) {
  if (stop === "home") {
    return { x: 3, z: 8, title: "Двор замка" };
  }
  return { x: townX(stop) + 8, z: 4, title: towns[stop] };
}

export function nearestStop(p: Point): AirStop {
  if (p.x < townX(0) / 2) {
    return "home";
  }
  return p.x < (townX(0) + townX(1)) / 2 ? 0 : 1;
}

// The eastern mountain pass opens into the old valley along its entire
// eastern bank, leaving the two railway tunnels outside the flight path.
const passX = flightHalfWidth(0);
const neckZ = 58;
const farEast = townX(1) + 92;
export function inPass(p: Point) {
  return p.x > passX && p.z <= 100;
}
export function moveInSky(
  p: Point,
  dx: number,
  dz: number,
  localOnly: boolean,
) {
  if (!localOnly && (inPass(p) || (p.z <= neckZ && p.x + dx > passX))) {
    p.x = MathUtils.clamp(p.x + dx, -passX, farEast);
    // Widen the corridor beyond the viaduct. The taper lets the
    // griffin cross back into the valley from either side of the pass.
    const extra = MathUtils.smoothstep(p.x, passX, 190);
    p.z = MathUtils.clamp(
      p.z + dz,
      flightLimit.north - 22 * extra,
      neckZ + 42 * extra,
    );
    return;
  }
  p.z = MathUtils.clamp(p.z + dz, flightLimit.north, flightLimit.south);
  const reach = flightHalfWidth(p.z);
  p.x = MathUtils.clamp(p.x + dx, -reach, reach);
}

export function nextBeacon(from: Point, goal: Point): Point {
  // A direct line from the southern meadow would push the rider into
  // the viaduct portal. Bend round it on the courtyard side.
  if (from.z > neckZ && !inPass(from) && goal.x > flightLimit.east) {
    return { x: 48, z: 33 };
  }
  if (inPass(from) && goal.z > neckZ && goal.x <= flightLimit.east) {
    return { x: 48, z: 33 };
  }
  return goal;
}

export function overflightHeight(x: number, z: number) {
  if (x <= 53 || z > 124) {
    return 0;
  }
  const outsidePass =
    MathUtils.smoothstep(z, 70, 124) * (1 - MathUtils.smoothstep(x, 78, 124));
  const ridge = MathUtils.smoothstep(x, 53, 121) * (1 - outsidePass);
  const nearest = nearestStop({ x, z });
  if (nearest === "home") {
    return 53 * ridge;
  }
  const centre = { x: townX(nearest), z: 0 };
  const outskirts = MathUtils.smoothstep(distance({ x, z }, centre), 33, 94);
  return MathUtils.lerp(28, 53, outskirts);
}

export function flightName(p: Point) {
  for (const stop of [0, 1] as const) {
    if (Math.abs(p.x - townX(stop)) < 87) {
      return stop === 0 ? "Над Цветогорьем" : "Над Лунной Гаванью";
    }
  }
  return "Горный перевал";
}
