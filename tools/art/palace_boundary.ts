// Pivots remain independent of batching, so a wall carries both its glass
// and its solid body when the level designer moves it.
export const palaceBoundary: Record<string, [string, string][]> = {
  "friendship/wingMagic.ts": [
    ["function gems(root:", "export "],
    ["function books(root:", "export "],
    ["function whale(root:", "export "],
    [
      "  threads.setIndex(links);",
      "  globalThis.pearlKit?.whale(outline,links);\n",
    ],
  ],
  "friendship/watchArt.ts": [["function starBeacon(root:", "export "]],
  "friendship/palace.ts": [
    // The storeys above the original walls reuse the same roofs and lamps.
    ["function beacon(", "export "],
    ["function dome(", "export "],
    ["function lightwell()", "export "],
    ["function lanternRoof(", "export "],
    ["function tideSpire(", "export "],
    ["function scallop(", "export "],
    [
      "  const ledge = peak - 3.42;",
      "  turret.userData.part={kind:'turret', radius};\n",
    ],
    [
      "  dome(cap, roof, 1.24 * r, 3.42, 8);",
      "  cap.userData.part={kind:'roof'};\n",
    ],
    [
      "  const ledge = height - 2.92;",
      "  tower.userData.part={kind:'spire'};\n",
    ],
    [
      "  const drum = radius * 0.81;",
      "  lantern.userData.part={kind:'cupola'};\n",
    ],
    [
      "  centre.rotation.y = Math.atan2(a.z",
      "  centre.userData.part={kind:'arcade'};\n",
    ],
    [
      "    lathe(\n      support,",
      "    support.userData.part={kind:'pier',radius:pier.radius};\n",
    ],
    [
      "  const canopy = group(hall,",
      "  hall.userData.part={kind:'ceiling'};\n",
    ],
    ["  lathe(\n    seat,", "  seat.userData.part={kind:'throne'};\n"],
    [
      "  const landingDepth = frontLanding",
      "  const stairIndex=root.children.length;\n",
    ],
    [
      "  const carpetStart = hallZ",
      "  globalThis.pearlKit?.shift(root,stairIndex,'landing',0,floor,gateZ);\n",
    ],
    [
      "  crest.scale.setScalar(0.372);",
      "  crest.userData.part={kind:'crest'};\n",
    ],
    ["  bake(root, undefined, finish);", "  if(!globalThis.pearlKit) "],
    ["    bake(wing, undefined, finish);", "    if(!globalThis.pearlKit) "],
  ],
  "friendship/galleries.ts": [
    ["function moonGlass()", "export "],
    [
      "    if (depth > width) {",
      "    wall.userData.part={kind:'wall',width:Math.max(width,depth),depth:Math.min(width,depth)};\n",
    ],
    ["  frame.rotation.y = angle;", "  frame.userData.inlay=true;\n"],
    ["  plaque.rotation.y = angle;", "  plaque.userData.inlay=true;\n"],
    [
      "  const length = gateZ - backZ;",
      "  roof.userData.part={kind:'attic'};\n",
    ],
    [
      "      const end = side * galleryX;",
      "      rib.userData.part={kind:'vault'};\n",
    ],
    [
      "  block(niche, indigo,",
      "  niche.userData.part={kind:side<0?'harp':'coral'};\n",
    ],
    [
      "  mosaic.rotation.x =",
      "  mosaic.userData.part={kind:side<0?'harp_star':'coral_star',radius:1.75};\n",
    ],
  ],
  "friendship/palaceWings.ts": [
    [
      "  rose.scale.set(radius, 0.25, radius);",
      "  rose.userData.part={kind:'rose',radius};\n",
    ],
    [
      "  pipes.rotation.y = 0.77;",
      "  pipes.userData.part={kind:'organ',radius:organ.radius};\n",
    ],
    [
      "    shelf.rotation.y = Math.PI / 2;",
      "    shelf.userData.part={kind:'shelf'};\n",
    ],
    [
      "    star(curtain, blush, 0,",
      "    curtain.userData.part={kind:'curtain'};\n",
    ],
    [
      "    cylinder(post, pearl, 0, 2.52",
      "    post.userData.part={kind:'post',radius:0.39};\n",
    ],
    ["  bar(crown, gold, [0, 0, 0]", "  crown.userData.part={kind:'lamp'};\n"],
    [
      "    pedestal(desk, gold, table.radius);",
      "    desk.userData.part={kind:'desk',radius:table.radius};\n",
    ],
    [
      "    pedestal(casework, gold, item.radius);",
      "    casework.userData.part={kind:'chest',radius:item.radius};\n",
    ],
    [
      "  pedestal(globe, gold, 1.39);",
      "  globe.userData.part={kind:'globe',radius:armillary.radius};\n",
    ],
    [
      "  for (let i = 0; i < 3; i++) {\n    const foot = group(stand);",
      "  stand.userData.part={kind:'scope',radius:telescope.radius};\n",
    ],
  ],
  "friendship/royalDoors.ts": [
    ["  bake(seals);", "  globalThis.pearlKit?.lock(seals,stars);\n"],
    [
      "    const pair = sides.map",
      "    const firstPost=frames.children.length;\n",
    ],
    [
      "    return (time: number) => {\n      pearl.color",
      "    globalThis.pearlKit?.shift(frames,firstPost,'frame',portal.x,middle,portal.z);\n",
    ],
    ["  bake(frames);", "  if(!globalThis.pearlKit) "],
  ],
};
