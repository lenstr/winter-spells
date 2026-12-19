import * as T from "three";
import { professor } from "../people";
import type { Season } from "../calendar";
import { gallery } from "./gallery";
import { playhouse } from "./fireflies";
import { classroom } from "./classes";
import { subjects, northDoor } from "./plan";

function teachingRoom(subject: (typeof subjects)[number]) {
  const { index, side, angle, tutor } = subject;
  const room = classroom(index);
  room.root.position.set(side * 11, subject.y, subject.z);
  room.root.rotation.y = angle;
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

export function teachingWing(scene: T.Scene) {
  const root = new T.Group();
  root.name = "Учебное крыло";
  scene.add(root);
  let stairs: ReturnType<typeof gallery> | undefined;
  let play: ReturnType<typeof playhouse> | undefined;
  const rooms = new Map<number, ReturnType<typeof teachingRoom>>();
  let season: Season = "autumn";
  function setSeason(next: Season) {
    season = next;
    for (const room of rooms.values()) {
      room.teacher.setSeason(next);
    }
  }
  function update(time: number, position: T.Vector3, visible: boolean) {
    root.visible = visible;
    if (!visible) {
      return;
    }
    if (!stairs) {
      stairs = gallery();
      stairs.root.position.set(0, 4, northDoor);
      root.add(stairs.root);
    }
    stairs.update(time);
    if (position.z < northDoor - 27 && !play) {
      play = playhouse();
      root.add(play.root);
    }
    if (play) {
      play.root.visible = position.z < northDoor - 27;
      if (play.root.visible) {
        play.update(time);
      }
    }
    for (const subject of subjects) {
      const inSight =
        Math.abs(subject.z - position.z) < 13.4 &&
        subject.side * position.x > -10.8;
      let room = rooms.get(subject.index);
      if (!inSight) {
        if (room) {
          room.root.visible = false;
        }
        continue;
      }
      if (!room) {
        room = teachingRoom(subject);
        room.teacher.setSeason(season);
        rooms.set(subject.index, room);
        root.add(room.root);
      }
      room.root.visible = true;
      room.animate(time);
      room.teacher.update(time, position, -1);
    }
  }
  return {
    update,
    setSeason,
    get play() {
      return play;
    },
  };
}
