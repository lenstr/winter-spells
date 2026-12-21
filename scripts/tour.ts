import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import type { Page } from "playwright-core";
import { houseById } from "../src/houses";
import { openGame } from "../tests/browser";

// Capture the same offline HTML that ships to players, including the actual
// controls. No teleportation, pre-filled inventory or composited menu layers.
const fps = 25;
const seasonal = process.argv.includes("--seasons");
const welcomeFrames = 925;
const skipFrame = 899;
const walkStep = 85;
const approachSteps = 235;
const visitFrames = 460;
const calendarOpen = 391;
const calendarClose = 442;
const flightStart = welcomeFrames + visitFrames;
type Cue = [name: string, frame: number, level: number, folder?: "voices"];
const frames = seasonal ? flightStart + 504 : 700;
const cuts = process.env.TOUR_CUTS === "1";
const folder = seasonal ? "test-results/seasons" : "test-results/tour";
const destination = seasonal
  ? "dist/WinterSpells-Seasons.mp4"
  : "dist/WinterSpells-UI.mp4";
const duration = frames / fps;
const visitPreview = [
  8, 24, 39, 49, 61, 82, 98, 112, 137, 159, 181, 202, 221, 240, 260, 282, 293,
  310, 327, 351, 372, 385, 417, 452,
];
const flightPreview = [
  8, 22, 40, 65, 96, 113, 146, 162, 183, 209, 225, 245, 263, 288, 309, 338, 377,
  410, 461, 488,
];
const moments = new Set(
  seasonal
    ? [
        8,
        34,
        72,
        90,
        112,
        137,
        171,
        235,
        248,
        288,
        338,
        401,
        453,
        498,
        514,
        552,
        589,
        601,
        614,
        635,
        662,
        703,
        752,
        771,
        804,
        852,
        876,
        912,
        ...visitPreview.map((index) => index + welcomeFrames),
        ...flightPreview.map((index) => index + flightStart),
      ]
    : [
        5, 20, 30, 37, 48, 57, 79, 98, 143, 191, 202, 252, 282, 312, 346, 359,
        376, 386, 399, 431, 455, 474, 482, 499, 517, 530, 554, 571, 604, 634,
        659, 682, 699,
      ],
);

// Skip only the walk between shots. Use the actual map and let the
// companion, weather and railway continue ticking during the cut.
async function walkTo(page: Page, site: string, steps: number, finish = true) {
  await page.keyboard.press("KeyM");
  await page
    .locator(`#paper [data-action="${site}"]`)
    .evaluate((button: HTMLElement) => button.click());
  await followRoute(page, steps, finish);
}

async function followRoute(page: Page, steps: number, finish = true) {
  await page.keyboard.down("KeyG");
  for (let i = 0; i < steps; i++) {
    await page.clock.fastForward(walkStep);
  }
  if (finish) {
    await page.keyboard.up("KeyG");
    assert.doesNotMatch(
      await page.locator("#objective").innerText(),
      /Иди по стрелке/,
    );
  }
}

async function firstDay(page: Page, frame: number) {
  switch (frame) {
    case 38:
      await page.keyboard.press("KeyF");
      break;
    case 520:
      assert.equal(
        await page.locator("#sorting").getAttribute("data-stage"),
        "waiting",
      );
      await page.keyboard.press("KeyF");
      break;
    case 591:
    case 604:
      await page.keyboard.press("ArrowDown");
      break;
    case 621:
      assert.equal(
        await page.locator(":focus").getAttribute("data-house"),
        "star",
      );
      await page.keyboard.press("Enter");
      break;
    case skipFrame:
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#hud").isVisible(), true);
      break;
  }
}

async function visitHouse(page: Page, frame: number) {
  const keys = page.keyboard;
  const context = page.locator("#context");
  switch (frame) {
    case 0:
      // The compass follows the west wing up to the star crest.
      await followRoute(page, approachSteps);
      break;
    case 24:
      assert.match(await context.innerText(), /Звездочёт/);
      await keys.press("KeyF");
      break;
    case 64:
    case 152:
      await keys.down("KeyW");
      break;
    case 113:
    case 224:
      await keys.up("KeyW");
      break;
    case 137:
      assert.match(await page.locator("#place").innerText(), /Гостиная/);
      break;
    case 247:
      assert.equal(
        await page.locator("#place").textContent(),
        "Спальня девочек",
      );
      assert.match(await context.innerText(), /№\s*2/);
      await keys.press("KeyF");
      break;
    case 289:
      assert.match(await context.innerText(), /Спать/);
      await keys.press("KeyF");
      break;
    case calendarOpen:
      assert.equal(await page.locator("#date").textContent(), "2 сентября");
      await keys.press("KeyK");
      break;
    case calendarClose:
      assert.equal(
        await page.locator('#paper [aria-current="date"]').textContent(),
        "2",
      );
      await keys.press("KeyK");
      break;
  }
}

// The locomotive starts 21 m past the centre. Frame 65 should catch the
// midpoint of the four-car train over the arch on its second circuit.
// The calendar freezes the world while the simulated walk keeps it moving.
function stepsToViaduct() {
  const midpoint = 1.5 * 6.57;
  // The trip from the new upper dormitory needs one more train circuit.
  const crossing = (3 * 336 - 21 + midpoint) / 7.65;
  const pausedFrames = calendarClose - calendarOpen;
  const elapsed = (flightStart + 65 - pausedFrames) / fps;
  return Math.round(((crossing - elapsed) * 1000) / walkStep) - approachSteps;
}

async function flyOverValley(page: Page, frame: number) {
  const keys = page.keyboard;
  switch (frame) {
    case 0:
      await walkTo(page, "stones", stepsToViaduct());
      assert.equal(await page.locator("#place").textContent(), "Круг камней");
      await keys.press("KeyB");
      break;
    case 25:
      await keys.down("KeyW");
      break;
    case 114:
      await keys.down("ShiftLeft");
      break;
    case 167:
      assert.equal(await page.locator("#place").textContent(), "За виадуком");
      await keys.up("KeyW");
      await keys.up("ShiftLeft");
      await keys.press("KeyB");
      break;
    case 274:
      assert.equal(await page.locator("#place").textContent(), "За виадуком");
      assert.equal(await page.locator("#jump").isVisible(), true);
      // Keep following the route across the cut and on camera.
      await walkTo(page, "stones", 60, false);
      break;
    case 486:
      await keys.up("KeyG");
      assert.equal(await page.locator("#place").textContent(), "Круг камней");
      break;
  }
}

async function action(page: Page, frame: number) {
  if (seasonal) {
    if (frame < welcomeFrames) {
      return firstDay(page, frame);
    }
    if (frame < flightStart) {
      return visitHouse(page, frame - welcomeFrames);
    }
    return flyOverValley(page, frame - flightStart);
  }
  async function press(selector: string) {
    const button = await page.locator(selector).first().boundingBox();
    assert.ok(button, "Недоступна кнопка " + selector + " на кадре " + frame);
    await page.mouse.click(
      button.x + button.width / 2,
      button.y + button.height / 2,
    );
  }
  switch (frame) {
    case 0:
      await walkTo(page, "yard", 4);
      break;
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
      await page.keyboard.down("KeyG");
      break;
    case 468:
      await page.keyboard.up("KeyG");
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
  await page.evaluate(() => localStorage.removeItem("winter-spells.v1"));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await page.clock.fastForward(820);
  if (!seasonal) {
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#hud").isVisible(), true);
  }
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
  const { browser, page, errors } = await openGame(
    1600,
    900,
    false,
    "chromium",
    seasonal,
  );
  const ceremony: Cue[] = [];
  let previousStage: string | undefined;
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
      const sorting = await page.evaluate((t) => {
        window.advanceArt(t);
        const panel = document.getElementById("sorting");
        if (panel && !panel.hidden) {
          const { stage, house, turn } = panel.dataset;
          return { stage, house, turn };
        }
      }, frame * step);
      // The draw is random, so read each name on the first frame of the
      // announcement. Two students in a row can go to the same house.
      if (sorting && sorting.stage !== previousStage) {
        if (sorting.stage === "arrival") {
          ceremony.push(["lift", frame, -11]);
        } else if (sorting.stage === "decision") {
          const house = houseById(sorting.house);
          assert.ok(house, "Ученик без факультета");
          ceremony.push([house.id, frame, 0, "voices"], ["star", frame, -14]);
          console.log("Шляпа", sorting.turn, house.name, frame);
        }
      }
      previousStage = sorting?.stage;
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
    if (seasonal) {
      const voices = ceremony.filter((cue) => cue[3] === "voices");
      assert.equal(voices.length, 4);
      assert.equal(voices[2][0], "star");
    }
    assert.deepEqual(errors, []);
    return ceremony;
  } finally {
    await browser.close();
    if (encoder) {
      await encoder.stdin.end();
      assert.equal(await encoder.exited, 0, "Сбой записи интерфейса");
    }
  }
}

async function score(ceremony: Cue[]) {
  const cues: Cue[] = seasonal
    ? [
        ["theme", 0, -5.7],
        ["wind", 0, -16],
        ...ceremony,
        ["pages", skipFrame, -8],
        ["pages", welcomeFrames + 24, -6],
        ["lift", welcomeFrames + 27, -8],
        ["floor", welcomeFrames + 71, -9],
        ["floor", welcomeFrames + 84, -10],
        ["hearth", welcomeFrames + 91, -12],
        ["floor", welcomeFrames + 161, -10],
        ["floor", welcomeFrames + 174, -10],
        ["floor", welcomeFrames + 187, -10],
        ["floor", welcomeFrames + 200, -10],
        ["floor", welcomeFrames + 213, -10],
        ["star", welcomeFrames + 247, -5],
        ["lift", welcomeFrames + 289, -12],
        ["seal", welcomeFrames + 374, -10],
        ["pages", welcomeFrames + calendarOpen, -8],
        ["pages", welcomeFrames + calendarClose, -10],
        ["lift", flightStart, -6],
        ["wind", flightStart + 19, -8],
        ["pages", flightStart + 167, -10],
      ]
    : [
        ["theme", 0, -5.7],
        ["wind", 0, -14],
        ["floor", 29, -4],
        ["star", 53, 0],
        ["pages", 192, -8],
        ["pages", 275, -10],
        ["floor", 385, -4],
        ["wand", 468, -7],
        ["lift", 485, -10],
        ["star", 511, -2],
        ["pages", 554, -11],
      ];
  const tracks: string[] = [];
  const files: string[] = [];
  const stems: string[] = [];
  for (const [i, [name, frame, level, source = "sound"]] of cues.entries()) {
    if (name === "theme" && seasonal) {
      files.push("-stream_loop", "1");
    }
    files.push("-i", `assets/${source}/${name}.mp3`);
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
const ceremony = await capture();
if (!cuts) {
  await score(ceremony);
}
