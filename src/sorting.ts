import { crest, houses, type House } from "./houses";
import { el } from "./interface";
import { heroes, type Save } from "./rules";
import { partySize, type Stage } from "./procession";
import { icon } from "./icons";
import type { Music } from "./music";
import type { createWorld } from "./world";

function choices() {
  const rows = houses
    .map(
      (house, index) => `
    <button data-house="${house.id}" style="--colour:#${house.tint.toString(16).padStart(6, "0")}">
      ${crest(house)}
      <span><b>${house.name}</b><small>${house.subject}</small></span>
      <kbd>${index + 1}</kbd>
    </button>`,
    )
    .join("");
  return `<div class="admission">
    <div class="term">${icon("star8")} 1 сентября ${icon("star8")}</div>
    <h2>Выбери факультет</h2>
    <div class="houses">${rows}</div>
  </div>`;
}

export function sorting(
  world: Awaited<ReturnType<typeof createWorld>>,
  music: Music,
  save: Save,
  store: () => void,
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
  panel.append(cards);
  const title = el("roll");
  const call = el("called");
  const sound = el("schoolAudio");
  const skip = el("skipSorting");
  skip.onclick = finish;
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
    cards.innerHTML = choices();
    const rows = cards.querySelectorAll<HTMLButtonElement>("[data-house]");
    rows.forEach((button, index) => {
      button.onfocus = button.onpointerenter = () =>
        welcome.preview(houses[index]);
      button.onclick = () => choose(houses[index]);
    });
    rows[0].focus({ preventScroll: true });
  }
  function proceed() {
    welcome.progress.advance();
    update();
  }
  function invite(label: string) {
    call.innerHTML = `<button id="toChair" class="cta"><kbd>F</kbd> ${label}</button>`;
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
    if (stage === "done") {
      finish();
      return;
    }
    if (stage === "opening") {
      title.innerHTML = `<small>1 сентября</small>Шляпа созвездий`;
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
      finish();
    } else if (code === "KeyV" && !event.repeat) {
      toggleSound();
    } else if (
      code === "KeyF" &&
      !event.repeat &&
      (stage === "opening" || stage === "waiting")
    ) {
      proceed();
    } else if (stage === "choice") {
      if (/^Digit[1-4]$/.test(code) && !event.repeat) {
        choose(houses[Number(code.slice(-1)) - 1]);
      } else if (
        ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(code)
      ) {
        const rows = Array.from(
          cards.querySelectorAll<HTMLButtonElement>("[data-house]"),
        );
        const current = rows.findIndex((row) => row === document.activeElement);
        const delta = code === "ArrowUp" || code === "ArrowLeft" ? -1 : 1;
        rows[(current + delta + rows.length) % rows.length].focus();
      }
    }
    return true;
  }
  return { begin, update, key };
}
