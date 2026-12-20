import { Box3 } from "three";
import { vec } from "../src/art";
import { distance, sites } from "../src/land";
import { coachX, townX } from "../src/rail/journey";
import { loadSave } from "../src/rules";
import { farmSites, gates, roadAt } from "../src/skyway/road";
import { travellers } from "../src/skyway/travellers";
import { createWorld } from "../src/world";

type Waypoint = [x: number, picture: string];

async function walk() {
  const canvas = document.querySelector("canvas")!;
  const { traveler, view, update, passers } = await createWorld(
    canvas,
    loadSave(null),
  );
  const unseen = new Set(travellers.map((person) => person.name));
  const { pos, pet, keys, journey } = traveler;
  const { camera, scene } = view;
  const dt = 1 / 30;
  // This is the only reset. In particular, keep the same traveler, camera
  // and companion as we cross each boundary in both directions.
  traveler.reset("yard", vec(64, 0, 20), 0);
  update(dt, null);
  const last = pos.clone();
  const screen = vec();
  const outward: number[] = [];
  const inbound: number[] = [];
  let coachCrossings = 0;
  let maxStep = 0;
  let maxPetGap = 0;
  let walked = 0;

  function fail(message: string): never {
    const point = pos.toArray().map((n) => n.toFixed(2));
    throw new Error(message + " · " + journey.zone + " · " + point.join(", "));
  }

  async function capture(name: string) {
    view.draw();
    const image = canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
    await window.saveFootstep(name, image);
  }

  function checkFarm(farm: (typeof farmSites)[number]) {
    const model = scene.getObjectByName("Ферма · " + farm.x);
    if (!model?.visible || !model.parent?.visible) {
      fail("Не видна ферма " + farm.x);
    }
    if (farm.mill) {
      // The stone towers rise over 20 metres above the pastures.
      model.updateWorldMatrix(true, true);
      if (new Box3().setFromObject(model).max.y < farm.y + 20) {
        fail("На ферме нет мельницы " + farm.x);
      }
    }
    if (Math.abs(pos.z - farm.z) > 4 || Math.abs(pos.y - farm.y) > 0.25) {
      fail("Дорога обходит ферму " + farm.x);
    }
    const visited = pos.x > last.x ? outward : inbound;
    visited.push(farm.x);
  }

  function checkCameraAndPet() {
    const eye = camera.position;
    screen.copy(pos);
    screen.y += 1.05;
    screen.project(camera);
    if (
      !(eye.distanceTo(pos) < 10 && eye.y > pos.y + 0.25) ||
      !(
        Math.abs(screen.x) <= 1 &&
        Math.abs(screen.y) <= 1 &&
        Math.abs(screen.z) <= 1
      )
    ) {
      fail("Камера потеряла героя " + eye.toArray());
    }
    const gap = pet.position.distanceTo(pos);
    if (!pet.visible || !(gap < 6)) {
      fail("Питомец отстал " + pet.position.toArray());
    }
    maxPetGap = Math.max(maxPetGap, gap);
  }

  function crossed(x: number) {
    return (last.x < x && pos.x >= x) || (last.x >= x && pos.x < x);
  }

  function tick() {
    last.copy(pos);
    update(dt, null);
    for (const guest of passers.visible) {
      unseen.delete(guest.name);
    }
    const step = last.distanceTo(pos);
    if (!(step < 1.1)) {
      fail("Скачок с предыдущей позиции " + last.toArray());
    }
    maxStep = Math.max(maxStep, step);
    walked += step;
    if (
      traveler.flight.active ||
      traveler.ride.active ||
      journey.zone === "coach" ||
      journey.atStation
    ) {
      fail("Пешая прогулка прервалась");
    }
    checkCameraAndPet();
    if (
      (pos.x > gates.castle.x && pos.x < gates.west.x) ||
      (pos.x > gates.east.x && pos.x < gates.harbour.x)
    ) {
      const road = roadAt(pos.x);
      if (Math.abs(pos.z - road.z) > 3 || Math.abs(pos.y - road.y) > 0.25) {
        fail("Герой сошёл с дороги у " + JSON.stringify(road));
      }
    }
    if (crossed(coachX)) {
      coachCrossings++;
    }
    for (const farm of farmSites) {
      if (crossed(farm.x)) {
        checkFarm(farm);
      }
    }
  }

  async function leg(done: () => boolean, seconds: number, stops: Waypoint[]) {
    let next = 0;
    const anchor = pos.clone();
    try {
      for (let frame = 1; frame <= seconds / dt; frame++) {
        tick();
        if (next < stops.length && crossed(stops[next][0])) {
          await capture(stops[next][1]);
          next++;
        }
        if (done()) {
          if (next !== stops.length) {
            fail("Пропущена точка маршрута " + stops[next][1]);
          }
          return;
        }
        if (frame % 90 === 0) {
          if (anchor.distanceTo(pos) < 0.5) {
            fail("Герой застрял на пути");
          }
          anchor.copy(pos);
        }
      }
      fail("Не удалось дойти за " + seconds + " с");
    } finally {
      traveler.resetInputs();
    }
  }

  // First follow the pass in person, step off the paving towards the
  // trees and come back without a reset or the map.
  traveler.orbit(Math.PI / 2 / 0.0056, 0);
  keys.add("KeyW");
  keys.add("ShiftLeft");
  await leg(() => pos.x > 119, 12, []);
  await capture("mountain-pass");
  function coastToStop() {
    traveler.resetInputs();
    for (let frame = 0; frame < 18; frame++) {
      update(dt, null);
      checkCameraAndPet();
    }
  }
  coastToStop();
  const start = pos.clone();
  for (const key of ["KeyD", "KeyA"]) {
    keys.add(key);
    for (let frame = 0; frame < 38; frame++) {
      update(dt, null);
      checkCameraAndPet();
      if (!journey.onRoad || !journey.legal(pos)) {
        fail("Нельзя сойти с мостовой на перевале");
      }
    }
    coastToStop();
    if (key === "KeyD" && distance(pos, start) < 4.5) {
      fail("Невидимая стена на обочине перевала");
    }
  }
  if (distance(pos, start) > 0.5) {
    fail("Не удалось вернуться на тропу");
  }
  traveler.orbit(-Math.PI / 2 / 0.0056, 0);
  // Strafe east without a map or camera steering, even on the steep bends.
  keys.add("KeyD");
  keys.add("ShiftLeft");
  await leg(() => journey.inFlowerTown, 300, [
    [228, "first-farm"],
    [246.95, "milk-stall"],
    [coachX, "past-coach"],
    [818, "pastures"],
  ]);
  if (distance(pos, gates.west) > 2) {
    fail("Вход в Цветогорье вдали от западных ворот");
  }
  await capture("flower-town");

  traveler.hike(1);
  keys.add("KeyG");
  const square = { x: townX(1) + 5, z: 4.6 };
  await leg(
    () =>
      journey.zone === "village" && journey.town === 1 && !traveler.destination,
    180,
    [
      [1426, "mill"],
      [1732, "harbour-bridge"],
    ],
  );
  if (distance(pos, square) > 1) {
    fail("Маршрут закончился далеко от площади Лунной Гавани");
  }
  await capture("harbour");

  traveler.hike("home");
  keys.add("KeyG");
  await leg(
    () =>
      !journey.locked && !traveler.destination && distance(pos, sites.yard) < 1,
    420,
    [
      [gates.east.x + 10, "flower-town-return"],
      [1050, "mill-return"],
      [89, "castle-approach"],
    ],
  );
  await capture("home");
  if (unseen.size) {
    fail("На всём пути не встретились " + [...unseen].join(", "));
  }
  return { outward, inbound, coachCrossings, walked, maxStep, maxPetGap };
}

declare global {
  interface Window {
    onFoot: ReturnType<typeof walk>;
    saveFootstep(name: string, image: string): Promise<void>;
  }
}
window.onFoot = walk();
