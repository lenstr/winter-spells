import { controls } from "./controls";
import { gameUI, decorate, el } from "./interface";
import { Music } from "./music";
import { createWorld } from "./world";
import {
  Trial,
  loadSave,
  places,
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
  const ui = gameUI(view.renderer, save);
  music.mute(save.muted);
  document.addEventListener("visibilitychange", () => {
    music.pause(document.hidden || ui.isOpen());
  });
  let place: Place = "yard";
  let trial: Trial | null = null;
  let transitioning = false;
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
    return ui.isOpen() || transitioning;
  }
  function travel(to: Place) {
    ui.close();
    transitioning = true;
    traveler.resetInputs();
    ui.cast.classList.remove("casting");
    el("veil").classList.add("cover");
    el("message").hidden = true;
    music.release();
    music.play("wand", 0.81, -3);
    window.setTimeout(() => {
      place = to;
      world.move(place);
      trial = null;
      showResultAt = 0;
      transitioning = false;
      window.requestAnimationFrame(() => {
        el("veil").classList.remove("cover");
        if (place !== "yard") {
          ui.notify(descriptions[place], 4100);
        } else if (save.seals.length === 3) {
          music.play("fireworks");
        }
      });
    }, 275);
  }
  function begin() {
    if (place === "yard") {
      return;
    }
    ui.close();
    el("message").hidden = true;
    traveler.resetInputs();
    traveler.reset(place);
    trial = new Trial(place);
    showResultAt = 0;
    if (place !== "bells") {
      music.play("wand");
    }
  }
  function command(action: string) {
    if (transitioning) {
      return;
    }
    if (showResultAt && (action === "context" || action === "start")) {
      return;
    }
    if (places.includes(action as Place)) {
      travel(action as Place);
      return;
    }
    if (action === "menu" || action === "map" || action === "close") {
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
          ui.map(place);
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
      case "context": {
        const door = world.door();
        if (door) {
          travel(door);
        } else if (!trial || trial.finished) {
          begin();
        }
        break;
      }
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
      ui.notify("Все девять звёзд зажжены!");
      world.celebrate();
      music.play("seal");
    } else if (save.caught.length === 1) {
      ui.notify("Первая звезда! Найдите ещё восемь во дворе.");
    }
  }
  function cast(clientX?: number, clientY?: number, note?: number) {
    if (paused() || showResultAt) {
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
      music.update(world.update(dt, trial));
      ui.update(place, trial, world.door(), view.camera);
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
