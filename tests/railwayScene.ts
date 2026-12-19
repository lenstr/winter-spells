import { Mesh, Raycaster } from "three";
import { vec } from "../src/art";
import { firstDayOfSeason, seasons } from "../src/calendar";
import { parkCentre, pools, slides } from "../src/aqua/plan";
import { elevation } from "../src/estate/layout";
import {
  distance,
  flightLimit,
  floorHeight,
  sites,
  southMeadow,
  trackOffset,
} from "../src/land";
import { loadSave } from "../src/rules";
import { townX } from "../src/rail/journey";
import { createWorld } from "../src/world";

async function fly() {
  const save = loadSave(null);
  const { traveler, view, update, syncCalendar } = await createWorld(
    document.querySelector("canvas")!,
    save,
  );
  const { pos, flight, keys } = traveler;
  const previous = pos.clone();
  const dt = 1 / 30;
  let flights = 0;
  let walks = 0;
  let farthest = 0;
  let minAltitude = Infinity;
  const oldSouth = 187;
  let hillLanding = 0;
  let highestFootstep = 0;

  function tick() {
    previous.copy(pos);
    update(dt, null);
    if (!(pos.distanceTo(previous) < 2.5)) {
      throw new Error("Скачок при полёте или посадке " + pos.toArray());
    }
    const before = trackOffset(previous.x, previous.z);
    const after = trackOffset(pos.x, pos.z);
    const outbound = before < 0 && after >= 0;
    const inbound = before >= 0 && after < 0;
    if (outbound || inbound) {
      if (flight.active) {
        flights++;
      } else {
        walks++;
      }
    }
    if (!flight.active && !traveler.free(pos.x, pos.z)) {
      throw new Error("Преграда на маршруте " + pos.toArray());
    }
    const eye = view.camera.position;
    if (eye.z > southMeadow && eye.y < elevation(eye.x, eye.z) + 0.3) {
      throw new Error("Камера под склоном " + eye.toArray());
    }
    if (flight.active) {
      for (const point of [flight.body.position, eye]) {
        if (Math.abs(trackOffset(point.x, point.z)) < 3) {
          minAltitude = Math.min(minAltitude, point.y);
        }
      }
    }
    if (pos.z > southMeadow && elevation(pos.x, pos.z) > pos.y) {
      throw new Error("Герой под землёй " + pos.toArray());
    }
    if (!flight.active && pos.z > oldSouth) {
      const ground = floorHeight(pos.x, pos.z);
      if (Math.abs(ground - pos.y) > 0.001) {
        throw new Error("Ноги не касаются склона " + pos.toArray());
      }
      highestFootstep = Math.max(highestFootstep, pos.y);
    }
    farthest = Math.max(farthest, after);
  }

  function until(done: () => boolean, seconds = 38) {
    for (let frame = 0; frame < seconds / dt; frame++) {
      if (done()) {
        return;
      }
      tick();
    }
    throw new Error("Маршрут прервался в точке " + pos.toArray());
  }

  function landHere() {
    traveler.resetInputs();
    const target = pos.clone();
    traveler.takeOff(); // Same landing command as B.
    if (!flight.landing) {
      throw new Error("Не началась посадка");
    }
    until(() => !flight.active && !flight.dismounting);
    if (!traveler.openSky || distance(pos, target) > 2) {
      throw new Error("Посадка вдали от выбранной поляны " + pos.toArray());
    }
    const mount = flight.body.position;
    if (Math.abs(mount.y - floorHeight(mount.x, mount.z)) > 0.001) {
      throw new Error("Грифон не касается земли " + mount.toArray());
    }
  }

  function followRoute() {
    keys.add("KeyG");
    until(
      () => !flight.active && !flight.dismounting && !traveler.destination,
      54,
    );
    traveler.resetInputs();
  }

  // The stones face the middle of the bridge. Two diagonal runs cross
  // its bends. Hold descent at full speed to exercise automatic lift.
  const { x, z, angle } = sites.stones;
  traveler.reset("yard", vec(x, 0, z), angle);
  keys.add("KeyW");
  keys.add("ShiftLeft");
  until(() => pos.z > 130);
  traveler.resetInputs();
  keys.add("KeyS");
  keys.add("ShiftLeft");
  until(() => pos.z < southMeadow);
  traveler.resetInputs();

  for (const turn of [0, -1.02, 1.02]) {
    traveler.reset("yard", vec(x, 0, z), angle + turn);
    if (!traveler.takeOff()) {
      throw new Error("Не удалось взлететь от Круга камней");
    }
    keys.add("KeyW");
    keys.add("ShiftLeft");
    keys.add("KeyC");
    if (turn === 0) {
      // Land on a hill, away from the flat margins. The dismount puts
      // the rider and the griffin on two different patches of ground.
      until(() => pos.z > oldSouth + 10 && floorHeight(pos.x, pos.z) > 1);
      landHere();
      hillLanding = pos.y;
      const start = pos.z;
      keys.add("KeyW");
      keys.add("ShiftLeft");
      until(() => pos.z > start + 16);
      if (!traveler.takeOff()) {
        throw new Error("Не удалось взлететь со склона " + pos.toArray());
      }
      keys.add("KeyW");
      keys.add("ShiftLeft");
      keys.add("KeyC");
    }
    if (turn < 0) {
      // Regression: a low reverse view from the west edge put the long
      // portrait camera arm inside the ridge at x = -93, z = 149.
      until(() => pos.z >= 148);
      traveler.orbit(659, -180);
      tick();
      traveler.orbit(-659, 180);
    }
    until(() => pos.z === flightLimit.south);
    const corner = turn < 0 ? flightLimit.west : flightLimit.east;
    if (turn !== 0 && Math.abs(pos.x - corner) > 0.01) {
      throw new Error("Иней не долетел до края долины");
    }
    landHere();
    // Return from the western corner on foot. Take off again from the
    // other sites and return by map or manual flight.
    if (turn >= 0) {
      if (!traveler.takeOff()) {
        throw new Error("Иней не смог снова взлететь после посадки");
      }
      until(() => pos.y > 12);
      if (turn > 0) {
        keys.add("KeyS");
        keys.add("ShiftLeft");
        until(() => trackOffset(pos.x, pos.z) < -5);
        traveler.resetInputs();
      }
    }
    traveler.guide("yard");
    followRoute();
    if (distance(pos, sites.yard) > 0.1) {
      throw new Error("Не удалось вернуться к замку " + pos.toArray());
    }
  }
  // Reach the new map pin from the courtyard without ever mounting.
  traveler.guide("meadow");
  followRoute();
  if (distance(pos, sites.meadow) > 0.1 || pos.z <= oldSouth) {
    throw new Error("Не удалось дойти от замка до лугов " + pos.toArray());
  }
  // The park should stay covered when the calendar changes in place.
  // Raycast the actual glass after instancing and geometry batching.
  const park = view.scene.getObjectByName("Аквапарк");
  if (!park) {
    throw new Error("На лугах нет аквапарка");
  }
  const points = pools.map((pool) => vec(pool.x, 1, pool.z));
  for (const slide of slides) {
    points.push(...slide.curve.getSpacedPoints(12));
  }
  const ray = new Raycaster();
  ray.ray.direction.set(0, 1, 0);
  let covered = 0;
  for (const season of seasons) {
    save.day = firstDayOfSeason(season);
    syncCalendar();
    tick();
    park.updateWorldMatrix(true, true);
    const glass: Mesh[] = [];
    park.traverseVisible((node) => {
      if (
        node instanceof Mesh &&
        node.material.name === "Стекло купола" &&
        node.material.visible &&
        node.material.opacity > 0
      ) {
        glass.push(node);
      }
    });
    for (const point of points) {
      ray.ray.origin.copy(point).add(parkCentre);
      if (!ray.intersectObjects(glass, false).length) {
        throw new Error(
          "Нет стекла над точкой " + point.toArray() + " в сезон " + season,
        );
      }
      covered++;
    }
  }
  // The eastern pass is outside the pedestrian map. Keep these steps
  // independent of tick(): they must not inflate the viaduct crossings.
  const { journey } = traveler;
  const cityLandings: number[] = [];

  function flyUntil(done: () => boolean, seconds: number, leg: string) {
    for (let frame = 0; frame < seconds / dt; frame++) {
      if (done()) {
        return;
      }
      update(dt, null);
    }
    throw new Error(leg + " · маршрут прервался в точке " + pos.toArray());
  }

  function manualLeg(targetX: number) {
    const east = pos.x < targetX;
    if (!traveler.takeOff()) {
      throw new Error("Грифон не взлетел в точке " + pos.toArray());
    }
    // Turn with the same mouse gesture used in the game. Do not select
    // a destination or change the player's position between towns.
    const heading = east ? -Math.PI / 2 : Math.PI / 2;
    traveler.orbit((flight.yaw - heading) / 0.0056, 0);
    keys.add("KeyW");
    keys.add("ShiftLeft");
    flyUntil(
      () => (east ? pos.x >= targetX : pos.x <= targetX),
      58,
      east ? "Полёт на восток" : "Полёт на запад",
    );
    if (!flight.active || flight.landing || journey.locked) {
      throw new Error("Потеряно ручное управление над перевалом");
    }
    traveler.resetInputs();
    traveler.takeOff();
    if (!flight.landing) {
      throw new Error("Не началась посадка над " + pos.toArray());
    }
    flyUntil(() => !flight.active && !flight.dismounting, 15, "Посадка");
  }

  function walkInTown(stop: number) {
    if (
      journey.zone !== "village" ||
      journey.town !== stop ||
      Math.abs(pos.x - townX(stop)) > 12 ||
      !journey.legal(pos) ||
      !traveler.openSky
    ) {
      throw new Error("Не удалось приземлиться на площади " + pos.toArray());
    }
    const start = pos.clone();
    keys.add("KeyW");
    flyUntil(() => distance(start, pos) > 2.4, 2, "Прогулка по площади");
    traveler.resetInputs();
    if (!journey.legal(pos) || flight.active || Math.abs(pos.y) > 0.001) {
      throw new Error("После посадки нельзя гулять в городе " + pos.toArray());
    }
    cityLandings.push(stop);
  }

  traveler.reset("yard", vec(3, 0, 25), -Math.PI / 2);
  manualLeg(townX(0) - 5);
  walkInTown(0);
  manualLeg(townX(1) - 5);
  walkInTown(1);
  manualLeg(3);
  if (journey.locked || !traveler.free(pos.x, pos.z) || Math.abs(pos.x) > 12) {
    throw new Error("Не удалось вернуться в долину замка " + pos.toArray());
  }

  const meadow = sites.meadow;
  traveler.reset(
    "yard",
    vec(meadow.x, floorHeight(meadow.x, meadow.z), meadow.z),
    meadow.angle,
  );
  if (!traveler.flyTo(0)) {
    throw new Error("Не удалось взять курс от лугов в Цветогорье");
  }
  flyUntil(() => !flight.active && !flight.dismounting, 56, "Полёт от лугов");
  walkInTown(0);

  // Take the reins before reaching the next town and turn back. Landing
  // should now select the nearest square, not the old destination.
  if (!traveler.flyTo(1)) {
    throw new Error("Не удалось задать курс в Лунную Гавань");
  }
  flyUntil(() => pos.x > townX(0) + 145, 12, "Выход на перевал");
  const takeoverX = pos.x;
  if (flight.voyage !== 1) {
    throw new Error("Курс потерян до перехвата управления");
  }
  keys.add("KeyS");
  flyUntil(() => pos.x < takeoverX - 18, 4, "Перехват управления");
  traveler.resetInputs();
  if (!flight.active || flight.landing || flight.voyage !== undefined) {
    throw new Error("Грифон продолжил полёт по карте");
  }
  traveler.takeOff();
  flyUntil(() => !flight.active && !flight.dismounting, 18, "Обратная посадка");
  walkInTown(0);
  view.draw();
  return {
    covered,
    flights,
    walks,
    farthest,
    minAltitude,
    hillLanding,
    highestFootstep,
    cityLandings,
  };
}

declare global {
  interface Window {
    railwayFlight: ReturnType<typeof fly>;
  }
}
window.railwayFlight = fly();
