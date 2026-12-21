import { split, second, toggleDuo } from "./duo";
import { crest, houses, type House } from "./houses";
import { el } from "./interface";
import { heroes, type Save } from "./rules";
import { partySize, playerTurn, type Stage } from "./procession";
import { icon } from "./icons";
import type { Music } from "./music";
import type { createWorld } from "./world";

function choices(name: string) {
  const rows = houses
    .map(
      (house, index) => `
    <button data-house="${house.id}" style="--colour:#${house.tint.toString(16).padStart(6, "0")}">
      ${crest(house)}
      <span><b>${house.name}</b><small>${house.subject}</small></span>
      ${second ? "" : `<kbd>${index + 1}</kbd>`}
    </button>`,
    )
    .join("");
  return `<div class="admission">
    <div class="term">${icon("star8")} ${split ? name : "1 сентября"} ${icon("star8")}</div>
    <h2>Выбери факультет</h2>
    <div class="houses">${rows}</div>
    ${split ? '<div class="chooseKeys">' + (second ? "Стрелки · Enter" : "W A S D · F") + "</div>" : ""}
  </div>`;
}

export function sorting(
  world: Awaited<ReturnType<typeof createWorld>>,
  music: Music,
  save: Save,
  store: () => void,
  afterSorting: () => void,
) {
  const { welcome } = world;
  const panel = el("sorting");
  const hud = el("hud");
  let previous: Stage | undefined;
  const cards = document.createElement("div");
  cards.id = "admissionPanel";
  panel.innerHTML = `
    <div id="roll" aria-live="polite"></div>
    <div id="called" aria-live="polite"></div>
    <button id="schoolAudio" class="round"></button>
    <button id="skipSorting">Пропустить ${icon("right")}</button>`;
  if (!split) {
    const join = document.createElement("button");
    join.id = "joinGame";
    join.textContent = "Второй игрок";
    join.onclick = toggleDuo;
    panel.append(join);
  }
  panel.append(cards);
  const title = el("roll");
  const call = el("called");
  const sound = el("schoolAudio");
  const skip = el("skipSorting");
  function skipAhead() {
    if (split && !save.house) {
      welcome.progress.invitePlayer();
      update();
      return;
    }
    finish();
  }
  skip.onclick = skipAhead;
  let selected = 0;
  function showSound() {
    sound.innerHTML = icon(save.muted ? "muted" : "sound");
    sound.setAttribute(
      "aria-label",
      save.muted ? "Включить звук" : "Выключить звук",
    );
  }
  function toggleSound() {
    save.muted = !save.muted;
    music.mute(save.muted);
    showSound();
    store();
  }
  sound.onclick = toggleSound;
  function begin() {
    welcome.gather();
    hud.hidden = true;
    panel.hidden = false;
    previous = undefined;
    showSound();
    update();
  }
  function finish() {
    if (!welcome.active) {
      return;
    }
    music.stopCall();
    music.release();
    welcome.disperse();
    hud.hidden = false;
    panel.hidden = true;
    cards.replaceChildren();
    call.replaceChildren();
    save.attended = true;
    store();
    if (save.house) {
      afterSorting();
    }
  }
  function choose(house: House) {
    if (welcome.progress.stage !== "choice") {
      return;
    }
    save.house = house.id;
    save.attended = true;
    store();
    world.tintWand(house.tint);
    welcome.progress.choose(house);
    update();
  }
  function showChoices() {
    cards.innerHTML = choices(heroes[save.hero]);
    selected = 0;
    const rows = cards.querySelectorAll<HTMLButtonElement>("[data-house]");
    rows.forEach((button, index) => {
      function preview() {
        selected = index;
        rows.forEach((card, i) =>
          card.classList.toggle("selected", split && i === index),
        );
        welcome.preview(houses[index]);
      }
      button.onfocus = preview;
      button.onpointermove = () => {
        if (selected !== index) {
          preview();
        }
      };
      button.onclick = () => choose(houses[index]);
    });
    rows[0].focus({ preventScroll: true });
  }
  function proceed() {
    welcome.progress.advance();
    update();
  }
  function invite(label: string) {
    call.innerHTML = `<button id="toChair" class="cta"><kbd>${second ? "Enter" : "F"}</kbd> ${label}</button>`;
    const action = el("toChair");
    action.onclick = proceed;
    action.focus({ preventScroll: true });
  }
  function update() {
    const { progress } = welcome;
    const { stage, player, turn, announced } = progress;
    if (previous === stage) {
      return;
    }
    previous = stage;
    panel.dataset.stage = stage;
    panel.dataset.turn = String(turn + 1);
    delete panel.dataset.house;
    title.replaceChildren();
    call.replaceChildren();
    cards.replaceChildren();
    const name = welcome.pupil ?? heroes[save.hero];
    if (split) {
      skip.hidden = !save.house && turn === playerTurn && stage !== "waiting";
      skip.innerHTML =
        (save.house ? "Пропустить" : "К своей очереди") + " " + icon("right");
    }
    if (stage === "done") {
      finish();
      return;
    }
    if (stage === "opening") {
      const greeting = split
        ? (second ? "Игрок 2 · " : "Игрок 1 · ") + heroes[save.hero]
        : "1 сентября";
      title.innerHTML = `<small>${greeting}</small>Шляпа созвездий`;
      invite("Начать распределение");
    } else if (stage === "waiting") {
      title.innerHTML = `<small>Твоя очередь</small>${name}`;
      invite("Сесть на стул");
    } else if (stage === "choice") {
      music.release();
      showChoices();
    } else if (stage === "farewell") {
      title.textContent = "С началом учебного года!";
      music.play("seal");
    } else if (stage === "arrival") {
      music.play("lift", 1, -3);
      title.innerHTML = `<small>${turn + 1} из ${partySize}</small>${name}`;
    } else if (announced) {
      const { house } = announced;
      panel.dataset.house = house.id;
      if (stage === "decision") {
        music.release();
        music.announce(house);
        music.play("star", 1.14, -10);
        call.innerHTML = `<div class="decree">${crest(house)} <span><small>${name}</small>${house.name}!</span></div>`;
      } else if (stage === "stand") {
        const heading = player ? "Твой факультет" : name;
        title.innerHTML = `<small>${heading}</small>${house.name}`;
      }
    }
  }
  function key(event: KeyboardEvent) {
    if (!welcome.active) {
      return false;
    }
    const { code } = event;
    const { stage } = welcome.progress;
    if (code === "Escape" && !event.repeat) {
      skipAhead();
    } else if (code === "KeyV" && !event.repeat) {
      toggleSound();
    } else if (
      code === "KeyF" &&
      !event.repeat &&
      (stage === "opening" || stage === "waiting")
    ) {
      proceed();
    } else if (stage === "choice") {
      if (code === "KeyF" && !event.repeat) {
        choose(houses[selected]);
      } else if (/^Digit[1-4]$/.test(code) && !event.repeat) {
        choose(houses[Number(code.slice(-1)) - 1]);
      } else if (
        ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(code)
      ) {
        const rows = Array.from(
          cards.querySelectorAll<HTMLButtonElement>("[data-house]"),
        );
        const backwards = code === "ArrowUp" || code === "ArrowLeft";
        const vertical = code === "ArrowUp" || code === "ArrowDown";
        const step =
          split && vertical && rows[0].offsetTop === rows[1].offsetTop ? 2 : 1;
        selected =
          (selected + (backwards ? -step : step) + rows.length) % rows.length;
        rows[selected].focus({ preventScroll: true });
      }
    }
    return true;
  }
  return { begin, update, key };
}
