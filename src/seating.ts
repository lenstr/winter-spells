import * as T from "three";
import { vec } from "./art";
import { tableSeat } from "./banquet";
import {
  playerTurn,
  walk,
  settle,
  type Assignment,
  type Procession,
} from "./procession";

export const centre = vec(0, 0.017, 6.17);
export const focusPoint = vec(0, 1.37, centre.z);
const smooth = T.MathUtils.smootherstep;
const aisle = vec(0, 0, centre.z + 0.78);

export function waitingSpot(rank: number) {
  return vec(-1.32 - rank * 0.095, 0, centre.z + 1.91 + rank * 1.03);
}

// Both rows leave the same aisle across the courtyard. Go round the end of
// the table, walk behind the bench and turn in towards the place setting.
function toTable({ house, seat }: Assignment) {
  const end = tableSeat(house, seat);
  const side = Math.sign(end.x);
  const route = new T.CatmullRomCurve3([
    aisle,
    vec(side * 1.52, 0, 7.36),
    vec(side * 4.74, 0, 7.45),
    vec(side * 7.32, 0, 7.45),
    vec(side * 7.58, 0, end.z),
    vec(end.x, 0, end.z),
  ]);
  return { route, end };
}

function face(start: number, end: number, amount: number) {
  const turn = end - start;
  return start + Math.atan2(Math.sin(turn), Math.cos(turn)) * amount;
}

export function choreography(order: Procession) {
  const previous = waitingSpot(0);
  const aim = vec();
  const cast = order.seats.map((assignment, i) => ({
    position: waitingSpot(i),
    angle: -0.5,
    path: assignment ? toTable(assignment) : undefined,
    sit: 0,
    speed: 0,
  }));
  function pose(index: number, dt: number) {
    const actor = cast[index];
    const { turn, elapsed, stage } = order;
    const player = index === playerTurn;
    const spot = actor.position;
    previous.copy(spot);
    const assigned = order.seats[index];
    if (!actor.path && assigned) {
      actor.path = toTable(assigned);
    }
    const waiting = stage === "opening" || stage === "waiting";
    const atTable = index < turn || stage === "farewell" || stage === "done";
    actor.sit = 0;
    if (atTable && actor.path) {
      const { x, z, yaw } = actor.path.end;
      spot.set(x, 0, z);
      actor.angle = yaw;
      actor.sit = 1;
    } else if (index > turn || waiting) {
      const forward = waiting ? 0 : smooth(elapsed, 0.51, 1.57);
      const shift = stage === "arrival" || waiting ? forward : 1;
      spot.copy(waitingSpot(index - turn - shift));
      const queued = Math.atan2(spot.x, spot.z - centre.z);
      actor.angle = face(queued, -0.092, Math.sin(shift * Math.PI));
    } else if (actor.path && (stage === "walk" || stage === "settle")) {
      const { route, end } = actor.path;
      const duration = stage === "settle" ? 1 : elapsed / walk;
      // A mostly even walking speed with short eases at both ends.
      const distance = duration - 0.134 * Math.sin(duration * 2 * Math.PI);
      route.getPointAt(distance, spot);
      route.getTangentAt(distance, aim);
      const heading = Math.atan2(-aim.x, -aim.z);
      actor.angle = face(Math.PI, heading, smooth(distance, 0, 0.106));
      actor.angle = face(actor.angle, end.yaw, smooth(distance, 0.89, 1));
      actor.sit = stage === "settle" ? smooth(elapsed, 0, settle) : 0;
    } else {
      const enter = stage === "arrival" ? smooth(elapsed, 0, 1.04) : 1;
      actor.sit =
        stage === "stand"
          ? 1 - smooth(elapsed, 0.21, 0.68)
          : stage === "arrival"
            ? smooth(elapsed, 0.99, 1.56)
            : 1;
      spot.lerpVectors(waitingSpot(0), aisle, enter);
      spot.z = T.MathUtils.lerp(
        spot.z,
        centre.z + (player ? 0.13 : 0.26),
        actor.sit,
      );
      spot.y = centre.y * actor.sit;
      actor.angle = face(
        -0.74,
        -Math.PI,
        stage === "arrival" ? smooth(elapsed, 0.64, 1.28) : 1,
      );
    }
    const movement = previous.distanceTo(spot) / Math.max(dt, 0.001);
    actor.speed = Math.min(4.5, movement);
    return actor;
  }
  return { pose, cast };
}
