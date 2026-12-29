export const residenceBoundary: Record<string, [string, string][]> = {
  "castle/college.ts": [
    ["  residences(d);", '  globalThis.cutCourt?.("library",d.m);\n'],
    [
      "  }\n}\n\nfunction corridor(",
      '    globalThis.cutCourt?.("facade_"+door.house.id,m);\n',
    ],
    [
      "  for (const room of subjects) {",
      '  globalThis.cutCourt?.("academicSpine",m);\n',
    ],
    [
      "    m.local(side * 17, 0, z, bearing",
      '    globalThis.cutCourt?.("academicSpine",m);\n',
    ],
    [
      "  }\n  m.local(0, 0, northDoor - 48,",
      '    globalThis.cutCourt?.("classFacade"+index,m);\n',
    ],
  ],
  "bedchambers.ts": [
    ["function room(house: House)", "export "],
    [
      "    set.put(block, timber, x, 0.411, base",
      '    globalThis.roomSection?.("shell",set);\n',
    ],
    [
      "    root.add(contact);\n  }\n\n  const canopy",
      '    globalThis.roomSection?.("bed"+x,set);\n',
    ],
    [
      "  set.frame.identity();\n  const contact",
      '  globalThis.roomSection?.("cabinet",set);\n',
    ],
  ],
  "commonRoom.ts": [
    ["  room.scale.x = side;", '  room.name = "stair";\n'],
    ["  chair.rotation.y = angle;", '  chair.name = "seat";\n'],
    ["  bake(room);\n  const update", "  globalThis.furnishings?.(room);\n"],
    ["  bake(structure);", '  structure.name = "hearth";\n'],
    ["  hearth.add(flames, points, halo);", '  hearth.name = "embers";\n'],
  ],
  "lounges/grove.ts": [
    ["  bake(room);\n  const fire", "  globalThis.furnishings?.(room);\n"],
    ["  root.add(swarm);", '  swarm.name = "swarm";\n'],
  ],
  "lounges/star.ts": [
    ["  bake(room);\n  const fire", "  globalThis.furnishings?.(room);\n"],
    ["  const core = group(meteor);", '  meteor.name = "comet";\n'],
  ],
  "lounges/tide.ts": [
    ["  bake(room);\n  const burn", "  globalThis.furnishings?.(room);\n"],
    [
      "  root.add(fish, bubbles);",
      '  fish.name = "shoal";\n  bubbles.name = "bubbles";\n',
    ],
    ["  sea.add(bubbles);", '  sea.name = "voyage";\n'],
  ],
  "lounges/wing.ts": [
    ["  const left = pinions(falcon, -1);", '  falcon.name = "falcon";\n'],
  ],
};
