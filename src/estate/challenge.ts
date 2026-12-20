import * as T from "three";
import { el, type gameUI } from "../interface";
import type { Challenger } from "../locals";
import type { Music } from "../music";
import type { Save } from "../rules";
import type { createWorld } from "../world";
import { Duel, goal } from "./duel";
import { duelEffects } from "./duelEffects";
import { duelPanel } from "./duelPanel";

type World = Awaited<ReturnType<typeof createWorld>>;

const { lerp, smoothstep, smootherstep } = T.MathUtils;
const shieldTime = 0.16;

// Both actors stay on their own patch of ground. Swing the view broadside
// inside the clearing, keeping room for the subtitles below the spell.
function duelCamera(
  camera: T.PerspectiveCamera,
  player: T.Vector3,
  opponent: T.Vector3,
) {
  const start = camera.position.clone();
  const rotation = camera.quaternion.clone();
  const along = player.clone().sub(opponent).setY(0);
  const gap = along.length();
  along.normalize();
  const across = new T.Vector3(along.z, 0, -along.x);
  const centre = opponent.clone().lerp(player, 0.5);
  const focus = new T.Vector3();
  const ease = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dialogue = 1;
  return (age: number, talking: boolean, dt: number) => {
    dialogue = ease
      ? T.MathUtils.damp(dialogue, Number(talking), 13, dt)
      : Number(talking);
    const wide = smoothstep(camera.aspect, 0.57, 1.53);
    const side = lerp(2.34, 4.77, wide);
    const back = lerp(4.7, 2.53, wide) - gap * 0.34;
    const blend = ease ? smootherstep(age, 0, 0.43) : 1;
    camera.position
      .copy(centre)
      .addScaledVector(across, side)
      .addScaledVector(along, back);
    camera.position.y += lerp(3.1, 2.28, wide);
    focus.copy(centre);
    focus.y += lerp(1.34, 1.48, wide) - 0.51 * dialogue;
    camera.lookAt(focus);
    camera.position.lerp(start, 1 - blend);
    camera.quaternion.slerp(rotation, 1 - blend);
    camera.updateMatrixWorld();
  };
}

export function forestChallenge(
  world: World,
  music: Music,
  ui: ReturnType<typeof gameUI>,
  save: Save,
  store: () => void,
) {
  const { traveler, view, neighbours } = world;
  const panel = duelPanel(answer);
  const effects = duelEffects(view.scene);
  const origin = new T.Vector3();
  const target = new T.Vector3();
  let active:
    | {
        duel: Duel;
        actor: T.Object3D;
        frame: ReturnType<typeof duelCamera>;
        started: number;
      }
    | undefined;

  function begin({ index, actor }: Challenger) {
    if (active) {
      return;
    }
    const duel = new Duel(index);
    traveler.rest();
    traveler.face(actor.position);
    active = {
      duel,
      actor,
      frame: duelCamera(view.camera, traveler.pos, actor.position),
      started: world.elapsed,
    };
    el("message").hidden = true;
    el("hud").hidden = true;
    panel.show(duel, save.duels);
    music.play("pages", 0.83, -4);
  }

  function end() {
    active = undefined;
    effects.hide();
    neighbours.pose(-1, 0, 0, 0);
    traveler.resetInputs();
    panel.hide();
    el("hud").hidden = false;
  }

  function answer(action: string) {
    if (!active) {
      return;
    }
    const { duel } = active;
    const { phase, rival } = duel;
    if (action === "cast") {
      if (duel.cast()) {
        traveler.face(origin);
        music.play("wand", 1.23);
        // The player can leave even while the finishing spell is in flight.
        if (duel.hits === goal && !save.duels.includes(duel.index)) {
          save.duels.push(duel.index);
          store();
        }
        panel.show(duel, save.duels);
      }
    } else if (action === "stay" || action === "retry") {
      duel.start();
      panel.show(duel, save.duels);
      music.play("lift", 0.73, -6);
    } else {
      end();
      if (action === "leave" || (action === "retreat" && phase === "choice")) {
        ui.notify(rival.name + " · " + rival.farewell, 3800);
      }
    }
  }

  function transition(duel: Duel) {
    switch (duel.phase) {
      case "attack":
        music.play("wand", 0.68 + duel.index * 0.09, -2);
        break;
      case "hurt":
        world.burst(target, duel.rival.colour, 56, 0.87, 0.78);
        music.play("pages", 0.6);
        break;
      case "won":
        world.celebrate();
        music.play("seal");
        break;
      case "lost":
        music.play("pages", 0.73);
        break;
    }
    panel.show(duel, save.duels);
  }

  function animate(duel: Duel) {
    const { phase, age, index } = duel;
    const charge = phase === "charge" ? smoothstep(age, 0, duel.windup) : 0;
    const attacking = phase === "attack";
    const counter = phase === "counter";
    const attack = attacking ? 1 - smoothstep(age, 0.18, 0.85) : charge;
    const guard = counter ? 1 - smoothstep(age, 0.19, 0.71) : 0;
    const recoil = counter
      ? smoothstep(age, 0.26, 0.4) * (1 - smoothstep(age, 0.45, 0.95))
      : 0;
    const defeat = phase === "won" ? smoothstep(age, 0, 0.62) : 0;
    neighbours.pose(index, attack, recoil, defeat);
    let travel = -1;
    if (attacking) {
      travel = age / duel.flight;
      panel.timeLeft(1 - travel);
    } else if (counter && age < shieldTime) {
      travel = lerp(duel.intercepted, 0.89, age / shieldTime);
    }
    effects.update(world.elapsed, index, origin, target, charge, travel, guard);
  }

  function update(dt: number) {
    if (!active) {
      return;
    }
    const { duel, frame, actor, started } = active;
    origin
      .set(0, 1.82, -0.634)
      .applyQuaternion(actor.quaternion)
      .add(actor.position);
    target.copy(traveler.pos);
    target.y += 1.06;
    const { phase, age } = duel;
    duel.tick(dt);
    if (phase !== duel.phase) {
      transition(duel);
    }
    if (phase === "counter" && age < shieldTime && duel.age >= shieldTime) {
      world.enchant(origin);
      music.play("star", 0.74 + duel.hits * 0.13, -4);
    }
    animate(duel);
    frame(world.elapsed - started, duel.talking, dt);
  }

  return {
    begin,
    update,
    get active() {
      return !!active;
    },
    key(event: KeyboardEvent) {
      if (!active) {
        return false;
      }
      panel.key(event);
      return true;
    },
  };
}
