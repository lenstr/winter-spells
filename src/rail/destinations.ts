import * as T from "three";
import type { Season } from "../calendar";
import { villageTrain } from "../estate/viaduct";
import { coach } from "./coach";
import { TownPlan } from "./townPlan";
import { streetObstacles } from "./streets";
import { festival, festivalBlocks } from "./balloons";
import { market, marketObstacles } from "./market";
import { garden, gardenObstacles } from "./garden";
import { bake } from "../rooms/workshop";
import type { Excursion } from "../aqua/play";
import { village } from "./villages";
import { coachX, townX, type Journey } from "./journey";

// Only build each destination on its first visit. All groups share the
// existing renderer, lights, player, wardrobe, pet and season.
export function destinations(scene: T.Scene, service: Journey) {
  let car: ReturnType<typeof coach> | undefined;
  const villages = new Map<number, ReturnType<typeof village>>();
  let visit: ReturnType<typeof flowerTown> | undefined;
  function flowerTown(town: ReturnType<typeof village>) {
    const fixed = new T.Group();
    town.root.add(fixed);
    const east = garden(town.root, fixed, town.palette);
    const west = market(town.root, fixed, town.palette);
    const north = festival(town.root, town.palette);
    bake(fixed);
    service.plan = new TownPlan([
      ...marketObstacles,
      ...gardenObstacles,
      ...festivalBlocks,
      ...streetObstacles,
    ]);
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
    if (service.zone === "village" && !villages.has(service.town)) {
      const town = village(service.town);
      if (service.inFlowerTown) {
        visit = flowerTown(town);
      }
      town.root.position.x = townX(service.town);
      town.root.add(villageTrain());
      scene.add(town.root);
      villages.set(service.town, town);
    }
    for (const [index, town] of villages) {
      town.root.visible = service.zone === "village" && service.town === index;
      if (town.root.visible) {
        town.update(time, season, { x: pos.x - townX(index), z: pos.z });
        if (index === 0) {
          visit?.(time, season, ride);
        }
      }
    }
  }
  return { update };
}
