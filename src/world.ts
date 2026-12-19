import { owlPost } from "./letter";
import * as T from "three";
import { vec, stoneMap } from "./art";
import { createCastle } from "./castle";
import { winterPath } from "./frost";
import { createFireworks } from "./fireworks";
import { createWalks } from "./castle/walks";
import { skyline } from "./castle/skyline";
import { createEstate } from "./estate";
import { createPeople } from "./people";
import { challenges } from "./adventure";
import { chambers, distance, inCourtyard, placeAt } from "./land";
import { createGrounds } from "./grounds";
import { createHall } from "./hall";
import { createRoom } from "./rooms";
import { createView, snowfall } from "./render";
import { starGarden, magic, moonPuzzle, spellColors } from "./magic";
import { travelers } from "./navigation";
import type { Place, Room, Save, Trial } from "./rules";

export async function createWorld(canvas: HTMLCanvasElement, save: Save) {
  const view = createView(canvas);
  const { scene, camera } = view;
  if (save.economy) {
    view.economy(true);
  }
  if (!stoneMap.image) {
    await new Promise<void>((resolve) => {
      const check = () => {
        if (stoneMap.image) {
          resolve();
        } else {
          requestAnimationFrame(check);
        }
      };
      check();
    });
  }
  const garden = starGarden();
  const castle = createCastle();
  const snow = snowfall();
  const path = winterPath();
  const yard = new T.Group();
  yard.add(
    path.canvas,
    path.flakes,
    createGrounds(),
    castle.root,
    snow.flakes,
    garden.root,
  );
  const traveler = travelers(scene, camera);
  const effects = magic(scene);
  const post = owlPost(save);
  const walks = createWalks();
  const estate = createEstate();
  const people = createPeople();
  const quests = challenges(save);
  const fireworks = createFireworks();
  const rooms = {
    hall: createHall(),
    bells: createRoom("bells"),
    stars: createRoom("stars"),
  };
  const moon = moonPuzzle();
  rooms.stars.root.add(moon.moon, moon.hoop);
  scene.add(
    yard,
    skyline(),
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
  const activity = [0, 0, 0, 0, 0];
  const idle = [0, 0, 0, 0, 0];
  let place: Place = "yard";
  let time = 0;
  let target: T.Object3D | undefined;
  let trackUntil = 0;
  let victoryStart = 0;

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
    view.setLighting(place, traveler.pos, 1);
  }
  function nearby() {
    if (traveler.flight.active) {
      return;
    }
    return people.actors.find(
      (actor) => distance(actor.root.position, traveler.pos) < 2.82,
    );
  }
  function getTargets(): T.Object3D[] {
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

  function pick(clientX: number, clientY: number, assist: boolean) {
    let best = Infinity,
      index = -1;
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
        index = i;
      }
    });
    return index;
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
      effects.fire(center, spell);
      target = object;
      trackUntil = time + 0.41;
    }
    effects.burst(
      center,
      spellColors[spell],
      place === "yard" ? 66 : 43,
      1.08,
      1.02,
    );
    if (place !== "hall" && place !== "yard") {
      activity[index] = 1;
    }
  }
  function enchant(at: T.Vector3) {
    traveler.face(at);
    effects.fire(at, 1);
    effects.burst(at, 0x68ffec, 130, 1.51, 1.26);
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
    effects.fire(end, place === "stars" ? 1 : 0, 0.38);
    effects.burst(end, 0xffd871, 23, 0.81);
    target = undefined;
  }
  function celebrate() {
    const center = traveler.pos.clone().add(vec(0, 2, 0));
    for (let i = 0; i < 3; i++) {
      effects.burst(center, spellColors[i], 94, 2.24, 2.44);
    }
  }
  function update(dt: number, trial: Trial | null) {
    time += dt;
    const holding = !!trial?.lifted;
    const footfall = traveler.walkFrame(time, dt, holding, quests.goal);
    const { pos, flight } = traveler;
    const next = flight.active ? "yard" : placeAt(pos);
    if (place !== next) {
      activity.fill(0);
      if (next === "yard") {
        victoryStart = time;
      }
      place = next;
    }
    const event = quests.tick(time, dt, pos, camera);
    people.update(time, pos);
    walks.update(time);
    post.update(time, dt, pos, traveler.heading, flight.active);
    estate.update(time);
    view.setLighting(place, pos, dt);
    const midnight = save.seals.length === 3;
    castle.update(
      time,
      midnight ? T.MathUtils.smootherstep(time - victoryStart, 0, 2.4) : 0,
    );
    fireworks.root.visible = midnight;
    if (midnight) {
      fireworks.update(time - victoryStart);
    }
    garden.update(time, camera, save.caught);
    snow.update(dt, time, pos, place);
    path.update(time);
    for (let i = 0; i < activity.length; i++) {
      const caught = trial?.place === "hall" && trial.books.has(i);
      activity[i] = caught
        ? Math.min(1, activity[i] + dt * 2.7)
        : Math.max(0, activity[i] - dt * 2.7);
    }
    for (const id of roomIds) {
      const room = rooms[id];

      if (distance(pos, chambers[id]) < 44) {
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
      effects.follow(target.getWorldPosition(vec()));
    }
    if (footfall && place === "yard" && pos.y < 0.1) {
      effects.burst(pos, 0xc3ddff, 13, 0.41, 0.4);
    }
    effects.callSteed(pos, flight.active ? pos.y : Infinity);
    effects.update(dt, time, traveler.tip());
    return {
      place,
      footfall,
      event,
      airspeed: flight.active ? flight.speed : 0,
    };
  }
  pose("yard");
  return {
    view,
    traveler,
    pose,
    nearby,
    post,
    actors: people.actors,
    quests,
    pick,
    flash,
    miss,
    enchant,
    celebrate,
    update,
  };
}
