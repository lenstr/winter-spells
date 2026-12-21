import { journalChime } from "./chime/story";
import { rescueTitles } from "./friendship/rescue";
import { second, steed } from "./duo";
import type { Passer } from "./people/promenade";
import { schoolDate } from "./calendar";
import { castlePlan, mapPosition, pins, railPlan, relief } from "./cartography";
import { subjects, inSchool } from "./academic/plan";
import {
  galleryHalls,
  houseGalleries,
  wingDestinations,
  wingRoom,
} from "./castle/wingPlan";
import { inBay } from "./castle/secretPlan";
import { houseById, crest } from "./houses";
import { airChart } from "./skyway/chart";
import { townMap } from "./rail/townMap";
import { harbourMap } from "./harbour/atlas";
import { home, towns, coachX, townX } from "./rail/journey";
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
import { hasAmulet, nextErrand } from "./friendship/story";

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
  // The side story has its own ending and does not change the seven awards.
  const story = journalChime(save.chime);
  cards.splice(save.chime ? 0 : 2, 0, story);
  // One embroidered star per award, lit when the award is held.
  const pips = list
    .map(
      (item) =>
        `<i${save.medals.includes(item.id) ? ' class="lit"' : ""}>${icon("star8")}</i>`,
    )
    .join("");
  const pearl = save.rescue === "pearl";
  const rescue = save.rescue
    ? `<button class="row friendship${pearl ? " complete" : ""}" data-action="reef-track">
    <i class="medal">${icon("star8")}</i>
    <span><strong>Просьба Нерея</strong>
    <small>${pearl ? "Выполнено · " : ""}${rescueTitles[save.rescue]}${pearl ? "" : " · Подводное королевство"}</small></span>
    ${icon(pearl ? "done" : "right")}</button>`
    : "";
  const chapter =
    save.friendship && nextErrand(save.friendship, save.rescue, save.reunited);
  const bracelet = chapter
    ? `<button class="row friendship${save.reunited ? " complete" : ""}" data-action="friend-guide">
    <i class="medal">${icon(hasAmulet(save) ? "amulet" : "heart")}</i>
    <span><strong>Браслет дружбы</strong><small>${chapter.title} · ${chapter.location}</small></span>
    ${icon("right")}</button>`
    : "";
  return `<div class="summary"><span class="pips" aria-hidden="true">${pips}</span>Награды · ${save.medals.length} / ${list.length}</div>
    ${hasAllAwards(save) ? `<button class="cta" data-action="finale">${icon("star8")} Семь огней · Посмотреть финал</button>` : ""}${rescue}${bracelet}${cards.join("")}
    <button class="cta secondary" data-action="inventory">${icon("quality")} Инвентарь</button>
    <button class="cta secondary" data-action="map">${icon("map")}Карта и маршруты</button>`;
}

export function dialogue(actor: Speaker | Passer, save: Save) {
  const { id, role } = actor;
  const finished = save.medals.includes(id);
  const cta = (action: string, text: string) =>
    `<button class="cta" data-action="${action}">${text}</button>`;
  function say(line: string, actions: string) {
    return `<div class="summary">${role}</div><p aria-live="polite">${line}</p><div class="choices">${actions}</div>`;
  }
  if ("story" in actor) {
    return say(
      actor.line,
      cta("ask", actor.story.question) + cta("close", "До встречи!"),
    );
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

const shortNames: Partial<Record<Site, string>> = {
  forest: "Лес",
  meadow: "Луга",
  stones: "Камни",
};

function valley(pos: Point, heading: number, save: Save) {
  const aboard = pos.x > coachX - 20;
  const [x, y] = mapPosition(
    aboard ? sites.station : inSchool(pos) ? sites.hall : pos,
  );
  const legend = aboard
    ? "К поезду ведёт указатель на перроне. Для возвращения выбери «Звёздный мост»."
    : pos.z > southMeadow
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
      const short = shortNames[id];
      const label = short
        ? `<span>${site.title}</span><span class="short-name">${short}</span>`
        : site.title;
      return `<button type="button" class="pin pin-${id}${done ? " complete" : ""}" style="left:${left}%;top:${top}%" data-action="${id}" aria-label="${site.title}">
      <i class="medal">${icon(done ? "done" : lakeIce ? "snow" : site.icon)}</i><small>${label}</small></button>`;
    })
    .join("");
  const shift = offset * Math.max(0, 1 - nearest / 6);
  return `<div class="atlas" data-season="${schoolDate(save.day).season}">
      ${relief()}
      <i class="rose">${icon("compass")}</i>
      ${stops}
      <i class="you" style="left:${x}%;top:${y}%;--shift:${shift};rotate:${-heading}rad" title="Вы здесь"></i>
    </div>
    <div class="legend">${legend}</div>`;
}

export type AtlasSection =
  "valley" | "castle" | "wings" | "rail" | "town" | "sky" | "walk";

function mapTabs(active: AtlasSection, save: Save, inTown: boolean) {
  const sections: [AtlasSection, string, string][] = [
    ["valley", "Долина", "map"],
    ["castle", "Замок", "yard"],
    ["rail", "Поезд", "express"],
    [active === "walk" ? "walk" : "sky", "Полёт", "wing"],
  ];
  if (inTown) {
    sections.unshift(["town", "Город", "spring"]);
  }
  const tabs = sections
    .map(([key, title, sign]) => {
      return `<button type="button" data-action="atlas-${key}" aria-pressed="${active === key}">
      ${icon(sign)}${title}
    </button>`;
    })
    .join("");
  return `<div class="summary">
      <span class="map-score">Печати · ${save.seals.length} / 3</span>
      <nav aria-label="Раздел карты" class="atlas-tabs${inTown ? " local-tabs" : ""}">${tabs}</nav>
      <span class="map-score">Награды · ${save.medals.length} / ${entries(save).length}</span>
    </div>`;
}

function mapStop(
  action: string,
  symbol: string,
  title: string,
  hint: string,
  current = false,
) {
  const marker = current ? ' aria-current="location"' : "";
  return `<button type="button" data-action="${action}" class="atlas-stop"${marker}>
    <i>${symbol}</i><span><b>${title}</b><small>${current ? "Вы здесь" : hint}</small></span>
  </button>`;
}

function castleMap(save: Save) {
  const motifs = ["spring", "wand", "stars", "wind"];
  function room(id: number) {
    const subject = subjects[id];
    const done = save.lessons.includes(id);
    return mapStop(
      "class-" + id,
      icon(done ? "done" : motifs[id]),
      subject.title,
      subject.teacher,
    );
  }
  const house = houseById(save.house);
  const study = mapStop("hall", icon("hall"), "Большой зал", "Под часами");
  const gallery = houseGalleries.find((entry) => entry.house === house?.id);
  const homeward = gallery
    ? mapStop("atlas-wings", icon("wing"), "Крылья замка", "К галереям")
    : house
      ? mapStop("book", crest(house), house.name, "За стеллажом")
      : save.day === 0
        ? mapStop("school", icon("academy"), "Факультет", "Распределение")
        : mapStop("yard", icon("yard"), "Двор замка", "Главный вход");
  function floor(number: string, left: string, right: string) {
    return `<div class="floor-row">${left}<strong>${number} <small>этаж</small></strong>${right}</div>`;
  }
  return `<div class="atlas atlas-castle" data-season="${schoolDate(save.day).season}">
      ${castlePlan()}
      <div class="map-floors">
        ${floor("III", room(2), room(3))}
        ${floor("II", room(0), room(1))}
        ${floor("I", study, homeward)}
      </div>
    </div>
    <div class="legend castle-legend">
      ${
        gallery && house
          ? `<button type="button" class="atlas-stop garden-link" data-action="book">${crest(house)} ${house.name} · ${gallery.rise ? "III" : "II"} этаж</button>`
          : `<button type="button" class="atlas-stop garden-link" data-action="atlas-wings">${icon("wing")} Крылья замка ${icon("right")}</button>`
      }
      <button type="button" class="atlas-stop garden-link" data-action="fireflies">${icon("spark")} Сад светлячков</button>
      <button type="button" class="atlas-stop school-link" data-action="schedule">${icon("academy")} Уроки</button>
    </div>`;
}

function wingMap(pos: Point, save: Save) {
  const here = inBay(pos)
    ? galleryHalls.find((hall) => hall.side * pos.x > 0)
    : wingRoom(pos);
  const stop = (id: number) => {
    const room = wingDestinations[id];
    const gallery = houseGalleries.find((entry) => entry.via === room);
    return mapStop(
      "wing-" + id,
      icon(room.icon),
      room.title,
      gallery?.bridge ?? room.action,
      here === room,
    );
  };
  const rows = [
    [2, 5],
    galleryHalls.map((hall) => hall.id),
    [1, 4],
    [0, 3],
    [6, 7],
  ]
    .map(
      ([left, right]) => `<div class="floor-row">
     ${stop(left)}<strong>${wingDestinations[left].floor === 2 ? "II" : "I"}<small>этаж</small></strong>${stop(right)}
    </div>`,
    )
    .join("");
  return `<div class="atlas atlas-castle atlas-wings" data-season="${schoolDate(save.day).season}">
      ${castlePlan()}
      <div class="wing-titles"><b>Западное крыло</b><b>Восточное крыло</b></div>
      <div class="map-floors">${rows}</div>
    </div>
    <div class="legend castle-legend">
      <button type="button" class="atlas-stop garden-link" data-action="atlas-castle">${icon("academy")} Классы и Большой зал</button>
      ${save.house ? `<button type="button" class="atlas-stop garden-link" data-action="book">${crest(houseById(save.house)!)} К своей гостиной</button>` : ""}
    </div>`;
}

function railwayMap(pos: Point, save: Save) {
  const atVillage = towns.findIndex(
    (_, index) => Math.abs(pos.x - townX(index)) < 54,
  );
  const guide =
    atVillage >= 0
      ? "Чтобы вернуться, иди к табличке «К поезду». В вагоне выбери «Звёздный мост»."
      : "Выбери место. Стрелка приведёт на станцию. Садись в купе и выбери, куда поедешь.";
  const destinations = towns
    .map((town, index) => {
      const hint =
        atVillage === index
          ? "Ты здесь"
          : index === 0
            ? "Цветущие холмы"
            : "Морской берег";
      return mapStop(
        "route-" + index,
        icon(index === 0 ? "spring" : "waves"),
        town,
        hint,
      );
    })
    .join("");
  return `<div class="atlas atlas-rail" data-season="${schoolDate(save.day).season}">
      ${railPlan()}
      ${mapStop("station", icon("express"), home, "Станция у замка")}
      ${destinations}
    </div>
    <div class="legend">${guide}</div>`;
}

export function atlas(
  pos: Point,
  heading: number,
  save: Save,
  section: AtlasSection = "valley",
) {
  const atSea = Math.abs(pos.x - townX(1)) < 54;
  const tabs = mapTabs(
    section === "wings" ? "castle" : section,
    save,
    atSea || Math.abs(pos.x - townX(0)) < 54,
  );
  switch (section) {
    case "sky":
    case "walk":
      return tabs + airChart(pos, heading, section);
    case "town":
      return tabs + (atSea ? harbourMap(pos, heading) : townMap(pos, heading));
    case "valley":
      return tabs + valley(pos, heading, save);
    case "castle":
      return tabs + castleMap(save);
    case "wings":
      return tabs + wingMap(pos, save);
    case "rail":
      return tabs + railwayMap(pos, save);
  }
}
