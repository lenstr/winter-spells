import * as T from "three";
import { bells } from "./rooms/bells";
import { buildHall } from "./rooms/hall";
import { palette, type Palette } from "./rooms/materials";
import { magicDust } from "./rooms/motes";
import { orrery } from "./rooms/orrery";
import { ball, bake, group, lathe, ring } from "./rooms/workshop";

function silhouette(parent: T.Group, p: Palette, bells: boolean) {
  if (!bells) {
    ball(parent, p.bulb, 0, 3.62, -3, 0.531, 0.531, 0.531);
    for (let i = 0; i < 3; i++) {
      const orbit = ring(
        parent,
        p.gold,
        0,
        3.62,
        -3,
        2.218 + i * 0.49,
        0.057,
        true,
        40,
      );
      orbit.rotation.y = 0.075 + 0.091 * i;
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const bell = lathe(
        parent,
        p.brass,
        [
          [1.124, -1.04],
          [0.84, -0.423],
          [0.68, 0.67],
          [0.51, 0.866],
          [0.01, 1.08],
        ],
        16,
      );
      const scale = i === 1 ? 1.179 : 0.972;
      bell.scale.setScalar(scale);
      bell.position.set((i - 1) * 2.7, 4.53 - 1.277 * scale, -3);
      ball(
        parent,
        p.light,
        bell.position.x,
        bell.position.y - 0.18,
        -2.16,
        0.28,
        0.36,
        0.19,
      );
    }
  }
  for (let i = 0; i < 12; i++) {
    if (i % 3 === 2) {
      continue;
    }
    const a = (2 * Math.PI * (i + 0.5)) / 12;
    ball(
      parent,
      p.light,
      -8.25 * Math.sin(a),
      3.7,
      -8.25 * Math.cos(a),
      0.17,
      0.34,
      0.17,
    );
  }
  bake(parent);
}

export function createRoom(kind: "bells" | "stars") {
  const root = new T.Group();
  const detailed = new T.Group();
  const exterior = new T.Group();
  const architecture = group(detailed);
  const p = palette();
  buildHall(architecture, p, kind === "bells");
  const stage = group(architecture, 0, 0, -3);
  const mechanism = group(detailed, 0, 0, -3);
  const instrument =
    kind === "bells" ? bells(mechanism, stage, p) : orrery(mechanism, stage, p);
  silhouette(group(exterior), p, kind === "bells");
  bake(architecture, exterior);
  const dust = magicDust(detailed, kind === "bells");
  const levels = new T.LOD();
  levels.addLevel(detailed, 0);
  levels.addLevel(exterior, 35, 0.12);
  root.add(levels);
  function update(time: number, activity: number[]) {
    if (detailed.visible) {
      instrument.update(time, activity);
      dust(time);
    }
  }
  update(0, [0, 0, 0]);
  return { root, targets: instrument.targets, update };
}
