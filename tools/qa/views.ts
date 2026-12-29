// Exercise the original game's camera fixture in a fresh, offline context.
import { join, resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { launch } from "./browser";
import { sourceFixture } from "./source";

type Capture = {
  image: string;
  lens: {
    position: number[];
    direction: number[];
    hero: number[];
    field: number;
    dimensions: number[];
  };
  calls: number;
  triangles: number;
  memory: { textures: number; geometries: number };
};
type CameraWindow = Window & {
  cameras: Promise<{
    shoot(name: string): Capture;
    skyline(): { conflicts: number; checked: number; gates: number[] };
  }>;
};

const season = process.env.SEASON ?? "autumn";
assert(["autumn", "winter", "spring", "summer"].includes(season));
const folder = resolve("build/reference", season);
await mkdir(folder, { recursive: true });
// Add close-ups and night views to the daytime fixture. Only the
// disposable entry in the local build directory receives these edits.
function interiorAndForestViews(text: string) {
  function insert(marker: string, value: string) {
    assert.equal(
      text.split(marker).length,
      2,
      "Camera fixture changed at " + marker,
    );
    text = text.replace(marker, value);
  }
  insert(
    "const shots = {",
    `import { SchoolClock } from "../src/daylight";

const shots = {
  galleryNight: [44.41, -55, -Math.PI / 2],
  gallerySide: [44.41, -55, -Math.PI / 2],
  galleryStone: [46.42, -55, -Math.PI / 2],
  galleryFace: [44.41, -55, -Math.PI / 2],
  hallFloor: [-1.49, -33.86, 0],
  hallWindow: [-1.49, -33.86, 0],
  hallBooks: [-1.49, -33.86, 0],
  boughs: [-47, 267, 1.94],
  duel: [-41, 280.1, -2.35],
  hollow: [-60.6, 272, Math.PI / 2],
`,
  );
  insert(
    "const game = await createWorld(target, save);",
    `const hour = new SchoolClock();
  const game = await createWorld(target, save, hour);`,
  );
  insert(
    "const { renderer, camera } = view;",
    `const { renderer, camera } = view;
  const field = camera.fov;`,
  );
  insert(
    "game.pose(place);",
    `camera.fov = field;
    camera.updateProjectionMatrix();
    hour.morning();
    if (name.startsWith("gallery")) {
      hour.tick(0, 0, true);
      hour.tick(0, 600000, true);
    }
    game.pose(place);`,
  );
  insert(
    "    view.draw();\n    stats.clear();",
    `    if (name === "gallerySide") {
      camera.position.set(44.98, 11.12, -54.9);
      camera.lookAt(46, 10.95, -56.32);
      camera.fov = 55;
    } else if (name === "galleryStone") {
      camera.position.set(43.54, 10.98, -55.14);
      camera.lookAt(48.51, 10.88, -54.77);
      camera.fov = 56;
    } else if (name === "galleryFace") {
      camera.position.set(47.52, 10.57, -54.32);
      camera.lookAt(44.41, 10.03, -55);
      camera.fov = 45.4;
    } else if (name === "hallFloor") {
      traveler.showParty(false);
      camera.position.set(2.84, 5.54, -30.8);
      camera.lookAt(0, 4.5, -37.4);
      camera.fov = 53;
    } else if (name === "hallWindow") {
      traveler.showParty(false);
      camera.position.set(-4.2, 6.35, -41.7);
      camera.lookAt(2, 10.51, -37);
      camera.fov = 61;
    } else if (name === "hallBooks") {
      traveler.showParty(false);
      camera.position.set(2.73, 6.02, -34.22);
      camera.lookAt(7.67, 6.33, -32.3);
      camera.fov = 54;
    }
    camera.updateProjectionMatrix();
    view.draw();
    stats.clear();`,
  );
  return text;
}

const code = await sourceFixture("tests/cameras.ts", (text) => {
  const extra = /^(gallery|hall|boughs|duel|hollow)/;
  if (process.argv.slice(2).some((name) => extra.test(name))) {
    text = interiorAndForestViews(text);
  }
  const marker = "image: target.toDataURL(";
  assert.equal(text.split(marker).length, 2, "Unknown source camera fixture");
  return text.replace(
    marker,
    `lens: {
        position:camera.position.toArray(),
        direction:camera.getWorldDirection(new T.Vector3()).toArray(),
        hero:traveler.pos.toArray(),
        field:camera.fov,
        dimensions:[target.width,target.height],
      },
      ` + marker,
  );
});
const browser = await launch();
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1366, height: 768 },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 512)));
  page.on("console", (event) => {
    if (event.type() === "error") {
      errors.push(event.text().slice(0, 512));
    }
  });
  await page.setContent("<canvas></canvas>");
  await page.evaluate((name) => {
    document.body.dataset.season = name;
  }, season);
  await page.addScriptTag({ content: code });
  for (const id of process.argv.slice(2)) {
    if (id === "--clearance") {
      const result = await page.evaluate(async () =>
        (await (window as CameraWindow).cameras).skyline(),
      );
      console.log("REFERENCE skyline", JSON.stringify(result));
      assert.equal(result.conflicts, 0);
      assert(result.gates.every((gap) => gap >= -1.7));
      continue;
    }
    assert(/^[a-zA-Z0-9]+$/.test(id));
    const { image, ...stats } = await page.evaluate(
      async (name) => (await (window as CameraWindow).cameras).shoot(name),
      id,
    );
    assert(stats.calls > 0 && stats.triangles > 0);
    await Bun.write(join(folder, id + ".jpg"), Buffer.from(image, "base64"));
    await Bun.write(
      join(folder, id + ".json"),
      JSON.stringify(stats, null, 2) + "\n",
    );
    console.log("REFERENCE", season, id, JSON.stringify(stats));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
