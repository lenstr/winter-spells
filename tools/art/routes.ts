import { pathways, floorHeight, canSummon } from "ref/land";
import { subjects, playRoom } from "ref/academic/plan";
import { wingDestinations } from "ref/castle/wingPlan";

declare function saveBlocks(data: string[]): Promise<string[]>;
declare function savePack(name: string, value: object): Promise<void>;
declare function saveData(name: string, value: string): Promise<void>;

// Obstacles are supplied by editable scene instances.
const paths = pathways([]);
const labels = [""];

function features(x: number, z: number) {
  // In the school, paths are supplied by Godot floor and obstacle nodes.
  // Exclude the whole patch here, including the old narrow southern gate.
  if ((z <= 19.65 && Math.abs(x) < 36.99) || (z < -32 && Math.abs(x) < 73.0)) {
    return { flags: 0, zone: 0, height: 0 };
  }
  const walk = paths.free(x, z);
  const lens = paths.free(x, z, 0.07, 1.65);
  const flags = Number(walk) + Number(lens) * 2 + Number(canSummon(x, z)) * 4;
  return { flags, zone: 0, height: floorHeight(x, z) };
}

async function grid(
  west: number,
  north: number,
  east: number,
  south: number,
  scale: number,
) {
  const width = (east - west) * scale + 1;
  const rows = (south - north) * scale + 1;
  const surface = new Uint8Array(width * rows * 4);
  const heights = new DataView(surface.buffer);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < width; x++) {
      const px = west + x / scale;
      const pz = north + y / scale;
      const tile = features(px, pz);
      const offset = (y * width + x) * 4;
      surface[offset] = tile.flags;
      surface[offset + 1] = tile.zone;
      heights.setInt16(offset + 2, Math.round(tile.height * 1024), true);
    }
  }
  const [data] = await saveBlocks([surface.toBase64()]);
  return { west, north, east, south, scale, width, data };
}

/** Tall halls behind the reading room. They only exist in this edition. */
const halls = [
  {
    title: "Странствующие лестницы",
    teacher: "За Большим залом",
    side: -1,
    floor: 1,
    icon: "ascend",
    action: "Лестницы меняются",
  },
  {
    title: "Часовая галерея",
    teacher: "За Большим залом",
    side: 1,
    floor: 1,
    icon: "hourglass",
    action: "Мосты-стрелки",
  },
  {
    title: "Зал гобеленов",
    teacher: "За Часовой галереей",
    side: 1,
    floor: 1,
    icon: "stars",
    action: "Тихий лабиринт",
  },
];

export async function pathsToSchool() {
  Object.assign(globalThis, { localBuildings: true });
  const tiles = [
    await grid(-58, -104, 58, 25, 8),
    await grid(-70, -53, 70, 72, 5),
    await grid(-112, 70, 112, 337, 3),
  ];
  const solids = [];
  for (let y = -208; y <= 674; y++) {
    let run = null;
    for (let x = -224; x <= 225; x++) {
      const tile = features(x / 2, y / 2);
      let blocked = !(tile.flags & 1);
      if (!blocked) {
        for (const [dx, dz] of [
          [0.08, 0],
          [-0.08, 0],
          [0, 0.08],
          [0, -0.08],
        ]) {
          if (!(features(x / 2 + dx, y / 2 + dz).flags & 1)) {
            blocked = true;
            break;
          }
        }
      }
      if (run === null && blocked) {
        run = x;
      }
      if (run !== null && (!blocked || x === 225)) {
        solids.push([run, y, x - run]);
        run = null;
      }
    }
  }
  delete globalThis.localBuildings;
  await savePack("paths", { tiles, labels, solids });
  const places = [
    ...[...subjects, playRoom].map(
      ({ title, teacher, side, index, floor }) => ({
        title,
        teacher,
        side,
        index,
        floor,
      }),
    ),
    ...wingDestinations.map(({ id, title, side, index, floor, icon, action }) => {
      // These workshops traded wings when the northern courts opened.
      const wing = [2, 5, 6, 7].includes(id) ? -side : side;
      return {
        id,
        title,
        teacher: wing < 0 ? "Западное крыло" : "Восточное крыло",
        side: wing,
        index,
        floor,
        icon,
        action,
      };
    }),
    ...halls,
  ];
  await saveData("campus.json", JSON.stringify({ places }, null, 2) + "\n");
}
