import * as T from "three";
import { masonry } from "../art";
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

function gravel() {
  const random = rng(7310);
  const sheet = document.createElement("canvas");
  sheet.width = 400;
  sheet.height = 320;
  const brush = sheet.getContext("2d")!;
  brush.fillStyle = "#8a6961";
  brush.fillRect(0, 0, 400, 320);
  const shades = [
    "#ce9e86",
    "#edc8a9",
    "#debd97",
    "#e6be9e",
    "#dbad8c",
    "#d0a589",
  ];
  for (let row = 0; row < 20; row++) {
    const y = row * 16;
    for (let col = -1; col < 16; col++) {
      const x = (col + (row % 2) * 0.5) * 25;
      brush.fillStyle = shades[Math.floor(random() * shades.length)];
      brush.beginPath();
      brush.roundRect(x + 0.55, y + 0.35, 23.95, 15.2, 2 + random() * 3);
      brush.fill();
      brush.fillStyle = "#fff7d362";
      brush.fillRect(x + 4, y + 0.7, 16, 1.3);
      brush.fillStyle = "#40223442";
      brush.fillRect(x + 4, y + 13, 17, 1.8);
    }
  }
  return sheet;
}

// Draw a single mask so the paths merge at crossings and meet the plaza
// without layers of overlapping geometry. Canvas coordinates are metres.
export function avenuePaving() {
  const texture = painting(2240, 1920, (pen) => {
    pen.scale(20, 20);
    pen.translate(56, 76);
    const stone = pen.createPattern(gravel(), "repeat")!;
    stone.setTransform(new DOMMatrix().scale(1 / 33));
    const trail = new Path2D();
    trail.moveTo(0, -16);
    trail.bezierCurveTo(0.8, -22, 3.55, -23, 3.55, -29);
    trail.bezierCurveTo(3.55, -36, 2, -40, 2, -47);
    trail.bezierCurveTo(2, -52, 0, -53, 0, -60);
    trail.lineTo(0, -69);
    trail.moveTo(-37, -47);
    trail.lineTo(37, -47);
    for (const side of [-1, 1]) {
      trail.moveTo(side * 16, -0.48);
      trail.bezierCurveTo(side * 24, -0.48, side * 27, -3, side * 37, -3);
      trail.lineTo(side * 37, -47);
    }
    pen.lineCap = "round";
    pen.lineJoin = "round";
    function band(width: number, colour: string | CanvasPattern) {
      pen.lineWidth = width;
      pen.strokeStyle = colour;
      pen.stroke(trail);
    }
    band(5.3, "#866357");
    band(5.18, "#ffe7b0");
    band(4.95, "#a05945");
    pen.setLineDash([0.68, 0.06]);
    band(4.94, "#d59361");
    pen.setLineDash([]);
    band(4.37, "#87463b");
    band(4.19, "#ffe8b5");
    band(4.02, stone);
    // Inlaid flower motifs mark the termini and the turns.
    for (const [x, z] of [
      [-37, -3],
      [37, -3],
      [-37, -47],
      [37, -47],
      [2, -47],
      [0, -69],
    ]) {
      pen.save();
      pen.translate(x, z);
      for (const [i, colour] of [
        "#8b4e48",
        "#ffe3a3",
        "#a74d3e",
        "#823c36",
      ].entries()) {
        pen.fillStyle = colour;
        pen.beginPath();
        pen.arc(0, 0, [2.96, 2.88, 2.74, 2.16][i], 0, turn);
        pen.fill();
      }
      for (let petal = 0; petal < 12; petal++) {
        pen.fillStyle = "#fce8a8";
        pen.beginPath();
        pen.ellipse(0, 1.19, 0.175, 0.84, 0, 0, turn);
        pen.fill();
        pen.fillRect(-0.11, 2.34, 0.22, 0.22);
        pen.rotate(turn / 12);
      }
      pen.restore();
    }
    pen.globalCompositeOperation = "source-atop";
    const random = rng(64);
    for (let i = 0; i < 35000; i++) {
      pen.fillStyle = i % 2 ? "#ffffcc72" : "#44262a46";
      pen.fillRect(112 * random() - 56, 96 * random() - 76, 0.1, 0.07);
    }
  });
  return new T.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.5,
    bumpMap: texture,
    bumpScale: 0.105,
    roughness: 0.8,
  });
}

export function* paving(sea: boolean) {
  const rand = rng(7543);
  const texture = yield* stagedPainting(1536, 1536, function* (pen) {
    pen.fillStyle = sea ? "#3b4662" : "#705058";
    pen.fillRect(0, 0, 1536, 1536);
    const stones = sea
      ? ["#91abbc", "#9db9ca", "#7899b3", "#b2c2d7"]
      : ["#e2b69a", "#e9ccb0", "#cc9f86", "#e0b598"];
    for (let j = 0; j < 68; j++) {
      const y = (j * 1536) / 68;
      for (let i = -1; i < 40; i++) {
        const x = (i + (j % 2) / 2) * 38.4;
        pen.fillStyle = stones[Math.floor(rand() * stones.length)];
        pen.beginPath();
        pen.roundRect(x + 0.78, y + 0.65, 37, 21.13, 3 + rand() * 2);
        pen.fill();
        pen.fillStyle = "#ffffdf61";
        pen.fillRect(x + 4, y + 1, 30, 1.42);
        pen.fillStyle = "#44336152";
        pen.fillRect(x + 5, y + 20, 29, 1.68);
      }
    }
    pen.translate(768, 768);
    pen.scale(768 / 18, 768 / 18);
    pen.fillStyle = sea ? "#16435ab0" : "#82224485";
    for (let i = 0; i < 4; i++) {
      pen.fillRect(-1.72, 5.6, 3.44, 12.4);
      pen.fillStyle = sea ? "#17415cad" : "#82224487";
      for (const side of [-1, 1]) {
        pen.fillRect(side * 1.93 - 0.1, 5.6, 0.2, 12.4);
      }
      pen.rotate(turn / 4);
    }
    pen.fillStyle = sea ? "#173163dc" : "#923735dc";
    pen.strokeStyle = "#ffdc8c";
    for (const radius of [6.25, 6.06, 5.52, 3.87, 3.65]) {
      pen.beginPath();
      pen.arc(0, 0, radius, 0, turn);
      pen.lineWidth = radius === 6.06 ? 0.12 : 0.055;
      if (radius === 6.25 || radius === 3.65) {
        pen.fill();
      }
      pen.stroke();
    }
    for (let i = 0; i < 32; i++) {
      pen.fillStyle = i % 4 === 0 ? "#ffe396" : "#e7b875";
      pen.beginPath();
      pen.moveTo(0, i % 4 === 0 ? 5.91 : 5.38);
      pen.lineTo(0.29, 4.5);
      pen.lineTo(0, 3.91);
      pen.lineTo(-0.29, 4.5);
      pen.fill();
      pen.rotate(turn / 32);
    }
    pen.lineWidth = 0.19;
    pen.strokeRect(-16.73, -16.73, 33.46, 33.46);
    pen.resetTransform();
    // Keep the antialiased paving and its first layer of grain together.
    // A canvas flush between stone rows can change their edge coverage.
    for (let i = 0; i < 67000; i++) {
      if (i > 0 && i % 8000 === 0) {
        yield;
      }
      pen.fillStyle = rand() < 0.5 ? "#fff0c52d" : "#34273d24";
      pen.fillRect(
        rand() * 1536,
        rand() * 1536,
        rand() * 3 + 1,
        rand() * 2.2 + 1,
      );
    }
  });
  return new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.12,
    roughness: 0.72,
  });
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
