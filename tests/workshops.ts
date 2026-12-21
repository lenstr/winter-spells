import { strict as assert } from "node:assert";
import type { Locator } from "playwright-core";
import { accelerateWalks, openGame } from "./browser";
import { gifts } from "../src/castle/gifts";

const phone = !!process.env.MOBILE;
const { page, browser, errors, followRoute } = await openGame(
  phone ? 390 : 1280,
  phone ? 844 : 800,
  phone,
);
const { keyboard } = page;
const board = page.locator("#pastime");
const context = page.locator("#context");
const wingMap = page.locator(".atlas-wings");
const mapButton = page.locator("#map");

async function capture(name: string) {
  await page.screenshot({
    path: "test-results/workshop/" + (phone ? "phone-" : "") + name + ".jpg",
    quality: 91,
  });
}
async function press(button: Locator) {
  if (phone) {
    await button.tap();
  } else {
    await button.click();
  }
}

function stop(id: number) {
  return wingMap.locator(`button.atlas-stop[data-action="wing-${id}"]`);
}

async function checkMap() {
  await press(mapButton);
  await press(page.locator('#paper [data-action="atlas-castle"]'));
  await press(page.locator('#paper [data-action="atlas-wings"]'));
  await wingMap.waitFor();
  assert.equal(await stop(8).locator("b").textContent(), "Лазурный зал");
  assert.equal(await stop(9).locator("b").textContent(), "Алый зал");
  assert.equal(
    await stop(8).locator("small").textContent(),
    "Западная галерея",
  );
  assert.equal(
    await stop(9).locator("small").textContent(),
    "Восточная галерея",
  );
  assert.doesNotMatch(
    (await wingMap.textContent()) ?? "",
    /тайн|секрет|флаж|флаг|скрыт/iu,
  );
  await page.waitForTimeout(350);
  await capture("hall-map");
}

async function walk(id: number) {
  if (!(await wingMap.isVisible())) {
    await press(mapButton);
  }
  await press(stop(id));
  await followRoute();
}

async function enterStudio(id: 8 | 9) {
  await walk(id);
  await context.filter({ hasText: "флажка" }).waitFor();
  await capture("flag-" + id);
  await press(context);
  await page.waitForTimeout(580);
  await capture("door-" + id);
  await keyboard.down("KeyW");
  try {
    await context
      .filter({ hasText: /снежинку|зеркала/ })
      .waitFor({ timeout: 4200 });
  } finally {
    await keyboard.up("KeyW");
  }
  await capture("vault-" + id);
  await press(mapButton);
  assert.equal(await stop(id).getAttribute("aria-current"), "location");
  assert.ok(await stop(id).locator("small").isVisible());
  assert.equal(await stop(id).locator("small").textContent(), "Вы здесь");
  await page.waitForTimeout(350);
  await capture("here-" + id);
  await keyboard.press("Escape");
}
async function open(label: string, file: string) {
  await context.filter({ hasText: label }).waitFor();
  await keyboard.press("KeyF");
  await board.waitFor();
  await page.waitForTimeout(350);
  await capture(file);
}
async function close(id: number) {
  await board.locator(".found-gift").waitFor();
  assert.ok((await board.innerText()).includes(gifts[id][1]));
  await capture("reward-" + id);
  await board.locator("[data-action=close]").click();
  await page.locator("#modal").waitFor({ state: "hidden" });
  const slot = page.locator("#trayContents").getByTitle(gifts[id][1]);
  assert.ok(await slot.isVisible(), "Новый сувенир сразу появился на панели");
  console.log("Получено", gifts[id][1]);
}
async function bakery() {
  await walk(7);
  await open("печенье", "pastry");
  const order = (await board.locator(".order-slip").innerText())
    .trim()
    .split(" · ");
  for (const word of order) {
    await board
      .locator(".trays button")
      .filter({ hasText: new RegExp(word.trim(), "i") })
      .first()
      .click();
  }
  await board.locator(".cta").click();
  await page.waitForFunction(() => {
    const target = document.querySelector(".kiln i")!.getBoundingClientRect();
    const pointer = document.querySelector(".kiln b")!.getBoundingClientRect();
    return (
      pointer.x > target.left + target.width * 0.2 &&
      pointer.right < target.right - target.width * 0.2
    );
  });
  await board.locator(".cta").evaluate((button: HTMLElement) => button.click());
  await close(0);
}
async function mail() {
  await walk(6);
  await open("письма", "mail");
  const letters = board.locator(".mail-grid button");
  const pairs = new Map<string, number>();
  for (let i = 0; i < 8; i++) {
    const current = letters.nth(i);
    await current.click();
    if (await board.locator(".found-gift").count()) {
      break;
    }
    const stamp = await current.innerHTML();
    const previous = pairs.get(stamp);
    if (previous !== undefined && !(await current.isDisabled())) {
      await letters.nth(previous).click();
      if ((await current.isVisible()) && !(await current.isDisabled())) {
        await current.click();
      }
    }
    pairs.set(stamp, i);
  }
  await close(1);
}
async function frost() {
  await enterStudio(8);
  await open("снежинку", "snow");
  const snow = await board.locator(".ice-lace svg").first().boundingBox();
  assert.ok(
    snow && snow.height > 100 && Math.abs(snow.height - snow.width) < 2,
  );
  const branches = await board
    .locator(".ice-lace svg")
    .first()
    .locator("g")
    .first()
    .locator("path")
    .evaluateAll((paths) =>
      paths
        .slice(1)
        .map((p) => Number(p.getAttribute("d")!.split(" ")[1].split("L")[0])),
    );
  for (const height of branches) {
    await board
      .locator(".branches button")
      .nth((height - 43) / 12)
      .click();
  }
  await close(2);
}
async function dawn() {
  await enterStudio(9);
  await open("зеркала", "sun");
  const star = await board.locator(".light-box i svg").boundingBox();
  assert.ok(star && star.width > 25);
  for (const index of [1, 2, 0]) {
    await board.locator(".light-box button").nth(index).click();
  }
  await close(3);
  await walk(4);
  await walk(9);
  await context.filter({ hasText: "зеркала" }).waitFor();
  await capture("return-9");
}
try {
  await page.evaluate(accelerateWalks);
  await page.locator("#inventory").click();
  await page.locator("#pinInventory").check();
  await keyboard.press("Escape");
  await checkMap();
  await bakery();
  await mail();
  await frost();
  await dawn();
  await page.reload();
  await page.locator("#loading").waitFor({ state: "detached" });
  await keyboard.press("KeyI");
  const bag = await page.locator(".satchel").innerText();
  for (const [, name] of gifts) {
    assert.ok(bag.includes(name));
  }
  assert.deepEqual(errors, []);
} catch (error) {
  await capture("failed");
  console.log(
    (await page.locator("#hud").innerText()).slice(0, 320),
    (await page.locator("#paper").innerText()).slice(0, 320),
  );
  throw error;
} finally {
  await browser.close();
}
