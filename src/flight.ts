import * as T from "three";
import { vec } from "./art";
import {
  canSummon,
  clearance,
  distance,
  type pathways,
  type Point,
} from "./land";
import { createSteed } from "./steed";

const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;
export const roost = { x: 3, z: 25 };
export function createFlight(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  hero: T.Group,
  pos: T.Vector3,
  paths: ReturnType<typeof pathways>,
) {
  const mount = createSteed();
  const body = mount.root;
  body.position.set(roost.x, 0, roost.z);
  body.rotation.order = "YXZ";
  body.rotation.y = 0.56;
  scene.add(body);
  const velocity = vec();
  const startView = vec();
  const startRotation = new T.Quaternion();
  let active = false;
  let lift = 0;
  let targetHeight = 0;
  let bank = 0;
  let landing: Point | undefined;
  let age = 0;
  let returnTime = 0;
  let speed = 0;
  let yaw = 0;
  let pitch = 0.37;
  const deltaAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  function launch(heading: number) {
    if (active || !canSummon(pos.x, pos.z) || !paths.free(pos.x, pos.z, 0.65)) {
      return false;
    }
    active = true;
    age = 0;
    lift = 0;
    yaw = heading;
    pitch = 0.37;
    targetHeight = 17;
    velocity.setScalar(0);
    landing = undefined;
    startView.copy(camera.position);
    startRotation.copy(camera.quaternion);
    body.visible = true;
    body.position.copy(pos);
    body.rotation.set(0, yaw, 0);
    mount.seat.add(hero);
    hero.rotation.set(0, 0, 0);
    hero.position.set(0, -1.58, 0);
    return true;
  }
  function land(destination: Point & { angle?: number } = pos) {
    if (active && !landing) {
      const lateral = destination.angle;
      const offset =
        lateral === undefined
          ? pos
          : {
              x: destination.x - 4.1 * Math.cos(lateral),
              z: destination.z + 4.1 * Math.sin(lateral),
            };
      landing = paths.nearest(offset, true);
    }
  }
  function orbit(dx: number, dy: number) {
    yaw -= dx * 0.0056;
    pitch = clamp(pitch + dy * 0.004, -0.12, 1.04);
  }
  function idle(t: number, dt: number) {
    body.visible = distance(pos, body.position) < 56;
    if (body.visible) {
      mount.update(t, 0, 0, 0);
    }
    // Ease back into the walking camera after dismounting.
    if (returnTime > 0) {
      returnTime = Math.max(0, returnTime - dt);
      const amount = T.MathUtils.smoothstep(returnTime, 0, 0.62);
      camera.position.lerp(startView, amount);
      camera.quaternion.slerp(startRotation, amount);
      camera.updateMatrixWorld();
    }
  }
  function update(
    t: number,
    dt: number,
    keys: Set<string>,
    stick: T.Vector2,
    goal?: T.Vector3,
  ) {
    age += dt;
    const held = (...list: string[]) =>
      Number(list.some((code) => keys.has(code)));
    const turn =
      held("KeyA", "ArrowLeft", "KeyQ") -
      held("KeyD", "ArrowRight", "KeyE") -
      stick.x;
    const forward =
      held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown") - stick.y;
    const rise = held("Space") - held("KeyC", "ControlLeft", "ControlRight");
    const cruise = held("ShiftLeft", "ShiftRight") ? 25 : 16;
    const speedGoal = clamp(forward, -0.65, 1) * cruise;
    const desired = vec();
    let turnRate = turn * 1.72;
    const gap = landing ? distance(pos, landing) : Infinity;
    if (landing) {
      desired.set(landing.x - pos.x, 0, landing.z - pos.z);
      desired.multiplyScalar(Math.min(3, 19 / Math.max(0.001, gap)));
      if (gap > 1.5) {
        const heading = Math.atan2(-desired.x, -desired.z);
        turnRate = clamp(deltaAngle(heading - yaw) * 4, -2.8, 2.8);
      } else {
        turnRate = 0;
      }
    } else {
      // Gentle heading and height assistance close to the active race ring.
      if (goal && forward > 0 && !turn) {
        const heading = Math.atan2(pos.x - goal.x, pos.z - goal.z);
        const delta = deltaAngle(heading - yaw);
        if (Math.abs(delta) < 0.48) {
          turnRate = delta * 3.1;
        }
      }
      yaw += turnRate * dt;
      desired.set(-Math.sin(yaw) * speedGoal, 0, -Math.cos(yaw) * speedGoal);
      if (goal && !rise) {
        targetHeight = damp(targetHeight, goal.y - 1.6, 2.4, dt);
      } else {
        targetHeight = clamp(targetHeight + rise * dt * 14, 5, 72);
      }
    }
    if (landing) {
      yaw += turnRate * dt;
    }
    bank = damp(bank, clamp((turnRate * speed) / 1.82, -1, 1), 4.6, dt);
    velocity.lerp(desired, 1 - Math.exp(-dt * (landing ? 8 : 4)));
    const top = clearance(pos.x, pos.z);
    const approach = !!landing && gap < 0.7;
    const minHeight = Math.max(
      top,
      clearance(pos.x + velocity.x * 0.5, pos.z + velocity.z * 0.5),
    );
    const aim = approach ? 0 : Math.max(targetHeight, minHeight);
    const launchPower = T.MathUtils.smoothstep(age, 0.08, 0.48);
    const step = clamp((aim - pos.y) * 3, -13, 23 * launchPower) * dt;
    pos.y = Math.max(0, pos.y + step);
    if (pos.y > top - 0.8 && age > 0.4 && !approach) {
      pos.x = clamp(pos.x + velocity.x * dt, -78, 78);
      pos.z = clamp(pos.z + velocity.z * dt, -68, 82);
    }
    lift = T.MathUtils.smoothstep(pos.y, 0, 3.8);
    speed = velocity.length() / 25;
    body.position.copy(pos);
    body.position.y += lift * 0.19 * Math.sin(t * 2.7);
    body.rotation.set(
      clamp((step / dt) * 0.014, -0.18, 0.19),
      yaw,
      bank * 0.38,
    );
    mount.update(t, lift, speed, bank);
    hero.position.y = -0.52 - (1 - T.MathUtils.smoothstep(age, 0, 0.34)) * 0.98;
    const back = 10.4 + speed * 2.4 + (camera.aspect < 1 ? 3.5 : 0);
    const arm = back * Math.cos(pitch);
    const focus = vec(pos.x, pos.y + 2.42, pos.z);
    if (goal) {
      const lookAhead = clamp(
        (goal.y - pos.y - 1.6) / Math.max(14, distance(pos, goal)),
        -0.24,
        0.26,
      );
      focus.y += lookAhead * 6.4;
    }
    camera.position.set(
      pos.x + arm * Math.sin(yaw),
      pos.y + 3.1 + back * Math.sin(pitch),
      pos.z + arm * Math.cos(yaw),
    );
    focus.x -= Math.sin(yaw) * 4.8;
    focus.z -= Math.cos(yaw) * 4.8;
    camera.lookAt(focus);
    camera.rotateZ(bank * 0.053);
    const ease = 1 - T.MathUtils.smoothstep(age, 0, 1.18);
    // Keep the rider in frame while the camera pulls back to reveal the wings.
    camera.position.lerp(startView, ease);
    camera.position.y += ease * pos.y;
    camera.quaternion.slerp(startRotation, ease);
    camera.updateMatrixWorld();
    if (landing && approach && pos.y < 0.12) {
      body.position.set(landing.x, 0, landing.z);
      body.rotation.set(0, yaw, 0);
      const next = paths.dismount(landing, yaw);
      pos.set(next.x, 0, next.z);
      scene.add(hero);
      hero.position.copy(pos);
      hero.rotation.set(0, yaw, 0);
      startView.copy(camera.position);
      startRotation.copy(camera.quaternion);
      returnTime = 0.62;
      active = false;
      landing = undefined;
    }
  }
  return {
    launch,
    land,
    orbit,
    update,
    idle,
    body,
    get active() {
      return active;
    },
    get landing() {
      return !!landing;
    },
    get yaw() {
      return yaw;
    },
    get speed() {
      return speed;
    },
    get bank() {
      return bank;
    },
  };
}
