import { mkdir } from "node:fs/promises";
import { bundleGame, dataURL } from "./scripts/bundle";
let fonts = "";
let licenses = "";
for (const name of ["cormorant-garamond", "nunito-sans"]) {
  const folder = `node_modules/@fontsource/${name}`;
  licenses += await Bun.file(`${folder}/LICENSE`).text();
  for (const subset of ["cyrillic", "latin"]) {
    const file = `${folder}/files/${name}-${subset}-700-normal.woff2`;
    const src = await dataURL(file, "font/woff2");
    const range =
      subset === "cyrillic" ? "U+0400-052F" : "U+0000-024F,U+2000-206F";
    fonts += `@font-face{font-family:${name};font-weight:700;src:url(${src});unicode-range:${range}}`;
  }
}
licenses += await Bun.file("node_modules/three/LICENSE").text();
const [page, css, script] = await Promise.all([
  Bun.file("index.html").text(),
  Bun.file("src/game.css").text(),
  bundleGame("src/main.ts"),
]);
const html = page
  .replace("/* styles */", () => fonts + css)
  .replace("/* game */", () => script.replace(/<\/script/gi, "<\\/script"))
  .replace("<!-- licenses -->", () => `<!--\n${licenses}\n-->`);
await mkdir("dist", { recursive: true });
const out = await Bun.write("dist/WinterSpells.html", html);
console.log(`WinterSpells.html  ${(out / 1048576).toFixed(1)} MB`);
