import * as T from "three";
import { group, panel } from "ref/rooms/workshop";
import { inscription } from "ref/academic/gallery";
import { Mason, paint } from "ref/castle/stonework";
import { makePaints } from "ref/castle/paints";
import { Details } from "ref/castle/details";
import {
  wingStops,
  houseGalleries,
  sides,
  annexDoor,
  galleryGate,
} from "ref/castle/wingPlan";
import {
  roomWall,
  roof,
  stoneFoot,
  roofedPass,
  annexLining,
  spans,
  corner,
} from "ref/castle/wingShell";
import { roomLining, arcade, indoors } from "ref/castle/wings";
import { secretStudios } from "ref/castle/secretStudios";
import { SecretDoors } from "ref/castle/secretPlan";
import { overlook, antechamber, hiddenGate } from "ref/castle/skyGalleries";
import { secretDoors } from "ref/quarters";
import { furnish } from "ref/castle/furnish";
import { furnishAnnex } from "ref/castle/annexDecor";
import { Pack } from "./pack";
import { clip } from "./motion";
import { marker } from "./academy";
import { fittings } from "./workshop_parts";

declare function saveGuide(name: string, guide: object): Promise<void>;

type WingStop = (typeof wingStops)[number];
type Palette = ReturnType<typeof makePaints>;
const turn = Math.PI / 2;

function cuts(room: WingStop) {
  const { side, index, width, depth } = room;
  const faces = [
    {
      name: "south",
      x: 0,
      z: depth / 2,
      angle: Math.PI,
      length: width,
      door: index === 0 ? side * (Math.abs(room.x) - galleryGate) : 0,
    },
    {
      name: "north",
      x: 0,
      z: -depth / 2,
      angle: 0,
      length: width,
      door: index === 0 ? 3 * side : index === 1 ? 0 : undefined,
      blank: index === 2 || room.id === 3,
    },
  ];
  for (const s of sides) {
    const inside = s === -side;
    const gallery = !inside && houseGalleries.some((e) => e.via === room);
    const door =
      (inside && index === 2) || gallery
        ? 0
        : inside && index === 0
          ? -side * (annexDoor - room.z)
          : undefined;
    faces.push({
      name: s < 0 ? "west" : "east",
      x: (s * width) / 2,
      z: 0,
      angle: -s * turn,
      length: depth,
      door,
    });
  }
  return index === 3 ? [] : faces;
}

async function rooms(p: Palette) {
  const pack = new Pack();
  const layouts = [];
  for (const room of wingStops) {
    const m = new Mason();
    const d = new Details(m, p);
    const faces = cuts(room);
    if (room.index !== 3) {
      stoneFoot(d, room.width, room.depth, room.y);
      await pack.model("base" + room.id, m.finish("Foot"));
      roof(d, room);
      await pack.model("roof" + room.id, m.finish("Crown"));
      for (const wall of faces) {
        roomWall(d, room, wall.length, wall.door, wall.blank);
        await pack.model(wall.name + room.id, m.finish(wall.name));
      }
    } else {
      annexLining(d, room);
      await pack.model("annex" + room.id, m.finish("Annex"));
    }
    roomLining(d, { ...room, solids: [] });
    await pack.model("lining" + room.id, m.finish("Lining"));
    layouts.push({ ...room, faces });
  }
  await pack.write("halls");
  await saveGuide("workshops", layouts);
}

async function corridors(p: Palette) {
  const pack = new Pack();
  const stations = [];
  const signs = [];
  const plaques = new Map<string, T.Group>();
  const m = new Mason();
  const d = new Details(m, p);
  for (const side of sides) {
    const tag = side < 0 ? "west" : "east";
    const carpet = paint(p.carpet.material, side < 0 ? 0x214975 : 0x8e3546);
    const bridges = [];
    spans(side, (x, y, z, angle, length, rise) =>
      bridges.push({ x, y, z, angle, length, rise }),
    );
    for (const [i, b] of bridges.entries()) {
      // Behind the first western passage stairs go down to the potions.
      const cellar = side < 0 && i === 1;
      const hidden = b.z === -61 || cellar ? side : undefined;
      const name = tag + i;
      roofedPass(d, b.length, b.y, b.rise, hidden);
      await pack.model(name + "Walls", m.finish("Shell"));
      arcade(d, carpet, b.length, b.rise, hidden);
      await pack.model(name, m.finish("Passage"));
      stations.push({ name, ...b });
    }
    corner(d, side);
    const landing = m.finish("Corner");
    landing.position.set(-7 * side, -9, 77.96);
    await pack.model(tag + "Corner", landing);
    function wingSigns(
      title: string,
      x: number,
      y: number,
      z: number,
      yaw: number,
      width: number,
    ) {
      const key = "sign" + signs.length;
      const sign = new T.Group();
      panel(sign, inscription(title), 0, 0, 0, width, width * 0.176);
      m.block(p.iron, 0, 0, -0.046, width + 0.045, width * 0.176 + 0.05, 0.082);
      for (const s of sides) {
        m.block(p.gold, s * width * 0.35, 0.58, -0.04, 0.038, 0.74, 0.038);
      }
      sign.add(m.finish(title));
      signs.push({ key, title, x, y, z, yaw });
      plaques.set(key, sign);
    }
    Object.assign(globalThis, { wingSigns });
    indoors(p, side);
    delete globalThis.wingSigns;
  }
  for (const [key, plaque] of plaques) {
    await pack.model(key, plaque);
  }
  await pack.write("passages");
  await saveGuide("passages", { stations, signs });
}

async function hidden(p: Palette) {
  const pack = new Pack();
  const bays: T.Group[] = [];
  Object.assign(globalThis, {
    secretBay: (m: Mason) => bays.push(m.finish("Bay")),
  });
  const studios = secretStudios(p, new SecretDoors());
  delete globalThis.secretBay;
  for (const [i, name] of ["west", "east"].entries()) {
    const [stand, flag, relic] = studios.root.children.slice(3 * i, 3 * i + 3);
    await pack.model(name + "Bay", bays[i]);
    stand.position.set(i === 0 ? 2.6 : -2.6, 0, 0);
    await pack.model(name + "Pedestal", stand);
    await pack.model(name + "Flag", flag, { local: true });
    await pack.model(name + "Relic", relic, { local: true });
  }
  await pack.write("secret");
}

async function houseWalks(p: Palette) {
  const pack = new Pack();
  const m = new Mason();
  const d = new Details(m, p);
  const markers = [];
  for (const door of secretDoors) {
    const gallery = door.gallery;
    if (!gallery) {
      continue;
    }
    const key = door.house.id;
    const rug = paint(
      p.carpet.material,
      Number("0x" + door.house.velvet.slice(1)),
    );
    arcade(d, rug, 12, gallery.rise);
    overlook(d, gallery.rise, rug);
    await pack.model(key + "Walk", m.finish("OpenArcade"));
    antechamber(d, door, rug);
    await pack.model(key + "Vestibule", m.finish("Vestibule"));
    const gate = hiddenGate(door, key);
    markers.push(marker(key, gate.root));
    function move(t: number) {
      const prep = Math.min(1, t * 2);
      const open = Math.min(1, Math.max(0, t - 0.5));
      gate.animate(t, open, { pearl: prep, dial: 1 - prep });
    }
    await clip(pack, key + "Gate", gate.root, move, 1.5, 30, {
      sequence: true,
    });
  }
  await pack.write("skywalks");
  await saveGuide("gates", markers);
}

/** Every piece of furniture of one workshop, with its foot at the origin. */
export function fitted(id: number) {
  const room = wingStops[id];
  const root = new T.Group();
  let art;
  Object.assign(globalThis, { unbatchedStudio: (layout) => (art = layout) });
  if (room.index === 3) {
    furnishAnnex(root, room.side);
  } else {
    furnish(root, room.side, room.index);
  }
  delete globalThis.unbatchedStudio;
  const groups = [...art.fixed.children, ...root.children.slice(1)];
  const parts = [];
  const lamps: [string, number[], number[]][] = [
    ["LampLeft", [0, 1], []],
    ["LampRight", [2, 3], []],
  ];
  const marked = new Set<number>();
  for (const [label, indices, volumes] of [...lamps, ...fittings[id]]) {
    const bundle = new T.Group();
    const local = group(bundle);
    const discs = volumes.map((i) => room.solids[i]);
    const spot = groups[indices[1] ?? indices[0]].position;
    const axis = (i: number) =>
      discs.reduce((sum, d) => sum + d[i], 0) / discs.length;
    const x = discs.length ? axis(0) : spot.x;
    const z = discs.length ? axis(1) : spot.z;
    const height = discs.length ? 0 : spot.y;
    local.position.set(-x, -height, -z);
    for (const i of indices) {
      marked.add(i);
      local.add(groups[i]);
    }
    parts.push({ label, bundle, x, y: height, z, discs });
  }
  if (marked.size !== groups.length) {
    throw new Error("Missing workshop furniture in " + room.title);
  }
  return { parts, motions: art.motions };
}

async function studio(id: number) {
  const { parts, motions } = fitted(id);
  const pack = new Pack();
  const placement = [];
  for (const { label, bundle, ...at } of parts) {
    function animate(t: number, magic = 0) {
      for (const move of motions) {
        move(t, magic);
      }
    }
    await clip(pack, label, bundle, animate, 14, 16, {
      active: (t) => animate(t, 1),
    });
    const box = new T.Box3().setFromObject(bundle);
    placement.push({ label, ...at, height: box.max.y });
  }
  await pack.write("workshop" + id);
  await saveGuide("fittings" + id, placement);
}

export async function wings() {
  const seed = new Mason();
  const paints = makePaints(() => seed.random());
  for (const room of wingStops) {
    await studio(room.id);
  }
  await rooms(paints);
  await corridors(paints);
  await hidden(paints);
  await houseWalks(paints);
}
