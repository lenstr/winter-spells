// Name the parts before the original material batches lose their pivots.
// The hooks run only in the offline illustrator. The source remains read-only.
export const pearlBoundary: Record<string, [string, string][]> = {
  "friendship/reef.ts": [
    [
      "    bed(x, z, size * 2.36);",
      "    globalThis.reefPart?.(layout,'sea_star',x,z);\n",
    ],
    [
      "    rocks.push({ x, z, radius: size * 0.62 });",
      "    globalThis.reefPart?.(layout,'garden',x,z,size*0.62);\n",
    ],
    [
      "    rocks.push({\n      x: x + Math.sin(yaw)",
      "    globalThis.reefPart?.(layout,'shell',x,z,size*0.71,yaw,size*0.4);\n",
    ],
    [
      "    const angle = Math.atan2(x, z);",
      "    globalThis.reefPart?.(layout,'arch',x,z);\n",
    ],
    ["  layout.bake(root);", "  globalThis.reefPart?.(layout);\n"],
    [
      "  const highlights = new T.MeshStandardMaterial",
      "  streamers.userData.mirror='kelp';\n  slate.userData.mirror='slate';\n  nacre.userData.mirror='coral';\n",
    ],
  ],
  "friendship/merfolk.ts": [
    // The expressive lips already have two normalized weights. Only the
    // tail should overwrite rigid bindings when it feathers its joints.
    ["    skinWeight.setX(i, 1);", "    if (!skinWeight.getY(i)) "],
    [
      "  const costume = rig.seasonalGeometry()",
      "  labelJoints({hips,chest,head,eyes,mouth,hair,arm:arms,bend:body.bend,ankle:body.ankle,fluke:body.fluke});\n",
    ],
    ["  update(0, false);", "  if (!globalThis.labelJoints) "],
  ],
  "friendship/pearlGuards.ts": [
    [
      "  const { root } = creature(rig, 2.7);",
      "  labelJoints({body,tail,head,mouth,fins,grip,shoulder,shield});\n",
    ],
    ["  update(0, 0, false);", "  if (!globalThis.labelJoints) "],
  ],
  "friendship/beastsArt.ts": [
    [
      "  rig.dress(socket, parts);",
      "  socket.userData.joint = side<0?'eye_0':'eye_1';\n  socket.scale.setScalar(size);\n",
    ],
  ],
  "friendship/mermaidSwim.ts": [["const routes:", "export "]],
  "friendship/village.ts": [
    ["  bake(root, undefined, (mat) => {", "  if(!globalThis.pearlKit) "],
    [
      "  shuttersAndBeams(home, tile, accessible);",
      "  globalThis.shellWalls?.(home);\n",
    ],
    [
      "    furnishCottage(home, tea, gold);",
      "    const floorBase=new T.Group();\n    floorBase.name='floorBase';\n    home.add(floorBase);\n",
    ],
    ["  roof(home, tile, wall, sign);", "  globalThis.shellRoof?.(home);\n"],
  ],
  "friendship/cottageInteriors.ts": [
    [
      "  if (tea) {\n    hearth(back, gold);",
      "  back.name=tea?'hearth':'chart';\n",
    ],
    [
      "    panel(stand, contact,",
      "    stand.name=(tea?['teapot','pastries']:['telescope','orrery'])[i];\n",
    ],
  ],
  "friendship/lakeStreets.ts": [
    ["function rearStair(root:", "export "],
    ["    rearStair(root, side * rearAxis);", "    if(!globalThis.pearlKit) "],
  ],
  "friendship/shoals.ts": [
    ["  bells.frustumCulled", "  globalThis.jellySeeds?.(schools);\n"],
    ["  fish.frustumCulled", "  globalThis.fishSeeds?.(swimmers);\n"],
  ],
};
