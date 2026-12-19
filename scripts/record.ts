import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { bundleGame } from "./bundle";
import { chromePath } from "../tests/browser";

const folder = "test-results";
await mkdir(folder, { recursive: true });
await mkdir("dist", { recursive: true });
const browser = await chromium.launch({
  executablePath: chromePath(),
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1920, height: 1080 },
  });
  page.on("pageerror", (error) => console.error(error));
  await page.setContent("<canvas></canvas>");
  await page.addScriptTag({
    content: await bundleGame("scripts/animation.ts"),
  });
  const { fps, frames, sampleRate } = await page.evaluate(async () => {
    const { fps, frames, sampleRate } = await window.show;
    return { fps, frames, sampleRate };
  });
  const length = frames / fps;
  const encoder = Bun.spawn(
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
      "16",
      "-vf",
      `scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=in:d=0.28,fade=out:st=${length - 0.8}:d=0.8`,
      "-colorspace",
      "bt709",
      "-an",
      folder + "/scene.mp4",
    ],
    { stdin: "pipe", stderr: "inherit" },
  );
  try {
    for (let i = 0; i < frames; i++) {
      const data = await page.evaluate(
        async (n) => (await window.show).frameAt(n),
        i,
      );
      const frame = Buffer.from(data, "base64");
      encoder.stdin.write(frame);
      await encoder.stdin.flush();
      if (i % 90 === 0) {
        console.log(`${i} / ${frames}`);
      }
    }
  } finally {
    await encoder.stdin.end();
  }
  if ((await encoder.exited) !== 0) {
    throw new Error("Не удалось записать видеоряд");
  }
  const sound = await page.evaluate(async () =>
    (await window.show).soundtrack(),
  );
  await Bun.write(folder + "/score.f32", Buffer.from(sound, "base64"));
  const mix = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      folder + "/scene.mp4",
      "-f",
      "f32le",
      "-ar",
      String(sampleRate),
      "-ac",
      "2",
      "-i",
      folder + "/score.f32",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "224k",
      "-af",
      `volume=1.6,alimiter=limit=0.85:level=false:latency=true,afade=out:st=${length - 1.45}:d=1.45`,
      "-movflags",
      "+faststart",
      "dist/WinterSpells.mp4",
    ],
    { stderr: "inherit" },
  );
  if ((await mix.exited) !== 0) {
    throw new Error("Не удалось добавить звук");
  }
  const soundtrack = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      "dist/WinterSpells.mp4",
      "-vn",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
      "dist/WinterSpells.m4a",
    ],
    { stderr: "inherit" },
  );
  if ((await soundtrack.exited) !== 0) {
    throw new Error("Не удалось сохранить звуковую дорожку");
  }
} finally {
  await browser.close();
}
