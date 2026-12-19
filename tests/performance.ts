import { openGame } from "./browser";
const { page, browser } = await openGame(1280, 720);
try {
  const result = await page.evaluate(async () => {
    const start = performance.now();
    const times: number[] = [];
    for (let i = 0; i < 80; i++) {
      const now = await new Promise<number>((resolve) =>
        requestAnimationFrame(resolve),
      );
      times.push(now - start);
    }
    return {
      duration: times.at(-1),
      first: times.slice(0, 5),
      last: times.slice(-5),
    };
  });
  console.log(result);
} finally {
  await browser.close();
}
