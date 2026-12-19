import * as T from "three";
import { companion } from "./companion";
import { frostTrails } from "./estate/skating";
import { lookouts } from "./stargazing";
import { footpath } from "./guidance";
import { printTrail } from "./imprints";
import { vec, shadow } from "./art";
import { courtLanterns, outsideBlocks } from "./grounds";
import type { Season } from "./calendar";
import type { Place } from "./rules";
import {
  canSummon,
  flightLimit,
  southMeadow,
  valleyHalfWidth,
  distance,
  floorHeight,
  inPassage,
  inCottage,
  onPier,
  immersion,
  onLake,
  pathways,
  placeAt,
  sites,
  type Site,
  type Point,
} from "./land";
import { speakerBlocks } from "./people";
import { estateBlocks } from "./estate";
import { createFlight } from "./flight";
import { inMill, millCameraBlocked, millDoor, millCentre } from "./mill";
import { elevation } from "./estate/layout";
import { Jump } from "./jump";
import { createWizard, createFox } from "./characters";

export function travelers(scene: T.Scene, camera: T.PerspectiveCamera) {
  const heroes = [createWizard(0), createWizard(1), createWizard(2)];
  const fox = createFox();
  const print = printTrail();
  let snowCovered = false;
  let swimming = 0;
  const trace = frostTrails(scene);
  const feet = [vec(), vec()];
  const contact = vec();
  let glide = 0;
  let wizard = heroes[0];
  // Path finding, the fox and the contact shadow use the floor projection.
  // The hero, wand and photo camera follow the physical jump above it.
  const pos = vec();
  const jump = new Jump();
  const underFoot = shadow(1.41, 0.84, 0.83),
    paw = shadow(1.03, 0.68, 0.86);
  const wizardGroup = new T.Group();
  wizardGroup.name = "Волшебник";
  wizardGroup.userData.mobile = true;
  fox.root.name = "Лисёнок";
  fox.root.userData.mobile = true;
  wizardGroup.add(...heroes.map((hero) => hero.root));
  scene.add(wizardGroup, fox.root, underFoot, paw, print.root);
  const [mentor, ...otherSpeakers] = speakerBlocks;
  const mentorBlock = [...mentor];
  const paths = pathways([
    ...outsideBlocks,
    ...estateBlocks,
    mentorBlock,
    ...otherSpeakers,
  ]);
  let assembly: Point[] = [];
  function reserveAisle(positions: Point[]) {
    assembly = positions;
    mentorBlock[2] = positions.length ? 0 : mentor[2];
    velocity.setScalar(0);
  }
  function avoidCrowd(point: Point) {
    for (const [index, other] of assembly.entries()) {
      const gap = distance(point, other);
      const margin = index === 0 ? 0.94 : 0.74;
      if (gap > 0 && gap < margin) {
        point.x = other.x + ((point.x - other.x) * margin) / gap;
        point.z = other.z + ((point.z - other.z) * margin) / gap;
      }
    }
  }
  const pup = companion(paths);
  const flight = createFlight(scene, camera, wizardGroup, pos, paths);
  let destination: Site | undefined;
  let route: Point[] = [];
  const guideLight = footpath(scene);
  let metresLeft = 0;
  let guidedStar = -1;
  let yaw = 0,
    tilt = 0,
    range = 5,
    bodyYaw = 0,
    walk = 0;
  let aim = 0,
    wandPose = 0;
  const velocity = vec(),
    castTarget = vec(),
    view = vec();
  const keys = new Set<string>();
  const stick = new T.Vector2();
  const clamp = T.MathUtils.clamp;
  function hero(id: number) {
    wizard = heroes[id];
    heroes.forEach((h, j) => (h.root.visible = j === id));
  }
  function face(target: T.Vector3) {
    castTarget.copy(target);
    aim = 0.63;
  }
  function reset(place: Place, at?: T.Vector3, angle?: number) {
    const outdoors = place === "yard";
    const start = sites[place];
    destination = undefined;
    guidedStar = -1;
    route = [];
    pos.copy(at ?? vec(start.x, floorHeight(start.x, start.z), start.z));
    jump.reset();
    swimming = snowCovered ? 0 : immersion(pos);
    yaw = bodyYaw = angle ?? start.angle;
    tilt = outdoors ? 0.207 : 0.02;
    range = outdoors ? 4.814 : 4.97;
    wizardGroup.rotation.y = bodyYaw;
    velocity.setScalar(0);
    aim = walk = wandPose = glide = 0;
    arm = 1;
    pup.reset(fox.root.position, pos, yaw);
    fox.root.rotation.y = pup.heading;
    fox.root.position.y = floorHeight(fox.root.position.x, fox.root.position.z);
    print.reset();
    view.copy(pos);
  }
  function orbit(x: number, y: number) {
    if (flight.active) {
      flight.orbit(x, y);
      return;
    }
    if (!destination) {
      guidedStar = -1;
    }
    yaw -= x * 0.0056;
    tilt = clamp(tilt - y * 0.0047, -0.82, 0.44);
  }
  function zoom(d: number) {
    range = clamp(range + d * 0.004, 3.22, 7.15);
  }
  function resetInputs() {
    keys.clear();
    stick.set(0, 0);
  }
  function stop(keepStar = false) {
    if (!keepStar) {
      guidedStar = -1;
    }
    route = [];
    destination = undefined;
  }
  function guide(site: Site, star = -1) {
    resetInputs();
    guidedStar = star;
    velocity.setScalar(0);
    destination = site;
    if (flight.active) {
      flight.land(sites[site]);
      return;
    }
    route = paths.route(pos, lookouts[guidedStar] ?? sites[site]);
  }
  function seatPose(
    time: number,
    position: T.Vector3,
    angle: number,
    pace: number,
    amount: number,
  ) {
    wizardGroup.position.copy(position);
    wizardGroup.rotation.y = angle;
    underFoot.position.copy(position);
    underFoot.position.y = 0.026;
    wizard.update(time, pace, 0);
    return wizard.sit(amount);
  }
  function leap() {
    return (
      swimming < 0.4 &&
      !flight.active &&
      !flight.dismounting &&
      jump.start(pos.y)
    );
  }
  function takeOff() {
    if (flight.active) {
      if (!flight.landing) {
        stop();
        flight.land();
      }
      return true;
    }
    if (jump.airborne || !flight.launch(yaw)) {
      return false;
    }
    jump.reset();
    stop();
    resetInputs();
    velocity.setScalar(0);
    return true;
  }
  function blocked(point: T.Vector3) {
    const { x, y, z } = point;
    // The camera fits in the space above the furniture, beyond the walking limit.
    if (inMill(point) || millDoor(point)) {
      return millCameraBlocked(point);
    }
    if (
      z > southMeadow &&
      (z > flightLimit.south || Math.abs(x) > valleyHalfWidth(z))
    ) {
      return y < elevation(x, z) + 0.4;
    }
    if (inCottage(point)) {
      if (x > -21.27) {
        return Math.abs(z - 42) > 0.766 || y > 2.78;
      }
      const backWall = Math.abs(z - 42) < 1.531 ? -25.103 : -26.12;
      return y < 1.34 || y > 4.5 || x < backWall || Math.abs(z - 42) > 2.398;
    }
    if (inPassage(x, z) && y > floorHeight(x, z) + 3.19) {
      return true;
    }
    return !paths.free(x, z, 0.07, y) || floorHeight(x, z) > y - 0.31;
  }
  // Raise the lens gradually as a courtyard light crosses the sightline.
  // Its glow is wider than its collision volume, especially in a jump.
  function clearLanterns(eye: T.Vector3) {
    if (pos.z < 0 || pos.z > 23 || Math.abs(pos.x) > 15) {
      return 0;
    }
    const dx = eye.x - pos.x;
    const dz = eye.z - pos.z;
    let lift = 0;
    for (const [x, z] of courtLanterns) {
      const along = ((x - pos.x) * dx + (z - pos.z) * dz) / (dx * dx + dz * dz);
      const u = clamp(along, 0, 1);
      const gap = Math.hypot(pos.x + u * dx - x, pos.z + u * dz - z);
      const near = 1 - T.MathUtils.smoothstep(gap, 0.3, 1.8);
      const ahead = T.MathUtils.smoothstep(along, 0, 0.4);
      lift = Math.max(lift, near * ahead * 1.73);
    }
    return lift;
  }
  let arm = 1;
  function follow(place: Place, dt: number) {
    const yard = place === "yard";
    const passage = inPassage(pos.x, pos.z);
    const opening = Math.min(
      Math.hypot(pos.x - millCentre.x, pos.z - millCentre.z - 3.2),
      Math.hypot(pos.x + 20.45, pos.z - 42),
      Math.hypot(pos.x, Math.max(0, pos.z + 19, -28 - pos.z)),
      Math.hypot(Math.abs(pos.x) - 15.5, pos.z - 1.5),
    );
    const shoulder = camera.aspect > 1.17 ? (yard ? 1.42 : 1.49) : 0.5;
    const terrace =
      pos.z < -13 && pos.z > -17.5
        ? T.MathUtils.smoothstep(Math.abs(pos.x), 5, 9)
        : 0;
    const easternDoor =
      (1 -
        T.MathUtils.smoothstep(
          Math.hypot(pos.x - 11.35, pos.z - 1.5),
          1.34,
          5.63,
        )) *
      T.MathUtils.smoothstep(-Math.sin(yaw), 0.52, 0.94);
    const offset =
      T.MathUtils.lerp(shoulder, 0.31, terrace) *
        T.MathUtils.smoothstep(opening, 1.3, 6.3) -
      easternDoor * 2.113;
    // Keep the horizon steady at a distance and lift the lens near walls.
    const pivot = vec(0, 1.63 + jump.height - swimming * 0.61, 0).add(pos);
    const lateral = vec(Math.cos(yaw), 0, -Math.sin(yaw));
    const backward = vec(Math.sin(yaw), 0, Math.cos(yaw));
    const interior =
      1 -
      T.MathUtils.smoothstep(
        Math.min(
          Math.hypot(pos.x + 24, pos.z - 42),
          Math.hypot(pos.x - millCentre.x, pos.z - millCentre.z),
        ),
        2.65,
        5.25,
      );
    const runback = walk * walk * 0.58;
    const desiredRange = T.MathUtils.lerp(
      range + runback,
      Math.min(3.368, range),
      interior,
    );
    const distance = desiredRange * Math.cos(tilt);
    const desired = pivot
      .clone()
      .addScaledVector(backward, distance)
      .addScaledVector(lateral, offset);
    desired.y =
      pos.y +
      jump.height * 0.21 -
      swimming * 0.53 +
      (yard ? 2.16 : 2.06) -
      Math.sin(tilt) * (desiredRange - 1) +
      interior * 0.49;
    // Centre the boom before it reaches the side arch. At the edge of the
    // corridor a shoulder offset would otherwise point through the wall.
    const arch = Math.abs(Math.abs(pos.x) - 15.8);
    const cross = Math.abs(pos.z - 1.5);
    if (arch < 5.3 && cross < 3) {
      const through =
        (1 - T.MathUtils.smoothstep(arch, 3.1, 5.3)) *
        (1 - T.MathUtils.smoothstep(cross, 1.15, 3)) *
        T.MathUtils.smoothstep(Math.abs(Math.sin(yaw)), 0.65, 0.9);
      desired.z = T.MathUtils.lerp(desired.z, 1.5, through);
    }
    const lift = clearLanterns(desired);
    desired.y += lift;
    let reach = 1;
    const probe = vec();
    for (let step = 1; step <= 40; step++) {
      probe.lerpVectors(pivot, desired, step / 40);
      if (blocked(probe)) {
        reach = (step - 1) / 40;
        break;
      }
    }
    // Move in before a wall can cover the hero, ease out once it is clear.
    arm = Math.min(reach, T.MathUtils.damp(arm, reach, 9, dt));
    view.lerpVectors(pivot, desired, arm);
    const close = 1 - T.MathUtils.smoothstep(arm * distance, 1, 4.78);
    view.y = Math.max(pos.y + 0.63, view.y) + 1.55 * close;
    if (!jump.airborne) {
      view.y += 0.027 * walk * Math.sin(wizard.stride * 2 + 0.4);
    }
    if (inCottage(pos)) {
      const doorway =
        -21.44 + T.MathUtils.smoothstep(pos.x, -23.39, -21.49) * 5.5;
      view.x = Math.min(doorway, view.x);
      view.y = Math.min(3.24, view.y);
    }
    if (inCottage(view) && view.x > -21.55) {
      view.y = Math.min(2.612, view.y);
    }
    if (passage || inPassage(view.x, view.z)) {
      view.y = Math.min(view.y, pos.y + 2.55);
    }
    if (Math.abs(pos.x) < 1.9 && Math.abs(view.x) < 1.9) {
      const midpoint = (view.z + pos.z) / 2;
      const corridor =
        1 - T.MathUtils.smoothstep(Math.abs(midpoint + 23.95), 4.6, 8.1);
      const straight = T.MathUtils.smoothstep(
        Math.abs(Math.cos(yaw)),
        0.9,
        0.99,
      );
      view.x *= 1 - 0.89 * corridor * straight;
    }
    const groundDistance = Math.hypot(view.x - pos.x, view.z - pos.z);
    camera.position.copy(view);
    camera.rotation.order = "YXZ";
    camera.rotation.z = 0;
    const portraitAssist = yard
      ? 0
      : 1 - T.MathUtils.smoothstep(camera.aspect, 0.6, 1.17);
    camera.rotation.y = yaw - portraitAssist * 0.085 * arm;
    const lookDown = -Math.atan2(
      view.y - pos.y - jump.height - 1.17 + swimming * 0.67,
      Math.max(0.22, groundDistance),
    );
    camera.rotation.x = T.MathUtils.lerp(
      tilt * 0.62 - Math.atan2(lift + 0.31 * swimming, distance),
      lookDown,
      Math.max(close, interior * 0.62),
    );
    camera.updateMatrixWorld();
  }
  function walkFrame(
    t: number,
    dt: number,
    channel: boolean,
    ringGoal?: T.Vector3,
  ) {
    print.root.visible = false;
    underFoot.visible =
      paw.visible =
      fox.root.visible =
        wizardGroup.visible && !flight.active;
    if (flight.active) {
      glide = swimming = 0;
      trace(t, feet, 0);
      guideLight(t, pos, []);
      if (destination) {
        metresLeft = distance(pos, sites[destination]);
      }
      flight.update(t, dt, keys, stick, ringGoal);
      wizard.update(t, 0, 0, true, flight.speed, flight.bank);
      yaw = bodyYaw = flight.yaw;
      if (!flight.active) {
        tilt = 0;
        walk = 0;
        pup.reset(fox.root.position, pos, yaw);
        if (destination) {
          guide(destination, guidedStar);
        }
      }
      return false;
    }
    const turnTo = (angle: number, strength: number) => {
      const delta = angle - yaw;
      yaw +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) *
        (1 - Math.exp(-dt * strength));
    };
    const held = (...codes: string[]) =>
      Number(codes.some((code) => keys.has(code)));
    yaw += dt * 1.97 * (held("KeyQ", "ArrowLeft") - held("KeyE", "ArrowRight"));
    const move = vec(
      held("KeyD") - held("KeyA") + stick.x,
      0,
      held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp") + stick.y,
    );
    if (move.lengthSq() > 1) {
      move.normalize();
    }
    if (
      move.lengthSq() > 0.01 ||
      held("KeyQ", "ArrowLeft", "KeyE", "ArrowRight")
    ) {
      stop();
    }
    const top =
      held("ShiftLeft", "ShiftRight") || stick.length() > 0.91 ? 7.35 : 4.12;
    const swimFactor = 1 - swimming * 0.42;
    move
      .applyAxisAngle(T.Object3D.DEFAULT_UP, yaw)
      .multiplyScalar(top * swimFactor);
    const next = pos.clone();
    if (destination) {
      const lookout = lookouts[guidedStar];
      const site = lookout ?? sites[destination];
      const waypoint = route[0];
      if (waypoint) {
        const gap = distance(pos, waypoint);
        const travelSpeed = 8.5 * swimFactor;
        const speed = Math.min(gap / dt, travelSpeed);
        velocity
          .set(waypoint.x - pos.x, 0, waypoint.z - pos.z)
          .normalize()
          .multiplyScalar(speed);
        next.addScaledVector(velocity, dt);
        if (gap < dt * travelSpeed + 0.001) {
          route.shift();
        }
        if (route.length <= 1 && gap < 2.1) {
          turnTo(site.angle, 6);
        } else {
          turnTo(Math.atan2(-velocity.x, -velocity.z), 6);
        }
        tilt = T.MathUtils.damp(tilt, lookout?.tilt ?? 0.036, 4, dt);
      } else {
        turnTo(site.angle, 10);
        velocity.setScalar(0);
        const delta = site.angle - yaw;
        if (Math.cos(delta) > 0.999) {
          bodyYaw = yaw = site.angle;
          if (lookout) {
            tilt = lookout.tilt;
          }
          stop(true);
        }
      }
    } else {
      const traction = jump.airborne ? 3.4 : 14 - 10.43 * glide;
      velocity.lerp(move, 1 - Math.exp(-dt * traction));
      next.addScaledVector(velocity, dt);
      // Guide the last metre into the narrow arch without changing the camera.
      if (
        next.z < -15 &&
        next.z > -19.1 &&
        velocity.z < -0.5 &&
        Math.abs(next.x) < 2.1 &&
        Math.abs(velocity.x) < 0.6
      ) {
        next.x = T.MathUtils.damp(next.x, 0, 8, dt);
      }
      if (assembly.length) {
        avoidCrowd(next);
      }
      paths.slide(next, pos);
    }
    next.y = floorHeight(next.x, next.z);
    jump.update(dt, next.y);
    const place = placeAt(next);
    const speed = Math.min(
      1,
      pos.distanceTo(next) / Math.max(0.0001, dt * 5.4),
    );
    walk = T.MathUtils.damp(walk, speed, 13, dt);
    pos.copy(next);
    if (velocity.lengthSq() > 0.05) {
      bodyYaw = Math.atan2(-velocity.x, -velocity.z);
    }
    aim = Math.max(0, aim - dt);
    if (aim > 0.1 || channel) {
      bodyYaw = Math.atan2(pos.x - castTarget.x, pos.z - castTarget.z);
    }
    const delta = bodyYaw - wizardGroup.rotation.y;
    wizardGroup.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16));
    const depth = snowCovered || jump.airborne ? 0 : immersion(pos);
    // Keep the navigation plane at y=0. Only the rendered body and the
    // camera settle into the water when the ice thaws under a stationary hero.
    swimming = T.MathUtils.damp(swimming, depth, 12, dt);
    if (swimming < 0.001) {
      swimming = 0;
    }
    wizardGroup.position.copy(pos);
    const deck = !snowCovered && onPier(pos) ? 0.027 : 0;
    wizardGroup.position.y +=
      jump.height + deck - swimming * (0.79 + 0.032 * Math.sin(t * 3.1));
    wandPose = T.MathUtils.damp(
      wandPose,
      channel || aim > 0.27 ? 1 : 0,
      18,
      dt,
    );
    const frozen = snowCovered && onLake(pos);
    const skating = frozen && (top > 6 || destination) ? speed : 0;
    glide = jump.airborne
      ? 0
      : T.MathUtils.damp(glide, skating, frozen ? 5.8 : 15, dt);
    const step = wizard.update(
      t,
      walk,
      wandPose,
      false,
      0,
      0,
      glide,
      jump.progress,
      jump.compression,
      swimming,
    );
    const footfall = depth === 0 && (jump.landed || (!jump.airborne && step));
    if (footfall || (frozen && glide > 0.15)) {
      wizard.boots(feet[0], feet[1]);
      contact.copy(feet[0].y < feet[1].y ? feet[0] : feet[1]);
      contact.y = pos.y + 0.026;
    }
    trace(t, feet, frozen ? glide : 0);
    if (wandPose > 0.012) {
      wizard.pointWandAt(
        castTarget,
        T.MathUtils.smoothstep(wandPose, 0.026, 0.888),
      );
    }
    const friend = fox.root.position;
    const run = pup.follow(friend, pos, yaw, dt);
    fox.root.rotation.y = pup.heading;
    const paddling = snowCovered ? 0 : immersion(friend);
    const foxDeck = !snowCovered && onPier(friend) ? 0.027 : 0;
    friend.y =
      floorHeight(friend.x, friend.z) +
      foxDeck -
      paddling * (0.215 + 0.012 * Math.sin(t * 5));
    fox.update(t, run, paddling);
    paw.visible &&= paddling === 0;
    underFoot.visible &&= depth === 0;
    underFoot.position.copy(pos);
    underFoot.material.opacity = 0.83 / (1 + jump.height * 2.3);
    paw.position.copy(friend);
    for (const mark of [underFoot, paw]) {
      mark.position.y += !snowCovered && onPier(mark.position) ? 0.051 : 0.023;
      mark.rotation.x =
        -Math.PI / 2 +
        (mark.position.y > 0.03 && mark.position.y < 4 && !onPier(mark.position)
          ? 0.322
          : 0);
    }
    if (snowCovered) {
      print.update(
        t,
        footfall ? contact : undefined,
        wizardGroup.rotation.y,
        friend,
        pup.heading,
        run,
        jump.landed ? feet : undefined,
      );
    }
    metresLeft = guideLight(t, pos, route);
    follow(place, dt);
    flight.idle(t, dt);
    return footfall;
  }
  return {
    pos,
    keys,
    stick,
    hero,
    heroes,
    face,
    reset,
    orbit,
    zoom,
    resetInputs,
    walkFrame,
    seatPose,
    reserveAisle,
    guide,
    stop,
    leap,
    get jumpHeight() {
      return jump.height;
    },
    get airborne() {
      return jump.airborne;
    },
    get landed() {
      return jump.landed;
    },
    takeOff,
    flight,
    get heading() {
      return yaw;
    },
    contact,
    get swimming() {
      return swimming;
    },
    get glide() {
      return glide;
    },
    get metresLeft() {
      return metresLeft;
    },
    get guidedStar() {
      return guidedStar;
    },
    get destination() {
      return destination;
    },
    get openSky() {
      return canSummon(pos.x, pos.z) && paths.free(pos.x, pos.z, 0.65);
    },
    cameraBlocked: blocked,
    free: paths.free,
    setSeason(season: Season) {
      snowCovered = season === "winter";
      if (snowCovered) {
        swimming = 0;
      }
      for (const actor of heroes) {
        actor.setSeason(season);
      }
      fox.setSeason(season);
      print.reset();
      trace.reset();
      glide = 0;
    },
    showParty(show: boolean) {
      wizardGroup.visible = show;
      fox.root.visible =
        paw.visible =
        underFoot.visible =
          show && !flight.active;
    },
    track(point: T.Vector3) {
      castTarget.copy(point);
    },
    tip: () => wizard.tip.getWorldPosition(vec()),
  };
}
