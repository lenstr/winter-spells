import { strict as assert } from "node:assert";
import { awards, loadSave, stars } from "../src/rules";
import { openGame, testEngine } from "./browser";
import type { Page } from "playwright-core";

const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [568, 320],
  [667, 375],
  [768, 1024],
  [844, 390],
  [932, 430],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
];
const output = testEngine === "chromium" ? "layout" : `layout-${testEngine}`;
const failures: string[] = [];
let views = 0;

async function examine(page: Page, scene: string, selector: string) {
  views++;
  const area = page.locator(selector);
  await area.waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  const defects = await area.evaluate((element) => {
    const issues: string[] = [];
    const describe = (node: HTMLElement) =>
      node.id ||
      node.dataset.action ||
      node.ariaLabel ||
      node.innerText.slice(0, 32);
    if (document.documentElement.scrollWidth > innerWidth + 2) {
      issues.push("Горизонтальная прокрутка страницы");
    }
    const scroll = element.closest<HTMLElement>("#modal");
    const start = scroll?.scrollTop ?? 0;
    const quest = element.querySelector<HTMLElement>("#quest");
    const title = element.querySelector<HTMLElement>("#place");
    if (quest && title && quest.offsetWidth && title.offsetWidth) {
      let visible = true;
      for (
        let node: HTMLElement | null = title;
        node !== null;
        node = node.parentElement
      ) {
        const css = getComputedStyle(node);
        if (Number(css.opacity) < 0.1 || css.visibility === "hidden") {
          visible = false;
        }
      }
      const a = quest.getBoundingClientRect();
      const b = title.getBoundingClientRect();
      if (
        visible &&
        b.width > 0 &&
        a.left < b.right &&
        b.left < a.right &&
        b.bottom > a.top &&
        a.bottom > b.top
      ) {
        issues.push("Задание перекрывает название места");
      }
    }
    const controls = element.querySelectorAll<HTMLElement>("button,input");
    for (const node of controls) {
      if (!node.getClientRects().length || node.closest("#markers,[inert]")) {
        continue;
      }
      let box = node.getBoundingClientRect();
      if (
        box.width === 0 ||
        box.height === 0 ||
        getComputedStyle(node).visibility === "hidden"
      ) {
        continue;
      }
      if (scroll && (box.top < 0 || box.bottom > innerHeight)) {
        node.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: "instant",
        });
        box = node.getBoundingClientRect();
      }
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const label = describe(node);
      if (box.left < -2 || box.right > innerWidth + 2) {
        issues.push("Кнопка шире экрана " + label);
      }
      if (y < 0 || y >= innerHeight) {
        issues.push("Кнопка за краем " + label);
        continue;
      }
      const top = document.elementFromPoint(x, y);
      if (!top || !node.contains(top)) {
        issues.push(
          "Центр перекрыт " +
            label +
            " → " +
            (top?.closest("button")?.id || top?.tagName),
        );
      }
    }
    if (scroll) {
      scroll.scrollTop = start;
    }
    return issues;
  });
  failures.push(...defects.map((issue) => scene + " · " + issue));
  await page.screenshot({
    path: `test-results/${output}/${scene}.jpg`,
    quality: 86,
    type: "jpeg",
  });
}

// The journal can be taller than a phone. Make a real swipe starting
// over a quest button (the area where the thumb naturally lands).
async function checkSwipe(page: Page, width: number) {
  const scroll = page.locator("#modal");
  const distance = await scroll.evaluate(
    (node) => node.scrollHeight - node.clientHeight,
  );
  if (distance < 24) {
    return;
  }
  const button = await page.locator("#paper .row").nth(1).boundingBox();
  assert.ok(button);
  const x = Math.round(button.x + button.width * 0.52);
  const y = Math.round(button.y + button.height * 0.52);
  const input = await page.context().newCDPSession(page);
  try {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await input.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y - 14 * i }],
      });
    }
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForTimeout(145);
    if ((await scroll.evaluate((node) => node.scrollTop)) < 12) {
      failures.push(
        width + "-quests · дневник не прокручивается пальцем поверх строки",
      );
    }
  } finally {
    await input.detach();
  }
}

for (const touch of [false, true]) {
  const { page, browser, errors } = await openGame(
    1280,
    720,
    touch,
    testEngine,
  );
  try {
    for (const [width, height] of sizes) {
      if (width < 1000 !== touch) {
        continue;
      }
      await page.setViewportSize({ width, height });
      const capture = (name: string, selector: string) =>
        examine(page, width + "-" + name, selector);
      await page.waitForTimeout(330);
      await capture("play", "#hud");
      await page.locator("#calendar").click();
      await page.waitForTimeout(335);
      await capture("calendar", "#paper");
      await page.keyboard.press("KeyM");
      await page.waitForTimeout(345);
      await capture("map", "#paper");
      await page.locator("[data-action=atlas-rail]").click();
      await page.waitForTimeout(335);
      await capture("rail", "#paper");
      await page.locator("[data-action=atlas-sky]").click();
      await page.waitForTimeout(335);
      await capture("skyway", "#paper");
      await page.locator("[data-action=atlas-castle]").click();
      await page.waitForTimeout(335);
      await capture("castle", "#paper");
      await page.locator("[data-action=atlas-wings]").click();
      await page.waitForTimeout(335);
      await capture("wings", "#paper");
      await page.locator(".castle-legend [data-action=atlas-castle]").click();
      await page.locator("#paper .school-link").click();
      await page.waitForTimeout(335);
      await capture("schedule", "#paper");
      await page.keyboard.press("Escape");
      await page.locator("#schedule").click();
      await page.locator(".day-plan").waitFor();
      await page.keyboard.press("KeyJ");
      await page.waitForTimeout(275);
      await capture("quests", "#paper");
      // Native swipe injection through CDP is Chromium-specific.
      if (touch && testEngine === "chromium") {
        await checkSwipe(page, width);
      }
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(325);
      await capture("menu", "#paper");
      await page.locator("#paper [data-action=restart]").click();
      await page.waitForTimeout(330);
      await capture("restart", "#paper");
      await page.locator("#paper [data-action=menu]").click();
      await page.locator("#paper [data-action=mix]").click();
      await page.waitForTimeout(260);
      await capture("volume", "#paper");
      await page.locator("#paper [data-action=menu]").click();
      await page.locator("#paper [data-action=help]").click();
      await page.waitForTimeout(330);
      await capture("help", "#paper");
      await page.keyboard.press("Escape");
      await page.keyboard.press("KeyP");
      await page.waitForTimeout(285);
      await capture("photo", "#studio");
      await page.keyboard.press("Escape");
    }
    // The full journal adds the finale, and the settings gain a fifth
    // option. Verify reachability after these extra actions are unlocked.
    const save = loadSave(null);
    save.seals = ["stars", "hall", "bells"];
    save.caught = stars.map((_, i) => i);
    save.medals = [...awards];
    save.record = 20.1;
    save.raceBest = 64.7;
    save.lakeBest = 13.7;
    save.errands = true;
    save.beacons = [0, 1, 2];
    await page.evaluate((progress) => {
      localStorage.setItem("winter-spells.v1", JSON.stringify(progress));
    }, save);
    await page.reload();
    await page.waitForSelector("#loading", { state: "detached" });
    for (const [width, height] of sizes) {
      if (width < 1000 !== touch) {
        continue;
      }
      await page.setViewportSize({ width, height });
      await page.keyboard.press("Escape");
      await page.locator("[data-action=sky]").waitFor();
      await page.waitForTimeout(330);
      await examine(page, width + "-options", "#paper");
      await page.keyboard.press("KeyJ");
      await page.locator("[data-action=finale]").waitFor();
      await page.waitForTimeout(330);
      await examine(page, width + "-medals", "#paper");
      await page.keyboard.press("Escape");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
assert.deepEqual(failures, []);
console.log(testEngine, "Кнопки и размеры интерфейсов проверены", views);
