// Named cuts take place before the original material batches are sealed.
// The importer only replaces geometry resources. It never writes placements.
export const boundaries: Record<string, [string, string][]> = {
  "academic/gallery.ts": [
    // Both the central arrows and the two lintels use the names passed to
    // junction. The classroom models are placed independently in academy.tscn.
    [
      "    const centre = group(room, 0, base, -d);",
      '    left = floor === "II" ? "Башня ветров" : "Чары";\n' +
        '    right = floor === "II" ? "Башня звёзд" : "Травология";\n',
    ],
    ["  for (let i = 0; i < steps; i++)", '  flight.name="stairs"+d;\n'],
    [
      "  const z = -(d + length / 2);",
      '  if (globalThis.keepAcademy && width === 4.8) {\n    room = group(room, 0, base, -d);\n    room.name = "landing" + d;\n    d = 0;\n    base = 0;\n  }\n',
    ],
    [
      "    const shell = group(corridor);",
      '    corridor.name="corridor"+start;\n',
    ],
    ["          light.scale.set(0.75", '          light.name="sconce"+s;\n'],
    ["    block(centre, vault, 0, ceiling", '    centre.name="cross"+floor;\n'],
    [
      "      hall.rotation.y = (-s * Math.PI) / 2;",
      '      hall.name="branch"+floor+"_"+s;\n',
    ],
    [
      "    block(sign, oak, 0, 0, 0, 4.28",
      '    sign.name="inscription"+floor;\n',
    ],
    ["  bake(room);\n  const dust =", "  if (!globalThis.keepAcademy) "],
  ],
  "academic/classes.ts": [
    ["    wall.rotation.y = (-s * Math.PI) / 2;", '    wall.name="window";\n'],
    ["    block(board, p.wood,", '    board.name="board"+s;\n'],
    [
      "      lamp.rotation.y = (-s * Math.PI) / 2;",
      '      lamp.name="light";\n',
    ],
    ["      panel(desk, p.shade,", '      desk.name="student"+s;\n'],
    [
      "      if (idx === 0) {\n        plant(relic",
      '      relic.name="display"+s;\n',
    ],
    ["  bake(room);\n  yield;", "  if (!globalThis.keepAcademy) "],
  ],
  "academic/workbenches.ts": [
    ["  panel(base, p.shade,", '  base.name="counter"+side;\n'],
  ],
  "hall.ts": [
    [
      "    const door = secretDoors.find",
      "    if (globalThis.cutLibrary) set.frame.identity();\n",
    ],
    [
      "      if (i === 2 || i === 10) {",
      '      globalThis.cutLibrary?.("bay"+i,set);\n',
    ],
    [
      "    }\n    clerestory(set);",
      '      globalThis.cutLibrary?.((i===2||i===10?"ladder":"desk")+i,set);\n',
    ],
    [
      "  }\n  set.frame.identity();\n  set.put(rod, indigo",
      '    globalThis.cutLibrary?.("bay"+i,set);\n',
    ],
    [
      "  set.put(rod, indigo, 0, 0.004",
      '  globalThis.cutLibrary?.("vault",set);\n',
    ],
    [
      "  for (let i = 0; i < 90; i++) {",
      '  globalThis.cutLibrary?.("medallion",set);\n',
    ],
    [
      "  for (let i = 0; i < 3; i++) {\n    const r = 3.64",
      '  globalThis.cutLibrary?.("candles",set);\n',
    ],
    [
      "  set.bake(root);\n  root.add(floor());",
      '  globalThis.cutLibrary?.("chandelier",set);\n',
    ],
  ],
  "grounds.ts": [
    ["const courtyardTrees = [", "export "],
    ["    set.put(star, gold, p, 5.7, 0.64, 0.43, 0.65, 0.3);", ""],
    [
      "  }\n  set.frame.identity();\n  decorations.frame.identity();",
      '    globalThis.cutCourt?.("gallery_"+sign+"_"+i,set);\n    globalThis.cutCourt?.("bows_"+sign+"_"+i,decorations);\n',
    ],
    [
      "  nearbyTrees(winter, backTrees);",
      '  globalThis.cutCourt?.("pine",decorations);\n',
    ],
    [
      "  }\n  const light = lightSprite(0xffb837",
      '    globalThis.cutCourt?.("bank_"+x,snowbanks);\n',
    ],
    [
      "  for (let j = 0; j < 10; j++) {\n    const a = j * 0.47",
      '  globalThis.cutCourt?.("snowman",decorations);\n',
    ],
    [
      "  for (const side of [-1, 1]) {\n    for (let j = 0; j < 24",
      '  globalThis.cutCourt?.("gifts",decorations);\n',
    ],
    [
      "      const flare = lightSprite(0xff983a",
      '      globalThis.cutCourt?.(x===-5.9?"lantern":"extra_lantern",furniture);\n',
    ],
    [
      "  set.bake(root);\n\n  // The wide",
      '  globalThis.cutCourt?.("banks",set);\n',
    ],
    [
      "  set.frame.makeRotationY(Math.PI).setPosition(0, 0, 18.86);",
      '  globalThis.cutCourt?.("south_wall",set);\n',
    ],
    ["  courtGarden(furniture);", '  globalThis.cutCourt?.("gate",set);\n'],
    [
      "  nearbyTrees(furnishings, trees);",
      '  globalThis.cutCourt?.("handrail",furniture);\n',
    ],
  ],
  "spires.ts": [
    [
      "\n}\n\n// The clock is framed",
      '\n  globalThis.cutCourt?.("spire_"+t.x,d.m);',
    ],
  ],
  "ramparts.ts": [
    [
      "  }\n}\n\n// Continue the staircase",
      '    globalThis.cutCourt?.("wall_"+side,m);\n',
    ],
  ],
  "skyline.ts": [
    [
      "  // Terminate the two occupied courtyard arcades",
      '  globalThis.cutCourt?.("belfry",set);\n',
    ],
    [
      "  }\n  set.bake(root);\n  return root;",
      '    globalThis.cutCourt?.("flank_"+side,set);\n',
    ],
    [
      "  }\n}\n\nexport function skyline()",
      '    globalThis.cutCourt?.("rotunda_"+room.x,m);\n',
    ],
    [
      "      continue;\n    }\n    set.put(\n      top,",
      '      globalThis.cutCourt?.("observatory",set);\n',
    ],
  ],
};
