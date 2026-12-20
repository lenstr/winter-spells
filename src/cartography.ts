import { distance, siteIds, sites, type Point, type Site } from "./land";

// Open space between the four wings of the castle so every caption is legible.
export const pins: Record<Site, [number, number]> = {
  crystals: [13, 13],
  hall: [50, 11],
  mill: [87, 13],
  owls: [29, 29],
  garden: [71, 29],
  stars: [22, 48],
  yard: [50, 43],
  bells: [78, 48],
  perch: [50, 64],
  hut: [24, 66],
  brew: [10, 85],
  stones: [31, 85],
  station: [51, 85],
  pitch: [69, 85],
  lake: [73, 66],
  meadow: [88, 85],
  forest: [90, 60],
  road: [89, 32],
};

export function mapPosition(pos: Point) {
  function project(p: Point) {
    return [50 + p.x * 0.65, 40 + p.z * 0.74];
  }
  // Blend the local distortion of each illustrated landmark into the
  // world projection. The marker tracks movement even between destinations.
  const [x, y] = project(pos);
  let sx = 0,
    sy = 0,
    total = 0.001;
  for (const id of siteIds) {
    // The path past the bridge is compressed into the southeast of
    // the illustrated map. Do not bend the castle around this far pin.
    if (id === "meadow" || id === "forest" || id === "pitch") {
      continue;
    }
    const reference = sites[id];
    const weight = 1 / Math.max(0.001, distance(pos, reference) ** 2);
    const [u, v] = project(reference);
    sx += (pins[id][0] - u) * weight;
    sy += (pins[id][1] - v) * weight;
    total += weight;
  }
  const clamp = (n: number) => Math.min(97, Math.max(3, n));
  const u = clamp(x + sx / total);
  const v = clamp(y + sy / total);
  if (pos.z <= sites.station.z) {
    return [u, v];
  }
  const span = sites.meadow.z - sites.stones.z;
  const progress = (pos.z - sites.stones.z) / span;
  const bend = Math.min(1, (pos.z - sites.station.z) / 68);
  const along = pins.stones[0] + (pins.meadow[0] - pins.stones[0]) * progress;
  const across = pins.stones[1] + (pins.meadow[1] - pins.stones[1]) * progress;
  const roadX = u + (along + pos.x * 0.044 - u) * bend;
  const roadY = v + (across - pos.x * 0.055 - v) * bend;
  if (pos.z > 108 && pos.z < 191 && pos.x > 3) {
    const weight = Math.min(
      1,
      (pos.x - 3) / 12,
      (pos.z - 108) / 15,
      (191 - pos.z) / 18,
    );
    const [left, top] = pins.pitch;
    return [
      clamp(roadX + (left + (pos.x - sites.pitch.x) * 0.07 - roadX) * weight),
      clamp(roadY + (top + (pos.z - sites.pitch.z) * 0.17 - roadY) * weight),
    ];
  }
  if (pos.x < 0 && pos.z > 205 && pos.z < 333) {
    const influence = Math.min(
      1,
      -pos.x / 11,
      (pos.z - 205) / 30,
      (333 - pos.z) / 30,
    );
    const [fx, fy] = pins.forest;
    return [
      clamp(pins.meadow[0] + (fx - pins.meadow[0]) * influence),
      clamp(pins.meadow[1] + (fy - pins.meadow[1]) * influence),
    ];
  }
  return [clamp(roadX), clamp(roadY)];
}

function use(name: string, x: number, y: number, scale = 1) {
  return `<use href="#cart-${name}" transform="translate(${x} ${y}) scale(${scale})"/>`;
}

function forest() {
  const groves = [
    [19, 123, 5, 4],
    [119, 146, 4, 3],
    [682, 137, 4, 4],
    [772, 103, 4, 4],
    [33, 279, 7, 5],
    [275, 264, 4, 2],
    [501, 247, 4, 3],
    [760, 308, 5, 5],
    [120, 380, 6, 3],
    [224, 408, 8, 2],
    [583, 391, 6, 3],
    [727, 404, 8, 2],
  ];
  let seed = 814;
  function next() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  let trees = "";
  for (const [x, y, cols, rows] of groves) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (next() < 0.17) {
          continue;
        }
        const left = x + (col - cols / 2) * 15 + next() * 9;
        const top = y + (row - rows / 2) * 17 + next() * 15;
        trees += use(
          "pine",
          Math.round(left),
          Math.round(top),
          +(0.67 + next() * 0.78).toFixed(2),
        );
      }
    }
  }
  return trees;
}

const definitions = `
  <defs>
    <linearGradient id="cart-winter" x2="0" y2="1">
      <stop stop-color="#13234b"/><stop offset=".27" stop-color="#50608a"/>
      <stop offset=".56" stop-color="#345679"/><stop offset="1" stop-color="#182e53"/>
    </linearGradient>
    <linearGradient id="cart-water" x2=".8" y2="1">
      <stop stop-color="#63c6df"/><stop offset=".52" stop-color="#3084aa"/><stop offset="1" stop-color="#21457e"/>
    </linearGradient>
    <pattern id="cart-specks" width="79" height="51" patternUnits="userSpaceOnUse">
      <path d="M8 13h1m11 10h.2M44 5h.3m13 26h.5M33 44h.2m38-2h1" fill="none" stroke="#fdedcc" stroke-width="2" opacity=".39"/>
      <path d="M28 11l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#ffdd9b" opacity=".63"/>
    </pattern>
    <pattern id="cart-hatch" width="4" height="4" patternUnits="userSpaceOnUse">
      <path d="M0 4L4 0" stroke="#bbccef" opacity=".094"/>
    </pattern>
    <g id="cart-pine" class="map-miniature">
      <ellipse cx="2" cy="0" rx="8" ry="2" fill="#1d3153" opacity=".62"/>
      <path d="M0 0v-8" stroke="#cca576" stroke-width="2"/>
      <path d="M0-29L-6-16l3-1-5 8 4-2-6 8 10-2 10 2-6-8 4 2-5-8 3 1Z" fill="var(--pine, #112f48)" stroke="#83a6b0" stroke-width=".58"/>
      <path d="M0-28l-5 11 5-4 5 4ZM-3-16l-4 6 6-4 7 3-6-6Zm-4 10 7-5 8 7-8-4Z" fill="var(--treetops, #a6c5dc)"/>
      <path d="M0-22v17l7 1-5-6 4 1-4-7 3 1Z" fill="var(--shadow, #284c62)" opacity=".8"/>
    </g>
    <g id="cart-peak">
      <path d="M-104 0-58-47-51-45-10-99 4-115 30-73 38-79 103 0Z" fill="#40567c" stroke="#9eb1cd" stroke-width="1.2"/>
      <path d="M4-115-9-56-24-36-14-44-65 0H44L10-69 27-48Z" fill="#213960"/>
      <path d="M-44-54 4-115 30-73 14-83 20-67 4-92-4-72-9-80-30-53-24-69Z" fill="#c6d6ed"/>
      <path d="M-84-19-58-47-45-41-57-40-60-33-64-35ZM30-69 38-79 74-35 45-59 40-57 37-68Z" fill="#90acce"/>
      <path d="M-69-12-29-44M-51-6-20-35M-9-55 1-77M21-38 0-71M39-35 52-17" stroke="#c1cbea" opacity=".43"/>
    </g>
    <g id="cart-spire" stroke="#d3ac74" stroke-width="1.08">
      <path d="M-11 0v-47h22V0" fill="#536483"/>
      <path d="M2-46h9V0H2" fill="#182c51" stroke="none"/>
      <path d="M-14-48 0-90 14-48Z" fill="#24375d"/>
      <path d="M-14-48 0-90-4-55 6-59 14-48" fill="#bed0ef" stroke="none"/>
      <path d="M-13-43h26M-12-26h24M0-90v-13l18 4-18 5" fill="#c54959"/>
      <path d="M-5-30v-8m10 8v-8M0-12v-8" stroke="#ffda91" stroke-width="3"/>
    </g>
  </defs>`;

function castle() {
  return `<g transform="translate(400 137)" stroke="#d4b481" stroke-width="1.2">
    <path d="M-196 0h392l-63-54-28 4-38-31-56 17-92-1-38 16-23-9Z" fill="#1d3657"/>
    ${[-165, -127, -79, -48, 48, 79, 127, 165].map((x, i) => use("spire", x, -8, [0.65, 0.83, 1.1, 0.87, 0.87, 1.1, 0.83, 0.65][i])).join("")}
    <path d="M-155 6v-36h88v-13H67v13h88V6Z" fill="#243654"/>
    <path d="M-150-24h300M-165 6h330M-164 10h328" fill="none"/>
    <path d="${Array.from({ length: 25 }, (_, i) => `M${i * 12 - 144} -5v-11`).join("")}" stroke="#ffc477" stroke-width="4"/>
    ${[-104, 104].map((x) => use("spire", x, 11, 0.65)).join("")}
    <path d="M-39 6v-39L0-69 39-33V6Z" fill="#42517b"/>
    <path d="M-14 6V-7Q-14-20 0-27Q14-20 14-7V6Z" fill="#e69a54"/>
    <path d="M0-25V6m-11-18 11 11 11-11" stroke="#fff1ba"/>
    <path d="M-31 6-54 42H54L31 6Z" fill="#2a3c62"/>
    <path d="M-36 13h72m-76 6h80m-84 6h88m-92 7h96" stroke="#a9b5cf"/>
  </g>`;
}

function pictograms() {
  return `<g stroke="#ecd29b" stroke-width="1.5" fill="#1c3554">
    <g transform="translate(62 99)">
      <path d="M-28 6-36-24-29-35-16-26-8 7M-9 5-17-41-8-58 5-45 8 1M-4 7 10-26 20-31 23-22 8 7Z" fill="#58b9cf"/>
      <path d="M-8 6-8-58M-29-35-19 6M20-31 3 6M-17-41-8-34 5-45" fill="none" stroke="#c2fbfc"/>
    </g>
    <g transform="translate(743 100)"><g class="map-miniature">
      <path d="M-21 0-14-51 0-68 14-51 21 0Z" fill="#697696"/>
      <path d="M-23-49 0-72 23-49ZM-8 0v-16Q0-25 8-16V0" fill="#172944"/>
      <path d="M-1-27v-8" stroke="#ffcd78" stroke-width="6"/>
      <g transform="translate(0 -45) rotate(34)">
        ${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a})" d="M0 0V-38H-8V-12H0" fill="#d2e3ff"/>`).join("")}
      </g>
    </g></g>
    <g transform="translate(121 304)"><g class="map-miniature">
      <path d="M-30 0v-34L0-60l31 26V0Z" fill="#72545b"/>
      <path d="M-23-40v-19h8v13M-38-31 0-68 38-31l-9-1L0-55-29-31Z" fill="#d2e3ff"/>
      <path d="M-7 0v-19q7-10 14 0V0" fill="#1b2c47"/>
      <path d="M-19-11v-10m38 10v-10M0-30v-8" stroke="#ffd277" stroke-width="7"/>
      <path d="M-18-62q-19-7-8-16t-11-17" fill="none" opacity=".65"/>
    </g></g>
    <g transform="translate(548 374) rotate(-8)" fill="#204b44">
      <ellipse rx="65" ry="24"/>
      <ellipse rx="55" ry="18" stroke="#fff1b1"/>
      <path d="M0 -18V18M-45 0v-24M45 0v-24" stroke-width="2.4"/>
      <g fill="none" stroke="#ffe096" stroke-width="3">
        <circle cx="-45" cy="-31" r="7"/><circle cx="45" cy="-31" r="7"/>
      </g>
    </g>
    <g transform="translate(405 380) rotate(5)">
      <path d="M-50 13V-14H50V13H43V3a8 8 0 0 0-16 0v10H19V3a8 8 0 0 0-16 0v10H-4V3a8 8 0 0 0-16 0v10H-27V3a8 8 0 0 0-16 0v10Z" fill="#7984a1" stroke="#ded5b4"/>
      <path d="M-56-15H55" stroke="#ffd28a" stroke-width="4"/>
    </g>
    <g transform="translate(248 371) scale(.8)">
      <ellipse rx="87" ry="29" fill="#304768"/>
      <ellipse rx="78" ry="24" fill="none" stroke-dasharray="1 5"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return `<path transform="translate(${Math.round(83 * Math.cos(a))} ${Math.round(26 * Math.sin(a))})" d="M-4 2-5-16 0-19 5-16 4 2Z" fill="#8ca3b5"/>`;
      }).join("")}
    </g>
  </g>`;
}

export function relief() {
  const roads =
    "M400 131V285Q400 330 296 371M230 132H570M171 212Q273 220 400 191Q527 220 628 212M400 284Q290 279 184 308T84 200L104 57M400 284Q496 280 548 311M400 284Q526 209 715 227Q766 230 721 137L696 57M184 308Q225 387 400 377Q532 396 609 325M296 371Q400 346 488 369Q560 382 680 370M656 372C726 343 749 323 720 264";
  return `<svg class="relief" viewBox="0 0 800 440" preserveAspectRatio="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    ${definitions}
    <rect width="800" height="440" fill="url(#cart-winter)"/>
    <g class="map-moon">
      <circle cx="532" cy="47" r="30" fill="#ffddb0"/>
      <circle cx="532" cy="47" r="36" fill="none" stroke="#ffcd9e" opacity=".47"/>
      <path d="M518 23Q496 48 521 68T562 47Q557 64 527 55T518 23Z" fill="#e1a97b" opacity=".42"/>
      <circle cx="545" cy="33" r="5" fill="#ecc09b"/>
      <circle cx="551" cy="42" r="2" fill="#ecc09b"/>
    </g>
    ${[0, 149, 259, 385, 490, 635, 784].map((x, i) => use("peak", x, 119, [0.92, 0.83, 1, 0.71, 0.65, 0.92, 0.74][i])).join("")}
    <path d="M0 94Q83 81 171 111T342 122Q465 96 582 108T800 97V440H0Z" fill="#314b6d"/>
    <path d="M0 134Q75 124 200 151T407 147T752 146L800 164V412H0Z" fill="#416180"/>
    <path d="M0 279Q179 185 323 230T606 227T800 219V440H0Z" fill="#243e5e"/>
    <path d="M0 344Q121 273 252 309T552 353T800 343V440H0Z" fill="#2f4d6c"/>
    <path d="M0 395Q157 355 302 399T574 393T800 386V440H0Z" fill="#182d50"/>
    <g stroke="#b7cde6" fill="none" opacity=".28" stroke-width="1.2">
      <path d="M0 288Q173 194 323 237T606 236T800 228M0 296Q173 202 323 245T606 244T800 236"/>
      <path d="M0 351Q121 280 252 316T552 360T800 350M0 402Q157 362 302 406T574 400T800 393"/>
    </g>
    <rect width="800" height="440" fill="url(#cart-hatch)"/>
    <rect width="800" height="440" fill="url(#cart-specks)"/>
    ${forest()}
    ${castle()}
    <path d="M689 313C771 315 675 370 755 374S795 427 836 391" stroke="#709ab8" stroke-width="7" fill="none"/>
    <path d="M540 278Q575 248 614 261T678 270Q737 301 677 336L643 339Q612 373 551 336T540 278Z" stroke="#b9dae3" stroke-width="3" fill="url(#cart-water)"/>
    <path d="M561 293h22l-5 7h-17m72 18 32-17h-9l23-15m-64 61 24-19h21l17-10" stroke="#b9e8ff" fill="none"/>
    <path d="${roads}" stroke="#162b49" stroke-width="7" fill="none" opacity=".55"/>
    <path d="${roads}" stroke="#ffce78" stroke-width="2.7" fill="none" stroke-dasharray="2 6" opacity=".94"/>
    ${pictograms()}
    ${engine(372, 350, 0.47)}
    <path d="M350 354H453M350 359H454" fill="none" stroke="#f6ca7a" stroke-width="1.7"/>
    </svg>`;
}

// A small etched steam engine also appears on the line diagram.
function engine(x: number, y: number, scale: number) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="#20334d" stroke="#f6ca7a" stroke-width="2">
    <g fill="#e1cef6" stroke="none" opacity=".8">
      <ellipse cx="-51" cy="-69" rx="39" ry="9"/>
      <ellipse cx="-21" cy="-66" rx="32" ry="10"/>
      <ellipse cx="9" cy="-61" rx="18" ry="9"/>
      <circle cx="23" cy="-53" r="7"/>
    </g>
    <path d="M-59 0v-42h37v13h62v21H-20V0Z" fill="#a72d44"/>
    <path d="M-63-42h45v-6h-45ZM19-29v-10l-4-7h17l-4 7v10M-4-29v-9h9v9" fill="#263353"/>
    <path d="M-52-22v-13h20v13Z" fill="#ffce78"/>
    <path d="M-42-22v-13M-18-27v16M11-27v16M35-27v16M-62-8h104l11 12H41" fill="none"/>
    <path d="M43-29l28-8v22L43-21Z" fill="#ffda87" opacity=".23" stroke="none"/>
    <circle cx="43" cy="-25" r="4" fill="#fff3bf"/>
    ${[-47, -20, 7, 30].map((cx) => `<circle cx="${cx}" cy="1" r="10"/><circle cx="${cx}" cy="1" r="4" fill="#d58b55"/>`).join("")}
    <path d="M-47 1H7" fill="none" stroke="#ffdb99" stroke-width="3"/>
  </g>`;
}

function sky() {
  return `${definitions}
    <rect width="800" height="440" fill="url(#cart-winter)"/>
    ${[20, 128, 265, 365, 493, 683, 783].map((x, i) => use("peak", x, 144, 1 + 0.18 * Math.cos(i))).join("")}
    <path d="M0 126Q160 63 328 118T612 118T800 135V440H0Z" fill="#2f4467"/>
    <rect width="800" height="440" fill="url(#cart-specks)"/>
    <g class="map-moon">
    <circle cx="688" cy="68" r="39" fill="#ffda90" opacity=".15"/>
    <circle cx="688" cy="68" r="31" fill="#ffe1a4"/>
    <path d="M680 38a29 29 0 0 0 21 55q-42 14-45-24Q655 46 680 38" fill="#e9b879"/>
    </g>`;
}

function tower(x: number, y: number) {
  return `<g transform="translate(${x} ${y})" stroke="#dfae75" stroke-width="1.5">
    <path d="M-65 0V-49L0-108L65-49V0" fill="#44507a"/>
    <path d="M-78-47L0-119L78-47H61L0-102L-61-47Z" fill="#1e2954"/>
    <path d="M0-120v-20l36 6-36 8Z" fill="#c24456"/>
    ${[-33, 0, 33].map((offset) => `<path d="M-8 0V-46Q0-67 8-46V0" transform="translate(${offset} ${offset ? 18 : 0})" fill="#ffbf6a" stroke="#252747" stroke-width="3"/>`).join("")}
    ${[-1, 1].map((side) => use("spire", side * 85, 5, 0.93)).join("")}
  </g>`;
}

export function castlePlan() {
  const decks = [184, 285, 387];
  return `<svg class="relief" aria-hidden="true" viewBox="0 0 800 440" preserveAspectRatio="none" stroke-linejoin="round">
    ${sky()}
    ${forest()}
    ${tower(166, 154)}${tower(634, 154)}
    <path d="M65 394V113h245L400 46l90 67h245v281Z" fill="#374060" stroke="#d3a268" stroke-width="3"/>
    <path d="M303 113L400 39l97 74" fill="none" stroke="#ffdc8c" stroke-width="4"/>
    <path d="M72 120h656v270H72Z" fill="url(#cart-hatch)"/>
    ${decks
      .map(
        (y) => `<g transform="translate(0 ${y})">
      <path d="M56 0H744M56 6H744" stroke="#c19369" stroke-width="2"/>
      <path d="M396-38H154M404-38H646" stroke="#ffc86f" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 7"/>
      ${[89, 337, 463, 711]
        .map(
          (x) => `<g transform="translate(${x} -1)">
        <path d="M-12 0V-46Q0-77 12-46V0" fill="#ffb663" stroke="#252747" stroke-width="4"/>
        <path d="M0-57V0M-12-34H12" stroke="#623a48" stroke-width="3"/>
      </g>`,
        )
        .join("")}
    </g>`,
      )
      .join("")}
    ${[58, 742].map((x) => `<rect x="${x - 13}" y="119" width="26" height="281" fill="#222e50" stroke="#d9b786"/>${use("spire", x, 132, 1.3)}`).join("")}
    <path d="M377 401V119H423V401" fill="#142448" stroke="#c49a76" stroke-width="2"/>
    ${Array.from({ length: 28 }, (_, i) => `<path d="M380 ${126 + i * 10}h40" stroke="#917c78" stroke-width="2"/>`).join("")}
    <g transform="translate(400 83)"><g class="map-moon">
      <circle r="30" fill="#ffc676" stroke="#322e53" stroke-width="4"/>
      <circle r="25" fill="#ffe6aa" stroke="#813e2d" stroke-width="3" stroke-dasharray="2 5"/>
      <path d="M-12 -9L0 0L17 -13" stroke="#38223b" stroke-width="4" stroke-linecap="round" fill="none"/>
    </g></g>
    <path d="M0 398Q379 361 800 400V440H0Z" fill="#152845"/>
  </svg>`;
}

function town(x: number, y: number) {
  return `<g transform="translate(${x} ${y})" stroke="#ffdf94" stroke-width="1.2">
    ${[-78, -42, 0, 44, 84]
      .map(
        (pos, i) => `<g transform="translate(${pos},${-17 * (i % 2)})">
      <path d="M-22 0V-37H22V0Z" fill="#b2615f"/>
      <path d="M-28-36L0-72L28-36Z" fill="#48284e"/>
      <path d="M-11-25v14M11-25v14M0-50v9" stroke="#ffe284" stroke-width="6"/>
    </g>`,
      )
      .join("")}
    ${use("spire", 26, -11, 0.99)}
  </g>`;
}

export function railPlan() {
  const tracks =
    "M400 144C393 188 208 178 199 287M400 144C407 188 592 178 601 287";
  return `<svg class="relief" aria-hidden="true" viewBox="0 0 800 440" preserveAspectRatio="none" stroke-linejoin="round">
    ${sky()}
    <path d="M0 219Q115 103 344 191T800 190V440H0" fill="#284863"/>
    <path d="M0 266Q269 156 504 211T800 173V440H0" fill="#193b50"/>
    ${forest()}
    <g fill="none">
      <path d="${tracks}" stroke="#132038" stroke-width="14"/>
      <path d="${tracks}" stroke="#eeb074" stroke-width="11" stroke-dasharray="3 7"/>
      <path d="${tracks}" stroke="#ffda87" stroke-width="6"/>
      <path d="${tracks}" stroke="#283048" stroke-width="3"/>
    </g>
    <g transform="translate(400 83)">
      <path d="M-198 0H198V48H181V30a22 18 0 0 0-44 0V48H124V30a22 18 0 0 0-44 0V48H67V30a22 18 0 0 0-44 0V48H-23V30a22 18 0 0 0-44 0V48H-80V30a22 18 0 0 0-44 0V48H-137V30a22 18 0 0 0-44 0V48H-198Z" fill="#48557a" stroke="#bfa88d" stroke-width="2"/>
      <path d="M-202 0H202" stroke="#ffd277" stroke-width="5"/>
      ${use("spire", -162, 14, 0.72)}${use("spire", 162, 14, 0.72)}
    </g>
    <g class="map-miniature">${engine(400, 69, 0.84)}</g>
    <path d="M0 299Q168 240 409 318V440H0" fill="#26465e"/>
    <path d="M800 260Q582 232 349 358V440H800" fill="url(#cart-water)"/>
    ${town(620, 256)}
    <path d="M487 257l11-63h16l10 63Z" fill="#e1c4a0" stroke="#432e50" stroke-width="2"/>
    <path d="M492 194h28v-15l-14-14-14 14Z" fill="#b74656" stroke="#e6b974" stroke-width="2"/>
    <path d="M495 181h22v10h-22Z" fill="#ffe692"/>
    <path d="M519 184L624 162V189L519 187Z" fill="#ffe692" opacity=".3"/>
    <path d="M528 277h38m95-5h47m-191 98h44m116 14h69m-56-86h51" stroke="#9eecfc" stroke-width="3"/>
    ${town(175, 275)}
    <path d="M0 265Q168 258 370 293T512 440H0Z" fill="#45655b"/>
    ${Array.from({ length: 44 }, (_, i) => {
      const x = 12 + ((i * 91) % 420);
      const y = 299 + ((i * 37) % 120);
      return `<path transform="translate(${x} ${y})" d="M0 0Q-16-3-7-10Q-4-22 0-11Q4-22 7-10Q16-3 0 0" fill="${i % 2 ? "#efb3d4" : "#ffe694"}"/>`;
    }).join("")}
  </svg>`;
}
