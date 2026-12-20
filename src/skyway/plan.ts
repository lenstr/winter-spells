import { MathUtils } from "three";
import { distance, flightHalfWidth, flightLimit, type Point } from "../land";
import { townX, towns } from "../rail/journey";
import { passWidth } from "./country";
import { countryLane, gates } from "./road";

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

// The mouth of the pass overlaps the castle flight area. Treat only
// the walkable cut in the ridge as countryside on this side of the pass.
const neckZ = 100;
const farEast = townX(1) + 92;
export function inPass(p: Point) {
  return (
    p.x > flightHalfWidth(p.z) ||
    (p.x > gates.castle.x && Math.abs(p.z - gates.castle.z) <= passWidth)
  );
}

export function overCountry(p: Point) {
  return countryLane(p.x) && inPass(p);
}

export function moveInSky(
  p: Point,
  dx: number,
  dz: number,
  localOnly: boolean,
) {
  // Keep the entire valley open, including the approaches to the railway.
  // Only constrain Z once the rider has actually left it to the east.
  const x = p.x + dx;
  const z = MathUtils.clamp(p.z + dz, flightLimit.north, flightLimit.south);
  const reach = flightHalfWidth(z);
  if (localOnly || x <= reach || (z > neckZ && !inPass(p))) {
    p.x = MathUtils.clamp(x, -reach, reach);
    p.z = z;
  } else {
    p.x = Math.min(x, farEast);
    const extra = MathUtils.smoothstep(p.x, flightLimit.east, 190);
    p.z = MathUtils.clamp(
      p.z + dz,
      flightLimit.north - 42 * extra,
      neckZ + 20 * extra,
    );
  }
}

export function nextBeacon(from: Point, goal: Point): Point {
  // A direct line from the southern meadow would push the rider into
  // the viaduct portal. Bend round it on the courtyard side.
  if (from.z > neckZ && !inPass(from) && inPass(goal)) {
    return { x: 48, z: 33 };
  }
  if (inPass(from) && goal.z > neckZ && !inPass(goal)) {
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
  // Trees and mill sails in the fields top out at 32 m. Manual flight can
  // skim closer to the farms while the map route still cruises at 56 m.
  const fields = MathUtils.lerp(53, 36, MathUtils.smoothstep(x, 199, 278));
  const nearest = nearestStop({ x, z });
  if (nearest === "home") {
    return fields * ridge;
  }
  const centre = { x: townX(nearest), z: 0 };
  const gap = distance({ x, z }, centre);
  const outskirts = MathUtils.lerp(28, 53, MathUtils.smoothstep(gap, 33, 94));
  return MathUtils.lerp(outskirts, fields, MathUtils.smoothstep(gap, 94, 174));
}

export function flightName(p: Point) {
  for (const stop of [0, 1] as const) {
    if (Math.abs(p.x - townX(stop)) < 87) {
      return stop === 0 ? "Над Цветогорьем" : "Над Лунной Гаванью";
    }
  }
  return "Горный перевал";
}
