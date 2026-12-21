import { throne, type Member } from "./kingdomPlan";
import type { Rescue } from "./rescue";

function choice(action: string, label: string) {
  return `<button class="cta" data-action="${action}">${label}</button>`;
}

function response(member: Member, line: string, buttons: string) {
  return `<div id="friend-story" class="reef-talk"><div class="summary">${member.place}</div>
    <p aria-live="polite">${line}</p>
    <div class="choices">${buttons}</div></div>`;
}

const bye = choice("close", "До встречи!");
const exit = choice("reef-exit", "Всплыть");

export function rescueOffer(member: Member) {
  return response(
    member,
    "Браслет с двумя колокольчиками? Я слышал звон в пещере за дворцом. На нас напала акула, а вход охраняют крабы. Поможешь нам отбиться?",
    choice("reef-accept", "Принять задание") + choice("close", "Отказаться"),
  );
}

export function exchange(member: Member, stage?: Rescue) {
  if (member.position !== throne) {
    return response(
      member,
      member.greeting,
      choice("ask", member.question) + bye + exit,
    );
  }
  switch (stage) {
    case "crabs":
      return response(
        member,
        "Пещера за дворцом. Попади палочкой по каждому крабу дважды. Когда все трое отступят, откроется решётка.",
        choice("reef-track", "К пещере") + bye + exit,
      );
    case "shark":
      return response(
        member,
        "Путь за решётку открыт. Смотри в оба! Акула прячется в расщелинах. Как увидишь её, щёлкни прямо по ней.",
        choice("reef-track", "К акуле") + bye + exit,
      );
    case "return":
      return response(
        member,
        "Когда акула уплыла, Лира услышала звон под камнем. Вот он, браслет Эммы! А эту жемчужину я дарю тебе за спасение королевства.",
        choice("reef-reward", "Получить браслет и жемчужину"),
      );
    case "pearl":
      return response(
        member,
        "В озере снова тихо. Лира говорит, что узнала бы звон этих двух колокольчиков среди тысячи других!",
        choice("ask", member.question) + bye + exit,
      );
    default:
      return response(
        member,
        member.greeting,
        choice("reef-bracelet", "Спросить про браслет Эммы") + bye + exit,
      );
  }
}
