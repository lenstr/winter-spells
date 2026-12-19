import { vec } from "../src/art";
import { elevation } from "../src/estate/layout";
import {
  distance,
  flightLimit,
  sites,
  southMeadow,
  trackOffset,
} from "../src/land";
import { loadSave } from "../src/rules";
import { createWorld } from "../src/world";

async function fly() {
  const { traveler, view, update } = await createWorld(
    document.querySelector("canvas")!,
    loadSave(null),
  );
  const { pos, flight, keys } = traveler;
  const previous = pos.clone();
  const dt = 1 / 30;
  let flights = 0;
  let walks = 0;
  let farthest = 0;
  let minAltitude = Infinity;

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
    farthest = Math.max(farthest, after);
  }

  function until(done: () => boolean) {
    for (let frame = 0; frame < 38 / dt; frame++) {
      if (done()) {
        return;
      }
      tick();
    }
    throw new Error("Маршрут прервался в точке " + pos.toArray());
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
    if (turn < 0) {
      // Regression: a low reverse view from the west edge put the long
      // portrait camera arm inside the ridge at x = -93, z = 149.
      until(() => pos.z >= 148);
      traveler.orbit(659, -180);
      tick();
      traveler.orbit(-659, 180);
    }
    until(() => pos.z === flightLimit.south);
    if (Math.abs(pos.x) < 65 && turn !== 0) {
      throw new Error("Иней не долетел до края долины");
    }
    traveler.resetInputs();
    const target = pos.clone();
    traveler.takeOff(); // Same landing command as B.
    if (!flight.landing) {
      throw new Error("Не началась посадка");
    }
    until(() => !flight.active && !flight.dismounting);
    if (!traveler.openSky || pos.y !== 0 || distance(pos, target) > 2) {
      throw new Error("Посадка вдали от выбранной поляны " + pos.toArray());
    }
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
    traveler.keys.add("KeyG");
    until(() => !flight.active && !flight.dismounting && !traveler.destination);
    if (distance(pos, sites.yard) > 0.1) {
      throw new Error("Не удалось вернуться к замку " + pos.toArray());
    }
  }
  view.draw();
  return { flights, walks, farthest, minAltitude };
}

declare global {
  interface Window {
    railwayFlight: ReturnType<typeof fly>;
  }
}
window.railwayFlight = fly();
