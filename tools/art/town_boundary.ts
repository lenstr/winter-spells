export const townBoundary: Record<string, [string, string][]> = {
  "rail/villageHouses.ts": [
    ["  const sea = p.sea;", "  root.name = 'house_' + index;\n"],
    [
      "  const h = 5.9 +",
      "  street.name = 'high_' + index + '_' + (roadSide + 1);\n",
    ],
    ["  trunk.scale.setScalar(size);", "  trunk.name='apple';\n"],
    ["    light.rotation.y = z < -47", "    light.name='boulevard';\n"],
    [
      "      cylinder(root, p.stone, x, 0.41, z",
      "      globalThis.startLamp?.(root, x, z);\n",
    ],
    [
      "    }\n  }\n}\n\n// Houses beyond",
      "      globalThis.finishLamp?.(root);\n",
    ],
  ],
};
