import * as T from "three";
import { distance, type Point } from "../land";
import { townX } from "../rail/journey";
import { landmarks } from "../rail/townPlan";
import { parkCentre, slides, type Slide } from "./plan";

const park = new T.Vector3().copy(parkCentre);
const start = new T.Vector3(townX(0), 0, 0);
const up = new T.Vector3(0, 1, 0);
const tourTime = 20;
const liftOff = { x: townX(0), z: landmarks.balloons.z };

export function slidePoint(index: number) {
  const slide = slides[index];
  return {
    x: parkCentre.x + slide.entry.x,
    z: parkCentre.z + slide.entry.z - 0.8,
    angle: Math.PI,
  };
}
export function activityAt(p: Point) {
  if (distance(p, liftOff) < 2.57) {
    return "Полететь на шаре";
  }
  const i = slides.findIndex(
    (_, index) => distance(p, slidePoint(index)) < 2.66,
  );
  return i >= 0 ? "Скатиться · " + slides[i].title : "";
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
  private descent = 0;
  private slide?: Slide;
  private speed = 0;
  private liftTime = 0;
  private tangent = new T.Vector3();
  private viewTarget = new T.Vector3();
  private scratch = new T.Vector3();
  balloon?: T.Vector3;
  position = new T.Vector3();
  friend = new T.Vector3();
  yaw = 0;
  stride = 0;
  seated = 0;
  splash = false;

  get active() {
    return !!this.slide || !!this.balloon;
  }
  get title() {
    return this.slide?.title ?? "Над Цветогорьем";
  }
  get hint() {
    return this.balloon ? "Завершить полёт" : "";
  }
  get stage() {
    return this.balloon
      ? "Панорама города"
      : this.timer < this.liftTime
        ? "Подъём на горку"
        : "Держись крепче!";
  }
  reset() {
    this.slide = undefined;
    this.balloon = undefined;
    this.seated = this.stride = this.timer = this.descent = 0;
    this.splash = false;
  }
  start(p: Point) {
    if (!activityAt(p)) {
      return false;
    }
    this.reset();
    if (distance(p, liftOff) < 2.57) {
      this.balloon = tour.getPointAt(0);
    } else {
      this.slide = slides.find(
        (_, index) => distance(p, slidePoint(index)) < 2.66,
      );
      if (!this.slide) {
        return false;
      }
      this.liftTime = this.slide.climb.getLength() / 5.66;
      this.speed = 2.12;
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

  private flume(dt: number, camera: T.PerspectiveCamera, slide: Slide) {
    const climbing = this.timer < this.liftTime;
    const track = climbing ? slide.climb : slide.curve;
    if (!climbing) {
      // Integrate the component of gravity along the chute with a gentle
      // water drag. Sample by arc length so tighter curves do not stall.
      const grade = -track.getTangentAt(this.descent, this.tangent).y;
      this.speed = Math.max(
        2.12,
        this.speed + dt * (grade * 9.81 - 0.009 * this.speed ** 2),
      );
      this.descent = Math.min(
        1,
        this.descent + (dt * this.speed) / track.getLength(),
      );
    }
    const progress = climbing ? this.timer / this.liftTime : this.descent;
    this.stride = climbing ? 0.98 : 0;
    this.seated = T.MathUtils.smoothstep(
      this.timer - this.liftTime,
      -0.16,
      0.25,
    );
    track.getPointAt(progress, this.position).add(park);
    if (climbing) {
      // The treads are up to 25 cm high. Lift the boots to the middle
      // of the current step and ease onto the level platform at the top.
      const rise = slide.height / Math.ceil(slide.height / 0.255);
      const aboveDeck = this.position.y - parkCentre.y;
      this.position.y +=
        rise *
        0.64 *
        (1 -
          T.MathUtils.smoothstep(aboveDeck, slide.height - rise, slide.height));
    } else {
      this.position.y -= 0.605;
    }
    const tangent = track.getTangentAt(progress, this.tangent);
    this.yaw = Math.atan2(-tangent.x, -tangent.z);
    const petProgress = Math.max(0, progress - 1.6 / track.getLength());
    track.getPointAt(petProgress, this.friend).add(park);
    if (!climbing) {
      this.friend.y -= 0.36;
    }
    const lead = track
      .getPointAt(Math.min(1, progress + 0.07), this.viewTarget)
      .add(park);
    lead.y += climbing ? 0.83 : 0.46;
    const dive = climbing ? 0 : T.MathUtils.smoothstep(-tangent.y, 0.44, 0.84);
    const trail = 3.5 - 1.85 * dive;
    const horizontal = 3.25 - 1.7 * dive;
    const eye = track
      .getPointAt(
        Math.max(0, progress - trail / track.getLength()),
        this.scratch,
      )
      .add(park);
    eye.y += climbing ? 3.47 : 3.18;
    const separation = Math.hypot(
      eye.x - this.position.x,
      eye.z - this.position.z,
    );
    if (separation < horizontal) {
      eye.x += Math.sin(this.yaw) * (horizontal - separation);
      eye.z += Math.cos(this.yaw) * (horizontal - separation);
    }
    if (this.timer <= dt) {
      camera.position.copy(eye);
    } else {
      camera.position.lerp(eye, 1 - Math.exp(-dt * 12.3));
    }
    camera.lookAt(lead);
    camera.rotateZ(climbing ? 0 : Math.sin(progress * turn) * 0.064);
    if (this.descent >= 1) {
      this.splash = true;
      this.position.y = parkCentre.y;
      this.slide = undefined;
    }
  }

  tick(dt: number, camera: T.PerspectiveCamera) {
    this.timer += dt;
    camera.up.copy(up);
    if (this.balloon) {
      this.float(camera, this.balloon);
    } else if (this.slide) {
      this.flume(dt, camera, this.slide);
    }
    camera.updateMatrixWorld();
  }
}
const turn = Math.PI * 2;
