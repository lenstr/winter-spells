import { wingRoom } from "../castle/wingPlan";
import { second, split } from "../duo";
import { icon } from "../icons";
import type { Point } from "../land";
import type { Music } from "../music";
import { instrumentArt, pitches } from "./instruments";
import type { Instrument } from "./voices";

export function towerHarp(point: Point) {
  const room = wingRoom(point);
  return (
    room?.id === 2 &&
    Math.hypot(point.x - room.x + 3.49, point.z - room.z - 2.95) < 2.65
  );
}

const tunes = {
  harp: [
    { name: "Первая капля", notes: [0, 2, 4, 2] },
    { name: "Лунная дорожка", notes: [4, 7, 6, 4, 5] },
    { name: "Рассвет над заливом", notes: [1, 3, 5, 4, 2, 0] },
  ],
  organ: [
    { name: "Зов башни", notes: [4, 2, 1, 0] },
    { name: "Секрет часовщика", notes: [3, 5, 3, 2, 4] },
    { name: "Возвращение домой", notes: [7, 4, 5, 3, 1, 0] },
  ],
};

type Phase = "free" | "listen" | "answer" | "won";
type Button = HTMLButtonElement;

function stage() {
  const dialog = document.createElement("dialog");
  dialog.id = "recital";
  dialog.setAttribute("aria-labelledby", "recital-heading");
  dialog.innerHTML = `
    <header>
      <button type="button" class="recital-sound"></button>
      <h2 id="recital-heading"></h2>
      <button type="button" class="recital-exit" aria-label="Закончить игру на инструменте" title="Выйти · ${second ? "H" : "Esc"}">${icon("cross")}</button>
    </header>
    <div class="recital-hint" role="status"></div>
    <div class="recital-stage"></div>
    <div class="recital-phrase" aria-hidden="true"></div>
    <footer>
      <button type="button" class="recital-free">Своя музыка</button>
      <button type="button" class="recital-listen"></button>
    </footer>`;
  document.body.append(dialog);
  return dialog;
}

export function recital(
  music: Music,
  toggleSound: () => void,
  muted: () => boolean,
) {
  const dialog = stage();
  const heading = dialog.querySelector("h2")!;
  const hint = dialog.querySelector<HTMLElement>(".recital-hint")!;
  const stageArea = dialog.querySelector<HTMLElement>(".recital-stage")!;
  const progress = dialog.querySelector<HTMLElement>(".recital-phrase")!;
  const exit = dialog.querySelector<Button>(".recital-exit")!;
  const free = dialog.querySelector<Button>(".recital-free")!;
  const listen = dialog.querySelector<Button>(".recital-listen")!;
  const sound = dialog.querySelector<Button>(".recital-sound")!;
  let instrument: Instrument = "harp";
  let phase: Phase = "free";
  let round = 0;
  let correct = 0;
  let timer: number | undefined;
  let focused: Button;
  const held = new Map<number | string, { key: Button; stop?: () => void }>();

  function updateSound() {
    sound.innerHTML = icon(muted() ? "muted" : "sound");
    const action = muted() ? "Включить звук" : "Выключить звук";
    sound.setAttribute("aria-label", action);
    sound.title = action + (second ? " · ," : " · V");
  }

  function display(state: Phase, message: string, count = 0) {
    phase = state;
    dialog.dataset.phase = state;
    hint.textContent = message;
    const { notes } = tunes[instrument][round];
    progress.innerHTML =
      state === "free"
        ? second
          ? "Ноты 1–8 на цифровом блоке или стрелки и Enter"
          : "Ноты 1–8 · Мелодия R · Выход Esc"
        : notes
            .map(
              (_, i) =>
                `<i class="${i < count ? "sung" : ""}">${icon("spark")}</i>`,
            )
            .join("");
    free.setAttribute("aria-pressed", String(state === "free"));
    const captions = {
      free: "Игра по памяти",
      listen: "Сначала",
      answer: "Послушать снова",
      won: "Другая мелодия",
    };
    listen.textContent = captions[state];
  }

  function checkPitch(pitch: number) {
    if (phase !== "answer") {
      return;
    }
    const { notes, name } = tunes[instrument][round];
    if (pitch !== pitches[notes[correct]]) {
      correct = 0;
      display("answer", "Попробуй ещё раз с первой ноты");
      return;
    }
    correct++;
    if (correct === notes.length) {
      display("won", `«${name}» · Всё верно!`, correct);
    } else {
      display("answer", `«${name}» · Продолжай`, correct);
    }
  }

  function illuminate(key: Button, active: boolean) {
    key.classList.toggle("sounding", active);
    const pipe = `[data-pipe="${key.dataset.pitch}"]`;
    for (const light of stageArea.querySelectorAll(pipe)) {
      light.classList.toggle("sounding", active);
    }
  }

  function release(source: number | string) {
    const voice = held.get(source);
    if (!voice) {
      return;
    }
    held.delete(source);
    voice.stop?.();
    if (![...held.values()].some((other) => other.key === voice.key)) {
      illuminate(voice.key, false);
    }
  }

  function press(key: Button, source: number | string) {
    if (phase === "listen" && source !== "teacher") {
      return;
    }
    if (held.get(source)?.key === key) {
      return;
    }
    release(source);
    const pitch = Number(key.dataset.pitch);
    const stop = music.note(instrument, pitch);
    held.set(source, { key, stop });
    illuminate(key, true);
    checkPitch(pitch);
  }

  function rest() {
    window.clearTimeout(timer);
    for (const source of held.keys()) {
      release(source);
    }
  }

  function improvise() {
    rest();
    display(
      "free",
      instrument === "harp"
        ? "Коснись струны или проведи по ним рукой"
        : "Нажимай клавиши по одной или вместе",
    );
  }

  function teach() {
    rest();
    const musicBook = tunes[instrument];
    if (phase === "won") {
      round = (round + 1) % musicBook.length;
    }
    const { notes, name } = musicBook[round];
    let index = 0;
    correct = 0;
    const task = `«${name}» · Запомни ноты`;
    display("listen", task);
    function playNext() {
      if (index >= notes.length) {
        display("answer", `«${name}» · Теперь повтори`);
        return;
      }
      const key = stageArea.querySelector<Button>(
        `[data-note="${notes[index]}"]`,
      )!;
      press(key, "teacher");
      index++;
      display("listen", task, index);
      timer = window.setTimeout(() => {
        release("teacher");
        timer = window.setTimeout(playNext, 180);
      }, 400);
    }
    timer = window.setTimeout(playNext, 360);
  }

  function open(type: Instrument) {
    if (dialog.open) {
      return;
    }
    instrument = type;
    round = 0;
    dialog.dataset.instrument = type;
    heading.textContent = type === "harp" ? "Золотая арфа" : "Волшебный орган";
    stageArea.innerHTML = instrumentArt(type);
    music.perform(true);
    updateSound();
    improvise();
    dialog.showModal();
    stageArea
      .querySelector<Button>("[data-note]")!
      .focus({ preventScroll: true });
  }

  function close() {
    rest();
    music.perform(false);
    dialog.close();
  }

  exit.onclick = close;
  dialog.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  free.onclick = improvise;
  listen.onclick = teach;
  sound.onclick = () => {
    toggleSound();
    updateSound();
  };

  function keyAt(event: PointerEvent) {
    return document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<Button>("#recital [data-pitch]");
  }

  stageArea.onpointerdown = (event) => {
    const button = keyAt(event);
    if (event.button !== 0 || !button) {
      return;
    }
    event.preventDefault();
    stageArea.setPointerCapture(event.pointerId);
    press(button, event.pointerId);
  };
  stageArea.onpointermove = (event) => {
    if (!stageArea.hasPointerCapture(event.pointerId)) {
      return;
    }
    const button = keyAt(event);
    if (button) {
      press(button, event.pointerId);
    } else {
      release(event.pointerId);
    }
  };
  stageArea.onlostpointercapture = (event) => release(event.pointerId);
  stageArea.onclick = (event) => {
    if (event.detail === 0 && event.target instanceof Element) {
      const button = event.target.closest<Button>("[data-pitch]");
      if (button) {
        press(button, "assist");
        release("assist");
      }
    }
  };

  dialog.addEventListener("focusin", (event) => {
    if (event.target instanceof HTMLButtonElement) {
      focused = event.target;
    }
  });
  window.addEventListener("keyup", (event) => release(event.code));
  function releaseFingers() {
    for (const source of held.keys()) {
      if (source !== "teacher") {
        release(source);
      }
    }
  }
  // Focus can move between players while either is holding a chord.
  const game = split ? window.parent : window;
  game.addEventListener("blur", () => {
    window.setTimeout(() => {
      if (!game.document.hasFocus()) {
        releaseFingers();
      }
    }, 0);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || !dialog.open) {
      return;
    }
    releaseFingers();
    if (phase === "listen") {
      rest();
      display("answer", "Нажми «Послушать снова», чтобы вспомнить ноты");
    }
  });

  function navigate(backwards: boolean, across: boolean) {
    const selector = across ? "[data-pitch]" : "button";
    const choices = Array.from(dialog.querySelectorAll<Button>(selector));
    if (across) {
      choices.sort((a, b) => Number(a.dataset.pitch) - Number(b.dataset.pitch));
    }
    const index = choices.indexOf(focused);
    const step = backwards ? -1 : 1;
    const next =
      index < 0 ? 0 : (index + step + choices.length) % choices.length;
    choices[next].focus({ preventScroll: true });
  }

  function key(event: KeyboardEvent) {
    if (!dialog.open) {
      return false;
    }
    event.preventDefault();
    const code = event.code;
    if (code === "ArrowLeft" || code === "ArrowRight") {
      navigate(code === "ArrowLeft", true);
    } else if (code === "Tab" || code === "ArrowUp" || code === "ArrowDown") {
      navigate(code === "ArrowUp" || event.shiftKey, false);
    } else if (!event.repeat) {
      if (code === "Escape") {
        close();
      } else if (code === "KeyV") {
        sound.click();
      } else if (code === "KeyR") {
        teach();
      } else if (/^(Digit|Numpad)[1-8]$/.test(code)) {
        const index = Number(code.at(-1)) - 1;
        const button = stageArea.querySelector<Button>(
          `[data-note="${index}"]`,
        )!;
        press(button, code);
      } else if (["KeyF", "Enter", "Space", "NumpadEnter"].includes(code)) {
        if (focused.dataset.pitch) {
          press(focused, code);
        } else {
          focused.click();
        }
      }
    }
    return true;
  }

  return {
    open,
    key,
    get active() {
      return dialog.open;
    },
  };
}
