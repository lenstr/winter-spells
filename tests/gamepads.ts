import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";

const { page, browser, errors } = await openGame(
  1500,
  850,
  false,
  "chromium",
  true,
);

type Sample = { x?: number; y?: number; buttons?: number[] } | null;

async function input(left: Sample, right: Sample, frames = 4) {
  return page.evaluate(
    async ({ pads, frames }) => {
      const devices = pads.map(
        (pad, index) =>
          pad && {
            index,
            mapping: "standard",
            connected: true,
            axes: [pad.x ?? 0, pad.y ?? 0, 0, 0],
            buttons: Array.from({ length: 17 }, (_, i) => ({
              pressed: pad.buttons?.includes(i) ?? false,
            })),
          },
      );
      Object.defineProperty(navigator, "getGamepads", {
        configurable: true,
        value: () => devices,
      });
      for (let frame = 0; frame < frames; frame++) {
        await new Promise(requestAnimationFrame);
      }
      const host = window as Window & {
        winterSpellsPlayers?: { avatar: Float32Array }[];
      };
      return (
        host.winterSpellsPlayers?.map(({ avatar }) => ({
          x: avatar[0],
          z: avatar[2],
        })) ?? []
      );
    },
    { pads: [left, right], frames },
  );
}

try {
  await page.locator("#joinGame").click();
  await page.locator("iframe").nth(1).waitFor();
  const views = page.frames().filter((frame) => frame.parentFrame());
  assert.equal(views.length, 2);
  for (const view of views) {
    await view
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 30000 });
    await view.evaluate(accelerateWalks);
    if (await view.locator("#saveHero").isVisible()) {
      await view.locator("#saveHero").click();
    }
    await view.locator("#skipSorting").click();
    await view.locator('#sorting[data-stage="choice"]').waitFor();
  }
  const confirm = { buttons: [0] };
  await input(confirm, confirm);
  await input({}, {});
  await input({ buttons: [1] }, { buttons: [1] });
  for (const view of views) {
    await view.locator("#hud").waitFor();
  }
  const [first, second] = views;
  await first.locator("#partnerName").waitFor();
  const initial = await input({}, {}, 8);
  for (const view of views) {
    assert.equal(await view.locator("#castKey").textContent(), "RT");
  }
  const moved = await input({ x: -1 }, { y: -1 }, 7);
  assert.ok(moved[0].x < initial[0].x - 0.6);
  assert.ok(moved[1].z < initial[1].z - 0.6);
  assert.ok(Math.abs(moved[0].z - initial[0].z) < 0.05);
  assert.ok(Math.abs(moved[1].x - initial[1].x) < 0.05);
  const stopped = await input(null, {}, 14);
  assert.equal(await first.locator("#castKey").textContent(), "C");
  assert.equal(await second.locator("#castKey").textContent(), "RT");
  const solo = await input(null, { x: 1 }, 8);
  assert.ok(Math.abs(solo[0].x - stopped[0].x) < 0.05);
  assert.ok(solo[1].x > stopped[1].x + 0.6);
  await input({ buttons: [8] }, { buttons: [9] }, 8);
  await first.locator('#paper[data-view="map"]').waitFor();
  await second.locator('#paper[data-view="menu"]').waitFor();
  await input({}, {});
  await input({ buttons: [1] }, { buttons: [0] });
  for (const view of views) {
    await view.locator("#modal").waitFor({ state: "hidden" });
  }
  await input(null, null);
  await page.keyboard.down("KeyW");
  const mixed = await input({}, null, 3);
  const together = await input({ y: 1 }, null, 7);
  await page.keyboard.up("KeyW");
  assert.ok(together[0].z < mixed[0].z - 0.6);
  assert.ok(together[1].z > mixed[1].z + 0.6);
  assert.deepEqual(errors, []);
  console.log("Два геймпада, отключение, меню и игра с клавиатурой проверены");
} finally {
  await browser.close();
}
