import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { openGame } from "../tests/browser";

declare global {
  interface Window {
    advanceArt: (time: number) => void;
  }
}

// Capture one continuous trip using the ordinary controls of the offline game.
// Slow only the in-game clock while moving so both signs can be read.
const fps = 25;
const scheduleAt = 72;
const highlightAt = 108;
const walkAt = 166;
const lessonAt = 790;
const frames = 877;
const duration = frames / fps;
const preview = process.env.TOUR_CUTS === "1";
const output = "dist/WinterSpells-Classes.mp4";
const shots = "test-results/academy-tour";

function createMovie() {
  const titleChime = (1000 * walkAt) / fps;
  const pages = (1000 * scheduleAt) / fps;
  const lesson = (1000 * lessonAt) / fps;
  const mix = [
    "[1:a]volume=-5dB[theme]",
    `[2:a]volume=-7dB,adelay=${pages}:all=1[pages]`,
    `[3:a]volume=-10dB,adelay=${titleChime}:all=1[chime]`,
    `[4:a]volume=-9dB,adelay=${lesson}:all=1[lesson]`,
    "[theme][pages][chime][lesson]amix=inputs=4:normalize=0," +
      `alimiter=limit=0.82:level=false:latency=true,afade=in:d=0.5,afade=out:st=${duration - 1.6}:d=1.6[music]`,
  ];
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
      "-i",
      "assets/sound/theme.mp3",
      "-i",
      "assets/sound/pages.mp3",
      "-i",
      "assets/sound/star.mp3",
      "-i",
      "assets/sound/pages.mp3",
      "-filter_complex",
      mix.join(";"),
      "-map",
      "0:v",
      "-map",
      "[music]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "17",
      "-vf",
      `scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=in:d=0.28,fade=out:st=${duration - 0.8}:d=0.8`,
      "-colorspace",
      "bt709",
      "-c:a",
      "aac",
      "-b:a",
      "160k",
      "-movflags",
      "+faststart",
      "-t",
      String(duration),
      output,
    ],
    { stdin: "pipe", stderr: "inherit" },
  );
}

const captions: [number, string][] = [
  [0, "Нажми «Уроки» или клавишу <kbd>T</kbd>"],
  [scheduleAt, "Выбери урок «Башня звёзд»"],
  [walkAt, "Держи <kbd>G</kbd> и беги под большие часы"],
  [315, "Иди прямо через Большой зал"],
  [374, "Пройди под аркой «Учебное крыло»"],
  [438, "Поднимись по красной дорожке"],
  [495, "II этаж   ← Травология   ·   Чары →"],
  [560, "К башням ведёт ещё одна лестница"],
  [608, "III этаж   ← Башня звёзд   ·   Башня ветров →"],
  [716, "Нажми <kbd>F</kbd> рядом с профессором Астрой"],
  [
    lessonAt,
    "Второй игрок · <kbd>Z</kbd> уроки   <kbd>L</kbd> бежать   <kbd>Enter</kbd> начать",
  ],
];

await mkdir(shots, { recursive: true });
const { page, browser, errors } = await openGame(1280, 720);
const { clock, keyboard } = page;
let encoder: ReturnType<typeof createMovie> | undefined;
try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  for (let i = 0; i < 20; i++) {
    await clock.fastForward(80);
  }
  assert.equal(await page.locator("#hud").isVisible(), true);
  await page.addStyleTag({
    content: /* css */ `
      #tourCaption {
        position: fixed;
        z-index: 999;
        bottom: 9px;
        left: 50%;
        transform: translateX(-50%);
        font: 600 26px/1.25 var(--text);
        white-space: nowrap;
        padding: 8px 26px;
        pointer-events: none;
        border-radius: 14px;
        color: #ffefcd;
        border: 1px solid #d4ae70;
        background: rgba(10, 20, 45, 0.96);
        box-shadow:
          0 6px 21px #0e0a1c66,
          inset 0 0 0 3px #101c34,
          inset 0 0 0 4px #b48c522f;
      }
      #tourCaption kbd {
        padding: 2px 9px;
        font: 600 23px/1.1 var(--text);
        color: #101e3d;
        background: #ffdc95;
        border-radius: 6px;
        border: 0;
      }
      #hints {
        visibility: hidden;
      }
      .day-plan .row:focus {
        outline: 3px solid #ffd36d;
        outline-offset: 2px;
      }
    `,
  });
  await page.evaluate(() => {
    const caption = document.createElement("div");
    caption.id = "tourCaption";
    document.body.append(caption);
    // Keep transitions in sync even if a frame takes longer to encode.
    const starts = new WeakMap<Animation, number>();
    window.advanceArt = (t: number) => {
      for (const effect of document.getAnimations()) {
        if (!starts.has(effect)) {
          starts.set(effect, t);
          effect.pause();
        }
        effect.currentTime = t - starts.get(effect)!;
      }
    };
  });
  if (!preview) {
    encoder = createMovie();
  }
  for (let frame = 0; frame < frames; frame++) {
    if (frame === scheduleAt) {
      await keyboard.press("KeyT");
    }
    if (frame === highlightAt) {
      await keyboard.press("ArrowDown");
      await keyboard.press("ArrowDown");
      assert.equal(
        await page.locator(":focus").getAttribute("data-course"),
        "2",
      );
    }
    if (frame === walkAt) {
      await keyboard.press("Enter");
      await keyboard.down("KeyG");
    }
    if (frame === lessonAt) {
      await keyboard.up("KeyG");
      assert.match(
        (await page.locator("#context").textContent()) ?? "",
        /Начать урок/,
      );
      await keyboard.press("KeyF");
    }
    const label = captions.find(([at]) => at === frame);
    if (label) {
      await page.locator("#tourCaption").evaluate((node, html) => {
        node.innerHTML = html;
      }, label[1]);
    }
    await clock.fastForward(frame >= walkAt && frame < lessonAt ? 25 : 40);
    await page.evaluate((t) => window.advanceArt(t), frame * (1000 / fps));
    if (frame % 25 === 0) {
      console.log(
        frame,
        ...(await page
          .locator("#place,#routeCompass strong,#context")
          .allTextContents()),
      );
    }
    if (!preview || frame % 25 === 0) {
      const image = await page.screenshot({ type: "jpeg", quality: 94 });
      if (frame % 25 === 0) {
        await Bun.write(`${shots}/${frame}.jpg`, image);
      }
      if (encoder) {
        encoder.stdin.write(image);
        await encoder.stdin.flush();
      }
    }
  }
  assert.ok(await page.locator(".practice[data-course='2']").isVisible());
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  if (encoder) {
    await encoder.stdin.end();
    assert.equal(await encoder.exited, 0);
  }
}
