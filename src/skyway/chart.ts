import { icon } from "../icons";
import type { Point } from "../land";
import { towns, townX } from "../rail/journey";

const stops = [
  { action: "fly-home", x: 0, label: "Замок", icon: "yard" },
  { action: "fly-0", x: townX(0), label: towns[0], icon: "spring" },
  { action: "fly-1", x: townX(1), label: towns[1], icon: "waves" },
];
const width = 800;
const height = 440;
const stopY = 115;
const lift = 100;

function stopX(index: number) {
  return 136 + 264 * index;
}

// Each leg gets equal space on the chart. The moving crest follows exactly
// the same quadratic arc as the dotted line, at the traveller's world X.
function route() {
  return stops
    .slice(1)
    .map((_, i) => {
      const from = stopX(i);
      const to = stopX(i + 1);
      return `M${from} ${stopY}Q${(from + to) / 2} ${stopY - lift} ${to} ${stopY}`;
    })
    .join("");
}

function rider(pos: Point, heading: number) {
  const i = pos.x < stops[1].x ? 0 : 1;
  const span = stops[i + 1].x - stops[i].x;
  const t = Math.max(0, Math.min(1, (pos.x - stops[i].x) / span));
  const x = stopX(i) + (stopX(i + 1) - stopX(i)) * t;
  const y = stopY - 2 * lift * t * (1 - t);
  const direction = -Math.sin(heading);
  const west =
    Math.abs(direction) < 0.001 ? pos.x >= stops[2].x : direction < 0;
  return `<svg class="sky-rider" viewBox="-56 -46 112 92" style="left:${(100 * x) / width}%;top:${(100 * y) / height}%" role="img" aria-label="Ты здесь">
    <circle r="37" fill="#192752" stroke="#f1ae61" stroke-width="2.5"/>
    <circle r="33" fill="#304c79" stroke="#ffe8aa" stroke-dasharray="1 3"/>
    <g transform="scale(${west ? -1 : 1} 1)" stroke-linejoin="round" stroke="#553849" stroke-width="1.5">
      <path d="M-1 0Q-25-37 16-43Q22-27 4 1Z" fill="#d29553"/>
      <path d="M-12 14Q-31 6-37 24Q-43 32-49 19Q-54 42-32 31Q-23 13-9 24Z" fill="#f3a955"/>
      <path d="M-21 6Q-15-3 5 1L16-6Q25 11 10 18L5 31H-6L-1 19Q-15 14-22 26L-32 24Z" fill="#dc8b45"/>
      <path d="M-4 9Q-41 0-51-40Q-11-34-4-10L4-2Z" fill="#ffc46d"/>
      <path d="M-8 5Q-39-11-47-33L-37-26Q-21-19-8 5ZM-16-8Q-29-12-34-29Q-17-23-16-8Z" fill="#ffefb6" stroke="none"/>
      <path d="M-8 16Q3 9 2-4Q-4-14-2-26L8-19Q18-28 32-14L37-5L24-1L18 17L11 12L4 22L2 15Z" fill="#fff1d2"/>
      <path d="M30-12Q46-11 38 2Q35-4 26-4Z" fill="#ffb332"/>
      <path d="M7 3Q13 7 22-1M1-19L5-13" fill="none" stroke="#d19c61" stroke-width="2.4"/>
      <circle cx="21" cy="-12" r="3.9" fill="#27304c"/>
      <circle cx="22" cy="-13" r="1.45" fill="white" stroke="none"/>
    </g>
  </svg>`;
}

function sky() {
  const path = route();
  const stars = stops
    .map(
      (_, i) => `<g transform="translate(${stopX(i)} ${stopY})">
    <g class="sky-star">
    <circle r="13" fill="#17284b" stroke="#f4b863" stroke-width="2.5"/>
    <path d="M0-15L3-3L11 0L3 3L0 15L-3 3L-11 0L-3-3Z" fill="#fff4b1"/>
    </g>
    <path d="M0 19v41" stroke="#ffdf92" stroke-dasharray="2 7" stroke-width="2.5"/>
  </g>`,
    )
    .join("");
  return `<svg class="relief" aria-hidden="true" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <linearGradient id="sky-sunset" x2="0" y2="1">
        <stop stop-color="#122344"/><stop offset=".29" stop-color="#474780"/>
        <stop offset=".61" stop-color="#f6969d"/><stop offset=".74" stop-color="#ffc397"/>
        <stop offset="1" stop-color="#715180"/>
      </linearGradient>
      <linearGradient id="sky-mist" x2="0" y2="1">
        <stop stop-color="#8172aa"/><stop offset="1" stop-color="#142d54"/>
      </linearGradient>
      <pattern id="sky-stars" patternUnits="userSpaceOnUse" width="147" height="73" fill="#ffe2b0">
        <circle cx="35" cy="21" r="1"/><circle cx="72" cy="57" r="1.4"/>
        <circle cx="95" cy="18" r=".92"/><circle cx="119" cy="37" r="1.22"/>
        <path d="M23 39l1 5 5 1-5 1-1 6-1-6-4-1 4-1Z"/>
      </pattern>
    </defs>
    <rect width="800" height="440" fill="url(#sky-sunset)"/>
    <rect width="800" height="210" fill="url(#sky-stars)"/>
    <g class="map-moon">
      <circle cx="722" cy="62" r="45" fill="#ffd393" opacity=".14"/>
      <path d="M727 30a33 33 0 1 0 26 44A32 32 0 0 1 727 30" fill="#ffe2a2"/>
    </g>
    <path d="M0 203Q12 163 61 178Q106 124 162 188T267 193Q292 149 337 158Q367 121 411 177Q460 141 487 198Q545 155 598 186Q653 154 687 206Q724 145 800 164V324H0Z" fill="#ffe0bd" opacity=".19"/>
    <path d="M0 303L82 200l58 57 42-29 42 21 51-94 70 106 88-56 49 51 59-84 70 77 83-41 59 37 47-54V440H0Z" fill="#765e90"/>
    <path d="M240 221l35-66 37 56-23-15-11-18-8 16-7-8ZM504 224l37-52 35 38-23-13-9 1-5-9Z" fill="#c6a9c5"/>
    <path d="M0 217l29 28 25-8 77 65 96-36 60 17 51-52 78 88 62-59 31 16 70-68 81 87 76-69 64 42V440H0Z" fill="#4a5081"/>
    <path d="M0 314Q32 270 87 292T218 293Q249 244 323 302T485 310Q530 256 579 286Q623 267 703 309Q754 266 800 293V440H0Z" fill="url(#sky-mist)"/>
    <path d="M0 393Q42 328 115 380Q159 351 194 383Q258 321 329 391Q432 355 459 395Q532 345 590 383Q622 343 664 391Q732 346 800 374V440H0Z" fill="#183158"/>
    <path d="${path}" fill="none" stroke="#0f1f42" stroke-width="10" opacity=".35"/>
    <path d="${path}" fill="none" stroke="#ffdc8d" stroke-width="3.5" stroke-dasharray="4 10"/>
    ${stars}
  </svg>`;
}

function spire(x: number, y: number, scale: number) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-13 0V-64H13V0Z" fill="#7f79a6"/>
    <path d="M-18-64L0-108L18-64Z" fill="#2f3a65"/>
    <path d="M0-108v-12l16 5-16 4" fill="#ffac86"/>
    <path d="M-5-51v10M5-51v10M0-30v9" stroke="#ffdb7c" stroke-width="5"/>
  </g>`;
}

function citadel() {
  return `<path d="M-112-6Q0-60 112-6L98 8L44 25 0 41-44 25-98 8Z" fill="#524774"/>
    ${spire(-32, -32, 0.85)}${spire(39, -38, 0.8)}
    <path d="M-64 0V-53L0-87 64-53V0Z" fill="#655c89"/>
    ${spire(-66, 1, 0.95)}${spire(66, 1, 0.95)}
    ${spire(-94, 0, 0.62)}${spire(94, 0, 0.62)}
    <path d="M-30 4V-70L0-113 30-70V4Z" fill="#413b6a"/>
    <path d="M-41-63L0-119 41-63" fill="none" stroke-width="6"/>
    <circle cy="-56" r="19" fill="#ffc56b" stroke-width="3"/>
    <path d="M0-71v15l10 8" stroke="#70404b" stroke-width="4" fill="none"/>
    <path d="M-11 5v-23Q0-42 11-18V5Z" fill="#ffe19c"/>
    <path d="M-44-35v16M44-35v16" stroke="#ffe6a3" stroke-width="8"/>`;
}

function flowers() {
  const roofs = [-55, -16, 19, 55]
    .map(
      (x, i) => `<g transform="translate(${x} ${i % 2 ? -4 : -24})">
    <path d="M-24 0v-38h48V0Z" fill="#bb6054"/>
    <path d="M-29-37L0-68 29-37Z" fill="${i % 2 ? "#af3454" : "#305377"}"/>
    <path d="M-13-24v10M0-49v6M13-24v10" stroke="#ffe49e" stroke-width="6"/>
  </g>`,
    )
    .join("");
  const blooms = Array.from(
    { length: 14 },
    (_, i) =>
      `<path d="M0 0Q-15-6-7-11Q0-22 7-11Q15-6 0 0" transform="translate(${i * 13 - 84},${5 + 11 * Math.sin(i * 0.22)})" fill="${i % 2 ? "#ff8cb4" : "#ffe68a"}" stroke="none"/>`,
  ).join("");
  return `<path d="M-111 2Q-8-142 111 2L58 23 0 41-69 24Z" fill="#296459"/>
    ${roofs}
    <path d="M-87 1v-39M85 2v-32" stroke-width="6"/>
    <g fill="#e983a2"><circle cx="-85" cy="-44" r="22"/><circle cx="84" cy="-39" r="23"/></g>
    <g transform="translate(48 -92)">
      <path d="M-9 0Q-41-52 0-52T9 0Z" fill="#bb405d"/>
      <path d="M-5 0Q-20-45 0-52Q20-45 5 0Z" fill="#ffe4a3"/>
      <path d="M-9 0l6 9h6L9 0Z" fill="#914549"/>
    </g>
    ${blooms}`;
}

function harbour() {
  return `<path d="M-114-2Q-63-38 0-4Q66-34 114-2L62 22 0 42-66 24Z" fill="#216c8d"/>
    <path d="M-54-12l9-80h22l10 80Z" fill="#ffdea2"/>
    <path d="M-52-28l2-19 31 10 2 19ZM-48-62l2-17 24 7 2 18Z" fill="#b13c58"/>
    <path d="M-51-90v-19l17-16 17 16v19Z" fill="#ab4563"/>
    <path d="M-45-107h22v14h-22Z" fill="#ffeb90"/>
    <path d="M-22-105l107-24v43L-22-94Z" fill="#fff2b0" stroke="none" opacity=".41"/>
    <path d="M9-20h84L82-2H28Z" fill="#aa4857"/>
    <path d="M49-21v-67" stroke-width="3"/>
    <path d="M43-74L13-28H43ZM55-79Q89-59 89-28H55Z" fill="#ffebc5"/>
    <path d="M-78-2h49M-21 8h46M41 7h30M-47 15h15" stroke="#9febf7" stroke-width="4"/>`;
}

const views = [citadel, flowers, harbour];
function destination(i: number) {
  const stop = stops[i];
  return `<button type="button" class="atlas-stop" style="left:${(100 * stopX(i)) / width}%" data-action="${stop.action}" aria-label="${stop.label}" aria-description="Выбери место. Грифон взлетит и отнесёт тебя туда.">
    <svg aria-hidden="true" viewBox="-120 -151 240 196" stroke-linecap="round" stroke-linejoin="round" stroke="#ffdc9a" stroke-width="2">
      ${views[i]()}
    </svg>
    <span>${icon(stop.icon)}<b>${stop.label}</b></span>
  </button>`;
}

export function airChart(pos: Point, heading: number): string {
  const order = pos.x < 180 ? [1, 2, 0] : [0, 1, 2];
  return `<div class="atlas atlas-air">
    ${sky()}
    ${rider(pos, heading)}
    ${order.map(destination).join("")}
  </div>
  <div class="legend">Можно лететь самому на восток от замка или выбрать место на карте.</div>`;
}
