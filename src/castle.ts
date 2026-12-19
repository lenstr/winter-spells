import * as T from "three";
import { ramparts } from "./castle/ramparts";
import { Details } from "./castle/details";
import { buildClock } from "./castle/dial";
import { makePaints } from "./castle/paints";
import { buildSpires } from "./castle/spires";
import { buildStairs } from "./castle/stairs";
import { Mason } from "./castle/stonework";

// Behind the library the outdoor skyline and the playable staircase
// occupy the same space. Keep the original vertices, normals and order
// for the part of each batch in front of the clock passage.
function throughArch(towers: T.Group) {
  const sections: {
    geometry: T.BufferGeometry;
    full: T.BufferAttribute;
    entrance: T.BufferAttribute;
  }[] = [];
  for (const tower of towers.children) {
    if (!(tower instanceof T.Mesh)) {
      continue;
    }
    const geometry: T.BufferGeometry = tower.geometry;
    const full = geometry.index!;
    const points = geometry.attributes.position;
    const front: number[] = [];
    for (let i = 0; i < full.count; i += 3) {
      const a = full.getX(i);
      const b = full.getX(i + 1);
      const c = full.getX(i + 2);
      if (Math.max(points.getZ(a), points.getZ(b), points.getZ(c)) >= -29) {
        front.push(a, b, c);
      }
    }
    const entrance = new T.BufferAttribute(
      full.array.slice(0, front.length),
      1,
    );
    entrance.copyArray(front);
    sections.push({ geometry, full, entrance });
  }
  let indoors = false;
  return (fromHall: boolean) => {
    if (indoors === fromHall) {
      return;
    }
    indoors = fromHall;
    for (const section of sections) {
      section.geometry.setIndex(fromHall ? section.entrance : section.full);
    }
  };
}

export function createCastle() {
  const masonry = new Mason();
  const paints = makePaints(() => masonry.random());
  const details = new Details(masonry, paints);
  const clock = buildClock(details);
  buildStairs(details);
  const root = masonry.finish("Лунный замок", true);
  root.add(clock.hour, clock.minute);

  // The skyline sits mostly outside the key light's shadow camera.
  buildSpires(details);
  const towers = masonry.finish("Башни и галереи");
  const lookOutside = throughArch(towers);
  root.add(towers);
  ramparts(details);
  root.add(masonry.finish("Боковые стены", true));
  function update(time: number, midnight = 0) {
    paints.wind.value = time;
    clock.update(time, midnight);
  }
  return { root, update, lookOutside };
}
