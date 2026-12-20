import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  gold,
  lamp,
  paint,
  randomSequence,
  rod,
  standard,
  timber,
} from "../art";
import { pier } from "../land";

function cedar(tone: number) {
  const rand = randomSequence(tone);
  const wood = standard(tone, 0.81);
  wood.map = paint(256, (ctx) => {
    ctx.fillStyle = "#f3ceac";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const origin = rand() * 278 - 11;
      const weight = rand() * 4;
      ctx.beginPath();
      for (let y = 0; y <= 256; y += 4) {
        const knot = Math.exp(
          -((y - 77) ** 2 / 121 + (origin - 92) ** 2 / 2600),
        );
        const grain =
          3 * Math.sin(origin * 0.09 + y * 0.061) + 2 * Math.cos(y * 0.107);
        ctx.lineTo(origin + grain + knot * 23, y);
      }
      ctx.strokeStyle = i % 2 ? "#3d1c192c" : "#ffda8f45";
      ctx.lineWidth = 0.8 + weight;
      ctx.stroke();
    }
  });
  return wood;
}

// The landing stage follows the same footprint as the dry area in land.ts.
// Low capped mooring posts leave all four sides open for swimming.
export function landingStage() {
  const root = new T.Group();
  root.name = "Пристань Тима";
  const set = new Scenery();
  const rand = randomSequence(3251);
  const shades = [0xbf885a, 0xd39865, 0xac7352].map(cedar);
  const boards = 29;
  const length = pier.east - pier.west;
  const width = pier.south - pier.north;
  const spacing = length / boards;
  const center = (pier.south + pier.north) / 2;
  for (let i = 0; i < boards; i++) {
    const x = pier.west + (i + 0.5) * spacing;
    const wood = shades[Math.floor(rand() * shades.length)];
    set.put(
      block,
      wood,
      x,
      -0.032,
      center,
      spacing - 0.01,
      0.12,
      width + rand() * 0.066,
    );
    for (const z of [pier.north + 0.18, pier.south - 0.18]) {
      set.put(rod, bronze, x, 0.029, z, 0.024, 0.006, 0.024);
    }
  }
  for (const z of [pier.north, pier.south]) {
    set.put(
      block,
      timber,
      pier.west + length / 2,
      -0.101,
      z,
      length,
      0.18,
      0.095,
    );
    for (let i = 0; i < 4; i++) {
      const x = pier.east - 0.18 - i * 2.83;
      const high = i === 0 || i === 3;
      const y = high ? 0.48 : 0.19;
      set.put(rod, timber, x, y * 0.5 - 0.2, z, 0.129, y + 0.4, 0.129);
      set.put(rod, bronze, x, y, z, 0.144, 0.093, 0.144);
      set.put(rod, gold, x, y - 0.09, z, 0.137, 0.021, 0.137);
      if (high) {
        set.bulb(rod, lamp, x, y + 0.095, z, 0.108, 0.105, 0.108);
        set.put(rod, bronze, x, y + 0.163, z, 0.14, 0.04, 0.14);
      }
    }
  }
  set.bake(root);
  return root;
}
