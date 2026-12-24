import { inBay } from "./castle/secretPlan";
import { forestEdge, motherTree } from "./estate/forestPlan";
import { onPitch } from "./pitchPlan";
import { errand, title as chimeTitle } from "./chime/story";
import { throne, type Member } from "./friendship/kingdomPlan";
import { exchange, rescueOffer } from "./friendship/audience";
import { rescueTitles } from "./friendship/rescue";
import { swimLevel } from "./friendship/kingdom";
import { friendTarget, nextErrand } from "./friendship/story";
import { nextMatchDay } from "./tournament/schedule";
import { inPass, landingSite, flightName } from "./skyway/plan";
import { houseById, crest } from "./houses";
import { inMill } from "./mill";
import { galleryAt, wingAt, wingRoom } from "./castle/wingPlan";
import {
  atlas,
  dialogue,
  journal,
  type Speaker,
  type AtlasSection,
} from "./journal";
import type { createWorld } from "./world";
import type { Passer } from "./people/promenade";
import {
  distance,
  inCourtyard,
  inCottage,
  meadowStart,
  sites,
  trackOffset,
} from "./land";
import { course, iceLimit, raceLimit, spirits } from "./adventure";
import * as T from "three";
import type { portraitPose } from "./character/wardrobe";
import {
  inSchool,
  schoolRoom,
  schoolLocation,
  byFireflies,
} from "./academic/plan";
import { split, second, steed } from "./duo";
import { compass } from "./compass";
import {
  schoolDate,
  seasonNames,
  daysPerMonth,
  months,
  type Season,
} from "./calendar";
import { almanac, seasonSign } from "./almanac";
import { icon } from "./icons";
import {
  names,
  raceTime,
  trials,
  ringHeights,
  heroes,
  hasAllAwards,
  nextHero,
  type Place,
  type Save,
  type Trial,
} from "./rules";

export const el = (id: string) => document.getElementById(id)!;
const ornament = `<div class="ornament">${icon("star8")}</div>`;
const closeButton = `<button class="round close" data-action="close" aria-label="Закрыть">${icon("cross")}</button>`;
const keycaps = (keys: string) =>
  keys
    .split(" ")
    .map((key) => `<kbd>${key}</kbd>`)
    .join("");
// One section of the controls page: keys on the left, the action on the right.
function keymap(title: string, rows: [string, string][], kind = "") {
  const lines = rows
    .map(([keys, action]) => `<li><span>${keycaps(keys)}</span>${action}</li>`)
    .join("");
  return `<section class="keymap ${kind}"><b>${title}</b><ul>${lines}</ul></section>`;
}
// The slider track is painted up to the current value.
function paintLevel(input: HTMLInputElement) {
  const min = Number(input.min) || 0;
  const span = (Number(input.max) || 100) - min;
  const share = ((input.valueAsNumber - min) / span) * 100;
  input.style.setProperty("--level", `${share.toFixed(1)}%`);
}
export function setCaption(id: string, value: string) {
  const node = el(id);
  if (node.textContent !== value) {
    node.textContent = value;
  }
}

function portraits(
  renderer: T.WebGLRenderer,
  season: Season,
  models: ReturnType<typeof portraitPose>[],
) {
  const stage = new T.Scene();
  const camera = new T.PerspectiveCamera(29, 1, 0.05, 12);
  camera.position.set(-0.55, 1.58, -1.89);
  camera.lookAt(0, 1.461, 0);
  const light = new T.DirectionalLight(0xffdcc2, 2.52);
  light.position.set(-3, 4, -4);
  const back = new T.DirectionalLight(0xff993a, 3.8);
  back.position.set(1, 2, 2);
  stage.add(light, back, new T.HemisphereLight(0xffedff, 0xffd5aa, 1.37));
  const size = renderer.getSize(new T.Vector2());
  renderer.setSize(196, 196, false);
  stage.background = new T.Color(0x513666);
  const photos = models.map((dress) => {
    const model = dress(season);
    stage.add(model);
    renderer.render(stage, camera);
    const url = renderer.domElement.toDataURL();
    stage.remove(model);
    return url;
  });
  renderer.setSize(size.width, size.height, false);
  return photos;
}

export function gameUI(
  world: Awaited<ReturnType<typeof createWorld>>,
  save: Save,
) {
  const { traveler, quests, actors } = world;
  const { flight, pos } = traveler;
  const { renderer, camera } = world.view;
  const portraitSets = new Map<Season, string[]>();
  let photographed = save.profile;
  function photos() {
    if (photographed !== save.profile) {
      portraitSets.clear();
      photographed = save.profile;
    }
    const season = schoolDate(save.day).season;
    let set = portraitSets.get(season);
    if (!set) {
      set = portraits(renderer, season, traveler.portraits);
      portraitSets.set(season, set);
    }
    return set;
  }
  const modal = el("modal");
  const paper = el("paper");
  const context = el("context");
  const message = el("message");
  const meter = el("meter");
  const cast = el("magic");
  const jump = el("jump");
  const heroKey = second ? "U" : "Tab";
  const swimHint = matchMedia("(pointer: coarse)").matches
    ? "Сдвинь стик до края, чтобы плыть"
    : "Плыть · удерживай " + (second ? "/" : split ? "левый Shift" : "Shift");
  const heightKey = second ? "правый Shift" : "Пробел";
  const castKey = second ? "⌫" : "C";
  if (split) {
    const inventoryKey = second ? "=" : "-";
    el("inventory").title = "Инвентарь · " + inventoryKey;
    el("inventory").setAttribute("aria-keyshortcuts", inventoryKey);
  }
  if (second) {
    const labels: Record<string, string> = {
      player: "Сменить волшебника · U",
      map: "Карта замка · O",
      journal: "Дневник · Y",
      schedule: "Уроки и расписание · Z",
      audio: "Звук · ,",
      pause: "Меню · H",
      lower: "Снижение · Backspace",
      jump: "Прыжок · правый Shift",
      wings: "Сумрак · N",
      broom: "Метла · 0",
    };
    for (const [id, title] of Object.entries(labels)) {
      el(id).title = title;
    }
    el("calendar").setAttribute("aria-keyshortcuts", "I");
    el("schedule").setAttribute("aria-keyshortcuts", "Z");
    el("broom").setAttribute("aria-keyshortcuts", "0");
    jump.setAttribute("aria-keyshortcuts", "Shift");
    el("hints").innerHTML = `
      <span><kbd>← ↑ ↓ →</kbd> Ходьба</span>
      <span><kbd>/</kbd> Бег</span>
      <span><kbd>Enter</kbd> Действие</span>
      <span><kbd>H</kbd> Меню</span>`;
  }
  function sign(actor: Pick<Speaker, "id" | "name">) {
    const node = document.createElement("button");
    node.hidden = true;
    node.title = actor.name;
    node.className = "sign round";
    node.innerHTML = icon("conversation");
    node.setAttribute("aria-label", actor.name);
    node.dataset.destination = "talk-" + actor.id;
    el("markers").append(node);
    return node;
  }
  const markers = actors.map((actor) => ({ node: sign(actor), actor }));
  const felixSign = sign(world.felix);
  felixSign.classList.add("felix");
  felixSign.dataset.destination = "chime-talk";
  felixSign.setAttribute("aria-label", world.felix.name + " · " + chimeTitle);
  const reefSign = sign({ id: "reef", name: "" });
  reefSign.dataset.destination = "reef-talk";
  reefSign.classList.add("passer", "reef");
  const reefPosition = new T.Vector3();
  const passers = new Map<Passer, HTMLButtonElement>();
  const projection = camera.position.clone();

  function positionSign(
    node: HTMLButtonElement,
    feet: typeof projection,
    height: number,
  ) {
    projection.copy(feet);
    projection.y += height;
    projection.project(camera);
    node.hidden =
      projection.z < 0 ||
      projection.z > 1 ||
      Math.abs(projection.x) > 0.93 ||
      Math.abs(projection.y) > 0.7;
    if (!node.hidden) {
      const x = ((projection.x + 1) * innerWidth) / 2;
      const y = ((1 - projection.y) * innerHeight) / 2;
      node.style.transform = `translate(${x}px,${y}px)`;
    }
  }

  function showPassers() {
    const resident = traveler.diving && traveler.water.speaker;
    if (resident) {
      const { x, z } = resident.position;
      if (reefSign.title !== resident.name) {
        reefSign.title = resident.name;
        reefSign.setAttribute("aria-label", "Поговорить · " + resident.name);
      }
      const y =
        resident.position instanceof T.Vector3
          ? resident.position.y
          : swimLevel;
      positionSign(reefSign, reefPosition.set(x, y, z), 2.27);
    } else {
      reefSign.hidden = true;
    }
    const guests =
      traveler.diving || traveler.water.submerged ? [] : world.passers.visible;
    for (const [guest, node] of passers) {
      if (!node.hidden && !guests.includes(guest)) {
        node.hidden = true;
      }
    }
    for (const actor of guests) {
      let node = passers.get(actor);
      if (!node) {
        node = sign(actor);
        node.classList.add("passer");
        passers.set(actor, node);
      }
      const important = !!actor.friend && actor.friend === friendTarget(save);
      if (node.classList.contains("errand") !== important) {
        node.classList.toggle("errand", important);
        node.innerHTML = important
          ? '<b aria-hidden="true">!</b>'
          : icon("conversation");
        node.setAttribute(
          "aria-label",
          important ? actor.name + " · Браслет дружбы" : actor.name,
        );
      }
      const height = actor.friend === "emma" ? 2.39 : 2.52;
      positionSign(node, actor.root.position, actor.root.scale.y * height);
    }
  }
  let messageTimer: number | undefined;
  let mode = "";
  let showingNight = false;
  function updateDate() {
    showingNight = world.clock.night;
    const date = schoolDate(save.day);
    const season = seasonNames[date.season];
    const calendar = el("calendar");
    const light = showingNight ? "night" : "day";
    if (
      calendar.dataset.season !== date.season ||
      calendar.dataset.light !== light
    ) {
      calendar.dataset.light = light;
      calendar.dataset.season = date.season;
      el("seasonSign").innerHTML = showingNight
        ? icon("sleep")
        : seasonSign(date.season);
    }
    const label =
      `Календарь · ${season} · ${date.label}` + (showingNight ? " · Ночь" : "");
    calendar.setAttribute("aria-label", label);
    calendar.title = `${label} · ${second ? "I" : "K"}`;
    setCaption("date", date.label);
  }
  function updateProfile() {
    updateDate();
    el("audio").innerHTML = icon(save.muted ? "muted" : "sound");
    setCaption("name", heroes[save.hero]);
    el("name").title = heroes[save.hero];
    const house = houseById(save.house);
    const insignia = el("insignia");
    insignia.hidden = !house;
    if (!house && insignia.dataset.house) {
      delete insignia.dataset.house;
      insignia.replaceChildren();
      el("player").title = "Сменить волшебника · " + heroKey;
    } else if (house && insignia.dataset.house !== house.id) {
      insignia.innerHTML = crest(house);
      insignia.dataset.house = house.id;
      el("player").title =
        `Факультет «${house.name}» · Сменить героя · ${heroKey}`;
    }
    (el("face") as HTMLImageElement).src = photos()[save.hero];
    setCaption("score", String(save.caught.length));
  }
  updateProfile();

  function notify(text: string, delay = 2400) {
    window.clearTimeout(messageTimer);
    message.textContent = text;
    message.hidden = false;
    messageTimer = window.setTimeout(() => (message.hidden = true), delay);
  }
  paper.addEventListener("input", (event) => {
    if (
      event.target instanceof HTMLInputElement &&
      event.target.type === "range"
    ) {
      paintLevel(event.target);
    }
  });
  function show(id: string, title: string, body: string, crown = ornament) {
    world.chat("");
    mode = id;
    paper.dataset.view = id;
    modal.hidden = false;
    modal.scrollTop = 0;
    el("hud").inert = true;
    paper.innerHTML = `${closeButton}${crown}<h2 id="paper-title">${title}</h2>${body}`;
    paper
      .querySelectorAll<HTMLInputElement>("input[type=range]")
      .forEach(paintLevel);
    const primary = paper.querySelector<HTMLElement>(
      "[data-month][aria-pressed=true], #pinInventory, .cta:enabled, .row",
    );
    primary?.focus({ preventScroll: true });
  }
  function close() {
    world.chat("");
    mode = "";
    modal.hidden = true;
    el("hud").inert = false;
  }
  function menu() {
    const next = heroes[nextHero(save)];
    const house = houseById(save.house);
    const chapter = (action: string, text: string) =>
      `<button class="chapter" data-action="${action}">${text}</button>`;
    show(
      "menu",
      "Зимние чары",
      `
      <div class="kicker">${house ? `Факультет «${house.name}»` : "Тайна лунных часов"}</div>
      <p class="lede">В Хогвартсе замерли лунные часы. Пройдите три испытания и соберите печати, чтобы часы пробили полночь.</p>
      <div class="session">
        <button class="cta" data-action="close">Продолжить</button>
        <button class="cta secondary" data-action="restart">Начать заново</button>
      </div>
      <nav class="chapters">
        ${hasAllAwards(save) ? chapter("finale", "Финал · Семь огней") : ""}
        ${!house && save.day === 0 ? chapter("school", "Выбрать факультет") : ""}
        ${house ? chapter("book", "К своей гостиной") : ""}
        ${chapter("schedule", "Расписание · " + save.lessons.length + " из 4")}
        ${chapter("duo", split ? "Играть одному" : "Второй игрок")}
        ${chapter("map", "Карта долины")}
        ${chapter("journal", "Дневник заданий")}
        ${chapter("inventory", "Инвентарь")}
        ${chapter("creator", "Изменить героя")}
        ${chapter("calendar", `Календарь · ${schoolDate(save.day).label}`)}
        ${chapter("hero", `Сменить героя · ${next}`)}
        ${save.medals.includes("brew") ? chapter("sky", `Небо · ${save.aurora ? "Северное сияние" : "По сезону"}`) : ""}
      </nav>
      <div class="settings">
        <button data-action="photo">${icon("camera")}Фоторежим</button>
        <button data-action="help">${icon("keys")}Управление</button>
        <button data-action="mix">${icon(save.muted ? "muted" : "levels")}Звук и музыка</button>
        <button data-action="graphics">${icon("quality")}Графика · ${save.economy ? "лёгкая" : "высокая"}</button>
      </div>
    `,
    );
  }
  function confirmRestart() {
    show(
      "restart",
      "Начать заново?",
      `
      <p>Ты создашь героя и снова выберешь факультет 1 сентября. Текущий прогресс, награды и рекорды сотрутся.</p>
      <button class="cta" data-action="menu">Отмена</button>
      <button class="cta secondary" data-action="confirm-restart">Да, начать заново</button>
    `,
    );
  }
  function mix(body: string) {
    show("mix", "Звук и музыка", body);
  }
  function help() {
    const gamepad = keymap("Геймпад · Xbox / PlayStation", [
      ["L / R", "Левый стик — ходьба, правый — обзор"],
      ["A / ×", "Прыжок, подъём, выбор в меню"],
      ["X / □", "Разговор и действие"],
      ["B / ○", "Метла или назад в меню"],
      ["Y / △", "Грифон"],
      ["RT / R2", "Заклинание или снижение"],
      ["LT / L2", "Бег и ускорение"],
      ["LB / L1", "Идти по стрелке"],
      ["RB / R1", "Инвентарь"],
      ["↑ ← →", "Колокола 1, 2 и 3"],
      ["↓", "Дневник"],
      ["View", "Карта · Create на PlayStation"],
      ["Start", "Пауза · Options на PlayStation"],
    ]);
    const sections = [
      keymap("Прогулка", [
        [second ? "← ↑ ↓ →" : "W A S D", "Ходьба"],
        [second ? "L" : "G", "Удерживай, чтобы идти по стрелке"],
        [second ? "/" : split ? "Левый-Shift" : "Shift", "Бег"],
        [
          second ? "⇧" : "Пробел",
          second ? "Прыжок правым Shift" : "Прыжок с места или на бегу",
        ],
        [second ? "Home End" : "Q E", "Поворот камеры"],
        ["Колесо", "Расстояние до героя"],
      ]),
      keymap("Волшебство", [
        [castKey, "Заклинание в центре кадра или щелчок по цели"],
        ["Фонарь", "Погасите палочкой и зажгите вторым взмахом"],
        [second ? "Enter" : "F", "Разговор и испытание"],
        [second ? "[ ] \\" : "1 2 3", "Колокола"],
        [second ? ";" : "R", "Послушать мелодию снова"],
      ]),
      keymap("Полёты и квиддич", [
        [second ? "N" : "B", "Грифон · взлёт и посадка"],
        [second ? "0" : "X", "Метла · взлёт и посадка"],
        [second ? "↑ ↓" : "W S", "Движение"],
        [second ? "← →" : "A D", "Поворот"],
        [second ? "⇧ ⌫" : "Пробел C", "Вверх и вниз"],
        [second ? "/" : "Shift", "Быстрее"],
        [second ? "Enter" : "F", "Гонка на грифоне или действие на поле"],
        [second ? "Z" : "T", "Расписание турниров"],
      ]),
      keymap("Меню", [
        [second ? "O" : "M", "Карта с маршрутами"],
        [second ? "Y" : "J", "Задания"],
        [second ? "=" : split ? "−" : "I", "Инвентарь"],
        [second ? "I" : "K", "Календарь"],
        [second ? "Z" : "T", "Уроки и расписание"],
        [second ? "U" : "Tab", "Сменить героя"],
        [second ? "," : "V", "Звук"],
        [second ? "." : "P", "Фоторежим"],
        [second ? "H" : "Esc", "Пауза"],
      ]),
    ];
    if (document.body.dataset.controller) {
      sections.unshift(gamepad);
    } else {
      sections.push(gamepad);
    }
    const touch = keymap(
      "Сенсорный экран",
      [
        ["Стик", "Двигайтесь левым стиком"],
        ["Стрелка", "Нажмите ↑ над палочкой для прыжка"],
        ["Жест", "Проведите по экрану для обзора"],
        ["Касание", "Коснитесь цели, чтобы колдовать"],
      ],
      "touch",
    );
    // A phone or tablet shows its own gestures first.
    if (matchMedia("(pointer: coarse)").matches) {
      sections.unshift(touch);
    } else {
      sections.push(touch);
    }
    show(
      "help",
      "Управление",
      `
      <p class="note">Нажмите кнопку на каждом геймпаде. Вдвоём один геймпад управляет правым героем, два — каждый своим. В меню выбирайте стиком или крестовиной.</p>
      <div class="keymaps">${sections.join("")}</div>
      <p class="note">На карте и в дневнике выберите цель ${split && !second ? "клавишами WASD и нажмите F" : "стрелками и нажмите Enter"}. Чтобы осмотреться, ведите мышью с зажатой кнопкой.</p>
      <button class="cta" data-action="menu">Назад</button>
    `,
    );
  }
  function map(section?: AtlasSection) {
    const chosen =
      section ??
      (!traveler.flight.active && wingAt(pos)
        ? "wings"
        : traveler.flight.active &&
            (traveler.flight.voyage !== undefined || inPass(pos))
          ? "sky"
          : traveler.journey.onRoad
            ? "walk"
            : traveler.journey.zone === "village"
              ? "town"
              : traveler.journey.abroad
                ? "rail"
                : "valley");
    show(
      "map",
      chosen === "town"
        ? traveler.journey.currentTown
        : chosen === "walk"
          ? "Пешком через фермы"
          : "Карта мира",
      atlas(pos, traveler.heading, save, chosen),
    );
    if (section) {
      paper
        .querySelector<HTMLButtonElement>(".atlas-tabs [aria-pressed=true]")
        ?.focus({ preventScroll: true });
    }
  }
  let chosenDay = save.day;
  function calendar() {
    chosenDay = save.day;
    show("calendar", "Времена года", almanac(save.day));
  }
  function chooseDate(action: string) {
    const [part, id] = action.split("-");
    const index = Number(id);
    const limit = part === "month" ? months.length : daysPerMonth;
    if (!Number.isInteger(index) || index < 0 || index >= limit) {
      return;
    }
    const current = schoolDate(chosenDay);
    chosenDay =
      part === "month"
        ? index * daysPerMonth + current.number - 1
        : current.month * daysPerMonth + index;
    const top = modal.scrollTop;
    show("calendar", "Времена года", almanac(save.day, chosenDay));
    modal.scrollTop = top;
    const selector =
      part === "day" && chosenDay !== save.day
        ? ".time-travel"
        : "[data-day][aria-pressed=true]";
    paper
      .querySelector<HTMLButtonElement>(selector)
      ?.focus({ preventScroll: true });
  }
  function diary() {
    show("journal", "Дневник заданий", journal(save));
  }
  let reply = "";
  function talk(actor: Speaker | Passer) {
    reply = "story" in actor ? actor.story.reply : "";
    show("dialogue", actor.name, dialogue(actor, save));
    world.chat(actor.id);
  }

  function greet(member: Member) {
    reply = member.reply;
    show("dialogue", member.name, exchange(member, save.rescue));
    traveler.water.talk(member);
  }
  function ask() {
    if (mode !== "dialogue" || !reply) {
      return;
    }
    paper.querySelector("p")!.textContent = reply;
    reply = "";
    paper.querySelector('[data-action="ask"]')?.remove();
    paper
      .querySelector<HTMLButtonElement>(".choices button")
      ?.focus({ preventScroll: true });
    if (!traveler.water.talking) {
      world.answer();
    }
  }
  function finale() {
    const lights = Array.from({ length: 7 }, () => icon("star8")).join("");
    show(
      "finale",
      "Семь огней",
      `
      <div class="summary">Все семь наград собраны</div>
      <img class="newcomer" alt="${heroes[2]}" src="${photos()[2]}">
      <p>Семь искр вспыхнули над башнями. На их свет из-за гор вернулась ${heroes[2]}, хранительница северного сияния. Теперь она может путешествовать вместе с тобой.</p>
      <button class="cta" data-action="iva">Играть за ${second ? "Селену" : "Иву"}</button>
      <button class="cta secondary" data-action="close">Продолжить игру</button>
      <div class="settings"><button data-action="finale">${icon("switch")}Посмотреть ещё раз</button></div>
    `,
      `<div class="seven" aria-hidden="true">${lights}</div>`,
    );
  }
  function result(trial: Trial, win: boolean) {
    const all = win && save.seals.length === 3;
    // The hall keeps a time and a record, set as two figures under the text.
    const time =
      trial.place === "hall" && win
        ? `<dl class="stats">
            <div><dt>Время</dt><dd>${raceTime(trial.elapsed)}</dd></div>
            <i aria-hidden="true">${icon("star8")}</i>
            <div><dt>Рекорд</dt><dd>${raceTime(save.record)}</dd></div>
          </dl>`
        : "";
    const details = win
      ? all
        ? "Три печати собраны. Во дворе вас ждёт праздничный салют."
        : `Печати лунных часов · ${save.seals.length} из 3`
      : `Вы поймали ${trial.count} из 5 книг. Попробуйте ещё раз!`;
    const seal = win ? (all ? "crest" : trial.place) : "hourglass";
    show(
      "result",
      win ? (all ? "Часы пробили полночь" : "Печать получена") : "Время вышло",
      `
      <p>${details}</p>${time}
      <button class="cta" data-action="${win ? (all ? "yard" : "map") : "start"}">${win ? (all ? "Во двор к салюту" : "Карта долины") : "Попробовать ещё раз"}</button>
      <button class="cta secondary" data-action="${win ? "start" : "map"}">${win ? "Сыграть снова" : "Карта долины"}</button>
      <div class="settings"><button data-action="close">Остаться здесь</button></div>
    `,
      `<div class="seal${win ? "" : " faded"}" aria-hidden="true">${icon(seal)}</div>`,
    );
  }

  // A new place is announced with a large title that settles into a caption.
  // The name must hold for a moment, so walking along a border stays quiet.
  const heralds = new Map<string, number>();
  let placeName = "";
  let placeSince = 0;
  let announced = false;
  let herald: number | undefined;
  function announce(location: string, now: number) {
    if (location !== placeName) {
      placeName = location;
      placeSince = now;
      announced = false;
    }
    if (announced || mode || now - placeSince < 650) {
      return;
    }
    announced = true;
    const recent = now - (heralds.get(location) ?? -Infinity) < 45000;
    if (recent || location === "Долина замка") {
      return;
    }
    heralds.set(location, now);
    const box = el("location");
    box.classList.remove("herald");
    void box.offsetWidth;
    box.classList.add("herald");
    window.clearTimeout(herald);
    herald = window.setTimeout(() => box.classList.remove("herald"), 3900);
  }

  const point = compass(() => {
    if (traveler.diving) {
      traveler.water.rescue.tracking = false;
    } else {
      traveler.stop();
    }
  });
  const keyboardHints = el("hints").innerHTML;
  let usingPad = false;
  let previousHint = "";
  let mounted = false;
  function update(place: Place, trial: Trial | null, hint: string) {
    const pad = !!document.body.dataset.controller;
    const guideKey = pad ? "LB / L1" : second ? "L" : "G";
    const flightKey = pad ? "Y / △" : second ? "N" : "B";
    const changedInput = pad !== usingPad;
    if (changedInput) {
      usingPad = pad;
      el("hints").innerHTML = pad
        ? `<span><kbd>L</kbd> Ходьба</span><span><kbd>R</kbd> Обзор</span>
           <span><kbd>LT</kbd> Бег</span><span><kbd>Start</kbd> Меню</span>`
        : keyboardHints;
    }
    if (showingNight !== world.clock.night) {
      updateDate();
    }
    const outside = place === "yard";
    const casting = !!trial && !trial.finished;
    let location = names[place];
    const field = onPitch(pos);
    if (field) {
      location = sites.pitch.title;
    } else if (pos.z > meadowStart) {
      location =
        forestEdge(pos.x, pos.z) < 1.07
          ? sites.forest.title
          : sites.meadow.title;
    } else if (flight.active) {
      location = trackOffset(pos.x, pos.z) > 0 ? "За виадуком" : "Над долиной";
    } else if (trackOffset(pos.x, pos.z) > 0) {
      location = "За виадуком";
    } else if (inMill(pos)) {
      location = "Внутри мельницы";
    } else if (outside && !inCourtyard(pos)) {
      location =
        Object.values(sites)
          .filter((p) => distance(p, pos) < 10)
          .sort((a, b) => distance(a, pos) - distance(b, pos))[0]?.title ??
        "Долина замка";
    }
    if (outside && !flight.active && pos.z < -19 && Math.abs(pos.x) < 10) {
      location = "Часовая галерея";
    }
    const route = traveler.destination;
    if (traveler.diving) {
      point(traveler.water.bearing, traveler.water.remaining);
    } else {
      point(traveler.bearing, traveler.metresLeft);
    }
    let title = outside ? "Тайна лунных часов" : trials[place];
    let objective = outside
      ? `Печати замка · ${save.seals.length} / 3`
      : save.seals.includes(place)
        ? "Печать получена"
        : "Испытание волшебников";
    if (outside && save.seals.length === 3) {
      objective = save.medals.includes("mentor")
        ? "Часы пробили полночь"
        : "Вернитесь к Эстель";
    }
    if (outside && hasAllAwards(save)) {
      title = "Семь огней";
      objective = "Все награды · Финал в дневнике";
    }
    if (outside && save.errands && !save.medals.includes("keeper")) {
      title = "Огни долины";
      objective =
        save.beacons.length === 3
          ? "Вернитесь к Руну"
          : `Маяки · ${save.beacons.length} / 3`;
    }
    if (
      outside &&
      save.letter &&
      !save.medals.includes("letter") &&
      pos.z <= meadowStart &&
      pos.y > 3.9
    ) {
      title = "Совиная почта";
      objective = "Отнесите письмо в сад";
    }
    if (!flight.active && inCottage(pos)) {
      location = "Зельеварня";
      title = "Северное сияние";
      objective = save.medals.includes("brew")
        ? "Зелье готово"
        : "Загляните в котёл";
    }
    if (location === sites.forest.title && !route && !flight.active) {
      title =
        distance(pos, motherTree) < 11 ? "Древний дуб" : "Тропа кентавров";
      objective = "Заговори с кентавром · " + (second ? "Enter" : "F");
    }
    if (casting) {
      objective =
        trial.place === "hall"
          ? `Поймано книг · ${trial.count} / 5`
          : `Раунд · ${trial.round + 1} / 3`;
    }
    if (flight.active) {
      title = flight.landing ? "Приземление" : steed;
      objective = `Высота · ${Math.round(flight.altitude)} м`;
      if (flight.broom.active && !flight.landing) {
        title = "Метла · " + (flight.broom.house?.name ?? "учебная");
      }
    } else if (field) {
      const tournamentOpen = hint === "Сыграть в квиддич";
      title = tournamentOpen ? "Турнир · Квиддич" : "Свободный полёт";
      objective = tournamentOpen
        ? "Выбери роль на поле"
        : "Следующий матч · " + schoolDate(nextMatchDay(save.day)).label;
    }
    const quarters = world.quarters;
    const spot = quarters.inside(pos);
    const room = quarters.room(pos);
    if (spot && room && quarters.door) {
      const house = quarters.door.house.name;
      title = house;
      if (room === "passage") {
        location = "Тайный ход";
        objective = "Вперёд, в гостиную";
      } else if (room === "lounge") {
        location = "Гостиная · " + house;
        const side = quarters.door.layout.stairs;
        const byStairs = spot.x * side > 1.47 && spot.depth < 3.19;
        const byDoor = Math.abs(spot.x) < 1.61 && spot.depth > 9.15;
        if (!quarters.boy && byStairs) {
          objective = "Наверх могут только мальчики";
        } else if (quarters.boy && byDoor) {
          objective = "Здесь спальня девочек";
        } else {
          objective = quarters.boy
            ? side === 1
              ? "Лестница справа"
              : "Лестница слева"
            : "Спальня девочек прямо";
        }
      } else if (room === "stairs") {
        location = "Лестница";
        objective = "Спальня мальчиков наверху";
      } else {
        location = room === "girls" ? "Спальня девочек" : "Спальня мальчиков";
        if (!save.broom) {
          title = "Мётлы в шкафу слева";
        }
        objective =
          quarters.bed === undefined
            ? "Выбери кровать · навсегда"
            : "Моя кровать · №" + (quarters.bed + 1);
      }
    } else if (place === "hall" && !trial && quarters.door) {
      title = quarters.door.house.name;
      objective = "Пройди за стеллаж";
    }
    const studying = place === "hall" && inSchool(pos);
    if (studying) {
      const school = schoolRoom(pos);
      location = schoolLocation(pos);
      title = school?.teacher ?? "Расписание";
      objective = `Уроки · ${save.lessons.length} из 4`;
      if (school) {
        if (save.lessons.includes(school.index)) {
          objective = "Урок пройден · Можно повторить";
        } else {
          objective = hint ? school.title : "Подойди к учителю";
        }
      }
      if (wingAt(pos)) {
        const stop = wingRoom(pos);
        title = stop?.teacher ?? "Галереи замка";
        objective = stop?.action ?? "Двор · Учебное крыло";
        if (traveler.secrets.flag(pos)) {
          objective = "Звезда на флажке";
        } else if (inBay(pos)) {
          title = "Тайная комната";
          objective = hint || "Подойди к пьедесталу";
        } else if (stop?.index === 3 && hint) {
          objective = hint;
        }
        const gallery = galleryAt(pos);
        if (gallery) {
          title = houseById(gallery.house)!.name;
          objective =
            quarters.door?.gallery === gallery
              ? "Проход открыт · Иди прямо"
              : gallery.house === save.house
                ? quarters.gateHint(gallery.house)
                : "Только для своего факультета";
        }
      }
    }
    el("hud").classList.toggle("class-route", !!traveler.subject);
    const showPlan = studying && !route && !wingAt(pos);
    if (el("quest").dataset.plan !== String(showPlan)) {
      el("quest").dataset.plan = String(showPlan);
      el("quest").setAttribute(
        "aria-label",
        showPlan ? "Расписание" : "Дневник заданий",
      );
    }
    if (route) {
      title =
        traveler.subject?.title ??
        (traveler.seekingShelf ? "Тайный вход" : sites[route].title);
      objective = "В пути · Иди по стрелке";
      if (route === "meadow") {
        objective = flight.active
          ? "За поезд · " + flightKey + " для посадки"
          : "Иди за виадук по стрелке";
      }
      if (route === "pitch") {
        objective = flight.active
          ? "Сядь на поле · " + flightKey
          : "За виадук · " + guideKey + " по стрелке";
      }
      if (traveler.subject) {
        if ("action" in traveler.subject) {
          objective =
            traveler.subject.teacher +
            " · " +
            traveler.subject.floor +
            "-й этаж";
        } else if (studying) {
          objective =
            schoolRoom(pos) === traveler.subject
              ? "Подойди к учителю"
              : `${traveler.subject.floor}-й этаж · ${traveler.subject.teacher}`;
        } else if (place === "hall" && !room) {
          objective = "Иди к арке «Учебное крыло»";
        } else {
          objective = "В пути · В Большой зал под часами";
        }
      }
    }
    if (traveler.guidedStar >= 0) {
      title = "Звёздная россыпь";
      if (!route) {
        objective = `Звёзды · ${save.caught.length} / 9`;
      }
    }
    if (quests.mode === "race") {
      title = "Выше шпилей";
      objective = `Кольца · ${quests.count} / ${course.length}`;
    }
    if (quests.mode === "lake") {
      title = "Озёрные светлячки";
      objective = `Поймано · ${quests.count} / ${spirits}`;
    }
    if (byFireflies(pos) && !route) {
      title = world.bloom === 5 ? "Радуга зажглась!" : "Разбуди цветы";
      objective =
        world.bloom === 5
          ? "Все 5 цветов раскрылись"
          : "Светлячки · " + world.bloom + " из 5";
    }
    const trip = traveler.journey.status;
    if (trip) {
      [location, title, objective] = trip;
      const shop = traveler.journey.shopAt(pos);
      if (shop) {
        title = shop.title;
      }
      if (route) {
        if (traveler.journey.zone === "village") {
          title = traveler.journey.townTarget.title;
          objective = "Иди за искрами · " + guideKey;
        } else if (traveler.journey.atStation) {
          objective = traveler.journey.ascending
            ? "Вверх по лестнице"
            : "Спустись к замку";
        } else {
          objective =
            traveler.journey.zone === "coach" ? "К двери вагона" : "К поезду";
        }
      }
    } else if (route === "station") {
      title = "Станция · Звёздный мост";
      objective = flight.active
        ? "Спустись перед арками"
        : "Иди к двери под арками";
    }
    if (traveler.hiking !== undefined) {
      title =
        traveler.hiking === "home" && route
          ? sites[route].title
          : landingSite(traveler.hiking).title;
      objective = "Иди по стрелке · " + guideKey;
    }
    if (route && flight.broom.active) {
      objective = flight.landing ? "Приземление" : "К цели · " + guideKey;
    }
    if (flight.active && inPass(pos)) {
      location = flightName(pos);
    }
    if (flight.voyage !== undefined) {
      title = landingSite(flight.voyage).title;
      objective =
        flight.remaining < 7
          ? "Посадка"
          : "Осталось · " + Math.ceil(flight.remaining) + " м";
    }
    if (traveler.ride.active) {
      title = traveler.ride.title;
      objective = traveler.ride.stage;
    }
    if (
      save.chime &&
      !route &&
      (hint.includes("Феликс") ||
        hint.includes("Барон") ||
        hint === "Разгадать записку")
    ) {
      title = chimeTitle;
      objective = errand(save.chime).step;
    }
    if (
      save.friendship &&
      !route &&
      !flight.active &&
      !trial &&
      !quests.mode &&
      (hint.includes("Соня") ||
        hint.includes("Эмма") ||
        hint === "Собрать булочки" ||
        (save.friendship === "dive" && distance(pos, sites.lake) < 14))
    ) {
      title = "Браслет дружбы";
      objective = nextErrand(save.friendship, save.rescue, save.reunited).title;
    }
    if (traveler.diving) {
      location = traveler.water.location;
      title = "Подводное королевство";
      objective =
        traveler.water.nearby?.name ??
        (location === "Жемчужная тропа" ? swimHint : "Исследуй глубины озера");
      const mission = traveler.water.rescue;
      if (location === "Жемчужная галерея") {
        objective = "К трону прямо, в залы по бокам";
      } else if (
        location === "Зал золотой арфы" ||
        location === "Коралловый сад"
      ) {
        const mosaic = traveler.water.mosaic;
        if (!mosaic) {
          objective = "Встань на звезду в центре зала";
        } else if (mosaic === traveler.water.performance) {
          objective = mosaic === "harp" ? "Мелодия прилива" : "Танец рыбок";
        } else {
          objective =
            mosaic === "harp" ? "Пробуди золотую арфу" : "Оживи коралловый сад";
        }
      } else if (location === "Ворота прилива" && !traveler.water.nearby) {
        objective = "Иди между стражами";
      } else if (location === "Западная галерея") {
        objective = "В конце галереи — обсерватория";
      } else if (location === "Восточная галерея") {
        objective = "В конце галереи — бальный зал";
      } else {
        objective = traveler.water.wingHint ?? objective;
      }
      objective = traveler.water.watchHint ?? objective;
      if (!mission.stage && location === "Крабий грот") {
        objective = "О решётке знает король Нерей";
      } else if (mission.stage && mission.stage !== "pearl") {
        title = "Просьба Нерея";
        objective =
          mission.stage === "return" &&
          traveler.water.nearby?.position === throne
            ? "Поговори с Нереем"
            : rescueTitles[mission.stage] +
              (mission.tracking ? " · " + guideKey : "");
      }
    }
    setCaption("place", location);
    announce(location, performance.now());
    setCaption("questTitle", title);
    setCaption("objective", objective);
    setCaption(
      "spell",
      flight.active
        ? "Набрать высоту"
        : place === "stars"
          ? "Левитация"
          : place === "bells"
            ? "Чарозвон"
            : room || studying
              ? "Сияние"
              : place === "hall" || quests.mode === "lake"
                ? "Пленение"
                : "Сияние",
    );
    if (mounted !== flight.active || changedInput) {
      mounted = flight.active;
      cast.innerHTML = icon(mounted ? "ascend" : "wand");
      cast.title = mounted
        ? "Набрать высоту · " + (pad ? "A / ×" : heightKey)
        : "Заклинание · " + (pad ? "RT / R2" : castKey);
      cast.setAttribute(
        "aria-keyshortcuts",
        second ? (mounted ? "Shift" : "Backspace") : mounted ? "Space" : "C",
      );
      const jumpLabel = pad ? "A / ×" : second ? "⇧" : "Пробел";
      setCaption("castKey", mounted ? jumpLabel : pad ? "RT" : castKey);
      cast.setAttribute("aria-label", mounted ? "Подняться" : "Заклинание");
      cast.classList.toggle("rise", mounted);
      el("lower").hidden = !mounted;

      el("wings").title =
        (mounted ? "Приземлиться · " : steed + " · ") + flightKey;
    }
    const passenger = traveler.ride.active || traveler.journey.sitting;
    jump.hidden = mounted || passenger || traveler.diving;
    el("actions").hidden = passenger || traveler.diving;
    const unavailable = String(
      traveler.airborne || flight.dismounting || traveler.swimming >= 0.4,
    );
    if (jump.getAttribute("aria-disabled") !== unavailable) {
      jump.setAttribute("aria-disabled", unavailable);
    }
    const canFly =
      !flight.active && !quests.mode && !traveler.diving && traveler.openSky;
    el("wings").hidden =
      flight.broom.active || (!flight.active && !canFly) || flight.landing;
    const broom = el("broom");
    const riding = flight.broom.active;
    broom.hidden = flight.landing || (!riding && !canFly);
    const action = riding
      ? flight.broom.course.confined
        ? "Выйти из матча"
        : "Приземлиться"
      : "Взлететь на метле";
    if (broom.getAttribute("aria-label") !== action || changedInput) {
      broom.setAttribute("aria-label", action);
      broom.title = action + (pad ? " · B / ○" : second ? " · 0" : " · X");
    }
    broom.classList.toggle("mounted", riding);
    if (previousHint !== hint || changedInput) {
      previousHint = hint;
      context.hidden = !hint;
      const emblem =
        hint === "Нырнуть" || hint === "Всплыть"
          ? icon("waves")
          : hint === "Спать"
            ? icon("sleep")
            : hint.includes("метл") || flight.broom.active
              ? icon("broom")
              : "";
      context.innerHTML = `<kbd>${pad ? "X / □" : second ? "Enter" : "F"}</kbd> ${emblem} ${hint}`;
    }
    el("hints").hidden =
      traveler.diving ||
      passenger ||
      !!hint ||
      casting ||
      !!quests.mode ||
      flight.active;
    meter.hidden = !casting && !quests.mode;
    const gauge = quests.mode || (casting ? trial.place : "");
    if (meter.dataset.mode !== gauge) {
      meter.dataset.mode = gauge;
      meter.classList.remove("aligned");
    }
    if (quests.mode === "race" && quests.goal) {
      const target = quests.goal;
      const bearing =
        Math.atan2(pos.x - target.x, pos.z - target.z) - traveler.heading;
      const dir = Math.atan2(Math.sin(bearing), Math.cos(bearing));
      const arrow =
        Math.abs(dir) < 0.18
          ? "↑"
          : Math.abs(dir) > 2.58
            ? "↶"
            : dir > 0
              ? "↖"
              : "↗";
      // The text keeps the coarse arrow, the drawn needle points exactly.
      meter.style.setProperty("--bearing", `${(-dir).toFixed(3)}rad`);
      setCaption(
        "meter",
        `${arrow}  ${Math.ceil(distance(pos, target))} м  ·  ${Math.ceil(raceLimit - quests.elapsed)} с`,
      );
    } else if (quests.mode === "lake") {
      setCaption(
        "meter",
        `Ловите светлячков · ${Math.ceil(iceLimit - quests.elapsed)} с`,
      );
    }
    if (casting) {
      if (trial.place === "bells") {
        if (!meter.querySelector("#beat")) {
          const colors = ["#79dbff", "#ffce6b", "#ff809e"];
          const keys = ["snow", "spark", "heart"]
            .map(
              (s, i) =>
                `<button style="color:${colors[i]}" data-note="${i}" aria-label="Колокол ${i + 1}">${icon(s)}</button>`,
            )
            .join("");
          meter.innerHTML = `<span id="beat"></span>${keys}<button data-replay title="Повторить мелодию · ${second ? ";" : "R"}" aria-label="Повторить мелодию">${icon("switch")}</button>`;
        }
        setCaption(
          "beat",
          trial.demoTime > 0
            ? "Слушайте"
            : `Повторите · ${trial.count} / ${trial.notes.length}`,
        );
        meter
          .querySelectorAll("[data-note]")
          .forEach((btn, i) =>
            btn.classList.toggle("lit", trial.highlight === i),
          );
      } else if (trial.place === "stars") {
        const aligned =
          Math.abs(trial.height - ringHeights[trial.round]) < 0.096;
        meter.classList.toggle("aligned", trial.lifted && aligned);
        setCaption(
          "meter",
          trial.lifted
            ? aligned
              ? "Отпустите сейчас!"
              : "Отпустите в кольце"
            : "Удерживайте палочку, чтобы поднять луну",
        );
      } else {
        setCaption(
          "meter",
          `Нажимайте на книги · ${Math.ceil(32 - trial.elapsed)} с`,
        );
      }
    }
    showPassers();
    const hideTeachers =
      world.welcome.active ||
      traveler.diving ||
      inCottage(pos) ||
      flight.active ||
      casting ||
      !!quests.mode ||
      !!route;
    const felix = world.felix.root;
    const questMark = !save.chime || save.chime === "return";
    if (hideTeachers || !felix.visible || distance(pos, felix.position) > 10) {
      felixSign.hidden = true;
    } else {
      if (felixSign.classList.contains("marked") !== questMark) {
        felixSign.classList.toggle("marked", questMark);
        felixSign.innerHTML = questMark
          ? '<b aria-hidden="true">!</b>'
          : icon("conversation");
      }
      positionSign(felixSign, felix.position, 2.38);
    }
    for (const { node, actor } of markers) {
      const d = distance(pos, actor.root.position);
      if (hideTeachers || d > 10 || d < 1.6) {
        node.hidden = true;
        continue;
      }
      positionSign(
        node,
        actor.root.position,
        actor.id === "skater" ? 2.19 : 2.73,
      );
    }
  }
  return {
    show,
    notify,
    update,
    updateProfile,
    menu,
    confirmRestart,
    mix,
    diary,
    calendar,
    chooseDate,
    get chosenDay() {
      return chosenDay;
    },
    finale,
    talk,
    greet,
    offerRescue(member: Member) {
      paper.querySelector(".reef-talk")!.outerHTML = rescueOffer(member);
      paper
        .querySelector<HTMLButtonElement>(".choices button")
        ?.focus({ preventScroll: true });
    },
    ask,
    help,
    map,
    close,
    result,
    cast,
    isOpen: () => !!mode,
    mode: () => mode,
  };
}

export function decorate() {
  document
    .querySelectorAll<HTMLElement>("[data-icon]")
    .forEach((node) => (node.innerHTML = icon(node.dataset.icon!)));
}
