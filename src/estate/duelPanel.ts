import { second } from "../duo";
import { icon } from "../icons";
import { goal, type Duel } from "./duel";
import { rivals } from "./rivals";

const confirm = second ? "Enter" : "F";
const wand = second ? "⌫" : "C";
const arrows = second ? "← →" : "A D";

function marks(shape: string, count: number) {
  return Array.from(
    { length: goal },
    (_, i) => `<i class="${i < count ? "lit" : ""}">${icon(shape)}</i>`,
  ).join("");
}

export function duelPanel(answer: (action: string) => void) {
  const panel = document.createElement("section");
  panel.id = "forestDuel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.innerHTML = `
    <div class="duel-score">
      <span class="duel-lives"></span>
      <span id="duelSpell" class="duel-spell"></span>
      <span class="duel-stars"></span>
    </div>
    <div class="duel-exchange">
      <h2 id="rivalName"></h2>
      <p aria-live="polite"></p>
      <div class="duel-options"></div>
      <small><kbd>${arrows}</kbd> Выбрать <kbd>${confirm}</kbd> Ответить</small>
    </div>
    <div class="duel-action">
      <button data-answer="cast" aria-label="Отразить заклинание">
        ${icon("wand")} <span aria-live="polite"></span> <kbd>${wand}</kbd>
      </button>
      <button data-answer="retreat">${icon("left")} Уйти</button>
    </div>`;
  document.body.append(panel);
  const dialogue = panel.querySelector<HTMLElement>(".duel-exchange")!;
  const title = panel.querySelector("h2")!;
  const speech = panel.querySelector("p")!;
  const options = panel.querySelector<HTMLElement>(".duel-options")!;
  const score = panel.querySelector<HTMLElement>(".duel-score")!;
  const action = panel.querySelector<HTMLElement>(".duel-action")!;
  const hint = panel.querySelector("small")!;
  const spell = panel.querySelector<HTMLElement>(".duel-spell")!;
  const stars = panel.querySelector<HTMLElement>(".duel-stars")!;
  const hearts = panel.querySelector<HTMLElement>(".duel-lives")!;
  const cast = action.querySelector("button")!;
  const label = cast.querySelector("span")!;
  let chosen = 0;
  let replies: HTMLButtonElement[] = [];

  function select(index: number) {
    chosen = index;
    replies.forEach((button, i) =>
      button.classList.toggle("selected", i === chosen),
    );
  }

  function exchange(text: string, ...choices: [string, string][]) {
    speech.textContent = text;
    replies = choices.map(([action, line]) => {
      const button = document.createElement("button");
      button.dataset.answer = action;
      button.innerHTML =
        icon(
          action === "leave" ? "left" : action === "done" ? "done" : "wand",
        ) + line;
      return button;
    });
    options.replaceChildren(...replies);
    hint.hidden = choices.length === 1;
    select(0);
  }

  function show(duel: Duel, wins: number[]) {
    const { phase, rival, hits, misses } = duel;
    panel.hidden = false;
    panel.dataset.phase = phase;
    const speaking = duel.talking;
    title.textContent = rival.name;
    dialogue.hidden = !speaking;
    score.hidden = speaking;
    action.hidden = speaking;
    panel.setAttribute("aria-labelledby", speaking ? "rivalName" : "duelSpell");
    if (phase === "choice") {
      const repeat = wins.includes(duel.index);
      exchange(
        repeat ? rival.rematch : rival.warning,
        ["stay", "Я не уйду"],
        ["leave", "Хорошо, я ухожу"],
      );
    } else if (phase === "won") {
      title.textContent = `Победа!  ·  ${wins.length} из ${rivals.length}`;
      exchange(`${rival.name}  ·  ${rival.yield}`, ["done", "Продолжить"]);
    } else if (phase === "lost") {
      exchange(
        rival.taunt +
          " Попробуешь ещё? Взмахни палочкой, когда заклинание полетит в тебя.",
        ["retry", "Ещё раз"],
        ["leave", "Я ухожу"],
      );
    } else {
      spell.textContent = rival.name + "  ·  " + rival.spell;
      hearts.innerHTML = marks("heart", goal - misses);
      stars.innerHTML = marks("star8", hits);
      hearts.ariaLabel = `Осталось сердец: ${goal - misses}`;
      stars.ariaLabel = `Отражено: ${hits} из ${goal}`;
      cast.ariaDisabled = String(phase !== "attack");
      label.textContent = {
        charge: "Готовь палочку…",
        attack: "Отрази!",
        counter: hits === goal ? "Победа!" : "Отбито!",
        hurt: "Пропущен удар",
      }[phase];
    }
  }

  function key(event: KeyboardEvent) {
    const code = event.code;
    event.preventDefault();
    if (event.repeat) {
      return;
    }
    if (code === "Escape") {
      answer("retreat");
    } else if (!action.hidden) {
      if (code === "KeyC") {
        answer("cast");
      }
    } else if (["KeyF", "Enter", "Space", "NumpadEnter"].includes(code)) {
      replies[chosen].click();
    } else if (["KeyA", "KeyW", "ArrowLeft", "ArrowUp"].includes(code)) {
      select(0);
    } else if (["KeyD", "KeyS", "ArrowRight", "ArrowDown"].includes(code)) {
      select(replies.length - 1);
    } else if (code === "Tab") {
      select((chosen + 1) % replies.length);
      replies[chosen].focus();
    }
  }

  panel.onclick = (event) => {
    const button = (event.target as Element).closest("button");
    const action = button?.dataset.answer;
    if (action) {
      answer(action);
    } else if (panel.dataset.phase === "attack") {
      answer("cast");
    }
  };

  return {
    show,
    key,
    timeLeft(remaining: number) {
      cast.style.setProperty("--time-left", String(remaining));
    },
    hide() {
      panel.hidden = true;
    },
  };
}
