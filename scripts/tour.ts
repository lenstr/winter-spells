import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import type { Page } from "playwright-core";
import { openGame } from "../tests/browser";

// Capture the same offline HTML that ships to players, including the actual
// controls. No teleportation, pre-filled inventory or composited menu layers.
const fps = 25;
const frames = 700;
const cuts = process.env.TOUR_CUTS === "1";
const folder = "test-results/tour";
const destination = "dist/WinterSpells-UI.mp4";
const duration = frames / fps;
const moments = new Set([
  5, 20, 30, 37, 48, 57, 79, 98, 143, 191, 202, 252, 282, 312, 346, 359, 376,
  386, 399, 431, 455, 474, 482, 499, 517, 530, 554, 571, 604, 634, 659, 682,
  699,
]);

async function action(page: Page, frame: number) {
  async function press(selector: string) {
    const button = await page.locator(selector).first().boundingBox();
    assert.ok(button, "Недоступна кнопка " + selector + " на кадре " + frame);
    await page.mouse.click(
      button.x + button.width / 2,
      button.y + button.height / 2,
    );
  }
  switch (frame) {
    case 13:
    case 369:
      await page.keyboard.press("Space");
      break;
    case 35:
      await page.mouse.move(823, 475);
      break;
    case 53:
      await page.mouse.down();
      await page.mouse.up();
      break;
    case 90:
      await press("[data-destination=talk-mentor]");
      break;
    case 192:
      await press("#paper [data-action=journal]");
      break;
    case 275:
      await page.keyboard.press("m");
      break;
    case 353:
      await press("#paper [data-action=stars]");
      break;
    case 468:
      assert.equal(await page.locator("#place").textContent(), "Обсерватория");
      await page.keyboard.press("f");
      break;
    case 485:
      await page.keyboard.down("KeyC");
      break;
    case 511:
      await page.keyboard.up("KeyC");
      break;
    case 554:
      assert.match(await page.locator("#objective").innerText(), /2\s*\/\s*3/);
      await page.keyboard.press("Escape");
      break;
    case 625:
      await press("#paper [data-action=photo]");
      break;
    case 650:
      await press("#studio [data-shot=grid]");
      break;
  }
  if (frame >= 658 && frame < 687) {
    await page.mouse.wheel(0, -8);
  }
}

async function prepare(page: Page) {
  const time = new Date(2026, 11, 21, 17);
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await page.clock.fastForward(820);
  // Pause CSS animations between screenshots, just as the browser clock
  // already pauses requestAnimationFrame. Slow encoders cannot skip frames.
  await page.evaluate(() => {
    const birth = new WeakMap<Animation, number>();
    window.advanceArt = (t: number) => {
      for (const effect of document.getAnimations()) {
        if (!birth.has(effect)) {
          birth.set(effect, t);
          effect.pause();
        }
        const start = birth.get(effect) ?? t;
        effect.currentTime = t - start;
      }
    };
  });
}
declare global {
  interface Window {
    advanceArt: (time: number) => void;
  }
}

function video() {
  return Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-r",
      String(fps),
      "-i",
      "pipe:0",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "15",
      "-vf",
      `scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=in:d=0.28,fade=out:st=${duration - 0.8}:d=0.8`,
      "-colorspace",
      "bt709",
      "-an",
      folder + "/interface.mp4",
    ],
    { stdin: "pipe", stderr: "inherit" },
  );
}

async function capture() {
  const { browser, page, errors } = await openGame(1600, 900);
  let encoder: ReturnType<typeof video> | undefined;
  try {
    await prepare(page);
    if (!cuts) {
      encoder = video();
    }
    const step = 1000 / fps;
    for (let frame = 0; frame < frames; frame++) {
      await action(page, frame);
      await page.clock.fastForward(step);
      await page.evaluate((t) => window.advanceArt(t), frame * step);
      if (!cuts || moments.has(frame)) {
        const image = await page.screenshot({ type: "jpeg", quality: 96 });
        if (moments.has(frame)) {
          await Bun.write(folder + "/" + frame + ".jpg", image);
        }
        if (encoder) {
          encoder.stdin.write(image);
          await encoder.stdin.flush();
        }
      }
      if (frame % 100 === 0) {
        console.log(frame, "/", frames);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    if (encoder) {
      await encoder.stdin.end();
      assert.equal(await encoder.exited, 0, "Сбой записи интерфейса");
    }
  }
}

async function score() {
  const cues: [string, number, number][] = [
    ["theme", 0, -5.7],
    ["wind", 0, -14],
    ["snow", 29, -4],
    ["star", 53, 0],
    ["pages", 192, -8],
    ["pages", 275, -10],
    ["snow", 385, -4],
    ["wand", 468, -7],
    ["lift", 485, -10],
    ["star", 511, -2],
    ["pages", 554, -11],
  ];
  const tracks: string[] = [];
  const files: string[] = [];
  const stems: string[] = [];
  for (const [i, [name, frame, level]] of cues.entries()) {
    files.push("-i", "assets/sound/" + name + ".mp3");
    const start = (1000 * frame) / fps;
    tracks.push(`[${i + 1}:a]volume=${level}dB,adelay=${start}:all=1[cue${i}]`);
    stems.push(`[cue${i}]`);
  }
  tracks.push(
    stems.join("") +
      `amix=inputs=${cues.length}:normalize=0,alimiter=limit=0.82:level=false:latency=true,afade=in:d=0.5,afade=out:st=${duration - 1.6}:d=1.6[out]`,
  );
  const result = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      folder + "/interface.mp4",
      ...files,
      "-filter_complex",
      tracks.join(";"),
      "-map",
      "0:v",
      "-map",
      "[out]",
      "-c:v",
      "copy",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-c:a",
      "aac",
      "-b:a",
      "224k",
      "-movflags",
      "+faststart",
      "-t",
      String(duration),
      destination,
    ],
    { stderr: "inherit" },
  );
  assert.equal(await result.exited, 0, "Сбой сведения музыки");
}

await mkdir(folder, { recursive: true });
await capture();
if (!cuts) {
  await score();
}
