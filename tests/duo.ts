import { strict as assert } from "node:assert";
import { accelerateWalks, openGame, testEngine } from "./browser";
const { page, browser, errors } = await openGame(
  1500,
  850,
  false,
  testEngine,
  true,
);
const { keyboard } = page;

type TestWindow = Window & {
  hostCanvases: number;
  sharedUploads: number;
};

// Count actual canvas creation in the host, and actual uploads of the
// other view's paintings. Presence of a cache alone proves neither.
function watchPaintings() {
  const pair = window.parent as TestWindow;
  if (window === window.parent) {
    pair.hostCanvases = 0;
    pair.sharedUploads = 0;
    const canvas = HTMLCanvasElement.prototype;
    canvas.getContext = new Proxy(canvas.getContext, {
      apply(method, target, args) {
        pair.hostCanvases++;
        return Reflect.apply(method, target, args);
      },
    });
    return;
  }
  const gl = WebGL2RenderingContext.prototype;
  gl.texSubImage2D = new Proxy(gl.texSubImage2D, {
    apply(method, target, args) {
      const source = args.at(-1);
      if (source?.tagName === "CANVAS" && source.ownerDocument !== document) {
        pair.sharedUploads++;
      }
      return Reflect.apply(method, target, args);
    },
  });
}

async function capture(id: string) {
  const folder = testEngine === "chromium" ? "duo" : "duo-" + testEngine;
  await page.screenshot({
    path: "test-results/" + folder + "/" + id + ".jpg",
    quality: 94,
  });
}
// Observe the shared poses used to render the other player. Read after
// a fixed number of frames instead of depending on the machine's FPS.
async function posesAfter(frames: number) {
  return page.evaluate(async (count) => {
    for (let i = 0; i < count; i++) {
      await new Promise(requestAnimationFrame);
    }
    const host = window as Window & {
      winterSpellsPlayers?: { avatar: Float32Array }[];
    };
    if (!host.winterSpellsPlayers) {
      throw new Error("Нет данных совместной игры");
    }
    return host.winterSpellsPlayers.map(({ avatar }) => ({
      x: avatar[0],
      z: avatar[2],
    }));
  }, frames);
}

async function checkArrows() {
  const initial = await posesAfter(8);
  const step = async (direction: string) => {
    await keyboard.down(direction);
    await posesAfter(5);
    await keyboard.up(direction);
    const [left, right] = await posesAfter(8);
    assert.ok(Math.hypot(left.x - initial[0].x, left.z - initial[0].z) < 0.02);
    return right;
  };
  const origin = initial[1];
  const right = await step("ArrowRight");
  assert.ok(right.x > origin.x + 0.6 && Math.abs(right.z - origin.z) < 0.05);
  const left = await step("ArrowLeft");
  assert.ok(left.x < right.x - 0.6 && Math.abs(left.z - origin.z) < 0.05);
  const forward = await step("ArrowUp");
  assert.ok(forward.z < left.z - 0.6 && Math.abs(forward.x - left.x) < 0.05);
  const back = await step("ArrowDown");
  assert.ok(back.z > forward.z + 0.6 && Math.abs(back.x - forward.x) < 0.05);
  console.log(
    "Четыре стрелки двигают только второго игрока, оси движения сохранены",
  );
}

async function split() {
  const children = page.locator("iframe");
  await children.nth(1).waitFor({ timeout: 26000 });
  async function viewport(index: number) {
    const element = await children.nth(index).elementHandle();
    const frame = await element.contentFrame();
    assert.ok(frame, "Ожидалось игровое окно");
    return frame;
  }
  const first = await viewport(0);
  const second = await viewport(1);
  for (const frame of [first, second]) {
    await frame
      .locator("#player")
      .waitFor({ state: "attached", timeout: 26000 });
    await frame
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 26000 });
    if (await frame.locator("#saveHero").isVisible()) {
      await frame.locator("#saveHero").click();
    }
    await frame.evaluate(accelerateWalks);
  }
  console.log(
    "Играют",
    await first.locator("#name").textContent(),
    await second.locator("#name").textContent(),
  );
  return { first, second };
}
try {
  await page.addInitScript(watchPaintings);
  await page.locator("#joinGame").click();
  const { first, second } = await split();
  const startup = await page.evaluate(() => {
    const pair = window.parent as TestWindow;
    return {
      canvases: pair.hostCanvases,
      shared: pair.sharedUploads,
      supported: typeof WeakRef !== "undefined",
    };
  });
  assert.equal(startup.canvases, 0);
  if (startup.supported) {
    assert.ok(startup.shared > 0, "Обе камеры заново рисуют один и тот же фон");
  }
  console.log("Подготовка экранов", startup);
  await capture("ceremony");
  await keyboard.press("KeyF");
  await keyboard.press("Enter");
  for (const frame of [first, second]) {
    await frame.waitForSelector("#sorting[data-stage=waiting]", {
      timeout: 36000,
    });
  }
  await keyboard.press("KeyF");
  await keyboard.press("Enter");
  await first.waitForSelector("[data-house=wing]");
  await second.waitForSelector("[data-house=tide]");
  await capture("selection");
  await keyboard.press("Digit1");
  await keyboard.press("ArrowRight");
  await keyboard.press("Enter");
  await first.waitForSelector("#sorting[data-stage=decision][data-house=wing]");
  await second.waitForSelector(
    "#sorting[data-stage=decision][data-house=grove]",
  );
  await capture("accepted");
  await keyboard.press("Escape");
  await keyboard.press("KeyH");
  await first.locator("#hud").waitFor();
  await second.locator("#hud").waitFor();
  await first.waitForSelector("#routeCompass");
  await second.waitForSelector("#routeCompass");
  await first.locator("#partnerName").filter({ hasText: "Лина" }).waitFor();
  await second.locator("#partnerName").filter({ hasText: "Мира" }).waitFor();
  await capture("yard");
  assert.equal(await first.locator("#name").textContent(), "Мира");
  assert.equal(await second.locator("#name").textContent(), "Лина");
  await second.locator("#player").click();
  assert.equal(await second.locator("#name").textContent(), "Марк");
  const distance = async (frame: typeof first) =>
    parseInt(await frame.locator("#routeCompass strong").innerText());
  const firstStart = await distance(first);
  const secondStart = await distance(second);
  await keyboard.down("ArrowUp");
  await posesAfter(9);
  await keyboard.up("ArrowUp");
  await posesAfter(8);
  await capture("together");
  assert.equal(await distance(first), firstStart);
  assert.ok((await distance(second)) < secondStart);
  await keyboard.down("KeyW");
  await keyboard.down("ArrowDown");
  await posesAfter(7);
  await keyboard.up("KeyW");
  await keyboard.up("ArrowDown");
  assert.ok((await distance(first)) < firstStart);
  await capture("apart");
  await first.locator("#wings").waitFor();
  await second.locator("#wings").waitFor();
  await keyboard.press("KeyN");
  await second.locator("#place").getByText("Над долиной").waitFor();
  assert.equal(await first.locator("#place").innerText(), "Двор замка");
  await page.waitForTimeout(900);
  await capture("one-flight");
  await keyboard.press("KeyB");
  await first.locator("#place").getByText("Над долиной").waitFor();
  await page.waitForTimeout(820);
  await capture("flight");
  await keyboard.press("Escape");
  await first.locator('[data-action="duo"]').click();
  await page.locator("#loading").waitFor({ state: "detached", timeout: 26000 });
  await page.locator("#player").waitFor({ timeout: 26000 });
  assert.equal(
    await page.locator("#insignia").getAttribute("data-house"),
    "wing",
  );
  await keyboard.press("Escape");
  await page.locator('[data-action="duo"]').click();
  const resumed = await split();
  assert.equal(
    await resumed.second.locator("#insignia").getAttribute("data-house"),
    "grove",
  );
  assert.equal(await resumed.second.locator("#name").textContent(), "Марк");
  await resumed.first
    .locator("#partnerName")
    .filter({ hasText: "Марк" })
    .waitFor();
  await resumed.second
    .locator("#partnerName")
    .filter({ hasText: "Мира" })
    .waitFor();
  await capture("resumed");

  // A player who skipped the old introduction has attended=true but no
  // house. Joining a saved solo game should still invite that player.
  await keyboard.press("KeyH");
  await resumed.second.locator('[data-action="duo"]').click();
  await page.locator("#loading").waitFor({ state: "detached", timeout: 26000 });
  await page.evaluate(() => {
    const key = "winter-spells.second.v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    delete saved.house;
    saved.attended = true;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await keyboard.press("Escape");
  await page.locator('[data-action="duo"]').click();
  const late = await split();
  await late.first.locator("#player").waitFor();
  await late.second.getByRole("button", { name: "К своей очереди" }).click();
  await late.second.waitForSelector("[data-house=star]");
  await late.first.locator("#player").click();
  await keyboard.press("ArrowDown");
  await keyboard.press("Enter");
  await late.second.waitForSelector(
    "#sorting[data-stage=decision][data-house=star]",
  );
  await keyboard.press("KeyH");
  await late.first
    .locator("#partnerName")
    .filter({ hasText: "Марк" })
    .waitFor();
  await late.second
    .locator("#partnerName")
    .filter({ hasText: "Лев" })
    .waitFor();
  assert.equal(
    await late.first.locator("#insignia").getAttribute("data-house"),
    "wing",
  );
  assert.equal(
    await late.second.locator("#insignia").getAttribute("data-house"),
    "star",
  );
  await capture("late");
  await checkArrows();

  // Open the second student's timetable and enter a tower by keyboard.
  // This also catches accidental routing of Enter to the first viewport.
  await keyboard.press("KeyZ");
  await late.second.locator(".day-plan").waitFor();
  await keyboard.press("ArrowDown");
  await keyboard.press("ArrowDown");
  await keyboard.press("Enter");
  await late.second.locator("#questTitle").getByText("Башня звёзд").waitFor();
  await keyboard.down("KeyL");
  await late.second
    .locator("#context")
    .filter({ hasText: "Начать урок" })
    .waitFor({ timeout: 40000 });
  await keyboard.up("KeyL");
  await keyboard.press("Enter");
  await late.second.locator(".practice").waitFor();
  assert.equal(await late.first.locator("#place").textContent(), "Двор замка");
  await page.waitForTimeout(430);
  await capture("school");
  for (const answer of [1, 3, 0, 4, 2]) {
    for (let i = 0; i < answer; i++) {
      await keyboard.press("ArrowRight");
    }
    await keyboard.press("Enter");
  }
  await late.second.locator(".practice [data-action=schedule]").waitFor();
  const records = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map(
      (key) => JSON.parse(localStorage.getItem(key)!).lessons,
    ),
  );
  assert.deepEqual(records, [[], [2]]);
  await keyboard.press("KeyH");
  await late.second.locator("#modal").waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  console.log(
    "Проверены два распределения, управление, полёты, выход и оба сохранения",
  );
} finally {
  await browser.close();
}
