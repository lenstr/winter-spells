import * as T from "three";
import type { Season } from "../calendar";
import { prepare } from "../preparation";
import type { Warm } from "../warmup";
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
import { village, type Village } from "./villages";
import { coachX, townX, type Journey } from "./journey";

// Only build each destination on its first visit. All groups share the
// existing renderer, lights, player, wardrobe, pet and season.
export function destinations(scene: T.Scene, service: Journey, warm: Warm) {
  const carriage = prepare(coach(), (car) => warm(car.root));
  let car: ReturnType<typeof carriage.finish> | undefined;
  const villages: (Village | undefined)[] = [];
  const pending = [0, 1].map((index) =>
    prepare(build(index), (town) => warm(town.root)),
  );
  let visit:
    ((time: number, season: Season, ride: Excursion) => void) | undefined;
  let sail: ReturnType<typeof cruises> | undefined;
  // A route to the coast can cross the market before we can see the town.
  service.plan = new TownPlan([
    ...marketObstacles,
    ...gardenObstacles,
    ...festivalBlocks,
    ...streetObstacles,
  ]);
  function* flowerTown(town: Village) {
    const fixed = new T.Group();
    town.root.add(fixed);
    const east = yield* garden(town.root, fixed, town.palette);
    yield;
    const west = yield* market(town.root, fixed, town.palette);
    yield;
    const north = yield* festival(town.root, town.palette);
    yield;
    bake(fixed);
    visit = (time, season, ride) => {
      east(time, season);
      west(time, season);
      north(time, ride.balloon);
    };
  }

  function* build(index: number) {
    const town = yield* village(index);
    yield;
    if (index === 0) {
      yield* flowerTown(town);
    } else {
      sail = cruises(town.root, town.palette);
    }
    yield;
    town.root.position.x = townX(index);
    town.root.add(villageTrain());
    return town;
  }

  function approach(index: number, distance: number) {
    const arriving =
      service.zone === "village" ? service.town === index : distance < 270;
    if (arriving) {
      const town = pending[index].finish();
      scene.add(town.root);
      villages[index] = town;
      return;
    }
    // Leave room for staged painting if the worker is late or unavailable.
    const enRoute =
      service.zone === "coach" ? service.to === index : distance < 580;
    if (enRoute) {
      pending[index].advance();
    }
  }

  function update(
    time: number,
    season: Season,
    pos: T.Vector3,
    ride: Excursion,
    darkness: number,
  ) {
    if (!car) {
      if (service.zone === "coach") {
        car = carriage.finish();
        car.root.position.x = coachX;
        scene.add(car.root);
      } else if (service.atStation || service.doorOpen) {
        carriage.advance();
      }
    }
    if (car) {
      car.root.visible = service.zone === "coach";
      if (car.root.visible) {
        car.update(time, service.motion, season, darkness);
      }
    }
    // Prepare scenery while the rider is still above the distant hills.
    // The railway and the aerial route share one instance of each town.
    for (let index = 0; index < pending.length; index++) {
      const distance = Math.abs(pos.x - townX(index));
      if (!villages[index]) {
        approach(index, distance);
      }
      const town = villages[index];
      if (!town) {
        continue;
      }
      town.root.visible = distance < 299;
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
