import { sorting } from "./sorting";
import {
  daysPerMonth,
  months,
  nextDay,
  schoolDate,
  seasonNames,
} from "./calendar";
import { icon } from "./icons";
import { wandFocus } from "./aim";
import { mixer, volumeScreen } from "./mixer";
import { findStar } from "./stargazing";
import { finale } from "./finale";
import { photoMode } from "./photography";
import { letterAction } from "./letter";
import { brewGame } from "./brewing";
import { siteIds, sites, distance, inCottage, type Site } from "./land";
import type { Event as AdventureEvent } from "./adventure";
import { entries } from "./journal";
import { controls } from "./controls";
import { gameUI, decorate, el } from "./interface";
import { Music } from "./music";
import { createWorld } from "./world";
import {
  Trial,
  loadSave,
  descriptions,
  hasAllAwards,
  nextHero,
  newYear,
  raceTime,
  type Place,
  type Signal,
} from "./rules";

const storageKey = "winter-spells.v1";
function readProgress() {
  try {
    return loadSave(localStorage.getItem(storageKey));
  } catch {
    return loadSave(null);
  }
}

async function start() {
  decorate();
  const canvas = el("world") as HTMLCanvasElement;
  const save = readProgress();
  const music = new Music();
  const preparing = music.prepare().catch((error) => {
    console.warn("Не удалось загрузить звук", error);
  });
  const world = await createWorld(canvas, save);
  await preparing;
  const { view, traveler } = world;
  const { flight, pos } = traveler;
  const { quests, welcome } = world;
  const ui = gameUI(world, save);
  const aim = wandFocus(canvas, el("hud"), world);
  const studio = photoMode(world);
  const ceremony = finale(world, music);
  const sortingDay = sorting(world, music, (house) => {
    save.house = house.id;
    store();
  });
  let attending = false;
  const hasProgress =
    save.errands ||
    save.letter ||
    save.caught.length ||
    save.seals.length ||
    save.medals.length;
  if (!save.house && save.day === 0 && !hasProgress) {
    welcome.gather();
  }
  const title = el("epilogue");
  let wantsFinale = false;
  function endFinale() {
    ceremony.end();
    el("hud").hidden = false;
    title.hidden = true;
    ui.finale();
  }
  el("skip").onclick = endFinale;
  const audio = mixer(save, music, el("paper"), store);
  music.mute(save.muted);
  let contextLost = false;
  function muteForOverlay() {
    const sidebar = ui.isOpen() && !["dialogue", "mix"].includes(ui.mode());
    music.pause(contextLost || document.hidden || studio.active || sidebar);
  }
  document.addEventListener("visibilitychange", muteForOverlay);
  let place: Place = "yard";
  let trial: Trial | null = null;
  let speaker = "";
  let showResultAt = 0;
  let elapsed = 0;
  let finished = false;

  function store() {
    ui.updateProfile();
    try {
      localStorage.setItem(storageKey, JSON.stringify(save));
    } catch {
      ui.notify("Сохранение недоступно в этом окне браузера");
    }
  }
  function paused() {
    return contextLost || ui.isOpen() || studio.active;
  }
  function travel(to: Site, star = -1) {
    wantsFinale = false;
    attending = false;
    welcome.disperse();
    ui.close();
    el("message").hidden = true;
    ui.cast.classList.remove("casting");
    music.release();
    trial = null;
    showResultAt = 0;
    quests.cancel();
    traveler.guide(to, star);
  }
  function hunt() {
    const next = findStar(pos, save.caught);
    if (next >= 0) {
      travel("yard", next);
    }
  }
  function award(id: string, successMessage?: string) {
    if (!save.medals.includes(id)) {
      save.medals.push(id);
      world.celebrate();
      music.play("seal");
      const prize =
        successMessage ??
        `Награда · ${entries(save).find((item) => item.id === id)?.title}`;
      const finale = hasAllAwards(save);
      const message = finale
        ? prize + " Семь наград! Откройте дневник, чтобы увидеть финал."
        : prize;
      ui.notify(message, finale ? 6200 : successMessage ? 4100 : 2400);
    } else if (successMessage) {
      ui.notify(successMessage, 4100);
    }
    store();
  }
  const brewing = brewGame(
    world,
    music,
    () => {
      save.aurora = true;
      award("brew");
    },
    () => travel("lake"),
  );
  function handleEvent(event?: AdventureEvent) {
    switch (event) {
      case "gate":
        music.play("star", 1 + quests.count * 0.026);
        world.celebrate();
        break;
      case "finish":
        award(
          "race",
          `Гонка пройдена за ${raceTime(quests.elapsed)}! Лучшее время · ${raceTime(save.raceBest)}.`,
        );
        break;
      case "timeout":
        ui.notify("Время вышло. Попробуйте ещё раз.");
        break;
      case "fled":
        ui.notify("Вы покинули озеро");
        break;
      case "ice":
        music.play("star", 1 + quests.count * 0.045);
        break;
      case "thaw":
        world.celebrate();
        music.play("seal");
        store();
        ui.notify(
          `Все огоньки пойманы за ${raceTime(quests.elapsed)}! Вернитесь к Тиму.`,
          4100,
        );
        break;
      case "beacon":
      case "lit":
        music.play("star");
        store();
        ui.notify(
          event === "lit"
            ? "Маяки горят! Вернитесь к лесничему."
            : `Маяк зажжён · ${save.beacons.length} / 3`,
        );
        break;
    }
  }
  function talk(id: string) {
    const actor = world.actors.find((person) => person.id === id);
    if (
      welcome.active ||
      !actor ||
      flight.active ||
      distance(pos, actor.root.position) > 10.5
    ) {
      return;
    }
    speaker = id;
    traveler.resetInputs();
    traveler.stop();
    ui.talk(actor);
  }
  function flightAction() {
    if (flight.landing || traveler.airborne || quests.mode === "lake") {
      return;
    }
    if (!traveler.takeOff()) {
      ui.notify("Для взлёта выйдите на открытое место");
      return;
    }
    quests.cancel();
    music.play("lift");
    world.celebrate();
    if (!flight.landing) {
      const instructions = matchMedia("(pointer: coarse)").matches
        ? "Ведите пальцем слева, меняйте высоту стрелками справа"
        : "W — вперёд · A и D — поворот · Пробел и C — высота";
      ui.notify(instructions, 3600);
    }
  }
  function nearSteed() {
    return (
      traveler.openSky &&
      (distance(pos, flight.body.position) < 3.2 ||
        distance(pos, sites.perch) < 2.5)
    );
  }
  function context() {
    if (traveler.destination || trial || quests.mode || flight.landing) {
      return "";
    }
    if (welcome.inReach) {
      return "Сесть на стул";
    }
    if (flight.active) {
      return "Начать гонку";
    }
    if (inCottage(pos)) {
      return "Сварить зелье";
    }
    if (quests.beacon(pos) >= 0) {
      return "Зажечь маяк";
    }
    if (traveler.guidedStar >= 0) {
      return save.caught.includes(traveler.guidedStar)
        ? "К следующей звезде"
        : "Зажечь звезду";
    }
    const letter = letterAction(pos, save);
    if (letter) {
      return letter;
    }
    const actor = world.nearby();
    if (actor) {
      return actor.name;
    }
    if (nearSteed()) {
      return "Взлететь на Инее";
    }
    if (place !== "yard") {
      return "Начать испытание";
    }
    return "";
  }
  function interact() {
    if (!context()) {
      return;
    }
    const actor = world.nearby();
    if (welcome.inReach) {
      cancelCast();
      sortingDay.begin();
    } else if (flight.active) {
      quests.begin("race");
      ui.notify(
        "Летите через золотые кольца. Стрелка укажет направление.",
        3300,
      );
    } else if (inCottage(pos)) {
      brewing.open();
    } else if (quests.beacon(pos) >= 0 || letterAction(pos, save)) {
      cast();
    } else if (traveler.guidedStar >= 0) {
      if (save.caught.includes(traveler.guidedStar)) {
        hunt();
      } else {
        collect(traveler.guidedStar);
      }
    } else if (actor) {
      talk(actor.id);
    } else if (nearSteed()) {
      flightAction();
    } else {
      begin();
    }
  }
  function begin() {
    if (place === "yard") {
      return;
    }
    ui.close();
    el("message").hidden = true;
    traveler.resetInputs();
    traveler.stop();
    trial = new Trial(place);
    showResultAt = 0;
    if (place !== "bells") {
      music.play("wand");
    }
  }
  function cancelCast() {
    music.release();
    if (trial) {
      trial.lifted = false;
    }
    ui.cast.classList.remove("casting");
  }
  function changeDate(day: number) {
    save.day = day;
    world.syncCalendar();
    welcome.disperse();
    if (
      day === 0 &&
      !save.house &&
      !flight.active &&
      !traveler.destination &&
      distance(pos, sites.yard) < 3
    ) {
      welcome.gather();
    }
    ui.close();
    const date = schoolDate(day);
    ui.notify(`${date.label} · ${seasonNames[date.season]}`, 1800);
    store();
    music.play("pages");
    // Painting the landscape can take longer than a frame. Keep that time
    // out of the flight controls and any suspended trials.
    previous = performance.now();
  }
  function restart() {
    ui.close();
    cancelCast();
    el("message").hidden = true;
    wantsFinale = false;
    attending = false;
    showResultAt = 0;
    elapsed = 0;
    trial = null;
    place = "yard";
    quests.cancel();
    welcome.disperse();
    flight.reset();
    // Quests and the interface share this record. Keep the references and
    // the user's sound and graphics preferences while starting a new story.
    Object.assign(save, newYear(save));
    world.syncCalendar();
    world.pose("yard");
    world.tintWand();
    welcome.gather();
    store();
    music.play("pages");
    previous = performance.now();
  }
  function command(action: string) {
    if (showResultAt && (action === "context" || action === "start")) {
      return;
    }
    if (siteIds.includes(action as Site)) {
      travel(action as Site);
      return;
    }
    if (action.startsWith("talk-")) {
      talk(action.slice(5));
      return;
    }
    if (ui.mode() === "calendar" && action.startsWith("month-")) {
      const month = Number(action.slice(6));
      if (Number.isInteger(month) && months[month]) {
        changeDate(month * daysPerMonth);
      }
      return;
    }
    if (["menu", "map", "close", "journal", "calendar"].includes(action)) {
      traveler.resetInputs();
      cancelCast();
    }
    switch (action) {
      case "close":
        ui.close();
        break;
      case "map":
        if (ui.mode() === "map") {
          ui.close();
        } else {
          ui.map();
        }
        break;
      case "restart":
        if (ui.mode() === "menu") {
          ui.confirmRestart();
        }
        break;
      case "confirm-restart":
        if (ui.mode() === "restart") {
          restart();
        }
        break;
      case "school":
        if (save.day === 0 && !save.house) {
          if (welcome.inReach) {
            ui.close();
            sortingDay.begin();
          } else {
            travel("yard");
            attending = true;
          }
        }
        break;
      case "menu":
        ui.menu();
        break;
      case "help":
        ui.help();
        break;
      case "start":
        begin();
        break;
      case "iva":
      case "hero":
        save.hero = action === "iva" && hasAllAwards(save) ? 2 : nextHero(save);
        traveler.hero(save.hero);
        store();
        ui.close();
        world.celebrate();
        music.play("star");
        break;
      case "mix":
        ui.mix(volumeScreen(save));
        break;
      case "restoreLevels":
        audio.reset();
        ui.mix(volumeScreen(save));
        break;
      case "sound":
        save.muted = !save.muted;
        music.mute(save.muted);
        store();
        if (ui.mode() === "mix") {
          ui.mix(volumeScreen(save));
        } else if (ui.mode() === "menu") {
          ui.menu();
        }
        break;
      case "sky":
        if (save.medals.includes("brew")) {
          save.aurora = !save.aurora;
          store();
          ui.menu();
        }
        break;
      case "stargazing":
        hunt();
        break;
      case "finale":
        if (hasAllAwards(save)) {
          travel("yard");
          wantsFinale = true;
        }
        break;
      case "photo":
        ui.close();
        cancelCast();
        studio.open();
        break;
      case "graphics":
        save.economy = !save.economy;
        view.economy(save.economy);
        redraw = true;
        store();
        ui.menu();
        break;
      case "calendar":
        if (ui.mode() === "calendar") {
          ui.close();
        } else {
          ui.calendar();
        }
        break;
      case "next-day":
        if (ui.mode() === "calendar") {
          changeDate(nextDay(save.day));
        }
        break;
      case "journal":
        if (ui.mode() === "journal") {
          ui.close();
        } else {
          ui.diary();
        }
        break;
      case "jump":
        if (!paused() && !brewing.active && !ceremony.active && !showResultAt) {
          traveler.leap();
        }
        break;
      case "fly":
        flightAction();
        break;
      case "context":
        interact();
        break;
      case "accept":
        save.errands = true;
        store();
        ui.close();
        ui.notify("Огни долины · Выберите маяк в дневнике заданий", 4100);
        break;
      case "claim":
        ui.close();
        award(speaker);
        break;
      case "ice":
        ui.close();
        quests.begin("lake");
        break;
      case "replay":
        if (trial?.place === "bells" && !trial.finished) {
          trial.replay();
        }
        break;
    }
  }
  function resolve(signal: Signal) {
    if (!trial) {
      return;
    }
    if (signal === "won" || signal === "lost") {
      finished = signal === "won";
      if (finished) {
        if (!save.seals.includes(trial.place)) {
          save.seals.push(trial.place);
        }
        if (
          trial.place === "hall" &&
          (!save.record || save.record > trial.elapsed)
        ) {
          save.record = trial.elapsed;
        }
        store();
        world.celebrate();
        music.play("seal");
      } else {
        music.play("wand", 0.67, -4);
      }
      showResultAt = elapsed + (finished ? 1.38 : 0.48);
    } else if (signal === "wrong" || signal === "miss") {
      music.play("wand", 0.67, -4);
      ui.notify(
        signal === "wrong"
          ? "Ещё раз. Послушайте мелодию"
          : "Попробуйте ещё раз",
        1300,
      );
    } else if (signal === "round") {
      if (trial.place === "stars") {
        music.play("star", 1.08);
      }
      ui.notify("Получилось!", 1000);
    }
  }

  function lift() {
    if (trial?.place !== "stars" || trial.finished || paused()) {
      return false;
    }
    if (!trial.lifted) {
      trial.lifted = true;
      music.play("lift");
    }
    ui.cast.classList.add("casting");
    return true;
  }
  function release() {
    ui.cast.classList.remove("casting");
    if (!trial?.lifted || paused()) {
      return;
    }
    music.release();
    const outcome = trial.strike(0);
    if (outcome !== "miss") {
      world.flash(0);
    }
    resolve(outcome);
  }
  function collect(i: number) {
    if (save.caught.includes(i)) {
      return;
    }
    world.flash(i);
    save.caught.push(i);
    music.play("star", [1, 1.06, 1.12][save.caught.length % 3]);
    store();
    if (save.caught.length === 9) {
      if (traveler.guidedStar >= 0) {
        traveler.stop();
      }
      award("stars");
    } else if (save.caught.length === 1) {
      ui.notify("Первая звезда! Найдите ещё восемь во дворе.");
    }
  }
  function cast(clientX?: number, clientY?: number, note?: number) {
    if (paused() || showResultAt) {
      return;
    }
    if (flight.active) {
      return;
    }
    if (letterAction(pos, save)) {
      if (save.letter) {
        world.enchant(world.post.blossom);
        award("letter");
      } else {
        world.enchant(world.post.mail.position);
        save.letter = true;
        store();
        music.play("pages");
        ui.notify(
          "«Мой цветок уснул. Отнеси письмо в сад напротив и разбуди его палочкой».",
          5300,
        );
      }
      return;
    }
    const beacon = quests.beacon(pos);
    if (beacon >= 0) {
      world.enchant(quests.lanterns[beacon].position);
      handleEvent(quests.kindle(beacon));
      return;
    }
    const automatic = clientX === undefined;
    if (
      automatic &&
      note === undefined &&
      !traveler.destination &&
      traveler.guidedStar >= 0 &&
      !save.caught.includes(traveler.guidedStar)
    ) {
      collect(traveler.guidedStar);
      return;
    }
    if (note !== undefined && place !== "bells") {
      return;
    }
    if (lift()) {
      return;
    }
    const x = clientX ?? innerWidth / 2,
      y = clientY ?? innerHeight / 2;
    const index = note ?? world.pick(x, y, automatic)?.index ?? -1;
    if (place === "bells" && trial?.demoTime) {
      return;
    }
    if (index < 0) {
      world.miss(x, y);
      music.play("wand");
      return;
    }
    if (quests.mode === "lake") {
      world.flash(index);
      handleEvent(quests.strike(index));
      return;
    }
    if (place === "yard") {
      collect(index);
      return;
    }
    if (trial?.books.has(index)) {
      return;
    }
    world.flash(index);
    if (place === "bells") {
      music.bell(index);
    } else if (place === "hall") {
      music.book(index);
    } else {
      music.play("wand");
    }
    if (trial && !trial.finished) {
      resolve(trial.strike(index));
    }
  }
  controls(canvas, traveler, {
    unlock: () => music.unlock(),
    specialKey: (event) => {
      if (ceremony.active) {
        if (event.code === "Escape" && !event.repeat) {
          endFinale();
        }
        return true;
      }
      return sortingDay.key(event) || studio.key(event) || brewing.key(event);
    },
    paused: () =>
      paused() || brewing.active || ceremony.active || welcome.choosing,
    command,
    cast,
    release,
    startLift: lift,
    cancelCast,
  });
  let previous = performance.now();

  // A resize clears the WebGL framebuffer, even when the game clock is
  // stopped. Redraw it exactly once behind the map or the pause menu.
  let redraw = false;
  window.addEventListener("resize", () => {
    redraw = true;
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    traveler.resetInputs();
    cancelCast();
    muteForOverlay();
    ui.notify("Восстанавливаем изображение…", 30000);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    previous = performance.now();
    redraw = true;
    ui.notify("Игра продолжена");
  });
  function frame(now: number) {
    const dt = Math.max(0.001, Math.min(0.094, (now - previous) / 1000));
    previous = now;
    muteForOverlay();
    if (
      paused() ||
      ceremony.active ||
      brewing.active ||
      welcome.choosing ||
      document.hidden
    ) {
      aim.forget();
    }
    if (document.hidden || contextLost) {
      requestAnimationFrame(frame);
      return;
    }
    if (ceremony.active) {
      music.update(world.update(dt, null));
      const finished = ceremony.advance(dt);
      title.classList.toggle("curtain", ceremony.age > 11.45);
      view.draw();
      if (finished) {
        endFinale();
      }
    } else if (welcome.choosing) {
      music.update(world.update(dt, null));
      sortingDay.update();
      view.draw();
    } else if (ui.mode() === "dialogue") {
      world.converse(dt);
      view.draw();
    } else if (!paused()) {
      elapsed += dt;
      if (trial && !trial.finished) {
        const signal = trial.tick(dt);
        if (signal === "note") {
          world.flash(trial.highlight, false);
          music.bell(trial.highlight);
        } else {
          resolve(signal);
        }
      }
      const frame = world.update(dt, trial);
      if (frame.place !== place) {
        place = frame.place;
        music.release();
        ui.cast.classList.remove("casting");
        trial = null;
        showResultAt = 0;
        if (place !== "yard") {
          ui.notify(descriptions[place], 3500);
        } else if (save.seals.length === 3) {
          music.play("fireworks");
        }
      }
      handleEvent(frame.event);
      music.update(frame);
      if (!brewing.active) {
        ui.update(place, trial, context());
        aim.update(
          dt,
          flight.active ||
            !!trial?.demoTime ||
            !!showResultAt ||
            !!traveler.destination,
        );
        if (attending && !traveler.destination && !traveler.airborne) {
          attending = false;
          if (
            !save.house &&
            save.day === 0 &&
            !flight.active &&
            distance(pos, sites.yard) < 0.39
          ) {
            welcome.gather();
            sortingDay.begin();
          }
        }
        if (wantsFinale && !traveler.destination && !traveler.airborne) {
          wantsFinale = false;
          if (!flight.active && distance(pos, sites.yard) < 0.39) {
            ceremony.start(save.hero);
            title.classList.remove("curtain");
            title.hidden = false;
            el("hud").hidden = true;
          }
        }
      }
      view.draw();
      if (showResultAt && elapsed >= showResultAt && trial) {
        ui.result(trial, finished);
        showResultAt = 0;
        trial = null;
        traveler.resetInputs();
      }
    } else if (redraw && !studio.active) {
      view.draw();
    }
    redraw = false;
    requestAnimationFrame(frame);
  }
  frame(previous);
  el("loading").classList.add("ready");
  window.setTimeout(() => el("loading").remove(), 750);
}
start().catch((error) => {
  console.error(error);
  const loading = el("loading");
  loading.classList.add("failed");
  loading.innerHTML = `
    <div class="retry" role="alert">
      <i aria-hidden="true">${icon("compass")}</i>
      <h2>Не удалось открыть замок</h2>
      <p>Для игры нужен WebGL 2. Проверьте аппаратное ускорение в настройках браузера или откройте файл в другом браузере.</p>
      <button class="cta" id="retry">Повторить запуск</button>
    </div>`;
  const retry = el("retry");
  retry.onclick = () => window.location.reload();
  retry.focus({ preventScroll: true });
});
