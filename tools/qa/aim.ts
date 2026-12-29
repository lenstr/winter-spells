import { strict as assert } from "node:assert";
import { exercisePage, type GamePage, type Point } from "./game_page";

async function pointer(game: GamePage) {
  const page = game.page;
  await game.ready();
  await game.until(([v]) => !!v.candidates?.West1, "visible lamps");
  const lights = ["West1", "Staircase", "LanternTree", "East1"];
  const points = lights.map((id) => game.view().candidates[id]);
  assert.ok(points.every(Boolean));
  async function values(label: string) {
    await page.mouse.move(7, 697);
    await page.waitForTimeout(1250);
    const pixels = await page.screenshot({
      path: game.folder + "/" + label + ".png",
    });
    const levels = await page.evaluate(
      async ({ targets, image }) => {
        const shot = new Image();
        shot.src = image;
        await shot.decode();
        const canvas = document.createElement("canvas");
        canvas.width = shot.width;
        canvas.height = shot.height;
        const paint = canvas.getContext("2d", { willReadFrequently: true })!;
        paint.drawImage(shot, 0, 0);
        return targets.map(([x, y], i) => {
          const radius = [12, 5, 7, 10][i];
          const data = paint.getImageData(
            Math.round(x) - radius,
            Math.round(y) - radius,
            2 * radius,
            2 * radius,
          ).data;
          let sum = 0;
          for (let index = 0; index < data.length; index += 4) {
            sum +=
              data[index] * 0.21 +
              data[index + 1] * 0.72 +
              data[index + 2] * 0.07;
          }
          return (sum * 4) / data.length;
        });
      },
      {
        targets: points,
        image: "data:image/png;base64," + pixels.toString("base64"),
      },
    );
    console.log("LIGHT", label, JSON.stringify(levels));
    return levels;
  }
  async function point(at: Point, kind: string) {
    await page.mouse.move(...at);
    await game.until(
      ([v]) =>
        v.aim === kind &&
        Math.hypot(at[0] - v.aim_at[0], at[1] - v.aim_at[1]) <
          Math.max(28, v.aim_radius),
      "focus " + kind,
    );
    await page.waitForTimeout(110);
  }
  const lit = await values("lit");
  for (let i = 0; i < 3; i++) {
    await point(points[i], "LAMP");
    if (i === 0) await game.save("lamp");
    await page.mouse.click(...points[i]);
    await game.until(
      ([v]) => !v.aim && v.dark === i + 1,
      "strike " + lights[i],
    );
  }
  const dark = await values("dark");
  await game.touch("sound");
  await page.touchscreen.tap(...points[0]);
  await game.until(([v]) => v.dark === 2, "touch relights");
  const again = await values("again");
  for (let i = 0; i < 3; i++)
    assert.ok(lit[i] - dark[i] > 45, "visible change at " + lights[i]);
  assert.ok(dark[3] > lit[3] - 26, "neighbour stayed lit");
  assert.ok(
    again[0] > lit[0] - 26 && again[1] < lit[1] - 45 && again[2] < lit[2] - 45,
    "only one returns",
  );
  assert.equal(game.view().caught, 0);
  const target = Object.entries(game.view().candidates)
    .filter(([id]) => id.startsWith("star"))
    .map(([, point]) => point)
    .sort(
      ([x, y], [a, b]) =>
        Math.hypot(x - 640, y - 360) - Math.hypot(a - 640, b - 360),
    )[0];
  await point(target, "STAR");
  await game.save("star");
  await page.keyboard.press("KeyV");
  await game.until(([v]) => !v.aim, "key hides aim");
  await page.mouse.move(target[0] + 2, target[1]);
  await game.until(([v]) => v.aim === "STAR", "aim again");
  await page.mouse.click(...target);
  await game.until(([v]) => !v.aim && v.caught === 1, "collect one");
  await page.keyboard.press("KeyM");
  await game.at("map");
  await game.click("to/bells");
  await game.until(([v]) => v.route === "bells", "tower");
  await page.keyboard.down("KeyG");
  await game.until(
    ([v]) => v.place === "Колокольня" && !v.route && !!v.candidates?.prop1,
    "enter bells",
    46000,
  );
  await page.keyboard.up("KeyG");
  await page.waitForTimeout(360);
  await point(game.view().candidates.prop1, "PROP");
  await game.save("bell");
  const yaw = game.view().yaw;
  await page.mouse.down();
  await page.mouse.move(869, 418, { steps: 10 });
  await game.until(
    ([v]) => !v.aim && Math.abs(yaw - v.yaw) > 0.26,
    "drag orbits without focus",
  );
  await page.mouse.up();
  await page.keyboard.press("KeyP");
  await game.at("photo");
  assert.equal(game.view().aim, "");
}
await exercisePage("wand", pointer, { args: ["--wand"], touch: true });
