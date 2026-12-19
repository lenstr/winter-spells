import { houses } from "../src/houses";
import { soundNames } from "./generate-sound";

export async function dataURL(path: string, mime: string) {
  const bytes = await Bun.file(path).bytes();
  return `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
}

export async function bundleGame(entry: string) {
  const worker = await Bun.build({
    entrypoints: ["src/estate/forestWorker.ts"],
    target: "browser",
    format: "iife",
    minify: true,
  });
  if (!worker.success) {
    throw new AggregateError(worker.logs, "Ошибка сборки текстуры леса");
  }
  const soundFiles = await Promise.all(
    soundNames.map(async (name) => {
      const file = await dataURL(`assets/sound/${name}.mp3`, "audio/mpeg");
      return [name, file];
    }),
  );
  for (const house of houses) {
    const file = await dataURL(`assets/voices/${house.id}.mp3`, "audio/mpeg");
    soundFiles.push([`voice-${house.id}`, file]);
  }
  const bundle = await Bun.build({
    entrypoints: [entry],
    target: "browser",
    format: "iife",
    minify: true,
    define: {
      FOREST_WORKER: JSON.stringify(await worker.outputs[0].text()),
      SOUND_FILES: JSON.stringify(Object.fromEntries(soundFiles)),
      SKY_TEXTURE: JSON.stringify(await dataURL("assets/sky.png", "image/png")),
      STONE_TEXTURE: JSON.stringify(
        await dataURL("assets/masonry.png", "image/png"),
      ),
    },
  });
  if (!bundle.success) {
    throw new AggregateError(bundle.logs, "Ошибка сборки игры");
  }
  return bundle.outputs[0].text();
}
