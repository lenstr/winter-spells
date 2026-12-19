import * as T from "three";
import { bronze, gold, paint, pebble, Scenery, vec } from "./art";
import { createHat } from "./hat";
import { houses, type House } from "./houses";
import { distance } from "./land";
import type { createView } from "./render";
import type { travelers } from "./navigation";
import type { createPeople } from "./people";
import type { magic } from "./magic";

const smooth = T.MathUtils.smootherstep;
const centre = vec(0, 0.017, 6.17);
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
) {
  const { root, hat, animate } = createHat();
  root.position.copy(centre);
  root.name = "Шляпа созвездий";
  root.visible = false;
  const flags = banners(root);
  const pupils = school.people.filter(
    (person) => person.id === "pupil" || person.id === "skater",
  );
  const teachers = school.people.filter((person) => !pupils.includes(person));
  const { camera } = view;
  const initialCamera = new T.PerspectiveCamera();
  const hatFrom = vec();
  const step = vec();
  const target = vec();
  const chair = vec(0, 0.53, 0);
  const aisle = vec(0, 0, centre.z + 0.53);
  let progress = 0;
  let clock = 0;
  let lastCall = -1;
  let announcement = "";
  let selected: House | undefined;
  let deciding = false;
  let cheering = false;
  let closing = false;

  function gather() {
    clock = 0;
    lastCall = -1;
    announcement = "";
    selected = undefined;
    cheering = false;
    closing = false;
    root.visible = true;
    hat.position.copy(chair);
    teachers.forEach((teacher, i) => {
      const x = (i - 2) * 1.31;
      teacher.gather(
        x,
        centre.z - 1.91 + Math.abs(x) * 0.13,
        Math.PI + x * 0.19,
      );
    });
    pupils.forEach((pupil, i) => {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      const x = side * (2.66 + 0.24 * row);
      const z = centre.z + 0.01 + row * 1.04;
      pupil.gather(x, z, Math.atan2(x, z - centre.z - 1.11));
    });
    traveler.reserveAisle([
      centre,
      ...school.people.map((person) => person.root.position),
    ]);
  }
  function disperse() {
    if (!root.visible) {
      return;
    }
    root.visible = false;
    announcement = "";
    traveler.reserveAisle([]);
    for (const person of school.people) {
      person.disperse();
    }
  }
  function approach() {
    if (!root.visible || deciding || traveler.airborne) {
      return;
    }
    traveler.resetInputs();
    traveler.stop();
    initialCamera.copy(camera, false);
    hatFrom.copy(hat.position);
    effects.clear();
    deciding = true;
    progress = 0;
    closing = false;
    cheering = false;
    selected = undefined;
  }
  function preview(house: House) {
    selected = house;
  }
  function accept(house: House) {
    selected = house;
    cheering = true;
    for (const sign of [-1, 1]) {
      effects.burst(vec(sign * 0.87, 1.4, centre.z), house.tint, 91, 1.73, 2.1);
    }
    effects.burst(vec(0, 2.1, centre.z), goldLight, 64, 1.2, 1.68);
  }

  // A pupil receives a colour when the brim reaches their hair. The hat
  // returns to its cushion between names, ready for the player's turn.
  function callPupil() {
    const sequence = Math.floor(clock / 5.2);
    const age = clock % 5.2;
    if (sequence >= pupils.length) {
      hat.position.copy(chair);
      hat.rotation.z = 0;
      return { pupil: undefined, wave: 0, house: undefined };
    }
    const pupil = pupils[sequence];
    const sign = houses[sequence % houses.length];
    const hover = smooth(age, 1.65, 2.74) * (1 - smooth(age, 3.62, 4.76));
    const rise = smooth(age, 1.4, 2) * (1 - smooth(age, 4.54, 5.08));
    target.copy(pupil.root.position).sub(centre);
    target.y = pupil.root.scale.y * 1.68;
    hat.position.lerpVectors(chair, target, hover);
    hat.position.y += rise * (1 - hover) * 1.95;
    hat.rotation.z = 0.16 * Math.sin(age * 3.1) * rise;
    announcement = age >= 2.74 && age < 5 ? `${pupil.name} · ${sign.name}` : "";
    if (age >= 2.74 && lastCall !== sequence) {
      lastCall = sequence;
      effects.burst(target.add(centre), sign.tint, 51, 0.82, 1.21);
    }
    return { pupil, wave: hover, house: rise > 0 ? sign : undefined };
  }

  function seatPlayer(t: number) {
    const approach = smooth(progress, 0, 0.7);
    const seated = smooth(progress, 0.63, 0.89);
    const pace = smooth(progress, 0, 0.13) * (1 - smooth(progress, 0.54, 0.72));
    const from = traveler.pos;
    step.lerpVectors(from, aisle, approach);
    step.z -= 0.412 * seated;
    step.y = centre.y * seated;
    const angle = Math.atan2(from.x - aisle.x, from.z - aisle.z);
    const turn = smooth(progress, 0.46, 0.77);
    const walkAngle = closing ? angle + Math.PI : angle;
    const facing = T.MathUtils.lerp(
      walkAngle,
      walkAngle < 0 ? -Math.PI : Math.PI,
      turn,
    );
    const head = traveler.seatPose(t, step, facing, pace * 0.68, seated);
    const lift = smooth(progress, 0, 0.37);
    const settle = smooth(progress, 0.73, 1);
    hat.position.lerpVectors(hatFrom, target.set(0, 2.54, 0.08), lift);
    hat.position.lerp(head.sub(centre), settle);
    hat.rotation.z = 0.16 * Math.sin(progress * Math.PI * 2);
  }

  function portrait(t: number) {
    const framing = smooth(progress, 0.03, 1);
    const wide = camera.aspect > 1.15;
    const span = wide ? 3.23 : Math.max(5.85, 2.7 / camera.aspect);
    const focal = span / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const drift = 0.11 * Math.sin(t * 0.51);
    const offset = wide ? span * camera.aspect * 0.202 : 0;
    const aim = wide ? 1.17 : 1.43 - span * 0.218;
    camera.position.set(offset + drift + 0.21, 1.42, centre.z + focal + 0.21);
    camera.lookAt(offset, aim, centre.z + 0.21);
    camera.position.lerp(initialCamera.position, 1 - framing);
    camera.quaternion.slerp(initialCamera.quaternion, 1 - framing);
    camera.updateMatrixWorld();
    view.focus(focal, framing * 0.83);
  }

  function update(time: number, dt: number) {
    if (!root.visible) {
      return;
    }
    if (
      !deciding &&
      (traveler.flight.active ||
        traveler.destination ||
        Math.abs(traveler.pos.x) > 5.42 ||
        traveler.pos.z < 3.96 ||
        traveler.pos.z > 13.45)
    ) {
      disperse();
      return;
    }
    let house = selected;
    let called: (typeof pupils)[number] | undefined;
    let wave = 0;
    if (deciding) {
      progress = T.MathUtils.clamp(
        progress + dt * (closing ? -1.32 : 0.56),
        0,
        1,
      );
      seatPlayer(time);
      portrait(time);
      if (closing && !progress) {
        view.focus(0);
        deciding = false;
        selected = undefined;
        clock = 0;
        lastCall = -1;
        if (cheering) {
          disperse();
        }
      }
    } else {
      clock += dt;
      const next = callPupil();
      house = next.house;
      called = next.pupil;
      wave = next.wave;
    }
    const magic = deciding ? smooth(progress, 0, 0.3) : wave;
    animate(time, magic, house?.tint ?? goldLight);
    flags.forEach((flag, i) => {
      flag.rotation.x = 0.041 + 0.051 * Math.sin(time * 1.8 + i);
      flag.material.emissiveIntensity = houses[i] === house ? 1.72 : 0.36;
    });
    school.people.forEach((person, i) => {
      const welcome = i === 0 && clock < 1.6 ? 1 - smooth(clock, 0.88, 1.6) : 0;
      person.greet(time, person === called ? wave : welcome, cheering ? 1 : 0);
    });
  }
  return {
    root,
    gather,
    disperse,
    update,
    approach,
    preview,
    accept,
    close() {
      if (progress === 1) {
        hatFrom.copy(chair);
      }
      closing = true;
    },
    get announcement() {
      return announcement;
    },
    get active() {
      return root.visible;
    },
    get choosing() {
      return deciding;
    },
    get ready() {
      return progress === 1 && !closing;
    },
    get inReach() {
      return (
        root.visible &&
        !traveler.airborne &&
        distance(centre, traveler.pos) < 6.5
      );
    },
  };
}
