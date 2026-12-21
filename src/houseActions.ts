import { Vector3 } from "three";
import { secretBookPosition } from "./hall";
import { chambers } from "./land";
import { nearBook, bedCentres, broomCabinet } from "./quarters";
import { second } from "./duo";
import type { createWorld } from "./world";
import type { Music } from "./music";
import type { Save } from "./rules";

const welcome = {
  wing: "Стеллаж открывается.",
  grove: "Цветок проснулся, ветви расступились!",
  star: "Астролябия открыла звёздный путь!",
  tide: "Жемчужина раздвинула волны!",
};

export function houseActions(
  world: Awaited<ReturnType<typeof createWorld>>,
  save: Save,
  music: Music,
  store: () => void,
  notify: (message: string, delay?: number) => void,
  sleep: () => void,
) {
  const { quarters, traveler, view } = world;
  const { pos } = traveler;
  function hint() {
    const book = nearBook(pos);
    if (book) {
      if (quarters.door === book) {
        return "";
      }
      if (save.house !== book.house.id) {
        return "Вход · " + book.house.name;
      }
      return quarters.gateAction(book) + " · " + book.house.name;
    }
    const attraction = quarters.activity(pos);
    if (attraction) {
      return quarters.spell > 0 ? "" : attraction.action;
    }
    if (quarters.nearBrooms(pos)) {
      return save.broom ? "К полю «Квиддич»" : "Взять метлу";
    }
    const bed = quarters.bedAt(pos);
    if (bed !== undefined) {
      if (quarters.bed !== undefined) {
        return bed === quarters.bed ? "Спать" : "";
      }
      return "Выбрать кровать №" + (bed + 1);
    }
    if (quarters.inside(pos)) {
      return "";
    }
  }

  // A tap uses the projected lock or the footboard, so it remains
  // possible to aim at the flying books from beside a closed bookcase.
  function use(x?: number, y?: number) {
    const matches = (target: Vector3, radius: number) => {
      if (x === undefined || y === undefined) {
        return true;
      }
      const camera = view.camera;
      const screen = target.clone().project(camera);
      const px = ((screen.x + 1) * innerWidth) / 2;
      const py = ((1 - screen.y) * innerHeight) / 2;
      const scale =
        (innerHeight * camera.projectionMatrix.elements[5]) /
        (2 * camera.position.distanceTo(target));
      return (
        screen.z >= 0 &&
        screen.z < 1 &&
        Math.hypot(x - px, y - py) < Math.max(28, radius * scale)
      );
    };
    const nearby = nearBook(pos);
    if (nearby && nearby !== quarters.door) {
      const { x: cx, y: cy, z: cz } = chambers.hall;
      const lock =
        nearby.section === undefined
          ? new Vector3().copy(nearby.world(0, -3.08, 2.27))
          : secretBookPosition(nearby.section).add(new Vector3(cx, cy, cz));
      if (!matches(lock, nearby.gallery ? 1.31 : 0.7)) {
        return false;
      }
      const result = quarters.unlock(nearby, pos);
      if (result === "locked") {
        notify(
          save.house
            ? "Здесь живёт факультет «" +
                nearby.house.name +
                "». Ищи свой герб на карте замка."
            : "Сначала выбери факультет в меню 1 сентября.",
          3700,
        );
        return true;
      }
      if (result === "align") {
        notify("Шагни к середине ковра, чтобы звёзды совпали.", 3200);
        return true;
      }
      traveler.stop();
      world.enchant(lock);
      if (result === "pearl") {
        music.play("star", 1.26);
        notify("Коснись жемчужины, чтобы открыть проход.", 3200);
        return true;
      }
      music.play(nearby.gallery ? "seal" : "pages", 0.86);
      notify(welcome[nearby.house.id] + " Проходи в гостиную!", 2800);
      music.play("lift", 0.74, -2);
      return true;
    }
    const { door } = quarters;
    const spot = quarters.inside(pos);
    if (!door || !spot) {
      return false;
    }
    const prop = quarters.activity(pos);
    if (prop && quarters.spell === 0) {
      const target = new Vector3().copy(door.world(prop.x, prop.depth, prop.y));
      if (!matches(target, door.house.id === "wing" ? 2.32 : 1.36)) {
        return false;
      }
      quarters.enchant();
      world.enchant(target);
      music.play("wand", door.house.id === "tide" ? 0.8 : 1.13);
      return true;
    }
    const room = quarters.room(pos);
    if (room === "girls" || room === "boys") {
      const cabinet = door.world(
        broomCabinet.x + broomCabinet.halfDepth,
        broomCabinet.depth,
        room === "boys" ? 5.85 : 1.65,
      );
      const handle = new Vector3(cabinet.x, cabinet.y, cabinet.z);
      if (quarters.nearBrooms(pos) && matches(handle, 1.4)) {
        const fresh = !save.broom;
        if (fresh) {
          save.broom = true;
          store();
          world.enchant(handle);
          music.play("star", 1.16);
        }
        traveler.guide("pitch");
        const lead = fresh ? "Метла твоя!" : "Квиддич";
        notify(
          lead + " Иди по стрелке или удерживай " + (second ? "L" : "G"),
          4600,
        );
        return true;
      }
      const point = (id: number) => {
        const local = door.world(
          bedCentres[id],
          15.78,
          room === "boys" ? 5.16 : 0.96,
        );
        return new Vector3(local.x, local.y, local.z);
      };
      const bed =
        x === undefined
          ? quarters.bedAt(pos)
          : bedCentres
              .map((_, id) => id)
              .filter((id) => matches(point(id), 1.37))
              .sort(
                (a, b) =>
                  Math.abs(spot.x - bedCentres[a]) -
                  Math.abs(spot.x - bedCentres[b]),
              )[0];
      if (bed !== undefined) {
        if (quarters.bed !== undefined) {
          if (bed !== quarters.bed) {
            notify(
              "Твоя кровать №" + (quarters.bed + 1) + ". Над ней светится имя.",
            );
          } else if (quarters.bedAt(pos) === bed) {
            sleep();
          } else {
            notify("Подойди к своей кровати, чтобы лечь спать.");
          }
          return true;
        }
        if (!quarters.chooseBed(bed)) {
          return true;
        }
        store();
        world.enchant(point(bed));
        music.play("star", 1.17);
        notify("Кровать №" + (bed + 1) + " теперь твоя!");
        return true;
      }
    }
    return false;
  }
  return { hint, use };
}
