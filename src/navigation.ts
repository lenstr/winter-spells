import * as T from "three";
import { vec, shadow, paint } from "./art";
import { outsideBlocks } from "./grounds";
import { constrain, floorHeight, type Place } from "./rules";
import { createWizard, createFox } from "./characters";

function printTrail() {
  const shape = paint(128, (ctx) => {
    ctx.fillStyle = "#696796";
    ctx.beginPath();
    ctx.roundRect(32, 12, 64, 69, 32);
    ctx.roundRect(36, 85, 56, 30, 8);
    ctx.fill();
  });
  const prints = Array.from({ length: 34 }, () => {
    const r = new T.Mesh(
      new T.PlaneGeometry(0.172, 0.307),
      new T.MeshBasicMaterial({
        transparent: true,
        map: shape,
        depthWrite: false,
        opacity: 0,
      }),
    );
    r.rotation.order = "YXZ";
    r.rotation.x = -Math.PI / 2;
    return r;
  });
  let index = 0;
  const last = vec();
  function update(dt: number, pos: T.Vector3, yaw: number) {
    if (last.distanceTo(pos) > 0.57 && pos.y < 0.01) {
      const p = prints[index % prints.length];
      p.position.copy(pos);
      const shift = index % 2 ? 0.13 : -0.13;
      p.position.x += shift * Math.cos(yaw);
      p.position.z -= shift * Math.sin(yaw);
      p.position.y = 0.006;
      p.rotation.y = yaw;
      p.material.opacity = 0.29;
      last.copy(pos);
      index++;
    }
    for (const p of prints) {
      p.material.opacity = Math.max(0, p.material.opacity - dt * 0.032);
    }
  }
  const root = new T.Group();
  root.add(...prints);
  return { root, update };
}

export function travelers(scene: T.Scene, camera: T.PerspectiveCamera) {
  const heroes = [createWizard(0), createWizard(1)];
  const fox = createFox();
  const print = printTrail();
  let wizard = heroes[0];
  const pos = vec();
  const underFoot = shadow(1.41, 0.84, 0.83),
    paw = shadow(1.03, 0.68, 0.86);
  const wizardGroup = new T.Group();
  wizardGroup.add(...heroes.map((hero) => hero.root));
  scene.add(wizardGroup, fox.root, underFoot, paw, print.root);
  const pupils = [createWizard(2), createWizard(1)];
  const tracks: T.Object3D[] = [];
  const school = new T.Group();
  for (const [i, pupil] of pupils.entries()) {
    const mark = shadow(1.3, 1, 0.75);
    mark.position.set(i ? 6.62 : -9.35, 0.014, i ? 6.14 : 3.74);
    pupil.root.position.copy(mark.position);
    pupil.root.rotation.y = i ? 1.13 : -0.98;
    pupil.root.scale.setScalar(i ? 0.863 : 0.951);
    school.add(pupil.root, mark);
    tracks.push(mark);
  }
  scene.add(school);
  let yaw = 0,
    tilt = 0,
    range = 5,
    bodyYaw = 0,
    walk = 0;
  let aim = 0,
    wandPose = 0;
  const velocity = vec(),
    castTarget = vec(),
    view = vec();
  const keys = new Set<string>();
  const stick = new T.Vector2();
  const clamp = T.MathUtils.clamp;
  function hero(id: number) {
    wizard = heroes[id];
    heroes.forEach((h, j) => (h.root.visible = j === id));
  }
  function face(target: T.Vector3) {
    castTarget.copy(target);
    aim = 0.63;
  }
  function reset(place: Place, at?: T.Vector3) {
    const outdoors = place === "yard";
    pos.copy(at ?? (outdoors ? vec(-1.78, 0, 11.02) : vec(-1.49, 0, 3.54)));
    yaw = bodyYaw = 0;
    tilt = outdoors ? 0.176 : 0.02;
    range = outdoors ? 5.18 : 4.97;
    wizardGroup.rotation.y = bodyYaw;
    velocity.setScalar(0);
    aim = walk = wandPose = 0;
    arm = 1;
    fox.root.position.copy(pos).add(vec(1.76, 0, -1.62));
    fox.root.rotation.y = 2.2;
    school.visible = print.root.visible = outdoors;
    view.copy(pos);
  }
  function orbit(x: number, y: number) {
    yaw -= x * 0.0056;
    tilt = clamp(tilt - y * 0.0047, -0.82, 0.44);
  }
  function zoom(d: number) {
    range = clamp(range + d * 0.004, 3.22, 7.15);
  }
  function resetInputs() {
    keys.clear();
    stick.set(0, 0);
  }
  function blocked(point: T.Vector3, place: Place) {
    const { x, y, z } = point;
    if (place !== "yard") {
      const nearWall = Math.hypot(x, z) > 8.62;
      const orrery = place === "stars" && Math.hypot(x, z + 3) < 2.78;
      const post =
        place === "bells" && Math.hypot(Math.abs(x) - 4.35, z + 3) < 0.66;
      return nearWall || orrery || post;
    }
    const edge = Math.abs(x) > 13.83 || z > 17.97 || z < -17.73;
    const terrace = z < -11.65 && Math.abs(x) > 3.05 && y < 5.13;
    const railing =
      z <= 0.4 &&
      z >= -12.4 &&
      Math.abs(Math.abs(x) - (4.31 + z / 12)) < 0.61 &&
      y < 2.45 - z / 3;
    const stairs = z < 0 && Math.abs(x) < 4.4 && floorHeight(x, z) > y - 0.39;
    const tree = outsideBlocks.some(
      ([cx, cz, r]) => r > 1 && Math.hypot(x - cx, z - cz) < r,
    );
    return edge || terrace || railing || stairs || tree;
  }
  let arm = 1;
  function follow(place: Place, dt: number) {
    const yard = place === "yard";
    const offset = camera.aspect > 1.17 ? (yard ? 1.42 : 1.49) : 0.5;
    const pivot = vec(0, 1.63, 0).add(pos);
    const lateral = vec(Math.cos(yaw), 0, -Math.sin(yaw));
    const backward = vec(Math.sin(yaw), 0, Math.cos(yaw));
    const distance = range * Math.cos(tilt);
    const desired = pivot
      .clone()
      .addScaledVector(backward, distance)
      .addScaledVector(lateral, offset);
    desired.y = pos.y + (yard ? 2.16 : 2.06) - Math.sin(tilt) * (range - 1);
    let reach = 1;
    const probe = vec();
    for (let step = 1; step <= 40; step++) {
      probe.lerpVectors(pivot, desired, step / 40);
      if (blocked(probe, place)) {
        reach = (step - 1) / 40;
        break;
      }
    }
    // Move in before a wall can cover the hero, ease out once it is clear.
    arm = Math.min(reach, T.MathUtils.damp(arm, reach, 9, dt));
    view.lerpVectors(pivot, desired, arm);
    const close = 1 - T.MathUtils.smoothstep(arm * distance, 1, 4.78);
    view.y = Math.max(pos.y + 0.63, view.y) + 1.55 * close;
    camera.position.copy(view);
    camera.rotation.order = "YXZ";
    const portraitAssist = yard
      ? 0
      : 1 - T.MathUtils.smoothstep(camera.aspect, 0.6, 1.17);
    camera.rotation.y = yaw - portraitAssist * 0.085 * arm;
    const lookDown = -Math.atan2(
      view.y - pos.y - 1.17,
      Math.max(0.22, distance * arm),
    );
    camera.rotation.x = T.MathUtils.lerp(tilt * 0.62, lookDown, close);
    camera.updateMatrixWorld();
  }
  function walkFrame(t: number, dt: number, place: Place, channel: boolean) {
    const held = (...codes: string[]) =>
      Number(codes.some((code) => keys.has(code)));
    yaw += dt * 1.97 * (held("KeyQ", "ArrowLeft") - held("KeyE", "ArrowRight"));
    const move = vec(
      held("KeyD") - held("KeyA") + stick.x,
      0,
      held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp") + stick.y,
    );
    if (move.lengthSq() > 1) {
      move.normalize();
    }
    const top =
      held("ShiftLeft", "ShiftRight") || stick.length() > 0.91 ? 6.1 : 3.64;
    move.applyAxisAngle(T.Object3D.DEFAULT_UP, yaw).multiplyScalar(top);
    velocity.lerp(move, 1 - Math.exp(-dt * 14));
    const next = pos.clone().addScaledVector(velocity, dt);
    constrain(next, pos, place, outsideBlocks);
    next.y = place === "yard" ? floorHeight(next.x, next.z) : 0;
    const speed = Math.min(
      1,
      pos.distanceTo(next) / Math.max(0.0001, dt * 5.4),
    );
    walk = T.MathUtils.damp(walk, speed, 13, dt);
    pos.copy(next);
    if (velocity.lengthSq() > 0.05) {
      bodyYaw = Math.atan2(-velocity.x, -velocity.z);
    }
    aim = Math.max(0, aim - dt);
    if (aim > 0.1 || channel) {
      bodyYaw = Math.atan2(pos.x - castTarget.x, pos.z - castTarget.z);
    }
    const delta = bodyYaw - wizardGroup.rotation.y;
    wizardGroup.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16));
    wizardGroup.position.copy(pos);
    wandPose = T.MathUtils.damp(
      wandPose,
      channel || aim > 0.27 ? 1 : 0,
      18,
      dt,
    );
    const footfall = wizard.update(t, walk, wandPose);
    const friend = fox.root.position;
    const goal = pos
      .clone()
      .add(vec(1.76, 0, -1.62).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw));
    const gap = friend.distanceTo(goal);
    if (gap > 0.14) {
      const old = friend.clone();
      friend.lerp(goal, 1 - Math.exp(-dt * 3.35));
      constrain(friend, old, place, outsideBlocks);
      const heading =
        Math.atan2(old.x - friend.x, old.z - friend.z) - fox.root.rotation.y;
      fox.root.rotation.y +=
        Math.atan2(Math.sin(heading), Math.cos(heading)) * Math.min(1, dt * 7);
    }
    if (gap > 5.3) {
      friend.copy(pos);
    }
    friend.y = place === "yard" ? floorHeight(friend.x, friend.z) : 0;
    fox.update(t, Math.min(1, Math.max(0, gap - 0.14)));
    underFoot.position.copy(pos);
    paw.position.copy(friend);
    for (const mark of [underFoot, paw]) {
      mark.position.y += 0.023;
      mark.rotation.x =
        -Math.PI / 2 +
        (mark.position.y > 0.03 && mark.position.y < 4 ? 0.322 : 0);
    }
    if (place === "yard") {
      print.update(dt, pos, bodyYaw);
      const student = pupils[0];
      const phase = t * 0.62;
      const stride = Math.cos(phase);
      student.root.position.set(
        -7.12 + 2.35 * Math.sin(phase),
        0.006,
        2.77 + 0.84 * stride,
      );
      student.root.rotation.y = Math.atan2(
        -2.35 * stride,
        0.84 * Math.sin(phase),
      );
      tracks[0].position.copy(student.root.position);
      student.update(t, 0.28 + 0.26 * Math.abs(stride), 0);
      const watcher = pupils[1];
      watcher.root.rotation.y = 1.38 + 0.53 * Math.cos(t * 0.74);
      watcher.update(t + 1, 0, Math.max(0, Math.sin(t * 1.36 + 3)));
    }
    follow(place, dt);
    return footfall;
  }
  return {
    pos,
    keys,
    stick,
    hero,
    face,
    reset,
    orbit,
    zoom,
    resetInputs,
    walkFrame,
    tip: () => wizard.tip.getWorldPosition(vec()),
  };
}
