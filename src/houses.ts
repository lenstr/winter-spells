// The same silhouette is embroidered on the pennants and shown in the journal.
// Its coordinates fit a 48 by 48 canvas, with the origin at the upper left.
export const houses = [
  {
    id: "wing",
    name: "Златокрыл",
    subject: "Полёты и ветер",
    invitation: "Мы научим тебя летать наперегонки с ветром.",
    tint: 0xff9a32,
    velvet: "#982d22",
    sign: "M5 10Q19 13 24 24Q29 13 43 10Q42 18 32 22L40 20Q38 26 29 28L35 28Q33 33 27 33L24 42L21 33Q15 33 13 28H19Q10 26 8 20L16 22Q6 18 5 10M24 4L26 10L32 12L26 14L24 19L22 14L16 12L22 10Z",
  },
  {
    id: "grove",
    name: "Лунолесье",
    subject: "Растения и звери",
    invitation: "Здесь понимают язык зверей и слышат шёпот деревьев.",
    tint: 0x5ff2ac,
    velvet: "#116453",
    sign: "M24 3Q36 15 26 24L24 13L22 24Q12 15 24 3M5 14Q20 16 21 29L12 21L19 32Q8 31 5 14M43 14Q28 16 27 29L36 21L29 32Q40 31 43 14M8 32Q19 39 24 26Q29 39 40 32Q36 41 26 37L24 45L22 37Q12 41 8 32",
  },
  {
    id: "star",
    name: "Звездочёт",
    subject: "Звёзды и предсказания",
    invitation: "Звёзды покажут тебе то, что ещё не случилось.",
    tint: 0xd695ff,
    velvet: "#5e3996",
    sign: "M24 3L27 17L35 12L31 21L45 24L31 27L35 36L27 31L24 45L21 31L13 36L17 27L3 24L17 21L13 12L21 17ZM39 4L40 8L44 9L40 10L39 14L38 10L34 9L38 8ZM9 34L10 38L14 39L10 40L9 44L8 40L4 39L8 38Z",
  },
  {
    id: "tide",
    name: "Мореглас",
    subject: "Чары воды и глубин",
    invitation: "Ты узнаешь, о чём поют волны и что прячется на дне озера.",
    tint: 0x54ddff,
    velvet: "#12518a",
    sign: "M24 3C22 11 17 13 17 18A7 7 0 0 0 31 18C31 13 26 11 24 3M4 20Q10 30 18 27Q25 24 31 28Q38 30 44 20Q43 34 31 33Q23 29 16 33Q5 35 4 20M9 35Q13 38 20 35Q25 32 31 36Q35 38 39 35Q37 43 29 40Q24 38 18 40Q11 42 9 35",
  },
] as const;

export type House = (typeof houses)[number];

export function houseById(id: unknown) {
  return houses.find((house) => house.id === id);
}

export function crest(house: House) {
  return `<svg viewBox="0 0 56 66" aria-hidden="true">
    <path d="M2 5Q15 7 28 1Q41 7 54 5V34Q54 51 28 64Q2 51 2 34Z" fill="${house.velvet}" stroke="#f9d595" stroke-width="2.4"/>
    <path d="M6 9Q16 11 28 5Q40 11 50 9V34Q50 49 28 59Q6 49 6 34Z" fill="none" stroke="#fff4b7" opacity=".72" stroke-dasharray="2 2"/>
    <path transform="translate(6 7) scale(.92)" fill="#ffe4a3" d="${house.sign}"/>
  </svg>`;
}
