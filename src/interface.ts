import { houseById, crest } from "./houses";
import { inMill } from "./mill";
import { atlas, dialogue, journal, type Speaker } from "./journal";
import type { createWorld } from "./world";
import { distance, inCourtyard, inCottage, sites, trackOffset } from "./land";
import { course, iceLimit, raceLimit, spirits } from "./adventure";
import * as T from "three";
import { createWizard } from "./characters";
import { schoolDate, seasonNames, type Season } from "./calendar";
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

function portraits(renderer: T.WebGLRenderer, season: Season) {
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
  const photos = heroes.map((_, i) => {
    const actor = createWizard(i);
    actor.setSeason(season);
    stage.add(actor.root);
    renderer.render(stage, camera);
    const url = renderer.domElement.toDataURL();
    stage.remove(actor.root);
    actor.root.traverse((node) => {
      if (node instanceof T.Mesh) {
        node.geometry.dispose();
      }
    });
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
  function photos() {
    const season = schoolDate(save.day).season;
    let set = portraitSets.get(season);
    if (!set) {
      set = portraits(renderer, season);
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
  const markers = actors.map((actor) => {
    const node = document.createElement("button");
    node.title = actor.name;
    node.className = "sign round";
    node.innerHTML = icon("conversation");
    node.setAttribute("aria-label", actor.name);
    node.dataset.destination = "talk-" + actor.id;
    el("markers").append(node);
    return { node, actor };
  });
  let messageTimer: number | undefined;
  let mode = "";
  function updateProfile() {
    const date = schoolDate(save.day);
    const season = seasonNames[date.season];
    const calendar = el("calendar");
    if (calendar.dataset.season !== date.season) {
      calendar.dataset.season = date.season;
      el("seasonSign").innerHTML = seasonSign(date.season);
    }
    calendar.setAttribute(
      "aria-label",
      `Календарь · ${season} · ${date.label}`,
    );
    calendar.title = `Календарь · ${season} · ${date.label} · K`;
    setCaption("date", date.label);
    el("audio").innerHTML = icon(save.muted ? "muted" : "sound");
    setCaption("name", heroes[save.hero]);
    const house = houseById(save.house);
    const insignia = el("insignia");
    insignia.hidden = !house;
    if (!house && insignia.dataset.house) {
      delete insignia.dataset.house;
      insignia.replaceChildren();
      el("player").title = "Сменить волшебника · Tab";
    } else if (house && insignia.dataset.house !== house.id) {
      insignia.innerHTML = crest(house);
      insignia.dataset.house = house.id;
      el("player").title = `Факультет «${house.name}» · Сменить героя · Tab`;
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
      '[aria-current="date"], .cta, .row',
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
        ${chapter("map", "Карта долины")}
        ${chapter("journal", "Дневник заданий")}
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
      <p>Ты снова окажешься во дворе 1 сентября и сможешь выбрать факультет. Текущий прогресс, награды и рекорды сотрутся.</p>
      <button class="cta" data-action="menu">Отмена</button>
      <button class="cta secondary" data-action="confirm-restart">Да, начать заново</button>
    `,
    );
  }
  function mix(body: string) {
    show("mix", "Звук и музыка", body);
  }
  function help() {
    const sections = [
      keymap("Прогулка", [
        ["W A S D", "Ходьба"],
        ["Shift", "Бег"],
        ["Пробел", "Прыжок с места или на бегу"],
        ["Q E", "Поворот камеры"],
        ["Колесо", "Расстояние до героя"],
      ]),
      keymap("Волшебство", [
        ["C", "Заклинание в центре кадра или щелчок по цели"],
        ["F", "Разговор и испытание"],
        ["1 2 3", "Колокола"],
        ["R", "Послушать мелодию снова"],
      ]),
      keymap("Полёт на Инее", [
        ["B", "Взлёт и посадка на открытом месте"],
        ["W S", "Движение"],
        ["A D", "Поворот"],
        ["Пробел C", "Вверх и вниз"],
        ["Shift", "Быстрее"],
        ["F", "Начать гонку"],
      ]),
      keymap("Меню", [
        ["M", "Карта с маршрутами"],
        ["J", "Задания"],
        ["K", "Календарь"],
        ["Tab", "Сменить героя"],
        ["V", "Звук"],
        ["P", "Фоторежим"],
        ["Esc", "Пауза"],
      ]),
    ];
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
      <div class="keymaps">${sections.join("")}</div>
      <p class="note">На карте и в дневнике выберите цель стрелками и нажмите Enter. Чтобы осмотреться, ведите мышью с зажатой кнопкой.</p>
      <button class="cta" data-action="menu">Назад</button>
    `,
    );
  }
  function map() {
    show("map", "Карта долины", atlas(pos, traveler.heading, save));
  }
  function calendar() {
    show("calendar", "Времена года", almanac(save.day));
  }
  function diary() {
    show("journal", "Дневник заданий", journal(save));
  }
  function talk(actor: Speaker) {
    show("dialogue", actor.name, dialogue(actor, save));
    world.chat(actor.id);
  }
  function finale() {
    const lights = Array.from({ length: 7 }, () => icon("star8")).join("");
    show(
      "finale",
      "Семь огней",
      `
      <div class="summary">Все семь наград собраны</div>
      <img class="newcomer" alt="Ива" src="${photos()[2]}">
      <p>Семь искр вспыхнули над башнями. На их свет из-за гор вернулась Ива, хранительница северного сияния. Теперь она может путешествовать вместе с Мирой и Львом.</p>
      <button class="cta" data-action="iva">Играть за Иву</button>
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

  let previousHint = "";
  let mounted = false;
  function update(place: Place, trial: Trial | null, hint: string) {
    const outside = place === "yard";
    const casting = !!trial && !trial.finished;
    let location = names[place];
    if (flight.active) {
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
    if (world.welcome.active) {
      title = "Первое сентября";
      objective = world.welcome.announcement || "Выберите факультет";
    }
    if (casting) {
      objective =
        trial.place === "hall"
          ? `Поймано книг · ${trial.count} / 5`
          : `Раунд · ${trial.round + 1} / 3`;
    }
    if (flight.active) {
      title = flight.landing ? "Приземление" : "Иней";
      objective = `Высота · ${Math.round(pos.y)} м`;
    }
    if (route) {
      title = sites[route].title;
      objective = "В пути · " + Math.ceil(traveler.metresLeft) + " м";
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
            : place === "hall" || quests.mode === "lake"
              ? "Пленение"
              : "Сияние",
    );
    if (mounted !== flight.active) {
      mounted = flight.active;
      cast.innerHTML = icon(mounted ? "ascend" : "wand");
      cast.title = mounted ? "Набрать высоту · Пробел" : "Заклинание · C";
      cast.setAttribute("aria-keyshortcuts", mounted ? "Space" : "C");
      setCaption("castKey", mounted ? "Пробел" : "C");
      cast.setAttribute("aria-label", mounted ? "Подняться" : "Заклинание");
      cast.classList.toggle("rise", mounted);
      el("lower").hidden = !mounted;
      jump.hidden = mounted;
      el("wings").title = mounted ? "Приземлиться · B" : "Взлететь · B";
    }
    const unavailable = String(
      traveler.airborne || flight.dismounting || traveler.swimming >= 0.4,
    );
    if (jump.getAttribute("aria-disabled") !== unavailable) {
      jump.setAttribute("aria-disabled", unavailable);
    }
    el("wings").hidden =
      (!flight.active && (!traveler.openSky || !!quests.mode)) ||
      flight.landing;
    if (previousHint !== hint) {
      previousHint = hint;
      context.hidden = !hint;
      context.innerHTML = `<kbd>F</kbd> ${hint}`;
    }
    el("hints").hidden = !!hint || casting || !!quests.mode || flight.active;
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
          meter.innerHTML = `<span id="beat"></span>${keys}<button data-replay title="Повторить мелодию · R" aria-label="Повторить мелодию">${icon("switch")}</button>`;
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
    for (const { node, actor } of markers) {
      const d = distance(pos, actor.root.position);
      const p = actor.root.position.clone();
      p.y += actor.id === "skater" ? 2.19 : 2.73;
      p.project(camera);
      node.hidden =
        world.welcome.active ||
        inCottage(pos) ||
        flight.active ||
        casting ||
        !!quests.mode ||
        !!route ||
        d > 10 ||
        d < 1.6 ||
        p.z < 0 ||
        p.z > 1 ||
        Math.abs(p.x) > 0.93 ||
        Math.abs(p.y) > 0.7;
      if (node.hidden) {
        continue;
      }
      node.style.transform = `translate(${((p.x + 1) * innerWidth) / 2}px,${((1 - p.y) * innerHeight) / 2}px)`;
    }
  }
  return {
    notify,
    update,
    updateProfile,
    menu,
    confirmRestart,
    mix,
    diary,
    calendar,
    finale,
    talk,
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
