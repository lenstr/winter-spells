export const lodgeBoundary: Record<string, [string, string][]> = {
  "land.ts": [
    [
      "  if (nearGoal(x, z))",
      "  if (globalThis.localBuildings) return (Math.abs(x)<11.6 && z>1 && z<16.8) || z>22 || Math.abs(x)>48;\n",
    ],
    [
      "  if (z > southMeadow) {\n    if (atStationWall",
      "  if (globalThis.localBuildings && z>southMeadow) return true;\n",
    ],
    [
      "  if (!canWalkMill(x, z))",
      "  if (globalThis.localBuildings && outsideCastle(ax,z)) return true;\n",
    ],
  ],
  "estate/buildings.ts": [
    ["      lodgeDoor(set);", "      if(!globalThis.shopPart) "],
    ["  cabin.add(harvest);", '  harvest.name = "pumpkins";\n'],
    ["  cabin.add(holiday);", '  holiday.name = "garlands";\n'],
    ["  porch(set, random);", '  globalThis.shopPart?.("cabin",set);\n'],
    ["  set.bake(cabin);", '  globalThis.shopPart?.("porch",set);\n'],
  ],
  "estate/mill.ts": [
    ["      lodgeDoor(set);", "      if(!globalThis.shopPart) "],
    ["  groundFloor(set);", '  globalThis.shopPart?.("millRoof",set);\n'],
    ["  set.bake(mill);", '  globalThis.shopPart?.("millTower",set);\n'],
    [
      "  const grind = millworks(room);",
      '  rotor.name="sails";\n  room.name="millworks";\n',
    ],
  ],
  "estate/millworks.ts": [
    [
      "  const turn = transmission(room, set, runner);",
      '  globalThis.shopPart?.("quern",set);\n  runner.name="runner";\n',
    ],
    [
      "  const drift = flourDust(room);",
      '  globalThis.shopPart?.("frame",set);\n',
    ],
    ["  stores(set);", '  globalThis.shopPart?.("hopper",set);\n'],
    ["  const x = 2.34;", '  globalThis.shopPart?.("sacks",set);\n'],
    ["  set.bake(room);", '  globalThis.shopPart?.("grain",set);\n'],
    ["  room.add(drive);", '  drive.name="drive";\n'],
    ["    room.add(wheel);", '    wheel.name="gear";\n'],
  ],
  "estate/apothecary.ts": [
    [
      "  const hearthstone = masonry",
      '  globalThis.shopPart?.("planks",set);\n',
    ],
    [
      "    set.put(block, timber, sign * 3.278",
      '    globalThis.shopPart?.("chimney",set);\n',
    ],
    [
      "    workbench(set, sign * 2.372",
      '    globalThis.shopPart?.("lining",set);\n',
    ],
    [
      "    set.frame.makeRotationY((-sign * Math.PI) / 2);",
      '    globalThis.shopPart?.("back"+sign,set);\n',
    ],
    [
      "    interiorWindow(set, sign * 1.373",
      '    globalThis.shopPart?.("side"+sign,set);\n',
    ],
    [
      "    set.frame.identity();\n  }\n  rafters",
      '    globalThis.shopPart?.("lining",set);\n',
    ],
    [
      "  set.bake(room);\n  room.add(wovenRug());",
      '  globalThis.shopPart?.("lining",set);\n',
    ],
  ],
  "estate/hearth.ts": [
    [
      "  set.bake(room);\n  const brew",
      '  globalThis.shopPart?.("cauldron",set);\n',
    ],
  ],
  "brewing.ts": [["function vial(id: number)", "export "]],
};
