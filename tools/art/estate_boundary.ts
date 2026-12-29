export const estateBoundary: Record<string, [string, string][]> = {
  "estate/ridges.ts": [
    [
      "  const bearing = angle > Math.PI ? angle - tau : angle;",
      "  radius += 46 * T.MathUtils.smoothstep(-Math.cos(angle), 0.72, 0.93);\n",
    ],
  ],
  "estate/water.ts": [["function waveMap()", "export "]],
  "adventure.ts": [["function archway()", "export "]],
  "estate.ts": [
    ["function stoneCircle(set", "export "],
    ["function pathLights(set", "export "],
    ["function crystalGrove(set", "export "],
    [
      "  }\n  set.frame.identity();\n  const orbit",
      '    globalThis.roadPanel?.("pillar"+i,set,x,0,z,Math.atan2(-x,63-z));\n',
    ],
    [
      "  set.put(rod, moonRock, 0, -0.046, 34",
      '  globalThis.roadPanel?.("circle",set,0,0,63);\n',
    ],
    [
      "  }\n  set.frame.identity();\n}\n\nconst pathBulbs",
      '    globalThis.roadPanel?.("crystal"+x,set,x,0,z);\n',
    ],
    [
      "  }\n}\n\nfunction lights(root",
      '    globalThis.roadPanel?.("lamp",set,x,0,z);\n',
    ],
  ],
  "estate/layout.ts": [
    // The upper floors of the school reach 45 m further into the hills.
    [
      "    const edge = Math.max(Math.abs(x) - 42, -z - 105);",
      "    z = Math.min(-52.01, z + 47);\n",
    ],
    [
      "  if (x < -18 || x > 19",
      `
      if (globalThis.editablePaving) {
        return false;
      }
    `,
    ],
  ],
  "estate/meadow.ts": [
    ["function litterTexture(", "export "],
    // Keep consuming the original random stream up to the path borders,
    // then detach each flower bed from the static meadow batch.
    [
      "  for (const [x, z, height] of [...trees, ...stones, ...crystals]) {",
      '  globalThis.gardenBed?.("paving", set, 0, 0);\n',
    ],
    [
      "  }\n\n  for (let i = 0; i < 220; i++) {",
      '    globalThis.gardenBed?.("root", set, x, z, height);\n',
    ],
    [
      "  // The window box faces east.",
      '  globalThis.gardenBed?.("shore", set, 30, 42);\n',
    ],
    [
      "  set.bake(patch);\n  // Keep the valley",
      '  globalThis.gardenBed?.("cottage", set, -24, 42);\n',
    ],
    [
      "  for (const route of meadowRoads) {",
      "  if (!globalThis.editablePaving) ",
    ],
  ],
  "estate/greenery.ts": [
    [
      "    }\n    for (const z of seats) {",
      '      globalThis.cutCourt?.(x===-5.9?"holly":"extra_holly",set);\n',
    ],
    [
      "      set.frame.identity();\n    }\n  }\n  for (const side of [-1, 1]) {\n    for (let i = 0; i < 13;",
      '      globalThis.cutCourt?.("bench_"+sign+"_"+z,set);\n',
    ],
    [
      "  }\n  for (const route of roads) {",
      '    globalThis.gardenBed?.("winter", set, x, z, height);\n',
    ],
    [
      "  for (const route of roads) {",
      `
      if (globalThis.gardenBed) {
        const sample = new Scenery();
        grass(sample, rand, 0, 0);
        globalThis.gardenBed("straw", sample, 0, 0);
        sample.put(disc, snow, 0, -0.064, 0, 0.73, 0.194, 1.24);
        globalThis.gardenBed("drift", sample, 0, 0);
      } else
      `,
    ],
    [
      "  }\n  for (const batch of patches.values()) {",
      '    globalThis.gardenBed?.("lamp", set, x, z);\n',
    ],
  ],
  "estate/landscape.ts": [
    [
      "      const besideMeadow =",
      "      if (Math.abs(x) < 43 && z < -52) {\n        continue;\n      }\n",
    ],
    [
      "        pave(route, rand);",
      `
        ctx.save();
        if (globalThis.editablePaving) {
          ctx.globalAlpha = 0;
        }
      `,
    ],
    [
      "      }\n    }\n    // Both sides of the atlas seam",
      "        ctx.restore();\n",
    ],
    [
      "      pave(route, meadowRandom);",
      "      if (!globalThis.editablePaving) ",
    ],
    [
      "    if (!winter) {\n      for (let i = 0; i < 160; i++)",
      "    if (globalThis.editablePaving) return;\n",
    ],
    [
      "  nearbyTrees(\n    root,",
      "  globalThis.planting?.(broadleaf);\n  if (!globalThis.planting) ",
    ],
    ["  nearbyTrees(winter,", "  if (!globalThis.planting) "],
    [
      "  for (const [x, z, height] of broadleaf)",
      "  if (!globalThis.planting) ",
    ],
  ],
  "estate/wayfinding.ts": [
    [
      "    set.frame.identity();\n  }\n  const rand",
      '    globalThis.roadPanel?.("sign"+z,set,x,floorHeight(x,z),z);\n',
    ],
    [
      "  const rand = randomSequence(321);",
      `
      if (globalThis.editablePaving) {
        set.put(pebble, bronze, 0, 0, 0, 1);
        set.put(pebble, snow, 0, 0, 0, 1);
        return;
      }
    `,
    ],
  ],
};
