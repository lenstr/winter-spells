import { second, steed } from "./duo";
import { schoolDate } from "./calendar";
import { mapPosition, pins, relief } from "./cartography";
import { icon } from "./icons";
import {
  beacons,
  sites,
  siteIds,
  southMeadow,
  type Point,
  type Site,
} from "./land";
import {
  names,
  raceTime,
  trials,
  hasAllAwards,
  type Save,
  type Room,
} from "./rules";
import { iceLimit, spirits } from "./adventure";

export type Speaker = { name: string; role: string; id: string };
type Entry = {
  id: string;
  title: string;
  icon: string;
  action: string;
  detail: string;
};
const rooms: Room[] = ["hall", "stars", "bells"];

export function entries(save: Save): Entry[] {
  const next = rooms.find((id) => !save.seals.includes(id));
  const lantern = beacons.find((_, i) => !save.beacons.includes(i));
  const lit = save.beacons.length;
  const errand = save.errands && lantern ? lantern : "hut";
  return [
    {
      id: "mentor",
      title: "Тайна лунных часов",
      icon: "yard",
      action: next ?? "yard",
      detail: next
        ? `Печати · ${save.seals.length} / 3 · ${names[next]}`
        : save.medals.includes("mentor")
          ? "Печати · 3 / 3"
          : "Заберите награду у Эстель во дворе",
    },
    {
      id: "keeper",
      title: "Огни долины",
      icon: "hut",
      action: errand,
      detail: !save.errands
        ? "Поговорите с Руном у хижины"
        : lit === 3
          ? save.medals.includes("keeper")
            ? "Маяки · 3 / 3"
            : "Вернитесь к лесничему"
          : `Маяки · ${lit} / 3 · ${sites[errand].title}`,
    },
    {
      id: "brew",
      title: "Северное сияние",
      icon: "potion",
      action: "brew",
      detail: save.medals.includes("brew")
        ? "Ночное небо открыто в меню"
        : "Сварите зелье в доме лесничего",
    },
    {
      id: "skater",
      title: "Озёрные светлячки",
      icon: schoolDate(save.day).season === "winter" ? "snow" : "waves",
      action: "lake",
      detail: save.lakeBest
        ? `Рекорд · ${raceTime(save.lakeBest)}${save.medals.includes("skater") ? "" : " · Тим ждёт у озера"}`
        : schoolDate(save.day).season === "winter"
          ? "Поговорите с Тимом на льду"
          : "Поговорите с Тимом на пристани",
    },
    {
      id: "race",
      title: "Выше шпилей",
      icon: "wing",
      action: "perch",
      detail: save.raceBest
        ? `Лучший полёт · ${raceTime(save.raceBest)}`
        : second
          ? "Взлетите на Сумраке и начните гонку"
          : "Взлетите на Инее и начните гонку",
    },
    {
      id: "stars",
      title: "Звёздная россыпь",
      icon: "spark",
      action: save.caught.length === 9 ? "yard" : "stargazing",
      detail:
        save.caught.length === 9
          ? "Звёзды во дворе · 9 / 9"
          : `Звёзды · ${save.caught.length} / 9 · Показать ближайшую`,
    },
    {
      id: "letter",
      title: "Совиная почта",
      icon: "letter",
      action: save.letter ? "garden" : "owls",
      detail: save.medals.includes("letter")
        ? "Лунная роза распустилась"
        : save.letter
          ? "Разбудите цветок в зимнем саду"
          : "Заберите письмо в совятне",
    },
  ];
}

export function journal(save: Save) {
  const list = entries(save);
  const cards = list.map((item) => {
    const done = save.medals.includes(item.id);
    return `<button class="row ${done ? "complete" : ""}" data-action="${item.action}">
      <i class="medal">${icon(item.icon)}</i>
      <span><strong>${item.title}</strong><small>${done ? "Выполнено · " : ""}${item.detail}</small></span>
      ${icon(done ? "done" : "right")}</button>`;
  });
  // One embroidered star per award, lit when the award is held.
  const pips = list
    .map(
      (item) =>
        `<i${save.medals.includes(item.id) ? ' class="lit"' : ""}>${icon("star8")}</i>`,
    )
    .join("");
  return `<div class="summary"><span class="pips" aria-hidden="true">${pips}</span>Награды · ${save.medals.length} / ${cards.length}</div>
    ${hasAllAwards(save) ? `<button class="cta" data-action="finale">${icon("star8")} Семь огней · Посмотреть финал</button>` : ""}${cards.join("")}
    <button class="cta secondary" data-action="map">${icon("map")}Карта и маршруты</button>`;
}

export function dialogue(actor: Speaker, save: Save) {
  const { id, role } = actor;
  const finished = save.medals.includes(id);
  const cta = (action: string, text: string) =>
    `<button class="cta" data-action="${action}">${text}</button>`;
  function say(line: string, actions: string) {
    return `<div class="summary">${role}</div><p>${line}</p><div class="choices">${actions}</div>`;
  }
  if (id === "mentor") {
    if (save.seals.length === 3) {
      return say(
        "Я снова слышу часы! Когда часы пробьют полночь, загадай желание. Одно, самое заветное.",
        finished
          ? cta("journal", "Дневник")
          : cta("claim", "Принять звезду наставницы"),
      );
    }
    const next = entries(save)[0];
    return say(
      "С начала учебного года часы молчат. Найди три печати у моих коллег. Начни с книг, пока они не вылетели в окно!",
      cta(next.action, "В путь · " + sites[next.action as Site].title) +
        cta("journal", "Другие задания"),
    );
  }
  if (id === "keeper") {
    if (!save.errands) {
      return say(
        steed +
          " возвращается по свету маяков. Они погасли у древних камней, на поляне кристаллов и у мельницы. Коснись каждого светом палочки, а потом загляни ко мне.",
        cta("accept", "Взять задание"),
      );
    }
    if (save.beacons.length === 3) {
      return say(
        "Смотри, как светится долина! Теперь даже в метель " +
          steed +
          " найдёт дорогу домой.",
        finished
          ? cta("close", "До встречи")
          : cta("claim", "Получить знак лесничего"),
      );
    }
    return say(
      "Встань рядом с голубой звездой и взмахни палочкой. Когда звезда станет золотой, маяк зажжён.",
      cta(entries(save)[1].action, "К следующему маяку"),
    );
  }
  if (id === "skater") {
    if (save.lakeBest && !finished) {
      return say(
        "Все семеро на месте! Теперь озеро будет светиться до самого утра.",
        cta("claim", "Забрать лунную звезду"),
      );
    }
    return say(
      `Помоги вернуть огоньки в мой фонарь. Поймай палочкой ${spirits} светлячков за ${iceLimit} секунд!`,
      cta("ice", finished ? "Улучшить время" : "Ловить светлячков"),
    );
  }
  const room =
    id === "librarian" ? "hall" : id === "astronomer" ? "stars" : "bells";
  const line = {
    hall: "В атласе заклинаний кто-то перепутал «летать» и «читать». Перелови все пять книг за 32 секунды!",
    stars:
      "Удерживай палочку, чтобы луна взошла. Когда кольцо станет бирюзовым, отпусти. Повтори это трижды.",
    bells:
      "Снежинка, звезда и сердце. У каждого колокола свой голос. Послушай три мелодии и сыграй каждую следом за мной.",
  };
  return say(line[room], cta("start", trials[room]));
}

export function atlas(pos: Point, heading: number, save: Save) {
  const [x, y] = mapPosition(pos);
  const legend =
    pos.z > southMeadow
      ? "Вы к югу от Круга камней. Выберите место для обратного пути."
      : "Выберите цель и идите по стрелке. Крестик рядом со стрелкой убирает маршрут.";
  let nearest = Infinity;
  let offset = 0;
  const stops = siteIds
    .map((id) => {
      const site = sites[id];
      const [left, top] = pins[id];
      const lakeIce = id === "lake" && schoolDate(save.day).season === "winter";
      const lit = beacons.some(
        (beacon, index) => id === beacon && save.beacons.includes(index),
      );
      const done =
        save.seals.includes(id as Room) ||
        lit ||
        (id === "brew" && save.medals.includes("brew"));
      const distance = Math.hypot(x - left, y - top);
      if (distance < nearest) {
        nearest = distance;
        offset = x < left ? -1 : 1;
      }
      return `<button type="button" class="pin pin-${id}${done ? " complete" : ""}" style="left:${left}%;top:${top}%" data-action="${id}" aria-label="${site.title}">
      <i class="medal">${icon(done ? "done" : lakeIce ? "snow" : site.icon)}</i><small>${site.title}</small></button>`;
    })
    .join("");
  const shift = offset * Math.max(0, 1 - nearest / 6);
  return `<div class="summary">
      <span class="map-score">Печати · ${save.seals.length} / 3</span>
      <button type="button" class="school-link" data-action="schedule">${icon("academy")} Учебное крыло ${icon("right")}</button>
      <span class="map-score">Награды · ${save.medals.length} / ${entries(save).length}</span>
    </div>
    <div class="atlas" data-season="${schoolDate(save.day).season}">
      ${relief()}
      <i class="rose">${icon("compass")}</i>
      ${stops}
      <i class="you" style="left:${x}%;top:${y}%;--shift:${shift};rotate:${-heading}rad" title="Вы здесь"></i>
    </div>
    <div class="legend">${legend}</div>`;
}
