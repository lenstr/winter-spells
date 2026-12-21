import { gifts } from "./castle/gifts";
import { hasAmulet } from "./friendship/story";
import { icon } from "./icons";
import { entries } from "./journal";
import { names, type Save } from "./rules";

const keepsakes: Record<string, string> = {
  bracelet: `<g transform="rotate(-24 12 12)"><ellipse cx="12" cy="10" rx="9" ry="6.5" stroke="#92e7ff" stroke-width="2.6"/><ellipse cx="12" cy="10" rx="9" ry="6.5" stroke="#385bad" stroke-dasharray="1 2"/><path d="M7 16Q5 16 4 20H10Q9 16 7 16M14 17Q12 17 11 21H17Q16 17 14 17" fill="#ffb24e"/><path d="M7 21v.5m7 .5v.5"/></g>`,
  pearl: `<path d="M12 20C-5 18 2 6 5 8Q6 2 10 5Q12 0 15 5Q20 4 19 9C24 7 25 18 12 20Z" fill="#a16abe"/><path d="M5 8L12 18L19 9M10 5L12 18L15 5"/><circle cx="12" cy="14" r="5.6" fill="#a6eafa" stroke="#fff9ec"/><circle cx="10" cy="12" r="1.2" fill="white" stroke="none"/><path d="M3 16Q7 24 12 20Q18 23 21 16Q12 21 3 16Z" fill="#ed87ad"/>`,
  bag: `<path d="M5 8V6C5 1 19 1 19 6V8M3 8H21V21H3ZM3 10L12 15L21 10"/><path d="M12 10L15 14L12 18L9 14Z" fill="#ffcd84"/>`,
};

function picture(kind: string) {
  return keepsakes[kind]
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${keepsakes[kind]}</svg>`
    : icon(kind);
}

export function inventory(save: Save) {
  const items: string[] = [];
  function add(kind: string, title: string, detail: string) {
    items.push(
      `<li><i>${picture(kind)}</i><div><b>${title}</b><small>${detail}</small></div></li>`,
    );
  }
  add("wand", "Волшебная палочка", "Для чар и заклинаний");
  if (save.rescue === "pearl") {
    add(
      "bracelet",
      "Браслет Эммы",
      save.reunited ? "Эмма доверила его тебе" : "Покажи Эмме у озера",
    );
    add("pearl", "Жемчужина Нерея", "За спасение королевства");
  }
  if (hasAmulet(save)) {
    add(
      "amulet",
      "Амулет воды",
      save.friendship === "dive"
        ? "Позволяет нырять в озеро"
        : "Нужно показать Эмме",
    );
  }
  if (save.friendship === "rolls") {
    add("bag", "Корзинка с булочками", "Для Сони на колокольне");
  }
  if (save.broom) {
    add("broom", "Метла факультета", "Для полётов и турниров");
  }
  if (save.letter && !save.medals.includes("letter")) {
    add("letter", "Письмо из совятни", "Для зимнего сада");
  }
  for (const id of save.souvenirs ?? []) {
    const [kind, title, where] = gifts[id];
    add(kind, title, where);
  }
  for (const seal of save.seals) {
    add("crest", "Печать", names[seal]);
  }
  for (const medal of entries(save)) {
    if (save.medals.includes(medal.id)) {
      add(medal.icon, medal.title, "Награда за задание");
    }
  }
  if (save.cupWins?.length) {
    add(
      "wing",
      "Победы в квиддиче",
      "Выиграно матчей · " + save.cupWins.length,
    );
  }
  return `<ul class="satchel">${items.join("")}</ul><button class="cta secondary" data-action="journal">${icon("journal")} Дневник заданий</button>`;
}
