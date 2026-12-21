import * as T from "three";
import { underIce } from "./friendship/kingdom";
import { firstNames, secondNames } from "./duo";
import { inSchool } from "./academic/plan";
import { shadow } from "./art";
import { tiltOnHills } from "./imprints";
import { schoolDate } from "./calendar";
import { createFox, createWizard, retireWizard } from "./characters";
import type { Profile } from "./character/profile";
import { createKitten } from "./kitten";
import { inCottage, placeAt } from "./land";
import { inMill } from "./mill";
import { secretDoors } from "./quarters";
import { places, type Save } from "./rules";
import { createSteed } from "./steed";
import { createBroom } from "./broomArt";
import { houses } from "./houses";
import type { createWorld } from "./world";

type World = Awaited<ReturnType<typeof createWorld>>;

// Each same-origin viewport owns just one slot. Share numbers only: Three
// objects belong to the renderer that created them, as do their materials.
function snapshot() {
  return {
    stamp: 0,
    time: 0,
    zone: 0,
    day: -1,
    hero: -1,
    profile: undefined as Profile | undefined,
    gathering: false,
    avatar: new Float32Array(8),
    pet: new Float32Array(8),
    mount: new Float32Array(8),
    pace: 0,
    run: 0,
    glide: 0,
    swim: 0,
    sitting: 0,
    jump: 0,
    compression: 0,
    height: 0,
    cast: 0,
    riding: 0,
    broom: false,
    livery: -1,
    speed: 0,
    bank: 0,
    lift: 0,
  };
}

type Snapshot = ReturnType<typeof snapshot>;
type Players = [Snapshot?, Snapshot?];
type SharedWindow = Window & { winterSpellsPlayers?: Players };

function writePose(out: Float32Array, object: T.Object3D) {
  object.position.toArray(out);
  object.quaternion.toArray(out, 3);
  out[7] = object.scale.x;
}

function readPose(object: T.Object3D, pose: Float32Array) {
  object.position.fromArray(pose);
  object.quaternion.fromArray(pose, 3);
  object.scale.setScalar(pose[7]);
}

function zone({ traveler, quarters }: World) {
  if (traveler.water.submerged) {
    return 90;
  }
  const pos = traveler.pos;
  if (traveler.journey.abroad) {
    const rail = traveler.journey;
    return rail.zone === "village"
      ? 50 + rail.town
      : 60 + 3 * (rail.town + 1) + (rail.to ?? rail.town);
  }
  if (traveler.flight.active) {
    return 0;
  }
  if (inSchool(pos)) {
    return 40;
  }
  const room = quarters.room(pos);
  if (room && quarters.door) {
    // The landing and lounge have an open sight line, rooms behind
    // different bookcases and bedroom doors do not.
    const areas = { passage: 0, lounge: 1, stairs: 1, girls: 2, boys: 3 };
    return 10 + 4 * secretDoors.indexOf(quarters.door) + areas[room];
  }
  if (inCottage(pos)) {
    return 4;
  }
  if (inMill(pos)) {
    return 5;
  }
  return places.indexOf(placeAt(pos));
}

function publish(
  out: Snapshot,
  world: World,
  save: Save,
  now: number,
  dt: number,
) {
  const {
    avatar,
    pet,
    flight,
    pace,
    glide,
    swimming,
    jumpProgress,
    compression,
    jumpHeight,
    wandPose,
  } = world.traveler;
  out.time = world.elapsed;
  out.hero = save.hero;
  out.profile = save.profile;
  out.day = save.day;
  out.zone = zone(world);
  out.gathering = world.welcome.active;
  out.pace = pace;
  out.glide = glide;
  out.swim = swimming;
  out.sitting = world.traveler.journey.sitting
    ? world.traveler.journey.seatProgress
    : 0;
  out.jump = jumpProgress;
  out.compression = compression;
  out.height = jumpHeight;
  out.cast = wandPose;
  out.riding = Number(flight.active);
  out.broom = flight.broom.active;
  out.livery = houses.findIndex((house) => house === flight.broom.house);
  writePose(out.avatar, avatar);
  if (flight.active) {
    writePose(out.mount, flight.body);
    out.lift = flight.lift;
    out.speed = flight.speed;
    out.bank = flight.bank;
    out.pet[7] = 0;
  } else if (pet.visible) {
    const distance = Math.hypot(
      pet.position.x - out.pet[0],
      pet.position.z - out.pet[2],
    );
    out.run = out.pet[7] && dt > 0 ? Math.min(1, distance / (dt * 5.2)) : 0;
    writePose(out.pet, pet);
  } else {
    out.pet[7] = 0;
  }
  out.stamp = now;
}

function visibility({ view, traveler }: World) {
  const eye = view.camera.position;
  const aim = new T.Vector3();
  const centre = new T.Vector3();
  const nearest = new T.Vector3();
  const sight = new T.Line3(eye, aim);
  return function clear(pose: Float32Array, riding: boolean, pet = false) {
    const radius = pet ? 0.34 : riding ? 1.68 : 0.62;
    centre.fromArray(pose);
    const self = traveler.water.submerged
      ? traveler.avatar.position
      : traveler.pos;
    const gap = centre.distanceToSquared(self);
    const range = riding ? 116 : pet ? 31 : 57;
    if (gap > range * range || gap < (radius + 0.35) ** 2) {
      return false;
    }
    aim.copy(self);
    aim.y += traveler.flight.active
      ? 1.98
      : 1.04 + traveler.jumpHeight - traveler.swimming * 0.64;
    centre.y += pet ? 0.316 : riding ? 1.339 : 1.039;
    sight.closestPointToPoint(centre, true, nearest);
    if (
      nearest.distanceToSquared(centre) < radius * radius ||
      eye.distanceToSquared(centre) < (radius + 0.63) ** 2
    ) {
      return false;
    }
    // Reject actors behind the camera before creating or animating a rig.
    centre.applyMatrix4(view.camera.matrixWorldInverse);
    const margin = riding ? 3.7 : 1.4;
    const projection = view.camera.projectionMatrix.elements;
    return (
      centre.z < margin &&
      Math.abs(centre.x) * projection[0] <
        -centre.z + margin * (1 + projection[0]) &&
      Math.abs(centre.y) * projection[5] <
        -centre.z + margin * (1 + projection[5])
    );
  };
}

export function partner(world: World, save: Save, second: boolean) {
  const parent = window.parent as SharedWindow;
  const players: Players = (parent.winterSpellsPlayers ??= []);
  const local = second ? 1 : 0;
  const other = second ? 0 : 1;
  const own = snapshot();
  const clear = visibility(world);
  const root = new T.Group();
  root.name = second ? "Первый игрок" : "Второй игрок";
  root.userData.mobile = true;
  root.visible = false;
  world.view.scene.add(root);
  const feet = shadow(1.41, 0.84, 0.82);
  const paws = shadow(1.03, 0.68, 0.8);
  root.add(feet, paws);
  const badge = document.createElement("span");
  badge.id = "partnerName";
  badge.hidden = true;
  document.getElementById("hud")!.append(badge);
  const marker = new T.Vector3();
  const names = second ? firstNames : secondNames;
  function showName(remote: Snapshot) {
    const riding = !!remote.riding;
    marker.fromArray(riding ? remote.mount : remote.avatar);
    marker.y += riding && !remote.broom ? 4.7 : 2.44;
    marker.project(world.view.camera);
    const inFrame =
      marker.z < 1 &&
      marker.z > -1 &&
      Math.abs(marker.x) < 1.02 &&
      Math.abs(marker.y) < 0.94;
    badge.hidden = !inFrame;
    if (!inFrame) {
      return;
    }
    const label =
      remote.profile?.slot === remote.hero
        ? remote.profile.name
        : names[remote.hero];
    if (badge.textContent !== label) {
      badge.textContent = label;
    }
    const left = T.MathUtils.clamp((1 + marker.x) * 50, 8, 92);
    badge.style.left = left + "%";
    badge.style.top = (1 - marker.y) * 50 + "%";
  }
  const variants = new Map<number, ReturnType<typeof createWizard>>();
  let hero: ReturnType<typeof createWizard> | undefined;
  let pet: ReturnType<typeof createFox> | undefined;
  let steed: ReturnType<typeof createSteed> | undefined;
  let broom: T.Group | undefined;
  let livery = -1;
  let lastDay = -1;
  let lastHero = -1;
  let lastProfile: Profile | undefined;

  function dress(heroIndex: number, day: number, profile?: Profile) {
    hero?.root.removeFromParent();
    if (profile !== lastProfile) {
      for (const [slot, model] of variants) {
        if (slot === profile?.slot || slot === lastProfile?.slot) {
          retireWizard(model.root);
          variants.delete(slot);
        }
      }
      lastProfile = profile;
    }
    let next = variants.get(heroIndex);
    if (!next) {
      next = createWizard(heroIndex, !second, profile);
      next.root.traverse((part) => part.layers.enable(underIce));
      variants.set(heroIndex, next);
    }
    const season = schoolDate(day).season;
    next.setSeason(season);
    pet?.setSeason(season);
    lastHero = heroIndex;
    lastDay = day;
    return next;
  }

  function pose(remote: Snapshot) {
    const { day, hero: heroIndex, time, riding } = remote;
    if (
      !hero ||
      lastHero !== heroIndex ||
      lastDay !== day ||
      lastProfile !== remote.profile
    ) {
      hero = dress(heroIndex, day, remote.profile);
    }
    if (steed) {
      steed.root.visible = !!riding && !remote.broom;
    }
    if (broom) {
      broom.visible = remote.broom;
    }
    paws.visible = false;
    if (pet) {
      pet.root.visible = false;
    }
    feet.visible = !riding && !remote.swim;
    if (remote.gathering) {
      // Each camera follows its own turn at the chair. Keep the other
      // student beside the queue, out of the aisle to the house tables.
      if (hero.root.parent !== root) {
        root.add(hero.root);
      }
      hero.root.position.set(1.47, 0, 9.3);
      hero.root.rotation.set(0, 0.42, 0);
      hero.update(time, 0, 0);
      feet.position.set(1.47, 0.024, 9.3);
      feet.material.opacity = 0.82;
      return;
    }
    if (remote.broom) {
      if (!broom || livery !== remote.livery) {
        broom?.removeFromParent();
        livery = remote.livery;
        broom = createBroom(houses[livery]);
        root.add(broom);
      }
      readPose(broom, remote.mount);
      if (hero.root.parent !== broom) {
        broom.add(hero.root);
      }
      readPose(hero.root, remote.avatar);
      hero.update(time, 0, 0, "broom", remote.speed, remote.bank);
      return;
    }
    if (riding) {
      if (!steed) {
        steed = createSteed(!second);
        root.add(steed.root);
      }
      readPose(steed.root, remote.mount);
      steed.update(time, remote.lift, remote.speed, remote.bank);
      // The rider's transform is relative to the moving saddle, even
      // while mounting. Preserve it as the two simulations run separately.
      if (hero.root.parent !== steed.seat) {
        steed.seat.add(hero.root);
      }
      readPose(hero.root, remote.avatar);
      hero.update(time, 0, 0, true, remote.speed, remote.bank);
      return;
    }
    if (hero.root.parent !== root) {
      root.add(hero.root);
    }
    readPose(hero.root, remote.avatar);
    hero.update(
      time,
      remote.pace,
      remote.cast,
      false,
      0,
      0,
      remote.glide,
      remote.jump,
      remote.compression,
      remote.swim,
    );
    if (remote.sitting > 0) {
      hero.sit(remote.sitting);
    }
    feet.position.copy(hero.root.position);
    feet.rotation.set(-Math.PI / 2, 0, 0);
    tiltOnHills(feet);
    feet.position.y += 0.024 - remote.height;
    feet.material.opacity = 0.82 / (1 + remote.height * 2.3);
    if (remote.pet[7] && clear(remote.pet, false, true)) {
      if (!pet) {
        pet = second ? createFox() : createKitten();
        pet.setSeason(schoolDate(day).season);
        root.add(pet.root);
      }
      pet.root.visible = true;
      readPose(pet.root, remote.pet);
      const paddling = T.MathUtils.clamp(-pet.root.position.y / 0.215, 0, 1);
      pet.update(time, remote.run, paddling);
      paws.visible = paddling === 0;
      paws.position.copy(pet.root.position);
      paws.position.y += 0.024;
      paws.rotation.set(-Math.PI / 2, 0, 0);
      tiltOnHills(paws);
    }
  }

  function leave() {
    if (players[local] === own) {
      delete players[local];
    }
    root.visible = false;
    badge.hidden = true;
  }
  window.addEventListener("pagehide", leave);

  return function update(dt: number, hidden: boolean) {
    if (hidden || !world.traveler.avatar.visible) {
      leave();
      return;
    }
    const now = parent.performance.now();
    publish(own, world, save, now, dt);
    players[local] = own;
    const remote = players[other];
    if (
      !remote ||
      now - remote.stamp > 900 ||
      remote.zone !== own.zone ||
      world.traveler.water.rescue.battle ||
      own.gathering !== remote.gathering ||
      (!remote.gathering &&
        !clear(remote.riding ? remote.mount : remote.avatar, !!remote.riding))
    ) {
      root.visible = false;
      badge.hidden = true;
      return;
    }
    root.visible = true;
    pose(remote);
    if (remote.gathering) {
      badge.hidden = true;
    } else {
      showName(remote);
    }
  };
}
