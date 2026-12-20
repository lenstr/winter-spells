import { second } from "../duo";
import { icon } from "../icons";
import { protection, reflections, type EchoDuel } from "./duel";
import { riddles, title, tones, villain } from "./story";

const keys = second ? ["[", "]", "\\"] : ["1", "2", "3"];

function counters(shape: string, total: number, count: number) {
  return Array.from(
    { length: total },
    (_, i) => `<i class="${i < count ? "lit" : ""}">${icon(shape)}</i>`,
  ).join("");
}

export function chimePanel(
  choose: (action: string) => void,
  cast: (tone: number) => void,
  pick: (x: number, y: number) => void,
) {
  const panel = document.createElement("section");
  panel.id = "chime";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", title);
  const buttons = tones.map(
    ({ name, icon: shape, color }, i) =>
      `<button data-tone="${i}" style="--tone:${color}" aria-label="${name}">
      <i>${icon(shape)}</i><span>${name}</span><kbd>${keys[i]}</kbd>
    </button>`,
  );
  panel.innerHTML = `
    <button class="chime-exit" data-chime="exit" aria-label="Выйти из испытания">${icon("cross")}</button>
    <div class="chime-top">
      <div class="chime-label"></div>
      <div class="chime-score"></div>
    </div>
    <div class="chime-bottom">
      <div class="chime-script" aria-live="polite">
        <h2></h2>
        <p></p>
      </div>
      <div class="chime-tones">${buttons.join("")}</div>
      <div class="chime-replies"></div>
      <button class="chime-trial" data-chime="trial">Обычное испытание</button>
    </div>`;
  document.body.append(panel);
  const label = panel.querySelector<HTMLElement>(".chime-label")!;
  const score = panel.querySelector<HTMLElement>(".chime-score")!;
  const heading = panel.querySelector("h2")!;
  const text = panel.querySelector("p")!;
  const choices = panel.querySelector<HTMLElement>(".chime-replies")!;
  const notes = panel.querySelector<HTMLElement>(".chime-tones")!;
  const trial = panel.querySelector<HTMLElement>(".chime-trial")!;
  const toneButtons = Array.from(notes.querySelectorAll("button"));
  let selected = 0;
  let options: HTMLButtonElement[] = [];

  function select(index: number) {
    selected = index;
    options.forEach((button, i) =>
      button.classList.toggle("chosen", i === index),
    );
  }

  function display(
    phase: string,
    caption: string,
    message: string,
    ...replies: [string, string][]
  ) {
    const changed = panel.hidden || panel.dataset.phase !== phase;
    panel.hidden = false;
    panel.dataset.phase = phase;
    heading.textContent = caption;
    text.textContent = message;
    text.hidden = !message;
    trial.hidden = phase !== "riddle";
    notes.hidden = replies.length > 0;
    choices.hidden = !replies.length;
    choices.replaceChildren();
    for (const [action, name] of replies) {
      const button = document.createElement("button");
      button.dataset.chime = action;
      button.innerHTML = icon(action === "exit" ? "left" : "star8") + name;
      choices.append(button);
    }
    options = replies.length
      ? Array.from(choices.querySelectorAll("button"))
      : toneButtons;
    if (changed) {
      select(replies.length ? 0 : -1);
    }
    for (const button of toneButtons) {
      button.disabled = phase !== "riddle" && phase !== "attack";
    }
  }

  function puzzle(index: number, mistake: boolean) {
    label.textContent = title;
    delete panel.dataset.symbol;
    score.innerHTML = `<span class="chime-stars">${counters("bells", riddles.length, index)}</span>`;
    if (index === riddles.length) {
      display(
        "solved",
        "Чернила ожили!",
        "На записке проступил Круг камней. Из-за озера донёсся знакомый смех. Скорее туда!",
        ["stones", "К Кругу камней"],
      );
      return;
    }
    const clue = riddles[index];
    display(
      "riddle",
      clue.text,
      mistake ? clue.hint : "Ответь звоном одного из трёх колоколов",
    );
  }

  function duel(game: EchoDuel) {
    const { phase, symbol, hits, misses } = game;
    const hearts = protection - misses;
    label.textContent = villain;
    panel.dataset.symbol = String(symbol);
    score.innerHTML = `<span class="chime-lives" aria-label="Защита · ${hearts}">${counters("heart", protection, hearts)}</span>
      <span class="chime-stars" aria-label="Отражено · ${hits} из ${reflections}">${counters("star8", reflections, hits)}</span>`;
    switch (phase) {
      case "challenge":
        display(
          phase,
          "Слышишь, как я смеюсь?",
          "Смех Феликса уже в моих часах. К утру замолчит вся школа! Хочешь меня остановить? Отрази пять заклинаний. Выбирай тот же знак, что летит в тебя.",
          ["fight", "К бою!"],
          ["exit", "Уйти"],
        );
        break;
      case "charge":
        display(phase, "Барон колдует…", "Приготовься отразить знак");
        break;
      case "attack":
        display(phase, tones[symbol].name, "Выбери такой же знак");
        break;
      case "counter":
        display(phase, "Отражено!", "В цель · " + hits + " из " + reflections);
        break;
      case "hurt":
        display(
          phase,
          "Щит треснул",
          "Это " +
            tones[symbol].name.toLowerCase() +
            ". Смотри на знак в центре чар.",
        );
        break;
      case "lost":
        display(
          phase,
          "Чары пробили щит",
          "Теперь ты знаешь его секрет. Выбери такой же знак до того, как он долетит до тебя.",
          ["fight", "Ещё раз"],
          ["exit", "Уйти"],
        );
        break;
      case "vanish":
        display(phase, "Заклятие рассыпается…", "");
        break;
      case "won":
        label.textContent = title;
        display(
          phase,
          "Тишина разбита!",
          "Из треснувших часов вылетел золотой бубенчик. Внутри звенит смех Феликса!",
          ["return", "Вернуть смех"],
        );
        break;
    }
  }

  panel.onclick = (event) => {
    const button = (event.target as Element).closest("button");
    if (button?.dataset.chime) {
      choose(button.dataset.chime);
    } else if (button?.dataset.tone !== undefined) {
      cast(Number(button.dataset.tone));
    } else if (event.target === panel && panel.dataset.phase === "riddle") {
      pick(event.clientX, event.clientY);
    }
  };

  function key(event: KeyboardEvent) {
    if (panel.hidden) {
      return false;
    }
    event.preventDefault();
    if (event.repeat) {
      return true;
    }
    const { code } = event;
    if (code === "Escape") {
      choose("exit");
    } else if (/^(Digit|Numpad)[123]$/.test(code)) {
      cast(Number(code.at(-1)) - 1);
    } else if (code === "Tab") {
      const controls = Array.from(
        panel.querySelectorAll<HTMLButtonElement>("button:enabled"),
      ).filter((node) => node.getClientRects().length);
      const current = controls.findIndex((b) => b === document.activeElement);
      const index =
        (current + (event.shiftKey ? -1 : 1) + controls.length) %
        controls.length;
      controls[index].focus();
    } else if (["KeyA", "ArrowLeft", "KeyD", "ArrowRight"].includes(code)) {
      const step = code === "KeyA" || code === "ArrowLeft" ? -1 : 1;
      select(
        selected < 0 ? 0 : (selected + step + options.length) % options.length,
      );
      options[selected].focus();
    } else if (["Enter", "KeyF", "Space"].includes(code)) {
      const focus = document.activeElement;
      if (
        focus instanceof HTMLButtonElement &&
        panel.contains(focus) &&
        focus.getClientRects().length
      ) {
        focus.click();
      } else {
        options[selected]?.click();
      }
    }
    return true;
  }
  return {
    key,
    puzzle,
    duel,
    progress(fraction: number) {
      notes.style.setProperty("--time", String(fraction));
    },
    hide() {
      panel.hidden = true;
    },
  };
}
