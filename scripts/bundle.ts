export async function dataURL(path: string, mime: string) {
  const bytes = await Bun.file(path).bytes();
  return `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
}

export async function bundleGame(entry: string) {
  const bundle = await Bun.build({
    entrypoints: [entry],
    target: "browser",
    format: "iife",
    minify: true,
    define: {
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
