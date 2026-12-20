import { MathUtils, Vector3 } from "three";
import { lightSprite, shadow } from "../art";
import type { createWorld } from "../world";
import { createBaron } from "./baron";
import { laughingBell } from "./bell";
import { createEcho } from "./echo";
import { chargeTime, returnTime, vanishTime, type EchoDuel } from "./duel";

type World = Awaited<ReturnType<typeof createWorld>>;

export const baronSpot = new Vector3(0, 0, 64.1);
const origin = new Vector3(0, 1.72, baronSpot.z - 0.64);
const hero = { x: 0, y: 0, z: 59.15, angle: Math.PI };
// Intercept at the tip of the raised wand. Aiming at the chest lets
// the player's head hide the symbol on the over-the-shoulder camera.
const mark = new Vector3(0.47, 1.92, hero.z + 0.78);

export function chimeStage(world: World) {
  const { view, traveler, quests } = world;
  const { camera, scene } = view;
  let baron: ReturnType<typeof createBaron> | undefined;
  let echo: ReturnType<typeof createEcho> | undefined;
  let reward: ReturnType<typeof laughingBell> | undefined;
  const closeUp = new Vector3(1.09, 2.04, 60.95);
  const target = new Vector3();
  const glow = lightSprite(0x9341ff, 3.9, 0.65);
  glow.position.set(0, 1.53, 0.48);
  const shade = shadow(2.2, 1.55, 0.9);
  shade.position.y = 0.045;
  const beacon = quests.lanterns[0];

  function showBaron() {
    if (!baron) {
      baron = createBaron();
      baron.root.add(shade, glow);
      baron.root.position.copy(baronSpot);
      scene.add(baron.root);
    }
    baron.root.visible = true;
    return baron;
  }

  function approach(summoned: boolean) {
    if (summoned && traveler.pos.distanceToSquared(baronSpot) < 44 * 44) {
      const guest = showBaron();
      guest.update(world.elapsed, 0, 0, 0);
      glow.material.opacity = 0.6;
      shade.visible = true;
    } else if (baron) {
      baron.root.visible = false;
    }
  }

  // Compose a constant frame in world units, including on the two
  // narrower cameras in local multiplayer. Leave room for the subtitles.
  function frame(span: number) {
    camera.zoom = (2 * Math.tan(MathUtils.degToRad(camera.fov / 2))) / span;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function bells() {
    camera.position.set(20.3, 2.38, 1.5);
    camera.lookAt(29, innerHeight < 500 ? 2 : 2.4, 1.5);
    frame(Math.max(0.69, 1.04 / camera.aspect));
  }

  function enter() {
    traveler.relocate(hero);
    if (!echo) {
      echo = createEcho();
      echo.root.visible = false;
      reward = laughingBell();
      scene.add(echo.root, reward.root);
    }
  }

  function duelCamera(dialogue: boolean, defeat: number) {
    if (dialogue) {
      camera.position.set(0.82, 2.02, 60.68);
      camera.lookAt(0, 1.61, baronSpot.z);
      frame(Math.max(1.17, 0.69 / camera.aspect));
      view.focus(3.43, 0.79, false);
      return;
    }
    // On a narrow display follow the last part of the arc over the
    // player's shoulder. A side-on shot would crop the approaching rune.
    const wide = MathUtils.smoothstep(camera.aspect, 0.46, 1.45);
    const reveal = MathUtils.smootherstep(defeat, 0.12, 1);
    camera.position
      .set(1.34 + 3.72 * wide, 2.45, 56.9 + 3.3 * wide)
      .lerp(closeUp, reveal);
    target.set(0, 1.26, 60.64 + 1.01 * wide).lerp(origin, reveal);
    target.y -= reveal * 0.19;
    camera.lookAt(target);
    const fightSpan = 1.3 - 0.34 * wide;
    const rewardSpan = Math.max(0.96, 0.76 / camera.aspect);
    frame(MathUtils.lerp(fightSpan, rewardSpan, reveal));
    view.focus(reveal ? camera.position.distanceTo(origin) : 0, reveal, false);
  }

  function update(game: EchoDuel) {
    const { phase, age, symbol } = game;
    const time = world.elapsed;
    const defeat =
      phase === "won" ? 1 : phase === "vanish" ? age / vanishTime : 0;
    duelCamera(phase === "challenge" || phase === "lost", defeat);
    // The path to the train crosses the duelling circle. Keep the shot
    // clear of walkers and the beacon, without stopping anyone's route.
    // The next world update restores their ordinary visibility.
    for (const passer of world.passers.visible) {
      passer.root.visible = false;
    }
    beacon.visible = false;
    const counter = phase === "counter";
    const recoil = counter
      ? Math.sin(
          Math.PI * MathUtils.smoothstep(age, returnTime, returnTime + 0.48),
        )
      : 0;
    const charge =
      phase === "charge"
        ? age / chargeTime
        : phase === "attack"
          ? 1 - MathUtils.smoothstep(age, 0, 0.56)
          : 0;
    const guest = showBaron();
    guest.update(time, charge, recoil, defeat);
    glow.material.opacity = (0.62 + 0.33 * charge) * (1 - defeat);
    shade.visible = defeat < 0.7;
    if (reward) {
      reward.update(time, defeat);
      if (reward.root.visible) {
        reward.root.position.copy(origin);
        reward.root.position.y += 0.08 * Math.sin(time * 2.7);
        reward.root.lookAt(camera.position);
      }
    }
    if (echo) {
      echo.root.visible = phase === "attack" || (counter && age < returnTime);
      if (echo.root.visible) {
        echo.update(time, camera, origin, mark, symbol, game.travel, counter);
      }
    }
  }

  function leave() {
    view.focus(0);
    if (reward) {
      reward.root.visible = false;
    }
    if (echo) {
      echo.root.visible = false;
    }
    camera.zoom = 1;
    camera.updateProjectionMatrix();
  }

  return { enter, approach, bells, update, leave, origin, mark };
}
