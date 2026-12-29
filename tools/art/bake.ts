// One-time art import. No dependency on this tool or the reference at export time.
import { join, resolve, basename } from "node:path";
import { mkdir, readFile, mkdtemp, rm } from "node:fs/promises";
import { rooflines } from "./rooflines";
import { boundaries } from "./boundaries";
import { wingBoundary } from "./wing_boundary";
import { residenceBoundary } from "./residence_boundary";
import { estateBoundary } from "./estate_boundary";
import { forestBoundary } from "./forest_boundary";
import { caveBoundary } from "./cave_boundary";
import { palaceBoundary } from "./palace_boundary";
import { pearlBoundary } from "./pearl_boundary";
import { lakeBoundary } from "./lake_boundary";
import { countryBoundary } from "./country_boundary";
import { shopsBoundary } from "./shops_boundary";
import { townBoundary } from "./town_boundary";
import { railBoundary } from "./rail_boundary";
import { lodgeBoundary } from "./lodge_boundary";
import { boots, saddleJoints } from "./boots";
import { $, type BunPlugin } from "bun";
import { chromium } from "playwright-core";

// The model constructors and masonry texture belong to the last Three.js
// revision of this repository. Only the artwork importer needs its history.
const revision = "24749b8c96c4841be77d6953707bf40e2defb478";
const root = resolve(import.meta.dir, "../..");
const build = join(root, "build");
await mkdir(build, { recursive: true });
const source = await mkdtemp(join(build, "art-source-"));
try {
  await $`git -C ${root} archive ${revision} src assets/masonry.png | tar -xf - -C ${source}`;
} catch (error) {
  await rm(source, { recursive: true, force: true });
  throw new Error("Art import needs Git history including " + revision, {
    cause: error,
  });
}
const output = "assets/art";
const selected = process.argv.slice(2);

const annotations: Record<string, [string, string][]> = {
  ...boundaries,
  ...wingBoundary,
  ...residenceBoundary,
  ...estateBoundary,
  ...lodgeBoundary,
  ...railBoundary,
  ...townBoundary,
  ...shopsBoundary,
  ...countryBoundary,
  ...lakeBoundary,
  ...pearlBoundary,
  ...palaceBoundary,
  ...caveBoundary,
  ...forestBoundary,
  "courtyardDecor.ts": [
    [
      "    set.frame\n      .makeRotationY(rotation)",
      "    if (globalThis.selectHarvest && !globalThis.selectHarvest(x, z)) {\n      continue;\n    }\n",
    ],
  ],
  "castle/paints.ts": [
    [
      "  silk.onBeforeCompile = (shader) => {",
      "  silk.userData.towerFlag = true;\n",
    ],
  ],
  "estate/wildlife.ts": [
    ["function hareModel(seed:", "export "],
    ["function owl()", "export "],
    [
      "  const { actor, head, body, nose, legs, setSeason } = hareModel(seed);",
      "  globalThis.colonySite?.(x,z,seed);\n",
    ],
    ["  const owls = [0, 1, 2].map", "  globalThis.patrolSite?.(path);\n"],
  ],
  "tournament/riders.ts": [
    [
      "    let last = -Infinity;",
      "    labelJoints({ head, eyes, hand, sleeve, gauntlet, cape });\n",
    ],
  ],
  "tournament/balls.ts": [
    ["function quaffle()", "export "],
    ["function bludger()", "export "],
    ["function snitch()", "export "],
  ],
  "tournament/crowd.ts": [
    [
      "      waving.push({ mesh, seats, flag });",
      "      globalThis.fans?.(mesh, seats, flag);\n",
    ],
  ],
  "pitchArt.ts": [["function goal(set:", "export "]],
  "pitchDecor.ts": [
    ["function seating(set:", "export "],
    ["function silk(house:", "export "],
    ["function balcony(set:", "export "],
  ],
  "chime/baron.ts": [
    [
      "  const mesh = rig.finish(rig.geometry());",
      "  labelJoints({chest,head,eyes,hours,minutes,panels,skirt,arms,markers});\n",
    ],
    ["  update(0, 0, 0, 0);", "  if(!globalThis.labelJoints) "],
  ],
  "chime/echo.ts": [
    ["function rune(symbol", "export "],
    ["function orbitPattern(", "export "],
  ],
  "dream.ts": [["function sky()", "export "]],
  "plan.ts": [["function open(p: Point, lens = false)", "export "]],
  "imprints.ts": [["function snowMarks()", "export "]],
  "icons.ts": [["const artwork:", "export "]],
  "characters.ts": [
    [
      "  const advance = strideClock();",
      `
      labelJoints({ pelvis, waist, torso, lowerBody, head, eyes, cape,
        scarf: ends, arm: [leftArm, rightArm], leg: [leftLeg, rightLeg] });
    `,
    ],
    ["  const { head, eyePivot, legs, tail } = foxRig(body, wardrobe);", ""],
    [
      "  const advance = strideClock();\n  function update",
      `
      labelJoints({body, head, eyes: eyePivot, paw: legs, tail});
    `,
    ],
  ],
  "locals.ts": [["const neighbours: Local[]", "export "]],
  "people.ts": [
    ["    setSad(false);", "    labelJoints({normal, sad, jaw});\n"],
    ["  const model = fit(palette(look));", ""],
    [
      '  if (\n    look.job === "keeper" ||',
      `
      labelJoints({ pelvis: model.hips, waist: model.chest,
        arm: model.arms, leg: model.legs, head: model.head, eyes: model.eyes,
        mouth: model.mouth });
    `,
    ],
  ],
  "kitten.ts": [
    [
      "  let stride = 0;",
      `
      labelJoints({body, head, eyes: lids, ear: [left,right], paw: legs, tail, charm});
    `,
    ],
  ],
  "steed.ts": [
    ["  update(0, 0, 0, 0);", "  if (!globalThis.labelJoints) "],
    [
      "  let previous = 0;",
      `
      ${saddleJoints}
      labelJoints({ body, seat, pommel, stirrup, leg: limbs, tail: dock, neck, head,
        eyes: blink, wing: feathers.map(f => f.wing) });
    `,
    ],
  ],
  "lanterns.ts": [
    ["const dim = new T.Color", "export { fixtures, ranges, sources };\n"],
  ],
  "hat.ts": [
    [
      "  return { root, hat, animate };",
      "  hat.userData.parts = { cone, hanging, jewel, glow, shade };\n",
    ],
  ],
  "assembly.ts": [
    ["function banners(root: T.Group)", "export "],
    ["    const banner = pennant(house);", "    const set = new Scenery();\n"],
    [
      "    return banner;",
      `
      const stand = new T.Group();
      set.bake(stand);
      banner.userData.rod = stand;
    `,
    ],
  ],
};

// A more specific path must never silently hide cuts for the same module.
// The courtyard and the valley share the greenery library, for example.
for (const path of Object.keys(annotations)) {
  const name = basename(path);
  if (name !== path && annotations[name]) {
    throw new Error(
      "Ambiguous artwork annotations for " + path + " and " + name,
    );
  }
}

const reference: BunPlugin = {
  name: "winter-art",
  setup(builder) {
    builder.onResolve({ filter: /^ref\// }, ({ path }) => ({
      path: join(source, "src", path.slice(4) + ".ts"),
    }));
    builder.onResolve({ filter: /^three(\/.*)?$/ }, ({ path }) => ({
      path: Bun.resolveSync(path, import.meta.dir),
    }));
    builder.onLoad({ filter: /\.ts$/ }, async ({ path }) => {
      if (!path.startsWith(source + "/src/")) {
        return;
      }
      if (basename(path) === "plan.ts" && !path.includes("/academic/")) {
        return;
      }
      if (path.endsWith("/inventory.ts")) {
        const original = await readFile(path, "utf8");
        const start = original.indexOf("const keepsakes:");
        const end = original.indexOf("type Item", start);
        if (start < 0 || end < 0) {
          throw new Error("Missing keepsake art");
        }
        // Keep only the SVG illustrations. The original interface is
        // never imported as part of the asset pipeline.
        const contents =
          'import { icon } from "./icons";\n' +
          original.slice(start, end) +
          "\nexport { keepsakes, picture };";
        return { contents, loader: "ts" };
      }
      if (path.endsWith("/people/portraits.ts")) {
        // Replace the separate line and moving oval with a single deformable
        // strip. The two poses keep the same lip corners throughout speech.
        const original = await readFile(path, "utf8");
        const contents = original
          .replace(/  const corner = stern[^]*?\n}/, "\n}")
          .replace(
            "function worriedMouth(rig: Puppet, face: Bone)",
            "function worriedMouth(rig: Puppet, face: Bone, smile = false)",
          )
          .replace(
            "const y = -0.155 + 0.034 * arch",
            "const y = (smile ? -0.105 - 0.026 * arch : -0.155 + 0.034 * arch)",
          )
          .replace(
            /  const mouth = rig.joint[^]*?  rig.dress\(mouth, lips\);/,
            "  const mouth = worriedMouth(rig, expression?.normal ?? head, !stern);",
          );
        return { contents, loader: "ts" };
      }
      if (path.endsWith("/courtyardTrees.ts")) {
        const original = await readFile(path, "utf8");
        const contents = original
          .replace(
            "randomSequence(73948)",
            "randomSequence(root.userData.seed ?? 73948)",
          )
          .replace(
            "tones.push(tone + 0.98 * rand())",
            "tones.push(tone + (root.userData.tone ?? 0) + 0.98 * rand())",
          );
        return { contents, loader: "ts" };
      }
      if (path.endsWith("/rooms/hall.ts")) {
        let contents = await readFile(path, "utf8");
        for (const item of ["library", "telescope", "pedestal"]) {
          const label =
            item === "library" ? '"library"+i' : JSON.stringify(item);
          const source = item + "(bay, p";
          const pivot = "Object.assign(group(bay),{name:" + label + "})";
          contents = contents.replace(source, item + "(" + pivot + ", p");
        }
        return { contents, loader: "ts" };
      }
      const changes =
        annotations[path.slice(source.length + 5)] ??
        annotations[basename(path)];
      if (
        !changes &&
        !path.endsWith("/character/costume.ts") &&
        !path.endsWith("/steed/body.ts") &&
        !path.endsWith("/people/clothes.ts")
      ) {
        return;
      }
      let contents = boots(path, await readFile(path, "utf8"));
      for (const [needle, addition] of changes ?? []) {
        if (!contents.includes(needle)) {
          throw new Error(
            "Unrecognised reference version in " + path + ": " + needle,
          );
        }
        contents = contents.replace(needle, addition + needle);
      }
      return { contents, loader: "ts" };
    });
  },
};

async function compileModels() {
  const stone = await Bun.file(join(source, "assets/masonry.png")).bytes();
  const compiled = await Bun.build({
    entrypoints: [join(import.meta.dir, "scenery.ts")],
    target: "browser",
    format: "iife",
    define: {
      STONE_TEXTURE: JSON.stringify(
        "data:image/png;base64," + Buffer.from(stone).toString("base64"),
      ),
      SKY_TEXTURE: '""',
      SOUND_FILES: "{}",
      ART_GROUPS: JSON.stringify(selected),
    },
    plugins: [reference],
  });
  if (!compiled.success) {
    throw new AggregateError(
      compiled.logs,
      "Failed to compile reference models",
    );
  }

  return compiled;
}

const compiled = await compileModels().finally(() =>
  rm(source, { recursive: true, force: true }),
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.CHROMIUM_PATH ??
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  args: ["--disable-gpu", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
page.on("console", (message) => {
  if (message.type() !== "warning") {
    console.log(message.text());
  }
});
page.on("pageerror", (e) => console.error(e));
const tables = new Map<string, Buffer>();
let total = 0;
const textures = new Set<string>();

await page.exposeFunction(
  "saveSprite",
  async (category: string, name: string, encoded: string) => {
    if (
      !["atlas", "effects"].includes(category) ||
      !/^[a-z0-9_]+$/.test(name)
    ) {
      throw new Error("Unexpected sprite name");
    }
    await Bun.write(
      join("assets", category, name + ".webp"),
      Buffer.from(encoded, "base64"),
    );
  },
);
await page.exposeFunction("savePicture", async (encoded: string) => {
  const data = Buffer.from(encoded, "base64");
  const name = "p" + Bun.hash(data).toString(36);
  if (!textures.has(name)) {
    await Bun.write(join(output, name + ".webp"), data);
    textures.add(name);
  }
  return name;
});
// Guides are transient measurements for the initial layout in the editor.
// Re-importing never rewrites a .tscn, collision or authored marker.
await page.exposeFunction("saveGuide", async (name: string, guide: object) => {
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
    throw new Error("Unrecognised guide filename");
  }
  await Bun.write(
    join("build", "guides", name + ".json"),
    JSON.stringify(guide, null, 2),
  );
});
await page.exposeFunction("saveData", async (name: string, value: string) => {
  if (!/^[\w-]+\.(json|svg)$/.test(name)) {
    throw new Error("Unexpected data filename");
  }
  const folder = name.endsWith(".svg") ? "assets/crests" : "assets/data";
  await Bun.write(join(folder, name), value);
});
await page.exposeFunction("saveBlocks", (data: string[]) => {
  return data.map((encoded) => {
    const bytes = Buffer.from(encoded, "base64");
    const id = Bun.hash(bytes).toString(36);
    if (!tables.has(id)) {
      tables.set(id, bytes);
    }
    return id;
  });
});
await page.exposeFunction(
  "savePack",
  async (name: string, manifest: object) => {
    const ranges = {};
    const blocks = [];
    let length = 0;
    for (const [id, bytes] of tables) {
      ranges[id] = [length, bytes.byteLength];
      blocks.push(bytes);
      length += bytes.byteLength;
    }
    const index = Buffer.from(JSON.stringify({ ...manifest, ranges }));
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(index.length);
    const bytes = Buffer.concat([prefix, index, ...blocks]);
    const compressed = Bun.zstdCompressSync(bytes, { level: 13 });
    const size = Buffer.alloc(4);
    size.writeUInt32LE(bytes.length);
    await Bun.write(
      join(output, name + ".wsp"),
      Buffer.concat([size, compressed]),
    );
    console.log(
      `${name}  ${(bytes.length / 1e6).toFixed(2)} MB → ${(compressed.length / 1e6).toFixed(2)} MB`,
    );
    total += compressed.length;
    tables.clear();
  },
);

try {
  await page.setContent("<!DOCTYPE html><html lang='ru'><body></body></html>");
  // Every group that paints signs must use the same font. Loading this
  // only for the ceremony changed the text on a partial reimport.
  const font = await readFile("assets/fonts/Alegreya.ttf");
  await page.addStyleTag({
    content: `@font-face {
      font-family:Alegreya;
      font-weight:720;
      src:url(data:font/ttf;base64,${font.toString("base64")});
    }`,
  });
  const loaded = await page.evaluate(
    async () =>
      (await document.fonts.load("720 108px Alegreya", "Школа")).length,
  );
  if (!loaded) {
    throw new Error("Missing Russian lettering");
  }
  await page.addScriptTag({ content: await compiled.outputs[0].text() });
  await page.evaluate(() => (window as any).bake());
  await rooflines();
  console.log(
    `Geometry ${(total / 1e6).toFixed(2)} MB. ${textures.size} pictures.`,
  );
} finally {
  await browser.close();
}
