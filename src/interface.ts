import * as T from "three";
import { createWizard } from "./characters";
import { icon } from "./icons";
import {
  names,
  places,
  trials,
  ringHeights,
  doorways,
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

export function gameUI(renderer: T.WebGLRenderer, save: Save) {
  const photos = portraits(renderer);
  const modal = el("modal");
  const paper = el("paper");
  const context = el("context");
  const message = el("message");
  const meter = el("meter");
  const cast = el("magic");
  const markers = [...doorways, { x: 0, z: 8.5, to: "yard" as const }].map(
    ({ x, z, to }) => {
      const node = document.createElement("button");
      node.title = names[to];
      node.className = "sign round";
      node.innerHTML = icon(to === "yard" ? "left" : to);
      node.setAttribute("aria-label", names[to]);
      node.dataset.destination = to;
      el("markers").append(node);
      return {
        node,
        point: new T.Vector3(x, to === "hall" ? 7.43 : 3.26, z),
        to,
      };
    },
  );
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
      <button class="cta secondary" data-action="map">Карта замка</button>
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
      <p>Щёлкните по цели или нажмите Пробел для заклинания. Колокола звучат по клавишам 1, 2, 3. Нажмите R, чтобы снова послушать мелодию. У двери нажмите F. Клавиша M открывает карту, Tab меняет героя, V управляет звуком, Esc ставит игру на паузу.</p>
      <p>На сенсорном экране двигайтесь левым стиком, проведите по экрану для обзора и коснитесь цели, чтобы колдовать.</p>
      <button class="cta" data-action="menu">Назад</button>
    `,
    );
  }
  function map(current: Place) {
    const row = (p: Place) => {
      const done = p !== "yard" && save.seals.includes(p);
      const note =
        p === "yard"
          ? `Звёзды во дворе · ${save.caught.length} / 9`
          : trials[p];
      return `<button class="row" data-action="${current === p ? "close" : p}">
        <i class="medal">${icon(p)}</i>
        <span><strong>${names[p]}</strong><small>${note}${current === p ? " · Вы здесь" : ""}</small></span>
        ${icon(done ? "done" : p === current ? "crest" : "right")}
      </button>`;
    };
    show(
      "map",
      "Карта Хогвартса",
      `
      <p>Выберите место, чтобы перенестись туда.<br>Печати лунных часов · ${save.seals.length} / 3</p>
      ${places.map(row).join("")}
    `,
    );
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
      <button class="cta" data-action="${win ? (all ? "yard" : "map") : "start"}">${win ? (all ? "Смотреть салют" : "Карта замка") : "Попробовать ещё раз"}</button>
      <button class="cta secondary" data-action="${win ? "start" : "map"}">${win ? "Сыграть снова" : "Карта замка"}</button>
      <div class="settings"><button data-action="close">Остаться здесь</button></div>
    `,
    );
  }

  let previousHint = "";
  function update(
    place: Place,
    trial: Trial | null,
    door: Place | undefined,
    camera: T.Camera,
  ) {
    const outside = place === "yard";
    const casting = !!trial && !trial.finished;
    setCaption("place", names[place]);
    setCaption(
      "questTitle",
      place === "yard" ? "Тайна лунных часов" : trials[place],
    );
    let objective = `Соберите печати замка · ${save.seals.length} / 3`;
    if (place !== "yard") {
      objective = save.seals.includes(place)
        ? "Печать получена"
        : "Испытание волшебников";
    } else if (save.seals.length === 3) {
      objective =
        save.caught.length < 9
          ? "Найдите все звёзды во дворе"
          : "Все испытания пройдены";
    }
    if (casting) {
      objective =
        trial.place === "hall"
          ? `Поймано книг · ${trial.count} / 5`
          : `Раунд · ${trial.round + 1} / 3`;
    }
    setCaption("objective", objective);
    setCaption(
      "spell",
      place === "stars"
        ? "Левитация"
        : place === "bells"
          ? "Чарозвон"
          : place === "hall"
            ? "Пленение"
            : "Сияние",
    );
    const hint = trial?.finished
      ? ""
      : door
        ? `Переход · ${names[door]}`
        : !outside && !casting
          ? "Начать испытание"
          : "";
    if (previousHint !== hint) {
      previousHint = hint;
      context.hidden = !hint;
      context.innerHTML = `<kbd>F</kbd> ${hint}`;
    }
    el("hints").hidden = !!hint || casting;
    meter.hidden = !casting;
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
    for (const { node, to, point } of markers) {
      const inPlace = outside ? to !== "yard" : to === "yard";
      const p = point.clone().project(camera);
      node.hidden =
        !inPlace ||
        casting ||
        p.z < 0 ||
        p.z > 1 ||
        Math.abs(p.x) > 0.95 ||
        Math.abs(p.y) > 0.77 ||
        door === to;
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
