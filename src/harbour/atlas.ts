import { icon } from "../icons";
import type { Point } from "../land";
import { townX } from "../rail/journey";
import { harbourKeys, harbourStops, type HarbourStop } from "./plan";

// Keep the narrow gangways and the two stops on the square distinct even
// on a small screen. All label centres are percentages of the artwork.
const pins: Record<HarbourStop, [number, number]> = {
  platform: [50, 90],
  moon: [50, 74],
  promenade: [50, 46],
  beacon: [36, 31],
  pier: [65, 20],
  shells: [17.8, 69],
  coral: [82.2, 69],
};

function locate(pos: Point) {
  const x = pos.x - townX(1);
  let here: HarbourStop | undefined;
  let nearest = 3.8;
  let left = 0;
  let top = 0;
  let weight = 0;
  // Blend the little displacements of the illustrated landmarks. On the
  // final steps towards each one the arrow converges on its own button.
  for (const id of harbourKeys) {
    const spot = harbourStops[id];
    const dx = x - spot.x;
    const dz = pos.z - spot.z;
    const gap = Math.hypot(dx, dz);
    if (gap < nearest) {
      nearest = gap;
      here = id;
    }
    const w = 1 / Math.max(0.01, gap * gap);
    left += w * (pins[id][0] + dx * 0.857);
    top += w * (pins[id][1] + dz * 1.16);
    weight += w;
  }
  const clamp = (v: number) => Math.min(96, Math.max(4, v / weight));
  const u = clamp(left);
  const v = clamp(top);
  // The landing spot beside the clock projects onto the end of its name.
  // Use that pin's icon slot while crossing a label, without announcing
  // arrival until the player has actually reached the landmark.
  const markerHost =
    here ??
    harbourKeys.find((id) => {
      const [x, y] = pins[id];
      return Math.abs(x - u) < 16 && Math.abs(y - v) < 8;
    });
  return { here, markerHost, left: u, top: v };
}

const defs = `<defs>
  <linearGradient id="bay-dusk" x2="0" y2="1">
    <stop stop-color="#16174c"/><stop offset=".46" stop-color="#644783"/><stop offset="1" stop-color="#f6a090"/>
  </linearGradient>
  <linearGradient id="bay-water" x2=".1" y2="1">
    <stop stop-color="#3b629b"/><stop offset=".24" stop-color="#2e6992"/>
    <stop offset=".82" stop-color="#15455e"/><stop offset="1" stop-color="#142d4b"/>
  </linearGradient>
  <linearGradient id="bay-quay" x2="0" y2="1">
    <stop stop-color="#527689"/><stop offset=".6" stop-color="#284863"/><stop offset="1" stop-color="#172946"/>
  </linearGradient>
  <radialGradient id="bay-glow">
    <stop stop-color="#ffebaa"/><stop offset=".34" stop-color="#ffd38d" stop-opacity=".6"/>
    <stop offset="1" stop-color="#ffbd79" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="bay-pearl" cx=".35" cy=".28" r=".75">
    <stop stop-color="#fff"/><stop offset=".5" stop-color="#ffe2f2"/><stop offset="1" stop-color="#ac8ec9"/>
  </radialGradient>
  <linearGradient id="bay-rays">
    <stop stop-color="#ffe696" stop-opacity="0"/><stop offset=".5" stop-color="#fff9ae" stop-opacity=".95"/>
    <stop offset="1" stop-color="#ffe696" stop-opacity="0"/>
  </linearGradient>
  <pattern id="bay-stars" width="79" height="41" patternUnits="userSpaceOnUse" fill="#ffeac1">
    <circle cx="61" cy="21" r="1.15"/><circle cx="26" cy="35" r=".96"/>
    <circle cx="13" cy="6" r=".73"/><path d="M37 9l1 4 3 1-3 1-1 4-1-4-3-1 3-1Z"/>
  </pattern>
  <pattern id="bay-waves" width="121" height="36" patternUnits="userSpaceOnUse" fill="none" stroke="#7ee5e4" stroke-width="1.75" opacity=".55">
    <path d="M7 8h17m44-3h14m-30 6h7M29 22q6 5 12 0t12 0 12 0m-58 7h6m61-1h21m6-10h4"/>
  </pattern>
  <g id="bay-lamp">
    <path d="M0 0v-24" stroke="#4c2941" stroke-width="4"/>
    <circle cy="-23" r="19" fill="url(#bay-glow)"/>
    <path d="M0-33l6 7-2 10h-8l-2-10Z" fill="#ffe99d" stroke="#8c4c48" stroke-width="1.8"/>
  </g>
  <g id="bay-house" stroke="#f5d09c" stroke-width="1.7">
    <path d="M-19 0v-42L0-56l19 14V0Z" fill="currentColor"/>
    <path d="M-24-39L0-66l24 27h-7L0-56l-17 17Z" fill="#452f55"/>
    <path d="M-4-39v-7h8v7Zm-8 12h6v-8h-6Zm18 0h6v-8H6Zm-18 17h6v-8h-6Z" fill="#ffe8a0"/>
    <path d="M4 0v-17q5-6 10 0V0" fill="#382943"/>
    <path d="M-22-21h44" fill="none" stroke-width="3"/>
  </g>
  <g id="bay-red-coral" stroke="currentColor" fill="none">
    <path d="M0 0q1-22-6-38t-3-28m7 39q19 1 17-28M-4-35q-22 0-22-20M5-29q22 0 25-16" stroke-width="6.8"/>
    <path d="M14-41Q4-47 7-58M22-31l1-20m-30-1Q1-57 0-68m-14 31v-13" stroke-width="4.25"/>
    <path d="M0-2Q1-25-4-32M3-26q6-1 9-7" stroke-width="1.8" stroke="#ffeaab"/>
  </g>
  <g id="bay-star">
    <path d="M0-13 3-3 12 0 3 3 0 13-3 3-12 0-3-3Z" fill="#ffec94" stroke="#fff0b0" stroke-width="1.5"/>
  </g>
</defs>`;

function stamp(
  name: string,
  x: number,
  y: number,
  scale = 1,
  color = "#b04b6e",
) {
  return `<use href="#bay-${name}" transform="translate(${x} ${y}) scale(${scale})" color="${color}"/>`;
}

function sea() {
  const reflections = Array.from({ length: 15 }, (_, i) => {
    const x = 132 + Math.sin(i * 3.43) * 11;
    const half = 4 + (15 - i) * 1.57;
    return `<path d="M${x - half} ${72 + 6 * i}h${half * 2}" opacity="${0.82 - i * 0.041}"/>`;
  }).join("");
  return `
    <path d="M0 0H800V86H0Z" fill="url(#bay-dusk)"/>
    <path d="M0 0H800V78H0Z" fill="url(#bay-stars)"/>
    <g class="bay-moon">
      <circle cx="132" cy="37" r="58" fill="url(#bay-glow)"/>
      <circle cx="132" cy="37" r="23" fill="#ffedbd"/>
    </g>
    <path fill="#3c3a6a" d="M0 45l27-23 23 14 29-8 31 33 53-9 13-8 45-18 61 39 63-17 21 9 44-22 22 17 58-19 45 21 73-16 39 25 43-34 46 14 27-19 37 17V75H0Z"/>
    <path d="M0 57L38 44l31 12 30 3 21 9 69-9 50-8 80 13 51-6 44 6 46-9 47 10 54-13 57 11 66-7 32-8 19 5 65-19V76H0Z" fill="#27315a"/>
    <path d="M0 68H800V440H0Z" fill="url(#bay-water)"/>
    <path d="M0 68H800V440H0Z" fill="url(#bay-waves)"/>
    <g stroke="#ffe0a2" stroke-width="2.3">${reflections}</g>
    <path d="M68 73q6-6 14 0 8-7 14 0m323 25q9-8 18 0 8-7 16 0M704 45q6-5 12 0 6-5 12 0" fill="none" stroke="#ffd19e" stroke-width="2"/>
    <path d="M20 164q34-37 111-45t118 50m299-28q80 37 131-2t136-11" fill="none" stroke="#c1eef0" opacity=".58" stroke-width="2.5" stroke-dasharray="1 9"/>
    ${stamp("star", 87, 126, 0.66)}${stamp("star", 190, 124, 0.54)}${stamp("star", 730, 115, 0.73)}`;
}

function piers() {
  const boards = "M331 209V132M499 209V95H610";
  return `
    <path d="${boards}" stroke="#142d4c" stroke-width="28" fill="none"/>
    <path d="${boards}" stroke="#f4c27e" stroke-width="21" fill="none"/>
    <path d="${boards}" stroke="#98614f" stroke-width="15" fill="none"/>
    <path d="${boards}" stroke="#ce9360" stroke-width="13" stroke-dasharray="4 5" stroke-linecap="butt" fill="none"/>
    <g transform="translate(331 141)">
      <ellipse rx="47" ry="12" fill="#0b2f48"/>
      <path d="M-42-5l11-12 19-4 18 5 18-3 18 14L21 0h-54Z" fill="#657f93" stroke="#a9cec9" stroke-width="2"/>
      <g class="bay-beacon" stroke="#753645" stroke-width="2.1">
        <path d="M-21-10l10-65h22l10 65Z" fill="#ffedcd"/>
        <path d="M-19-24l2-14h34l2 14Zm5-30 2-11h24l2 11Z" fill="#db4b54" stroke="none"/>
        <path d="M-4-10v-9q4-6 8 0v9m-6-32v-8h4v8" fill="#24365c"/>
        <path d="M-16-73h32v-6h-32ZM-16-99L0-112l16 13Z" fill="#c45351"/>
        <path d="M-284-122L0-91l284-31v64L0-87l-284 29Z" fill="url(#bay-rays)" stroke="none" opacity=".61"/>
        <circle class="bay-pulse" cy="-89" r="33" stroke="none" fill="url(#bay-glow)"/>
        <path d="M-10-79v-18h20v18Z" fill="#fff3ac"/>
        <path d="M0-98v19" stroke="#c9854c"/>
      </g>
    </g>
    <g transform="translate(644 118)">
      <g class="bay-sloop">
        <ellipse rx="56" ry="6" fill="#154365"/>
        <path d="M-46-17h92L31-2h-56Z" fill="#aa4456" stroke="#ffdfa0" stroke-width="2"/>
        <path d="M-8-17v-79" stroke="#efbc7c" stroke-width="4"/>
        <path d="M-7-97l31 8-31 6Z" fill="#ff6464" stroke="#ffbb91"/>
        <path d="M-3-80Q10-69 40-28L-3-23q9-29 0-57Z" fill="#ffdfa2" stroke="#fff0ca" stroke-width="2"/>
        <path d="M-14-73q-26 20-30 50l30-2Z" fill="#adf0f3" stroke="#fff0cb" stroke-width="2"/>
        <path d="M5-59q10 8 18 22l-16 3Z" fill="#f3a476"/>
        <path d="M-68 1h38M14 4h35M-9 9h23" stroke="#a8ecf1" stroke-width="2.5"/>
      </g>
    </g>
    ${stamp("lamp", 312, 185, 0.75)}${stamp("lamp", 517, 155, 0.75)}`;
}

function market() {
  const booth = (x: number, y: number, colour: string) => `
    <g transform="translate(${x} ${y})" stroke="#f0c293" stroke-width="1.8">
      <path d="M-21 0v-33h42V0ZM-23-8h46V1h-46Z" fill="#774052"/>
      <path d="M-28-21l9-21h38l9 21q-5 8-11 0-6 8-11 0-6 8-12 0-5 8-11 0-6 8-11 0Z" fill="${colour}"/>
      <path d="M-16-20l6-21h6l-2 20q-6 7-10 1Zm32 0-6-21H4l2 20q6 7 10 1Z" fill="#ffddbd" stroke="none"/>
    </g>`;
  return `
    ${booth(82, 274, "#cf597d")}${booth(183, 276, "#8a6ccf")}
    <g transform="translate(132 270)">
      <g class="bay-shell" stroke="#ffcfbc" stroke-width="2">
        <path d="M-11 3C-53-16-45-36-30-32Q-35-49-16-47Q-2-66 16-47Q35-49 30-32C45-36 53-16 11 3Z" fill="#df6c92"/>
        <path d="M-30-32Q-17-30-9-5M-16-47l10 43M0-54v42M16-47L6-4M30-32Q17-30 9-5" fill="none"/>
        <path d="M-35-5q35 16 70 0Q0 24-35-5Z" fill="#fbad9b"/>
        <circle cy="-11" r="13" stroke="#fff3cd" fill="url(#bay-pearl)"/>
      </g>
    </g>
    ${stamp("star", 102, 329, 0.9)}${stamp("star", 161, 347, 0.63)}`;
}

function square() {
  const road = "M119 291V198H681V291M400 198V403";
  const lights = [64, 134, 209, 272, 534, 597, 669, 737]
    .map((x) => stamp("lamp", x, 201, 0.95))
    .join("");
  const houses = [-1, 1]
    .map((side) =>
      [0, 1, 2, 3]
        .map((i) => {
          const x = 400 + side * (144 + 15 * (i % 2));
          const y = 272 + 32 * i;
          return stamp(
            "house",
            x,
            y,
            0.9 + 0.117 * (i % 2),
            ["#c37558", "#237c93", "#745278", "#356c9d"][i],
          );
        })
        .join(""),
    )
    .join("");
  return `
    <path d="M16 208Q13 191 39 189H761Q791 192 784 213L759 417H41Z" stroke="#92e2e8" stroke-width="5" fill="#1e3c60"/>
    <path d="M37 208H763L743 410H57Z" fill="url(#bay-quay)" stroke="#d4ab89" stroke-width="2"/>
    <path d="M35 204H765" stroke="#a06c63" stroke-width="28"/>
    <path d="M35 192H765M35 217H765" stroke="#ffe7ad" stroke-width="3"/>
    <path d="${road}" stroke="#d2a27c" stroke-width="16" fill="none"/>
    <path d="${road}" stroke="#744d4c" stroke-width="12" fill="none"/>
    <path d="${road}" stroke="#ffe199" stroke-width="2.8" stroke-dasharray="1 7" fill="none"/>
    ${lights}${houses}
    <g transform="translate(400 276)">
      <g class="bay-crescent">
        <ellipse cy="23" rx="57" ry="11" fill="#16304d"/>
        <path d="M-38 17H38L26 7H-26Z" fill="#23467b" stroke="#f9bf66" stroke-width="2.8"/>
        <circle cy="-13" r="55" fill="url(#bay-glow)" opacity=".63"/>
        <path d="M13-51A32 32 0 1 0 28-4Q-9 0 13-51Z" fill="#ffcc5e" stroke="#fff3be" stroke-width="3"/>
        ${stamp("star", 20, -27, 0.93)}${stamp("star", -39, -28, 0.45)}
      </g>
    </g>
    ${market()}
    <ellipse cx="669" cy="273" rx="70" ry="11" fill="#155270" stroke="#77edf9" stroke-width="2"/>
    ${stamp("red-coral", 710, 272, 0.72, "#eb91c1")}
    ${stamp("red-coral", 633, 266, 0.81, "#70e1cd")}
    ${stamp("red-coral", 674, 277, 1.04, "#ff7369")}
    ${stamp("star", 624, 331, 0.86)}${stamp("star", 696, 350, 0.65)}
  `;
}

function platform() {
  const wheels = [-47, -22, 19, 44, 79, 107]
    .map(
      (x) =>
        `<circle cx="${x}" r="6.5" fill="#241f43" stroke="#ffc97b" stroke-width="1.9"/>`,
    )
    .join("");
  return `
    <path d="M0 421H800" stroke="#16223e" stroke-width="33"/>
    <path d="M0 421H800" stroke="#90644c" stroke-width="23" stroke-dasharray="6 7" stroke-linecap="butt"/>
    <path d="M0 415H800M0 427H800" stroke="#e9b778" stroke-width="3"/>
    <g transform="translate(622 406)" stroke="#fcce85" stroke-width="2">
      <g class="bay-train">
        <path d="M-61-32H0V-4H-61ZM5-32H59V-4H5ZM65-38H92V-22H114V-4H65Z" fill="#9d3358"/>
        <path d="M-54-21H-4M10-21H55" stroke-width="9" stroke-dasharray="7 7" stroke-linecap="butt"/>
        <path d="M102-23V-32H111V-23ZM72-32H84V-20H72Z" fill="#ffdd87"/>
        <path d="M-67-35H62M62-39H94M-62-4H116" stroke-width="3"/>
        ${wheels}
        <path d="M114-45q-10-14-35-3t-33-4" stroke="#dfdef7" stroke-width="6" fill="none" opacity=".59"/>
      </g>
    </g>`;
}

const illustration = `<svg class="relief" aria-hidden="true" viewBox="0 0 800 440" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
  ${defs}${sea()}${piers()}${square()}${platform()}
</svg>`;

export function harbourMap(pos: Point, heading: number): string {
  const { here, markerHost, left, top } = locate(pos);
  const marker = `<i class="you" title="Ты здесь" style="left:${markerHost ? 50 : left}%;top:${markerHost ? 50 : top}%;rotate:${-heading}rad"></i>`;
  const buttons = harbourKeys
    .map((id) => {
      const [x, y] = pins[id];
      const { icon: symbol, title } = harbourStops[id];
      const action = id === "platform" ? "station" : "port-" + id;
      const active = here === id;
      const showsMarker = markerHost === id;
      return `<button type="button" class="atlas-stop" data-action="${action}"
      style="left:${x}%;top:${y}%"${active ? ' aria-current="location"' : ""}>
      <i aria-hidden="true"${showsMarker ? ' style="display:grid"' : ""}>${showsMarker ? marker : icon(symbol)}</i><b>${title}</b>
    </button>`;
    })
    .join("");
  return `<div class="atlas atlas-town atlas-harbour">
    ${illustration}
    <i class="rose" aria-hidden="true">${icon("compass")}</i>
    ${buttons}
    ${markerHost ? "" : marker}
  </div>
  <div class="legend">Выбери место и иди по стрелке.</div>`;
}
