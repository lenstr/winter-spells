export const wingBoundary: Record<string, [string, string][]> = {
  "castle/wings.ts": [
    ["function roomLining(", "export "],
    ["function arcade(", "export "],
    ["function indoors(", "export "],
    [
      "    let sign = labels.get(name);",
      `
    if(globalThis.wingSigns) {
      globalThis.wingSigns(name, x, y, z, yaw, width);
      return;
    }
`,
    ],
  ],
  "castle/wingShell.ts": [
    ["function stoneFoot(", "export "],
    ["function roomWall(", "export "],
    ["function roof(", "export "],
    ["function roofedPass(", "export "],
    ["function corner(", "export "],
    // The short passage above the cellar has no room for its side windows.
    [
      "        m.local(x, 1.31, centre, -sign * quarterTurn, () =>",
      "        if (segment > 1.3) ",
    ],
  ],
  "castle/skyGalleries.ts": [
    ["function overlook(", "export "],
    ["function antechamber(", "export "],
    ["function hiddenGate(", "export "],
  ],
  "castle/furnish.ts": [
    [
      "  finish(decor.fixed);",
      `
  if(globalThis.unbatchedStudio) {
    globalThis.unbatchedStudio(decor);
  } else
`,
    ],
  ],
  "castle/annexDecor.ts": [
    [
      "  finish(decor.fixed);",
      `
  if(globalThis.unbatchedStudio) {
    globalThis.unbatchedStudio(decor);
  } else
`,
    ],
  ],
  "castle/secretStudios.ts": [
    [
      "  m.local(side * (plinth - bayCentre)",
      "  globalThis.secretBay?.(m, side);\n",
    ],
  ],
};
