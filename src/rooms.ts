import * as T from "three";
import { bells } from "./rooms/bells";
import { buildHall } from "./rooms/hall";
import { palette } from "./rooms/materials";
import { magicDust } from "./rooms/motes";
import { orrery } from "./rooms/orrery";
import { bake, group } from "./rooms/workshop";

export function createRoom(kind: "bells" | "stars") {
  const root = new T.Group();
  const architecture = group(root);
  const p = palette();
  buildHall(architecture, p, kind === "bells");
  const stage = group(architecture, 0, 0, -3);
  const mechanism = group(root, 0, 0, -3);
  const instrument =
    kind === "bells" ? bells(mechanism, stage, p) : orrery(mechanism, stage, p);
  bake(architecture);
  const dust = magicDust(root, kind === "bells");
  function update(time: number, activity: number[]) {
    instrument.update(time, activity);
    dust(time);
  }
  update(0, [0, 0, 0]);
  return { root, targets: instrument.targets, update };
}
