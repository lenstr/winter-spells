import { icon } from "../icons";
import type { Point } from "../land";
import { townX } from "./journey";
import { landmarks, townStops, type Landmark } from "./townPlan";

// This is a street plan, stretched a little around the two small shops.
// Doors, the market entrances and the central path keep separate captions.
const signs: Record<Landmark, [number, number]> = {
  balloons: [50, 11],
  lanterns: [50, 28],
  mill: [50, 50],
  tea: [22, 59],
  wonders: [78, 59],
  market: [17.8, 77],
  garden: [82.2, 77],
  fountain: [50, 71],
  platform: [50, 90],
};

function locate(pos: Point) {
  const localX = pos.x - townX(0);
  let nearest: Landmark = "platform";
  let gap = Infinity;
  let left = 0;
  let top = 0;
  let total = 0;
  for (const id of townStops) {
    const place = landmarks[id];
    const dx = localX - place.x;
    const dz = pos.z - place.z;
    const distance = dx * dx + dz * dz;
    if (distance < gap) {
      nearest = id;
      gap = distance;
    }
    const weight = 1 / Math.max(0.01, distance);
    const [x, y] = signs[id];
    left += (x + dx * 0.88) * weight;
    top += (y + dz) * weight;
    total += weight;
  }
  const bound = (value: number) => Math.max(4, Math.min(96, value / total));
  return {
    left: bound(left),
    top: bound(top),
    here: gap < 16 ? nearest : undefined,
  };
}

const symbols = `<defs>
  <linearGradient id="town-dusk" x2="0" y2="1">
    <stop stop-color="#1b2451"/>
    <stop offset=".23" stop-color="#98679a"/>
    <stop offset=".4" stop-color="#ffc280"/>
  </linearGradient>
  <radialGradient id="town-meadow">
    <stop stop-color="#497e7f"/>
    <stop offset="1" stop-color="#193e58"/>
  </radialGradient>
  <radialGradient id="town-shine">
    <stop stop-color="#ffc875" stop-opacity=".85"/>
    <stop offset="1" stop-color="#ff9234" stop-opacity="0"/>
  </radialGradient>
  <pattern id="town-stars" width="93" height="67" patternUnits="userSpaceOnUse" fill="#ffe5bb">
    <circle cx="23" cy="12" r="1.25"/><circle cx="68" cy="43" r=".97"/>
    <circle cx="11" cy="33" r=".75"/><circle cx="84" cy="21" r=".72"/>
    <path d="M47 24l1 5 3 1-3 1-1 5-1-5-3-1 3-1Z"/>
  </pattern>
  <g id="town-tree">
    <ellipse rx="16" ry="5" fill="#0c253e" opacity=".65"/>
    <path d="M0 0v-23" stroke="#bc8861" stroke-width="4"/>
    <path d="M0-57l-14 28h6l-12 17q20 8 40 0L9-30h5Z" fill="#204853" stroke="#376c6c" stroke-width="1.5"/>
    <path d="M0-54l-12 24 11-2-9 12 10-3Z" fill="#58898a"/>
  </g>
  <g id="town-bloom">
    <ellipse rx="24" ry="6" fill="#16304a"/>
    <path d="M0 0v-29m0 22-10-10m10 7 11-10" stroke="#b37c68" stroke-width="5"/>
    <g fill="#a95479"><circle cy="-34" r="20"/><circle cx="-14" cy="-24" r="13"/><circle cx="14" cy="-24" r="15"/></g>
    <path fill="#ee89a1" d="M-25-24q-6-14 9-14c-1-27 36-19 35 0q-10-5-13 6-16-6-14 6-10-6-17 2Z"/>
    <path d="M2-46h2m-13 5h1m-12 10h1m25-8h1m9 11h2" stroke="#ffd7a0" stroke-width="4"/>
  </g>
  <g id="town-balloon" stroke="#ffd88a" stroke-width="1.8">
    <path d="M-14-26Q-57-79 0-90q57 11 14 64Z" fill="currentColor"/>
    <path d="M-8-26Q-34-72 0-90q34 18 8 64Z" fill="#ffe3a2"/>
    <path d="M-4-26Q-15-62 0-90q15 28 4 64Z" stroke="none" fill="currentColor"/>
    <path d="M-14-26l7 16h14l7-16m-14 0v16" fill="none"/>
    <path d="M-9-13H9L7 0H-7Z" fill="#8f4439"/>
  </g>
  <g id="town-home" stroke="#e9b579" stroke-width="2">
    <path d="M-29 0h58v-35L0-56l-29 21Z" fill="#85404b"/>
    <path d="M-20 0v-20h9V0m5-15h10v-10H-6Zm19 0h10v-10H13ZM-4-33h8v-8H-4Z" fill="#ffda87"/>
    <path d="M-36-30l36-35 36 35H25L0-52l-25 22Z" fill="currentColor"/>
  </g>
  <g id="town-tent" stroke="#efbf83" stroke-width="1.7">
    <path d="M-25 0v-32h50V0ZM-28 0v-11h56V0Z" fill="#753943"/>
    <path d="M-22-47h44l9 23h-62Z" fill="currentColor"/>
    <path d="M-11-46h8v21h-13Zm22 0H3v21h13Z" stroke="none" fill="#ffe1ad"/>
    <path d="M-19-15h7m8 0h7m8 0h7" stroke-width="6" stroke="#ffbf5b"/>
  </g>
  <g id="town-lamp">
    <path d="M0 0v-30" stroke="#b48867" stroke-width="4"/>
    <circle cy="-32" r="21" fill="url(#town-shine)"/>
    <path d="M0-44l7 7-2 12H-5l-2-12Z" fill="#ffe7a4" stroke="#955e44" stroke-width="2"/>
  </g>
  <g id="town-blade">
    <path d="M0 0v-48h13v30H0" fill="#ffdb99" stroke="#b3714d" stroke-width="2.8"/>
    <path d="M0-26h13M0-33h13M0-40h13" stroke="#c3865d" stroke-width="2"/>
  </g>
</defs>`;

function stamp(
  name: string,
  x: number,
  y: number,
  scale = 1,
  color = "#cf485b",
) {
  return `<use href="#town-${name}" transform="translate(${x} ${y}) scale(${scale})" color="${color}"/>`;
}

function horizon() {
  const pines = Array.from({ length: 44 }, (_, i) =>
    stamp(
      "tree",
      i * 19 - 9,
      127 + 12 * Math.sin(0.29 * i),
      0.66 + 0.19 * Math.sin(5.2 * i),
    ),
  ).join("");
  return `
    <rect width="800" height="440" fill="url(#town-dusk)"/>
    <rect width="800" height="128" fill="url(#town-stars)"/>
    <g class="map-moon">
      <circle cx="694" cy="48" r="42" fill="#ffdc91" opacity=".14"/>
      <circle cx="694" cy="48" r="29" fill="#ffe1a0"/>
    </g>
    <path fill="#504574" d="M0 28L56 84 135 37 272 119 480 69 588 101 650 49 710 86 793 26 800 30V152H0Z"/>
    <path fill="#8670a1" d="M79 70l56-33 45 27-43-13-7-8-10 15ZM610 82l40-33 26 16-21-5-8-4ZM745 60l48-34-6 15Z"/>
    <path fill="url(#town-meadow)" d="M0 126Q82 90 266 106T602 101T800 114V440H0Z"/>
    ${pines}
    ${stamp("balloon", 206, 106, 0.98)}
    ${stamp("balloon", 116, 89, 0.67, "#287693")}
    ${stamp("balloon", 583, 95, 0.82, "#864cab")}
    ${stamp("balloon", 638, 71, 0.43, "#cc5e3a")}`;
}

function streets() {
  const roads =
    "M400 48V398M134 335V172Q134 132 184 132H616Q666 132 666 172V335M134 334Q169 292 196 292H604Q631 292 666 334M196 292V259M604 292V259M134 215H666";
  const border = Array.from({ length: 18 }, (_, i) => {
    const x = 18 + 14 * Math.sin(i * 1.35);
    const tree = i % 3 ? "tree" : "bloom";
    const y = 147 + i * 14;
    return stamp(tree, x, y, 0.66) + stamp(tree, 800 - x, y, 0.86);
  }).join("");
  const lamps = [196, 235, 274, 310, 490, 526, 565, 604]
    .map((x) => stamp("lamp", x, 145, 0.84))
    .join("");
  return `
    <path d="${roads}" fill="none" stroke="#1b344c" stroke-width="18"/>
    <path d="${roads}" fill="none" stroke="#a08273" stroke-width="12"/>
    <path d="${roads}" fill="none" stroke="#ffdd96" stroke-width="2.6" stroke-dasharray="2 7"/>
    ${border}${lamps}
    ${[83, 165, 237, 306, 494, 563, 635, 717].map((x, i) => stamp(i % 3 ? "bloom" : "tree", x, 371, 0.82)).join("")}
    <path d="M0 422H800" stroke="#18324a" stroke-width="36"/>
    <path d="M0 422H800" stroke="#b27c5b" stroke-linecap="butt" stroke-width="21" stroke-dasharray="4 7"/>
    <path d="M0 416H800M0 428H800" stroke="#efc693" stroke-width="3"/>`;
}

function square() {
  const shops = [178, 236, 278, 522, 564, 622]
    .map((x, i) =>
      stamp(
        "home",
        x,
        211,
        i === 1 || i === 4 ? 1 : 0.73,
        i % 2 ? "#9b3b58" : "#284577",
      ),
    )
    .join("");
  return `
    ${shops}
    <g transform="translate(400,172) scale(0.68)">
      <path d="M-25 40l9-56h32l9 56Z" fill="#d3996a" stroke="#f8d89a" stroke-width="2"/>
      <path d="M-22-15L0-36 22-15Z" fill="#983754" stroke="#fedc91" stroke-width="2"/>
      <g transform="rotate(39)">
        ${[0, 90, 180, 270].map((angle) => `<use href="#town-blade" transform="rotate(${angle})"/>`).join("")}
      </g>
      <circle r="6" fill="#8e4955" stroke="#ffdba4" stroke-width="3"/>
    </g>
    ${stamp("bloom", 310, 283, 0.65)}${stamp("bloom", 490, 283, 0.65)}
    <g transform="translate(400,276) scale(.93)" stroke="#b2ecf6" stroke-width="2">
      <ellipse rx="46" ry="16" fill="#357898"/>
      <ellipse cy="-4" rx="39" ry="10" fill="#69c7d7"/>
      <path d="M-5-4v-18h10v18Z" fill="#f3c080" stroke="#70494e"/>
      <ellipse cy="-23" rx="18" ry="6" fill="#69c7d7"/>
      <path d="M0-24Q-20-50-25-6M0-24Q20-50 25-6M0-44v20M-9-4q-12-20-22 0M9-4q12-20 22 0" fill="none"/>
    </g>
    ${stamp("tent", 80, 219, 0.96)}
    ${stamp("tent", 104, 269, 0.85, "#1b816f")}
    ${stamp("tent", 74, 313, 0.8, "#a55393")}
    ${stamp("bloom", 113, 166, 0.86)}
    <g transform="translate(712,233)" stroke="#ffd69b" stroke-width="2.5">
      <ellipse cy="28" rx="42" ry="16" fill="#428a99"/>
      <path d="M-26 6v-36h52V6m-36 0v-36m20 36v-36M-32 6h64" fill="none"/>
      <path d="M-34-29l34-29 34 29Z" fill="#964566"/>
      <path d="M0-58l13 29h-26Z" fill="#d56981"/>
    </g>
    ${stamp("bloom", 674, 192, 0.88)}
    ${stamp("bloom", 696, 307, 1.04)}${stamp("bloom", 736, 296, 0.78)}`;
}

function locomotive() {
  const wheels = [10, 58, 87, 135, 171, 202, 229]
    .map(
      (x) =>
        `<circle cx="${x}" r="8" fill="#24324c"/><circle cx="${x}" r="2" fill="#ffc16b"/>`,
    )
    .join("");
  const carriages = [0, 77]
    .map(
      (x) =>
        `<g transform="translate(${x},0)">
      <rect x="0" y="-34" width="70" height="28" fill="#973049" rx="4"/>
      <path d="M5-31h60M4-11h62" stroke="#e88449"/>
      <path d="M8-21H65" stroke="#ffde84" stroke-linecap="butt" stroke-width="10" stroke-dasharray="11 4"/>
    </g>`,
    )
    .join("");
  return `<g transform="translate(537 409) scale(.91)" stroke="#ffcd83" stroke-width="1.8">
    <g fill="#e1dcf5" stroke="none" opacity=".8">
      <ellipse cx="176" cy="-56" rx="26" ry="7"/>
      <ellipse cx="203" cy="-52" rx="15" ry="6"/>
      <circle cx="221" cy="-47" r="4"/>
    </g>
    <path d="M5-7H240" stroke-width="4"/>
    ${carriages}
    <path d="M153-6v-36h33v16h48v19h-80Z" fill="#bc4252"/>
    <path d="M149-42h41v-5h-41Zm47 16v-8h8v8Zm20 0v-10l-4-4h18l-4 4v10Z" fill="#273b5d"/>
    <path d="M160-34h18v14h-18Z" fill="#ffcc72"/>
    <path d="M169-34v14M190-25v17M225-25v17" stroke="#eaa961"/>
    ${wheels}
    <path d="M171 0h58" stroke-width="3"/>
  </g>`;
}

function illustration() {
  return `<svg class="relief" aria-hidden="true" viewBox="0 0 800 440" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
    ${symbols}${horizon()}${streets()}${square()}${locomotive()}
  </svg>`;
}

export function townMap(pos: Point, heading: number): string {
  const { left, top, here } = locate(pos);
  const marker = `<i class="you" title="Ты здесь" style="left:${here ? 50 : left}%;top:${here ? 50 : top}%;rotate:${-heading}rad"></i>`;
  const stops = townStops
    .map((id) => {
      const { title, icon: symbol } = landmarks[id];
      const action = id === "platform" ? "station" : "town-" + id;
      const [x, y] = signs[id];
      const nearby = here === id;
      return `<button type="button" class="atlas-stop" data-action="${action}"
      style="left:${x}%;top:${y}%"${nearby ? ' aria-current="location"' : ""}>
      <i>${nearby ? marker : icon(symbol)}</i><b>${title}</b>
    </button>`;
    })
    .join("");
  return `<div class="atlas atlas-town">
    ${illustration()}
    <i class="rose">${icon("compass")}</i>
    ${stops}
    ${here ? "" : marker}
  </div>
  <div class="legend">Выбери место и иди по стрелке.</div>`;
}
