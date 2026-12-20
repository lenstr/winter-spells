import * as T from "three";
import { mist, vec } from "../art";
import { reefCrab, reefShark } from "./beasts";
import type { Encounter, RescueMission } from "./rescue";

const { smoothstep, lerp } = T.MathUtils;

function glow(color: number, size: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: mist,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

function castLight(root: T.Group) {
  const pulse = glow(0x75fff9, 1);
  const flash = glow(0xfafde1, 1);
  const ring = new T.Mesh(
    new T.TorusGeometry(1, 0.038, 6, 36),
    new T.MeshBasicMaterial({
      color: 0x8cffff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  const bolt = new T.Mesh(
    new T.CylinderGeometry(0.024, 0.012, 1, 7).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial({
      color: new T.Color(0.68, 3.8, 4.2),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  const group = new T.Group();
  group.add(pulse, flash, ring, bolt);
  group.visible = false;
  root.add(group);
  let age = 1;
  const start = vec();
  const end = vec();
  let wand: T.Object3D | undefined;
  function fire(from: T.Object3D, to: T.Vector3) {
    wand = from;
    end.copy(to);
    age = 0;
    group.visible = true;
    ring.position.copy(to);
  }
  function update(dt: number, camera: T.PerspectiveCamera) {
    if (!wand || !group.visible) {
      return;
    }
    wand.getWorldPosition(start);
    age = Math.min(1, age + dt * 2.35);
    const travel = smoothstep(age, 0, 0.38);
    pulse.position.lerpVectors(start, end, travel);
    flash.position.copy(pulse.position);
    bolt.position.lerpVectors(start, end, travel * 0.5);
    bolt.lookAt(end);
    bolt.scale.z = start.distanceTo(end) * travel;
    bolt.material.opacity = 1 - smoothstep(age, 0.32, 0.82);
    ring.quaternion.copy(camera.quaternion);
    ring.scale.setScalar(Math.max(0.001, age - 0.18) * 1.6);
    ring.material.opacity = 1 - age;
    flash.scale.setScalar(1.23 * (1 - age));
    pulse.scale.setScalar((1 + 2 * travel) * (1 - age));
    group.visible = age < 1;
  }
  return {
    fire,
    update,
    reset() {
      group.visible = false;
      wand = undefined;
    },
  };
}

function sharkPose(enemy: T.Group, fight: Encounter) {
  const { elapsed, cycle, charge, impact, period } = fight;
  const side = cycle % 2 === 0 ? -1 : 1;
  const emerge = smoothstep(elapsed, 1.31, 2.4);
  const retreat = smoothstep(elapsed, impact + 0.12, period - 0.21);
  const patrol = smoothstep(elapsed, 2, impact - 0.3);
  const windUp = smoothstep(elapsed, impact - 1.6, impact - 0.51);
  const depth = lerp(-73, -67.75, emerge);
  const x = side * lerp(5.2, -1.7, patrol);
  const striking = lerp(x, 0, charge);
  enemy.position.set(
    lerp(striking, -side * 5.12, retreat),
    -3.77 + 0.47 * Math.sin(elapsed * 2.17) - 0.28 * charge,
    lerp(depth, -73, retreat) + charge * 5.27,
  );
  enemy.rotation.y = -side * (1.12 * emerge * (1 - windUp) + 2.57 * retreat);
  enemy.rotation.x = 0.07 * Math.sin(elapsed * 2.4);
  enemy.rotation.z = 0;
  enemy.scale.setScalar(Math.min(emerge, 1 - retreat));
}

function crabPose(
  enemy: T.Group,
  fight: Encounter,
  index: number,
  spacing: number,
) {
  const time = fight.elapsed + fight.cycle * fight.period;
  const charge = index === fight.attacker ? fight.charge : 0;
  const x = (index - 1) * spacing + 0.47 * Math.sin(time * 1.42 + index);
  enemy.position.set(
    lerp(x, 0, charge),
    -3.57 + 0.31 * Math.sin(time * 1.95 + index * 2) + (index === 1 ? 0.83 : 0),
    -49.45 + 0.59 * Math.cos(time * 1.65 + index) + charge * 4.29,
  );
  enemy.rotation.set(
    0.09 * Math.sin(time * 2.1),
    -x * 0.092,
    0.09 * Math.sin(time * 2.6 + index),
  );
  enemy.scale.setScalar(1);
}

export function beasts(root: T.Group) {
  const crabs = [0, 1, 2].map(reefCrab);
  const shark = reefShark();
  const flare = castLight(root);
  const warning = glow(0xff6435, 4.75);
  const spot = new T.PointLight(0xff713b, 0, 6);
  const guards = crabs.map((crab) => crab.root);
  for (const creature of [warning, shark.root, ...guards]) {
    creature.visible = false;
  }
  root.add(warning, spot, shark.root, ...guards);
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const point = vec();
  const focus = vec();
  const battleEye = vec();
  const start = new T.PerspectiveCamera();
  let active: Encounter | undefined;
  let age = 0;
  let escapeAge = 0;
  const escapeStart = vec();
  const escapeGoal = vec();
  const direction = new T.Quaternion();
  const lastEye = vec();
  const lastLook = new T.Quaternion();

  function victory(
    fight: Encounter,
    camera: T.PerspectiveCamera,
    t: number,
    dt: number,
  ) {
    if (escapeAge === 0) {
      escapeStart.copy(shark.root.position);
      escapeGoal.set(escapeStart.x > 0 ? 5.2 : -5.2, -4.05, -76.8);
      direction.copy(shark.root.quaternion);
    }
    escapeAge += dt;
    const isShark = fight.wave === "shark";
    const duration = isShark ? 1.4 : 0.62;
    if (escapeAge >= duration) {
      active = undefined;
      return;
    }
    const progress = escapeAge / duration;
    const blend = smoothstep(progress, 0.14, 1);
    camera.position.lerp(lastEye, 1 - blend);
    camera.quaternion.slerp(lastLook, 1 - blend);
    camera.updateMatrixWorld();
    if (isShark) {
      shark.root.visible = true;
      shark.root.position.lerpVectors(
        escapeStart,
        escapeGoal,
        smoothstep(progress, 0.06, 1),
      );
      shark.root.lookAt(escapeGoal);
      shark.root.quaternion.slerp(direction, 1 - smoothstep(progress, 0, 0.4));
      shark.root.scale.setScalar(1 - smoothstep(progress, 0.51, 1));
      shark.update(t * 1.65, 0, 1 - smoothstep(progress, 0, 0.4));
    } else {
      for (const [index, crab] of crabs.entries()) {
        const size = fight.targets[index].hit * (1 - progress);
        crab.root.visible = size > 0.01;
        crab.root.scale.setScalar(size);
        crab.root.position.y -= dt * 2.8;
      }
    }
  }

  function frame(fight: Encounter, camera: T.PerspectiveCamera, dt: number) {
    if (active !== fight) {
      start.copy(camera, false);
      active = fight;
      age = 0;
    }
    age += dt;
    const blend = T.MathUtils.smootherstep(age, 0, 0.5);
    const { z } = fight.station;
    const portrait = camera.aspect < 0.92;
    const distance = portrait ? 5.12 : 3.95;
    // Keep the wand in the lower left and all three click targets clear
    // of the hero, even when two narrow viewports share the screen.
    const recoil = fight.hurt * 0.086;
    battleEye.set(
      portrait ? 0.93 : 2.41,
      -1.53 + recoil * Math.sin(age * 39),
      z + distance,
    );
    focus.set(0, -3.84, z - 6);
    camera.position.copy(battleEye);
    camera.lookAt(focus);
    camera.position.lerp(start.position, 1 - blend);
    camera.quaternion.slerp(start.quaternion, 1 - blend);
    camera.updateMatrixWorld();
  }

  function update(
    mission: RescueMission,
    camera: T.PerspectiveCamera,
    t: number,
    dt: number,
  ) {
    if (!active && !mission.battle) {
      return;
    }
    flare.update(dt, camera);
    warning.visible = false;
    spot.intensity = 0;
    shark.root.visible = false;
    for (const crab of crabs) {
      crab.root.visible = false;
    }
    const fight = mission.battle;
    if (!fight) {
      if (active?.won) {
        victory(active, camera, t, dt);
      } else {
        reset();
      }
      return;
    }
    frame(fight, camera, dt);
    lastEye.copy(camera.position);
    lastLook.copy(camera.quaternion);
    escapeAge = 0;
    const isShark = fight.wave === "shark";
    const models = isShark ? [shark] : crabs;
    for (const [index, creature] of models.entries()) {
      const { energy, hit } = fight.targets[index];
      const body = creature.root;
      if (fight.hidden || (!energy && !hit)) {
        continue;
      }
      if (isShark) {
        sharkPose(body, fight);
      } else {
        crabPose(
          body,
          fight,
          index,
          lerp(2.57, 3.54, smoothstep(camera.aspect, 0.64, 1.24)),
        );
      }
      body.visible = body.scale.x > 0.01;
      body.position.z -= 0.46 * hit;
      body.rotation.z += Math.sin(hit * Math.PI) * 0.27;
      if (!energy) {
        body.scale.multiplyScalar(hit);
      }
      const attacks = index === fight.attacker;
      const urgent = attacks && fight.warning;
      if (urgent) {
        warning.visible = true;
        warning.position.copy(body.position);
        warning.position.z -= isShark ? 1.15 : 0.38;
        warning.material.opacity = 0.8 + 0.2 * Math.sin(16 * t);
        spot.position.copy(body.position);
        spot.position.z += 1.67;
        spot.intensity = 8 + 4 * Math.sin(14 * t);
      }
      creature.update(t, urgent ? 1 : attacks ? fight.charge : 0, hit);
    }
  }

  function click(
    camera: T.PerspectiveCamera,
    x: number,
    y: number,
    tip: T.Object3D,
  ) {
    if (!active || active.hidden || age < 0.42 || !active.shield) {
      return;
    }
    pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
    ray.layers.mask = camera.layers.mask;
    ray.setFromCamera(pointer, camera);
    const models = active.wave === "shark" ? [shark] : crabs;
    let closest = Infinity;
    let target = -1;
    for (const [index, { root }] of models.entries()) {
      if (!root.visible || !active.targets[index].energy) {
        continue;
      }
      const collision = ray.intersectObject(root, true)[0];
      if (collision && collision.distance < closest) {
        closest = collision.distance;
        target = index;
        point.copy(collision.point);
      }
    }
    if (target >= 0 && active.hit(target)) {
      flare.fire(tip, point);
      return point;
    }
  }
  function reset() {
    active = undefined;
    warning.visible = false;
    spot.intensity = 0;
    shark.root.visible = false;
    for (const crab of guards) {
      crab.visible = false;
    }
    flare.reset();
  }

  return { update, click, reset };
}
