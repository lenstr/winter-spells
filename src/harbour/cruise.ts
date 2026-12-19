import * as T from "three";
import { townX } from "../rail/journey";
const { smoothstep, clamp, smootherstep } = T.MathUtils;
const homeX = townX(1);
export const cruiseDuration = 25;
const boardingTime = 1.85;
const passage = cruiseDuration - boardingTime * 2;
const pier = new T.Vector3(13, 0, -44);
export const waterline = new T.CatmullRomCurve3(
  [
    [18.45, -44],
    [18.45, -51],
    [11, -56],
    [0, -51.8],
    [-11, -47],
    [-23, -48],
    [-31, -58],
    [-25, -69],
    [-6, -75],
    [15, -74],
    [31, -66],
    [36, -51],
    [33, -40],
    [25, -35.7],
    [18.9, -38.6],
    [18.45, -44],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
);
waterline.arcLengthDivisions = 720;
const distance = waterline.getLength();

// A short acceleration ramp at each end and a constant cruising speed.
// Using distance along the curve keeps the launch steady through the bends.
function distanceTravelled(t: number) {
  const ramp = 2.24;
  const speed = distance / (passage - ramp);
  if (t < ramp) {
    return (speed * t * t) / (2 * ramp);
  }
  if (t > passage - ramp) {
    return distance - (speed * (passage - t) ** 2) / (2 * ramp);
  }
  return speed * (t - ramp / 2);
}

// The camera orbits just once, independently of the sharper helm movements.
// As the launch passes the lighthouse the lens drifts out to sea, framing
// the boat against the lit town and the lantern at the top of the tower.
const cameraBoom = new T.CatmullRomCurve3(
  [
    [-3.45, 3.54, 7.36],
    [0.69, 4.05, 7.61],
    [6.79, 4.28, 5.17],
    [9.18, 5.12, -2.16],
    [7.7, 10.1, -25.9],
    [1.68, 10.55, -26.9],
    [-6.91, 5.57, -9.41],
    [-8.75, 4.88, -4.76],
    [-8.74, 4.05, -2.22],
    [-9.74, 4.52, -0.83],
    [-9.73, 5.84, -1.64],
    [-10.4, 6.3, -4.62],
    [-8.04, 5.28, -7.84],
    [-4.83, 4.6, -9.65],
    [-1.85, 4.16, -9.36],
    [2.41, 4.34, -9.11],
    [6.44, 4.98, -6.8],
    [8.95, 5.34, -3.1],
    [8.52, 5.44, 3.48],
    [3.25, 4.15, 7.63],
    [-3.45, 3.54, 7.36],
  ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  false,
  "catmullrom",
);

const up = new T.Vector3(0, 1, 0);
const berth = waterline.getPoint(0);
const ashore = new T.Vector3(homeX + 13, 2.46, -39.15);
const shoreView = new T.Vector3(homeX + 13, 1.1, -44);

export class Cruise {
  position = new T.Vector3(homeX + 13, 0, -44);
  friend = new T.Vector3(homeX + 12.19, 0, -43.42);
  yaw = 0;
  stride = 0;
  hull = berth.clone();
  attitude = new T.Euler(0, 0, 0, "YXZ");
  travelled = 0;
  speed = 0;
  private forward = new T.Vector3();
  private view = new T.Vector3();
  private eye = new T.Vector3();

  tick(seconds: number, camera: T.PerspectiveCamera): boolean {
    const t = clamp(seconds - boardingTime, 0, passage);
    const boarding = smootherstep(seconds, 0, boardingTime);
    const leaving = smootherstep(
      seconds,
      cruiseDuration - boardingTime,
      cruiseDuration,
    );
    const riding = boarding - leaving;
    this.travelled = distanceTravelled(t);
    const progress = this.travelled / distance;
    this.speed = Math.min(1, t / 2.24, (passage - t) / 2.24);
    waterline.getPointAt(progress, this.hull);
    waterline.getTangentAt(progress, this.forward);
    const heading = Math.atan2(-this.forward.x, -this.forward.z);
    const wave = seconds * 2.18;
    this.hull.y = 0.058 * Math.sin(wave) * riding;
    this.attitude.set(
      0.023 * Math.cos(wave) * riding - 0.017 * this.speed,
      heading * smoothstep(t, 0, 1.32) * smoothstep(passage - t, 0, 1.32),
      0.037 * Math.sin(wave * 0.78) * riding,
    );

    this.position
      .set(-0.41, 0.225, -0.41)
      .applyEuler(this.attitude)
      .add(this.hull);
    this.position.lerp(pier, 1 - riding);
    this.position.y += 0.71 * Math.sin(riding * Math.PI) ** 2;
    this.position.x += homeX;

    const pet =
      smootherstep(seconds, 0.32, boardingTime) -
      smootherstep(
        seconds,
        cruiseDuration - boardingTime + 0.29,
        cruiseDuration,
      );
    this.friend
      .set(0.73, 0.225, -0.042)
      .applyEuler(this.attitude)
      .add(this.hull);
    this.friend.lerp(pier, 1 - pet);
    this.friend.x += homeX - 0.81 * (1 - pet);
    // Round the rider on the way across the gangway.
    this.friend.z += 0.58 * (1 - pet) + 0.76 * Math.sin(Math.PI * pet);
    this.friend.y += 0.93 * Math.sin(pet * Math.PI) ** 2;
    this.stride = Math.sin(Math.PI * riding) * 0.95;
    this.yaw =
      this.attitude.y +
      (seconds < cruiseDuration / 2 ? -1 : 1) *
        Math.PI *
        0.5 *
        (1 - smootherstep(riding, 0.66, 1)) *
        smootherstep(riding, 0, 0.12);

    const lighthouse =
      smoothstep(progress, 0.126, 0.212) *
      (1 - smoothstep(progress, 0.242, 0.313));
    const cameraMix =
      smootherstep(seconds, 0, boardingTime + 0.29) *
      smootherstep(cruiseDuration - seconds, 0, boardingTime + 0.18);
    cameraBoom.getPoint(progress, this.eye);
    const zoom = clamp(1.09 / camera.aspect, 1, 1.28);
    this.eye.multiplyScalar(zoom).add(this.hull);
    this.eye.x += homeX;
    camera.position.copy(ashore).lerp(this.eye, cameraMix);
    this.view.copy(this.hull).addScaledVector(this.forward, 1.28 * this.speed);
    this.view.x += homeX;
    this.view.y += 0.97 + 7.74 * lighthouse;
    this.view.z += 2 * lighthouse;
    this.view.lerp(shoreView, 1 - cameraMix);
    camera.up.copy(up);
    camera.lookAt(this.view);
    camera.updateMatrixWorld();
    return seconds >= cruiseDuration;
  }
}
