import { doorway } from "./academic/doorway";
import { inSchool, northDoor } from "./academic/plan";
import { teachingWing } from "./academic/wing";
import { assembly } from "./assembly";
import { houseById } from "./houses";
import { inMill } from "./mill";
import { paintWithLight } from "./illumination";
import type { LanternTarget } from "./lanterns";
import { owlPost } from "./letter";
import * as T from "three";
import { vec, stoneReady } from "./art";
import { createCastle } from "./castle";
import { createWings } from "./castle/wings";
import { secretStudios } from "./castle/secretStudios";
import { bridgeStart, wingAt, type Workshop } from "./castle/wingPlan";
import { winterPath } from "./frost";
import { createFireworks } from "./fireworks";
import { createWalks } from "./castle/walks";
import { skyline } from "./castle/skyline";
import { createEstate } from "./estate";
import { destinations } from "./rail/destinations";
import { locals } from "./locals";
import { airLandscape } from "./skyway/landscape";
import { canopyShade } from "./estate/forestPlan";
import { enchantedForest } from "./estate/forest";
import { createPeople } from "./people";
import { createFelix } from "./chime/felix";
import { promenade } from "./people/promenade";
import { visitingFriends, hasAmulet } from "./friendship/story";
import { challenges } from "./adventure";
import {
  chambers,
  meadowStart,
  distance,
  inCourtyard,
  inCottage,
  onLake,
  inPassage,
  placeAt,
} from "./land";
import {
  createGrounds,
  setCourtyardSeason,
  setAssemblyGrounds,
} from "./grounds";
import { schoolDate, type Season } from "./calendar";
import { SchoolClock } from "./daylight";
import { setSpruceSeason } from "./estate/spruce";
import { createHall } from "./hall";
import { Quarters } from "./quarters";
import { residences } from "./residences";
import { createRoom } from "./rooms";
import { setRoomSeason } from "./rooms/decor";
import { createView } from "./render";
import { snowfall } from "./snowfall";
import { starGarden, magic, moonPuzzle, spellColors } from "./magic";
import { travelers } from "./navigation";
import type { Place, Room, Save, Trial } from "./rules";

export async function createWorld(
  canvas: HTMLCanvasElement,
  save: Save,
  clock = new SchoolClock(),
) {
  const view = createView(canvas, clock);
  const { scene, camera } = view;
  if (save.economy) {
    view.economy(true);
  }
  await Promise.all([stoneReady, view.skyReady]);
  const garden = starGarden();
  const castle = createCastle();
  const wings = createWings(castle.paints);
  scene.add(wings.root);
  const snow = snowfall();
  const path = winterPath();
  const yard = new T.Group();
  const grounds = createGrounds();
  yard.add(path.flakes, grounds, castle.root, snow.flakes, garden.root);
  const quarters = new Quarters(save);
  const lodging = residences(scene, quarters, save);
  const traveler = travelers(scene, camera, quarters, save.profile);
  const studios = secretStudios(castle.paints, traveler.secrets);
  scene.add(studios.root);
  const effects = magic(scene);
  const post = owlPost(save);
  const walks = createWalks();
  const estate = createEstate(traveler.free, camera.position, traveler.journey);
  const resorts = destinations(scene, traveler.journey, view.warm);
  const flyover = airLandscape(scene, view.warm, traveler.journey);
  const forest = enchantedForest(scene, view.warm);
  const people = createPeople();
  const felix = createFelix(save);
  yard.add(felix.root);
  const passers = promenade(people, traveler.paths);
  const neighbours = locals(scene);
  const welcome = assembly(view, traveler, people, effects, (active) => {
    setAssemblyGrounds(grounds, active);
    garden.root.visible = !active;
  });
  yard.add(welcome.root);
  const house = houseById(save.house);
  if (house) {
    effects.tintWand(house.tint);
  }
  const quests = challenges(save);
  const fireworks = createFireworks();
  const rooms = {
    hall: createHall(),
    bells: createRoom("bells"),
    stars: createRoom("stars"),
  };
  const moon = moonPuzzle();
  rooms.stars.root.add(moon.moon, moon.hoop);
  const roofs = skyline();
  scene.add(
    yard,
    roofs,
    estate.root,
    walks.root,
    post.root,
    fireworks.root,
    people.root,
    quests.root,
  );
  const roomIds = Object.keys(chambers) as Room[];
  for (const id of roomIds) {
    const c = chambers[id];
    const room = rooms[id];
    room.root.position.set(c.x, c.y, c.z);
    room.root.rotation.y = c.angle;
    scene.add(room.root);
  }
  yard.name = "courtyard";
  castle.root.name = "castle";
  estate.root.name = "estate";
  walks.root.name = "walkways";
  post.root.name = "post";
  people.root.name = "people";
  quests.root.name = "trials";
  for (const id of roomIds) {
    rooms[id].root.name = id;
  }
  // Inside the library, the corridor is the only opening onto the estate.
  // Culling is based on the lens (also in the studio), not on the avatar.
  const entrance = new T.Box3(vec(-1.77, 3.8, -28.64), vec(1.77, 8.34, -27.21));
  const centre = new T.Box3(vec(-18.38, -1, -19.35), vec(18.38, 14.1, 19.65));
  // The valley includes both mountain ranges and the train. Leave a margin
  // around the shadow camera (46 × 46 × 65). Both mirrors lie inside campus.
  const valley = new T.Box3(vec(-360, -80, -330), vec(360, 165, 590));
  const campus = new T.Box3(vec(-90, -35, -106), vec(90, 105, 85));
  const outside = [yard, post.root, quests.root];
  const exterior = doorway(
    [...outside, roofs, walks.root, estate.root],
    view.shadowFrustum,
  );
  const libraryView = doorway([rooms.hall.root], view.shadowFrustum);
  view.beforeDraw((frustum, shadowCentre) => {
    const eye = camera.position;
    const library =
      eye.y > 4.05 && eye.y < 15.34 && Math.hypot(eye.x, eye.z + 37.4) < 8.51;
    const opening = frustum.intersectsBox(entrance);
    const residence = !!quarters.inside(eye) || !!quarters.inside(traveler.pos);
    const upstairs =
      place === "hall" && (inSchool(eye) || inSchool(traveler.pos));
    const sidePassage = upstairs && (wingAt(traveler.pos) || wingAt(eye));
    // The upper bridges have open arcades on both sides. Keep the
    // landscape in view through the workshop door as well.
    const arcade =
      sidePassage &&
      (Math.max(eye.z, traveler.pos.z) > -32 ||
        Math.max(Math.abs(eye.x), Math.abs(traveler.pos.x)) > bridgeStart - 12);
    const inside =
      residence || (sidePassage ? !arcade : (upstairs || library) && !opening);
    // The two openings of the clock passage are eight metres apart. Extend
    // their sight lines towards the courtyard, including the photo camera.
    const ahead = Math.max(0, eye.z + 19.35);
    const throughClock =
      opening &&
      eye.z > -29 &&
      Math.abs(eye.x) < 2 + 0.45 * ahead &&
      eye.y < 8.5 + 0.62 * ahead;
    const hallVisible =
      (place === "hall" && !sidePassage) ||
      (traveler.pos.z < -10.6 && Math.abs(traveler.pos.x) < 12) ||
      throughClock;
    const fromHall = place === "hall" && eye.z < -30 && !arcade;
    snow.inSchool.value = upstairs || fromHall;
    exterior(eye, fromHall && !inside ? entrance.min.z : undefined);
    castle.lookOutside(fromHall);
    const throughSouth = eye.z > -26 && place === "yard";
    libraryView(
      eye,
      throughSouth
        ? entrance.max.z
        : upstairs && eye.z < northDoor - 1
          ? northDoor
          : undefined,
    );
    rooms.hall.root.visible = hallVisible;
    if (hallVisible && place !== "hall") {
      rooms.hall.update(time, idle);
    }
    const landing = sidePassage && eye.z < -63 && Math.abs(eye.x) < 26;
    school.showEntrance(
      time,
      (hallVisible || landing) && !residence,
      eye,
      frustum,
    );
    const inTower = Math.abs(eye.x) > 18.4 && Math.abs(eye.z - 1.5) < 9.72;
    for (const group of outside) {
      group.visible = !inside;
    }
    estate.root.visible =
      !inside &&
      (valley.distanceToPoint(shadowCentre) < 90 ||
        frustum.intersectsBox(valley));
    if (estate.root.visible) {
      estate.prepare(time);
    }
    const nearCastle =
      !inside &&
      (campus.distanceToPoint(shadowCentre) < 90 ||
        frustum.intersectsBox(campus));
    castle.root.visible = nearCastle;
    grounds.visible = nearCastle && (!inTower || frustum.intersectsBox(centre));
    roofs.visible = nearCastle;
    walks.root.visible = nearCastle;
    wings.show(eye, time, nearCastle, upstairs, quarters);
    studios.show(eye, time, nearCastle, upstairs, save.souvenirs);
  });
  let atKettle = false;
  const illuminate = paintWithLight(scene, view.mirrors, view.lanterns);
  const school = teachingWing(scene, view.warm, clock);

  // On the way back the towers and the griffin face the camera together.
  // Link their programs separately while the player explores the school.
  function* courtyardReturn() {
    yield* view.warm(traveler.flight.body);
    yield* view.warm(rooms.bells.root);
    yield* view.warm(rooms.stars.root);
  }
  const returning = courtyardReturn();
  let courtyardReady = false;
  const activity = [0, 0, 0, 0, 0];
  const idle = [0, 0, 0, 0, 0];
  let place: Place = "yard";
  let time = 0;
  let target: T.Object3D | undefined;
  let trackUntil = 0;
  let victoryStart = 0;

  let season: Season | undefined;
  function syncCalendar() {
    const next = schoolDate(save.day).season;
    if (season === next) {
      return;
    }
    season = next;
    const winter = next === "winter";
    path.flakes.visible = winter;
    traveler.setSeason(next);
    people.setSeason(next);
    felix.setSeason(next);
    school.setSeason(next);
    setRoomSeason(rooms.bells.root, next);
    setRoomSeason(rooms.stars.root, next);
    snow.setSeason(next);
    view.setSeason(next);
    setCourtyardSeason(grounds, next);
    estate.setSeason(next);
    setSpruceSeason(scene, next);
    scene.traverse((node) => {
      if (!(node instanceof T.Mesh)) {
        return;
      }
      const material = node.material;
      if (material.userData?.snowCover) {
        node.visible = winter;
      }
      if (material.userData?.paving) {
        material.color.setHex(winter ? 0xffffff : 0xb9a39a);
      }
    });
    illuminate(time, winter, clock.darkness);
  }

  // Direct placement is only used at startup and for the cuts of the recorded short.
  function pose(destination: Place) {
    traveler.resetInputs();
    traveler.reset(destination);
    traveler.hero(save.hero);
    effects.clear();
    activity.fill(0);
    target = undefined;
    place = destination;
    victoryStart = time;
    view.setLighting(place, traveler.pos, 1, save.aurora);
  }
  function nearby() {
    if (traveler.flight.active || welcome.active || inCottage(traveler.pos)) {
      return;
    }
    return people.actors.find(
      (actor) => distance(actor.root.position, traveler.pos) < 2.82,
    );
  }
  function getTargets(): T.Object3D[] {
    if (
      traveler.journey.locked ||
      inSchool(traveler.pos) ||
      quarters.inside(traveler.pos)
    ) {
      return [];
    }
    if (quests.mode === "lake") {
      return quests.targets;
    }
    if (place === "yard") {
      return inCourtyard(traveler.pos) ? garden.targets : [];
    }
    if (place === "stars") {
      return [moon.moon];
    }
    return rooms[place].targets;
  }

  function pick(
    clientX: number,
    clientY: number,
    assist: boolean,
    allowLamps: boolean,
  ) {
    let best = Infinity;
    let hit: { index: number; x: number; y: number; size: number } | undefined;
    const projected = vec();
    const radius = place === "bells" ? 1.24 : place === "yard" ? 0.51 : 0.79;
    getTargets().forEach((object, i) => {
      if (
        !object.visible ||
        (place === "hall" && activity[i] > 0) ||
        (place === "yard" && !quests.mode && save.caught.includes(i))
      ) {
        return;
      }
      object.getWorldPosition(projected);
      const distance = projected.distanceTo(camera.position);
      projected.project(camera);
      if (
        projected.z < 0 ||
        projected.z >= 1 ||
        Math.abs(projected.x) > 1 ||
        Math.abs(projected.y) > 1
      ) {
        return;
      }
      const x = ((projected.x + 1) * innerWidth) / 2;
      const y = ((1 - projected.y) * innerHeight) / 2;
      const pixels = Math.hypot(clientX - x, clientY - y);
      const size =
        (radius * innerHeight) /
        (2 * distance * Math.tan((camera.fov * Math.PI) / 360));
      const hitbox = assist
        ? Math.max(innerHeight * 0.245, size)
        : Math.max(28, size);
      if (pixels < hitbox && pixels < best) {
        best = pixels;
        hit = { index: i, x, y, size };
      }
    });
    if (allowLamps) {
      // Aiming right at a lantern wins over an off-centre star. Leave the
      // wider keyboard assist to quest targets when one is in reach.
      const light = view.lanterns.pick(
        camera,
        clientX,
        clientY,
        assist && !hit,
      );
      // When a star is in range, the 18 px touch margin around a distant
      // lamp must not steal a cast from the keyboard or the wand button.
      if (
        light &&
        light.delta < best * best &&
        (!assist || !hit || light.delta < light.size ** 2)
      ) {
        return light;
      }
    }
    return hit;
  }

  function charmLantern(lamp: LanternTarget) {
    traveler.face(lamp.position);
    const spell = view.lanterns.isDark(lamp.key) ? 0 : 1;
    effects.fire(lamp.position, spell, 0.42, 28, () =>
      view.lanterns.toggle(lamp),
    );
  }

  function flash(index: number, fromHero = true) {
    const object = getTargets()[index];
    if (!object) {
      return;
    }
    const center = object.getWorldPosition(vec());
    const spell =
      quests.mode === "lake" || place === "stars"
        ? 1
        : place === "bells"
          ? [1, 0, 2][index]
          : 0;
    if (fromHero) {
      traveler.face(center);
      effects.fire(center, spell, 0.51, place === "yard" ? 66 : 43);
      target = object;
      trackUntil = time + 0.41;
    }
    if (!fromHero) {
      effects.burst(center, spellColors[spell], 43, 1.08, 1.02);
    }
    if (place !== "hall" && place !== "yard") {
      activity[index] = 1;
    }
  }
  function catchLight(x?: number, y?: number) {
    const hit = school.play?.catchLight(traveler.pos, camera, x, y);
    if (!hit) {
      return;
    }
    if (hit.restart || !hit.at) {
      return 0;
    }
    traveler.face(hit.at);
    effects.fire(hit.at, (hit.count ?? 0) % 3, 0.34, 77);
    effects.burst(hit.at, 0xffd972, 38, 0.79, 0.56);
    if (hit.count === 5) {
      celebrate();
    }
    return hit.count;
  }
  function enchant(at: T.Vector3) {
    traveler.face(at);
    effects.fire(at, 1, 0.55, 130);
  }
  function animateRoom(feature: Workshop) {
    wings.activate(feature);
    const { x, y, z } = feature.focus;
    enchant(vec(x, y, z));
  }
  function miss(x: number, y: number) {
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight),
      camera,
    );
    const end = ray.ray.at(11, vec());
    const ground = new T.Plane(vec(0, 1, 0), -traveler.pos.y);
    const point = ray.ray.intersectPlane(ground, vec());
    if (point && point.distanceTo(camera.position) < 11) {
      end.copy(point);
    }
    traveler.face(end);
    effects.fire(end, place === "stars" ? 1 : 0, 0.38, 27);
    target = undefined;
  }
  let conversation: { id: string; yaw: number; root: T.Group } | undefined;
  const previousCamera = new T.PerspectiveCamera();
  let speaking = 0;
  let replyAt = 0;

  // A passer can be beside a wall or a tree. Frame the shot from the
  // player's side, trying a few nearby angles if the lens would clip.
  function portraitAngle(root: T.Group) {
    const feet = root.position;
    const toward = Math.atan2(feet.x - traveler.pos.x, feet.z - traveler.pos.z);
    const probe = vec();
    for (const turn of [0, 0.46, -0.46, 1, -1, 1.65, -1.65, Math.PI]) {
      const yaw = toward + turn;
      let clear = true;
      for (let d = 0.36; d <= 3; d += 0.18) {
        probe.set(
          feet.x - Math.sin(yaw) * d * root.scale.x,
          feet.y + root.scale.x * 1.48,
          feet.z - Math.cos(yaw) * d * root.scale.x,
        );
        if (traveler.cameraBlocked(probe)) {
          clear = false;
          break;
        }
      }
      if (clear) {
        return yaw;
      }
    }
    return toward;
  }

  function animateWalks(dt: number, canGreet = false) {
    if (welcome.active) {
      return;
    }
    passers.update(
      time,
      dt,
      traveler.pos,
      season ?? "autumn",
      traveler.cameraBlocked,
      canGreet,
      conversation,
      speaking - replyAt,
      visitingFriends(save),
      hasAmulet(save),
      save.reunited,
    );
  }

  function speaker(id: string) {
    if (id === felix.id) {
      return felix;
    }
    return (
      people.actors.find((person) => person.id === id) ??
      passers.visible.find((person) => person.id === id)
    );
  }

  function chat(id: string) {
    traveler.water.endTalk();
    const who = speaker(id);
    if (who && !conversation) {
      previousCamera.copy(camera, false);
      speaking = 0;
      replyAt = 0;
      conversation = {
        id,
        root: who.root,
        yaw: "yaw" in who ? who.yaw : portraitAngle(who.root),
      };
      traveler.showParty(false);
      effects.showWand(false);
    } else if (!who && conversation) {
      camera.position.copy(previousCamera.position);
      camera.quaternion.copy(previousCamera.quaternion);
      camera.zoom = previousCamera.zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      conversation = undefined;
      // Rebuild the interaction list before a second press of F can reach
      // a different character standing next to the one we just spoke to.
      animateWalks(0, true);
      traveler.showParty(true);
      effects.showWand(true);
      view.focus(0);
      view.setLighting(place, traveler.pos, 1, save.aurora);
    }
  }

  // The hero and trial clock stay still during a conversation. Use the same
  // simulated time for the set and actors so no one jumps ahead at the cut.
  function converse(dt: number) {
    if (traveler.water.talking) {
      time += dt;
      traveler.water.converse(time, dt);
      return;
    }
    if (!conversation) {
      return;
    }
    const { root, yaw, id } = conversation;
    speaking += dt;
    time += dt;
    const framing = T.MathUtils.smootherstep(speaking, 0, 0.44);
    const scale = root.scale.x;
    const centre = root.position;
    const portrait = camera.aspect < 0.92;
    const distance = scale * (2.85 - 0.18 * framing);
    const drift = 0.16 * Math.sin(0.39 * speaking + 0.58);
    const angle = yaw + drift;
    const eye = scale * 1.48;
    const height = portrait ? 3.16 : 2.28;
    const offset = height * scale * (portrait ? 0.192 : 0.158);
    const depth = distance - 0.14 * scale;
    const zoom =
      (2 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) * depth) /
      (height * scale);
    camera.zoom = T.MathUtils.lerp(previousCamera.zoom, zoom, framing);
    camera.position.set(
      centre.x - distance * Math.sin(angle),
      centre.y + eye + 0.025,
      centre.z - distance * Math.cos(angle),
    );
    camera.lookAt(centre.x, centre.y + eye - offset, centre.z);
    camera.position.lerp(previousCamera.position, 1 - framing);
    camera.quaternion.slerp(previousCamera.quaternion, 1 - framing);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    people.update(time, traveler.pos, id, speaking);
    felix.update(time, traveler.pos, id === felix.id ? speaking - replyAt : -1);
    animateWalks(dt);
    illuminate(time, season === "winter", clock.darkness);
    snow.update(time, traveler.pos);
    estate.update(time, dt, traveler.pos);
    if (traveler.journey.onRoad) {
      flyover(traveler.pos, season ?? "autumn", time, false);
    }
    walks.update(time);
    if (place !== "yard") {
      rooms[place].update(time, idle);
    }
    view.focus(depth, 0.83 * framing);
  }

  function crafting(active: boolean) {
    atKettle = active;
    traveler.showParty(!active);
    effects.showWand(!active);
    effects.clear();
  }
  function infuse(colour: number) {
    const target = estate.hearth.liquid.getWorldPosition(vec());
    estate.hearth.stir(colour);
    effects.burst(target, colour, 106, 0.87, 1.12);
  }
  function celebrate() {
    const center = traveler.pos.clone().add(vec(0, 2, 0));
    for (let i = 0; i < 3; i++) {
      effects.burst(center, spellColors[i], 94, 2.24, 2.44);
    }
  }
  function update(dt: number, trial: Trial | null) {
    time += dt;
    illuminate(time, season === "winter", clock.darkness);
    const holding = !!trial?.lifted;
    const footfall =
      !welcome.active && traveler.walkFrame(time, dt, holding, quests.goal);
    const { pos, flight } = traveler;
    if (atKettle) {
      const landscape = camera.aspect > 1.18;
      camera.position.set(-22.08, 2.24, 42);
      camera.lookAt(
        -25.78,
        landscape ? 1.39 : 0.72,
        landscape ? 42 - Math.min(1.69, camera.aspect * 0.94) : 42,
      );
      camera.updateMatrixWorld();
    }
    quarters.update(dt, pos);
    traveler.secrets.update(dt);
    const inResidence = quarters.inside(pos);
    const academic = !flight.active && inSchool(pos);
    const next = flight.active
      ? "yard"
      : inResidence || academic
        ? "hall"
        : placeAt(pos);
    if (place !== next) {
      activity.fill(0);
      if (next === "yard") {
        victoryStart = time;
      }
      place = next;
    }
    const event = quests.tick(time, dt, pos, camera);
    if (event === "gate") {
      flight.accelerate();
    }
    const zoom = 1 - (flight.active ? flight.velocity * 0.105 : 0);
    if (Math.abs(camera.zoom - zoom) > 0.0001) {
      camera.zoom = T.MathUtils.damp(camera.zoom, zoom, 5, dt);
      camera.updateProjectionMatrix();
    }
    people.update(time, pos);
    if (welcome.active) {
      felix.root.visible = false;
    } else {
      felix.update(time, pos);
    }
    const { journey, ride } = traveler;
    animateWalks(
      dt,
      !flight.active &&
        !ride.active &&
        !academic &&
        !inResidence &&
        !trial &&
        !quests.mode &&
        !inCottage(pos) &&
        (!journey.locked || journey.onRoad),
    );
    walks.update(time);
    post.update(time, dt, pos, traveler.heading, flight.active);
    estate.update(time, dt, pos);
    const eastbound = flight.voyage === 0 || flight.voyage === 1;
    flyover(pos, season ?? "autumn", time, eastbound);
    forest(pos, season ?? "autumn");
    resorts.update(
      time,
      season ?? "autumn",
      pos,
      traveler.ride,
      clock.darkness,
    );
    neighbours.update(time, pos, season ?? "autumn");
    const wing = quarters.door;
    rooms.hall.secrets(time, wing?.house.id, quarters.amount);
    lodging.update(time, clock.darkness);
    school.update(time, pos, place === "hall" && !inResidence);
    if (!courtyardReady && place === "hall") {
      courtyardReady = !!returning.next().done;
    }
    view.setLighting(
      place,
      pos,
      dt,
      save.aurora,
      welcome.active,
      inResidence ? wing : undefined,
    );
    const midnight = save.seals.length === 3;
    castle.update(
      time,
      midnight ? T.MathUtils.smootherstep(time - victoryStart, 0, 2.4) : 0,
    );
    fireworks.root.visible = midnight;
    if (midnight) {
      fireworks.update(time - victoryStart);
    }
    garden.update(time, camera, save.caught, traveler.guidedStar);
    snow.flakes.visible =
      traveler.journey.zone !== "coach" &&
      (season !== "summer" || canopyShade(pos) === 0);
    snow.update(time, pos);
    if (path.flakes.visible) {
      path.update(time);
    }
    for (let i = 0; i < activity.length; i++) {
      const caught = trial?.place === "hall" && trial.books.has(i);
      activity[i] = caught
        ? Math.min(1, activity[i] + dt * 2.7)
        : Math.max(0, activity[i] - dt * 2.7);
    }
    for (const id of roomIds) {
      const room = rooms[id];

      if (id === "hall") {
        if (place === "hall") {
          room.update(time, activity);
        }
        continue;
      }
      // Preserve the open-sided towers from outside.
      const behindGallery =
        Math.abs(camera.position.x) < 13.3 &&
        Math.abs(camera.position.z - 1.5) < 16 &&
        camera.position.y < 7.75 &&
        Math.abs(camera.position.z - 1.5) >
          2.38 + 0.42 * (14.55 - Math.abs(camera.position.x));
      room.root.visible = !behindGallery && (place === "yard" || id === place);
      if (room.root.visible && distance(pos, chambers[id]) < 44) {
        room.update(time, id === place ? activity : idle);
      }
    }
    moon.update(
      time,
      trial?.height ?? 0.1 + 0.043 * Math.sin(time * 1.63),
      trial?.round ?? 0,
    );
    if (holding && place === "stars") {
      const point = moon.moon.getWorldPosition(vec());
      traveler.face(point);
      effects.fire(point, 1, 0.28);
    }
    if (target && trackUntil > time && !holding) {
      const point = target.getWorldPosition(vec());
      traveler.track(point);
      effects.follow(point);
    }
    const cottage = !flight.active && inCottage(pos);
    const ice = !flight.active && season === "winter" && onLake(pos);
    const snowy =
      season === "winter" &&
      place === "yard" &&
      !cottage &&
      !traveler.journey.locked &&
      !inMill(pos) &&
      !ice &&
      !inPassage(pos.x, pos.z);
    if (traveler.landed) {
      const colour =
        ice || traveler.swimming > 0 ? 0x71eaff : snowy ? 0xd7e9ff : 0xffcf80;
      effects.burst(pos, colour, snowy ? 34 : 18, 0.8, 0.5);
    } else if (footfall && snowy && (pos.y < 0.1 || pos.z > meadowStart)) {
      effects.burst(traveler.contact, 0xc3ddff, 13, 0.41, 0.4);
    } else if (footfall && ice) {
      effects.burst(traveler.contact, 0x71eaff, 9, 0.24, 0.531);
    }
    if (flight.broom.crossed) {
      effects.burst(
        vec(pos.x, pos.y + 1, pos.z),
        flight.broom.house?.tint ?? 0xffdf7c,
        42,
        1.9,
        1.15,
      );
    }
    effects.callSteed(
      pos,
      flight.active && !flight.broom.active ? pos.y : Infinity,
    );
    welcome.update(time, dt);
    effects.update(dt, time, traveler.tip());
    return {
      place,
      footfall,
      landed: traveler.landed && !traveler.swimming,
      cottage,
      ice,
      snowy,
      glide: traveler.glide,
      event,
      airspeed: flight.active ? flight.speed : 0,
      downstroke: flight.active ? flight.downstroke : 0,
    };
  }
  syncCalendar();
  pose("yard");
  return {
    view,
    clock,
    syncCalendar,
    welcome,
    tintWand: effects.tintWand,
    get elapsed() {
      return time;
    },
    traveler,
    pose,
    nearby,
    speaker,
    passers,
    neighbours,
    post,
    quarters,
    actors: people.actors,
    felix,
    quests,
    pick,
    charmLantern,
    flash,
    crafting,
    infuse,
    chat,
    answer() {
      replyAt = speaking;
    },
    converse,
    miss,
    enchant,
    animateRoom,
    burst: effects.burst,
    catchLight,
    get bloom() {
      return school.play?.count ?? 0;
    },
    celebrate,
    showWand: effects.showWand,
    update,
  };
}
