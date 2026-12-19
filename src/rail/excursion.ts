import * as T from "three";
import { distance, type Point } from "../land";
import { townX } from "./journey";
import { landmarks } from "./townPlan";
const start = new T.Vector3(townX(0), 0, 0);
const up = new T.Vector3(0, 1, 0);
const tourTime = 20;
const liftOff = { x: townX(0), z: landmarks.balloons.z };

export function activityAt(p: Point) {
  if (distance(p, liftOff) < 2.57) {
    return "Полететь на шаре";
  }
  return "";
}

const tour = new T.CatmullRomCurve3(
  [
    [0, 0.38, -64.6],
    [0, 9, -64.6],
    [-5, 19, -59],
    [-21, 22, -45],
    [-28, 23, -23],
    [-21, 22, -5],
    [0, 21, 0],
    [22, 23, -9],
    [29, 23, -31],
    [17, 21, -52],
    [4, 17, -62],
    [0, 8, -64.6],
    [0, 0.38, -64.6],
  ].map(([x, y, z]) => new T.Vector3(x, y, z)),
);
tour.arcLengthDivisions = 460;

export class Excursion {
  private timer = 0;
  private viewTarget = new T.Vector3();
  balloon?: T.Vector3;
  position = new T.Vector3();
  friend = new T.Vector3();
  yaw = 0;
  stride = 0;

  get active() {
    return !!this.balloon;
  }
  get title() {
    return "Над Цветогорьем";
  }
  get hint() {
    return this.balloon ? "Завершить полёт" : "";
  }
  get stage() {
    return "Панорама города";
  }
  reset() {
    this.balloon = undefined;
    this.stride = 0;
    this.timer = 0;
  }
  start(p: Point) {
    if (!activityAt(p)) {
      return false;
    }
    this.reset();
    if (distance(p, liftOff) < 2.57) {
      this.balloon = tour.getPointAt(0);
    }
    return true;
  }
  finish() {
    if (this.balloon) {
      this.timer = tourTime;
    }
  }

  private float(camera: T.PerspectiveCamera, balloon: T.Vector3) {
    const t = Math.min(1, this.timer / tourTime);
    const progress = t - Math.sin(turn * t) / turn;
    tour.getPointAt(progress, balloon);
    this.position.copy(balloon).add(start);
    this.position.y += 0.169;
    this.friend.copy(this.position);
    this.friend.x += 0.79;
    this.yaw = Math.PI;
    const elevation = T.MathUtils.smoothstep(balloon.y, 1, 19);
    const angle = Math.sin(t * turn) * 1.48;
    const radius = 7.8 + elevation * 8.6;
    camera.position.copy(this.position);
    camera.position.x -= radius * Math.sin(angle);
    camera.position.z -= radius * Math.cos(angle);
    camera.position.y += 4 + elevation * 6.8;
    this.viewTarget.copy(this.position);
    this.viewTarget.y += 3.8 - elevation * 0.7;
    camera.lookAt(this.viewTarget);
    if (t >= 1) {
      this.position.set(liftOff.x, 0, liftOff.z);
      this.balloon = undefined;
    }
  }

  tick(dt: number, camera: T.PerspectiveCamera) {
    this.timer += dt;
    camera.up.copy(up);
    if (this.balloon) {
      this.float(camera, this.balloon);
    }
    camera.updateMatrixWorld();
  }
}
const turn = Math.PI * 2;
