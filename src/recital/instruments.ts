import type { Instrument } from "./voices";

export const pitches = [0, 2, 4, 5, 7, 9, 11, 12];
const names = ["До", "Ре", "Ми", "Фа", "Соль", "Ля", "Си", "До"];
const sharps = [0, 1, 3, 4, 5];

const ornament = `
  <defs>
    <linearGradient id="recitalBrass">
      <stop stop-color="#6e301d"/>
      <stop offset=".18" stop-color="#d07a35"/>
      <stop offset=".33" stop-color="#ffdf91"/>
      <stop offset=".44" stop-color="#fffad5"/>
      <stop offset=".67" stop-color="#cb7637"/>
      <stop offset=".86" stop-color="#84371a"/>
      <stop offset="1" stop-color="#eda551"/>
    </linearGradient>
    <linearGradient id="recitalLeaf" x2="0" y2="1">
      <stop stop-color="#fff5bb"/>
      <stop offset=".22" stop-color="#f8be5e"/>
      <stop offset=".45" stop-color="#c26b2c"/>
      <stop offset=".66" stop-color="#894025"/>
      <stop offset=".94" stop-color="#fbb662"/>
      <stop offset="1" stop-color="#83431c"/>
    </linearGradient>
    <radialGradient id="recitalGem" fx=".35" fy=".2">
      <stop stop-color="white"/>
      <stop offset=".34" stop-color="#a9fff5"/>
      <stop offset=".68" stop-color="#3bbbc9"/>
      <stop offset="1" stop-color="#11678f"/>
    </radialGradient>
    <g id="recitalStar">
      <path d="M0 -23 4 -6 15 -15 6 -4 23 0 6 4 15 15 4 6 0 23 -4 6 -15 15 -6 4 -23 0 -6 -4 -15 -15 -4 -6Z" fill="url(#recitalLeaf)" stroke="#ffdf81"/>
      <circle r="5" fill="#ffffec"/>
    </g>
    <g id="recitalJewel">
      <circle r="18" fill="url(#recitalLeaf)" stroke="#643a13" stroke-width="2"/>
      <circle r="13" fill="#77511f" stroke="#ffeaa8" stroke-width="2"/>
      <circle r="10.5" fill="url(#recitalGem)" />
    </g>
    <g id="recitalPillar" stroke="#6b331b">
      <rect x="-16" width="32" height="196" rx="8" fill="url(#recitalBrass)"/>
      <path d="M-19 18H19V36L13 43H-13L-19 36ZM-19 188H19V170L13 163H-13L-19 170Z" fill="url(#recitalLeaf)"/>
      <path d="M0 49Q-21 73 0 101Q21 129 0 157Q-21 129 0 101Q21 73 0 49Z" fill="#163b62" stroke="#ffefb3"/>
      <use href="#recitalStar" transform="translate(0 101) scale(.5)"/>
    </g>
  </defs>`;

const stringTops = [47, 63, 88, 107, 107, 88, 63, 47];
function harp() {
  const anchors = stringTops.map((top, index) => {
    const x = 93 + 62 * index;
    const foot = 314 - 0.001075 * (x - 310) ** 2;
    return `<circle cx="${x}" cy="${top}" r="6" fill="url(#recitalBrass)" stroke="#683515"/>
      <circle cx="${x}" cy="${foot}" r="6" fill="url(#recitalBrass)" stroke="#683515"/>`;
  });
  const arch = "M53 45C186 45 201 110 310 110S434 45 567 45";
  const foot = "M52 242Q310 386 568 242";
  return `
    <path d="M180 333Q215 301 235 299H385Q405 301 440 333V345H180Z" fill="#782d29" stroke="#ffca70" stroke-width="2"/>
    <rect x="163" y="338" width="294" height="13" rx="6" fill="url(#recitalLeaf)"/>
    <use href="#recitalPillar" x="48" y="49"/>
    <use href="#recitalPillar" x="572" y="49"/>
    <g fill="none" stroke-linecap="round">
      <path d="${arch}" stroke="#752814" stroke-width="32"/>
      <path d="${arch}" stroke="url(#recitalLeaf)" stroke-width="29"/>
      <path d="${arch}" transform="translate(0 -10)" stroke="#ffe9ac" stroke-width="3"/>
      <path d="${foot}" stroke="#5b281e" stroke-width="47"/>
      <path d="${foot}" stroke="url(#recitalLeaf)" stroke-width="44"/>
      <path d="${foot}" stroke="#17334c" stroke-width="24"/>
      <path d="${foot}" stroke="#ffdd8f" stroke-width="3" stroke-dasharray="2 12"/>
    </g>
    <g transform="translate(310 81)">
      <path d="M0 27Q-66 16 -89 -39Q-31 -26 0 18Q31 -26 89 -39Q66 16 0 27Z" fill="url(#recitalLeaf)" stroke="#ffda91" stroke-width="2"/>
      <path d="M-63 -19Q-20 1 0 21Q20 1 63 -19M-43 3Q-24 8 0 21Q24 8 43 3" fill="none" stroke="#8d4226" stroke-width="3"/>
      <use href="#recitalStar" transform="translate(0 -20) scale(1.43)"/>
      <use href="#recitalJewel" y="18"/>
    </g>
    ${anchors.join("")}
    <use href="#recitalJewel" x="48" y="244"/>
    <use href="#recitalJewel" x="572" y="244"/>
    <use href="#recitalJewel" x="48" y="44"/>
    <use href="#recitalJewel" x="572" y="44"/>
    <use href="#recitalStar" x="310" y="315"/>`;
}

function organ() {
  const pipes = Array.from({ length: 23 }, (_, i) => {
    const x = 310 + (i - 11) * 21;
    const gap = Math.abs(i - 11);
    const top = 14 + Math.min(gap * 16, 22 + Math.abs(9 - gap) * 15);
    const mouth = 154 + 6 * Math.cos(i * 0.85);
    return `<g transform="translate(${x})">
      <rect x="-10" y="${top}" width="20" height="${192 - top}" fill="url(#recitalBrass)"/>
      <rect x="-11" y="${top}" width="22" height="9" rx="3" fill="url(#recitalLeaf)"/>
      <ellipse cx="0" cy="${top}" rx="10" ry="3" fill="#562b1f" stroke="#ffda87"/>
      <path d="M-7 ${mouth}L0 ${mouth - 7}L7 ${mouth}v10H-7Z" fill="#301b21" stroke="#efa357"/>
      <rect class="recital-air" data-pipe="${i % 13}" x="-9" y="${top + 8}" width="18" height="${mouth - top}" fill="#ffffd3"/>
    </g>`;
  });
  return `
    <path d="M46 190V31Q123 18 174 96Q225 29 310 20Q395 29 446 96Q497 18 574 31V190Z" fill="#502026" stroke="#eda448" stroke-width="5"/>
    ${pipes.join("")}
    <use href="#recitalPillar" x="47" y="24"/>
    <use href="#recitalPillar" x="573" y="24"/>
    <use href="#recitalStar" x="47" y="27"/>
    <use href="#recitalStar" x="573" y="27"/>
    <rect x="27" y="185" width="566" height="163" rx="14" fill="#612828" stroke="url(#recitalLeaf)" stroke-width="8"/>
    <rect x="16" y="180" width="588" height="14" rx="6" fill="url(#recitalLeaf)"/>
    <rect x="19" y="339" width="582" height="13" rx="5" fill="url(#recitalLeaf)"/>
    <use href="#recitalJewel" x="310" y="182"/>
    <use href="#recitalStar" transform="translate(45 269) scale(.65)"/>
    <use href="#recitalStar" transform="translate(575 269) scale(.65)"/>`;
}

export function instrumentArt(instrument: Instrument) {
  const strings = instrument === "harp";
  const buttons = names.map((note, index) => {
    const top = stringTops[index] / 3.6;
    const end = (314 - 0.001075 * (index * 62 - 217) ** 2) / 3.6;
    const style = strings
      ? `left:${10 + index * 10}%;top:${top}%;height:${end - top}%`
      : `left:${10 + index * 10}%`;
    const name = index === 7 ? "Верхнее до" : note;
    return `<button type="button" class="${strings ? "harp-string" : "ivory-key"}" data-note="${index}" data-pitch="${pitches[index]}" style="${style}" aria-label="${name} · ${index + 1}">
      <span>${note}</span><small>${index + 1}</small>
    </button>`;
  });
  if (!strings) {
    for (const index of sharps) {
      buttons.push(
        `<button type="button" class="ebony-key" data-pitch="${pitches[index] + 1}" style="left:${17 + index * 10}%" aria-label="${names[index]} диез"></button>`,
      );
    }
  }
  return `<svg aria-hidden="true" viewBox="0 0 620 360" preserveAspectRatio="none">
      ${ornament}${strings ? harp() : organ()}
    </svg>
    ${buttons.join("")}`;
}
