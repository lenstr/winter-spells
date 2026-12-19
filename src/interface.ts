import { atlas, dialogue, journal, type Speaker } from "./journal";
import type { createWorld } from "./world";
import { distance, inCourtyard, sites } from "./land";
import { course, iceLimit, raceLimit, spirits } from "./adventure";
import * as T from "three";
import { createWizard } from "./characters";
import { icon } from "./icons";
import {
  names,
  trials,
  ringHeights,
  type Place,
  type Save,
  type Trial,
} from "./rules";

export const el = (id: string) => document.getElementById(id)!;
const ornament = `<div class="ornament">${icon("crest")}</div>`;
const closeButton = `<button class="round close" data-action="close" aria-label="Закрыть">${icon("cross")}</button>`;
const namesOfHeroes = ["Мира", "Лев"];
export function setCaption(id: string, value: string) {
  const node = el(id);
  if (node.textContent !== value) {
    node.textContent = value;
  }
}

function portraits(renderer: T.WebGLRenderer) {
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
  const photos = [0, 1].map((i) => {
    const actor = createWizard(i);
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
  const photos = portraits(renderer);
  const modal = el("modal");
  const paper = el("paper");
  const context = el("context");
  const message = el("message");
  const meter = el("meter");
  const cast = el("magic");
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
    el("audio").innerHTML = icon(save.muted ? "muted" : "sound");
    setCaption("name", namesOfHeroes[save.hero]);
    (el("face") as HTMLImageElement).src = photos[save.hero];
    setCaption("score", String(save.caught.length));
  }
  updateProfile();

  function notify(text: string, delay = 2400) {
    window.clearTimeout(messageTimer);
    message.textContent = text;
    message.hidden = false;
    messageTimer = window.setTimeout(() => (message.hidden = true), delay);
  }
  function show(id: string, title: string, body: string) {
    mode = id;
    paper.dataset.view = id;
    modal.hidden = false;
    el("hud").inert = true;
    paper.innerHTML = `${closeButton}${ornament}<h2>${title}</h2>${body}`;
    const primary = paper.querySelector<HTMLElement>(".cta, .row");
    primary?.focus({ preventScroll: true });
  }
  function close() {
    mode = "";
    modal.hidden = true;
    el("hud").inert = false;
  }
  function menu() {
    const next = namesOfHeroes[1 - save.hero];
    show(
      "menu",
      "Зимние чары",
      `
      <p>В Хогвартсе замерли лунные часы. Пройдите три испытания и соберите печати, чтобы часы пробили полночь.</p>
      <button class="cta" data-action="close">Продолжить</button>
      <button class="cta secondary" data-action="map">Карта долины</button>
      <button class="cta secondary" data-action="journal">Дневник заданий</button>
      <button class="cta secondary" data-action="hero">Сменить героя · ${next}</button>
      <div class="settings">
        <button data-action="help">Управление</button>
        <button data-action="sound">Звук ${save.muted ? "выкл." : "вкл."}</button>
        <button data-action="graphics">Графика · ${save.economy ? "лёгкая" : "высокая"}</button>
      </div>
    `,
    );
  }
  function help() {
    show(
      "help",
      "Управление",
      `
      <p>Ходите клавишами WASD, удерживайте Shift для бега. Поворачивайте камеру мышью с зажатой кнопкой или клавишами Q и E. Колесо меняет расстояние до героя.</p>
      <p>Щёлкните по цели или нажмите Пробел для заклинания. Колокола звучат по клавишам 1, 2, 3. Нажмите R, чтобы снова послушать мелодию. Войдите под арку пешком. F начинает разговор или испытание. M открывает карту с маршрутами, J — задания, Tab меняет героя, V управляет звуком, Esc ставит игру на паузу.</p>
      <p>На открытом месте нажмите B для взлёта или посадки. W и S — движение, A и D — поворот, Пробел — вверх, C — вниз. Shift ускоряет полёт. F начинает гонку.</p>
      <p>На сенсорном экране двигайтесь левым стиком, проведите по экрану для обзора и коснитесь цели, чтобы колдовать.</p>
      <button class="cta" data-action="menu">Назад</button>
    `,
    );
  }
  function map() {
    show("map", "Карта долины", atlas(pos, traveler.heading, save));
  }
  function diary() {
    show("journal", "Дневник заданий", journal(save));
  }
  function talk(actor: Speaker) {
    show("dialogue", actor.name, dialogue(actor, save));
  }
  function result(trial: Trial, win: boolean) {
    const all = win && save.seals.length === 3;
    const time =
      trial.place === "hall" && win
        ? `Время — ${trial.elapsed.toFixed(1)} с. Рекорд — ${save.record.toFixed(1)} с.`
        : "";
    const details = win
      ? all
        ? "Три печати собраны. Во дворе вас ждёт праздничный салют."
        : `Печати лунных часов · ${save.seals.length} из 3`
      : `Вы поймали ${trial.count} из 5 книг. Попробуйте ещё раз!`;
    show(
      "result",
      win ? (all ? "Часы пробили полночь" : "Печать получена") : "Время вышло",
      `
      <p>${details} ${time}</p>
      <button class="cta" data-action="${win ? (all ? "yard" : "map") : "start"}">${win ? (all ? "Во двор к салюту" : "Карта долины") : "Попробовать ещё раз"}</button>
      <button class="cta secondary" data-action="${win ? "start" : "map"}">${win ? "Сыграть снова" : "Карта долины"}</button>
      <div class="settings"><button data-action="close">Остаться здесь</button></div>
    `,
    );
  }

  let previousHint = "";
  let mounted = false;
  function update(place: Place, trial: Trial | null, hint: string) {
    const outside = place === "yard";
    const casting = !!trial && !trial.finished;
    let location = names[place];
    if (flight.active) {
      location = "Над долиной";
    } else if (outside && !inCourtyard(pos)) {
      location =
        Object.values(sites)
          .filter((p) => distance(p, pos) < 10)
          .sort((a, b) => distance(a, pos) - distance(b, pos))[0]?.title ??
        "Снежная долина";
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
      objective = "В пути · " + Math.ceil(distance(pos, sites[route])) + " м";
    }
    if (quests.mode === "race") {
      title = "Выше шпилей";
      objective = `Кольца · ${quests.count} / ${course.length}`;
    }
    if (quests.mode === "lake") {
      title = "Светлячки на льду";
      objective = `Поймано · ${quests.count} / ${spirits}`;
    }
    setCaption("place", location);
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
      cast.title = mounted ? "Набрать высоту · Пробел" : "Заклинание · Пробел";
      cast.setAttribute("aria-label", mounted ? "Подняться" : "Заклинание");
      cast.classList.toggle("rise", mounted);
      el("lower").hidden = !mounted;
      el("wings").title = mounted ? "Приземлиться · B" : "Взлететь · B";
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
    diary,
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
