import * as T from "three";
import {
  entrance,
  inSchool,
  northDoor,
  schoolCamera,
  schoolFloor,
  schoolMove,
  schoolRoute,
  firstWingIndex,
  schoolStop,
  byFireflies,
} from "./academic/plan";
import {
  galleryGate,
  galleryAt,
  bridgeStart,
  vestibuleStart,
  wingAt,
  wingEntrance,
  wingDestinations,
  wingTrail,
} from "./castle/wingPlan";
import { second, split } from "./duo";
import { laneOffset, onPitch } from "./pitchPlan";
import { createKitten } from "./kitten";
import { companion } from "./companion";
import { Excursion } from "./rail/excursion";
import { countryDismount, countryHeight } from "./skyway/country";
import { hikeRoute, square } from "./skyway/walk";
import { type AirStop } from "./skyway/plan";
import { Journey, type Arrival } from "./rail/journey";
import { frostTrails } from "./estate/skating";
import { lookouts } from "./stargazing";
import { footpath } from "./guidance";
import { printTrail, tiltOnHills } from "./imprints";
import { vec, shadow } from "./art";
import { courtLanterns, outsideBlocks } from "./grounds";
import type { Season } from "./calendar";
import type { Place } from "./rules";
import type { Quarters, Door } from "./quarters";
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
import type { House } from "./houses";
import { inMill, millCameraBlocked, millDoor, millCentre } from "./mill";
import { elevation } from "./estate/layout";
import { Jump } from "./jump";
import { Dive } from "./friendship/dive";
import { lakeView } from "./friendship/underwater";
import { createWizard, createFox, retireWizard } from "./characters";
import type { Profile } from "./character/profile";
import { portraitPose } from "./character/wardrobe";
import { SecretDoors, bannerZ } from "./castle/secretPlan";

export function travelers(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  quarters: Quarters,
  profile?: Profile,
) {
  const heroes = [0, 1, 2].map((variant) =>
    createWizard(variant, second, profile),
  );
  const portraits = heroes.map((actor) => portraitPose(actor.root));
  const fox = second ? createKitten() : createFox();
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
  const dive = new Dive();
  const secrets = new SecretDoors();
  const water = lakeView(scene, camera);
  let swimYaw = 0;
  let swimTilt = 0;
  let swimHeading = 0;
  let watchingMosaic = false;
  const journey = new Journey(second);
  const ride = new Excursion();
  const indoorTrail: T.Vector3[] = [];
  let indoors = false;
  const underFoot = shadow(1.41, 0.84, 0.83),
    paw = shadow(1.03, 0.68, 0.86);
  const wizardGroup = new T.Group();
  wizardGroup.rotation.order = "YXZ";
  wizardGroup.name = "Волшебник";
  wizardGroup.userData.mobile = true;
  fox.root.name = second ? "Котёнок" : "Лисёнок";
  fox.root.userData.mobile = true;
  wizardGroup.add(...heroes.map((hero) => hero.root));
  scene.add(wizardGroup, fox.root, underFoot, paw, print.root);
  const paths = pathways([...outsideBlocks, ...estateBlocks, ...speakerBlocks]);
  const pup = companion(paths);
  const flight = createFlight(scene, camera, wizardGroup, pos, paths, second);
  let destination: Site | undefined;
  let hiking: AirStop | undefined;
  let shelf: Door | undefined;
  let route: Point[] = [];
  let lesson: number | undefined;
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
  const touchStick = new T.Vector2();
  const padStick = new T.Vector2();
  const clamp = T.MathUtils.clamp;
  function hero(id: number) {
    wizard = heroes[id];
    heroes.forEach((h, j) => (h.root.visible = j === id));
  }
  function dress(next: Profile | undefined, season: Season) {
    for (const slot of [0, 1]) {
      if (slot !== profile?.slot && slot !== next?.slot) {
        continue;
      }
      const old = heroes[slot].root;
      const model = createWizard(slot, second, next);
      model.root.traverse((part) => {
        part.layers.mask = old.layers.mask;
      });
      portraits[slot] = portraitPose(model.root);
      model.setSeason(season);
      retireWizard(old);
      heroes[slot] = model;
      wizardGroup.add(model.root);
    }
    profile = next;
    hero(next?.slot ?? 0);
  }
  function face(target: T.Vector3) {
    castTarget.copy(target);
    aim = 0.63;
  }
  function reset(place: Place, at?: T.Vector3, angle?: number) {
    quarters.reset();
    journey.reset();
    ride.reset();
    indoorTrail.length = 0;
    indoors = false;
    shelf = undefined;
    lesson = undefined;
    const outdoors = place === "yard";
    const start = sites[place];
    destination = undefined;
    hiking = undefined;
    guidedStar = -1;
    route = [];
    const startX = outdoors && second ? start.x + 1.62 : start.x;
    pos.copy(at ?? vec(startX, floorHeight(startX, start.z), start.z));
    jump.reset();
    resetDive();
    swimming = dive.immersionAt(pos);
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
    if (dive.diving || dive.amount > 0) {
      if (water.rescue.battle) {
        return;
      }
      watchingMosaic = false;
      swimYaw -= x * 0.0056;
      swimTilt = clamp(swimTilt - y * 0.0047, -0.82, 0.44);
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
    touchStick.set(0, 0);
    padStick.set(0, 0);
  }
  function stop(keepStar = false) {
    if (!keepStar) {
      guidedStar = -1;
    }
    route = [];
    shelf = undefined;
    lesson = undefined;
    destination = undefined;
    hiking = undefined;
  }
  let lastPlan = 0;
  let following = false;
  const fieldEntrance = split
    ? { ...sites.pitch, z: sites.pitch.z + (second ? laneOffset : -laneOffset) }
    : sites.pitch;
  function walkTarget(site: Site) {
    if (hiking !== undefined) {
      return hiking === "home" ? sites[site] : square(hiking);
    }
    if (journey.locked) {
      return journey.target;
    }
    if (lesson !== undefined) {
      const stop = schoolStop(lesson);
      return "interior" in stop && secrets.wing(stop.side).open
        ? stop.interior
        : stop.desk;
    }
    return (
      shelf?.approach ??
      lookouts[guidedStar] ??
      (site === "pitch" ? fieldEntrance : sites[site])
    );
  }
  function planWalk(site: Site) {
    // Continue on the public floor reached by the secret passage. Only
    // the library door opens straight onto the outdoor pathfinder.
    const passage = quarters.exit(pos);
    const start = passage.at(-1) ?? pos;
    const inside = inSchool(start);
    if (hiking !== undefined) {
      const school = inside ? schoolRoute(start) : [];
      if (wingAt(start) && !school.length) {
        route = [];
        return;
      }
      const path = hikeRoute(
        school.at(-1) ?? start,
        hiking,
        journey,
        paths,
        sites[site],
      );
      route = [...passage, ...school, ...path];
      return;
    }
    if (journey.locked) {
      route = journey.route(pos);
      return;
    }
    const gallery = shelf?.gallery;
    if (shelf && gallery && galleryAt(start) === gallery) {
      const centre = { x: start.x, y: schoolFloor(start), z: gallery.via.z };
      route = [...passage, centre, shelf.approach];
      return;
    }
    const stopIndex = gallery ? firstWingIndex + gallery.via.id : lesson;
    const wing =
      stopIndex === undefined
        ? undefined
        : wingDestinations[stopIndex - firstWingIndex];
    const bridge = shelf && gallery ? [shelf.approach] : [];
    if (wing && !inside && start.z > -22) {
      const gate = wingEntrance(wing.side);
      route = [
        ...passage,
        ...paths.route(start, gate),
        ...wingTrail(wing.side, gate, wing, secrets),
        ...bridge,
      ];
      return;
    }
    if (stopIndex !== undefined && inside) {
      route = [
        ...passage,
        ...schoolRoute(start, stopIndex, secrets),
        ...bridge,
      ];
      return;
    }
    const directExit =
      wingAt(start) && site !== "hall" && (start.z > -62 || galleryAt(start));
    const wayOut = directExit
      ? wingTrail(start.x < 0 ? -1 : 1, start, "front")
      : inside
        ? schoolRoute(start)
        : [];
    if (wingAt(start) && !wayOut.length) {
      route = [];
      return;
    }
    const origin = wayOut.at(-1) ?? start;
    if (stopIndex !== undefined) {
      route = [
        ...passage,
        ...wayOut,
        ...paths.route(origin, entrance),
        ...schoolRoute(entrance, stopIndex, secrets),
        ...bridge,
      ];
      return;
    }
    const goal = walkTarget(site);
    route = [...passage, ...wayOut, ...paths.route(origin, goal)];
  }
  function hike(goal: AirStop, valleyGoal: Site = "yard") {
    if (
      flight.active ||
      ride.active ||
      journey.atStation ||
      journey.zone === "coach"
    ) {
      return false;
    }
    stop();
    resetInputs();
    velocity.setScalar(0);
    hiking = goal;
    destination = goal === "home" ? valleyGoal : "road";
    planWalk(destination);
    if (!route.length) {
      stop();
      return false;
    }
    return true;
  }
  function guide(site: Site, star = -1, book?: Door, subject?: number) {
    if (journey.onRoad) {
      hike("home", site);
      return;
    }
    hiking = undefined;
    if (journey.locked) {
      site = "station";
      star = -1;
      book = undefined;
      subject = undefined;
    }
    lesson = subject;
    shelf = book;
    resetInputs();
    guidedStar = star;
    velocity.setScalar(0);
    destination = site;
    if (flight.active) {
      route = [sites[site]];
    } else {
      planWalk(site);
    }
  }

  // A destination only marks a path. Walking by hand, turning the camera,
  // stopping to cast and taking a different street must all keep it visible.
  function followMarker(t: number, site: Site) {
    const goal = walkTarget(site);
    if (distance(pos, goal) < (shelf ? 0.94 : 0.72) && !quarters.inside(pos)) {
      stop(true);
      return;
    }
    while (route.length > 1 && distance(pos, route[0]) < 0.44) {
      route.shift();
    }
    if (t - lastPlan > 0.42 && !quarters.inside(pos)) {
      lastPlan = t;
      if (hiking !== undefined || inSchool(pos) || journey.locked) {
        planWalk(site);
        return;
      }
      const next = route[0];
      if (
        !next ||
        !paths.clearLine(pos, next, 0.27) ||
        (route.length > 1 && paths.clearLine(pos, route[1]))
      ) {
        planWalk(site);
      }
    }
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
      !ride.active &&
      !journey.sitting &&
      !dive.diving &&
      !dive.amount &&
      swimming < 0.4 &&
      !flight.active &&
      !flight.dismounting &&
      jump.start(pos.y)
    );
  }
  function resetDive() {
    if (water.submerged) {
      wizardGroup.position.copy(pos);
      wizardGroup.rotation.y = bodyYaw;
    }
    dive.reset();
    water.reset();
    water.opening(dive.opening);
    wizardGroup.rotation.x = 0;
  }
  function canDive() {
    return (
      !flight.active &&
      !flight.dismounting &&
      !jump.airborne &&
      !journey.locked &&
      !ride.active &&
      dive.canDive(pos)
    );
  }
  function toggleDive() {
    if (!canDive() || !dive.toggle(pos)) {
      return false;
    }
    stop();
    glide = 0;
    aim = 0;
    walk = 0;
    wandPose = 0;
    velocity.setScalar(0);
    if (dive.diving && dive.amount === 0) {
      swimYaw = 0;
      swimTilt = 0;
      swimHeading = 0;
      water.enter();
    } else if (!dive.diving) {
      water.rescue.leave();
    }
    return true;
  }
  function townLaunch() {
    return (
      (journey.onRoad || journey.zone === "village") &&
      !journey.shopAt(pos) &&
      journey.legal(pos)
    );
  }
  function openSky() {
    return (
      !ride.active &&
      !dive.diving &&
      !dive.amount &&
      (townLaunch() ||
        (!journey.locked &&
          !inSchool(pos) &&
          !quarters.inside(pos) &&
          canSummon(pos.x, pos.z) &&
          paths.free(pos.x, pos.z, 0.65)))
    );
  }
  function depart() {
    if (journey.onRoad || journey.zone === "village") {
      stop();
      journey.reset();
      indoorTrail.length = 0;
      indoors = false;
    }
    jump.reset();
    resetInputs();
    velocity.setScalar(0);
    return true;
  }
  function practice(house?: House) {
    if (
      jump.airborne ||
      (!onPitch(pos) && !openSky()) ||
      !flight.practice(yaw, house)
    ) {
      return false;
    }
    stop();
    return depart();
  }
  function takeOff() {
    if (flight.active) {
      flight.steer();
      if (!flight.landing) {
        resetInputs();
        flight.land();
      }
      return true;
    }
    if (
      (journey.locked && !townLaunch()) ||
      dive.diving ||
      dive.amount > 0 ||
      ride.active ||
      inSchool(pos) ||
      quarters.inside(pos) ||
      jump.airborne ||
      !flight.launch(yaw, townLaunch())
    ) {
      return false;
    }
    return depart();
  }

  function flyTo(port: AirStop) {
    if (
      flight.broom.course.confined ||
      (flight.landing && flight.voyage === undefined)
    ) {
      return false;
    }
    if (!flight.active && !takeOff()) {
      return false;
    }
    resetInputs();
    stop();
    flight.flyTo(port);
    return true;
  }
  function blocked(point: T.Vector3) {
    const railBlock = journey.blocks(point);
    if (railBlock !== undefined) {
      return railBlock;
    }
    const { x, y, z } = point;
    const inWing = quarters.blocksCamera(point);
    if (inWing !== undefined) {
      return inWing;
    }
    const inClass = secrets.blocked(point) || schoolCamera(point);
    if (inClass !== undefined) {
      return inClass;
    }
    // Let the camera look over the low railing opposite either entrance.
    // The oak beams and stone columns still limit both sides of the arch.
    if (
      Math.abs(Math.abs(x) - galleryGate) < 1.17 &&
      z >= -16.3 &&
      z < -12.56 &&
      y > 5.37 &&
      y < 7.03
    ) {
      return false;
    }
    // The camera fits in the space above the furniture, beyond the walking limit.
    if (inMill(point) || millDoor(point)) {
      return millCameraBlocked(point);
    }
    if (
      z > southMeadow &&
      (z > flightLimit.south || Math.abs(x) > valleyHalfWidth(z))
    ) {
      if (z < 169 && y < 5) {
        return true;
      }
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
    if (journey.sitting) {
      camera.position.set(journey.seatX + 1.24 * journey.seatSide, 2.14, -2.62);
      camera.lookAt(journey.seatX - 0.8 * journey.seatSide, 1.19, 1.54);
      camera.updateMatrixWorld();
      return;
    }
    const yard = place === "yard";
    const passage = inPassage(pos.x, pos.z);
    const opening = Math.min(
      Math.hypot(pos.x - millCentre.x, pos.z - millCentre.z - 3.2),
      Math.hypot(pos.x + 20.45, pos.z - 42),
      Math.hypot(pos.x, Math.max(0, pos.z + 19, -28 - pos.z)),
      Math.hypot(Math.abs(pos.x) - 15.5, pos.z - 1.5),
    );
    const wing = quarters.inside(pos);
    const nearDoor =
      wing && (wing.depth < 1.6 || Math.abs(wing.depth - 11) < 2.13);
    // Angle the two courtyard cameras inwards so both friends fit
    // comfortably even on narrow screens. Fade back to the usual boom as they leave.
    const pair =
      split && yard
        ? 1 -
          T.MathUtils.smoothstep(
            Math.hypot(pos.x - sites.yard.x, pos.z - sites.yard.z),
            2.1,
            6.6,
          )
        : 0;
    const solo = inSchool(pos)
      ? 0.27
      : nearDoor
        ? 0.16
        : wing
          ? 0.73
          : camera.aspect > 1.17
            ? yard
              ? 1.42
              : 1.49
            : 0.5;
    const shoulder = T.MathUtils.lerp(solo, second ? -0.7 : 0.7, pair);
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
    // Keep the lens above the flume's exit while the swimmer surfaces.
    const interior =
      wing || journey.zone === "coach"
        ? 1
        : 1 -
          T.MathUtils.smoothstep(
            Math.min(
              Math.hypot(pos.x + 24, pos.z - 42),
              Math.hypot(pos.x - millCentre.x, pos.z - millCentre.z),
            ),
            2.65,
            5.25,
          );
    const garden = byFireflies(pos);
    const runback =
      walk * walk * 0.58 + (garden && camera.aspect < 1.17 ? 0.76 : 0);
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
    // Keep the lens on the room side of the window as the player
    // approaches a shopkeeper. Leave a little room to see past the hero.
    const shop = journey.shopAt(pos);
    if (shop) {
      desired
        .copy(pivot)
        .addScaledVector(backward, 2.1)
        .addScaledVector(lateral, 0.79);
      desired.y = pos.y + 2.09 + jump.height * 0.32;
    }
    if (journey.atStation && pos.y > 0.1 && pos.y < 18.7) {
      desired.y += Math.min(3.21, Math.max(0, pos.x - desired.x));
    }
    const lift = clearLanterns(desired) + dive.jettyLift(desired);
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
    // At an open arch the short boom should frame the horizon, not
    // point straight at the rug as it does beside an opaque wall.
    const acrossBridge = galleryAt(pos)
      ? T.MathUtils.smoothstep(Math.abs(Math.cos(yaw)), 0.36, 0.88) *
        T.MathUtils.smoothstep(Math.abs(pos.x) - bridgeStart, 0, 1.45) *
        T.MathUtils.smoothstep(vestibuleStart - Math.abs(pos.x), 0, 1.45)
      : 0;
    // At a banner, keep the opening in view while the stone slab rises.
    const throughBanner = secrets.wing(pos.x).open
      ? (1 - T.MathUtils.smoothstep(Math.abs(pos.z - bannerZ), 0.7, 1.5)) *
        (1 - T.MathUtils.smoothstep(Math.abs(Math.abs(pos.x) - 34), 1, 3.8)) *
        T.MathUtils.smoothstep(-Math.sin(yaw) * Math.sign(pos.x), 0.68, 0.96)
      : 0;
    const openView = Math.max(acrossBridge, throughBanner);
    const shoulderLift = T.MathUtils.lerp(1.55, 0.49, openView);
    view.y = Math.max(pos.y + 0.63, view.y) + shoulderLift * close;
    if (!jump.airborne) {
      view.y +=
        0.027 * walk * (1 - swimming) * Math.sin(wizard.stride * 2 + 0.4);
    }
    if (journey.zone === "coach") {
      view.y = Math.min(3.96, view.y);
    }
    if (shop) {
      view.y = Math.min(2.94, view.y);
    }
    if (inSchool(view)) {
      view.y = Math.min(view.y, schoolFloor(view) + 4.04);
    }
    if (
      Math.abs(Math.abs(view.x) - galleryGate) < 1.31 &&
      view.z > -17.71 &&
      view.z < -12.51
    ) {
      view.y = Math.min(6.88, view.y);
    }
    if (wing || quarters.inside(view)) {
      const room = quarters.room(pos);
      const base = quarters.base;
      const ceiling =
        room === "girls" || room === "lounge" || room === "passage"
          ? base + 3.72
          : base + 7.92;
      view.y = Math.min(ceiling, view.y, pos.y + (nearDoor ? 2.91 : 3.58));
      const lens = quarters.inside(view);
      if (lens && (lens.depth < 0.24 || Math.abs(lens.depth - 11) < 0.31)) {
        const upstairs = lens.depth > 8 && pos.y > base + 3.72;
        view.y = Math.min(view.y, base + (upstairs ? 7.23 : 3.03));
      }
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
    camera.rotation.y = yaw - (garden ? 0 : portraitAssist * 0.085 * arm);
    const lookDown = -Math.atan2(
      view.y -
        pos.y -
        jump.height -
        (journey.abroad ? 0.98 : 1.17) +
        swimming * 0.67,
      Math.max(0.22, groundDistance),
    );
    camera.rotation.x = T.MathUtils.lerp(
      tilt * 0.62 - Math.atan2(lift + 0.31 * swimming, distance),
      lookDown,
      Math.max(close, interior * 0.62, journey.atStation ? 0.91 : 0),
    );
    if (openView) {
      camera.rotation.x = T.MathUtils.lerp(
        camera.rotation.x,
        tilt * 0.78 - 0.12,
        openView,
      );
    }
    if (shop) {
      camera.rotation.y += 0.21 * arm;
      camera.rotation.x = T.MathUtils.lerp(lookDown, -0.23 + tilt * 0.6, arm);
    }
    camera.updateMatrixWorld();
  }
  function relocate(at: Arrival) {
    stop();
    resetInputs();
    jump.reset();
    resetDive();
    pos.set(at.x, at.y, at.z);
    view.copy(pos);
    velocity.setScalar(0);
    yaw = bodyYaw = wizardGroup.rotation.y = at.angle;
    wizardGroup.position.copy(pos);
    arm = 1;
    tilt = -0.08;
    aim = walk = glide = swimming = wandPose = 0;
    indoorTrail.length = 0;
    const pet = fox.root.position;
    pet.copy(pos);
    pet.x += journey.sitting ? 1.27 * journey.seatSide : 0.92;
    pet.z += journey.sitting ? -0.46 : 0;
    fox.root.rotation.y = yaw + 1.93;
    indoors = true;
  }

  // Follow the footsteps in order. A direct line to the player could cut
  // through a bookcase or leave the animal a floor below its owner.
  function followInside(friend: T.Vector3, dt: number) {
    const last = indoorTrail.at(-1);
    if (!last || last.distanceTo(pos) > 0.135) {
      indoorTrail.push(pos.clone());
    }
    if (!indoors && friend.distanceTo(pos) > 2.35) {
      friend.copy(pos);
    }
    indoors = true;
    if (journey.sitting || indoorTrail.length <= 6) {
      return 0;
    }
    const before = friend.clone();
    const speed = Math.min(
      13,
      5.3 + Math.max(0, indoorTrail.length - 8) * 0.84,
    );
    let remaining = speed * dt;
    while (remaining > 0 && indoorTrail.length > 6) {
      const target = indoorTrail[0];
      const gap = friend.distanceTo(target);
      if (gap <= remaining) {
        friend.copy(target);
        remaining -= gap;
        indoorTrail.shift();
      } else {
        friend.lerp(target, remaining / gap);
        remaining = 0;
      }
    }
    const moved = before.distanceTo(friend);
    if (moved > 0.001) {
      const angle = Math.atan2(before.x - friend.x, before.z - friend.z);
      const turn = angle - fox.root.rotation.y;
      fox.root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 17));
    }
    return Math.min(1, moved / Math.max(0.001, dt * 5.36));
  }
  function beginRide() {
    if (
      flight.active ||
      jump.airborne ||
      journey.sitting ||
      ride.active ||
      !ride.start(pos)
    ) {
      return false;
    }
    stop();
    resetInputs();
    velocity.setScalar(0);
    aim = walk = glide = swimming = wandPose = 0;
    jump.reset();
    return true;
  }
  function enjoyRide(t: number, dt: number) {
    ride.tick(dt, camera);
    pos.copy(ride.position);
    wizardGroup.position.copy(pos);
    wizardGroup.rotation.y = yaw = bodyYaw = ride.yaw;
    wizard.update(t, ride.stride, 0);
    fox.root.position.copy(ride.friend);
    fox.root.rotation.y = yaw;
    fox.update(t, ride.stride);
    paw.visible = underFoot.visible = false;
    guideLight(t, pos, []);
    if (!ride.active) {
      tilt = -0.08;
      arm = 1;
      resetInputs();
      indoorTrail.length = 0;
      fox.root.position.copy(pos);
      fox.root.position.x += 1.17;
      indoors = true;
    }
  }

  // Keep the landing spot fixed while the hero explores the larger lake
  // below it. A route picked on the map begins once the ascent finishes.
  function swimFrame(t: number, dt: number, move: T.Vector3, running: boolean) {
    const immersion = dive.update(dt, pos);
    const depth = dive.amount;
    if (dive.diving && depth > 0.95) {
      if (
        watchingMosaic &&
        (!water.performance || move.lengthSq() > 0.01 || keys.has("KeyG"))
      ) {
        watchingMosaic = false;
      }
      if (watchingMosaic) {
        const angle = Math.atan2(Math.sin(swimYaw), Math.cos(swimYaw));
        swimYaw -= angle * (1 - Math.exp(-7 * dt));
        swimTilt = T.MathUtils.damp(swimTilt, 0, 9, dt);
      }
      const path = water.route(swimYaw);
      const guiding = path && keys.has("KeyG") && move.lengthSq() < 0.01;
      if (guiding) {
        const atCourt =
          water.rescue.stage === "return" && water.remaining < 4.8;
        const course = atCourt ? 0 : Math.atan2(-path.x, -path.z);
        const delta = course - swimYaw;
        swimYaw +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-7 * dt));
        swimTilt = T.MathUtils.damp(swimTilt, 0, 9, dt);
        const speed = Math.min(
          atCourt ? 4.1 : 6.7,
          path.length() / Math.max(dt, 0.001),
        );
        velocity.copy(path).normalize().multiplyScalar(speed);
      } else {
        move.applyAxisAngle(T.Object3D.DEFAULT_UP, swimYaw);
        move.multiplyScalar(running ? 6.7 : 4.15);
        velocity.lerp(move, 1 - Math.exp(-11 * dt));
      }
      const travel = water.swim(velocity, dt, running || !!guiding);
      const pace = Math.min(1, travel / Math.max(0.0001, dt * 5.4));
      walk = T.MathUtils.damp(walk, pace, 13, dt);
      if (water.rescue.battle) {
        swimYaw = 0;
        swimHeading = 0;
        swimTilt = 0;
      } else if (
        water.rescue.stage === "return" &&
        keys.has("KeyG") &&
        water.remaining < 1.6 &&
        move.lengthSq() < 0.01
      ) {
        swimHeading = 0;
        if (!path) {
          velocity.setScalar(0);
        }
      } else if (velocity.lengthSq() > 0.05) {
        swimHeading = Math.atan2(-velocity.x, -velocity.z);
      }
    }
    const afloat = 1 - water.walking;
    swimming =
      depth < 0.5 ? T.MathUtils.damp(swimming, immersion, 12, dt) : afloat;
    if (depth < 0.5) {
      wizardGroup.position.copy(pos);
      wizardGroup.position.y -= swimming * 0.79 + depth * 3.24;
      wizardGroup.rotation.y = bodyYaw;
      follow("yard", dt);
    } else {
      if (!water.submerged) {
        wizardGroup.rotation.y = swimHeading;
      }
      const delta = swimHeading - wizardGroup.rotation.y;
      wizardGroup.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 12));
    }
    wizardGroup.rotation.x = -(0.13 + walk * 0.74) * depth * afloat;
    aim = Math.max(0, aim - dt);
    wandPose = T.MathUtils.damp(wandPose, aim > 0 ? 1 : 0, 22, dt);
    wizard.update(t, walk, wandPose, false, 0, 0, 0, 0, 0, swimming);
    if (wandPose > 0.02) {
      wizard.pointWandAt(castTarget, wandPose);
    }
    fox.root.visible = false;
    paw.visible = false;
    underFoot.visible = false;
    trace(t, feet, 0);
    guideLight(t, pos, []);
    water.update(t, dt, dive, wizardGroup, swimYaw, swimTilt, range);
  }

  function walkFrame(
    t: number,
    dt: number,
    channel: boolean,
    ringGoal?: T.Vector3,
  ) {
    const stick = touchStick.lengthSq() ? touchStick : padStick;
    const riding = journey.to !== undefined;
    journey.update(dt, pos);
    if (riding && journey.arrived) {
      relocate(journey.boardView());
    }
    print.root.visible = false;
    underFoot.visible =
      paw.visible =
      fox.root.visible =
        wizardGroup.visible && !flight.active;
    if (ride.active) {
      enjoyRide(t, dt);
      return false;
    }
    if (flight.active) {
      glide = swimming = 0;
      trace(t, feet, 0);
      guideLight(t, pos, []);
      if (destination) {
        metresLeft = distance(pos, sites[destination]);
        if (keys.has("KeyG") && !flight.landing) {
          flight.land(sites[destination]);
        }
      }
      const arrival = flight.update(t, dt, keys, stick, ringGoal);
      wizard.update(
        t,
        0,
        0,
        flight.broom.active ? "broom" : flight.active,
        flight.speed,
        flight.bank,
      );
      yaw = bodyYaw = flight.yaw;
      if (arrival !== undefined) {
        tilt = 0;
        walk = 0;
        if (arrival === "home") {
          pup.reset(fox.root.position, pos, yaw);
        } else {
          indoorTrail.length = 0;
          indoors = true;
          if (arrival === "road") {
            journey.zone = "road";
            const pet = countryDismount(pos, yaw + Math.PI / 2);
            fox.root.position.set(pet.x, countryHeight(pet.x, pet.z), pet.z);
          } else {
            journey.town = arrival;
            journey.alight();
            fox.root.position.set(pos.x - 1.12, pos.y, pos.z + 0.7);
          }
          fox.root.rotation.y = yaw + 1.93;
        }
        if (destination) {
          if (arrival === "road") {
            hiking = "home";
          }
          planWalk(destination);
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
    // The right view must support four-way walking without the mouse.
    // Preserve arrow-key camera rotation in solo play and flight.
    const horizontal = held("ArrowRight") - held("ArrowLeft");
    const turn = held("KeyQ") - held("KeyE") - (second ? 0 : horizontal);
    const move = vec(
      held("KeyD") - held("KeyA") + (second ? horizontal : 0) + stick.x,
      0,
      held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp") + stick.y,
    );
    if (journey.sitting) {
      move.setScalar(0);
      velocity.setScalar(0);
    }
    if (move.lengthSq() > 1) {
      move.normalize();
    }
    const running = !!held("ShiftLeft", "ShiftRight") || stick.length() > 0.91;
    if (dive.diving || dive.amount > 0) {
      if (turn) {
        watchingMosaic = false;
      }
      swimYaw += dt * 1.97 * turn;
      swimFrame(t, dt, move, running);
      return false;
    }
    yaw += dt * 1.97 * turn;
    const steering = move.lengthSq() > 0.01 || turn !== 0;
    if (steering && !destination) {
      guidedStar = -1;
    }
    const openingDoor = journey.atStation && journey.opening < 0.92;
    const walkingByCompass =
      !!destination && keys.has("KeyG") && !steering && !openingDoor;
    if (following && !walkingByCompass) {
      velocity.setScalar(0);
    }
    if (destination && !walkingByCompass) {
      followMarker(t, destination);
    }
    if (destination && walkingByCompass && !following) {
      planWalk(destination);
    }
    following = walkingByCompass;
    const wasOnRoad = journey.onRoad;
    const top = running ? (wasOnRoad ? 10.2 : 7.35) : 4.12;
    const swimFactor = 1 - swimming * 0.42;
    move
      .applyAxisAngle(T.Object3D.DEFAULT_UP, yaw)
      .multiplyScalar(top * swimFactor);
    const next = pos.clone();
    if (walkingByCompass && destination) {
      const lookout = lookouts[guidedStar];
      const site = walkTarget(destination);
      const waypoint = route[0];
      if (waypoint) {
        const gap = distance(pos, waypoint);
        const travelSpeed = (wasOnRoad ? 11 : 8.5) * swimFactor;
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
      } else if (
        (journey.zone === "village" || hiking !== undefined) &&
        distance(pos, site) > 0.72
      ) {
        // A discontinued path must never become a straight line through a house.
        stop();
        velocity.setScalar(0);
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
      const enteringHall =
        next.z < -15 && next.z > -19.1 && Math.abs(next.x) < 2.1;
      const enteringSchool =
        next.z < northDoor + 3.9 &&
        next.z > northDoor + 1.65 &&
        Math.abs(next.x) < 1.76;
      if (
        (enteringHall || enteringSchool) &&
        velocity.z < -0.5 &&
        Math.abs(velocity.x) < 0.6
      ) {
        next.x = T.MathUtils.damp(next.x, 0, 8, dt);
      }
      if (
        !journey.move(pos, next) &&
        !quarters.move(pos, next) &&
        !schoolMove(pos, next, secrets)
      ) {
        paths.slide(next, pos);
      }
    }
    if (
      journey.atStation &&
      next.z < 90.55 &&
      !journey.ascending &&
      walkingByCompass
    ) {
      journey.reset();
    }
    if (walkingByCompass && hiking !== undefined) {
      journey.crossRoad(pos, next);
    }
    if (wasOnRoad !== journey.onRoad && hiking === undefined) {
      stop();
    }
    const studying = inSchool(next);
    next.y =
      journey.height(next) ??
      (studying
        ? schoolFloor(next)
        : (quarters.floor(next, pos) ?? floorHeight(next.x, next.z)));
    jump.update(dt, next.y);
    const wing = quarters.inside(next);
    const place = wing || studying ? "hall" : placeAt(next);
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
    const depth = jump.airborne ? 0 : dive.immersionAt(pos);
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
    wizardGroup.rotation.x = 0;
    wandPose = T.MathUtils.damp(
      wandPose,
      channel || aim > 0.27 ? 1 : 0,
      18,
      dt,
    );
    const frozen = snowCovered && !depth && onLake(pos);
    const skating = frozen && (top > 6 || walkingByCompass) ? speed : 0;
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
    if (journey.sitting) {
      wizard.sit(journey.seatProgress);
    }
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
    let run: number;
    let paddling = 0;
    if (studying || wing || journey.locked) {
      run = followInside(friend, dt);
      if (journey.onRoad) {
        friend.y = countryHeight(friend.x, friend.z);
      }
    } else {
      if (indoors) {
        indoorTrail.length = 0;
        pup.reset(friend, pos, yaw);
        indoors = false;
      }
      run = pup.follow(friend, pos, yaw, dt);
      fox.root.rotation.y = pup.heading;
      paddling = dive.immersionAt(friend);
      const foxDeck = !snowCovered && onPier(friend) ? 0.027 : 0;
      friend.y =
        floorHeight(friend.x, friend.z) +
        foxDeck -
        paddling * (0.215 + 0.012 * Math.sin(t * 5));
    }
    fox.update(t, run, paddling);
    paw.visible &&= paddling === 0;
    underFoot.visible &&= depth === 0;
    underFoot.position.copy(pos);
    underFoot.material.opacity = 0.83 / (1 + jump.height * 2.3);
    paw.position.copy(friend);
    for (const mark of [underFoot, paw]) {
      mark.position.y += !snowCovered && onPier(mark.position) ? 0.051 : 0.023;
      mark.rotation.set(
        -Math.PI / 2 +
          (!indoors &&
          mark.position.y > 0.03 &&
          mark.position.y < 4 &&
          !onPier(mark.position) &&
          mark.position.z < 0
            ? 0.322
            : 0),
        0,
        0,
      );
      tiltOnHills(mark, journey.onRoad ? countryHeight : undefined);
    }
    if (snowCovered && !journey.locked) {
      print.update(
        t,
        footfall ? contact : undefined,
        wizardGroup.rotation.y,
        friend,
        fox.root.rotation.y,
        run,
        jump.landed ? feet : undefined,
      );
    }
    metresLeft = guideLight(t, pos, route);
    follow(place, dt);
    flight.idle(t, dt);
    water.surfaceFrame(t, dive);
    return footfall;
  }
  return {
    pos,
    journey,
    ride,
    beginRide,
    hike,
    get hiking() {
      return hiking;
    },
    relocate,
    keys,
    stick: touchStick,
    padStick,
    hero,
    dress,
    portraits,
    heroes,
    secrets,
    face,
    reset,
    orbit,
    zoom,
    resetInputs,
    walkFrame,
    avatar: wizardGroup,
    pet: fox.root,
    get jumpProgress() {
      return jump.progress;
    },
    get compression() {
      return jump.compression;
    },
    get wandPose() {
      return wandPose;
    },
    get pace() {
      return walk;
    },
    rest() {
      stop();
      resetInputs();
      velocity.setScalar(0);
    },
    seatPose,
    watchChair(time: number) {
      fox.root.position.set(1.47, 0, 6.58);
      fox.root.rotation.y = 1.24;
      paw.position.set(1.47, 0.023, 6.58);
      fox.update(time, 0);
    },
    guide,
    stop,
    leap,
    get subject() {
      return lesson === undefined ? undefined : schoolStop(lesson);
    },
    get seekingShelf() {
      return !!shelf;
    },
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
    practice,
    flyTo,
    flight,
    get heading() {
      return yaw;
    },
    contact,
    get swimming() {
      return swimming;
    },
    get canDive() {
      return canDive();
    },
    get diving() {
      return dive.diving;
    },
    toggleDive,
    water,
    enchantMosaic() {
      const spell = water.enchant();
      if (spell) {
        stop();
        resetInputs();
        velocity.setScalar(0);
        swimHeading = 0;
        watchingMosaic = true;
      }
      return spell;
    },
    underwaterSpell(x: number, y: number) {
      const target = water.shoot(x, y, wizard.tip);
      if (!target) {
        return false;
      }
      castTarget.copy(target);
      aim = 0.28;
      return true;
    },
    setAmulet(active: boolean) {
      if (!active && (dive.diving || dive.amount > 0)) {
        resetDive();
      }
      dive.setAmulet(active);
      water.opening(dive.opening);
    },
    get glide() {
      return glide;
    },
    get bearing() {
      const turn = flight.active && destination ? sites[destination] : route[0];
      if (!destination) {
        return;
      }
      if (!turn) {
        const site = walkTarget(destination);
        return yaw - site.angle;
      }
      const angle = Math.atan2(turn.x - pos.x, pos.z - turn.z) + yaw;
      return Math.atan2(Math.sin(angle), Math.cos(angle));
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
      return openSky();
    },
    cameraBlocked: blocked,
    free: paths.free,
    paths,
    setSeason(season: Season) {
      snowCovered = season === "winter";
      dive.setWinter(snowCovered);
      resetDive();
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
