import type { Vector3 } from "three";
import { resident } from "../people";
import type { Motion } from "../people/stroll";
import type { Save } from "../rules";
import { rival } from "./story";

export function createFelix(save: Save) {
  const pupil = resident(
    {
      name: rival,
      role: "Соперник",
      home: [-3.42, 0, 8.64],
      yaw: -2.27,
      scale: 0.96,
      look: {
        job: "pupil",
        coat: 0x432162,
        trim: 0xffbc53,
        scarf: 0xde5143,
        hair: 0x481e19,
        skin: 0xe69d69,
        eyes: 0x7256a5,
      },
    },
    37,
  );
  const motion: Motion = {
    speed: 0,
    skating: false,
    resting: 0,
    attentive: false,
    yaw: pupil.yaw,
  };
  let confessing = false;
  function update(time: number, hero: Vector3, speaking = -1) {
    motion.attentive =
      speaking >= 0 || pupil.root.position.distanceToSquared(hero) < 30;
    motion.sad =
      (speaking >= 0 && confessing) ||
      save.chime === "bells" ||
      save.chime === "stones";
    pupil.update(time, hero, speaking, motion);
  }
  return {
    ...pupil,
    id: "felix",
    update,
    confess(value: boolean) {
      confessing = value;
    },
  };
}
