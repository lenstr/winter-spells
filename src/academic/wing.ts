import * as T from "three";
import { professor } from "../people";
import type { Season } from "../calendar";
import type { SchoolClock } from "../daylight";
import { prepare } from "../preparation";
import type { Warm } from "../warmup";
import { gallery } from "./gallery";
import { playhouse } from "./fireflies";
import { classroom } from "./classes";
import { subjects, northDoor } from "./plan";

const libraryDoor = new T.Box3(
  new T.Vector3(-1.8, 3.8, northDoor - 0.9),
  new T.Vector3(1.8, 8.5, northDoor + 0.1),
);
const gardenDoor = new T.Box3(
  new T.Vector3(-1.95, 13.8, northDoor - 41.9),
  new T.Vector3(1.95, 18.6, northDoor - 41),
);

function seesGarden(eye: T.Vector3, frustum: T.Frustum) {
  if (eye.z <= gardenDoor.max.z) {
    return true;
  }
  if (!frustum.intersectsBox(gardenDoor)) {
    return false;
  }
  if (eye.z <= libraryDoor.max.z) {
    return true;
  }
  // A ray from the library must fit below the lintel and above the
  // last stair. Use a little clearance at both edges of the opening.
  const distance = eye.z - libraryDoor.max.z;
  const rise = libraryDoor.max.y - eye.y;
  return rise * (eye.z - northDoor + 36) >= (13.8 - eye.y) * distance;
}

function* teachingRoom(subject: (typeof subjects)[number]) {
  const { index, side, angle, tutor } = subject;
  const room = yield* classroom(index);
  room.root.position.set(side * 11, subject.y, subject.z);
  room.root.rotation.y = angle;
  yield;
  const teacher = professor(
    index,
    subject.teacher,
    [tutor.x, tutor.y, tutor.z],
    angle + Math.PI,
  );
  const root = new T.Group();
  root.name = subject.title;
  root.add(room.root, teacher.root);
  return { root, teacher, animate: room.update };
}

export function teachingWing(scene: T.Scene, warm: Warm, clock: SchoolClock) {
  const root = new T.Group();
  root.name = "Учебное крыло";
  scene.add(root);
  // Both library doors line up with the clock arch. The first staircase
  // is already in sight when the game opens in the courtyard.
  const stairs = gallery();
  stairs.root.position.set(0, 4, northDoor);
  root.add(stairs.root);
  const garden = prepare(playhouse(), (room) => warm(room.root));
  let play: ReturnType<typeof garden.finish> | undefined;
  const arrivals = subjects.map((subject) =>
    prepare(teachingRoom(subject), (room) => warm(room.root)),
  );
  type Lesson = ReturnType<(typeof arrivals)[number]["finish"]>;
  const rooms = new Map<number, Lesson>();
  let season: Season = "autumn";
  function setSeason(next: Season) {
    season = next;
    for (const room of rooms.values()) {
      room.teacher.setSeason(next);
    }
  }
  function showEntrance(
    time: number,
    visible: boolean,
    eye: T.Vector3,
    frustum: T.Frustum,
  ) {
    root.visible =
      visible &&
      (eye.z <= libraryDoor.max.z || frustum.intersectsBox(libraryDoor));
    if (root.visible) {
      stairs.update(time, clock.darkness);
      if (play) {
        play.root.visible = seesGarden(eye, frustum);
      }
    }
  }
  function update(time: number, position: T.Vector3, inside: boolean) {
    // The top landing is visible through the north arch of the library.
    // Use the walk across the courtyard and bridge for its preparation.
    if (!play && !inside && Math.abs(position.x) < 14 && position.z < 1) {
      garden.advance();
    }
    if (inside && !play) {
      play = garden.finish();
      root.add(play.root);
    }
    if (play && inside) {
      play.update(time);
    }
    for (const subject of subjects) {
      const inSight =
        inside &&
        Math.abs(subject.z - position.z) < 13.4 &&
        subject.side * position.x > -10.8;
      let room = rooms.get(subject.index);
      if (!inSight) {
        if (room) {
          room.root.visible = false;
        } else if (
          inside &&
          Math.abs(subject.z - position.z) < (subject.side < 0 ? 37 : 30)
        ) {
          // Opposite classrooms share a landing. Stagger their preparation.
          arrivals[subject.index].advance();
        }
        continue;
      }
      if (!room) {
        room = arrivals[subject.index].finish();
        room.teacher.setSeason(season);
        rooms.set(subject.index, room);
        root.add(room.root);
      }
      room.root.visible = true;
      room.animate(time, clock.darkness);
      room.teacher.update(time, position, -1);
    }
  }
  return {
    update,
    showEntrance,
    setSeason,
    get play() {
      return play;
    },
  };
}
