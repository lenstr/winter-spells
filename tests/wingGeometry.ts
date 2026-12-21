import { Group, Mesh, Raycaster, Vector3 } from "three";
import { gallery } from "../src/academic/gallery";
import { northDoor } from "../src/academic/plan";
import { createCastle } from "../src/castle";
import { createWalks } from "../src/castle/walks";
import { createWings } from "../src/castle/wings";
import { secretDoors } from "../src/quarters";
import {
  sides,
  wingEntrance,
  wingTrail,
  annexes,
} from "../src/castle/wingPlan";

type Location = { x: number; y: number; z: number };

function inspect() {
  const shell = createCastle();
  const wings = createWings(shell.paints);
  const scene = new Group();
  const school = gallery().root;
  school.position.set(0, 4, northDoor);
  scene.add(shell.root, createWalks().root, school, wings.root);
  const solids: Mesh[] = [];
  const blocked: string[] = [];
  let checks = 0;
  function passage(a: Location, b: Location) {
    // Widen each line by the shoulders of the character and probe at
    // both knee and eye level. Include furniture even when it's culled.
    const delta = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z);
    const length = delta.length();
    if (length < 0.01) {
      return;
    }
    delta.normalize();
    for (const offset of [-0.43, 0, 0.43]) {
      for (const height of [0.41, 1.66]) {
        const start = new Vector3(
          a.x + delta.z * offset,
          a.y + height,
          a.z - delta.x * offset,
        );
        const ray = new Raycaster(start, delta, 0, length);
        const hit = ray.intersectObjects(solids, false)[0];
        checks++;
        if (hit) {
          const position = hit.point
            .toArray()
            .map((n) => n.toFixed(2))
            .join(", ");
          blocked.push(hit.object.parent?.name + " (" + position + ")");
        }
      }
    }
  }
  for (const [i, side] of sides.entries()) {
    const front = wingEntrance(side);
    const path = [front, ...wingTrail(side, front, "school")];
    const branch = [front, ...wingTrail(side, front, annexes[i])];
    for (const point of [...path, ...branch]) {
      wings.show(new Vector3(point.x, point.y + 2, point.z), 1, true, true);
    }
    scene.updateMatrixWorld(true);
    solids.length = 0;
    scene.traverse((object) => {
      if (object instanceof Mesh && !object.material.transparent) {
        solids.push(object);
      }
    });
    for (const trail of [path, branch]) {
      for (let j = 1; j < trail.length; j++) {
        passage(trail[j - 1], trail[j]);
      }
    }
    for (const { gallery, approach } of secretDoors) {
      if (gallery && gallery.via.side === side) {
        const { via, rise } = gallery;
        const bridge = { x: 38 * side, y: via.y, z: via.z };
        const foyer = { x: 50 * side, y: via.y + rise, z: via.z };
        passage(via.desk, bridge);
        passage(bridge, foyer);
        passage(foyer, approach);
      }
    }
  }
  return { checks, blocked };
}

Object.assign(window, { wingGeometry: inspect() });
