import * as T from "three";
import { bronze, gold, lit, standard, timber } from "../art";
import type { Door } from "../quarters";
import { secretDoors } from "../quarters";
import { embroideredCover } from "../secretShelf";
import {
  bake,
  ball,
  block,
  curve,
  cylinder,
  group,
  panel,
  ring,
} from "../rooms/workshop";
import { Details } from "./details";
import type { Paints } from "./paints";
import { cupola, pitched } from "./roofs";
import { Mason, paint, type Surface } from "./stonework";
import { bridgeStart, sides, vestibuleStart, vestibuleEnd } from "./wingPlan";

const span = vestibuleStart - bridgeStart;
const roomDepth = vestibuleEnd - vestibuleStart;
const turn = Math.PI / 2;

// The side arches have no panes. Each bay is a separate opening onto
// the valley, with a knee wall and handrail supplied by the arcade.
function overlook(d: Details, rise: number, colour: Surface) {
  const { m, p } = d;
  const bays = 3;
  const bay = span / bays;
  m.local(0, 5.22, 0, 0, () => pitched(d, 4.12, span, 1.57, rise));
  for (const sign of sides) {
    const x = sign * 2;
    m.beam(p.navy, [x, 5, 0], [x, 5 + rise, -span], 0.45, 0.43);
    m.beam(p.pale, [x, -0.41, 0], [x, rise - 0.41, -span], 0.48, 0.46);
    for (let i = 0; i < bays; i++) {
      const centre = bay * (i + 0.5);
      const y = (rise * centre) / span;
      m.local(x, y, -centre, sign * turn, () => {
        d.vault(p.pale, bay - 0.45, 1.42, 0.24, 3.35, -0.18, 0.36, 8, true);
        d.vault(p.gold, bay - 0.48, 1.4, 0.05, 3.35, -0.21, 0.42);
        for (const side of sides) {
          m.block(
            p.moulding,
            side * (bay / 2 - 0.13),
            3.49,
            0,
            0.43,
            0.2,
            0.48,
          );
          m.block(colour, side * (bay / 2 - 0.13), 3.36, 0, 0.38, 0.084, 0.46);
        }
      });
    }
  }
  for (let i = 1; i < bays; i++) {
    // On the stairs the base of the lower tread, not the centre of
    // the pier, limits how high a projecting stone capital may reach.
    const y = (rise * i) / bays - (rise * 2.4) / span;
    m.local(0, 0, -bay * i, 0, () => {
      m.taper(p.shadow, -9.6, y - 0.51, 1.23, 0.91, 8);
      m.taper(p.moulding, y - 1.6, y - 0.42, 0.98, 2.4, 8);
      m.taper(p.gold, y - 0.72, y - 0.59, 2.18, 2.3, 8);
    });
  }
}

function antechamber(d: Details, door: Door, carpet: Surface) {
  const { m, p } = d;
  const bright = paint(p.glint.material, door.house.tint, 1, 1.2);
  const half = roomDepth / 2;
  const top = 5.75;
  // A stone pavilion carries the end of the bridge and closes the
  // seam against the higher roof of the actual sleeping quarters.
  m.block(
    p.shadow,
    0,
    -door.floor / 2 - 0.2,
    half,
    8.35,
    door.floor + 0.36,
    roomDepth + 0.12,
  );
  m.block(p.moulding, 0, -0.22, half, 8.89, 0.43, roomDepth + 0.64);
  m.block(p.navy, 0, top, half, 8.8, 0.38, roomDepth + 0.43);
  m.block(p.gold, 0, top - 0.22, half, 8.5, 0.08, roomDepth + 0.19);
  const slate = paint(p.roof.material, door.house.tint, 2.4, 0.32);
  m.local(0, top + 0.21, half, 0, () =>
    cupola(d, 4.28, door.gallery?.rise ? 4.35 : 3.04, slate),
  );
  m.local(0, 0, half, 0, () => {
    m.taper(p.gold, 0, 0.009, 2.22, 2.22, 32, 1, 1, true);
    m.taper(carpet, 0.01, 0.017, 2.17, 2.17, 32, 1, 1, true);
    for (let i = 0; i < 16; i++) {
      m.local(0, 0.019, 0, (i * Math.PI) / 8, () => {
        const tip = i % 2 ? 1.14 : 1.94;
        m.triangle(p.gold, [-0.14, 0, 0.63], [0, 0, tip], [0, 0, 0.38]);
        m.triangle(bright, [0, 0, 0.38], [0, 0, tip], [0.14, 0, 0.63]);
      });
    }
  });
  for (const side of sides) {
    m.block(p.wall, 4 * side, 2.89, half, 0.35, 5.78, roomDepth);
    m.block(p.dark, 4 * side, 0.55, half, 0.47, 1.1, roomDepth);
    m.block(p.gold, 4 * side, 1.09, half, 0.52, 0.063, roomDepth);
    m.block(p.wall, 2.99 * side, 2.89, roomDepth, 2.22, 5.78, 0.32);
    m.block(p.wall, 2.67 * side, 2.89, 0, 2.96, 5.78, 0.36);
    m.block(p.iron, side * 1.27, 1.62, 0.38, 0.22, 3.24, 0.79);
    m.block(p.gold, side * 1.27, 1.62, 0.81, 0.082, 3.24, 0.12);
    m.local(side * 2.08, 2.31, 0.64, 0, () => d.lantern(0.9));
    m.local(side * 3.79, 1.16, half, -side * turn, () => {
      for (const x of [-2.56, 0, 2.56]) {
        m.local(x, 0, 0, 0, () => {
          d.vault(p.moulding, 1.73, 1.04, 0.22, 2.79, 0, 0.19);
          d.panel(carpet, 0, 1.39, 0.02, 1.74, 2.8);
          d.sparkle(0, 3.03, 0.24, 0.28);
        });
      }
    });
    for (const z of [0.28, roomDepth - 0.28]) {
      m.block(p.pale, side * 3.81, 2.82, z, 0.59, 5.62, 0.63);
      m.block(p.gold, side * 3.81, 4.87, z, 0.68, 0.16, 0.72);
    }
    // Facing the passage, the left and right reveals continue all
    // the way to the doorway of the existing lounge.
    m.block(p.iron, side * 1.24, 1.59, -1.06, 0.22, 3.18, 2.12);
    m.block(bright, side * 1.12, 0.57, -1.06, 0.03, 0.044, 2.12);
  }
  m.block(p.wall, 0, 4.87, roomDepth, 3.79, 1.82, 0.34);
  d.vault(p.pale, 3.79, 1.43, 0.26, 3.16, roomDepth - 0.28, 0.56);
  m.block(p.dark, 0, 4.48, 0, 2.41, 2.58, 0.37);
  m.block(p.iron, 0, 3.29, -0.98, 2.48, 0.21, 2.22);
  m.block(carpet, 0, 0, -1.03, 2.3, 0.018, 2.06);
  d.vault(p.gold, 2.57, 1.31, 0.15, 3.18, 0.32, 0.46);
  d.sparkle(0, 3.71, 0.76, 0.43, true);
}

// The three foyers are a winter nursery, an orrery and a collection
// of pearl shells. The clear aisle between pedestals serves both exits.
function exhibits(room: T.Group, door: Door) {
  const glow = lit(door.house.tint, 1.53);
  const velvet = standard(Number("0x" + door.house.velvet.slice(1)));
  for (const sign of sides) {
    for (let i = 0; i < 3; i++) {
      const plinth = group(room, sign * 3.23, 0, 1.44 + 2.56 * i);
      plinth.rotation.y = -sign * turn;
      cylinder(plinth, bronze, 0, 0.53, 0, 0.41, 0.52, 1.06, 8);
      cylinder(plinth, gold, 0, 1.08, 0, 0.56, 0.48, 0.12);
      if (door.house.id === "grove") {
        cylinder(plinth, velvet, 0, 1.38, 0, 0.43, 0.24, 0.48);
        ring(plinth, gold, 0, 1.61, 0, 0.42, 0.034, true);
        for (let j = -2; j <= 2; j++) {
          const x = j * 0.26;
          const h = 3.48 - Math.abs(x) + 0.23 * Math.cos(j + i);
          curve(
            plinth,
            bronze,
            [
              [0, 1.5, 0],
              [x, 2.33, 0],
              [x, h, 0.12],
            ],
            0.034,
            6,
          );
          ball(plinth, velvet, x, 2.3, 0.11, 0.12, 0.43, 0.08).rotation.z =
            j * 0.44;
          ball(plinth, glow, x, h, 0.12, 0.083, 0.17, 0.088);
        }
      } else if (door.house.id === "star") {
        cylinder(plinth, gold, 0, 1.46, 0, 0.069, 0.21, 0.68);
        ball(plinth, glow, 0, 2.52, 0, 0.24);
        for (let j = 0; j < 3; j++) {
          const axis = group(plinth, 0, 2.52);
          axis.rotation.z = i + (j * Math.PI) / 3;
          axis.rotation.x = 0.76 + j * 0.19;
          const orbit = 0.56 + j * 0.114;
          ring(axis, gold, 0, 0, 0, orbit, 0.022);
          ball(axis, velvet, orbit, 0, 0, 0.095);
        }
      } else {
        for (let j = -4; j <= 4; j++) {
          const theta = j * 0.29;
          const rib = group(plinth, 0, 1.19, -0.24);
          rib.rotation.z = theta;
          ball(rib, j % 2 ? gold : velvet, 0, 0.58, 0, 0.16, 0.71, 0.085);
        }
        ball(plinth, glow, 0, 1.57, 0.13, 0.33);
        for (let j = 0; j < 5; j++) {
          ring(
            plinth,
            gold,
            Math.sin(i + j) * 0.43,
            2.21 + j * 0.34,
            -0.01,
            0.074 + 0.055 * (j % 3),
            0.015,
          );
        }
      }
    }
  }
  bake(room);
}

function hiddenGate(door: Door) {
  const mark = door.world(0, -2.04);
  const root = new T.Group();
  root.position.set(mark.x, mark.y, mark.z);
  root.rotation.y = -door.angle;
  const art = group(root);
  exhibits(art, door);
  const gate = group(root);
  block(gate, timber, 0, 1.6, 0.36, 2.43, 3.22, 0.52);
  block(gate, gold, 0, 1.65, 0.64, 2.06, 2.69, 0.05);
  panel(gate, embroideredCover(door.house), 0, 1.65, 0.68, 2, 2.6);
  bake(gate);
  return { root, gate, door };
}

export function skyGalleries(
  paints: Paints,
  arcade: (d: Details, carpet: Surface, length: number, rise: number) => void,
) {
  const m = new Mason();
  const d = new Details(m, paints);
  const gates = secretDoors.flatMap((door) => {
    const gallery = door.gallery;
    if (!gallery) {
      return [];
    }
    const { via, rise } = gallery;
    const carpet = paint(
      paints.carpet.material,
      Number("0x" + door.house.velvet.slice(1)),
    );
    m.local(via.side * bridgeStart, via.y, via.z, -door.angle, () => {
      arcade(d, carpet, span, rise);
      overlook(d, rise, carpet);
      m.local(0, rise, -span - roomDepth, 0, () =>
        antechamber(d, door, carpet),
      );
    });
    return [hiddenGate(door)];
  });
  const root = m.finish("Открытые галереи");
  for (const { root: room } of gates) {
    root.add(room);
  }
  function show(eye: T.Vector3, active?: Door, amount = 0) {
    for (const { root: room, gate, door } of gates) {
      room.visible =
        Math.abs(eye.x - room.position.x) < 29 &&
        Math.abs(eye.z - room.position.z) < 14;
      gate.position.y = active === door ? amount * 3.32 : 0;
      gate.visible = gate.position.y < 3.2;
    }
  }
  return { root, show };
}
