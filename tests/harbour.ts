import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1366, 800);
const { clock, keyboard } = page;
const place = page.locator("#place");
const title = page.locator("#questTitle");
const context = page.locator("#context");
const spell = page.locator("#spell");
const compass = page.locator("#routeCompass");
const map = page.locator("#paper .atlas-harbour");
const harbour = "Лунная Гавань";
const boarding = /Прокатиться на кораблике/;
const returnToPier = /Вернуться на причал/;
const frameMs = 80;

async function advance(frames: number) {
  for (let frame = 0; frame < frames; frame++) {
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
    .locator("#place,#questTitle,#objective,#context")
    .allTextContents();
  console.log(id, state.join(" / "));
  await page.screenshot({
    path: "test-results/harbour/" + id + ".jpg",
    quality: 94,
  });
}

async function openMap() {
  await keyboard.press("KeyM");
  await advance(5);
  assert.ok(await page.locator("#paper[data-view=map]").isVisible());
}

async function action(id: string) {
  const button = page.locator('#paper button[data-action="' + id + '"]');
  assert.ok(await button.isVisible(), "Ожидалась кнопка " + id);
  assert.ok(await button.isEnabled(), "Недоступное действие " + id);
  await button.evaluate((node) => (node as HTMLButtonElement).click());
  await advance(5);
}

async function use(label: RegExp) {
  assert.ok(await context.isVisible(), "Ожидалось действие " + label);
  assert.match(await context.innerText(), label);
  await keyboard.press("KeyF");
  await advance(5);
}

async function flyToHarbour() {
  assert.equal(await place.textContent(), "Двор замка");
  await openMap();
  await action("atlas-sky");
  await action("fly-1");
  await advance(40);
  assert.equal(await spell.textContent(), "Набрать высоту");
  assert.equal(await title.textContent(), harbour);
  assert.match(await page.locator("#objective").innerText(), /Осталось/);

  for (
    let i = 0;
    i < 65 && (await spell.textContent()) === "Набрать высоту";
    i++
  ) {
    await advance(10);
  }
  await advance(12);
  assert.equal(await place.textContent(), harbour);
  assert.notEqual(await spell.textContent(), "Набрать высоту");
  assert.ok(await compass.isHidden());
  await photograph("arrival");
}

async function walkTo(id: string, from?: string) {
  await openMap();
  assert.ok(await map.isVisible(), "Карта Гавани должна открываться по M");
  if (from) {
    const here = map.locator('[aria-current="location"]');
    assert.equal(await here.getAttribute("data-action"), from);
  } else {
    assert.equal(await map.locator(".atlas-stop").count(), 7);
    await photograph("map");
  }
  await action(id);
  assert.ok(await compass.isVisible(), "Нет указателя к " + id);
  await keyboard.down("KeyG");
  try {
    for (let i = 0; i < 45 && (await compass.isVisible()); i++) {
      await advance(8);
    }
  } finally {
    await keyboard.up("KeyG");
  }
  await advance(8);
  await photograph(id);
  assert.ok(await compass.isHidden(), "Маршрут не завершился у " + id);
  assert.equal(await place.textContent(), harbour);
}

async function cruise() {
  await use(boarding);
  assert.equal(await title.textContent(), "В гости к дельфинам");
  assert.equal(
    await page.locator("#objective").textContent(),
    "Морская прогулка",
  );

  // Capture the passing lighthouse, then several leaps along the circuit.
  // The initial five frames of boarding are included in the 25-second ride.
  let elapsed = 5;
  for (const [frame, name] of [
    [83, "lighthouse"],
    [131, "dolphins"],
    [159, "open-water"],
    [220, "bay"],
    [308, "disembark"],
  ] as const) {
    await advance(frame - elapsed);
    elapsed = frame;
    assert.match(await context.innerText(), returnToPier);
    await photograph(name);
  }
  await advance(320 - elapsed);
  assert.equal(await place.textContent(), harbour);
  assert.match(await context.innerText(), boarding);
  await photograph("back-at-pier");

  // A second excursion can be stopped before the end of the circuit.
  await use(boarding);
  await advance(54);
  await use(returnToPier);
  assert.match(await context.innerText(), boarding);
  assert.equal(await place.textContent(), harbour);
  await photograph("early-return");
}

try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(14);

  await flyToHarbour();
  await walkTo("port-shells");
  await walkTo("port-coral", "port-shells");
  await walkTo("port-moon", "port-coral");
  await walkTo("port-promenade", "port-moon");
  await walkTo("port-beacon", "port-promenade");
  await walkTo("port-pier", "port-beacon");
  await cruise();
  await walkTo("station", "port-pier");
  await use(/Войти в поезд/);
  assert.match(await context.innerText(), /Сесть в купе №2/);
  await photograph("coach");
  await use(/Сесть в купе/);
  await advance(16);
  assert.match(await page.locator("#paper").innerText(), /Куда поедем/);
  assert.ok(await page.locator('#paper [data-action="rail-home"]').isVisible());
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
