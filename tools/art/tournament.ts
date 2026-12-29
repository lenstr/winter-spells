import * as T from "three";
import { houses } from "ref/houses";
import { pitch, stands } from "ref/pitchPlan";
import { teams } from "ref/tournament/riders";
import { crowd } from "ref/tournament/crowd";
import { quaffle, bludger, snitch } from "ref/tournament/balls";
import { Pack } from "./pack";

declare function saveData(name: string, value: string): Promise<void>;

interface Seat {
  base: T.Matrix4;
  phase: number;
}

async function uniforms(pack: Pack) {
  const root = new T.Group();
  const players = teams(root, houses[0], houses[1]);
  for (const house of houses) {
    for (const [index, player] of players.entries()) {
      player.dress(house);
      const model = root.children[index];
      model.visible = true;
      await pack.model(house.id + "_" + index, model, {
        rig: true,
        filter: (node) => node instanceof T.SkinnedMesh,
      });
    }
  }
}

function terrace(index: number) {
  const side = index < 2 ? -1 : 1;
  const end = index % 2 ? 1 : -1;
  const [, [x, z]] = stands.filter(([a, b]) => a * end > 0 && b * side > 0);
  return new T.Matrix4()
    .makeRotationY(side > 0 ? Math.PI : 0)
    .setPosition(pitch.x + x, 0, pitch.z + z)
    .invert();
}

function socket(frame: T.Matrix4, seat: Seat) {
  const values = frame.clone().multiply(seat.base).transpose().toArray();
  return [...values.slice(0, 12), seat.phase].map((n) => Number(n.toFixed(5)));
}

async function terraces(pack: Pack) {
  const root = new T.Group();
  const poses = new Map<T.Object3D, Seat[]>();
  const sockets: Record<string, number[][]> = {};
  Object.assign(window, {
    fans(mesh: T.InstancedMesh, seats: Seat[]) {
      poses.set(mesh, seats);
    },
  });
  crowd(root);
  Reflect.deleteProperty(window, "fans");
  const groups = [...root.children];
  for (const [section, house] of houses.entries()) {
    const frame = terrace(section);
    const bank = new T.Group();
    bank.applyMatrix4(frame);
    for (const shape of groups.slice(section * 5, section * 5 + 5)) {
      if (!(shape instanceof T.InstancedMesh)) {
        throw new Error("Spectators must share meshes");
      }
      const seats = poses.get(shape);
      if (!seats) {
        bank.add(shape);
        continue;
      }
      const flag = shape === groups[section * 5 + 3];
      const id = (flag ? "flags_" : "hands_") + house.id;
      const arm = new T.Mesh(shape.geometry, shape.material);
      await pack.model(id, arm, { merge: true });
      sockets[id] = seats.map((s) => socket(frame, s));
    }
    await pack.model("supporters_" + house.id, bank);
  }
  await saveData("spectators.json", JSON.stringify(sockets, null, 2) + "\n");
}

export async function tournament() {
  const pack = new Pack();
  await pack.model("quaffle", quaffle(), { merge: true });
  await pack.model("bludger", bludger(), { merge: true });
  const gold = snitch().root;
  const wings = gold.children.filter((piece) => piece instanceof T.Group);
  if (wings.length !== 2) {
    throw new Error("Missing snitch feathers");
  }
  await pack.model("feathers", wings[0], { local: true, merge: true });
  gold.remove(...wings);
  await pack.model("snitch", gold, {
    merge: true,
    filter: (node) => !(node instanceof T.Sprite),
  });
  await uniforms(pack);
  await terraces(pack);
  await pack.write("tournament");
}
