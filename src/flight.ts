import * as T from "three";
import { vec } from "./art";
import { elevation } from "./estate/layout";
import {
  canSummon,
  clearance,
  floorHeight,
  trackOffset,
  distance,
  type pathways,
  type Point,
} from "./land";
import { createSteed } from "./steed";
import {
  inPass,
  landingSite,
  moveInSky,
  nearestStop,
  nextBeacon,
  overflightHeight,
  type AirStop,
} from "./skyway/plan";

const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;
export const roost = { x: 3, z: 25 };
export function createFlight(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  hero: T.Group,
  pos: T.Vector3,
  paths: ReturnType<typeof pathways>,
  second = false,
) {
  const mount = createSteed(second);
  const body = mount.root;
  body.position.set(roost.x, 0, roost.z);
  body.rotation.order = "YXZ";
  body.rotation.y = 0.56;
  scene.add(body);
  const velocity = vec();
  const startView = vec();
  const mountingFrom = vec();
  const dismountFrom = vec();
  const birdFrom = vec();
  let approachOnFoot = false;
  let gust = 0;
  let boost = 0;
  let momentum = 0;
  const startRotation = new T.Quaternion();
  let active = false;
  let lift = 0;
  let targetHeight = 0;
  let bank = 0;
  let landing: Point | undefined;
  let voyage: AirStop | undefined;
  const roofHeight = (x: number, z: number) =>
    Math.max(clearance(x, z), overflightHeight(x, z));
  let age = 0;
  let returnTime = 0;
  let speed = 0;
  let yaw = 0;
  let pitch = 0.37;
  const deltaAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  function reset() {
    active = false;
    voyage = undefined;
    landing = undefined;
    returnTime = 0;
    bank = 0;
    gust = 0;
    speed = 0;
    hero.scale.setScalar(1);
    hero.rotation.set(0, 0, 0);
    if (hero.parent !== scene) {
      scene.add(hero);
    }
    body.position.set(roost.x, 0, roost.z);
    body.rotation.set(0, 0.56, 0);
    body.scale.setScalar(1);
    body.visible = true;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
  }
  function launch(heading: number, fromTown = false) {
    if (
      active ||
      (!fromTown &&
        (!canSummon(pos.x, pos.z) || !paths.free(pos.x, pos.z, 0.65)))
    ) {
      return false;
    }
    active = true;
    age = 0;
    lift = 0;
    yaw = heading;
    pitch = 0.37;
    targetHeight = pos.y + 17;
    velocity.setScalar(0);
    landing = undefined;
    startView.copy(camera.position);
    startRotation.copy(camera.quaternion);
    approachOnFoot = body.visible && distance(body.position, pos) < 4.4;
    mountingFrom.copy(pos);
    birdFrom.copy(body.position);
    returnTime = 0;
    boost = 0;
    momentum = 0;
    body.visible = true;
    body.position.copy(pos);
    body.rotation.set(0, yaw, 0);
    mount.seat.add(hero);
    hero.rotation.set(0, 0, 0);
    hero.scale.setScalar(1);
    hero.position.set(0, -1.58, 0);
    return true;
  }
  function flyTo(stop: AirStop) {
    if (!active || (landing && voyage === undefined)) {
      return;
    }
    voyage = stop;
    landing = landingSite(stop);
  }
  function steer() {
    if (voyage === undefined || !landing || distance(pos, landing) < 7) {
      return;
    }
    voyage = undefined;
    landing = undefined;
    targetHeight = pos.y;
  }
  function land(destination: Point & { angle?: number } = pos) {
    if (active && !landing && destination === pos && inPass(pos)) {
      flyTo(nearestStop(pos));
      return;
    }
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
    gust = clamp(gust - dx * 0.017, -1, 1);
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
      const amount = T.MathUtils.smootherstep(returnTime, 0, 0.62);
      const hop = Math.sin(Math.PI * amount);
      hero.position.lerp(dismountFrom, amount);
      hero.position.y += 0.417 * hop;
      hero.rotation.z = -0.114 * hop;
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
    if (
      voyage !== undefined &&
      (Math.abs(turn) > 0.1 || Math.abs(forward) > 0.1 || rise)
    ) {
      steer();
    }
    boost = Math.max(0, boost - dt);
    const surge = T.MathUtils.smoothstep(boost, 0, 1.14);
    const wind =
      T.MathUtils.smoothstep(pos.x, 78, 228) *
      (1 - T.MathUtils.smoothstep(pos.z, 80, 113));
    const cruise =
      (held("ShiftLeft", "ShiftRight") ? 25 + 35 * wind : 16 + 21 * wind) +
      3.85 * surge;
    const speedGoal = clamp(forward, -0.65, 1) * cruise;
    const desired = vec();
    let turnRate = turn * 1.72;
    const gap = landing ? distance(pos, landing) : Infinity;
    if (landing) {
      const beacon = nextBeacon(pos, landing);
      desired.set(beacon.x - pos.x, 0, beacon.z - pos.z);
      const cruiseSpeed =
        voyage !== undefined || inPass(pos)
          ? 19 + 36 * T.MathUtils.smoothstep(gap, 28, 139)
          : 19;
      desired.multiplyScalar(
        Math.min(3, cruiseSpeed / Math.max(0.001, desired.length())),
      );
      if (gap > (voyage === undefined ? 1.5 : 12)) {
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
    gust = damp(gust, 0, 6.2, dt);
    const inertia = (turnRate / 1.82 + gust * 0.82) * Math.min(1, speed + 0.07);
    bank = damp(bank, clamp(inertia, -1, 1), 4.6, dt);
    velocity.lerp(desired, 1 - Math.exp(-dt * (landing ? 8 : 4)));
    const top = roofHeight(pos.x, pos.z);
    const approach = !!landing && gap < 0.7;
    const minHeight = Math.max(
      top,
      roofHeight(pos.x + velocity.x * 0.5, pos.z + velocity.z * 0.5),
    );
    const base = floorHeight(pos.x, pos.z);
    const cruising = voyage !== undefined;
    const journeyHeight = cruising
      ? T.MathUtils.lerp(21, 56, T.MathUtils.smoothstep(gap, 18, 141))
      : targetHeight;
    const aim = approach ? base : Math.max(journeyHeight, minHeight);
    const launchPower = T.MathUtils.smootherstep(age, 0.35, 0.77);
    const step = clamp((aim - pos.y) * 3, -13, 23 * launchPower) * dt;
    pos.y = Math.max(base, pos.y + step);
    if (pos.y > top - 0.8 && age > 0.4 && !approach) {
      moveInSky(pos, velocity.x * dt, velocity.z * dt, !!goal);
    }
    if (voyage !== undefined && gap < 12) {
      yaw += deltaAngle(-yaw) * (1 - Math.exp(-dt * 3));
    }
    const mounting = T.MathUtils.smootherstep(age, 0, 0.61);
    const spread = T.MathUtils.smootherstep(age, 0.21, 0.8);
    lift = Math.max(
      T.MathUtils.smoothstep(pos.y - base, 0, 3.8),
      age < 0.92 && !approach ? spread * 0.74 : 0,
    );
    speed = Math.min(1, velocity.length() / 25);
    momentum = damp(momentum, speed * lift, 3.6, dt);
    if (approachOnFoot && mounting < 1) {
      body.position.lerpVectors(birdFrom, pos, mounting);
    } else {
      body.position.copy(pos);
    }
    const size = approachOnFoot
      ? 1
      : 0.021 + 0.979 * T.MathUtils.smootherstep(age, 0.05, 0.387);
    body.scale.setScalar(size);
    hero.scale.setScalar(1 / size);
    body.position.y += lift * 0.19 * Math.sin(t * 2.7);
    body.rotation.set(
      clamp((step / dt) * 0.014, -0.18, 0.19),
      yaw,
      bank * 0.38,
    );
    mount.update(t, lift, speed, bank);
    hero.position.set(0, -0.52, 0);
    if (mounting < 1) {
      const inSaddle = mount.seat.worldToLocal(mountingFrom.clone());
      hero.position.lerp(inSaddle, 1 - mounting);
      hero.position.y += (Math.sin(Math.PI * mounting) * 0.378) / size;
      hero.rotation.z =
        (birdFrom.x > pos.x ? -1 : 1) * Math.sin(Math.PI * mounting) * 0.171;
    } else {
      hero.rotation.z = 0;
    }
    // Keep the low trailing camera on the rider's side of the viaduct
    // when climbing or descending beside a pier. Above the arches it can
    // swing freely to show the whole valley, even in portrait orientation.
    const fromRail = Math.abs(trackOffset(pos.x, pos.z));
    const nearRail = 1 - T.MathUtils.smoothstep(fromRail, 14, 24);
    const low = 1 - T.MathUtils.smoothstep(pos.y, 15, 27);
    const fullArm = 10.18 + momentum * 1.51 + (camera.aspect < 1 ? 3.5 : 0);
    const back = T.MathUtils.lerp(fullArm, 4.9, nearRail * low);
    // Look down towards the farmsteads while crossing the high pass.
    // Leave the map approaches and the foot of the valley at eye level.
    const overhead =
      T.MathUtils.smoothstep(pos.x, 75, 192) *
      T.MathUtils.smoothstep(pos.y, 24, 51);
    const viewPitch = pitch + 0.46 * overhead;
    const arm = back * Math.cos(viewPitch);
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
      pos.y + 3.1 + back * Math.sin(viewPitch),
      pos.z + arm * Math.cos(yaw),
    );
    const lookAhead = 4.8 - overhead * 1.52;
    focus.x -= Math.sin(yaw) * lookAhead;
    focus.z -= Math.cos(yaw) * lookAhead;
    camera.position.x -= bank * 1.711 * Math.cos(yaw);
    camera.position.z += bank * 1.711 * Math.sin(yaw);
    // The wings can clear a spire while the trailing camera is still below it.
    // Blend in this constraint after take-off so the launch remains at eye level.
    const airborne = T.MathUtils.smoothstep(pos.y - base, 7, 17);
    const eye = camera.position;
    const ground = inPass(pos) ? 0 : elevation(eye.x, eye.z);
    const roof = Math.max(clearance(eye.x, eye.z) - 1.4, ground + 3.5);
    camera.position.y += airborne * Math.max(0, roof - camera.position.y);
    // At the last landing strip the lens may be outside the walking
    // boundary even while the rider is standing on level ground.
    camera.position.y = Math.max(camera.position.y, ground + 1.3);
    camera.lookAt(focus);
    camera.rotateZ(bank * 0.084);
    const ease = 1 - T.MathUtils.smoothstep(age, 0, 1.18);
    // Keep the rider in frame while the camera pulls back to reveal the wings.
    camera.position.lerp(startView, ease);
    camera.position.y += ease * (pos.y - mountingFrom.y);
    camera.quaternion.slerp(startRotation, ease);
    camera.updateMatrixWorld();
    if (landing && approach && pos.y - base < 0.12) {
      body.position.set(
        landing.x,
        floorHeight(landing.x, landing.z),
        landing.z,
      );
      body.rotation.set(0, yaw, 0);
      body.scale.setScalar(1);
      hero.scale.setScalar(1);
      hero.getWorldPosition(dismountFrom);
      const next =
        voyage !== undefined
          ? { x: landing.x - 2.95, z: landing.z + 0.6 }
          : paths.dismount(landing, yaw);
      pos.set(next.x, floorHeight(next.x, next.z), next.z);
      scene.add(hero);
      hero.position.copy(pos);
      hero.rotation.set(0, yaw, 0);
      startView.copy(camera.position);
      startRotation.copy(camera.quaternion);
      returnTime = 0.62;
      active = false;
      voyage = undefined;
      landing = undefined;
    }
  }
  return {
    reset,
    launch,
    land,
    flyTo,
    steer,
    get voyage() {
      return voyage;
    },
    get remaining() {
      return landing ? distance(pos, landing) : 0;
    },
    orbit,
    update,
    idle,
    body,
    accelerate() {
      boost = 1.51;
    },
    get lift() {
      return lift;
    },
    get velocity() {
      return momentum;
    },
    get active() {
      return active;
    },
    get dismounting() {
      return returnTime > 0;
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
    get downstroke() {
      return mount.downstroke;
    },
    get bank() {
      return bank;
    },
  };
}
