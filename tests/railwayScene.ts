import { Color, Group, InstancedMesh, Matrix4, Raycaster } from "three";
import { cube, Scenery, standard, vec } from "../src/art";
import { firstDayOfSeason, seasons } from "../src/calendar";
import {
  paintFloor,
  resolution,
  type FloorPlan,
} from "../src/estate/forestPaint";
import {
  centaurGlades,
  forestGate,
  motherTree,
  trails,
  woodlandTrees,
} from "../src/estate/forestPlan";
import { rivals } from "../src/estate/rivals";
import { sheet } from "../src/canvas";
import { startPainting } from "../src/painting";
import { paintStreet, streetSize, type Street } from "../src/rail/streetPaint";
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
import {
  bake,
  curve,
  cylinder,
  radial,
  ring,
  star,
} from "../src/rooms/workshop";
import { createWorld } from "../src/world";

function checkSpines() {
  const shelf = new Group();
  const books = new Scenery();
  const material = standard(0xffffff, 0.46);
  const red = new Color(0xff0000);
  const blue = new Color(0x0000ff);
  books.put(cube, { material, tint: red }, -1, 0, 0);
  books.put(cube, material, 0, 0, 0);
  books.put(cube, { material, tint: blue }, 1, 0, 0);
  books.bake(shelf);
  const [coloured, plain] = shelf.children;
  if (
    shelf.children.length !== 2 ||
    !(coloured instanceof InstancedMesh) ||
    !(plain instanceof InstancedMesh) ||
    coloured.count !== 2 ||
    !coloured.castShadow ||
    plain.count !== 1 ||
    plain.instanceColor
  ) {
    throw new Error("Перепутаны однотонные и цветные корешки");
  }
  const color = new Color();
  const pose = new Matrix4();
  for (const [i, expected] of [red, blue].entries()) {
    coloured.getMatrixAt(i, pose);
    coloured.getColorAt(i, color);
    if (!color.equals(expected) || pose.elements[12] !== 2 * i - 1) {
      throw new Error("Изменился порядок книг на полке");
    }
  }
}

function checkWorkshop() {
  const street = new Group();
  const amber = radial(0xffcc88, 0.6);
  const blue = radial(0x66ccff, 0.8);
  const shade = radial(0x000000, 0.5, true);
  if (amber === blue || amber.map !== blue.map || amber.map === shade.map) {
    throw new Error("У огней должны совпадать только карты свечения");
  }
  const column = (x: number, height = 3) =>
    cylinder(street, amber, x, 1, 0, 0.3, 0.4, height);
  const first = column(0);
  const other = column(5);
  if (
    first.geometry !== other.geometry ||
    first.geometry === column(8, 3.001).geometry ||
    first.position.x !== 0 ||
    other.position.x !== 5
  ) {
    throw new Error("Перепутаны размеры или положения колонн");
  }
  const arch = (y: number) =>
    curve(
      street,
      blue,
      [
        [0, 0, 0],
        [1, y, 0],
        [2, 0, 0],
      ],
      0.1,
    );
  const sign = star(street, amber, 0, 0, 0, 1);
  const halo = ring(street, amber, 0, 0, 0, 1, 0.03);
  if (
    arch(2).geometry !== arch(2).geometry ||
    arch(2).geometry === arch(1).geometry ||
    sign.geometry !== star(street, blue, 0, 0, 0, 2).geometry ||
    halo.geometry !== ring(street, blue, 0, 0, 0, 1, 0.03, true).geometry
  ) {
    throw new Error("Неверно выбрана форма украшения");
  }
  bake(street);
  if (column(0).geometry === first.geometry) {
    throw new Error("Заготовки остались в памяти после сборки улицы");
  }
}

function painting(plan: FloorPlan | Street) {
  return { plan, job: startPainting(plan) };
}

// Keep requests concurrent, including cancellation. Wait for the whole
// batch before painting references. Drawing the first street on the main
// thread can otherwise flush antialiased strokes in the next worker.
async function checkPaintings(...requests: ReturnType<typeof painting>[]) {
  try {
    const deadline = performance.now() + 8000;
    while (
      requests.some(({ job }) => job?.pending) &&
      performance.now() < deadline
    ) {
      await new Promise(requestAnimationFrame);
    }
    for (const { plan, job } of requests) {
      if (!job?.image) {
        const title = typeof plan === "string" ? plan : "лес";
        throw new Error("Фоновая отрисовка не вернула текстуру, " + title);
      }
      await comparePainting(plan, job.image);
    }
  } finally {
    for (const { job } of requests) {
      job?.dispose();
    }
  }
}

// Walking in gives the worker time to finish. A teleport uses the main
// thread instead. Check the texture before lighting or colour conversion.
async function comparePainting(plan: FloorPlan | Street, image: ImageBitmap) {
  const title = typeof plan === "string" ? plan : "лес";
  const [width, height] =
    typeof plan === "string" ? streetSize[plan] : [resolution, resolution];
  const rendered = sheet(width, height).getContext("2d")!;
  const pen = sheet(width, height).getContext("2d")!;
  rendered.drawImage(image, 0, 0);
  if (typeof plan === "string") {
    for (const _stage of paintStreet(pen, plan)) {
      await new Promise(requestAnimationFrame);
    }
  } else {
    paintFloor(pen, plan);
  }
  const prepared = rendered.getImageData(0, 0, width, height).data;
  const immediate = pen.getImageData(0, 0, width, height).data;
  for (let i = 0; i < prepared.length; i++) {
    // Antialiased edges may round one channel to the adjacent byte
    // when a browser copies the transparent avenue from an ImageBitmap.
    const tolerance = plan === "avenue" && i % 4 !== 3 ? 1 : 0;
    if (Math.abs(prepared[i] - immediate[i]) > tolerance) {
      throw new Error(
        `Изменилась текстура «${title}» в канале ${i}, ${prepared[i]} и ${immediate[i]}`,
      );
    }
  }
}

async function fly() {
  checkSpines();
  checkWorkshop();
  await checkPaintings(
    painting({
      palette: { floor: "#342c40", path: "#836355" },
      woodlandTrees,
      trails,
      motherTree,
    }),
  );
  // The town requests both textures on the same tick. A cancelled
  // request must not steal a result from the next street in the queue.
  const square = painting("port");
  const cancelled = startPainting("market");
  const quay = painting("quay");
  cancelled?.dispose();
  await checkPaintings(square, quay);
  if (!cancelled || cancelled.pending || cancelled.image) {
    throw new Error("Не удалось отменить фоновую отрисовку площади");
  }
  await checkPaintings(painting("market"), painting("avenue"));
  const save = loadSave(null);
  const { traveler, view, update, syncCalendar, neighbours } =
    await createWorld(document.querySelector("canvas")!, save);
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
  const forest = view.scene.getObjectByName(sites.forest.title);
  if (!forest) {
    throw new Error("На лугах нет Запретного леса");
  }
  const { x: treeX, z: treeZ } = motherTree;
  async function captureTrail(
    name: string,
    x: number,
    z: number,
    angle: number,
  ) {
    if (!window.saveForest) {
      return;
    }
    traveler.reset("yard", vec(x, floorHeight(x, z), z), angle);
    for (let i = 0; i < 24; i++) {
      tick();
    }
    view.draw();
    await window.saveForest(
      name,
      document.querySelector("canvas")!.toDataURL("image/jpeg", 0.9),
    );
  }
  const trunk = new Raycaster(
    vec(treeX + 8, floorHeight(treeX, treeZ) + 2, treeZ),
    vec(-1, 0, 0),
    0,
    11,
  );
  // Sample the old gate, central clearing and former tower footing.
  const clearings = [
    { x: 38.44, z: 238.36 },
    { x: 43, z: 262 },
    { x: 43, z: 270.3 },
  ];
  let openClearings = 0;
  let forestSeasons = 0;
  for (const season of seasons) {
    save.day = firstDayOfSeason(season);
    syncCalendar();
    tick();
    const reply = neighbours.nearby(true);
    if (!reply?.name || !reply.text.trim()) {
      throw new Error("Не удалось поговорить на лугах в сезон " + season);
    }
    forest.updateWorldMatrix(true, true);
    if (
      !forest.visible ||
      !trunk.intersectObject(forest, true).length ||
      traveler.free(treeX, treeZ)
    ) {
      throw new Error("В лесу пропало старое дерево в сезон " + season);
    }
    forestSeasons++;
    if (window.saveForest) {
      await captureTrail("meadow-" + season, 0, 236, Math.PI);
      await captureTrail("arch-" + season, 0, 247, Math.PI / 2);
      await captureTrail("viaduct-" + season, 0, 71.5, Math.PI);
      await captureTrail("path-" + season, 1, 152, Math.PI - 0.18);
      await captureTrail("tunnel-" + season, 81, 81, -2.01);
      const { x, z } = sites.meadow;
      traveler.reset("yard", vec(x, floorHeight(x, z), z), sites.meadow.angle);
      tick();
    }
    if (view.scene.getObjectByName("Аквапарк")) {
      throw new Error("На восточном лугу остался купол");
    }
    for (const point of clearings) {
      if (!traveler.free(point.x, point.z)) {
        throw new Error("Преграда на лугу " + JSON.stringify(point));
      }
      openClearings++;
    }
  }

  traveler.guide("forest");
  followRoute();
  if (distance(pos, sites.forest) > 0.1) {
    throw new Error("Не удалось дойти до Запретного леса");
  }
  keys.add("KeyW");
  until(() => pos.x < forestGate.x - 4, 5);
  traveler.resetInputs();

  const residents: string[] = [];
  for (const clearing of centaurGlades) {
    const x = clearing.x;
    const z = clearing.z + 2.92;
    traveler.reset("yard", vec(x, floorHeight(x, z), z), 0);
    for (let i = 0; i < 36; i++) {
      tick();
    }
    const keeper = neighbours.nearby();
    if (
      !keeper ||
      !view.scene.getObjectByName(keeper.name)?.visible ||
      !traveler.free(x, z) ||
      traveler.free(x, clearing.z)
    ) {
      throw new Error("На поляне не встретился кентавр " + pos.toArray());
    }
    residents.push(keeper.name);
    if (keeper.rival !== undefined) {
      const opponent = rivals[keeper.rival.index];
      if (
        keeper.name !== opponent.name ||
        neighbours.nearby(true)?.text !== opponent.warning
      ) {
        throw new Error("Перепутаны вызовы на дуэль у " + keeper.name);
      }
    } else {
      const lines = new Set(
        Array.from({ length: 3 }, () => neighbours.nearby(true)?.text),
      );
      if (
        lines.size !== 3 ||
        lines.has(undefined) ||
        neighbours.nearby()?.text !== keeper.text
      ) {
        throw new Error("У кентавра пропали реплики " + keeper.name);
      }
    }
    if (window.saveForest) {
      view.draw();
      await window.saveForest(
        keeper.name,
        document.querySelector("canvas")!.toDataURL("image/jpeg", 0.9),
      );
    }
  }

  // Walk the whole length of the eastern clearing, then land there too.
  traveler.reset("yard", vec(43, floorHeight(43, 232), 232), Math.PI);
  keys.add("KeyW");
  keys.add("ShiftLeft");
  until(() => pos.z >= 273, 8);
  traveler.resetInputs();
  if (traveler.swimming || !traveler.takeOff()) {
    throw new Error("На восточном лугу нельзя взлететь с земли");
  }
  until(() => pos.y > floorHeight(pos.x, pos.z) + 8);
  landHere();

  // Keep the city flights independent of tick(): they must not inflate
  // the viaduct crossings.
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

  function manualLeg(targetX: number, targetZ = pos.z) {
    const east = pos.x < targetX;
    if (!traveler.takeOff()) {
      throw new Error("Грифон не взлетел в точке " + pos.toArray());
    }
    // Turn with the same mouse gesture used in the game. Do not select
    // a destination or change the player's position between towns.
    const heading = Math.atan2(pos.x - targetX, pos.z - targetZ);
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
    const selected = pos.clone();
    traveler.takeOff();
    if (!flight.landing) {
      throw new Error("Не началась посадка над " + pos.toArray());
    }
    flyUntil(() => !flight.active && !flight.dismounting, 15, "Посадка");
    return selected;
  }

  function checkClearing(selected: typeof pos, maxGap: number) {
    const mount = flight.body.position;
    if (
      !journey.onRoad ||
      !traveler.openSky ||
      distance(mount, selected) > maxGap
    ) {
      throw new Error("Грифон не сел на ближайшей поляне " + pos.toArray());
    }
    if (!traveler.pet.visible || traveler.pet.position.distanceTo(pos) > 2.4) {
      throw new Error("Питомец остался на месте взлёта");
    }
    for (const point of [pos, mount, traveler.pet.position]) {
      const ground = journey.height(point);
      if (
        !journey.legal(point) ||
        ground === undefined ||
        Math.abs(point.y - ground) > 0.001
      ) {
        throw new Error("Небезопасная высадка " + point.toArray());
      }
    }
    if (view.camera.position.y <= pos.y) {
      throw new Error("Камера оказалась в земле " + pos.toArray());
    }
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
  for (const x of [93, 103]) {
    const arch = manualLeg(x, 94);
    if (journey.locked || !traveler.openSky || distance(pos, arch) > 9) {
      throw new Error(
        "У тоннеля выбрана посадка за перевалом " + pos.toArray(),
      );
    }
  }
  checkClearing(manualLeg(110, 20), 0.1);
  traveler.guide("road");
  keys.add("KeyG");
  flyUntil(() => !traveler.destination, 12, "Назад через перевал");
  traveler.resetInputs();
  if (journey.locked || distance(pos, sites.road) > 1) {
    throw new Error("Не удалось вернуться пешком после посадки на перевале");
  }
  checkClearing(manualLeg(244, 25.5), 4);
  checkClearing(manualLeg(369, -37.5), 4);
  // Above the river the rider needs a nearby bank, not the train
  // interior that shares this stretch of the world's X axis.
  checkClearing(manualLeg(600, 11), 24);
  checkClearing(manualLeg(999, -16.5), 4);
  manualLeg(townX(0) - 5);
  walkInTown(0);
  checkClearing(manualLeg(1458, 14.5), 4);
  checkClearing(manualLeg(1570, -14.5), 4);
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

  // Take the reins before reaching the next town and turn back. Land
  // in the fields, then continue on foot with the compass.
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
  const field = pos.clone();
  traveler.takeOff();
  flyUntil(() => !flight.active && !flight.dismounting, 18, "Обратная посадка");
  checkClearing(field, 28);
  if (!traveler.hike(0)) {
    throw new Error("Не найден путь от поляны до Цветогорья");
  }
  keys.add("KeyG");
  flyUntil(() => !traveler.destination, 40, "Пешком после посадки");
  traveler.resetInputs();
  walkInTown(0);

  // B can also request a stop directly while the map route is active.
  if (!traveler.flyTo(1)) {
    throw new Error("Не удалось снова взлететь в Цветогорье");
  }
  flyUntil(() => pos.x > 1460, 18, "У мельницы");
  const mill = pos.clone();
  traveler.takeOff();
  if (flight.voyage !== undefined) {
    throw new Error("Запрос посадки не отменил полёт по карте");
  }
  flyUntil(() => !flight.active && !flight.dismounting, 15, "У мельницы");
  checkClearing(mill, 18);
  const start = pos.clone();
  keys.add("KeyW");
  flyUntil(() => distance(start, pos) > 1, 2, "Прогулка у мельницы");
  traveler.resetInputs();
  if (!journey.legal(pos) || !traveler.takeOff()) {
    throw new Error("Не удалось взлететь с поляны у мельницы");
  }
  flyUntil(() => flight.altitude > 8, 4, "Подъём над полями");
  view.draw();
  return {
    residents,
    openClearings,
    forestSeasons,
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
    saveForest?: (name: string, src: string) => Promise<void>;
    railwayFlight: ReturnType<typeof fly>;
  }
}
window.railwayFlight = fly();
