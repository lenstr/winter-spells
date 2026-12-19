import * as T from "three";
import { masonry } from "../art";
import { startPainting } from "../painting";
import { paintStreet, streetSize, type Street } from "./streetPaint";
import type { Season } from "../calendar";
import {
  lit,
  painting,
  stagedPainting,
  radial,
  rng,
  surface,
  turn,
} from "../rooms/workshop";

// Both stations use exactly the same masonry. Make its UV transform once,
// before the shared stone image is first uploaded by the castle.
const villageStone = masonry(1.4, 1.1, 0xdbcac6);

// Twelve metres of meadow repeat beneath the village. Keep the texture
// neutral so that the season can tint it without re-painting the town.
export function hillside() {
  const random = rng(4651);
  const grass = painting(512, 512, (pen) => {
    pen.fillStyle = "#ecebe5";
    pen.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1300; i++) {
      const x = 512 * random(),
        y = 512 * random();
      const r = 3 + random() * 17;
      pen.fillStyle = i % 2 ? "#fffefa33" : "#584b4e14";
      pen.beginPath();
      pen.ellipse(x, y, r, 0.55 * r, random() * turn, 0, turn);
      pen.fill();
    }
    for (let i = 0; i < 15500; i++) {
      const x = random() * 512,
        y = random() * 512;
      pen.strokeStyle = i % 2 ? "#fffde696" : "#302e412f";
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + random() * 4 - 2, y + 1 + random() * 3);
      pen.stroke();
    }
  });
  grass.repeat.set(30, 30);
  return grass;
}

const plazaStone = { bumpScale: 0.12, roughness: 0.72 };
const streetSurface = {
  market: plazaStone,
  port: plazaStone,
  avenue: { bumpScale: 0.105, roughness: 0.8, alphaTest: 0.5 },
  quay: { bumpScale: 0.09, roughness: 0.78 },
};

// Paint in parallel with construction. Create the material when its panel
// is placed, preserving draw order at shared edges. Neither map is needed
// until the entire town is ready for its first upload.
export function prepareStreet(street: Street) {
  const job = startPainting(street);
  let surface: T.MeshStandardMaterial | undefined;

  function material() {
    return (surface ??= new T.MeshStandardMaterial(streetSurface[street]));
  }

  function* texture() {
    const [width, height] = streetSize[street];
    const image = job?.image;
    if (!image) {
      job?.dispose();
      return yield* stagedPainting(width, height, (pen) =>
        paintStreet(pen, street),
      );
    }
    try {
      return painting(width, height, (pen) => pen.drawImage(image, 0, 0));
    } finally {
      job?.dispose();
    }
  }

  function* finish() {
    // At most a few spare frames for another view using the same queue.
    // On instant arrival the generator runs through them synchronously.
    for (let frame = 0; frame < 5 && job?.pending; frame++) {
      yield;
    }
    const map = yield* texture();
    const stone = material();
    stone.map = map;
    stone.bumpMap = map;
  }

  return { material, finish };
}

export function paintVillage(
  sea: boolean,
  pavingStone: T.MeshStandardMaterial,
) {
  const roofTile = painting(256, 256, (pen) => {
    pen.fillStyle = "#ac9599";
    pen.fillRect(0, 0, 256, 256);
    for (let j = -1; j < 12; j++) {
      for (let i = -1; i < 10; i++) {
        const x = (i + (j % 2) / 2) * 25.6;
        pen.beginPath();
        pen.roundRect(x, j * 22, 25.6, 29, [0, 0, 10, 10]);
        pen.fillStyle = (i + j) % 3 === 1 ? "#c5b8b2" : "#efe0d7";
        pen.fill();
        pen.lineWidth = 2;
        pen.strokeStyle = "#5933539e";
        pen.stroke();
      }
    }
  });
  roofTile.repeat.set(1.7, 2.1);
  const tiles = (
    sea ? [0x155368, 0x337191, 0x2d4376] : [0xad2f37, 0x913552, 0xa54a28]
  ).map(
    (color) =>
      new T.MeshStandardMaterial({
        map: roofTile,
        bumpMap: roofTile,
        bumpScale: 0.18,
        color,
      }),
  );
  const walls = (
    sea
      ? [0x73c1c6, 0xd78f66, 0xe8c999, 0x93aee5]
      : [0xffcd86, 0xf6d8b8, 0xe58a70, 0xe8af69]
  ).map((color) => surface(color));
  const leaves = surface(0xb55219);
  const blossoms = surface(0xff6564);
  const lawn = surface(0x9faf56);
  const light = lit(0xffbe55, 2.6);
  const flowerMonth: Record<Season, number> = {
    winter: 0xf2faff,
    spring: 0xffaeec,
    summer: 0xff426d,
    autumn: 0xff7946,
  };
  const canopy: Record<Season, number> = {
    winter: 0xcad8ec,
    spring: 0x84b941,
    summer: 0x388339,
    autumn: 0xcb5a17,
  };
  const meadow: Record<Season, number> = {
    winter: 0xe9efff,
    spring: 0x8ebe69,
    summer: 0x62964c,
    autumn: 0xb99144,
  };
  function season(value: Season) {
    blossoms.color.setHex(flowerMonth[value]);
    leaves.color.setHex(canopy[value]);
    lawn.color.setHex(meadow[value]);
    pavingStone.emissive.setHex(value === "winter" ? 0x424966 : 0x0d0911);
    tiles.forEach((tile) =>
      tile.emissive.setHex(value === "winter" ? 0x8597af : 0),
    );
  }
  return {
    sea,
    tiles,
    walls,
    lawn,
    light,
    leaves,
    blossoms,
    pavingStone,
    season,
    iron: surface(sea ? 0x173244 : 0x4b2330, 0.16),
    pine: surface(0x1b584e),
    stone: villageStone.clone(),
    wood: surface(0x884325),
    pale: surface(0xffe6c6),
    berry: surface(0xaf2642),
    brass: surface(0xffb54d, 0.45, 0.31),
    lamp: lit(0xffdb8a, 3.75),
    azure: lit(0x5beaff, 1.47),
    halo: radial(0xffb542, 0.62),
    shadow: radial(0x301f35, 0.65, true),
    slate: surface(0x273c6e),
  };
}
export type Paint = ReturnType<typeof paintVillage>;
