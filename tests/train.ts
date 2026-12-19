import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1366, 800);
const { clock, keyboard } = page;
const place = page.locator("#place");
const context = page.locator("#context");

async function advance(frames: number) {
  for (let frame = 0; frame < frames; frame++) {
    await clock.fastForward(80);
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
    .locator("#place,#objective,#context")
    .allTextContents();
  console.log(id, state.join(" / "));
  await page.screenshot({
    path: "test-results/train/" + id + ".jpg",
    quality: 94,
  });
}

async function walk(key: string, frames: number) {
  await keyboard.down(key);
  await advance(frames);
  await keyboard.up(key);
  await advance(5);
}
async function action(id: string) {
  const button = page.locator('#paper [data-action="' + id + '"]').first();
  assert.ok(await button.isVisible(), "Ожидалась кнопка " + id);
  await button.evaluate((node) => (node as HTMLElement).click());
  await advance(5);
}
async function station() {
  await keyboard.press("KeyM");
  await advance(5);
  await action("station");
}
async function use(label: RegExp) {
  assert.ok(await context.isVisible(), "Ожидалось действие " + label);
  assert.match(await context.innerText(), label);
  await keyboard.press("KeyF");
  await advance(5);
}

async function board() {
  if ((await context.innerText()).includes("Дождаться")) {
    await use(/Дождаться поезда/);
    for (
      let i = 0;
      i < 42 && !(await context.innerText()).includes("Войти");
      i++
    ) {
      await advance(5);
    }
  }
  await use(/Войти в поезд/);
  assert.match(await context.innerText(), /Сесть в купе №2/);
}

async function travel(id: string, label: string, skip = false) {
  await use(/Сесть в купе/);
  await advance(16);
  assert.match(await page.locator("#paper").innerText(), /Куда поедем/);
  await photograph("choice-" + id);
  await action("rail-" + id);
  await advance(28);
  await photograph("ride-" + id);
  if (skip) {
    await use(/Пропустить поездку/);
  } else {
    await advance(65);
  }
  await photograph("stop-" + id);
  assert.ok((await context.innerText()).includes(label));
  await use(/Выйти/);
  await advance(12);
  await photograph("arrival-" + id);
  assert.equal(await place.textContent(), label);
}

async function townRoute(from: string, to: string) {
  await keyboard.press("KeyM");
  await advance(5);
  const marker = page.locator('.atlas-town [aria-current="location"]');
  assert.equal(await marker.getAttribute("data-action"), from);
  if (to === "town-tea") {
    await photograph("town-map");
  }
  await action(to);
  const compass = page.locator("#routeCompass");
  assert.ok(await compass.isVisible(), "Стрелка должна вести к " + to);
  await keyboard.down("KeyG");
  try {
    for (let i = 0; i < 30 && (await compass.isVisible()); i++) {
      await advance(8);
    }
  } finally {
    await keyboard.up("KeyG");
  }
  await advance(8);
  await photograph(to === "station" ? "town-platform" : to);
  assert.ok(await compass.isHidden(), "Маршрут не завершился у " + to);
  assert.equal(await place.textContent(), "Цветогорье");
}

async function shopkeeper(id: string, name: string) {
  // The keeper can only be reached from inside the shop, past the doors.
  await use(new RegExp("Поговорить · " + name));
  const reply = page.locator("#message");
  assert.ok(await reply.isVisible());
  assert.match(await reply.innerText(), new RegExp("^" + name + " · .+"));
  await photograph("town-" + id + "-dialogue");
}

async function flowerTown() {
  await townRoute("station", "town-tea");
  await shopkeeper("tea", "Семён Чабрец");
  await townRoute("town-tea", "town-wonders");
  await shopkeeper("wonders", "Веста Искра");
  await townRoute("town-wonders", "town-market");
  assert.match(await context.innerText(), /Флора Мак/);
  await townRoute("town-market", "town-garden");
  assert.match(await context.innerText(), /Лиля Роса/);
  await townRoute("town-garden", "town-mill");
  assert.match(await context.innerText(), /Мирон Колос/);
  await townRoute("town-mill", "town-lanterns");
  await townRoute("town-lanterns", "town-balloons");
  await use(/Полететь на шаре/);
  await advance(94);
  await photograph("town-flight");
  assert.equal(
    await page.locator("#questTitle").innerText(),
    "Над Цветогорьем",
  );
  assert.match(await context.innerText(), /Завершить полёт/);
  // Complete the whole circuit and land back at the launch site.
  await advance(165);
  await photograph("town-landing");
  assert.match(await context.innerText(), /Полететь на шаре/);
  await townRoute("town-balloons", "station");
  assert.match(await context.innerText(), /Войти в поезд/);
  await townRoute("station", "town-fountain");
  await explore("0", "KeyD");
}

async function explore(id: string, side: string) {
  // Walk past the fountain or moon and go all the way to the far side.
  // The return route must curve around the monument to reach the train.
  await walk(side, 20);
  await walk("KeyW", 76);
  await photograph("square-" + id);
  assert.ok(await context.isHidden());
  await station();
  await walk("KeyG", 75);
  await photograph("platform-" + id);
  await board();
}

try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(14);
  await station();
  await walk("KeyG", 275);
  await photograph("station");
  await use(/Открыть дверь станции/);
  await walk("KeyG", 125);
  await photograph("platform");
  await board();
  await photograph("coach");
  await walk("KeyA", 18);
  assert.match(await context.innerText(), /Сесть в купе №3/);
  await travel("0", "Цветогорье");
  await flowerTown();
  await travel("1", "Лунная Гавань", true);
  await explore("1", "KeyA");
  await walk("KeyD", 18);
  assert.match(await context.innerText(), /Сесть в купе №1/);
  await travel("home", "Звёздный мост");
  await walk("KeyG", 125);
  await photograph("home");
  assert.match(await context.innerText(), /Открыть дверь станции/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
