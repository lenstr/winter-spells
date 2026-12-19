import * as T from "three";
import { bronze, gold, paint, pebble, Scenery, vec } from "./art";
import { createHat } from "./hat";
import { houses, type House } from "./houses";
import { banquet } from "./banquet";
import { Procession, playerTurn } from "./procession";
import { centre, focusPoint, choreography } from "./seating";
import { schoolCamera } from "./schoolCamera";
import type { createView } from "./render";
import type { travelers } from "./navigation";
import type { createPeople } from "./people";
import type { magic } from "./magic";

const smooth = T.MathUtils.smootherstep;
const goldLight = 0xffc15b;

function pennant(house: House) {
  const map = paint(512, (ctx) => {
    ctx.scale(8, 8);
    const flag = new Path2D("M3 0H61V50L32 63L3 50Z");
    ctx.fillStyle = house.velvet;
    ctx.fill(flag);
    ctx.strokeStyle = "#ffca62";
    ctx.lineWidth = 2;
    ctx.stroke(flag);
    ctx.lineWidth = 0.6;
    ctx.setLineDash([1.3, 1]);
    ctx.stroke(new Path2D("M6 4H58V48L32 59L6 48Z"));
    ctx.translate(8, 4);
    ctx.fillStyle = "#ffdd87";
    ctx.fill(new Path2D(house.sign));
  });
  const cloth = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.45,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0xffffff,
  });
  const fabric = new T.PlaneGeometry(1.05, 1.56, 22, 10);
  const position = fabric.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const fall = 0.78 - position.getY(i);
    position.setZ(i, Math.sin(14 * x + fall * 1.35) * (0.03 + fall * 0.032));
  }
  fabric.computeVertexNormals();
  fabric.translate(0, -0.78, 0);
  return new T.Mesh(fabric, cloth);
}

function banners(root: T.Group) {
  const set = new Scenery();
  const rod = new T.CylinderGeometry(1, 1, 1, 12);
  const flags = houses.map((house, i) => {
    const x = [-3.61, -1.62, 1.62, 3.61][i];
    const y = Math.abs(x) < 2 ? 3.8 : 3.48;
    const z = -3.27;
    const banner = pennant(house);
    banner.position.set(x, y, z);
    root.add(banner);
    set.put(rod, bronze, x, y / 2, z - 0.13, 0.04, y, 0.04);
    set.put(rod, gold, x, 0.13, z - 0.13, 0.17, 0.26, 0.17);
    set.put(rod, gold, x, y, z, 0.035, 1.25, 0.035, 0, 0, Math.PI / 2);
    set.put(pebble, gold, x, y + 0.143, z - 0.13, 0.086, 0.17, 0.086);
    for (const side of [-1, 1]) {
      set.put(pebble, gold, x + side * 0.625, y, z, 0.075);
    }
    return banner;
  });
  set.bake(root);
  return flags;
}

export function assembly(
  view: ReturnType<typeof createView>,
  traveler: ReturnType<typeof travelers>,
  school: ReturnType<typeof createPeople>,
  effects: ReturnType<typeof magic>,
  clearCourt: (active: boolean) => void,
) {
  const root = new T.Group();
  root.name = "Первое сентября";
  const { root: chair, hat, animate } = createHat();
  const tables = banquet();
  const flags = banners(chair);
  const lens = schoolCamera(view);
  chair.position.copy(centre);
  root.add(chair, tables.root);
  root.visible = false;
  const pupils = school.people.filter(
    (person) => person.id === "pupil" || person.id === "skater",
  );
  const teachers = school.people.filter((person) => !pupils.includes(person));
  const order = [
    ...pupils.slice(0, playerTurn),
    null,
    ...pupils.slice(playerTurn),
  ];
  const head = vec();
  const cushion = vec(0, 0.53, 0);
  const floating = vec(0, 2.52, 0.13);
  let progress = new Procession();
  let cast = choreography(progress);
  let preview: House | undefined;
  let herald = -1;
  let timeInCourt = 0;
  function gather() {
    traveler.stop();
    traveler.resetInputs();
    traveler.reset("yard");
    traveler.showParty(true);
    effects.clear();
    effects.showWand(false);
    clearCourt(true);
    progress = new Procession();
    cast = choreography(progress);
    herald = -1;
    preview = undefined;
    timeInCourt = 0;
    root.visible = true;
    teachers.forEach((teacher, i) => {
      const x = (i - 2) * 1.31;
      teacher.gather(
        x,
        centre.z - 1.94 + Math.abs(x) * 0.14,
        Math.PI + x * 0.19,
      );
    });
    order.forEach((pupil, i) => {
      const { position, angle } = cast.cast[i];
      pupil?.gather(position.x, position.z, angle);
    });
  }
  function disperse() {
    if (!root.visible) {
      return;
    }
    root.visible = false;
    for (const person of school.people) {
      person.disperse();
    }
    clearCourt(false);
    traveler.reset("yard");
    effects.showWand(true);
    effects.clear();
    view.focus(0);
  }
  function animateStudents(time: number, dt: number, cheer: number) {
    for (const [index, pupil] of order.entries()) {
      const { position, angle, speed, sit } = cast.pose(index, dt);
      const seated = index < progress.turn;
      if (pupil) {
        pupil.root.position.copy(position);
        pupil.root.rotation.y = angle;
        const crown = pupil.greet(
          time,
          0,
          seated ? cheer : 0,
          speed,
          sit,
          seated ? focusPoint : undefined,
        );
        if (index === progress.turn) {
          head.copy(crown);
        }
      } else {
        const crown = traveler.seatPose(
          time,
          position,
          angle,
          speed / 5.6,
          sit,
        );
        if (progress.player) {
          head.copy(crown);
        }
      }
    }
    teachers.forEach((teacher, i) => {
      const greeting = i === 0 ? 1 - smooth(timeInCourt, 0.7, 1.58) : 0;
      teacher.greet(time, greeting, cheer, 0, 0, focusPoint);
    });
    traveler.watchChair(time);
  }
  function placeHat(time: number) {
    const { stage, elapsed } = progress;
    const wearing = stage === "choice" || stage === "decision";
    const entering = stage === "arrival";
    const rising = stage === "stand";
    const held = entering
      ? smooth(elapsed, 0.22, 0.98)
      : wearing || rising
        ? 1
        : 0;
    const fit = entering
      ? smooth(elapsed, 1.54, 2.27)
      : wearing
        ? 1
        : rising
          ? 1 - smooth(elapsed, 0, 0.44)
          : 0;
    const lift = stage === "walk" ? 1 - smooth(elapsed, 0.02, 0.91) : held;
    hat.position.lerpVectors(cushion, floating, lift);
    hat.position.lerp(head.sub(centre), fit);
    const speech =
      stage === "decision"
        ? Math.sin(Math.min(1, elapsed / 1.26) * Math.PI)
        : 0;
    hat.rotation.z =
      0.16 * Math.sin(time * 4.3) * lift * (1 - fit) +
      0.056 * speech * Math.sin(time * 12.7);
    hat.position.y += speech * (0.075 + 0.052 * Math.sin(elapsed * 17));
    const house = stage === "choice" ? preview : progress.announced?.house;
    animate(time, lift, house?.tint ?? goldLight);
    for (const [i, flag] of flags.entries()) {
      flag.rotation.x = 0.041 + 0.051 * Math.sin(time * 1.8 + i);
      flag.material.emissiveIntensity = houses[i] === house ? 1.68 : 0.36;
    }
    if (stage === "decision" && house && herald !== progress.turn) {
      herald = progress.turn;
      for (const sign of [-1, 1]) {
        effects.burst(
          vec(sign * 0.91, 1.53, centre.z),
          house.tint,
          66,
          1.56,
          1.96,
        );
      }
      effects.burst(vec(0, 2.1, centre.z), goldLight, 43, 1.1, 1.68);
    }
    return house;
  }
  function update(time: number, dt: number) {
    if (!root.visible) {
      return;
    }
    progress.update(dt);
    timeInCourt += dt;
    const { stage, elapsed } = progress;
    const cheer =
      stage === "decision"
        ? smooth(elapsed, 0, 0.35) * (1 - smooth(elapsed, 1.35, 1.94))
        : stage === "farewell"
          ? 1 - smooth(elapsed, 1.3, 2.6)
          : 0;
    animateStudents(time, dt, cheer);
    const house = placeHat(time);
    lens.update(progress, time, cast.cast[progress.turn].position);
    tables.update(time, view.camera, house);
  }
  return {
    root,
    gather,
    disperse,
    update,
    preview(house: House) {
      preview = house;
    },
    get active() {
      return root.visible;
    },
    get progress() {
      return progress;
    },
    get pupil() {
      return order[progress.turn]?.name;
    },
  };
}
