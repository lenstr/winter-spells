import * as T from "three";
import { inscription } from "../academic/gallery";
import { panel } from "../rooms/workshop";
import { Details } from "./details";
import type { Paints } from "./paints";
import { Mason, paint, type Surface } from "./stonework";
import { furnish } from "./furnish";
import { furnishAnnex } from "./annexDecor";
import { skyGalleries } from "./skyGalleries";
import type { Quarters } from "../quarters";
import {
  wingStops,
  houseGalleries,
  bridgeStart,
  annexDoor,
  sides,
  galleryGate,
  outerAxis,
  innerAxis,
  northBridge,
  type WingStop,
  type Side,
} from "./wingPlan";

import { annexLining, outerWalls, spans } from "./wingShell";

const landing = 9;
const quarterTurn = Math.PI / 2;
function marquetry(d: Details, room: WingStop) {
  const { m, p } = d;
  for (const [x, z, r] of room.solids) {
    const w = 1.51 * r;
    m.face(
      p.shade,
      [x - w, 0.012, z - w],
      [x + w, 0.012, z - w],
      [x + w, 0.012, z + w],
      [x - w, 0.012, z + w],
      1,
      1,
      0.65,
    );
  }
  if (room.index === 3) {
    return;
  }
  const inlay = paint(p.navy.material, room.side < 0 ? 0x294461 : 0x21615e);
  const radius = room.index === 0 ? 1.94 : 1.59;
  m.taper(p.gold, 0.006, 0.009, radius, radius, 48, 1, 1, true);
  m.taper(inlay, 0.01, 0.013, radius - 0.042, radius - 0.042, 48, 1, 1, true);
  for (let i = 0; i < 16; i++) {
    const tip = i % 2 ? 0.56 : i % 4 ? 0.71 : 0.89;
    m.local(0, 0.016, 0, (i * Math.PI) / 8, () => {
      const end = tip * radius;
      m.triangle(p.gold, [0, 0, 0], [-0.125, 0, 0.45], [0, 0, end], 1, 1, 0.6);
      m.triangle(p.gold, [0, 0, 0], [0, 0, end], [0.125, 0, 0.45]);
      m.local(0, 0, radius - 0.19, Math.PI / 4, () => {
        m.block(p.gold, 0, 0, 0, 0.077, 0.007, 0.077);
      });
    });
  }
}

// Square coffers, a timber dado and a brass fillet carry through all six
// rooms. The carpet, timber stain and objects belong to each workshop.
function roomLining(d: Details, room: WingStop) {
  const { m, p } = d;
  const { width, depth, height } = room;
  marquetry(d, room);
  const stain = paint(
    p.navy.material,
    [
      0x99533a, 0x71423f, 0x6a3641, 0x99532d, 0x50736d, 0x774832, 0x75503d,
      0x9a5c3a,
    ][room.id],
  );
  m.block(p.iron, 0, -0.089, 0, width, 0.16, depth);
  const rows = Math.round(depth * 2);
  const plank = depth / rows;
  for (let i = 0; i < rows; i++) {
    const z = depth / 2 - (i + 0.5) * plank;
    let x = -width / 2;
    while (x < width / 2) {
      const size = Math.min(width / 2 - x, 2.4 + m.random() * 2.9);
      m.block(
        stain,
        x + size / 2,
        -0.022,
        z,
        size - 0.013,
        0.044,
        plank - 0.012,
        0.71 + m.random() * 0.32,
      );
      x += size;
    }
  }
  for (const s of sides) {
    for (const offset of [0.53, 0.67]) {
      m.block(
        p.gold,
        0,
        0.002,
        s * (depth / 2 - offset),
        width - 0.7,
        0.005,
        0.034,
      );
      m.block(
        p.gold,
        s * (width / 2 - offset),
        0.002,
        0,
        0.034,
        0.005,
        depth - 0.7,
      );
    }
    m.block(
      p.iron,
      0,
      height - 0.22,
      s * (depth / 2 - 0.25),
      width,
      0.46,
      0.52,
    );
    m.block(
      p.gold,
      0,
      height - 0.46,
      s * (depth / 2 - 0.25),
      width,
      0.061,
      0.55,
    );
  }
  if (room.id === 4) {
    // Glazed ribs follow the sixteen panels of the exterior dome.
    // A fan of triangular panes catches the light over the fountain.
    const pane = paint(p.glint.material, 0x5987a8, 1, 1.21);
    for (let i = 0; i < 16; i++) {
      m.local(0, height - 0.19, 0, (i * Math.PI) / 8, () => {
        const x = 4.4 * Math.tan(Math.PI / 16);
        m.triangle(
          i % 2 ? pane : p.navy,
          [-x, 0, 4.4],
          [x, 0, 4.4],
          [0, -0.36, 0],
        );
        m.beam(p.gold, [x, 0, 4.4], [0, -0.4, 0], 0.07);
      });
    }
    m.taper(p.gold, height - 0.27, height, 4.51, 4.51, 16);
  }
  m.block(p.navy, 0, height, 0, width, 0.16, depth);
  const count = room.id === 4 ? 1 : Math.round(depth / 2.5);
  for (let i = 1; i < count; i++) {
    const z = depth * (i / count - 0.5);
    m.block(stain, 0, height - 0.22, z, width, 0.32, 0.27);
    m.block(p.gold, 0, height - 0.39, z, width, 0.044, 0.18);
    for (const s of sides) {
      const x = s * (width / 2 - 0.15);
      m.beam(
        stain,
        [x, height - 1.42, z],
        [x - s * 1.41, height - 0.19, z],
        0.2,
        0.26,
      );
      m.block(p.gold, x, height - 1.33, z, 0.37, 0.13, 0.44);
    }
  }
  if (room.id === 4) {
    return;
  }
  for (let i = -1; i <= 1; i++) {
    m.block(stain, i * width * 0.31, height - 0.16, 0, 0.26, 0.18, depth);
  }
}

function arcade(
  d: Details,
  carpet: Surface,
  length: number,
  rise: number,
  hiddenSide?: Side,
) {
  const { m, p } = d;
  const steps = rise ? 27 : 1;
  const step = length / steps;
  for (let i = 0; i < steps; i++) {
    const top = (rise * (i + 0.5)) / steps;
    const z = -step * (i + 0.5);
    m.block(p.pale, 0, top - 0.19, z, 4.03, 0.38, step, 0.62, 0.98);
    m.block(carpet, 0, top - 0.061, z, 2.46, 0.154, step + 0.003);
    for (const side of sides) {
      m.block(p.gold, side * 1.13, top + 0.021, z, 0.044, 0.013, step);
    }
    if (rise) {
      m.block(p.gold, 0, top - 0.008, -i * step, 2.44, 0.04, 0.03);
    }
  }
  for (const sign of sides) {
    const x = sign * 1.81;
    const rail = (h: number, material: Surface, thickness: number) => {
      if (hiddenSide === sign && h < 4) {
        m.beam(material, [x, h, 0], [x, h, -length / 2 + 1.67], thickness);
        m.beam(
          material,
          [x, h, -length / 2 - 1.67],
          [x, h, -length],
          thickness,
        );
        return;
      }
      m.beam(material, [x, h, 0], [x, h + rise, -length], thickness);
    };
    rail(0.39, p.dark, 0.53);
    rail(0.83, p.iron, 0.27);
    rail(0.99, p.gold, 0.089);
    rail(4.84, p.moulding, 0.29);
    rail(4.63, p.gold, 0.058);
  }
  const bays = Math.max(1, Math.round(length / 3.81));
  for (let i = 0; i < bays; i++) {
    const t = i / bays;
    m.local(0, t * rise, -length * t, 0, () => {
      for (const sign of sides) {
        m.block(p.shadow, sign * 1.93, 2.1, 0, 0.39, 4.85, 0.31);
        m.block(p.pale, sign * 1.87, 3.54, 0, 0.46, 0.26, 0.47);
        m.block(p.gold, sign * 1.87, 3.39, 0, 0.48, 0.066, 0.47);
      }
      d.vault(p.moulding, 3.48, 1.58, 0.21, 3.61, -0.14, 0.28);
      d.vault(p.gold, 3.52, 1.57, 0.05, 3.61, -0.16, 0.32);
      if (i > 0 || rise) {
        const x = (i % 2 === 0 ? 1 : -1) * 1.31;
        m.block(p.iron, x, 4.31, 0, 0.042, 1.12, 0.042);
        m.local(x, 3.04, 0, 0, () => d.lantern(0.79));
      }
    });
  }
}

function indoors(paints: Paints, side: Side) {
  const m = new Mason();
  const d = new Details(m, paints);
  const carpet = paint(paints.carpet.material, side < 0 ? 0x214975 : 0x8e3546);
  for (const room of wingStops) {
    if (room.side === side) {
      m.local(room.x, room.y, room.z, 0, () => {
        if (room.index === 3) {
          annexLining(d, room);
        }
        roomLining(d, room);
      });
    }
  }
  spans(side, (x, y, z, angle, length, rise) =>
    m.local(x, y, z, angle, () =>
      arcade(d, carpet, length, rise, z === -61 ? side : undefined),
    ),
  );
  m.local(side * innerAxis, landing, northBridge, 0, () => {
    m.block(paints.pale, 0, -0.12, 0, 4, 0.24, 4);
    m.block(carpet, 0, 0.006, 0, 2.47, 0.02, 2.47);
    m.block(carpet, 0, 0.006, 1.61, 2.46, 0.02, 0.78);
    m.block(carpet, side * 1.61, 0.006, 0, 0.78, 0.02, 2.46);
    m.taper(paints.gold, 0.017, 0.022, 1.15, 1.15, 8, 1, 1, true);
    m.taper(carpet, 0.023, 0.027, 1.07, 1.07, 8, 1, 1, true);
    m.block(paints.iron, 0, 4.9, 0, 0.04, 1.2, 0.04);
    m.local(0, 3.41, 0, 0, () => d.lantern(0.96));
  });
  const result = new T.Group();
  const labels = new Map<string, T.Material>();
  function label(
    name: string,
    x: number,
    y: number,
    z: number,
    yaw = 0,
    width = 3.48,
  ) {
    let sign = labels.get(name);
    if (!sign) {
      sign = inscription(name);
      labels.set(name, sign);
    }
    panel(result, sign, x, y, z, width, width * 0.176).rotation.y = yaw;
    m.local(x, y, z, yaw, () => {
      m.block(
        paints.iron,
        0,
        0,
        -0.046,
        width + 0.045,
        width * 0.176 + 0.05,
        0.082,
      );
      for (const s of sides) {
        m.block(paints.gold, s * width * 0.35, 0.58, -0.04, 0.038, 0.74, 0.038);
      }
    });
  }
  const [first, second, third, annex] = wingStops.filter(
    (room) => room.side === side,
  );
  label(first.teacher, side * 9.68, 7.29, -15.3, -side * quarterTurn, 2.42);
  label(annex.title, side * 23.45, 7.62, annexDoor, side * quarterTurn);
  label(first.title, side * 22.55, 7.62, annexDoor, -side * quarterTurn);
  label(first.teacher, side * galleryGate, 7.54, -16.72);
  label(first.title, side * galleryGate, 7.62, -20.56);
  label("К часам и во двор", side * galleryGate, 7.61, -21.44, Math.PI);
  label(second.title, side * outerAxis, 7.62, -30.56);
  label(first.title, side * outerAxis, 12.62, -49.44, Math.PI);
  label(third.title, side * outerAxis, 12.62, -60.56);
  label(second.title, side * outerAxis, 12.62, northBridge + 4.56, Math.PI);
  label("Учебное крыло", side * 28.44, 12.62, northBridge, side * quarterTurn);
  label(third.title, side * 27.56, 12.62, northBridge, -side * quarterTurn);
  for (const gallery of houseGalleries) {
    if (gallery.via.side === side) {
      label(
        gallery.bridge,
        side * (bridgeStart - 0.48),
        12.66,
        gallery.via.z,
        -side * quarterTurn,
      );
      label(
        gallery.via.title,
        side * (bridgeStart + 0.52),
        12.66,
        gallery.via.z,
        side * quarterTurn,
      );
    }
  }
  result.add(m.finish("Дубовые переходы"));
  return result;
}

function workshop(room: WingStop) {
  const furniture = new T.Group();
  furniture.name = room.title;
  furniture.position.set(room.x, room.y, room.z);
  let move: ((time: number) => void) | undefined;
  let activate: (() => void) | undefined;
  function show(eye: T.Vector3, time: number) {
    furniture.visible =
      Math.abs(eye.x - room.x) < 20 && Math.abs(eye.z - room.z) < 30;
    if (furniture.visible) {
      if (!move) {
        if (room.index === 3) {
          move = furnishAnnex(furniture, room.side);
        } else {
          const contents = furnish(furniture, room.side, room.index);
          activate = contents.activate;
          move = contents;
        }
      }
      move(time);
    }
  }
  return { furniture, show, activate: () => activate?.() };
}

export function createWings(paints: Paints) {
  const root = new T.Group();
  const galleries = skyGalleries(paints, arcade);
  root.add(galleries.root);
  const workshops = wingStops.map(workshop);
  const wings = sides.map((side) => {
    const walls = outerWalls(paints, side);
    const inside = indoors(paints, side);
    root.add(walls, inside);
    for (const room of wingStops) {
      if (room.side === side) {
        inside.add(workshops[room.id].furniture);
      }
    }
    return { side, walls, inside };
  });
  function show(
    eye: T.Vector3,
    time: number,
    exterior: boolean,
    atSchool: boolean,
    quarters?: Quarters,
  ) {
    galleries.root.visible =
      exterior ||
      ((atSchool || !!quarters?.door?.gallery) && Math.abs(eye.x) > 24);
    if (galleries.root.visible) {
      galleries.show(eye, time, quarters);
    }
    for (const { side, walls, inside } of wings) {
      const alongGallery = eye.z < -3 && eye.z > -85 && eye.x * side > 4;
      const atLanding = atSchool && eye.z < -59 && eye.x * side > -10;
      inside.visible = eye.y < 18 && (alongGallery || atLanding);
      walls.visible = exterior || inside.visible;
      if (inside.visible) {
        for (const room of wingStops) {
          if (room.side === side) {
            workshops[room.id].show(eye, time);
          }
        }
      }
    }
  }
  function activate(room: WingStop) {
    workshops[room.id].activate();
  }
  return { root, show, activate };
}
