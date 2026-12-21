import { MathUtils, Vector3, type Group } from "three";
import type { Season } from "../calendar";
import { friendshipScene, meetingFor } from "../friendship/scene";
import type { Friend } from "../friendship/story";
import { floorHeight, type Point, type pathways } from "../land";
import { resident, type createPeople } from "../people";
import { countryFree, countryHeight } from "../skyway/country";
import { travellers } from "../skyway/travellers";
import { outings } from "./outings";
import {
  Stroll,
  type Motion,
  type Outing,
  type Route,
  type Traveller,
} from "./stroll";

type Actor = ReturnType<typeof resident>;
type Paths = ReturnType<typeof pathways>;

export interface Passer {
  id: string;
  friend?: Friend;
  root: Group;
  name: string;
  role: string;
  story: Outing;
  line: string;
  distance: number;
}

const direct: Route = (_, to) => [to];

function walker(
  outing: Outing,
  paths: Paths,
  pupil?: Actor,
  local?: Traveller,
) {
  const route = local ? direct : paths.route;
  const elevation = local ? countryHeight : floorHeight;
  const meeting = pupil && meetingFor(pupil.name);
  const free = local ? countryFree : (p: Point) => paths.free(p.x, p.z);
  let actor = pupil;
  let previous: Season | undefined;
  let track = new Stroll(outing.stops, outing.speed, route);
  const motion: Motion = {
    speed: 0,
    yaw: track.yaw,
    skating: false,
    attentive: false,
    resting: 0,
  };
  const offset = new Vector3();
  const candidate = new Vector3();
  let encounter: Passer | undefined;
  let side: number | undefined;
  let gap = Infinity;
  let greetingTime = 0;

  function prepare(season: Season) {
    if (season === previous) {
      return;
    }
    const winter = season === "winter" ? outing.winter : undefined;
    if (!!winter !== motion.skating) {
      motion.skating = !!winter;
      track = winter
        ? new Stroll(winter, outing.speed * 1.65, direct)
        : new Stroll(outing.stops, outing.speed, route);
      offset.setScalar(0);
      side = undefined;
    }
    if (local) {
      actor?.setSeason(season);
    }
    previous = season;
  }

  function introduce(parent: Group, index: number) {
    if (!actor && local) {
      actor = resident(
        {
          ...local,
          home: [track.x, elevation(track.x, track.z), track.z],
          yaw: track.yaw,
        },
        index + 60,
      );
      actor.setSeason(previous!);
      parent.add(actor.root);
    }
    if (actor) {
      encounter = {
        id: "walk-" + actor.name,
        name: actor.name,
        role: actor.role,
        root: actor.root,
        story: outing,
        line: track.line,
        distance: gap,
      };
    }
  }

  // Move to the same shoulder throughout a close pass. When the path
  // borders a fence or a stair, test the other side before moving aside.
  function giveWay(hero: Vector3, dt: number, passing: boolean) {
    let desired = 0;
    if (passing) {
      const clearance = 1.04 * (1 - MathUtils.smoothstep(gap, 0.42, 1.45));
      side ??= Math.atan2(hero.z - track.z, track.x - hero.x);
      for (const angle of [side, side + Math.PI]) {
        candidate.set(
          track.x + Math.sin(angle) * clearance,
          0,
          track.z + Math.cos(angle) * clearance,
        );
        if (
          free(candidate) &&
          Math.abs(
            elevation(candidate.x, candidate.z) - elevation(track.x, track.z),
          ) < 0.42
        ) {
          side = angle;
          desired = clearance;
          break;
        }
      }
    } else {
      side = undefined;
    }
    const turn = side ?? 0;
    offset.x = MathUtils.damp(offset.x, Math.sin(turn) * desired, 13, dt);
    offset.z = MathUtils.damp(offset.z, Math.cos(turn) * desired, 13, dt);
  }

  function step(
    hero: Vector3,
    dt: number,
    season: Season,
    canGreet: boolean,
    speaking: boolean,
    showFriends: boolean,
    reunited: boolean,
  ) {
    // Keep the walk and its greeting timer intact while a pupil is busy
    // with the story. These are the same two actors, even on the ice.
    if (meeting && encounter && actor) {
      encounter.friend = showFriends ? meeting.id : undefined;
      if (showFriends) {
        meeting.prepare(season);
        meeting.motion.sad = !reunited;
        gap = meeting.position.distanceTo(hero);
        actor.root.visible = gap <= 86;
        meeting.motion.attentive = speaking || (canGreet && gap < 4);
        return gap;
      }
    }
    prepare(season);
    gap = Math.hypot(track.x - hero.x, track.z - hero.z);
    const close =
      gap < 4.5 && Math.abs(elevation(track.x, track.z) - hero.y) < 1.25;
    // Give the player time to answer a wave. If they stay here to watch,
    // continue the errand and wait for a fresh approach before waving again.
    if (!close) {
      greetingTime = 0;
    }
    const greeting =
      canGreet && close && gap < (motion.attentive ? 3.75 : 3.15);
    if (greeting) {
      greetingTime += dt;
    }
    motion.attentive = speaking || (greeting && greetingTime < 6);
    track.advance(dt, motion.attentive);
    const passing = close && gap < 1.45;
    if (
      !speaking &&
      (side !== undefined || passing || offset.lengthSq() > 0.00001)
    ) {
      giveWay(hero, dt, passing);
    }
    if (gap > 86 && actor) {
      actor.root.visible = false;
    }
    return gap;
  }

  function draw(
    time: number,
    hero: Vector3,
    dialogueTime: number,
    heading: number,
  ) {
    if (!actor || !encounter || gap > 86) {
      return;
    }
    const feet = actor.root.position;
    if (encounter.friend && meeting) {
      feet.copy(meeting.position);
      if (dialogueTime >= 0) {
        meeting.motion.yaw = heading;
      }
      actor.update(time, hero, dialogueTime, meeting.motion);
    } else {
      if (dialogueTime < 0) {
        feet.x = track.x + offset.x;
        feet.z = track.z + offset.z;
        feet.y = elevation(feet.x, feet.z);
      }
      motion.speed = track.speed;
      motion.gesture = track.gesture ?? outing.gesture;
      motion.resting = track.resting;
      motion.yaw = dialogueTime >= 0 ? heading : track.yaw;
      actor.update(time, hero, dialogueTime, motion);
    }
    if (!actor.root.visible || gap > 8 || Math.abs(feet.y - hero.y) > 1.25) {
      return;
    }
    encounter.distance = feet.distanceTo(hero);
    encounter.line = track.line;
    return encounter;
  }

  return {
    step,
    draw,
    introduce,
    get ready() {
      return !!encounter;
    },
    get id() {
      return encounter?.id;
    },
  };
}

export function promenade(
  school: ReturnType<typeof createPeople>,
  paths: Paths,
) {
  const props = friendshipScene(school.root);
  const walkers = school.pupils.map((pupil) =>
    walker(outings[pupil.name], paths, pupil),
  );
  walkers.forEach((person, index) => person.introduce(school.root, index));
  for (const local of travellers) {
    walkers.push(walker(local, paths, undefined, local));
  }
  const visible: Passer[] = [];
  const point = new Vector3();
  function unobstructed(
    hero: Vector3,
    other: Vector3,
    blocked: (p: Vector3) => boolean,
  ) {
    const n = Math.ceil(hero.distanceTo(other) / 0.28);
    for (let i = 1; i < n; i++) {
      point.lerpVectors(hero, other, i / n);
      point.y += 1.22;
      if (blocked(point)) {
        return false;
      }
    }
    return true;
  }

  function update(
    time: number,
    dt: number,
    hero: Vector3,
    season: Season,
    blocked: (p: Vector3) => boolean,
    canGreet: boolean,
    speaker?: { id: string; yaw: number },
    dialogueTime = 0,
    showFriends = false,
    fed = false,
    reunited = false,
  ) {
    props(time, hero, season, showFriends, fed);
    visible.length = 0;
    let nearest = 78;
    let newcomer = -1;
    for (const [index, person] of walkers.entries()) {
      const speaking = !!speaker && speaker.id === person.id;
      const gap = person.step(
        hero,
        dt,
        season,
        canGreet,
        speaking,
        showFriends,
        reunited,
      );
      if (!person.ready && gap < nearest) {
        nearest = gap;
        newcomer = index;
      }
    }
    // Allocate at most one new animated figure per frame, even on arrival
    // by train or griffin. Farther walkers only need their track position.
    if (newcomer !== -1) {
      walkers[newcomer].introduce(school.root, newcomer);
    }
    for (const person of walkers) {
      const speaking = !!speaker && speaker.id === person.id;
      const who = person.draw(
        time,
        hero,
        speaking ? dialogueTime : -1,
        speaker?.yaw ?? 0,
      );
      if (canGreet && who && unobstructed(hero, who.root.position, blocked)) {
        visible.push(who);
      }
    }
    visible.sort((a, b) => a.distance - b.distance);
  }

  function nearby() {
    const first = visible[0];
    return first && first.distance <= 3.35 ? first : undefined;
  }
  return { visible, nearby, update };
}
