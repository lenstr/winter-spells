// Capture the source artwork before the Web version joins gameplay objects
// into render batches. File paths and sentinels are checked by bake.ts.
export const railBoundary: Record<string, [string, string][]> = {
  "rail/villages.ts": [
    ["function station(root:", "export "],
    ["function garlands(root:", "export "],
  ],
  "estate/viaduct.ts": [
    ["function arcade(root:", "export "],
    ["function carriage(engine:", "export "],
    ["function watchtower(set:", "export "],
    ["function tunnel(set:", "export "],
    ["    if (towerHeight) {", '    globalThis.railPart?.("pier",set);\n'],
    [
      "      watchtower(set, 0, towerHeight);",
      "      if(!globalThis.railPart) ",
    ],
    [
      "      set.put(plane, shade, 0, -0.02, -towerOffset",
      "      if(!globalThis.railPart) ",
    ],
    [
      "  }\n  tunnel(set, -1);",
      '    globalThis.railPart?.("span_"+(viaductPiers[i].station-span/2),set);\n',
    ],
  ],
  "rail/platform.ts": [
    ["function slidingDoor(root:", "export "],
    ["function pavilion(parent:", "export "],
    ["function staircase(parent:", "export "],
    ["function landing(parent:", "export "],
    ["function deck(parent:", "export "],
    ["function canopy(parent:", "export "],
    ["function clock(parent:", "export "],
    ["function beacons(parent:", "export "],
    ["function bench(parent:", "export "],
    ["    bench(parent, x);", "    if(!globalThis.railPart) "],
    ["    cylinder(support, enamel,", '    support.name="canopy_post";\n'],
    ["  bake(stops);", "  if(!globalThis.railPart) "],
    [
      "  staircase(fixed);",
      "  if (globalThis.railPart) return { root: post };\n",
    ],
  ],
  "rail/coach.ts": [
    ["function drapery()", "export "],
    ["function cabin(", "export "],
    ["function vestibule(", "export "],
    ["function partition(", "export "],
    ["    sofa(room, p, cover, sign);", "    if(!globalThis.railPart) "],
    ["  tea(room, p);", "  if(!globalThis.railPart) "],
    ["    partition(interior, p, x);", "    if(!globalThis.railPart) "],
    ["    cabin(interior, p, folds, i);", "    if(!globalThis.railPart) "],
    ["  vestibule(interior, p, folds);", "  if(!globalThis.railPart) "],
  ],
};
