import { distance, sites, type pathways, type Point } from "../land";
import { townX, type Journey } from "../rail/journey";
import { approach } from "./approach";
import { countryFree, countryHeight } from "./country";
import type { AirStop } from "./plan";
import { gates, roadAt } from "./road";

const boundaries = [gates.castle, gates.west, gates.east, gates.harbour];

export function square(stop: AirStop) {
  return stop === "home"
    ? sites.yard
    : { x: townX(stop) + 5, z: 4.6, angle: 0 };
}

function lane(from: Point, to: Point) {
  const detour = approach(from, countryFree);
  if (!detour) {
    return [];
  }
  const path = detour.map(({ x, z }) => ({ x, z, y: countryHeight(x, z) }));
  const start = detour.at(-1) ?? from;
  const count = Math.ceil(Math.abs(to.x - start.x) / 2);
  for (let i = 1; i < count; i++) {
    const x = start.x + ((to.x - start.x) * i) / count;
    const { y, z } = roadAt(x);
    path.push({ x, y, z });
  }
  path.push({ ...to, y: 0 });
  return path;
}

// Each leg uses its own collision plan. In particular, gardens in the
// middle town are solid even on a long route from the castle to the sea.
export function hikeRoute(
  from: Point,
  stop: AirStop,
  journey: Journey,
  paths: ReturnType<typeof pathways>,
  valleyGoal: Point = sites.yard,
) {
  const path: Point[] = [];
  const goal = stop === "home" ? valleyGoal : square(stop);
  const last = stop === "home" ? 0 : stop === 0 ? 2 : 4;
  let section = 0;
  if (journey.onRoad) {
    section = from.x <= gates.west.x ? 1 : 3;
  } else if (journey.zone === "village") {
    section = journey.town === 0 ? 2 : 4;
  }
  const direction = section <= last ? 1 : -1;
  let here = from;
  while (true) {
    const target =
      section === last
        ? goal
        : boundaries[direction === 1 ? section : section - 1];
    if (distance(here, target) > 0.001) {
      let part: Point[];
      if (section === 0) {
        part = paths.route(here, target);
      } else if (section === 2 || section === 4) {
        part = journey.streetRoute(section === 2 ? 0 : 1, here, target);
      } else {
        part = lane(here, target);
      }
      const end = part.at(-1);
      if (!end || distance(end, target) > 0.12) {
        return [];
      }
      path.push(...part);
    }
    if (section === last) {
      return path;
    }
    here = target;
    section += direction;
  }
}
