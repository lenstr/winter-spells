import { seasons } from "./src/calendar";
import { mkdir } from "node:fs/promises";
import { bundleGame, dataURL } from "./scripts/bundle";
// Alegreya sets titles and speech, Fira Sans sets the interface.
// Both are embedded so the single HTML file never reaches the network.
const ranges = {
  cyrillic: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
  latin:
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
};
const families = [
  {
    family: "Alegreya",
    folder: "node_modules/@fontsource-variable/alegreya",
    faces: ["normal", "italic"].map((style) => ({
      file: `alegreya-SUBSET-wght-${style}`,
      weight: "400 900",
      style,
    })),
  },
  {
    family: "Fira Sans",
    folder: "node_modules/@fontsource/fira-sans",
    faces: [400, 500, 600, 700].map((weight) => ({
      file: `fira-sans-SUBSET-${weight}-normal`,
      weight: String(weight),
      style: "normal",
    })),
  },
];
let fonts = "";
let licenses = "";
for (const { family, folder, faces } of families) {
  licenses += await Bun.file(`${folder}/LICENSE`).text();
  for (const { file, weight, style } of faces) {
    for (const [subset, range] of Object.entries(ranges)) {
      const path = `${folder}/files/${file.replace("SUBSET", subset)}.woff2`;
      const src = await dataURL(path, "font/woff2");
      fonts += `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:block;src:url(${src}) format("woff2");unicode-range:${range}}`;
    }
  }
}
licenses += await Bun.file("node_modules/three/LICENSE").text();
const [page, css, script] = await Promise.all([
  Bun.file("index.html").text(),
  Promise.all(
    [
      "game",
      "compass",
      "dream",
      "estate/duel",
      "duo",
      "academic/lessons",
      "rail/map",
      "skyway/chart",
      "harbour/atlas",
      "tournament/cup",
      "friendship/story",
      "chime/chime",
      "recital/recital",
      "character/creator",
      "castle/pastimes",
      "inventory",
    ].map((style) => Bun.file(`src/${style}.css`).text()),
  ).then((sheets) => sheets.join("\n")),
  bundleGame("src/start.ts"),
]);
let postcards = "";
for (const season of seasons) {
  const view = await dataURL(`assets/calendar/${season}.webp`, "image/webp");
  const backdrop = season === "autumn" ? ",#creator" : "";
  postcards += `.season[data-season=${season}]${backdrop}{--view:url("${view}")}`;
}
const html = page
  .replace("/* styles */", () => fonts + css + postcards)
  .replace("/* game */", () => script.replace(/<\/script/gi, "<\\/script"))
  .replace("<!-- licenses -->", () => `<!--\n${licenses}\n-->`);
await mkdir("dist", { recursive: true });
const out = await Bun.write("dist/WinterSpells.html", html);
console.log(`WinterSpells.html  ${(out / 1048576).toFixed(1)} MB`);
