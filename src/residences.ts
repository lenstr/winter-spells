import * as T from "three";
import { wing } from "./lounges/wing";
import { grove } from "./lounges/grove";
import { starLounge } from "./lounges/star";
import { tide } from "./lounges/tide";
import { bedchambers } from "./bedchambers";
import { type Door, type Quarters } from "./quarters";
import type { Save } from "./rules";

function furnish(door: Door) {
  const { house, angle } = door;
  const build = { wing, grove, tide, star: starLounge };
  const lounge = build[house.id](house);
  const rooms = bedchambers(house);
  const root = new T.Group();
  root.name = "Гостиная · " + house.name;
  const { x, y, z } = door.world(0, 0);
  root.position.set(x, y, z);
  root.rotation.y = -angle;
  rooms.root.position.z = -11;
  root.add(lounge.root, rooms.root);
  function update(
    time: number,
    darkness: number,
    spell: number,
    hero: number,
    bed?: number,
  ) {
    lounge.update(time, spell);
    rooms.update(time, darkness, hero, bed);
  }
  return { root, update };
}

export function residences(scene: T.Scene, quarters: Quarters, save: Save) {
  // Furnish a wing as the book starts to move. Keep its geometry for
  // subsequent visits, but never render it outside the open passage.
  const wings = new Map<Door, ReturnType<typeof furnish>>();
  function update(time: number, darkness: number) {
    const door = quarters.door;
    if (door && !wings.has(door)) {
      const room = furnish(door);
      scene.add(room.root);
      wings.set(door, room);
    }
    for (const [entry, room] of wings) {
      room.root.visible = door === entry;
      if (room.root.visible) {
        room.update(time, darkness, quarters.spell, save.hero, quarters.bed);
      }
    }
  }
  return { update };
}
