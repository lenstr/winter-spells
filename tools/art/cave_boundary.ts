// Split glow clusters, doors and openings before draw-call aggregation.
export const caveBoundary: Record<string, [string, string][]> = {
  "friendship/cavern.ts": [
    [
      "  const shade = new T.MeshBasicMaterial",
      "  globalThis.grotto?.posts(layout);\n",
    ],
    [
      "  const lining = new T.MeshStandardMaterial",
      "  slate.userData.mirror='slate';\n  ore.userData.mirror='coral';\n",
    ],
    [
      "    const sign = down ? -1 : 1;",
      "    globalThis.grotto?.begin(layout);\n",
    ],
    [
      "    halo(x, y + 0.74 * h * sign,",
      "    globalThis.grotto?.column(layout,x,y,z,colour,h*0.74*sign);\n",
    ],
    ["  layout.bake(root);", "  globalThis.grotto?.begin(layout);\n"],
  ],
  "friendship/beasts.ts": [
    [
      "  const { root, mesh } = creature(rig, 3.54);",
      "  labelJoints({body,jaw,tail,fluke,fins});\n",
    ],
    [
      "  const { root } = creature(rig, 1.57);",
      "  labelJoints({body,legs,claws,eyes});\n",
    ],
    [
      "  update(0, 0, 0);\n  return { root, update };\n}\n\nconst carapaces",
      "  if (!globalThis.labelJoints) ",
    ],
    [
      "\n  update(0, 0, 0);\n  return { root, update };\n}",
      "\n  if (!globalThis.labelJoints)",
    ],
  ],
};
