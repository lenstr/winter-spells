export const forestBoundary: Record<string, [string, string][]> = {
  "estate/forestPaint.ts": [
    ["    pen.stroke(lanes);", "    if (!globalThis.separateGroundShade) "],
    [
      "  for (const tree of woodlandTrees)",
      "  if (!globalThis.separateGroundShade) ",
    ],
  ],
  "estate/duelEffects.ts": [["function seal(guard", "export "]],
  "estate/forest.ts": [
    ["function arch(fixed", "export "],
    ["function ancientTree(fixed", "export "],
  ],
  "estate/forestFlora.ts": [
    [
      "    parent.add(visibleGrove(trunks));",
      "    globalThis.forestPart?.(kind,trunks,leaves,trees);\n",
    ],
    [
      "  detail.add(visibleGrove(brush)",
      "  globalThis.forestPart?.('ground',brush,thicket);\n",
    ],
  ],
  "estate/centaurs.ts": [
    ["const keepers: Keeper[]", "export "],
    ["const challengers: Keeper[]", "export "],
    ["function* inhabit(", "export "],
    [
      "  const fit = rig.seasonalGeometry();",
      "  labelJoints({body,tail,legs,chest,head,eyes,mouth,free,carrying});\n",
    ],
    [
      "  return { model, shade, update, say };",
      "  globalThis.keeperArt?.(model,outfit);\n",
    ],
  ],
  "estate/centaurRelics.ts": [
    ["  tool.add(glow);", "  labelJoints({tool,buds});\n"],
  ],
  "estate/centaurTools.ts": [
    ["  tool.add(glow);", "  labelJoints({tool,arrows});\n"],
  ],
};
