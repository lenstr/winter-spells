import { strict as assert } from "node:assert";
import { openGame } from "./browser";

// The full menu hides the introduction on short screens.
const { browser, page, errors } = await openGame(1280, 900);
const session = await page.context().newCDPSession(page);
const key = (name: string) => page.keyboard.press(name);
const focusIs = (selector: string) =>
  page.evaluate(
    (target) => document.activeElement?.matches(target) ?? false,
    selector,
  );
async function tabTo(selector: string, reverse = false) {
  for (let i = 0; i < 24; i++) {
    if (await focusIs(selector)) {
      return;
    }
    await key(reverse ? "Shift+Tab" : "Tab");
    assert.ok(
      await focusIs("#modal :focus,#studio :focus"),
      "Фокус ушёл из меню",
    );
  }
  assert.fail("Нельзя перейти клавишей Tab к " + selector);
}

// Chromium reports which fonts actually drew the glyphs. A declared
// font-family alone can conceal a fallback to system Cyrillic letters.
async function font(selector: string, expected: string) {
  const node = page.locator(selector).first();
  await node.waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const size = await node.evaluate((element) =>
    parseFloat(getComputedStyle(element).fontSize),
  );
  assert.ok(size >= 12, selector + " · слишком мелкий шрифт");
  const { root } = await session.send("DOM.getDocument");
  const { nodeId } = await session.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector,
  });
  const { fonts } = await session.send("CSS.getPlatformFontsForNode", {
    nodeId,
  });
  assert.ok(
    fonts.some(
      (face) => face.isCustomFont && face.familyName.startsWith(expected),
    ),
    selector + " · " + JSON.stringify(fonts),
  );
  assert.ok(
    !fonts.some((face) => !face.isCustomFont),
    selector + " · подмена шрифта " + JSON.stringify(fonts),
  );
  console.log(selector, fonts.map((face) => face.familyName).join(", "));
}

try {
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  await font("#name", "Alegreya");
  await font("#objective", "Fira Sans");
  await key("Escape");
  await page.getByRole("dialog", { name: "Зимние чары" }).waitFor();
  await font("#paper h2", "Alegreya");
  await font("#paper .lede", "Alegreya");
  await font("#paper .cta", "Fira Sans");
  await tabTo("[data-action=mix]");
  await key("Enter");
  const level = page.locator("#level-score");
  await level.waitFor();
  await tabTo("#level-score", true);
  await key("ArrowLeft");
  assert.equal(await level.inputValue(), "99");
  await key("Escape");
  await key("j");
  await font("#paper .row strong", "Alegreya");
  await font("#paper .row small", "Fira Sans");
  await key("ArrowDown");
  assert.ok(await focusIs(".row[data-action=hut]"));
  await tabTo("#paper .row[data-action=owls]");
  await key("m");
  await key("ArrowLeft");
  assert.ok(await focusIs(".pin-stars"));
  await key("ArrowRight");
  assert.ok(await focusIs(".pin-yard"));
  await key("ArrowRight");
  assert.ok(await focusIs(".pin-bells"));
  await tabTo(".pin-stones");
  await tabTo(".pin-hall");
  await key("ArrowUp");
  assert.ok(await focusIs("[data-action=atlas-castle]"));
  await key("ArrowDown");
  assert.ok(await focusIs(".pin-hall"));
  await key("ArrowUp");
  await key("ArrowRight");
  await key("Enter");
  await key("ArrowDown");
  assert.ok(await focusIs("[data-action=station]"));
  await key("ArrowDown");
  assert.ok(await focusIs("[data-action=route-0]"));
  await key("ArrowUp");
  await key("ArrowUp");
  await key("ArrowLeft");
  await key("Enter");
  await tabTo(".school-link");
  await key("Enter");
  assert.ok(await focusIs(".day-plan .row"));
  await key("Escape");
  await key("p");
  await tabTo("#studio input");
  await key("ArrowRight");
  assert.equal(await page.locator("#studio input").inputValue(), "1.01");
  await tabTo("[data-shot=grid]", true);
  await key("Enter");
  assert.equal(
    await page.locator("[data-shot=grid]").getAttribute("aria-pressed"),
    "true",
  );
  await key("Escape");
  assert.equal(await page.locator("#name").textContent(), "Мира");
  await key("Tab");
  assert.equal(await page.locator("#name").textContent(), "Лев");
  assert.deepEqual(errors, []);
  console.log("Проверены кириллица, кегли, фокус, клавиши и ползунки");
} finally {
  await session.detach();
  await browser.close();
}
