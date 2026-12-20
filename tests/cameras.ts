import { headroom } from "./clearance";
import * as T from "three";
import { createWorld } from "../src/world";
import { vec } from "../src/art";
import { distance, floorHeight, sites, type Site, placeAt } from "../src/land";
import { firstDayOfSeason, seasons, type Season } from "../src/calendar";
import { loadSave } from "../src/rules";

const shots = {
  millInside: [52.58, -24.68, 0],
  millRoom: [53, -24.72, 0],
  millDoor: [53, -21.55, 0],
  viaduct: [0, 83, Math.PI],
  beyond: [0, 133, 0],
  southField: [0, 182, 0],
  onTrack: [0, 62, Math.PI],
  pastTrain: [0, 62, Math.PI],
  southEnd: [0, 62, Math.PI],
  trainReturn: [0, 62, Math.PI],
  postcard: [sites.yard.x, sites.yard.z, sites.yard.angle],
  jump: [sites.yard.x, sites.yard.z, sites.yard.angle],
  arch: [sites.yard.x, sites.yard.z, sites.yard.angle],
  wandSide: [-1.78, 11.02, 0],
  bellsSide: [22.46, 0.01, -Math.PI / 2],
  seaside: [-22.46, 2.99, Math.PI / 2],
  skate: [27, 52.61, 0],
  glide: [27, 52.61, 0],
  swim: [28, 44, -0.5],
  beach: [15.2, 45, -1.735],
  holiday: [3.03, 9.33, -0.41],
  hares: [-12.31, 41.774, 0.52],
  owls: [0, 14.18, 0],
  forest: [-31, 35.56, 0.29],
  tree: [5.3, 1.98, -1.842],
  fir: [8.98, 7.37, Math.PI],
  brewView: [-23.445, 42.47, Math.PI / 2],
  polar: [0, 58.5, Math.PI],
  polarYard: [-1.78, 11.02, 0],
  polarPond: [30, 37, -2.62],
  launch: [-1.78, 11.02, 0],
  ride: [-1.78, 11.02, 0],
  door: [-19.32, 42, Math.PI / 2],
  alcove: [-23.55, 41.72, 1.14],
  exit: [-23.445, 42, -Math.PI / 2],
  threshold: [0, -22.3, 0],
  east: [11.7, 1.5, -Math.PI / 2],
  west: [-11.7, 1.5, Math.PI / 2],
  bridge: [3, -15.3, -Math.PI / 2],
  gate: [0, 28, 0],
  shore: [26, 50, 0.35],
  return: [-12, 31, -0.45],
  paths: [-39, 27, 0.92],
  stair: [0, -3, 0],
  front: [-2.6, 11, Math.PI],
  south: [4, 14, Math.PI],
} as const;

export type CameraName =
  Site | keyof typeof shots | "air" | "dawn" | "summit" | "spell" | "hero";
async function makeCameras() {
  const save = loadSave(null);
  const season = document.body.dataset.season ?? "autumn";
  if (!seasons.includes(season as Season)) {
    throw new Error("Неизвестный сезон " + season);
  }
  save.day = firstDayOfSeason(season as Season);
  const target = document.querySelector("canvas")!;
  const game = await createWorld(target, save);
  const { traveler, view } = game;
  const { renderer, camera } = view;
  renderer.info.autoReset = false;
  const stats = new Map<string, number>();
  const record = (name: string, mesh: T.Mesh) => {
    const g = mesh.geometry;
    const count = mesh instanceof T.InstancedMesh ? mesh.count : 1;
    const cost = ((g.index?.count ?? g.attributes.position.count) / 3) * count;
    stats.set(name, (stats.get(name) ?? 0) + cost);
  };
  view.scene.children.forEach((root, i) => {
    root.traverse((node) => {
      if (node instanceof T.Mesh) {
        const id = root.name || String(i);
        const before = node.onBeforeRender;
        node.onBeforeRender = function (...args) {
          record(id + (args[2] === camera ? "" : "-reflected"), node);
          before.apply(node, args);
        };
        node.onBeforeShadow = () => record(id + "-shadow", node);
      }
    });
  });
  const tick = () => game.update(1 / 30, null);
  function shoot(name: CameraName) {
    // Each camera starts on foot, including after an earlier mounted shot.
    if (traveler.flight.active) {
      traveler.flight.land();
      for (let i = 0; i < 500 && traveler.flight.active; i++) {
        tick();
      }
      if (traveler.flight.active) {
        throw new Error("Иней не смог вернуться в долину");
      }
    }
    const cinematic = name === "dawn" || name === "summit" || name === "air";
    const fallback =
      name === "hero" || name === "spell" || cinematic ? "yard" : name;
    if (!Object.hasOwn(sites, fallback) && !Object.hasOwn(shots, fallback)) {
      throw new Error(
        "Неизвестный ракурс «" +
          name +
          "». Доступны " +
          [
            ...Object.keys(sites),
            ...Object.keys(shots),
            "air",
            "dawn",
            "summit",
            "spell",
            "hero",
          ].join(", "),
      );
    }
    const site = sites[fallback as Site];
    const [x, z, heading] = site
      ? [site.x, site.z, site.angle]
      : shots[fallback as keyof typeof shots];
    const place = placeAt({ x, z });
    save.aurora = name.startsWith("polar");
    game.pose(place);
    traveler.reset(place, vec(x, floorHeight(x, z), z), heading);
    view.setLighting(place, traveler.pos, 1, save.aurora);
    for (let i = 0; i < 39; i++) {
      tick();
    }
    traveler.showParty(!["brewView", "hares", "owls"].includes(name));
    if (name === "millRoom") {
      traveler.showParty(false);
      camera.position.set(53, 1.9, -22.67);
      camera.lookAt(53, 1.87, -26.25);
    }
    if (name === "postcard") {
      traveler.showParty(false);
      camera.position.set(1.13, 3.34, 13.62);
      camera.lookAt(3.12, 6.39, -2.52);
    }
    if (name === "jump" || name === "arch") {
      // Reproduce the approach to the lantern and side doorway in the tour.
      traveler.guide("stars");
      traveler.keys.add("KeyG");
      const last = name === "jump" ? 23 : 51;
      for (let frame = 0; frame <= last; frame++) {
        if (frame === 16) {
          traveler.leap();
        }
        const { footfall } = game.update(1 / 25, null);
        const gap = distance(camera.position, traveler.pos);
        if (gap < 3 || (traveler.airborne && footfall)) {
          throw new Error(
            `Сбой прыжка у обсерватории на кадре ${frame}, камера в ${gap.toFixed(2)} м`,
          );
        }
      }
      traveler.keys.delete("KeyG");
      if (name === "jump" && traveler.jumpHeight < 0.8) {
        throw new Error("Герой не оторвался от земли");
      }
    }
    if (name === "hares") {
      camera.position.set(-11.21, 0.69, 40.5);
      camera.lookAt(-13.46, 0.41, 38.62);
    }
    if (name === "owls") {
      camera.position.set(-13, 10.73, 2.13);
      camera.lookAt(-7.74, 9.78, 11.9);
    }
    if (name === "brewView") {
      camera.position.set(-21.678, 2.04, 42);
      camera.lookAt(-25.78, 1.34, 42);
    }
    if (name === "hero") {
      traveler.orbit(-Math.PI / 0.0056, 33);
      traveler.zoom(-600);
      tick();
    }
    if (name === "spell") {
      game.flash(1);
      for (let i = 0; i < 6; i++) {
        tick();
      }
    }
    if (name === "wandSide" || name === "bellsSide" || name === "seaside") {
      game.flash(name === "seaside" ? 0 : 1);
      for (let j = 0; j < 7; j++) {
        tick();
      }
      if (name === "wandSide") {
        camera.position.set(1.727, 1.11, 11.272);
        camera.lookAt(-1.68, 1.087, 10.17);
      } else if (name === "bellsSide") {
        camera.position.set(20.3, 1.36, -2.661);
        camera.lookAt(23.62, 1.44, 0.79);
      } else {
        camera.position.set(-20.288, 1.64, 6.42);
        camera.lookAt(-23.69, 1.45, 1.61);
      }
    }
    if (name === "skate" || name === "glide") {
      traveler.keys.add("ShiftLeft");
      traveler.keys.add("KeyW");
      for (let j = 0; j < 52; j++) {
        tick();
      }
      if (name === "glide") {
        camera.position.set(30.44, 1.258, 43.89);
        camera.lookAt(26.75, 0.91, 40.31);
      }
    }
    if (name === "dawn") {
      camera.position.set(45, 34, 73);
      camera.lookAt(0, 8, -2);
      view.setLighting("yard", camera.position, 1);
    }
    if (name === "summit") {
      camera.position.set(-4, 54, -58);
      camera.lookAt(0, 15, 12);
      view.setLighting("yard", camera.position, 1);
    }
    if (["onTrack", "pastTrain", "southEnd", "trainReturn"].includes(name)) {
      if (!traveler.takeOff()) {
        throw new Error("Взлёт с поляны не удался");
      }
      traveler.keys.add("KeyW");
      traveler.keys.add("ShiftLeft");
      const until = name === "onTrack" ? 97 : name === "pastTrain" ? 137 : 186;
      for (let frame = 0; frame < 250 && traveler.pos.z < until; frame++) {
        tick();
      }
      if (traveler.pos.z < until) {
        throw new Error("Не удалось долететь до отметки " + until);
      }
      traveler.resetInputs();
      if (name === "trainReturn") {
        traveler.guide("stones");
        traveler.keys.add("KeyG");
        for (let i = 0; i < 98; i++) {
          tick();
        }
        traveler.keys.delete("KeyG");
      }
    }
    if (name === "air" || name === "launch" || name === "ride") {
      traveler.takeOff();
      const height = name === "ride" ? 30 : name === "launch" ? 9 : 65;
      for (let i = 0; i < height; i++) {
        tick();
      }
    }
    view.draw();
    stats.clear();
    renderer.info.reset();
    view.draw();
    const gl = renderer.getContext();
    const error = gl.getError();
    if (error !== gl.NO_ERROR) {
      throw new Error(`Ошибка WebGL ${error} при съёмке «${name}»`);
    }
    return {
      image: target.toDataURL("image/jpeg", 0.96).split(",")[1],
      profile: [...stats]
        .sort((a, b) => b[1] - a[1])
        .filter((item) => item[1] > 8000)
        .map(([name, value]) => name + " " + Math.round(value / 1000) + "k")
        .join(", "),
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      memory: renderer.info.memory,
    };
  }
  function setSeason(season: Season) {
    save.day = firstDayOfSeason(season);
    game.syncCalendar();
  }
  return { shoot, setSeason, skyline: () => headroom(view.scene) };
}
declare global {
  interface Window {
    cameras: ReturnType<typeof makeCameras>;
  }
}
window.cameras = makeCameras();
