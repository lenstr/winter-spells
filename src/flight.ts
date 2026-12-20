import * as T from "three";
import { vec } from "./art";
import { elevation } from "./estate/layout";
import {
  canSummon,
  clearance,
  flightLimit,
  floorHeight,
  trackOffset,
  distance,
  type pathways,
  type Point,
} from "./land";
import { createSteed } from "./steed";
import { createBroomRide } from "./broomRide";
import { onPitch } from "./pitchPlan";
import type { House } from "./houses";
import {
  countryBlocks,
  countryDismount,
  countryHeight,
  countryLanding,
} from "./skyway/country";
import {
  inPass,
  landingSite,
  moveInSky,
  nearestStop,
  nextBeacon,
  overCountry,
  overflightHeight,
  type AirStop,
} from "./skyway/plan";

const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;
export const roost = { x: 3, z: 25 };

function groundBelow(point: Point) {
  return overCountry(point)
    ? countryHeight(point.x, point.z)
    : floorHeight(point.x, point.z);
}

export function createFlight(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  hero: T.Group,
  pos: T.Vector3,
  paths: ReturnType<typeof pathways>,
  second = false,
) {
  const mount = createSteed(second);
  const broom = createBroomRide(scene, camera, hero, pos, paths);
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
  const cameraProbe = vec();
  let cameraReach = 1;
  let approachOnFoot = false;
  let gust = 0;
  let boost = 0;
  let momentum = 0;
  const startRotation = new T.Quaternion();
  let active = false;
  let lift = 0;
  let targetHeight = 0;
  let bank = 0;
  let landing: (Point & { onRoad?: boolean }) | undefined;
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
    broom.reset();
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
  function practice(heading: number, house?: House) {
    if (active || broom.active || !onPitch(pos)) {
      return false;
    }
    returnTime = 0;
    body.visible = false;
    broom.launch(heading, house);
    return true;
  }
  function launch(heading: number, fromTown = false) {
    if (
      active ||
      broom.active ||
      (!fromTown &&
        (!canSummon(pos.x, pos.z) || !paths.free(pos.x, pos.z, 0.65)))
    ) {
      return false;
    }
    active = true;
    cameraReach = 1;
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
  function nearbyLanding() {
    const clearing = countryLanding(pos);
    if (!clearing) {
      return;
    }
    // At the ridge above the tunnel, the valley floor can be much
    // closer than the trail on the opposite side of the mountain.
    const gap = distance(pos, clearing);
    if (gap > 0 && pos.x - gap < flightLimit.east) {
      const valley = paths.nearest(pos, true);
      if (distance(pos, valley) < gap) {
        return valley;
      }
    }
    return { ...clearing, onRoad: true };
  }
  function land(destination: Point & { angle?: number } = pos) {
    if (broom.active) {
      broom.land();
      return;
    }
    if (!active || landing) {
      return;
    }
    if (destination === pos && inPass(pos)) {
      landing = nearbyLanding();
      if (!landing) {
        flyTo(nearestStop(pos));
      }
      return;
    }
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
  function orbit(dx: number, dy: number) {
    if (broom.active) {
      broom.orbit(dx, dy);
      return;
    }
    yaw -= dx * 0.0056;
    gust = clamp(gust - dx * 0.017, -1, 1);
    pitch = clamp(pitch + dy * 0.004, -0.12, 1.04);
  }
  // Beside a cottage the rider can clear the wall while the camera is
  // still behind it. Bring the lens in, then ease it back past the roof.
  function followOverFields(eye: T.Vector3, pivot: T.Vector3, dt: number) {
    let reach = 1;
    for (let step = 1; step <= 28; step++) {
      cameraProbe.lerpVectors(pivot, eye, step / 28);
      if (countryBlocks(cameraProbe)) {
        reach = (step - 1) / 28;
        break;
      }
    }
    cameraReach = Math.min(reach, damp(cameraReach, reach, 6, dt));
    eye.lerp(pivot, 1 - cameraReach);
    eye.y += 2.4 * (1 - T.MathUtils.smoothstep(cameraReach, 0, 0.46));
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
  ): AirStop | "road" | undefined {
    if (broom.active) {
      const touchedDown = broom.update(t, dt, keys, stick);
      yaw = broom.yaw;
      if (touchedDown) {
        startView.copy(camera.position);
        startRotation.copy(camera.quaternion);
        hero.getWorldPosition(dismountFrom);
        scene.add(hero);
        pos.y = 0;
        hero.position.copy(pos);
        hero.rotation.set(0, yaw, 0);
        broom.reset();
        returnTime = 0.62;
        return "home";
      }
      return;
    }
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
    const base = groundBelow(pos);
    const cruising = voyage !== undefined;
    const journeyHeight = cruising
      ? T.MathUtils.lerp(21, 56, T.MathUtils.smoothstep(gap, 18, 141))
      : targetHeight;
    const aim = approach ? base : Math.max(journeyHeight, minHeight);
    const launchPower = T.MathUtils.smootherstep(age, 0.35, 0.77);
    const step = clamp((aim - pos.y) * 3, -13, 23 * launchPower) * dt;
    pos.y = Math.max(base, pos.y + step);
    if (approach && landing) {
      // Finish centring on the clearing as the wings fold. Even a small
      // horizontal snap at touchdown is visible against a sloping bank.
      pos.x = damp(pos.x, landing.x, 6, dt);
      pos.z = damp(pos.z, landing.z, 6, dt);
    } else if (pos.y > top - 0.8 && age > 0.4) {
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
    const fields = overCountry(pos);
    const nearRail = fields ? 0 : 1 - T.MathUtils.smoothstep(fromRail, 14, 24);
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
    camera.position.x -= bank * 1.711 * Math.cos(yaw);
    camera.position.z += bank * 1.711 * Math.sin(yaw);
    // The wings can clear a spire while the trailing camera is still below it.
    // Blend in this constraint after take-off so the launch remains at eye level.
    const airborne = T.MathUtils.smoothstep(pos.y - base, 7, 17);
    const eye = camera.position;
    const ground = inPass(eye) ? groundBelow(eye) : elevation(eye.x, eye.z);
    const roof = Math.max(clearance(eye.x, eye.z) - 1.4, ground + 3.5);
    camera.position.y += airborne * Math.max(0, roof - camera.position.y);
    // At the last landing strip the lens may be outside the walking
    // boundary even while the rider is standing on level ground.
    camera.position.y = Math.max(camera.position.y, ground + 1.3);
    if (fields && (pos.y - base < 28 || cameraReach < 0.99)) {
      followOverFields(eye, focus, dt);
    } else {
      cameraReach = 1;
    }
    const lookAhead = (4.8 - overhead * 1.52) * cameraReach;
    focus.x -= Math.sin(yaw) * lookAhead;
    focus.z -= Math.cos(yaw) * lookAhead;
    camera.lookAt(focus);
    camera.rotateZ(bank * 0.084);
    const ease = 1 - T.MathUtils.smoothstep(age, 0, 1.18);
    // Keep the rider in frame while the camera pulls back to reveal the wings.
    camera.position.lerp(startView, ease);
    camera.position.y += ease * (pos.y - mountingFrom.y);
    camera.quaternion.slerp(startRotation, ease);
    camera.updateMatrixWorld();
    if (landing && approach && pos.y - base < 0.12) {
      const arrival = landing.onRoad ? "road" : (voyage ?? "home");
      const height = landing.onRoad ? countryHeight : floorHeight;
      body.position.set(landing.x, height(landing.x, landing.z), landing.z);
      body.rotation.set(0, yaw, 0);
      body.scale.setScalar(1);
      hero.scale.setScalar(1);
      hero.getWorldPosition(dismountFrom);
      const next = landing.onRoad
        ? countryDismount(landing, yaw)
        : voyage !== undefined
          ? { x: landing.x - 2.95, z: landing.z + 0.6 }
          : paths.dismount(landing, yaw);
      pos.set(next.x, height(next.x, next.z), next.z);
      scene.add(hero);
      hero.position.copy(pos);
      hero.rotation.set(0, yaw, 0);
      startView.copy(camera.position);
      startRotation.copy(camera.quaternion);
      returnTime = 0.62;
      active = false;
      voyage = undefined;
      landing = undefined;
      return arrival;
    }
  }
  return {
    reset,
    broom,
    practice,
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
    get altitude() {
      return Math.max(0, pos.y - groundBelow(pos));
    },
    orbit,
    update,
    idle,
    get body() {
      return broom.active ? broom.body : body;
    },
    accelerate() {
      boost = 1.51;
    },
    get lift() {
      return lift;
    },
    get velocity() {
      return broom.active ? broom.speed : momentum;
    },
    get active() {
      return active || broom.active;
    },
    get dismounting() {
      return returnTime > 0;
    },
    get landing() {
      return !!landing || broom.landing;
    },
    get yaw() {
      return yaw;
    },
    get speed() {
      return broom.active ? broom.speed : speed;
    },
    get downstroke() {
      return broom.active ? 0 : mount.downstroke;
    },
    get bank() {
      return broom.active ? broom.bank : bank;
    },
  };
}
