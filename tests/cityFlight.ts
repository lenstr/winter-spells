import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1366, 800);
const { clock, keyboard } = page;
const frameMs = 80;
const flightSpeed = 55;
const place = page.locator("#place");
const spell = page.locator("#spell");
const objective = page.locator("#objective");
const compass = page.locator("#routeCompass");

async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(frameMs);
  }
}

async function photograph(id: string) {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getTiming().iterations !== Infinity) {
        animation.finish();
      }
    }
  });
  const state = await page
    .locator("#place,#questTitle,#objective")
    .allTextContents();
  console.log(id, state.join(" / "));
  await page.screenshot({
    path: "test-results/skyway/" + id + ".jpg",
    quality: 94,
  });
}

async function action(id: string) {
  const button = page.locator('#paper button[data-action="' + id + '"]');
  assert.ok(await button.isVisible(), "Ожидалась кнопка " + id);
  assert.ok(await button.isEnabled(), "Недоступное действие " + id);
  await button.evaluate((node) => (node as HTMLElement).click());
  await advance(5);
}

async function openMap() {
  await keyboard.press("KeyM");
  await advance(5);
}

type Route = {
  stop: string;
  title: RegExp;
  landing: RegExp;
  metres: number;
};

async function flight(route: Route) {
  await openMap();
  await action("atlas-sky");
  await photograph("map-" + route.stop);
  await action("fly-" + route.stop);
  assert.ok(await page.locator("#modal").isHidden());

  // Sample the journey by distance. Each half-second of game time should
  // cover only a small fraction of even the shortest leg.
  const maxFrames = Math.ceil(
    ((route.metres / flightSpeed + 25) * 1000) / frameMs,
  );
  const step = 7;
  let previous: number | undefined;
  let cruise = false;
  const farms =
    route.stop === "0"
      ? [1030, 740, 605, 240]
      : route.stop === "1"
        ? [431, 305]
        : [];
  let approach = false;
  for (let frame = step; frame <= maxFrames; frame += step) {
    await advance(step);
    if ((await spell.textContent()) !== "Набрать высоту") {
      if (previous !== undefined) {
        break;
      }
      continue;
    }
    const status = await objective.innerText();
    if (status.includes("Посадка")) {
      assert.ok(approach, "Грифон должен подлететь к цели до начала посадки");
      continue;
    }
    const distance = status.match(/Осталось\s*·\s*([\d\s]+)\s*м/);
    if (!distance && previous === undefined && frame * frameMs < 3000) {
      continue;
    }
    assert.ok(distance, "Нет расстояния до цели в подсказке «" + status + "»");
    const remaining = Number(distance[1].replace(/\s/g, ""));
    if (previous === undefined) {
      assert.ok(
        remaining > route.metres * 0.85,
        "Грифон начинает у места отправления",
      );
      await photograph("departure-" + route.stop);
    } else {
      assert.ok(
        Math.abs(previous - remaining) < 75,
        "Грифон не должен перескакивать часть пути",
      );
    }
    previous = remaining;
    if (farms.length && remaining <= farms[0]) {
      await photograph("farm-" + route.stop + "-" + farms.shift());
    }
    if (!cruise && remaining <= route.metres * 0.55) {
      assert.match(await page.locator("#questTitle").innerText(), route.title);
      assert.doesNotMatch(await place.innerText(), route.landing);
      await photograph("flight-" + route.stop);
      cruise = true;
    }
    if (!approach && remaining <= 110) {
      assert.match(await page.locator("#questTitle").innerText(), route.title);
      await photograph("approach-" + route.stop);
      approach = true;
    }
  }
  assert.ok(cruise && approach, "Ожидался полный полёт, включая подлёт к цели");
  await advance(15);
  await photograph("arrival-" + route.stop);
  assert.notEqual(await spell.textContent(), "Набрать высоту");
  assert.match(await place.innerText(), route.landing);
  assert.ok(await compass.isHidden());
}

async function visitFountain() {
  await openMap();
  await action("town-fountain");
  await keyboard.down("KeyG");
  try {
    await advance(98);
  } finally {
    await keyboard.up("KeyG");
  }
  await advance(8);
  await photograph("fountain");
  assert.equal(await place.textContent(), "Цветогорье");
  assert.ok(await compass.isHidden());
  assert.match(await page.locator("#context").innerText(), /Поговорить · Тиша/);
}

try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(14);
  assert.equal(await place.textContent(), "Двор замка");
  assert.notEqual(await spell.textContent(), "Набрать высоту");
  await flight({
    stop: "0",
    title: /Цветогорье/,
    landing: /^Цветогорье$/,
    metres: 1200,
  });
  await visitFountain();

  // The next destination can also be chosen from the saddle.
  await keyboard.press("KeyB");
  await advance(34);
  await photograph("takeoff");
  assert.equal(await spell.textContent(), "Набрать высоту");
  await flight({
    stop: "1",
    title: /Лунная Гавань/,
    landing: /^Лунная Гавань$/,
    metres: 600,
  });
  await flight({
    stop: "home",
    title: /замок|замк/i,
    landing: /^Двор замка$/,
    metres: 1800,
  });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
