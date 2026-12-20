import * as T from "three";
import { shadow, vec } from "./art";
import { createBroom } from "./broomArt";
import { stream } from "./guidance";
import type { House } from "./houses";
import type { pathways } from "./land";
import { BroomCourse } from "./broomFlight";
import { overCountry } from "./skyway/plan";
import { countryBlocks } from "./skyway/country";

const { clamp, damp, smoothstep } = T.MathUtils;
type Paths = ReturnType<typeof pathways>;
type FlightFrame = {
  age: number;
  yaw: number;
  pitch: number;
  bank: number;
  speed: number;
  climb: number;
  base: number;
};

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
  const course = new BroomCourse();
  const focus = vec();
  const sample = vec();
  const startView = vec();
  const startRotation = new T.Quaternion();
  let model: T.Group | undefined;
  let house: House | undefined;
  let launchHeight = 0;
  let cameraReach = 1;

  function reset() {
    body.visible = false;
    shade.visible = false;
    trail(body, 0, 0);
    course.reset();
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
    launchHeight = pos.y;
    cameraReach = 1;
    body.visible = true;
    shade.visible = true;
    body.position.copy(pos);
    body.rotation.set(0, heading, 0, "YXZ");
    body.add(hero);
    hero.position.set(0, -0.41, 0);
    hero.rotation.set(0, 0, 0);
  }

  function follow(dt: number, frame: FlightFrame) {
    const { age, yaw, bank, speed, base } = frame;
    const height = pos.y - base;
    const pitchAngle = frame.pitch + 0.44 * smoothstep(height, 8, 41);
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
    const country = overCountry(pos);
    // Walking boundaries do not limit the lens in the sky or in a town.
    const checkGround = country || paths.free(pos.x, pos.z, 0, pos.y + 2);
    for (let i = 1; checkGround && height < 21 && i <= 24; i++) {
      sample.lerpVectors(focus, eye, i / 24);
      const blocked = country
        ? countryBlocks(sample)
        : !paths.free(sample.x, sample.z, 0.28, sample.y);
      if (blocked) {
        reach = (i - 1) / 24;
        break;
      }
    }
    cameraReach = Math.min(reach, damp(cameraReach, reach, 5, dt));
    eye.lerp(focus, 1 - cameraReach);
    eye.y = Math.max(base + 1.35, eye.y + 2.6 * (1 - cameraReach));
    focus.x -= Math.sin(yaw) * 3.1 * cameraReach;
    focus.z -= Math.cos(yaw) * 3.1 * cameraReach;
    camera.lookAt(focus);
    camera.rotateZ(bank * 0.055);
    const ease = 1 - smoothstep(age, 0, 0.8);
    eye.lerp(startView, ease);
    eye.y += (pos.y - launchHeight) * ease;
    camera.quaternion.slerp(startRotation, ease);
    camera.updateMatrixWorld();
  }

  function update(t: number, dt: number, frame: FlightFrame) {
    const { age, yaw, bank, speed, climb, base } = frame;
    const height = Math.max(0, pos.y - base);
    const mount = smoothstep(age, 0, 0.42);
    body.position.copy(pos);
    body.position.y +=
      0.41 +
      0.065 * mount +
      0.06 * Math.sin(t * 3.1) * smoothstep(height, 0, 1.6);
    body.rotation.set(clamp(climb * 0.016, -0.22, 0.24), yaw, bank * 0.44);
    model!.scale.setScalar(0.01 + 0.99 * mount);
    shade.position.set(pos.x, base + 0.025, pos.z);
    shade.rotation.z = yaw;
    shade.material.opacity = 0.66 / (1 + 0.25 * height);
    trail(body, t, speed * mount);
    follow(dt, frame);
  }

  return {
    body,
    launch,
    reset,
    update,
    course,
    confine(active: boolean) {
      course.confine(active);
    },
    slow(seconds: number) {
      course.slow(seconds);
    },
    get house() {
      return house;
    },
    get active() {
      return body.visible;
    },
    get crossed() {
      return course.crossed;
    },
  };
}
