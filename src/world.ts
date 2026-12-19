import * as T from "three";
import { vec, stoneMap } from "./art";
import { createCastle } from "./castle";
import { winterPath } from "./frost";
import { createFireworks } from "./fireworks";
import { createValley } from "./valley";
import { createGrounds } from "./grounds";
import { createHall } from "./hall";
import { createRoom } from "./rooms";
import { createView, snowfall } from "./render";
import { starGarden, magic, moonPuzzle, spellColors } from "./magic";
import { travelers } from "./navigation";
import {
  doorways,
  type Place,
  type Room,
  type Save,
  type Trial,
} from "./rules";

type Interior = ReturnType<typeof createRoom> | ReturnType<typeof createHall>;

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
  const background = createValley();
  const fireworks = createFireworks();
  const rooms: Partial<Record<Room, Interior>> = {};
  const moon = moonPuzzle();
  const activity = [0, 0, 0, 0, 0];
  const moonRoot = new T.Group();
  moonRoot.add(moon.moon, moon.hoop);
  let current: Interior | undefined;
  let place: Place = "yard";
  let time = 0;
  let target: T.Object3D | undefined;
  let trackUntil = 0;
  let victoryStart = 0;

  function move(destination: Place) {
    if (current) {
      scene.remove(current.root);
    }
    scene.remove(yard, background.root, moonRoot, fireworks.root);
    current = undefined;
    activity.fill(0);
    effects.clear();
    target = undefined;
    place = destination;
    if (destination === "yard") {
      scene.add(yard);
      victoryStart = time;
      if (save.seals.length === 3) {
        scene.add(fireworks.root);
      }
    } else {
      current = rooms[destination] ??=
        destination === "hall" ? createHall() : createRoom(destination);
      scene.add(current.root);
      if (destination !== "hall") {
        scene.add(background.root);
      }
      if (destination === "stars") {
        scene.add(moonRoot);
      }
    }
    traveler.resetInputs();
    traveler.reset(destination);
    traveler.hero(save.hero);
    view.setLighting(destination);
  }

  function door(): Place | undefined {
    const { x, z } = traveler.pos;
    if (place === "yard") {
      return doorways.find((d) => Math.hypot(d.x - x, d.z - z) < 2.95)?.to;
    }
    if (Math.hypot(x, z - 8.72) < 2.22) {
      return "yard";
    }
  }

  function getTargets() {
    if (place === "yard") {
      return garden.targets;
    }
    if (place === "stars") {
      return [moon.moon];
    }
    return current!.targets;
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
        (place === "yard" && save.caught.includes(i))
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
      place === "stars" ? 1 : place === "bells" ? [1, 0, 2][index] : 0;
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
    if (place !== "hall") {
      activity[index] = 1;
    }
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
    const footfall = traveler.walkFrame(time, dt, place, holding);
    if (place === "yard") {
      garden.update(time, camera, save.caught);
      const midnight =
        save.seals.length === 3
          ? T.MathUtils.smootherstep(time - victoryStart, 0, 2.4)
          : 0;
      castle.update(time, midnight);
      if (save.seals.length === 3) {
        fireworks.update(time - victoryStart);
      }
      snow.update(dt, time);
      path.update(time);
    } else {
      for (let i = 0; i < activity.length; i++) {
        const caught = trial?.books.has(i);
        activity[i] = caught
          ? Math.min(1, activity[i] + dt * 2.7)
          : Math.max(0, activity[i] - dt * 2.7);
      }
      current!.update(time, activity);
      if (place !== "hall") {
        background.update(time);
      }
      if (place === "stars") {
        moon.update(
          time,
          trial?.height ?? 0.1 + 0.043 * Math.sin(time * 1.63),
          trial?.round ?? 0,
        );
        if (holding) {
          traveler.face(moon.moon.position);
          effects.fire(moon.moon.position, 1, 0.28);
        }
      }
    }
    if (target && trackUntil > time && !holding) {
      effects.follow(target.getWorldPosition(vec()));
    }
    effects.update(dt, time, traveler.tip());
    return { place, footfall };
  }
  move("yard");
  return { view, traveler, move, door, pick, flash, miss, celebrate, update };
}
