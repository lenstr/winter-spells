import { letterAction } from "./letter";
import { siteIds, sites, distance, type Site } from "./land";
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
  const { quests } = world;
  const ui = gameUI(world, save);
  music.mute(save.muted);
  document.addEventListener("visibilitychange", () => {
    music.pause(document.hidden || ui.isOpen());
  });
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
    return ui.isOpen();
  }
  function travel(to: Site) {
    ui.close();
    el("message").hidden = true;
    ui.cast.classList.remove("casting");
    music.release();
    trial = null;
    showResultAt = 0;
    quests.cancel();
    traveler.guide(to);
  }
  function award(id: string) {
    if (!save.medals.includes(id)) {
      save.medals.push(id);
      world.celebrate();
      music.play("seal");
      ui.notify(
        `Награда · ${entries(save).find((item) => item.id === id)?.title}`,
      );
    }
    store();
  }
  function handleEvent(event?: AdventureEvent) {
    switch (event) {
      case "gate":
        music.play("star", 1 + quests.count * 0.026);
        world.celebrate();
        break;
      case "finish":
        award("race");
        ui.notify(
          `Гонка пройдена за ${quests.elapsed.toFixed(1)} с! Лучшее время · ${save.raceBest.toFixed(1)} с`,
          4100,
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
          `Все огоньки пойманы за ${quests.elapsed.toFixed(1)} с! Вернитесь к Тиму.`,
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
    if (!actor || flight.active || distance(pos, actor.root.position) > 10.5) {
      return;
    }
    speaker = id;
    traveler.resetInputs();
    traveler.stop();
    ui.talk(actor);
  }
  function flightAction() {
    if (flight.landing || quests.mode === "lake") {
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
    if (flight.active) {
      return "Начать гонку";
    }
    if (quests.beacon(pos) >= 0) {
      return "Зажечь маяк";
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
    if (flight.active) {
      quests.begin("race");
      ui.notify(
        "Летите через золотые кольца. Стрелка укажет направление.",
        3300,
      );
    } else if (quests.beacon(pos) >= 0 || letterAction(pos, save)) {
      cast();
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
    if (["menu", "map", "close", "journal"].includes(action)) {
      traveler.resetInputs();
      music.release();
      if (trial) {
        trial.lifted = false;
      }
      ui.cast.classList.remove("casting");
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
      case "menu":
        ui.menu();
        break;
      case "help":
        ui.help();
        break;
      case "start":
        begin();
        break;
      case "hero":
        save.hero = 1 - save.hero;
        traveler.hero(save.hero);
        store();
        ui.close();
        world.celebrate();
        music.play("star");
        break;
      case "sound":
        save.muted = !save.muted;
        music.mute(save.muted);
        store();
        if (ui.mode() === "menu") {
          ui.menu();
        }
        break;
      case "graphics":
        save.economy = !save.economy;
        view.economy(save.economy);
        store();
        ui.menu();
        break;
      case "journal":
        if (ui.mode() === "journal") {
          ui.close();
        } else {
          ui.diary();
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
    if (note !== undefined && place !== "bells") {
      return;
    }
    if (lift()) {
      return;
    }
    const x = clientX ?? innerWidth / 2,
      y = clientY ?? innerHeight / 2;
    const index = note ?? world.pick(x, y, automatic);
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
    paused,
    command,
    cast,
    release,
    startLift: lift,
  });
  let previous = performance.now();
  function frame(now: number) {
    const dt = Math.max(0.001, Math.min(0.094, (now - previous) / 1000));
    previous = now;
    music.pause(document.hidden || ui.isOpen());
    if (!paused()) {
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
      ui.update(place, trial, context());
      view.draw();
      if (showResultAt && elapsed >= showResultAt && trial) {
        ui.result(trial, finished);
        showResultAt = 0;
        trial = null;
        traveler.resetInputs();
      }
    }
    requestAnimationFrame(frame);
  }
  frame(previous);
  el("loading").classList.add("ready");
  window.setTimeout(() => el("loading").remove(), 750);
}
start().catch((error) => {
  console.error(error);
  el("loading").textContent =
    "Не удалось загрузить 3D. Откройте игру в браузере с поддержкой WebGL 2.";
});
