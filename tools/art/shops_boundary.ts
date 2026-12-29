export const shopsBoundary: Record<string, [string, string][]> = {
  "rail/market.ts": [
    [
      "  for (let row = 0; row < 3; row++)",
      "  globalThis.separateStalls?.();\n",
    ],
    [
      "  }\n  gateway(fixed, p, label);",
      "    globalThis.festoonRow?.((stalls[row * 2].z + stalls[row * 2 + 1].z) / 2);\n",
    ],
  ],
  "rail/balloons.ts": [
    [
      "  }\n  const rand = rng(795);",
      "    globalThis.separatePole?.(fixed,x,z);\n",
    ],
    ["  bake(fixed);", "  globalThis.separateTreeLine?.(fixed);\n"],
  ],
  "rail/cottages.ts": [
    ["function storefront(root:", "export "],
    [
      "  shopfront(shell, p, tea);",
      "  globalThis.splitShop?.(shell,'upper');\n",
    ],
    [
      "  const animate = furnish(shell,",
      "  globalThis.splitShop?.(shell,'front');\n",
    ],
  ],
  "rail/cottageInterior.ts": [
    [
      "  block(room, p.wood, 0, 0.49, -4.95",
      "  globalThis.splitShop?.(room,'lining');\n",
    ],
    ["  // The keeper stands", "  globalThis.splitShop?.(room,'counter');\n"],
    ["    cylinder(table, p.wood, 0, 0.39", "    table.name='table';\n"],
    [
      "      block(seat, p.wood, 0, 0.27",
      "      seat.name=end<0?'stool_back':'stool_front';\n",
    ],
    ["    shelf.rotation.y = (-side", "    shelf.name='shelf';\n"],
    ["    curveLight(sconce, p);", "    sconce.name='sconce';\n"],
    ["  ball(pot, p.pale, 0, 0.266", "  pot.name='pot';\n"],
    [
      "  cup(room, p, -0.44, 1.056, -4.93);",
      `
      const atCounter = group(room, -0.44, 1.056, -4.93);
      atCounter.name = "cup";
      cup(atCounter, p, 0, 0, 0);
      if (!globalThis.splitShop)
    `,
    ],
    ["  cylinder(cake, p.brass, 0, 0.062", "  cake.name='cake';\n"],
    ["  rack.rotation.y = (-side", "  rack.name='rack';\n"],
  ],
  "harbour/cruise-wake.ts": [["function dolphin(root:", "export "]],
  "harbour/quay.ts": [
    ["function rearWindows(root:", "export "],
    ["function* promenade(fixed:", "export "],
    [
      "  rearWindows(fixed, p);",
      '  globalThis.quaySplit?.("ground",fixed);\n  if(!globalThis.quaySplit) ',
    ],
    [
      "  for (const { x, z } of harbourLights)",
      '  globalThis.quaySplit?.("benches",fixed);\n',
    ],
    [
      "  // The western promenade",
      '  globalThis.quaySplit?.("lights",fixed);\n',
    ],
    ["  pier(fixed, p, -10", '  globalThis.quaySplit?.("chains",fixed);\n'],
    ["  pier(fixed, p, 13", '  globalThis.quaySplit?.("bridge",fixed);\n'],
    [
      "  const { x, z } = beaconFoot;",
      '  globalThis.quaySplit?.("pier",fixed);\n',
    ],
  ],
  "harbour/quayFestival.ts": [
    ["  bake(glow);", "  globalThis.reefMotes?.(glow);\n"],
  ],
};
