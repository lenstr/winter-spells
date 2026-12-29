export const countryBoundary: Record<string, [string, string][]> = {
  "skyway/farms.ts": [
    ["function pack(model:", "export "],
    ["function windmill(", "export "],
    ["function pasture(parent:", "export "],
    ["function chimneySmoke(", "export "],
    ["const pastureGround =", "export "],
    ["const snow =", "export "],
    ["const tiles =", "export "],
  ],
  "skyway/gardens.ts": [
    ["function gardenGate(", "export "],
    ["function orchard(", "export "],
    ["function groundCover(", "export "],
  ],
  "skyway/harvest.ts": [
    ["  block(field, soil,", "  globalThis.separateBales?.(field);\n"],
  ],
  "skyway/herd.ts": [
    ["  function instances(", "  globalThis.livestock?.(animals);\n"],
  ],
  "skyway/landscape.ts": [
    ["function* valleyTile(", "export "],
    ["function fieldMaterial()", "export "],
    ["function riverMesh()", "export "],
    ["  const groves = woods.map", "  globalThis.canopyMap?.(woods,field);\n"],
    ["  ground.onBeforeCompile =", "  ground.userData.detail=detail;\n"],
  ],
  "skyway/trail.ts": [
    ["function trailPalette(", "export "],
    ["function section(root:", "export "],
    ["      row = [end];", "      globalThis.roadRibbon?.(root,row,bridge);\n"],
    [
      "  }\n  for (const { x, y, z } of passLights)",
      "    globalThis.signpost?.(root,sign);\n",
    ],
    ["    }\n  }\n  bake(root);", "      globalThis.passLamp?.(root,x,y,z);\n"],
    [
      "        lantern(root, lights, x, top, z);",
      "        if(!globalThis.bridgeLamp?.(x,top,z)) ",
    ],
    ["function lantern(\n", "export "],
  ],
};
