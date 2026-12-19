import * as T from "three";
import type { Season } from "../calendar";
import { villageTrain } from "../estate/viaduct";
import { coach } from "./coach";
import { cruises } from "../harbour/cruise-view";
import { TownPlan } from "./townPlan";
import { streetObstacles } from "./streets";
import { festival, festivalBlocks } from "./balloons";
import { market, marketObstacles } from "./market";
import { garden, gardenObstacles } from "./garden";
import { bake } from "../rooms/workshop";
import type { Excursion } from "./excursion";
import { village } from "./villages";
import { coachX, townX, type Journey } from "./journey";

// Only build each destination on its first visit. All groups share the
// existing renderer, lights, player, wardrobe, pet and season.
export function destinations(scene: T.Scene, service: Journey) {
  let car: ReturnType<typeof coach> | undefined;
  const villages = new Map<number, ReturnType<typeof village>>();
  let visit: ReturnType<typeof flowerTown> | undefined;
  let sail: ReturnType<typeof cruises> | undefined;
  // A route to the coast can cross the market before we can see the town.
  service.plan = new TownPlan([
    ...marketObstacles,
    ...gardenObstacles,
    ...festivalBlocks,
    ...streetObstacles,
  ]);
  function flowerTown(town: ReturnType<typeof village>) {
    const fixed = new T.Group();
    town.root.add(fixed);
    const east = garden(town.root, fixed, town.palette);
    const west = market(town.root, fixed, town.palette);
    const north = festival(town.root, town.palette);
    bake(fixed);
    return (time: number, season: Season, ride: Excursion) => {
      east(time, season);
      west(time, season);
      north(time, ride.balloon);
    };
  }
  function update(
    time: number,
    season: Season,
    pos: T.Vector3,
    ride: Excursion,
  ) {
    if (service.zone === "coach" && !car) {
      car = coach();
      car.root.position.x = coachX;
      scene.add(car.root);
    }
    if (car) {
      car.root.visible = service.zone === "coach";
      if (car.root.visible) {
        car.update(time, service.motion, season);
      }
    }
    // Prepare scenery while the rider is still above the distant hills.
    // The railway and the aerial route share one instance of each town.
    const overhead = [0, 1].find(
      (index) => Math.abs(pos.x - townX(index)) < 270,
    );
    const nearby = service.zone === "village" ? service.town : overhead;
    if (nearby !== undefined && !villages.has(nearby)) {
      const town = village(nearby);
      if (nearby === 0) {
        visit = flowerTown(town);
      } else {
        sail = cruises(town.root, town.palette);
      }
      town.root.position.x = townX(nearby);
      town.root.add(villageTrain());
      scene.add(town.root);
      villages.set(nearby, town);
    }
    for (const [index, town] of villages) {
      town.root.visible = Math.abs(pos.x - townX(index)) < 299;
      if (town.root.visible) {
        town.update(time, season, { x: pos.x - townX(index), z: pos.z });
        if (index === 0) {
          visit?.(time, season, ride);
        } else {
          sail?.(time, ride.cruise);
        }
      }
    }
  }
  return { update };
}
