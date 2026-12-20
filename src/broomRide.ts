import * as T from "three";
import { shadow, vec } from "./art";
import { createBroom } from "./broomArt";
import { stream } from "./guidance";
import type { House } from "./houses";
import type { pathways } from "./land";
import { goals, laneOffset, pitch, pitchRadius } from "./pitchPlan";

const { clamp, damp, smoothstep } = T.MathUtils;
type Paths = ReturnType<typeof pathways>;

// Trail points stay in world space when the player banks or turns around.
function stardust(scene: T.Scene) {
  const dust = stream(scene, 54, 0.19);
  const old = Array.from({ length: dust.count }, () => vec());
  const tail = vec();
  let first = 0;
  let count = 0;
  return (body: T.Group, t: number, speed: number) => {
    if (speed < 0.04) {
      count = 0;
      dust.show(0);
      return;
    }
    tail.set(0, 0.04, 1.63).applyQuaternion(body.quaternion).add(body.position);
    if (!count || old[first].distanceToSquared(tail) > 0.007) {
      first = (first + 1) % old.length;
      old[first].copy(tail);
      count = Math.min(old.length, count + 1);
    }
    for (let i = 0; i < count; i++) {
      const p = old[(first + old.length - i) % old.length];
      const u = i / old.length;
      const phase = t * 5 + i * 2.39;
      const radius = 0.024 + u * 0.26;
      const light = (1 - u) ** 2 * speed;
      dust.vertices.setXYZ(
        i,
        p.x + radius * Math.cos(phase),
        p.y + radius * Math.sin(phase),
        p.z + radius * Math.sin(phase * 0.37),
      );
      dust.tints.setXYZ(i, light * 2.6, light * 1.35, light * 0.45);
    }
    dust.show(count);
  };
}

export function createBroomRide(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  hero: T.Group,
  pos: T.Vector3,
  paths: Paths,
) {
  const body = new T.Group();
  body.name = "Полёт на метле";
  body.userData.mobile = true;
  const shade = shadow(1.7, 3.8);
  scene.add(body, shade);
  const trail = stardust(scene);
  const velocity = vec();
  const focus = vec();
  const sample = vec();
  const startView = vec();
  const startRotation = new T.Quaternion();
  let model: T.Group | undefined;
  let house: House | undefined;
  let age = 0;
  let yaw = 0;
  let pitchAngle = 0;
  let bank = 0;
  let altitude = 0;
  let speed = 0;
  let cameraReach = 1;
  let landing = false;
  let crossed = false;
  let lastPass = 0;
  let gust = 0;
  function reset() {
    body.visible = false;
    shade.visible = false;
    trail(body, 0, 0);
    landing = false;
    crossed = false;
  }
  reset();

  function launch(heading: number, colour?: House) {
    if (!model || colour !== house) {
      model?.removeFromParent();
      house = colour;
      model = createBroom(house);
      body.add(model);
    }
    startView.copy(camera.position);
    startRotation.copy(camera.quaternion);
    velocity.setScalar(0);
    age = 0;
    speed = 0;
    bank = 0;
    gust = 0;
    lastPass = -1;
    cameraReach = 1;
    yaw = heading;
    pitchAngle = 0.19;
    altitude = 6;
    body.visible = true;
    shade.visible = true;
    body.position.copy(pos);
    body.rotation.set(0, yaw, 0, "YXZ");
    body.add(hero);
    hero.position.set(0, -0.41, 0);
    hero.rotation.set(0, 0, 0);
  }
  function orbit(dx: number, dy: number) {
    yaw -= dx * 0.0056;
    pitchAngle = clamp(pitchAngle + dy * 0.004, -0.22, 0.97);
    gust = clamp(gust - dx * 0.016, -1, 1);
  }

  function follow(dt: number) {
    // Shorten the boom in front of the stands, but let the camera pass
    // through the centre of a hoop behind the rider.
    const back = 6.2 + speed * 1.2 + (camera.aspect < 1 ? 1.8 : 0);
    const arm = back * Math.cos(pitchAngle);
    focus.copy(body.position);
    focus.y += 0.71;
    const eye = camera.position;
    eye.set(
      pos.x + Math.sin(yaw) * arm - bank * 0.78 * Math.cos(yaw),
      focus.y + 0.38 + back * Math.sin(pitchAngle),
      pos.z + Math.cos(yaw) * arm + bank * 0.78 * Math.sin(yaw),
    );
    let reach = 1;
    for (let i = 1; i <= 24; i++) {
      sample.lerpVectors(focus, eye, i / 24);
      if (!paths.free(sample.x, sample.z, 0.28, sample.y)) {
        reach = (i - 1) / 24;
        break;
      }
    }
    cameraReach = Math.min(reach, damp(cameraReach, reach, 5, dt));
    eye.lerp(focus, 1 - cameraReach);
    eye.y = Math.max(1.35, eye.y + 2.6 * (1 - cameraReach));
    focus.x -= Math.sin(yaw) * 3.1 * cameraReach;
    focus.z -= Math.cos(yaw) * 3.1 * cameraReach;
    camera.lookAt(focus);
    camera.rotateZ(bank * 0.055);
    const ease = 1 - smoothstep(age, 0, 0.8);
    eye.lerp(startView, ease);
    eye.y += pos.y * ease;
    camera.quaternion.slerp(startRotation, ease);
    camera.updateMatrixWorld();
  }
  function steer(dt: number, keys: Set<string>, stick: T.Vector2) {
    const held = (...codes: string[]) =>
      Number(codes.some((key) => keys.has(key)));
    const turn =
      held("KeyA", "ArrowLeft", "KeyQ") -
      held("KeyD", "ArrowRight", "KeyE") -
      stick.x;
    const rise = held("Space") - held("KeyC", "ControlLeft", "ControlRight");
    const thrust =
      held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown") - stick.y;
    const cruise = held("ShiftLeft", "ShiftRight") ? 21 : 13;
    const pace = landing
      ? 0
      : clamp(thrust, -0.68, 1) * cruise * smoothstep(age, 0.29, 0.82);
    yaw += turn * dt * 2.05;
    gust = damp(gust, 0, 5, dt);
    bank = damp(bank, clamp(turn + gust, -1, 1) * (0.18 + 0.82 * speed), 6, dt);
    velocity.x = damp(velocity.x, -Math.sin(yaw) * pace, 6, dt);
    velocity.z = damp(velocity.z, -Math.cos(yaw) * pace, 6, dt);
    speed = Math.hypot(velocity.x, velocity.z) / 21;
    altitude = landing ? 0 : clamp(altitude + rise * dt * 8, 0.78, 19);
    return rise;
  }

  function advance(dt: number, rise: number) {
    const previousX = pos.x;
    pos.x += velocity.x * dt;
    pos.z += velocity.z * dt;
    const distance = pitchRadius(pos);
    if (distance > 0.982) {
      pos.x = pitch.x + ((pos.x - pitch.x) * 0.982) / distance;
      pos.z = pitch.z + ((pos.z - pitch.z) * 0.982) / distance;
    }
    // A landing directly over a goal clears its frame before descending.
    // Aim through the opening when approaching it at roughly hoop height.
    let target = altitude;
    for (const goal of goals) {
      const dx = pos.x - goal.x;
      const dz = pos.z - goal.z;
      const offset = goal.y - 1;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 3.1) {
        continue;
      }
      if (landing && Math.abs(dx) < 1.55 && pos.y < goal.y + 3.4) {
        pos.x = damp(pos.x, goal.x + (dx < 0 ? -1.65 : 1.65), 9, dt);
        if (Math.abs(dx) < 1.2) {
          target = pos.y;
        }
      } else if (
        !landing &&
        Math.abs(dz) < 1.9 &&
        Math.abs(altitude - offset) < 2.1 &&
        !rise
      ) {
        const assist = 1 - smoothstep(Math.abs(dx), 1.5, 5);
        target = T.MathUtils.lerp(altitude, offset, assist);
        // Keep two riders side by side when both are already lined up.
        const lane = clamp(dz, -laneOffset, laneOffset);
        pos.z = damp(pos.z, goal.z + lane, assist * 6, dt);
      }
      const throughPlane = (previousX - goal.x) * dx <= 0 && dx !== 0;
      if (!landing && (Math.abs(dx) < 0.86 || throughPlane)) {
        const radius = Math.hypot(pos.y - offset, dz);
        const frame = radius > 1.63 && radius < 3.12;
        const post = pos.y < offset - 2.25 && Math.abs(dz) < 0.67;
        if (frame || post) {
          pos.x = goal.x + (previousX < goal.x ? -0.86 : 0.86);
          velocity.x = 0;
        } else if (radius <= 1.63 && throughPlane && age - lastPass > 0.7) {
          lastPass = age;
          crossed = true;
        }
      }
    }
    const lift = smoothstep(age, 0.08, 0.45);
    const step = clamp((target - pos.y) * 5, -10, 11 * lift);
    pos.y = Math.max(0, pos.y + step * dt);
    return step;
  }

  function pose(t: number, step: number) {
    const mount = smoothstep(age, 0, 0.42);
    body.position.copy(pos);
    body.position.y +=
      0.41 +
      0.065 * mount +
      0.06 * Math.sin(t * 3.1) * smoothstep(pos.y, 0, 1.6);
    body.rotation.set(step * 0.016, yaw, bank * 0.44);
    model!.scale.setScalar(0.01 + 0.99 * mount);
    shade.position.set(pos.x, 0.025, pos.z);
    shade.rotation.z = yaw;
    shade.material.opacity = 0.66 / (1 + 0.25 * pos.y);
    trail(body, t, speed * mount);
  }

  function update(t: number, dt: number, keys: Set<string>, stick: T.Vector2) {
    age += dt;
    crossed = false;
    const rise = steer(dt, keys, stick);
    const step = advance(dt, rise);
    pose(t, step);
    follow(dt);
    return landing && pos.y < 0.045 && paths.free(pos.x, pos.z, 0.32);
  }
  return {
    body,
    launch,
    reset,
    orbit,
    update,
    land() {
      landing = true;
    },
    get house() {
      return house;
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
    get active() {
      return body.visible;
    },
    get landing() {
      return landing;
    },
    get crossed() {
      return crossed;
    },
  };
}
